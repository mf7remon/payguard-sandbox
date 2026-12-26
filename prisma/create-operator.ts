import "dotenv/config";
import { randomBytes } from "node:crypto";
import { prisma } from "../src/lib/prisma";
import { hashPassword } from "../src/lib/password";

async function main() {
  // Derive existing opening funding from the current balance and ledger. Do not change balances.
  await prisma.$transaction(async tx => {
    const existingWallets = await tx.wallet.findMany({
      where: { openingBalance: 0 },
      include: { ledgerEntries: { select: { type: true, amount: true } } },
    });
    for (const wallet of existingWallets) {
      const openingBalance = wallet.ledgerEntries.reduce((balance, entry) =>
        entry.type === "DEBIT" ? balance.plus(entry.amount) : balance.minus(entry.amount), wallet.balance);
      await tx.wallet.update({ where: { id: wallet.id }, data: { openingBalance } });
    }
  });
  const email = "operator@payguard.test";
  const existing = await prisma.account.findUnique({ where: { email } });
  if (existing) {
    if (existing.role !== "OPERATOR") throw new Error("The reserved operator email belongs to a customer. Contact the project maintainer.");
    if (!process.argv.includes("--reset-password")) {
      console.log("Operator already exists:", email);
      console.log("Use your saved password. To replace it intentionally, run this script with --reset-password.");
      return;
    }
    const password = randomBytes(18).toString("base64url");
    await prisma.$transaction([
      prisma.authSession.deleteMany({ where: { accountId: existing.id } }),
      prisma.account.update({ where: { id: existing.id }, data: { passwordHash: await hashPassword(password) } }),
    ]);
    console.log("Operator password replaced.");
    console.log("Email:", email);
    console.log("Password:", password);
    return;
  }
  const password = randomBytes(18).toString("base64url");
  await prisma.account.create({ data: { name: "PayGuard Operator", email, passwordHash: await hashPassword(password), role: "OPERATOR" } });
  console.log("Operator account created.");
  console.log("Email:", email);
  console.log("Password:", password);
  console.log("Save the password privately. Do not commit it or share this terminal output.");
}
main().catch(error => { console.error(error.message); process.exitCode = 1; }).finally(() => prisma.$disconnect());
