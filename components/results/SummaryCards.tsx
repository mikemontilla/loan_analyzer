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
  const { summary, baselineSummary, amortizationSchedule, effectiveAnnualCost, savings, today } =
    analysis;
  const money = (amount: Decimal) => formatMoney(amount, currency);
  const ratio = (amount: Decimal) =>
    formatMoney(amount, currency, { fractionDigits: COST_PER_PESO_DIGITS });
  // REQ-019: with extra payments every figure is compared with not paying extra
  const withoutExtra = (current: Decimal, baseline: Decimal, format = money) =>
    savings && !current.equals(baseline) ? [t("withoutExtra", { amount: format(baseline) })] : [];
  // REQ-021: with inflation, totals are also shown in today's pesos, right under the figure they convert
  const inTodayPesos = (amount: Decimal | undefined) =>
    amount ? [t("todayPesos", { amount: money(amount) })] : [];
  const totalPaidSaved = baselineSummary.totalPaid.minus(summary.totalPaid);
  const isConstantPrincipal = input.system === "constantPrincipal";
  const lastInstallment = amortizationSchedule.at(-1)?.installment;

  const installmentDetails: string[] = [];
  if (!summary.firstTotalPayment.equals(summary.firstInstallment)) {
    installmentDetails.push(
      t("installmentWithExpenses", { amount: money(summary.firstTotalPayment) }),
    );
  }
  // REQ-009: with constant principal the installment shrinks every month
  if (isConstantPrincipal && lastInstallment) {
    installmentDetails.push(t("decreasingInstallment", { amount: money(lastInstallment) }));
  }
  installmentDetails.push(
    ...withoutExtra(summary.firstInstallment, baselineSummary.firstInstallment),
  );

  return (
    <div className="flex flex-col gap-3">
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Figure
          label={isConstantPrincipal ? t("firstInstallment") : t("installment")}
          value={money(summary.firstInstallment)}
          details={installmentDetails}
        />
        <Figure
          label={t("totalInterest")}
          value={money(summary.totalInterest)}
          details={[
            ...inTodayPesos(today?.current.totalInterest),
            ...(savings ? [t("interestSaved", { amount: money(savings.interestSaved) })] : []),
          ]}
        />
        <Figure
          label={t("totalPaid")}
          value={money(summary.totalPaid)}
          details={[
            ...inTodayPesos(today?.current.totalPaid),
            ...(savings && totalPaidSaved.greaterThan(0)
              ? [t("totalPaidSaved", { amount: money(totalPaidSaved) })]
              : []),
          ]}
        />
        <Figure
          label={t("costPerPeso")}
          value={ratio(summary.costPerPesoBorrowed)}
          details={withoutExtra(
            summary.costPerPesoBorrowed,
            baselineSummary.costPerPesoBorrowed,
            ratio,
          )}
        />
      </dl>
      <dl className="grid gap-3 sm:grid-cols-2">
        <Figure
          size="small"
          label={t("totalMonthlyExpenses")}
          value={money(summary.totalMonthlyExpenses)}
          details={withoutExtra(summary.totalMonthlyExpenses, baselineSummary.totalMonthlyExpenses)}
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
