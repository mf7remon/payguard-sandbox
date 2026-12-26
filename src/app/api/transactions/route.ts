import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { generateAuditHash } from "@/lib/hash";
import { authError, requireAccount } from "@/lib/auth";
import { PaymentError } from "@/lib/ledger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  try {
    const actor = await requireAccount(request);
    const operator = actor.role === "OPERATOR";
    if (!operator && !actor.walletId) throw new PaymentError(403, "Wallet is not linked to this account.");
    const walletScope: Prisma.WalletWhereInput = operator ? {} : { id: actor.walletId! };
    const scope: Prisma.TransactionWhereInput = operator ? {} : {
      OR: [{ senderId: actor.walletId! }, { receiverId: actor.walletId! }],
    };
    const status = request.nextUrl.searchParams.get("status") ?? "ALL";
    const search = request.nextUrl.searchParams.get("search")?.trim().toLowerCase() ?? "";
    if (!["ALL", "COMPLETED", "OTP_REQUIRED", "FLAGGED", "FAILED"].includes(status)) throw new PaymentError(400, "Invalid transaction status.");
    const [wallets, directory, transactions, groups, flaggedVolume, latency] = await Promise.all([
      prisma.wallet.findMany({ where: walletScope, orderBy: { name: "asc" } }),
      prisma.wallet.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, phone: true } }),
      prisma.transaction.findMany({
        where: scope, orderBy: { createdAt: "desc" }, take: 100,
        include: {
          sender: { select: { id: true, name: true, phone: true } },
          receiver: { select: { id: true, name: true, phone: true } },
          riskFlag: true,
          ledgerEntries: operator ? true : { where: { walletId: actor.walletId! } },
        },
      }),
      prisma.transaction.groupBy({ where: scope, by: ["status"], _count: { _all: true } }),
      prisma.transaction.aggregate({ where: { ...scope, status: "FLAGGED" }, _sum: { amount: true } }),
      prisma.transaction.aggregate({ where: scope, _avg: { apiLatency: true } }),
    ]);
    const counts = { COMPLETED: 0, OTP_REQUIRED: 0, FLAGGED: 0, FAILED: 0 };
    for (const group of groups) counts[group.status] = group._count._all;
    const totalTransactions = Object.values(counts).reduce((a, b) => a + b, 0);
    const sumBalance = wallets.reduce((sum, wallet) => sum.plus(wallet.balance), new Prisma.Decimal(0));
    const issuedDemoFunds = wallets.reduce((sum, wallet) => sum.plus(wallet.openingBalance), new Prisma.Decimal(0));
    const formatted = transactions.map(t => ({
      id: t.id, senderId: t.senderId, receiverId: t.receiverId, sender: t.sender, receiver: t.receiver,
      amount: t.amount.toFixed(2), status: t.status, riskScore: t.riskScore, riskReasons: t.riskReasons,
      deviceId: operator || t.senderId === actor.walletId ? t.deviceId : null,
      ipAddress: operator || t.senderId === actor.walletId ? t.ipAddress : null,
      auditHash: t.auditHash, apiLatency: t.apiLatency,
      auditVerified: t.status === "COMPLETED" ? t.auditHash === generateAuditHash({
        transactionId: t.id, senderId: t.senderId, receiverId: t.receiverId,
        amount: t.amount.toFixed(2), timestamp: t.createdAt.toISOString(),
      }) : null,
      riskFlag: t.riskFlag, createdAt: t.createdAt.toISOString(),
      ledgerEntries: t.ledgerEntries.map(e => ({
        id: e.id, walletId: e.walletId, type: e.type, amount: e.amount.toFixed(2),
        balanceBefore: e.balanceBefore.toFixed(2), balanceAfter: e.balanceAfter.toFixed(2),
      })),
    })).filter(t => (status === "ALL" || t.status === status) &&
      [t.id, t.sender.name, t.sender.phone, t.receiver.name, t.receiver.phone, t.amount].join(" ").toLowerCase().includes(search));

    return NextResponse.json({
      success: true, account: actor, recipients: directory,
      wallets: wallets.map(w => ({ id: w.id, name: w.name, phone: w.phone, balance: w.balance.toFixed(2),
        avgTxAmount: w.avgTxAmount.toFixed(2), openingBalance: w.openingBalance.toFixed(2) })),
      metrics: {
        totalTransactions,
        successRate: totalTransactions ? Number((counts.COMPLETED / totalTransactions * 100).toFixed(1)) : 0,
        flaggedVolume: flaggedVolume._sum.amount?.toFixed(2) ?? "0.00",
        averageApiLatency: Math.round(latency._avg.apiLatency ?? 0),
        approved: counts.COMPLETED, blocked: counts.FLAGGED, pending: counts.OTP_REQUIRED, failed: counts.FAILED,
        totalWalletBalance: sumBalance.toFixed(2), issuedDemoFunds: issuedDemoFunds.toFixed(2),
      },
      chartData: [
        { name: "Approved", value: counts.COMPLETED }, { name: "Flagged", value: counts.FLAGGED },
        { name: "Pending OTP", value: counts.OTP_REQUIRED }, { name: "Failed", value: counts.FAILED },
      ],
      transactions: formatted,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return authError(error); }
}
