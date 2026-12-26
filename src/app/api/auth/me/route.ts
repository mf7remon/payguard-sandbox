import { NextRequest, NextResponse } from "next/server";
import { authError, requireAccount } from "@/lib/auth";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export async function GET(request: NextRequest) {
  try {
    const account = await requireAccount(request);
    return NextResponse.json({ success: true, account }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return authError(error); }
}
