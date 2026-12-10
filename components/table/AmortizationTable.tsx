"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";
import type { CurrencyCode, ScheduleRow } from "@/lib/finance";
import { formatMoney, formatYearMonth } from "@/lib/format/format";

/** Rows rendered at first and per "show more": five years keeps a 360-row table quick to draw */
export const ROWS_PER_BLOCK = 60;

const MONEY_COLUMNS = [
  "openingBalance",
  "interest",
  "principalPaid",
  "monthlyExpenses",
  "extraPayment",
  "totalPayment",
  "closingBalance",
] as const satisfies readonly (keyof ScheduleRow)[];

interface AmortizationTableProps {
  rows: ScheduleRow[];
  currency: CurrencyCode;
}

// REQ-027: every installment, shown in blocks so long loans stay fast
export function AmortizationTable({ rows, currency }: AmortizationTableProps) {
  const t = useTranslations("table");
  const captionId = useId();
  const regionRef = useRef<HTMLDivElement>(null);
  const [shownCount, setShownCount] = useState(ROWS_PER_BLOCK);
  const restoreFocus = useRef(false);
  const shown = rows.slice(0, shownCount);
  const remaining = rows.length - shown.length;

  // The button just pressed can disappear; keep keyboard users on the table, not the page top
  useEffect(() => {
    if (!restoreFocus.current) return;
    restoreFocus.current = false;
    if (!regionRef.current?.parentElement?.contains(document.activeElement)) {
      regionRef.current?.focus();
    }
  }, [shownCount]);

  const show = (count: number) => {
    restoreFocus.current = true;
    setShownCount(count);
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        ref={regionRef}
        role="region"
        aria-label={t("rowsRegion")}
        tabIndex={0}
        className="max-h-[32rem] overflow-auto rounded-md border border-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
      >
        <table aria-labelledby={captionId} className="w-full border-collapse text-sm tabular-nums">
          <caption id={captionId} className="sr-only">
            {t("title")}
          </caption>
          <thead className="sticky top-0 z-20 bg-slate-100">
            <tr>
              <th
                scope="col"
                className="sticky left-0 z-30 bg-slate-100 px-3 py-2 text-left font-medium text-slate-700"
              >
                {t("columns.period")}
              </th>
              <th
                scope="col"
                className="px-3 py-2 text-left font-medium whitespace-nowrap text-slate-700"
              >
                {t("columns.date")}
              </th>
              {MONEY_COLUMNS.map((column) => (
                <th
                  key={column}
                  scope="col"
                  className="px-3 py-2 text-right font-medium whitespace-nowrap text-slate-700"
                >
                  {t(`columns.${column}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr key={row.period} className="border-t border-slate-200">
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-white px-3 py-1.5 text-left font-normal text-slate-800"
                >
                  {row.period}
                </th>
                <td className="px-3 py-1.5 whitespace-nowrap text-slate-800">
                  {formatYearMonth(row)}
                </td>
                {MONEY_COLUMNS.map((column) => (
                  <td
                    key={column}
                    className="px-3 py-1.5 text-right whitespace-nowrap text-slate-800"
                  >
                    {formatMoney(row[column], currency)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {remaining > 0 && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <p className="text-slate-700">
            {t("showing", { shown: shown.length, total: rows.length })}
          </p>
          {remaining > ROWS_PER_BLOCK && (
            <button
              type="button"
              onClick={() => show(shownCount + ROWS_PER_BLOCK)}
              className="rounded-md border border-slate-300 px-3 py-1.5 font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
            >
              {t("showMore", { count: ROWS_PER_BLOCK })}
            </button>
          )}
          <button
            type="button"
            onClick={() => show(rows.length)}
            className="rounded-md border border-slate-300 px-3 py-1.5 font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
          >
            {t("showAll")}
          </button>
        </div>
      )}
    </div>
  );
}
