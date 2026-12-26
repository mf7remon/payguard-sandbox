
import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { generateAuditHash } from "../src/lib/hash";

async function main() {
  const wallets = [
    {
      id: "wallet-001",
      name: "Rahim Ahmed",
      phone: "01700000001",
      balance: "25000.00",
      avgTxAmount: "1500.00",
    },
    {
      id: "wallet-002",
      name: "Karim Hasan",
      phone: "01800000002",
      balance: "15000.00",
      avgTxAmount: "1000.00",
    },
    {
      id: "wallet-003",
      name: "Nusrat Jahan",
      phone: "01900000003",
      balance: "35000.00",
      avgTxAmount: "2500.00",
    },
    {
      id: "wallet-004",
      name: "Tanvir Islam",
      phone: "01600000004",
      balance: "8000.00",
      avgTxAmount: "500.00",
    },
    {
      id: "wallet-005",
      name: "Sadia Akter",
      phone: "01500000005",
      balance: "50000.00",
      avgTxAmount: "5000.00",
    },
  ];

  for (const wallet of wallets) {
    await prisma.wallet.upsert({
      where: { id: wallet.id },
      update: {},
      create: { ...wallet, openingBalance: wallet.balance },
    });
  }

  console.log("5 demo wallets created.");

  const history = [
    { sender: 0, receiver: 1, amount: 500 },
    { sender: 1, receiver: 2, amount: 1000 },
    { sender: 2, receiver: 3, amount: 1500 },
    { sender: 3, receiver: 4, amount: 300 },
    { sender: 4, receiver: 0, amount: 2000 },
    { sender: 0, receiver: 2, amount: 750 },
    { sender: 1, receiver: 3, amount: 400 },
    { sender: 2, receiver: 4, amount: 1200 },
    { sender: 4, receiver: 1, amount: 3000 },
    { sender: 3, receiver: 0, amount: 250 },
  ];

  for (let i = 0; i < history.length; i++) {
    const item = history[i];
    const id = `seed-txn-${i + 1}`;
    const senderId = wallets[item.sender].id;
    const receiverId = wallets[item.receiver].id;
    const amount = item.amount.toFixed(2);

    const createdAt = new Date(
      Date.now() - (history.length - i) * 3600000
    );

    await prisma.$transaction(async (tx) => {
      const existing = await tx.transaction.findUnique({
        where: { id },
      });

      if (existing) return;

      const sender = await tx.wallet.findUniqueOrThrow({
        where: { id: senderId },
      });

      const receiver = await tx.wallet.findUniqueOrThrow({
        where: { id: receiverId },
      });

      const senderAfter = sender.balance.minus(amount);
      const receiverAfter = receiver.balance.plus(amount);

      const auditHash = generateAuditHash({
        transactionId: id,
        senderId,
        receiverId,
        amount,
        timestamp: createdAt.toISOString(),
      });

      await tx.transaction.create({
        data: {
          id,
          senderId,
          receiverId,
          amount,
          status: "COMPLETED",
          riskScore: 0,
          riskReasons: [],
          deviceId: "demo-device-01",
          ipAddress: "192.0.2.10",
          auditHash,
          apiLatency: 100 + i * 12,
          createdAt,
        },
      });

      await tx.wallet.update({
        where: { id: senderId },
        data: { balance: senderAfter },
      });

      await tx.wallet.update({
        where: { id: receiverId },
        data: { balance: receiverAfter },
      });

      await tx.ledgerEntry.createMany({
        data: [
          {
            transactionId: id,
            walletId: senderId,
            type: "DEBIT",
            amount,
            balanceBefore: sender.balance,
            balanceAfter: senderAfter,
            createdAt,
          },
          {
            transactionId: id,
            walletId: receiverId,
            type: "CREDIT",
            amount,
            balanceBefore: receiver.balance,
            balanceAfter: receiverAfter,
            createdAt,
          },
        ],
      });
    });
  }

  console.log("10 historical transactions created.");
  console.log("20 ledger entries created.");
  console.log("Database seeding completed successfully!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
