import { Prisma } from "../generated/prisma/client";
import { prisma } from "./prisma";
import { generateAuditHash, hashRequest } from "./hash";

export class PaymentError extends Error {
  constructor(
    public statusCode: number,
    message: string
  ) {
    super(message);
    this.name = "PaymentError";
  }
}

export interface TransferInput {
  senderId: string;
  receiverId: string;
  amount: number;
  deviceId: string;
  ipAddress: string;
}

type DatabaseTransaction = Prisma.TransactionClient;

export async function executeAtomicTransfer(
  tx: DatabaseTransaction,
  transactionId: string,
  requiredStatus: "OTP_REQUIRED" | "FLAGGED" = "OTP_REQUIRED"
) {
  const transaction = await tx.transaction.findUnique({
    where: { id: transactionId },
  });

  if (!transaction) {
    throw new PaymentError(404, "Transaction not found.");
  }

  if (transaction.status === "COMPLETED") {
    return transaction;
  }

  if (transaction.status !== requiredStatus) {
    throw new PaymentError(
      409,
      "Transaction cannot be completed."
    );
  }

  // Only a risk review that has been claimed and marked safe in this
  // same database transaction can release a flagged payment.
  if (requiredStatus === "FLAGGED") {
    const flag = await tx.riskFlag.findUnique({ where: { transactionId } });
    if (!flag || flag.status !== "SAFE" || !flag.reviewedAt) {
      throw new PaymentError(409, "Risk approval is required.");
    }
  }

  const {
    senderId,
    receiverId,
    amount,
    createdAt,
  } = transaction;

  if (senderId === receiverId) {
    throw new PaymentError(
      400,
      "Cannot transfer money to the same wallet."
    );
  }

  if (amount.lte(0)) {
    throw new PaymentError(
      400,
      "Amount must be greater than zero."
    );
  }

  const sender = await tx.wallet.findUnique({
    where: { id: senderId },
  });

  const receiver = await tx.wallet.findUnique({
    where: { id: receiverId },
  });

  if (!sender || !receiver) {
    throw new PaymentError(404, "Wallet not found.");
  }

  // Prevent insufficient balance and concurrent overdrafts.
  const debit = await tx.wallet.updateMany({
    where: {
      id: senderId,
      balance: { gte: amount },
    },
    data: {
      balance: { decrement: amount },
    },
  });

  if (debit.count !== 1) {
    throw new PaymentError(
      400,
      "Insufficient wallet balance."
    );
  }

  const updatedSender = await tx.wallet.findUniqueOrThrow({
    where: { id: senderId },
  });

  const updatedReceiver = await tx.wallet.update({
    where: { id: receiverId },
    data: {
      balance: { increment: amount },
    },
  });

  const auditHash = generateAuditHash({
    transactionId,
    senderId,
    receiverId,
    amount: amount.toFixed(2),
    timestamp: createdAt.toISOString(),
  });

  // Record both sides of the financial transaction.
  await tx.ledgerEntry.createMany({
    data: [
      {
        transactionId,
        walletId: senderId,
        type: "DEBIT",
        amount,
        balanceBefore: updatedSender.balance.plus(amount),
        balanceAfter: updatedSender.balance,
      },
      {
        transactionId,
        walletId: receiverId,
        type: "CREDIT",
        amount,
        balanceBefore: updatedReceiver.balance.minus(amount),
        balanceAfter: updatedReceiver.balance,
      },
    ],
  });

  return tx.transaction.update({
    where: { id: transactionId },
    data: {
      status: "COMPLETED",
      auditHash,
      otpHash: null,
      otpExpiresAt: null,
    },
  });
}

// Retry database transactions when concurrent writes conflict.
export async function runAtomic<T>(
  operation: (tx: DatabaseTransaction) => Promise<T>
): Promise<T> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await prisma.$transaction(operation, {
        isolationLevel:
          Prisma.TransactionIsolationLevel.Serializable,
        maxWait: 5000,
        timeout: 15000,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034"
      ) {
        if (attempt < 2) {
          await new Promise((resolve) =>
            setTimeout(resolve, 100 * (attempt + 1))
          );
          continue;
        }

        throw new PaymentError(
          409,
          "Concurrent transaction conflict. Please retry."
        );
      }

      throw error;
    }
  }

  throw new PaymentError(500, "Transaction failed.");
}

export interface PaymentResponse {
  statusCode: number;
  body: Prisma.InputJsonObject;
}

// OTP and flagged receipts are provisional. Resolve their current state on either replay path.
async function replayPayment(
  db: DatabaseTransaction,
  existing: { response: Prisma.JsonValue; statusCode: number | null }
): Promise<PaymentResponse> {
  const body = existing.response as Prisma.InputJsonObject | null;
  if (!body) throw new PaymentError(409, "Missing payment receipt.");
  if (body.status !== "OTP_REQUIRED" && body.status !== "FLAGGED") {
    return { statusCode: existing.statusCode ?? 200, body };
  }
  const id = body.transactionId;
  if (typeof id !== "string") throw new PaymentError(409, "Missing transaction ID.");
  const payment = await db.transaction.findUnique({ where: { id }, include: { riskFlag: true } });
  if (!payment) throw new PaymentError(404, "Transaction not found.");
  if (payment.status === "COMPLETED") {
    return {
      statusCode: 200,
      body: {
        success: true, status: "COMPLETED", transactionId: id,
        message: "Transaction already completed.",
        senderId: payment.senderId, receiverId: payment.receiverId,
        amount: payment.amount.toFixed(2), riskScore: payment.riskScore,
        riskLevel: body.status === "FLAGGED" ? "HIGH" : "MEDIUM", reasons: payment.riskReasons,
        ...(payment.riskFlag ? { reviewStatus: payment.riskFlag.status } : {}),
        auditHash: payment.auditHash, createdAt: payment.createdAt.toISOString(),
      },
    };
  }
  if (body.status === "FLAGGED") {
    if (payment.status !== "FLAGGED") throw new PaymentError(409, "Unexpected reviewed payment status.");
    const reviewStatus = payment.riskFlag?.status ?? "PENDING";
    return { statusCode: 403, body: {
      ...body, success: false, status: "FLAGGED", reviewStatus,
      message: reviewStatus === "FRAUD" ? "Fraud confirmed. Transfer rejected; no funds moved."
        : reviewStatus === "SAFE" ? "Previously marked safe; no funds were released."
        : "Transfer blocked pending operator review. No funds have moved.",
    } };
  }
  if (payment.status === "FAILED" && payment.otpAttempts >= 3) {
    return { statusCode: 429, body: {
      success: false, status: "FAILED", transactionId: id,
      message: "Maximum OTP attempts exceeded.", attemptsRemaining: 0,
    } };
  }
  const remaining = (payment.otpExpiresAt?.getTime() ?? 0) - Date.now();
  if (payment.status === "FAILED" || remaining <= 0 || !payment.otpHash) {
    return { statusCode: 410, body: {
      success: false, status: "FAILED", transactionId: id,
      message: "OTP unavailable. Start a new transfer.",
    } };
  }
  return { statusCode: 202, body: {
    success: false, status: "OTP_REQUIRED", transactionId: id,
    riskScore: payment.riskScore, riskLevel: "MEDIUM", reasons: payment.riskReasons,
    message: "Use the demo OTP from the initial response.",
    expiresIn: Math.ceil(remaining / 1000),
  } };
}

// Prevent the same payment request from executing twice.
export async function withIdempotency(
  key: string,
  body: unknown,
  operation: (
    tx: DatabaseTransaction
  ) => Promise<PaymentResponse>
): Promise<PaymentResponse> {
  if (!key || key.length > 128) {
    throw new PaymentError(
      400,
      "A valid idempotency key is required."
    );
  }

  const requestHash = hashRequest(body);

  try {
    return await runAtomic(async (tx) => {
      const existing = await tx.idempotencyKey.findUnique({
        where: { key },
      });

      if (existing) {
        if (existing.requestHash !== requestHash) {
          throw new PaymentError(
            422,
            "Idempotency key was used with a different request."
          );
        }

        if (existing.status === "PROCESSING") {
          throw new PaymentError(
            409,
            "Request is already processing."
          );
        }

        return replayPayment(tx, existing);
      }

      await tx.idempotencyKey.create({
        data: {
          key,
          requestHash,
          status: "PROCESSING",
        },
      });

      const result = await operation(tx);

      await tx.idempotencyKey.update({
        where: { key },
        data: {
          status: "COMPLETED",
          response: result.statusCode === 202
            ? { status: "OTP_REQUIRED", transactionId: String(result.body.transactionId) }
            : result.body,
          statusCode: result.statusCode,
        },
      });

      return result;
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      const existing = await prisma.idempotencyKey.findUnique({
        where: { key },
      });

      if (!existing) throw error;

      if (existing.requestHash !== requestHash) {
        throw new PaymentError(
          422,
          "Idempotency key was used with a different request."
        );
      }

      if (existing.status === "COMPLETED") {
        return replayPayment(prisma, existing);
      }

      throw new PaymentError(
        409,
        "Request is already processing."
      );
    }

    throw error;
  }
}
// new work
