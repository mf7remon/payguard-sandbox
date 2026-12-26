import { NextRequest } from "next/server";
import { assertSameOrigin, authError, createCustomer, registrationSchema, sessionResponse } from "@/lib/auth";
import { PaymentError } from "@/lib/ledger";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const body = registrationSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new PaymentError(400, "Enter a name, valid demo email and password of at least eight characters.");
    return await sessionResponse(request, await createCustomer(body.data));
  } catch (error) { return authError(error); }
}
