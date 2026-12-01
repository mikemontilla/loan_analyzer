"use client";

import { useTranslations } from "next-intl";
import type { CurrencyCode, LoanAnalysis } from "@/lib/finance";
import { formatMoney } from "@/lib/format/format";

interface SummaryCardsProps {
  analysis: LoanAnalysis;
  currency: CurrencyCode;
}

// REQ-018: headline figures
export function SummaryCards({ analysis, currency }: SummaryCardsProps) {
  const t = useTranslations("results.summary");
  const { summary } = analysis;
  return (
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
        <dt className="text-sm font-medium text-slate-700">{t("installment")}</dt>
        <dd className="mt-1 text-2xl font-semibold text-slate-900">
          {formatMoney(summary.firstInstallment, currency)}
        </dd>
      </div>
    </dl>
  );
}
