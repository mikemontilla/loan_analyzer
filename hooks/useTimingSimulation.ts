"use client";

import { useEffect, useMemo, useState } from "react";
import {
  analyzeLoan,
  Decimal,
  timingSimulation,
  type CurrencyCode,
  type ExtraPayment,
  type ExtraPaymentMode,
  type LoanInput,
  type SimulationConfig,
  type TimingPoint,
} from "@/lib/finance";

/** A monthly payment of 2% of the simulated amount: $10.000.000 → $200.000 (spec, cases 5 and 6) */
const SMALL_PAYMENT_SHARE = new Decimal("0.02");
const SMALL_PAYMENT_ROUNDING = 1000;
const ANNUAL_PAYMENT_START = 12;
/** Points per task: each one is a full schedule (~2 ms), so a chunk stays well under a frame budget */
const POINTS_PER_TASK = 6;
/** Waits for a pause in typing before starting, so a burst of keystrokes starts a single job */
const START_DELAY_MS = 150;

export interface SmallPayments {
  monthly: Decimal;
  monthlySaved: Decimal;
  monthlyEnd: number;
  annual: Decimal;
  annualSaved: Decimal;
}

function smallPayments(
  input: LoanInput,
  amount: Decimal,
  currency: CurrencyCode,
): SmallPayments | undefined {
  const monthly = amount
    .times(SMALL_PAYMENT_SHARE)
    .div(SMALL_PAYMENT_ROUNDING)
    .round()
    .times(SMALL_PAYMENT_ROUNDING);
  if (monthly.isZero() || input.termMonths <= ANNUAL_PAYMENT_START) return undefined;
  const annual = monthly.times(ANNUAL_PAYMENT_START);
  const config = { currency, inflationEnabled: false };
  const run = (payment: Omit<ExtraPayment, "id" | "mode">) =>
    analyzeLoan(
      { ...input, extraPayments: [{ ...payment, id: "small", mode: "reduceTerm" }] },
      config,
    );
  const monthlyRun = run({ amount: monthly, frequency: "monthly", startPeriod: 1 });
  const annualRun = run({ amount: annual, frequency: "annual", startPeriod: ANNUAL_PAYMENT_START });
  if (!monthlyRun.savings || !annualRun.savings) return undefined;
  return {
    monthly,
    monthlySaved: monthlyRun.savings.interestSaved,
    monthlyEnd: monthlyRun.summary.lastPeriod,
    annual,
    annualSaved: annualRun.savings.interestSaved,
  };
}

export interface TimingResult {
  points: TimingPoint[];
  smallPayments?: SmallPayments;
}

interface Job {
  input: LoanInput;
  amount: string;
  mode: ExtraPaymentMode;
  config: SimulationConfig;
}

/**
 * REQ-024 with REQ-029: the ~120 schedules behind the chart are computed a few at a time once
 * typing pauses, and a newer input cancels the running job, so typing never waits for them.
 */
export function useTimingSimulation(
  input: LoanInput,
  amount: Decimal | null,
  mode: ExtraPaymentMode,
  config: SimulationConfig,
): { result: TimingResult | null; isUpdating: boolean } {
  const amountKey = amount?.toString() ?? null;
  const job = useMemo<Job | null>(
    () => (amountKey === null ? null : { input, amount: amountKey, mode, config }),
    [input, amountKey, mode, config],
  );
  const [done, setDone] = useState<{ job: Job; result: TimingResult } | null>(null);

  useEffect(() => {
    if (!job) return;
    const baseInput = { ...job.input, extraPayments: [] };
    const value = new Decimal(job.amount);
    const simulation = timingSimulation(baseInput, value, job.mode, job.config);
    const points: TimingPoint[] = [];
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      const end = Math.min(points.length + POINTS_PER_TASK, simulation.periods.length);
      for (let index = points.length; index < end; index++) {
        points.push(simulation.pointAt(simulation.periods[index]));
      }
      if (points.length < simulation.periods.length) {
        timer = setTimeout(step, 0);
        return;
      }
      setDone({
        job,
        result: { points, smallPayments: smallPayments(baseInput, value, job.config.currency) },
      });
    };
    timer = setTimeout(step, START_DELAY_MS);
    return () => clearTimeout(timer);
  }, [job]);

  return {
    // The previous chart stays up (faded) while the new one is computed
    result: job ? (done?.result ?? null) : null,
    isUpdating: job !== null && done?.job !== job,
  };
}
