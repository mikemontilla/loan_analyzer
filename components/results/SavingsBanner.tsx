"use client";

import { useTranslations } from "next-intl";
import type { CurrencyCode, Decimal, LoanAnalysis, LoanInput } from "@/lib/finance";
import { formatMoney } from "@/lib/format/format";

interface SavingsBannerProps {
  analysis: LoanAnalysis;
  input: LoanInput;
  currency: CurrencyCode;
}

/** Installment right after the first payment that lowers it, when the user chose to reduce the installment. */
function lowerInstallment(analysis: LoanAnalysis, input: LoanInput) {
  const periods = input.extraPayments
    .filter((payment) => payment.mode === "reduceInstallment")
    .map((payment) => payment.startPeriod);
  if (periods.length === 0) return undefined;
  const next = Math.min(...periods) + 1;
  const row = analysis.amortizationSchedule.find((candidate) => candidate.period === next);
  return row && { period: next, installment: row.installment };
}

// REQ-019: what the extra payments are worth; REQ-021: also in today's pesos
export function SavingsBanner({ analysis, input, currency }: SavingsBannerProps) {
  const t = useTranslations("results.savings");
  const { savings, summary } = analysis;
  if (!savings) return null;
  const money = (amount: Decimal) => formatMoney(amount, currency);
  const lowered = lowerInstallment(analysis, input);
  const unapplied = summary.totalUnappliedExtraPayments;

  return (
    <section
      aria-labelledby="savings-title"
      className="flex flex-col gap-1 rounded-md border border-emerald-600 bg-emerald-50 p-4 text-sm text-emerald-950"
    >
      <h3 id="savings-title" className="text-base font-semibold">
        {t("title")}
      </h3>
      <p>
        {savings.monthsSaved > 0
          ? t("earlier", {
              saved: money(savings.interestSaved),
              period: summary.lastPeriod,
              months: savings.monthsSaved,
            })
          : t("onTime", { saved: money(savings.interestSaved), period: summary.lastPeriod })}
      </p>
      {lowered && (
        <p>
          {t("lowerInstallment", {
            period: lowered.period,
            amount: money(lowered.installment),
          })}
        </p>
      )}
      {savings.interestSavedToday && (
        <p>{t("today", { amount: money(savings.interestSavedToday) })}</p>
      )}
      {unapplied.greaterThan(0) && <p>{t("unapplied", { amount: money(unapplied) })}</p>}
    </section>
  );
}
