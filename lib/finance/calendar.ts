import { MONTHS_PER_YEAR } from "./constants";
import type { YearMonth } from "./types";

/** Calendar month of the given period, where period `firstPeriod` falls on `start`. */
export function monthOfPeriod(start: YearMonth, firstPeriod: number, period: number): YearMonth {
  const monthIndex = start.year * MONTHS_PER_YEAR + (start.month - 1) + (period - firstPeriod);
  return {
    year: Math.floor(monthIndex / MONTHS_PER_YEAR),
    month: (monthIndex % MONTHS_PER_YEAR) + 1,
  };
}

/** Month following the given date; used as the first payment month of a new simulation. */
export function monthAfter(date: Date): YearMonth {
  return monthOfPeriod({ year: date.getFullYear(), month: date.getMonth() + 1 }, 0, 1);
}
