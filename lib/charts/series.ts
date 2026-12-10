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
