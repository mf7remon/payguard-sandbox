
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireOperator } from "@/lib/auth";

import {
  runAtomic,
  PaymentError,
} from "@/lib/ledger";

export const runtime = "nodejs";

const reviewSchema = z.object({
  status: z.enum(["SAFE", "FRAUD"]),
});

export async function PATCH(
  request: NextRequest,
  context: {
    params: Promise<{ id: string }>;
  }
) {
  try {
    await requireOperator(request);
    const { id } = await context.params;

    const body = await request.json().catch(() => null);
    const parsed = reviewSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Status must be SAFE or FRAUD.",
        },
        { status: 400 }
      );
    }

    const result = await runAtomic(async (tx) => {
      const flag = await tx.riskFlag.findUnique({
        where: { id },
      });

      if (!flag) {
        throw new PaymentError(
          404,
          "Risk flag not found."
        );
      }

      // Prevent conflicting review decisions.
      if (flag.status !== "PENDING") {
        if (flag.status === parsed.data.status) {
          return flag;
        }

        throw new PaymentError(
          409,
          "This risk flag has already been reviewed."
        );
      }

      const updatedFlag = await tx.riskFlag.update({
        where: { id },
        data: {
          status: parsed.data.status,
          reviewedAt: new Date(),
        },
      });

      return updatedFlag;
    });

    return NextResponse.json({
      success: true,
      message:
        result.status === "SAFE"
          ? "Risk flag marked as safe."
          : "Fraud confirmed successfully.",
      riskFlag: result,
    });
  } catch (error) {
    if (error instanceof PaymentError) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
        },
        { status: error.statusCode }
      );
    }

    console.error("Risk review API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to review risk flag.",
      },
      { status: 500 }
    );
  }
}
