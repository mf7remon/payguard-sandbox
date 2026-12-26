import { NextRequest, NextResponse } from "next/server";
import { browseRecords } from "@/lib/query-lists";
import { authError, createCustomer, registrationSchema, requireOperator } from "@/lib/auth";
import { PaymentError } from "@/lib/ledger";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const actor = await requireOperator(request);
    const params = new URLSearchParams(request.nextUrl.searchParams);
    params.set("kind", "accounts");
    const result = await browseRecords(actor, params);
    return NextResponse.json({ success: true, account: actor, accounts: result.items,
      page: result.page, pages: result.pages, total: result.total, pageSize: result.pageSize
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
