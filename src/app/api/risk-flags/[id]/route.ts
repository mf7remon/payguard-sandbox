import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authError, requireOperator } from "@/lib/auth";
import { PaymentError } from "@/lib/ledger";
import { reviewRiskFlag } from "@/lib/risk-review";

export const runtime = "nodejs";
const reviewSchema = z.object({ status: z.enum(["SAFE", "FRAUD"]) });

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    await requireOperator(request);
    const { id } = await context.params;
    const parsed = reviewSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) throw new PaymentError(400, "Invalid risk review decision.");
    const result = await reviewRiskFlag(id, parsed.data.status);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return authError(error);
  }
}
