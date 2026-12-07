import {
  Decimal,
  MONTHS_PER_YEAR,
  monthlyDiscountFactor,
  type LoanAnalysis,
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
  /** null once the loan with extra payments is paid off, so its line stops there */
  withExtra: number | null;
  withoutExtra: number;
}

export interface BalanceSeries {
  points: BalancePoint[];
  /** Where an extra payment was applied: the balance right after it */
  payments: { period: number; balance: number }[];
}

// REQ-023: the debt over time, with and without extra payments
export function toBalanceSeries(analysis: LoanAnalysis): BalanceSeries {
  const { amortizationSchedule: rows, baselineSchedule: baseline } = analysis;
  const opening = (baseline[0]?.openingBalance ?? new Decimal(0)).toNumber();
  const withExtraStart = (rows[0]?.openingBalance ?? new Decimal(0)).toNumber();
  const byPeriod = new Map(rows.map((row) => [row.period, row]));
  const points: BalancePoint[] = [{ period: 0, withExtra: withExtraStart, withoutExtra: opening }];
  for (const row of baseline) {
    points.push({
      period: row.period,
      withExtra: byPeriod.get(row.period)?.closingBalance.toNumber() ?? null,
      withoutExtra: row.closingBalance.toNumber(),
    });
  }
  return {
    points,
    payments: rows
      .filter((row) => row.extraPayment.greaterThan(0))
      .map((row) => ({ period: row.period, balance: row.closingBalance.toNumber() })),
  };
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
