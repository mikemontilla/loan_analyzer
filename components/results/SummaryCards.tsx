"use client";

import { useTranslations } from "next-intl";
import type { CurrencyCode, LoanAnalysis, LoanInput } from "@/lib/finance";
import { formatPercent } from "@/lib/format/format";
import { Figure, renderFigure, useFigureFormat, type FigureEntry } from "./Figure";
import { lowerInstallment } from "./lowerInstallment";

interface SummaryCardsProps {
  analysis: LoanAnalysis;
  input: LoanInput;
  currency: CurrencyCode;
}

// REQ-018: headline figures; REQ-019: compared with not paying extra; REQ-020: effective annual cost
export function SummaryCards({ analysis, input, currency }: SummaryCardsProps) {
  const t = useTranslations("results.summary");
  const { summary, baselineSummary, amortizationSchedule, effectiveAnnualCost, savings } = analysis;
  const { money, ratio, difference, installmentsDifference } = useFigureFormat(currency);
  const compare = Boolean(savings);
  const isConstantPrincipal = input.system === "constantPrincipal";
  const lastInstallment = amortizationSchedule.at(-1)?.installment;
  const lowered = compare ? lowerInstallment(analysis, input) : undefined;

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
  if (lowered) {
    installmentDetails.push(
      t("lowerInstallment", { period: lowered.period, amount: money(lowered.installment) }),
    );
  }

  const headline: FigureEntry[] = [
    {
      label: isConstantPrincipal ? t("firstInstallment") : t("installment"),
      current: money(summary.firstInstallment),
      baseline: money(baselineSummary.firstInstallment),
      difference: difference(
        summary.firstInstallment,
        baselineSummary.firstInstallment,
        "amountLess",
      ),
      details: installmentDetails,
    },
    {
      label: t("totalInterest"),
      current: money(summary.totalInterest),
      baseline: money(baselineSummary.totalInterest),
      difference: difference(summary.totalInterest, baselineSummary.totalInterest, "interestSaved"),
    },
    {
      label: t("totalPaid"),
      current: money(summary.totalPaid),
      baseline: money(baselineSummary.totalPaid),
      difference: difference(summary.totalPaid, baselineSummary.totalPaid, "paidLess"),
    },
    {
      label: t("costPerPeso"),
      current: ratio(summary.costPerPesoBorrowed),
      baseline: ratio(baselineSummary.costPerPesoBorrowed),
      difference: difference(
        summary.costPerPesoBorrowed,
        baselineSummary.costPerPesoBorrowed,
        "amountLess",
        ratio,
      ),
    },
  ];
  const secondary: FigureEntry[] = [
    {
      label: t("installmentsCount"),
      current: String(summary.lastPeriod),
      baseline: String(baselineSummary.lastPeriod),
      difference: installmentsDifference(summary.lastPeriod, baselineSummary.lastPeriod),
    },
    {
      label: t("totalMonthlyExpenses"),
      current: money(summary.totalMonthlyExpenses),
      baseline: money(baselineSummary.totalMonthlyExpenses),
      difference: difference(
        summary.totalMonthlyExpenses,
        baselineSummary.totalMonthlyExpenses,
        "amountLess",
      ),
    },
  ];

  const effectiveAnnualCostFigure = (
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
  );

  // Comparison cards need more width than single values: three columns instead of four
  return compare ? (
    <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {[...headline, ...secondary].map((entry) => renderFigure(entry, true, "large"))}
      {effectiveAnnualCostFigure}
    </dl>
  ) : (
    <div className="flex flex-col gap-3">
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {headline.map((entry) => renderFigure(entry, false, "large"))}
      </dl>
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {secondary.map((entry) => renderFigure(entry, false, "small"))}
        {effectiveAnnualCostFigure}
      </dl>
    </div>
  );
}
