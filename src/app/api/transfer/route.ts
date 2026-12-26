import { NextRequest, NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { z } from "zod";

import { evaluateRisk } from "@/lib/risk-engine";
import { sha256 } from "@/lib/hash";
import { requireAccount, ensureWalletAccess, customerRiskSignals } from "@/lib/auth";
import {
  executeAtomicTransfer,
  withIdempotency,
  PaymentError,
} from "@/lib/ledger";

export const runtime = "nodejs";

const customerTransferSchema = z.object({
  senderId: z.string().min(1),
  receiverId: z.string().min(1),
  amount: z
    .number()
    .min(0.01)
    .max(100000)
    .refine(
      (value) =>
        Number(value.toFixed(2)) === value,
      "Amount must have at most two decimal places."
    ),
});

// Only an authenticated operator may supply simulated risk signals.
const operatorSimulationSchema = z.object({
  deviceId: z.string().min(1).max(200),
  ipAddress: z.string().min(1).max(100),
  simulatedTime: z.string().datetime().optional(),
});

export async function POST(request: NextRequest) {
  const startedAt = Date.now();

  try {
    const actor = await requireAccount(request);
    const key = request.headers.get("Idempotency-Key");

    if (!key || key.length > 128) {
      throw new PaymentError(
        400,
        "Idempotency-Key header is required."
      );
    }

    const rawBody = await request.json().catch(() => null);
    const parsed = customerTransferSchema.safeParse(rawBody);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid transfer request.",
          errors: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    ensureWalletAccess(actor, input.senderId);
    const isOperator = actor.role === "OPERATOR";
    // Customer-supplied deviceId, ipAddress and simulatedTime (including any
    // other unknown fields) never influence the server's risk decision.
    let signals: { deviceId: string; ipAddress: string; timestamp: Date; signalMode: "CUSTOMER_SESSION" | "SIMULATED" };
    if (isOperator) {
      const simulation = operatorSimulationSchema.safeParse(rawBody);
      if (!simulation.success) throw new PaymentError(400, "Invalid operator simulation settings.");
      signals = {
        deviceId: simulation.data.deviceId,
        ipAddress: simulation.data.ipAddress,
        timestamp: simulation.data.simulatedTime ? new Date(simulation.data.simulatedTime) : new Date(startedAt),
        signalMode: "SIMULATED",
      };
    } else {
      signals = { ...customerRiskSignals(request), timestamp: new Date(startedAt), signalMode: "CUSTOMER_SESSION" };
    }
    // Hash the submitted body, not the changing server timestamp, for safe retries.
    const scopedKey = sha256(actor.id + ":" + key);

    const result = await withIdempotency(
      scopedKey,
      rawBody,
      async (tx) => {
        if (input.senderId === input.receiverId) {
          throw new PaymentError(
            400,
            "Sender and receiver must be different."
          );
        }

        const sender = await tx.wallet.findUnique({
          where: { id: input.senderId },
        });

        const receiver = await tx.wallet.findUnique({
          where: { id: input.receiverId },
        });

        if (!sender || !receiver) {
          throw new PaymentError(404, "Wallet not found.");
        }

        if (sender.balance.lt(input.amount)) {
          throw new PaymentError(
            400,
            "Insufficient wallet balance."
          );
        }

        const risk = await evaluateRisk(tx, {
          senderId: input.senderId,
          amount: input.amount,
          ...signals,
        });

        const requiresOtp =
          risk.decision === "OTP_REQUIRED";

        const demoOtp = requiresOtp
          ? randomInt(100000, 1000000).toString()
          : null;

        const transaction = await tx.transaction.create({
          data: {
            senderId: input.senderId,
            receiverId: input.receiverId,
            amount: input.amount.toFixed(2),
            status:
              risk.decision === "FLAG"
                ? "FLAGGED"
                : "OTP_REQUIRED",
            riskScore: risk.score,
            riskReasons: risk.reasons,
            deviceId: signals.deviceId,
            ipAddress: signals.ipAddress,
            otpHash: demoOtp ? sha256(demoOtp) : null,
            otpExpiresAt: demoOtp
              ? new Date(Date.now() + 5 * 60 * 1000)
              : null,
          },
        });

        if (risk.decision === "FLAG") {
          await tx.riskFlag.create({
            data: {
              transactionId: transaction.id,
              reasons: risk.reasons,
              score: risk.score,
              status: "PENDING",
            },
          });

          await tx.transaction.update({
            where: { id: transaction.id },
            data: {
              apiLatency: Date.now() - startedAt,
            },
          });

          return {
            statusCode: 403,
            body: {
              success: false,
              status: "FLAGGED",
              message: "Transfer flagged for risk review.",
              transactionId: transaction.id,
              riskScore: risk.score,
              riskLevel: risk.level,
              reasons: risk.reasons,
            },
          };
        }

        if (requiresOtp) {
          await tx.transaction.update({
            where: { id: transaction.id },
            data: {
              apiLatency: Date.now() - startedAt,
            },
          });

          return {
            statusCode: 202,
            body: {
              success: false,
              status: "OTP_REQUIRED",
              message: "Additional verification required.",
              transactionId: transaction.id,
              riskScore: risk.score,
              riskLevel: risk.level,
              reasons: risk.reasons,
              demoOtp,
              expiresIn: 300,
            },
          };
        }

        const completed = await executeAtomicTransfer(
          tx,
          transaction.id
        );

        await tx.transaction.update({
          where: { id: completed.id },
          data: {
            apiLatency: Date.now() - startedAt,
          },
        });

        return {
          statusCode: 200,
          body: {
            success: true,
            status: "COMPLETED",
            message: "Money transferred successfully.",
            transactionId: completed.id,
            senderId: completed.senderId,
            receiverId: completed.receiverId,
            amount: completed.amount.toFixed(2),
            riskScore: risk.score,
            riskLevel: risk.level,
            reasons: risk.reasons,
            auditHash: completed.auditHash,
            createdAt: completed.createdAt.toISOString(),
          },
        };
      }
    );

    return NextResponse.json(result.body, {
      status: result.statusCode,
    });
  } catch (error) {
    if (error instanceof PaymentError) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: error.statusCode }
      );
    }

    console.error("Transfer API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Internal server error.",
      },
      { status: 500 }
    );
  }
}
