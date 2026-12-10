import {
  Decimal,
  MONTHS_PER_YEAR,
  monthlyDiscountFactor,
  type ScheduleRow,
  type TimingPoint,
} from "@/lib/finance";

// Charts only draw: these adapters turn the engine's Decimals into plain numbers at the edge.

const DEFAULT_MAX_BARS = 60;

export interface CompositionPoint {
  /** Installment number, or year number (1 = installments 1–12) when grouped */
  key: number;
  interest: number;
  principal: number;
  monthlyExpenses: number;
}

export interface CompositionSeries {
  grouping: "installment" | "year";
  points: CompositionPoint[];
}

// REQ-022: what each installment pays, grouped by year when one bar per month would not fit
export function toCompositionSeries(
  rows: ScheduleRow[],
  maxBars = DEFAULT_MAX_BARS,
): CompositionSeries {
  const grouping = rows.length > maxBars ? "year" : "installment";
  const groups = new Map<number, { interest: Decimal; principal: Decimal; expenses: Decimal }>();
  for (const row of rows) {
    const key = grouping === "year" ? Math.ceil(row.period / MONTHS_PER_YEAR) : row.period;
    const group = groups.get(key) ?? {
      interest: new Decimal(0),
      principal: new Decimal(0),
      expenses: new Decimal(0),
    };
    groups.set(key, {
      interest: group.interest.plus(row.interest),
      principal: group.principal.plus(row.principalPaid),
      expenses: group.expenses.plus(row.monthlyExpenses),
    });
  }
  return {
    grouping,
    points: [...groups].map(([key, group]) => ({
      key,
      interest: group.interest.toNumber(),
      principal: group.principal.toNumber(),
      monthlyExpenses: group.expenses.toNumber(),
    })),
  };
}

export interface BalancePoint {
  period: number;
  balance: number;
}

export interface BalanceSeries {
  /** Starts at installment 0 with the full principal owed */
  points: BalancePoint[];
  /** Where an extra payment was applied: the balance right after it */
  payments: BalancePoint[];
}

// REQ-023: what is still owed after each installment of this loan
export function toBalanceSeries(rows: ScheduleRow[]): BalanceSeries {
  const opening = (rows[0]?.openingBalance ?? new Decimal(0)).toNumber();
  const points: BalancePoint[] = [{ period: 0, balance: opening }];
  const payments: BalancePoint[] = [];
  for (const row of rows) {
    const point = { period: row.period, balance: row.closingBalance.toNumber() };
    points.push(point);
    if (row.extraPayment.greaterThan(0)) payments.push(point);
  }
  return { points, payments };
}

export interface CumulativeInterestPoint {
  period: number;
  /** Interest paid from the first installment up to this one */
  interest: number;
}

export interface CumulativeInterestSeries {
  /** Starts at installment 0 with nothing paid, so the line rises from the origin */
  points: CumulativeInterestPoint[];
  /** Where an extra payment was applied, placed on the line */
  payments: CumulativeInterestPoint[];
}

// REQ-023: interest paid so far after each installment of this loan
export function toCumulativeInterestSeries(rows: ScheduleRow[]): CumulativeInterestSeries {
  const points: CumulativeInterestPoint[] = [{ period: 0, interest: 0 }];
  const payments: CumulativeInterestPoint[] = [];
  let total = new Decimal(0);
  for (const row of rows) {
    total = total.plus(row.interest);
    const point = { period: row.period, interest: total.toNumber() };
    points.push(point);
    if (row.extraPayment.greaterThan(0)) payments.push(point);
  }
  return { points, payments };
}

export interface TimingSeriesPoint {
  period: number;
  saved: number;
  savedToday?: number;
}

// REQ-024
export function toTimingSeries(points: TimingPoint[]): TimingSeriesPoint[] {
  return points.map((point) => ({
    period: point.period,
    saved: point.interestSaved.toNumber(),
    ...(point.interestSavedToday && { savedToday: point.interestSavedToday.toNumber() }),
  }));
}

export interface MonthlyPaymentPoint {
  period: number;
  nominal: number;
  today: number;
}

// REQ-025: each monthly payment (installment + monthly expenses) next to its value in today's pesos
export function toMonthlyPaymentSeries(
  rows: ScheduleRow[],
  expectedInflation: Decimal,
): MonthlyPaymentPoint[] {
  const factor = monthlyDiscountFactor(expectedInflation);
  return rows.map((row) => {
    const payment = row.installment.plus(row.monthlyExpenses);
    return {
      period: row.period,
      nominal: payment.toNumber(),
      today: payment.times(factor.pow(row.period)).toNumber(),
    };
  });
}

// Percentage views: the same series as shares (0 to 1) of a base, so the chart reads in %

/** A zero base (an interest-free loan) stays at 0 instead of dividing by zero */
const shareOf = (value: number, base: number) => (base === 0 ? 0 : value / base);

// REQ-022: each bar as 100% of what was paid in that installment or year
export function toCompositionShares(series: CompositionSeries): CompositionSeries {
  return {
    grouping: series.grouping,
    points: series.points.map((point) => {
      const total = point.interest + point.principal + point.monthlyExpenses;
      return {
        key: point.key,
        interest: shareOf(point.interest, total),
        principal: shareOf(point.principal, total),
        monthlyExpenses: shareOf(point.monthlyExpenses, total),
      };
    }),
  };
}

// REQ-023: what is still owed as a share of what was borrowed
export function toBalanceShares(series: BalanceSeries): BalanceSeries {
  const base = series.points[0]?.balance ?? 0;
  const share = (point: BalancePoint) => ({
    period: point.period,
    balance: shareOf(point.balance, base),
  });
  return { points: series.points.map(share), payments: series.payments.map(share) };
}

// REQ-023: interest paid so far as a share of all the loan's interest, 100% at the last installment
export function toCumulativeInterestShares(
  series: CumulativeInterestSeries,
): CumulativeInterestSeries {
  const base = series.points.at(-1)?.interest ?? 0;
  const share = (point: CumulativeInterestPoint) => ({
    period: point.period,
    interest: shareOf(point.interest, base),
  });
  return { points: series.points.map(share), payments: series.payments.map(share) };
}

/** Up to three years of monthly payments, or one payment a year for 36 years, stay readable */
const MAX_PAYMENT_MARKS = 36;

// REQ-023: the installments to mark as extra payments; a dot on nearly every point says nothing
export function markablePeriods(payments: { period: number }[]): number[] {
  return payments.length > MAX_PAYMENT_MARKS ? [] : payments.map((payment) => payment.period);
}
