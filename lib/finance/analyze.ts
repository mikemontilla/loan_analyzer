import { Decimal } from "./decimal";
import {
  effectiveAnnualCost,
  presentValueTotals,
  summarizeSchedule,
  type LoanSummary,
} from "./indicators";
import { rateEquivalents } from "./rates";
import { buildAmortizationSchedule, estimateBalance, scheduleStart } from "./schedule";
import type { LoanInput, RateEquivalents, ScheduleRow, SimulationConfig } from "./types";

export interface ExtraPaymentSavings {
  interestSaved: Decimal;
  monthsSaved: number;
  interestSavedToday?: Decimal;
}

export interface TodayPesos {
  totalPaidToday: Decimal;
  totalInterestToday: Decimal;
  baselineTotalPaidToday: Decimal;
  baselineTotalInterestToday: Decimal;
}

export interface CurrentLoanStatus {
  startBalance: Decimal;
  theoreticalBalance: Decimal;
  balanceIsEstimated: boolean;
}

export interface LoanAnalysis {
  amortizationSchedule: ScheduleRow[];
  baselineSchedule: ScheduleRow[];
  summary: LoanSummary;
  baselineSummary: LoanSummary;
  savings?: ExtraPaymentSavings;
  rates: RateEquivalents;
  effectiveAnnualCost: Decimal | null;
  /** null when no usury rate is configured (REQ-003) */
  usuryExceeded: boolean | null;
  currentLoan?: CurrentLoanStatus;
  today?: TodayPesos;
}

function todayPesos(
  input: LoanInput,
  baselineInput: LoanInput,
  rows: ScheduleRow[],
  baselineRows: ScheduleRow[],
  inflation: Decimal,
): TodayPesos {
  const current = presentValueTotals(input, rows, inflation);
  const baseline = presentValueTotals(baselineInput, baselineRows, inflation);
  return {
    ...current,
    baselineTotalPaidToday: baseline.totalPaidToday,
    baselineTotalInterestToday: baseline.totalInterestToday,
  };
}

function currentLoanStatus(input: LoanInput): CurrentLoanStatus | undefined {
  const current = input.currentLoan;
  if (!current || current.currentPeriod === 0) return undefined;
  return {
    startBalance: scheduleStart(input).startBalance,
    theoreticalBalance: estimateBalance(input, current.currentPeriod),
    balanceIsEstimated: current.balance === "estimate",
  };
}

function usuryCheck(rates: RateEquivalents, config: SimulationConfig): boolean | null {
  return config.usuryRate ? rates.effectiveAnnualRate.greaterThan(config.usuryRate) : null;
}

/** Single entry point used by the UI and by future apps (e.g. debt refinancing comparison). */
export function analyzeLoan(input: LoanInput, config: SimulationConfig): LoanAnalysis {
  const baselineInput: LoanInput = { ...input, extraPayments: [] };
  const amortizationSchedule = buildAmortizationSchedule(input);
  const baselineSchedule = buildAmortizationSchedule(baselineInput);
  const summary = summarizeSchedule(input, amortizationSchedule);
  const baselineSummary = summarizeSchedule(baselineInput, baselineSchedule);
  const rates = rateEquivalents(input.rate);
  const inflation = config.inflationEnabled ? config.expectedInflation : undefined;
  const today = inflation
    ? todayPesos(input, baselineInput, amortizationSchedule, baselineSchedule, inflation)
    : undefined;

  return {
    amortizationSchedule,
    baselineSchedule,
    summary,
    baselineSummary,
    rates,
    effectiveAnnualCost: effectiveAnnualCost(input, amortizationSchedule),
    usuryExceeded: usuryCheck(rates, config),
    currentLoan: currentLoanStatus(input),
    today,
    savings:
      input.extraPayments.length > 0
        ? {
            interestSaved: baselineSummary.totalInterest.minus(summary.totalInterest),
            monthsSaved: baselineSummary.lastPeriod - summary.lastPeriod,
            interestSavedToday: today
              ? today.baselineTotalInterestToday.minus(today.totalInterestToday)
              : undefined,
          }
        : undefined,
  };
}
