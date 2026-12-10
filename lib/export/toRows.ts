import type { CurrencyCode, Decimal, ScheduleRow } from "@/lib/finance";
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

/** The total payment in today's pesos, added when inflation is enabled (REQ-021) */
const TODAY_COLUMN = "totalPaymentToday";

export type MoneyColumn = (typeof SCHEDULE_MONEY_COLUMNS)[number] | typeof TODAY_COLUMN;
export type ScheduleColumn = "period" | "date" | MoneyColumn;
export type ExportCell = string | number;

export const isMoneyColumn = (column: ScheduleColumn): column is MoneyColumn =>
  column !== "period" && column !== "date";

/** REQ-027: the table's columns; with inflation, today's pesos sit right after the total payment. */
export function scheduleColumns(withTodayPesos: boolean): ScheduleColumn[] {
  const money = SCHEDULE_MONEY_COLUMNS.flatMap((column): MoneyColumn[] =>
    column === "totalPayment" && withTodayPesos ? [column, TODAY_COLUMN] : [column],
  );
  return ["period", "date", ...money];
}

/** The amount a money column holds for one row; `todayPayment` is that row's today's pesos. */
export function moneyValue(
  column: MoneyColumn,
  row: ScheduleRow,
  todayPayment: Decimal | undefined,
): Decimal {
  if (column !== TODAY_COLUMN) return row[column];
  if (!todayPayment) throw new Error("The today's-pesos column needs today's payments");
  return todayPayment;
}

/**
 * REQ-027: the schedule as plain cells, amounts rounded as they are shown (whole pesos).
 * `todayPayments` (one per row) adds the payment in today's pesos.
 */
export function scheduleToRows(
  rows: ScheduleRow[],
  currency: CurrencyCode,
  todayPayments?: Decimal[],
): ExportCell[][] {
  const moneyColumns = scheduleColumns(todayPayments !== undefined).filter(isMoneyColumn);
  return rows.map((row, index) => [
    row.period,
    formatYearMonth(row),
    ...moneyColumns.map((column) =>
      roundMoney(moneyValue(column, row, todayPayments?.[index]), currency),
    ),
  ]);
}
