import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";

import { sha256 } from "@/lib/hash";
import { requireAccount, ensureWalletAccess } from "@/lib/auth";
import {
  executeAtomicTransfer,
  runAtomic,
  PaymentError,
} from "@/lib/ledger";

export const runtime = "nodejs";

const otpSchema = z.object({
  transactionId: z.string().min(1),
  otp: z.string().regex(/^\d{6}$/),
});

const MAX_ATTEMPTS = 3;

export async function POST(request: NextRequest) {
  const startedAt = Date.now();

  try {
    const actor = await requireAccount(request);
    const body = await request.json().catch(() => null);
    const parsed = otpSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid OTP verification request.",
        },
        { status: 400 }
      );
    }

    const { transactionId, otp } = parsed.data;

    const result = await runAtomic(async (tx) => {
      const transaction = await tx.transaction.findUnique({
        where: { id: transactionId },
      });

      if (!transaction) {
        throw new PaymentError(
          404,
          "Transaction not found."
        );
      }

      ensureWalletAccess(actor, transaction.senderId);

      // Prevent repeated OTP verification from
      // executing the same payment twice.
      if (transaction.status === "COMPLETED") {
        return {
          statusCode: 200,
          body: {
            success: true,
            status: "COMPLETED",
            message: "Transaction already completed.",
            transactionId: transaction.id,
            senderId: transaction.senderId,
            receiverId: transaction.receiverId,
            amount: transaction.amount.toFixed(2),
            riskScore: transaction.riskScore,
            riskReasons: transaction.riskReasons,
            reasons: transaction.riskReasons,
            auditHash: transaction.auditHash,
            createdAt: transaction.createdAt.toISOString(),
          },
        };
      }

      if (transaction.status !== "OTP_REQUIRED") {
        throw new PaymentError(
          409,
          "Transaction is not eligible for OTP verification."
        );
      }

      if (
        !transaction.otpHash ||
        !transaction.otpExpiresAt ||
        transaction.otpExpiresAt.getTime() <= Date.now()
      ) {
        await tx.transaction.update({
          where: { id: transactionId },
          data: {
            status: "FAILED",
            otpHash: null,
            otpExpiresAt: null,
          },
        });

        return {
          statusCode: 410,
          body: {
            success: false,
            status: "FAILED",
            message: "OTP has expired. Start a new transfer.",
          },
        };
      }

      if (transaction.otpAttempts >= MAX_ATTEMPTS) {
        return {
          statusCode: 429,
          body: {
            success: false,
            message: "Maximum OTP attempts exceeded.",
          },
        };
      }

      const submittedHash = Buffer.from(
        sha256(otp),
        "hex"
      );

      const storedHash = Buffer.from(
        transaction.otpHash,
        "hex"
      );

      const validOtp =
        submittedHash.length === storedHash.length &&
        timingSafeEqual(submittedHash, storedHash);

      if (!validOtp) {
        const attempts = transaction.otpAttempts + 1;
        const locked = attempts >= MAX_ATTEMPTS;

        await tx.transaction.update({
          where: { id: transactionId },
          data: {
            otpAttempts: attempts,
            ...(locked
              ? {
                  status: "FAILED",
                  otpHash: null,
                  otpExpiresAt: null,
                }
              : {}),
          },
        });

        return {
          statusCode: locked ? 429 : 400,
          body: {
            success: false,
            status: locked ? "FAILED" : "OTP_REQUIRED",
            message: locked
              ? "Maximum OTP attempts exceeded."
              : "Incorrect OTP.",
            attemptsRemaining: Math.max(
              0,
              MAX_ATTEMPTS - attempts
            ),
          },
        };
      }

      const completed = await executeAtomicTransfer(
        tx,
        transactionId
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
          message: "OTP verified. Money transferred successfully.",
          transactionId: completed.id,
          senderId: completed.senderId,
          receiverId: completed.receiverId,
          amount: completed.amount.toFixed(2),
          riskScore: completed.riskScore,
          riskReasons: completed.riskReasons,
          reasons: completed.riskReasons,
          auditHash: completed.auditHash,
          createdAt: completed.createdAt.toISOString(),
        },
      };
    });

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

    console.error("OTP verification error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Internal server error.",
      },
      { status: 500 }
    );
  }
}
