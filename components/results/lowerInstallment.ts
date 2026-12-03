import type { Decimal, LoanAnalysis, LoanInput } from "@/lib/finance";

/** Installment right after the first payment that lowers it, when the user chose to reduce the installment. */
export function lowerInstallment(
  analysis: LoanAnalysis,
  input: LoanInput,
): { period: number; installment: Decimal } | undefined {
  const periods = input.extraPayments
    .filter((payment) => payment.mode === "reduceInstallment")
    .map((payment) => payment.startPeriod);
  if (periods.length === 0) return undefined;
  const next = Math.min(...periods) + 1;
  const row = analysis.amortizationSchedule.find((candidate) => candidate.period === next);
  return row && { period: next, installment: row.installment };
}
