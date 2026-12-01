import { MONTHS_PER_YEAR } from "./constants";
import { Decimal } from "./decimal";
import type { ExtraPayment, ExtraPaymentFrequency } from "./types";

export interface PeriodExtraPayment {
  amount: Decimal;
  reduceInstallment: boolean;
}

const STEP_BY_FREQUENCY: Record<Exclude<ExtraPaymentFrequency, "once">, number> = {
  monthly: 1,
  annual: MONTHS_PER_YEAR,
};

function periodsOf(payment: ExtraPayment, lastPeriod: number): number[] {
  if (payment.frequency === "once") return [payment.startPeriod];
  const end = Math.min(payment.endPeriod ?? lastPeriod, lastPeriod);
  const step = STEP_BY_FREQUENCY[payment.frequency];
  const periods: number[] = [];
  for (let period = payment.startPeriod; period <= end; period += step) periods.push(period);
  return periods;
}

/** Spec edge case: several payments in the same month are summed (REQ-015, REQ-016). */
export function expandExtraPayments(
  list: ExtraPayment[],
  lastPeriod: number,
): Map<number, PeriodExtraPayment> {
  const byPeriod = new Map<number, PeriodExtraPayment>();
  for (const payment of list) {
    for (const period of periodsOf(payment, lastPeriod)) {
      const current = byPeriod.get(period);
      byPeriod.set(period, {
        amount: (current?.amount ?? new Decimal(0)).plus(payment.amount),
        reduceInstallment:
          (current?.reduceInstallment ?? false) || payment.mode === "reduceInstallment",
      });
    }
  }
  return byPeriod;
}
