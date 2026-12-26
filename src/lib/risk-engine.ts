import type { Prisma } from "../generated/prisma/client";

export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";

export interface RiskInput {
  senderId: string;
  amount: number;
  deviceId: string;
  ipAddress: string;
  timestamp?: Date;
  signalMode?: "CUSTOMER_SESSION" | "SIMULATED";
}

export interface RiskResult {
  score: number;
  level: RiskLevel;
  reasons: string[];
  decision: "APPROVE" | "OTP_REQUIRED" | "FLAG";
}

export async function evaluateRisk(
  tx: Prisma.TransactionClient,
  input: RiskInput
): Promise<RiskResult> {
  let score = 0;
  const reasons: string[] = [];

  const timestamp = input.timestamp ?? new Date();

  const wallet = await tx.wallet.findUniqueOrThrow({
    where: { id: input.senderId },
  });

  const averageAmount = Number(wallet.avgTxAmount);

  // Rule 1: Unusual transaction amount
  if (
    input.amount >= 5000 &&
    input.amount > averageAmount * 3
  ) {
    score += 35;
    reasons.push(
      "Transaction amount is unusually high compared to wallet history."
    );
  }

  // Rule 2: Transaction velocity
  const fiveMinutesAgo = new Date(
    Date.now() - 5 * 60 * 1000
  );

  const recentTransactions = await tx.transaction.count({
    where: {
      senderId: input.senderId,
      createdAt: {
        gte: fiveMinutesAgo,
      },
    },
  });

  if (recentTransactions >= 3) {
    score += 30;
    reasons.push(
      "Multiple transaction attempts detected within five minutes."
    );
  }

  // Rule 3: Unrecognized device or IP
  const knownDevice = await tx.transaction.findFirst({
    where: {
      senderId: input.senderId,
      deviceId: input.deviceId,
      status: "COMPLETED",
    },
    select: { id: true },
  });

  // Customer flow has an authenticated sign-in marker, not a verified network
  // address or persistent hardware fingerprint. Never trust forwarded IP fields
  // supplied by the client. Operators retain explicit device/IP simulation.
  const isCustomerSession = input.signalMode === "CUSTOMER_SESSION";
  const knownIp = isCustomerSession ? null : await tx.transaction.findFirst({
    where: {
      senderId: input.senderId,
      ipAddress: input.ipAddress,
      status: "COMPLETED",
    },
    select: { id: true },
  });

  if (!knownDevice || (!isCustomerSession && !knownIp)) {
    score += 25;
    reasons.push(
      isCustomerSession
        ? "Transaction initiated from an unrecognized sign-in session."
        : "Transaction initiated from an unrecognized device or IP address."
    );
  }

  // Rule 4: Late-night high-value transfer
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(timestamp)
  );

  if (hour >= 0 && hour < 5 && input.amount >= 5000) {
    score += 20;
    reasons.push(
      "High-value transaction initiated between midnight and 5 AM."
    );
  }

  score = Math.min(score, 100);

  if (score >= 70) {
    return {
      score,
      level: "HIGH",
      reasons,
      decision: "FLAG",
    };
  }

  if (score >= 30) {
    return {
      score,
      level: "MEDIUM",
      reasons,
      decision: "OTP_REQUIRED",
    };
  }

  return {
    score,
    level: "LOW",
    reasons,
    decision: "APPROVE",
  };
}
