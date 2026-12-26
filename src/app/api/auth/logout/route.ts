import { NextRequest } from "next/server";
import { assertSameOrigin, authError, logoutResponse } from "@/lib/auth";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request);
    return await logoutResponse(request);
  } catch (error) { return authError(error); }
}
