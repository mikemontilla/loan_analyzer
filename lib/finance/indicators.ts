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
  totalMonthlyExpenses: Decimal;
  totalExtraPayments: Decimal;
  totalUnappliedExtraPayments: Decimal;
  /** Monthly payments + extra payments + upfront costs */
  totalPaid: Decimal;
  lastPeriod: number;
  costPerPesoBorrowed: Decimal;
}

/** Totals with each payment discounted to today's pesos (REQ-021) */
export interface TodayPesosTotals {
  totalPaid: Decimal;
  totalInterest: Decimal;
  totalMonthlyExpenses: Decimal;
  costPerPesoBorrowed: Decimal;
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
    firstTotalPayment: first ? first.installment.plus(first.monthlyExpenses) : ZERO,
    totalInterest: sum(rows, (r) => r.interest),
    totalMonthlyExpenses: sum(rows, (r) => r.monthlyExpenses),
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

/** REQ-021: what one month of expected inflation takes off a peso: 1 / (1 + monthly inflation). */
export function monthlyDiscountFactor(expectedInflation: Decimal): Decimal {
  return new Decimal(1).div(effectiveAnnualToMonthly(expectedInflation).plus(1));
}

/** REQ-021/027: what each row's total payment is worth today, one month of inflation per row. */
export function paymentsInTodayPesos(rows: ScheduleRow[], expectedInflation: Decimal): Decimal[] {
  const factor = monthlyDiscountFactor(expectedInflation);
  let discount = new Decimal(1);
  return rows.map((row) => {
    discount = discount.times(factor);
    return row.totalPayment.times(discount);
  });
}

// REQ-021: each payment discounted by expected inflation, one month per installment
export function presentValueTotals(
  input: LoanInput,
  rows: ScheduleRow[],
  expectedInflation: Decimal,
): TodayPesosTotals {
  const start = scheduleStart(input);
  const factor = monthlyDiscountFactor(expectedInflation);
  let discount = new Decimal(1);
  let totalPaid = start.initialExtraPayment.plus(upfrontCostsFor(input, start.startPeriod));
  let totalInterest = ZERO;
  let totalMonthlyExpenses = ZERO;
  for (const row of rows) {
    discount = discount.times(factor);
    totalPaid = totalPaid.plus(row.totalPayment.times(discount));
    totalInterest = totalInterest.plus(row.interest.times(discount));
    totalMonthlyExpenses = totalMonthlyExpenses.plus(row.monthlyExpenses.times(discount));
  }
  const costPerPesoBorrowed = start.startBalance.isZero()
    ? ZERO
    : totalPaid.div(start.startBalance);
  return { totalPaid, totalInterest, totalMonthlyExpenses, costPerPesoBorrowed };
}
