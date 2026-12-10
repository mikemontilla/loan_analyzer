"use client";

import { useTranslations } from "next-intl";
import { memo } from "react";
import type { CurrencyCode, ScheduleRow } from "@/lib/finance";
import { AmortizationTable } from "./AmortizationTable";
import { ExportButtons } from "./ExportButtons";

interface AmortizationSectionProps {
  rows: ScheduleRow[];
  currency: CurrencyCode;
}

// Memoized: typing re-renders the form, not the table, until the analysis changes (REQ-029)
export const AmortizationSection = memo(function AmortizationSection({
  rows,
  currency,
}: AmortizationSectionProps) {
  const t = useTranslations("table");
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
      </div>
      <ExportButtons rows={rows} currency={currency} />
      <AmortizationTable rows={rows} currency={currency} />
    </section>
  );
});
