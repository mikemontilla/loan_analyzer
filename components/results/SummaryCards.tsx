"use client";

import { useTranslations } from "next-intl";
import { Decimal, type CurrencyCode, type LoanAnalysis, type LoanInput } from "@/lib/finance";
import { formatMoney, formatPercent } from "@/lib/format/format";
import { ComparisonFigure, Figure, type Difference } from "./Figure";
import { lowerInstallment } from "./lowerInstallment";

const COST_PER_PESO_DIGITS = 2;

interface SummaryCardsProps {
  analysis: LoanAnalysis;
  input: LoanInput;
  currency: CurrencyCode;
}

type Format = (amount: Decimal) => string;
type Saving = "interestSaved" | "paidLess" | "amountLess";

/** Money formats and difference texts shared by the nominal and the today's-pesos cards. */
export function useFigureFormat(currency: CurrencyCode) {
  const t = useTranslations("results.comparison");
  const money: Format = (amount) => formatMoney(amount, currency);
  const ratio: Format = (amount) =>
    formatMoney(amount, currency, { fractionDigits: COST_PER_PESO_DIGITS });
  /** Baseline minus current; nothing when it rounds to zero on display. */
  const difference = (
    current: Decimal,
    baseline: Decimal,
    saving: Saving,
    format: Format = money,
  ): Difference | undefined => {
    const gap = baseline.minus(current);
    if (format(gap.abs()) === format(new Decimal(0))) return undefined;
    return gap.greaterThan(0)
      ? { text: t(saving, { amount: format(gap) }), tone: "saving" }
      : { text: t("amountMore", { amount: format(gap.abs()) }), tone: "neutral" };
  };
  const installmentsDifference = (current: number, baseline: number): Difference | undefined => {
    if (current === baseline) return undefined;
    return current < baseline
      ? { text: t("installmentsLess", { count: baseline - current }), tone: "saving" }
      : { text: t("installmentsMore", { count: current - baseline }), tone: "neutral" };
  };
  return { money, ratio, difference, installmentsDifference };
}

export interface FigureEntry {
  label: string;
  current: string;
  baseline: string;
  difference?: Difference;
  details?: string[];
}

/** One card per figure: a single value, or both scenarios when there are extra payments. */
export function renderFigure(entry: FigureEntry, compare: boolean, size: "large" | "small") {
  return compare ? (
    <ComparisonFigure
      key={entry.label}
      label={entry.label}
      withExtra={entry.current}
      withoutExtra={entry.baseline}
      difference={entry.difference}
      details={entry.details}
    />
  ) : (
    <Figure
      key={entry.label}
      size={size}
      label={entry.label}
      value={entry.current}
      details={entry.details}
    />
  );
}

// REQ-018: headline figures; REQ-019: compared with not paying extra; REQ-020: effective annual cost
export function SummaryCards({ analysis, input, currency }: SummaryCardsProps) {
  const t = useTranslations("results.summary");
  const { summary, baselineSummary, amortizationSchedule, effectiveAnnualCost, savings, today } =
    analysis;
  const { money, ratio, difference, installmentsDifference } = useFigureFormat(currency);
  const compare = Boolean(savings);
  // REQ-021: with inflation, totals are also shown in today's pesos, right under the figure they convert
  const inTodayPesos = (amount: Decimal | undefined) =>
    amount && !compare ? [t("todayPesos", { amount: money(amount) })] : [];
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
      details: inTodayPesos(today?.current.totalInterest),
    },
    {
      label: t("totalPaid"),
      current: money(summary.totalPaid),
      baseline: money(baselineSummary.totalPaid),
      difference: difference(summary.totalPaid, baselineSummary.totalPaid, "paidLess"),
      details: inTodayPesos(today?.current.totalPaid),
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
