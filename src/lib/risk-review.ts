import { executeAtomicTransfer, PaymentError, runAtomic } from "./ledger";

export type ReviewDecision = "SAFE" | "FRAUD";

// The caller must require OPERATOR access. All financial and review writes
// happen in one serializable transaction, with a guarded claim of the flag.
export async function reviewRiskFlag(id: string, decision: ReviewDecision) {
  return runAtomic(async tx => {
    const flag = await tx.riskFlag.findUnique({
      where: { id },
      include: { transaction: true },
    });
    if (!flag) throw new PaymentError(404, "Risk flag not found.");

    const payment = flag.transaction;
    if (flag.status !== "PENDING") {
      if (flag.status !== decision) {
        throw new PaymentError(409, "This review has already been finalized.");
      }
      if (decision === "SAFE" && payment.status !== "COMPLETED") {
        // Do not retroactively release historical 'Mark Safe' decisions.
        throw new PaymentError(409, "This payment was marked safe before release was supported. No funds were moved. Start a new transfer.");
      }
      if (decision === "FRAUD" && payment.status !== "FLAGGED") {
        throw new PaymentError(409, "Inconsistent rejected payment state.");
      }
      const riskFlag = await tx.riskFlag.findUniqueOrThrow({ where: { id } });
      return {
        success: true, status: payment.status, transactionId: payment.id,
        reviewStatus: flag.status, riskFlag, alreadyReviewed: true,
        message: decision === "SAFE" ? "Payment already released. No duplicate transfer."
          : "Fraud already confirmed. No funds moved.",
      };
    }
    if (payment.status !== "FLAGGED") {
      throw new PaymentError(409, "This payment is no longer awaiting high-risk review.");
    }
    // A flagged payment should never already have posted entries or an audit hash.
    if (payment.auditHash || await tx.ledgerEntry.count({ where: { transactionId: payment.id } })) {
      throw new PaymentError(409, "Unexpected ledger state. Review stopped without moving funds.");
    }

    const claim = await tx.riskFlag.updateMany({
      where: { id, status: "PENDING" },
      data: { status: decision, reviewedAt: new Date() },
    });
    if (claim.count !== 1) {
      throw new PaymentError(409, "Review changed concurrently. Refresh and retry.");
    }

    // A failed debit throws, so both the review claim and all ledger writes roll back.
    const finalized = decision === "SAFE"
      ? await executeAtomicTransfer(tx, payment.id, "FLAGGED")
      : payment;
    const riskFlag = await tx.riskFlag.findUniqueOrThrow({ where: { id } });
    return {
      success: true, status: finalized.status, transactionId: finalized.id,
      reviewStatus: decision, riskFlag, alreadyReviewed: false,
      message: decision === "SAFE" ? "Payment approved and released successfully."
        : "Fraud confirmed. Transfer rejected; no funds moved.",
    };
  });
}
