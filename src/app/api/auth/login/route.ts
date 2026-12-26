import { NextRequest } from "next/server";
import { assertSameOrigin, authenticate, authError, loginSchema, sessionResponse } from "@/lib/auth";
import { PaymentError } from "@/lib/ledger";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    const body = loginSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) throw new PaymentError(400, "Enter a valid email and password.");
    return await sessionResponse(request, await authenticate(body.data.email, body.data.password));
  } catch (error) { return authError(error); }
}
