import { Decimal } from "./decimal";
import { internalRateOfReturn } from "./irr";
import { effectiveAnnualToMonthly, monthlyToEffectiveAnnual } from "./rates";
import { scheduleStart } from "./schedule";
import type { LoanInput, ScheduleRow } from "./types";

export interface LoanSummary {
  firstInstallment: Decimal;
  /** First installment plus insurance and charges, without extra payments */
  firstTotalPayment: Decimal;
  totalInterest: Decimal;
  totalInsuranceAndCharges: Decimal;
  totalExtraPayments: Decimal;
  totalUnappliedExtraPayments: Decimal;
  /** Monthly payments + extra payments + upfront costs */
  totalPaid: Decimal;
  lastPeriod: number;
  costPerPesoBorrowed: Decimal;
}

export interface TodayPesosTotals {
  totalPaidToday: Decimal;
  totalInterestToday: Decimal;
}

const ZERO = new Decimal(0);
const sum = (rows: ScheduleRow[], pick: (row: ScheduleRow) => Decimal) =>
  rows.reduce((total, row) => total.plus(pick(row)), ZERO);

function upfrontCostsFor(input: LoanInput, startPeriod: number): Decimal {
  // Upfront costs were paid at disbursement: they only count when simulating from the start
  return startPeriod === 0 ? new Decimal(input.upfrontCosts) : ZERO;
}

// REQ-018
export function summarizeSchedule(input: LoanInput, rows: ScheduleRow[]): LoanSummary {
  const start = scheduleStart(input);
  const first = rows[0];
  const totalExtraPayments = sum(rows, (r) => r.extraPayment).plus(start.initialExtraPayment);
  const totalPaid = sum(rows, (r) => r.totalPayment)
    .plus(start.initialExtraPayment)
    .plus(upfrontCostsFor(input, start.startPeriod));

  return {
    firstInstallment: first?.installment ?? ZERO,
    firstTotalPayment: first
      ? first.installment.plus(first.lifeInsurance).plus(first.otherCharges)
      : ZERO,
    totalInterest: sum(rows, (r) => r.interest),
    totalInsuranceAndCharges: sum(rows, (r) => r.lifeInsurance.plus(r.otherCharges)),
    totalExtraPayments,
    totalUnappliedExtraPayments: sum(rows, (r) => r.extraPaymentUnapplied),
    totalPaid,
    lastPeriod: rows.at(-1)?.period ?? start.startPeriod,
    costPerPesoBorrowed: start.startBalance.isZero() ? ZERO : totalPaid.div(start.startBalance),
  };
}

// REQ-020: monthly IRR of (amount received − upfront costs; total payments) converted to EA
export function effectiveAnnualCost(input: LoanInput, rows: ScheduleRow[]): Decimal | null {
  const start = scheduleStart(input);
  const received = start.startBalance
    .minus(upfrontCostsFor(input, start.startPeriod))
    .minus(start.initialExtraPayment);
  const cashFlows = [received, ...rows.map((r) => r.totalPayment.negated())];
  const monthlyIrr = internalRateOfReturn(cashFlows);
  return monthlyIrr ? monthlyToEffectiveAnnual(monthlyIrr) : null;
}

// REQ-021: each payment discounted by expected inflation, one month per installment
export function presentValueTotals(
  input: LoanInput,
  rows: ScheduleRow[],
  expectedInflation: Decimal,
): TodayPesosTotals {
  const start = scheduleStart(input);
  const factor = new Decimal(1).div(effectiveAnnualToMonthly(expectedInflation).plus(1));
  let discount = new Decimal(1);
  let totalPaidToday = start.initialExtraPayment.plus(upfrontCostsFor(input, start.startPeriod));
  let totalInterestToday = ZERO;
  for (const row of rows) {
    discount = discount.times(factor);
    totalPaidToday = totalPaidToday.plus(row.totalPayment.times(discount));
    totalInterestToday = totalInterestToday.plus(row.interest.times(discount));
  }
  return { totalPaidToday, totalInterestToday };
}
