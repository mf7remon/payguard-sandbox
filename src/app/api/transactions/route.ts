
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateAuditHash } from "@/lib/hash";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;

    const status = searchParams.get("status") ?? "ALL";
    const search = searchParams.get("search")?.trim() ?? "";

    const allowedStatuses = [
      "ALL",
      "COMPLETED",
      "OTP_REQUIRED",
      "FLAGGED",
      "FAILED",
    ];

    if (!allowedStatuses.includes(status)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid transaction status.",
        },
        { status: 400 }
      );
    }

    const [
      wallets,
      transactions,
      statusGroups,
      flaggedVolume,
      latency,
    ] = await Promise.all([
      prisma.wallet.findMany({
        orderBy: { name: "asc" },
      }),

      prisma.transaction.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              phone: true,
            },
          },
          receiver: {
            select: {
              id: true,
              name: true,
              phone: true,
            },
          },
          riskFlag: true,
          ledgerEntries: true,
        },
      }),

      prisma.transaction.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),

      prisma.transaction.aggregate({
        where: { status: "FLAGGED" },
        _sum: { amount: true },
      }),

      prisma.transaction.aggregate({
        _avg: { apiLatency: true },
      }),
    ]);

    const counts = {
      COMPLETED: 0,
      OTP_REQUIRED: 0,
      FLAGGED: 0,
      FAILED: 0,
    };

    for (const group of statusGroups) {
      counts[group.status] = group._count._all;
    }

    const totalTransactions =
      counts.COMPLETED +
      counts.OTP_REQUIRED +
      counts.FLAGGED +
      counts.FAILED;

    const successRate =
      totalTransactions > 0
        ? Number(
            (
              (counts.COMPLETED / totalTransactions) *
              100
            ).toFixed(1)
          )
        : 0;

    const totalWalletBalance = wallets.reduce(
        (sum, wallet) => sum + Number(wallet.balance),
        0
    );

    const formattedTransactions = transactions.map(
      (transaction) => {
        const expectedHash = generateAuditHash({
          transactionId: transaction.id,
          senderId: transaction.senderId,
          receiverId: transaction.receiverId,
          amount: transaction.amount.toFixed(2),
          timestamp: transaction.createdAt.toISOString(),
        });

        return {
          id: transaction.id,
          senderId: transaction.senderId,
          receiverId: transaction.receiverId,
          sender: transaction.sender,
          receiver: transaction.receiver,
          amount: transaction.amount.toFixed(2),
          status: transaction.status,
          riskScore: transaction.riskScore,
          riskReasons: transaction.riskReasons,
          deviceId: transaction.deviceId,
          ipAddress: transaction.ipAddress,
          auditHash: transaction.auditHash,
          auditVerified:
            transaction.status === "COMPLETED"
              ? transaction.auditHash === expectedHash
              : null,
          apiLatency: transaction.apiLatency,
          riskFlag: transaction.riskFlag,
          createdAt: transaction.createdAt.toISOString(),

          ledgerEntries: transaction.ledgerEntries.map(
            (entry) => ({
              id: entry.id,
              walletId: entry.walletId,
              type: entry.type,
              amount: entry.amount.toFixed(2),
              balanceBefore:
                entry.balanceBefore.toFixed(2),
              balanceAfter:
                entry.balanceAfter.toFixed(2),
            })
          ),
        };
      }
    );

    const filteredTransactions =
      formattedTransactions.filter((transaction) => {
        const matchesStatus =
          status === "ALL" ||
          transaction.status === status;

        const searchableText = [
          transaction.id,
          transaction.sender.name,
          transaction.sender.phone,
          transaction.receiver.name,
          transaction.receiver.phone,
          transaction.amount,
        ]
          .join(" ")
          .toLowerCase();

        const matchesSearch = searchableText.includes(
          search.toLowerCase()
        );

        return matchesStatus && matchesSearch;
      });

    return NextResponse.json({
      success: true,

      wallets: wallets.map((wallet) => ({
        id: wallet.id,
        name: wallet.name,
        phone: wallet.phone,
        balance: wallet.balance.toFixed(2),
        avgTxAmount: wallet.avgTxAmount.toFixed(2),
      })),

      metrics: {
        totalTransactions,
        successRate,
        flaggedVolume:
          flaggedVolume._sum.amount?.toFixed(2) ??
          "0.00",
        averageApiLatency: Math.round(
          latency._avg.apiLatency ?? 0
        ),
        approved: counts.COMPLETED,
        blocked: counts.FLAGGED,
        pending: counts.OTP_REQUIRED,
        failed: counts.FAILED,
        totalWalletBalance:
          totalWalletBalance.toFixed(2),
      },

      chartData: [
        { name: "Approved", value: counts.COMPLETED },
        { name: "Flagged", value: counts.FLAGGED },
        { name: "Pending OTP", value: counts.OTP_REQUIRED },
        { name: "Failed", value: counts.FAILED },
      ],

      transactions: filteredTransactions,
    });
  } catch (error) {
    console.error("Transactions API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to load transactions.",
      },
      { status: 500 }
    );
  }
}
