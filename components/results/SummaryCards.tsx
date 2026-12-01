"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { CurrencyCode, LoanAnalysis } from "@/lib/finance";
import { formatMoney } from "@/lib/format/format";

const COST_PER_PESO_DIGITS = 2;

interface SummaryCardsProps {
  analysis: LoanAnalysis;
  currency: CurrencyCode;
}

function Card({ label, value, detail }: { label: string; value: string; detail?: ReactNode }) {
  return (
    <div className="flex flex-col rounded-lg border border-slate-200 bg-slate-50 p-4">
      <dt className="text-sm font-medium text-slate-700">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold break-words text-slate-900">{value}</dd>
      {detail && <p className="mt-1 text-sm text-slate-700">{detail}</p>}
    </div>
  );
}

// REQ-018: the four headline figures
export function SummaryCards({ analysis, currency }: SummaryCardsProps) {
  const t = useTranslations("results.summary");
  const { summary } = analysis;
  const money = (amount: Parameters<typeof formatMoney>[0]) => formatMoney(amount, currency);
  const hasCharges = !summary.firstTotalPayment.equals(summary.firstInstallment);

  return (
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Card
        label={t("installment")}
        value={money(summary.firstInstallment)}
        detail={
          hasCharges
            ? t("installmentWithCharges", { amount: money(summary.firstTotalPayment) })
            : undefined
        }
      />
      <Card label={t("totalInterest")} value={money(summary.totalInterest)} />
      <Card label={t("totalPaid")} value={money(summary.totalPaid)} />
      <Card
        label={t("costPerPeso")}
        value={formatMoney(summary.costPerPesoBorrowed, currency, {
          fractionDigits: COST_PER_PESO_DIGITS,
        })}
      />
    </dl>
  );
}
