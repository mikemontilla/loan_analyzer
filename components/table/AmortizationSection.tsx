"use client";

import { useTranslations } from "next-intl";
import { memo, useMemo } from "react";
import {
  paymentsInTodayPesos,
  type CurrencyCode,
  type Decimal,
  type ScheduleRow,
} from "@/lib/finance";
import { formatPercent } from "@/lib/format/format";
import { AmortizationTable } from "./AmortizationTable";
import { ExportButtons } from "./ExportButtons";

interface AmortizationSectionProps {
  rows: ScheduleRow[];
  currency: CurrencyCode;
  /** Expected inflation, only when it is enabled: adds the payment in today's pesos */
  inflation?: Decimal;
}

// Memoized: typing re-renders the form, not the table, until the analysis changes (REQ-029)
export const AmortizationSection = memo(function AmortizationSection({
  rows,
  currency,
  inflation,
}: AmortizationSectionProps) {
  const t = useTranslations("table");
  const todayPayments = useMemo(
    () => (inflation ? paymentsInTodayPesos(rows, inflation) : undefined),
    [rows, inflation],
  );
  return (
    <section
      aria-labelledby="table-title"
      className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div>
        <h2 id="table-title" className="text-xl font-semibold text-slate-900">
          {t("title")}
        </h2>
        <p className="text-sm text-slate-700">{t("subtitle")}</p>
        {inflation && (
          <p className="mt-1 text-sm text-slate-700">
            {t("todayNote", { rate: formatPercent(inflation) })}
          </p>
        )}
      </div>
      <ExportButtons rows={rows} currency={currency} todayPayments={todayPayments} />
      <AmortizationTable rows={rows} currency={currency} todayPayments={todayPayments} />
    </section>
  );
});
