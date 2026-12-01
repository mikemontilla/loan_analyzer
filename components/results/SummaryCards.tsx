"use client";

import { useTranslations } from "next-intl";
import type { CurrencyCode, Decimal, LoanAnalysis, LoanInput } from "@/lib/finance";
import { formatMoney, formatPercent } from "@/lib/format/format";

const COST_PER_PESO_DIGITS = 2;

interface SummaryCardsProps {
  analysis: LoanAnalysis;
  input: LoanInput;
  currency: CurrencyCode;
}

interface FigureProps {
  label: string;
  value: string;
  details?: string[];
  size?: "large" | "small";
}

function Figure({ label, value, details = [], size = "large" }: FigureProps) {
  return (
    <div className="flex flex-col rounded-lg border border-slate-200 bg-slate-50 p-4">
      <dt className="text-sm font-medium text-slate-700">{label}</dt>
      <dd
        className={`mt-1 font-semibold break-words text-slate-900 ${
          size === "large" ? "text-2xl" : "text-xl"
        }`}
      >
        {value}
      </dd>
      {details.map((detail) => (
        <p key={detail} className="mt-1 text-sm text-slate-700">
          {detail}
        </p>
      ))}
    </div>
  );
}

// REQ-018: headline figures; REQ-020: effective annual cost
export function SummaryCards({ analysis, input, currency }: SummaryCardsProps) {
  const t = useTranslations("results.summary");
  const { summary, amortizationSchedule, effectiveAnnualCost } = analysis;
  const money = (amount: Decimal) => formatMoney(amount, currency);
  const isConstantPrincipal = input.system === "constantPrincipal";
  const lastInstallment = amortizationSchedule.at(-1)?.installment;

  const installmentDetails: string[] = [];
  if (!summary.firstTotalPayment.equals(summary.firstInstallment)) {
    installmentDetails.push(
      t("installmentWithCharges", { amount: money(summary.firstTotalPayment) }),
    );
  }
  // REQ-009: with constant principal the installment shrinks every month
  if (isConstantPrincipal && lastInstallment) {
    installmentDetails.push(t("decreasingInstallment", { amount: money(lastInstallment) }));
  }

  return (
    <div className="flex flex-col gap-3">
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Figure
          label={isConstantPrincipal ? t("firstInstallment") : t("installment")}
          value={money(summary.firstInstallment)}
          details={installmentDetails}
        />
        <Figure label={t("totalInterest")} value={money(summary.totalInterest)} />
        <Figure label={t("totalPaid")} value={money(summary.totalPaid)} />
        <Figure
          label={t("costPerPeso")}
          value={formatMoney(summary.costPerPesoBorrowed, currency, {
            fractionDigits: COST_PER_PESO_DIGITS,
          })}
        />
      </dl>
      <dl className="grid gap-3 sm:grid-cols-2">
        <Figure
          size="small"
          label={t("totalInsuranceAndCharges")}
          value={money(summary.totalInsuranceAndCharges)}
        />
        <Figure
          size="small"
          label={t("effectiveAnnualCost")}
          value={
            effectiveAnnualCost
              ? t("effectiveAnnualCostValue", { rate: formatPercent(effectiveAnnualCost) })
              : t("effectiveAnnualCostUnavailable")
          }
          details={[
            effectiveAnnualCost
              ? t("effectiveAnnualCostHint")
              : t("effectiveAnnualCostUnavailableHint"),
          ]}
        />
      </dl>
    </div>
  );
}
