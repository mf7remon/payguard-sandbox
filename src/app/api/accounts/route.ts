import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { authError, createCustomer, registrationSchema, requireOperator } from "@/lib/auth";
import { PaymentError } from "@/lib/ledger";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    await requireOperator(request);
    const accounts = await prisma.account.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, email: true, role: true, createdAt: true,
        wallet: { select: { id: true, phone: true, balance: true, openingBalance: true } } },
    });
    return NextResponse.json({ success: true,
      accounts: accounts.map(a => ({ ...a, wallet: a.wallet ? { ...a.wallet, balance: a.wallet.balance.toFixed(2), openingBalance: a.wallet.openingBalance.toFixed(2) } : null }))
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return authError(error); }
}

export async function POST(request: NextRequest) {
  try {
    await requireOperator(request);
    const result = registrationSchema.safeParse(await request.json().catch(() => null));
    if (!result.success) throw new PaymentError(400, "Enter a name, valid demo email and password of at least eight characters.");
    const account = await createCustomer(result.data);
    return NextResponse.json({ success: true, account, message: "Customer account and demo wallet created." }, { status: 201 });
  } catch (error) { return authError(error); }
}
