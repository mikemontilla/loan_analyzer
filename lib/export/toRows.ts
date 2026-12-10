import type { CurrencyCode, ScheduleRow } from "@/lib/finance";
import { formatYearMonth, roundMoney } from "@/lib/format/format";

/** Amount columns of the amortization table, in the spec's order (REQ-027). */
export const SCHEDULE_MONEY_COLUMNS = [
  "openingBalance",
  "interest",
  "principalPaid",
  "monthlyExpenses",
  "extraPayment",
  "totalPayment",
  "closingBalance",
] as const satisfies readonly (keyof ScheduleRow)[];

/** Every column of the amortization table, for headers in the UI and in exported files. */
export const SCHEDULE_COLUMNS = ["period", "date", ...SCHEDULE_MONEY_COLUMNS] as const;
export type ScheduleColumn = (typeof SCHEDULE_COLUMNS)[number];

export type ExportCell = string | number;

/** REQ-027: the schedule as plain cells, amounts rounded as they are shown (whole pesos). */
export function scheduleToRows(rows: ScheduleRow[], currency: CurrencyCode): ExportCell[][] {
  return rows.map((row) => [
    row.period,
    formatYearMonth(row),
    ...SCHEDULE_MONEY_COLUMNS.map((column) => roundMoney(row[column], currency)),
  ]);
}
