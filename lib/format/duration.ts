import { MONTHS_PER_YEAR } from "@/lib/finance";

export interface Duration {
  years: number;
  months: number;
}

/** Installments are monthly, so installment N falls N months after the loan starts. */
export function periodsToDuration(periods: number): Duration {
  return {
    years: Math.floor(periods / MONTHS_PER_YEAR),
    months: periods % MONTHS_PER_YEAR,
  };
}
