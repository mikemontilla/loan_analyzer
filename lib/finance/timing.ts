import { Decimal } from "./decimal";
import { presentValueTotals } from "./indicators";
import { buildAmortizationSchedule, scheduleStart } from "./schedule";
import type { ExtraPaymentMode, LoanInput, ScheduleRow, SimulationConfig } from "./types";

export interface TimingPoint {
  period: number;
  interestSaved: Decimal;
  interestSavedToday?: Decimal;
}

const DEFAULT_MAX_POINTS = 120;

const totalInterest = (rows: ScheduleRow[]) =>
  rows.reduce((total, row) => total.plus(row.interest), new Decimal(0));

function interestTotals(input: LoanInput, inflation: Decimal | undefined) {
  const rows = buildAmortizationSchedule(input);
  return {
    nominal: totalInterest(rows),
    today: inflation ? presentValueTotals(input, rows, inflation).totalInterestToday : undefined,
  };
}

function sampledPeriods(firstPeriod: number, lastPeriod: number, maxPoints: number): number[] {
  const step = Math.max(1, Math.ceil((lastPeriod - firstPeriod + 1) / maxPoints));
  const periods: number[] = [];
  for (let period = firstPeriod - 1 + step; period <= lastPeriod; period += step)
    periods.push(period);
  return periods;
}

// REQ-024: interest saved by a single extra payment depending on the installment it follows
export function savingsByTiming(
  input: LoanInput,
  amount: Decimal,
  mode: ExtraPaymentMode,
  config: SimulationConfig,
  maxPoints = DEFAULT_MAX_POINTS,
): TimingPoint[] {
  const inflation = config.inflationEnabled ? config.expectedInflation : undefined;
  const baseInput: LoanInput = { ...input, extraPayments: [] };
  const base = interestTotals(baseInput, inflation);
  const firstPeriod = scheduleStart(baseInput).startPeriod + 1;

  return sampledPeriods(firstPeriod, input.termMonths, maxPoints).map((period) => {
    const extraPayments = [
      { id: "timing", amount, frequency: "once" as const, startPeriod: period, mode },
    ];
    const withExtra = interestTotals({ ...baseInput, extraPayments }, inflation);
    return {
      period,
      interestSaved: base.nominal.minus(withExtra.nominal),
      interestSavedToday:
        base.today && withExtra.today ? base.today.minus(withExtra.today) : undefined,
    };
  });
}
