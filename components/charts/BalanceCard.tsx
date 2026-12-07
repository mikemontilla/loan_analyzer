"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import {
  Decimal,
  MONTHS_PER_YEAR,
  type CurrencyCode,
  type LoanAnalysis,
  type LoanInput,
} from "@/lib/finance";
import { toBalanceSeries } from "@/lib/charts/series";
import { CHART_COLORS } from "@/lib/charts/palette";
import { formatCompactMoney, formatMoney } from "@/lib/format/format";
import { usePaymentModeComparison } from "@/hooks/usePaymentModeComparison";
import { BalanceChart } from "./BalanceChart";
import { ChartCard } from "./ChartCard";
import type { ExplainerItem } from "./ChartExplainer";

interface BalanceCardProps {
  analysis: LoanAnalysis;
  input: LoanInput;
  currency: CurrencyCode;
}

// REQ-023, REQ-026
export function BalanceCard({ analysis, input, currency }: BalanceCardProps) {
  const t = useTranslations("charts");
  const tb = useTranslations("charts.balance");
  const series = useMemo(() => toBalanceSeries(analysis), [analysis]);
  const modes = usePaymentModeComparison(input, currency);
  const compare = Boolean(analysis.savings);
  const money = (value: Decimal | number) => formatMoney(new Decimal(value), currency);
  const names = {
    withExtra: tb("withExtra"),
    withoutExtra: tb("withoutExtra"),
    balance: tb("balance"),
  };
  const { summary, baselineSummary, baselineSchedule } = analysis;

  // One row per year keeps the table readable; the chart has every installment
  const lastPeriod = series.points.at(-1)?.period ?? 0;
  const yearly = series.points.filter(
    (point) => point.period % MONTHS_PER_YEAR === 0 || point.period === lastPeriod,
  );
  const table = compare
    ? {
        columns: [tb("installmentColumn"), names.withExtra, names.withoutExtra],
        rows: yearly.map((point) => [
          String(point.period),
          money(point.withExtra ?? 0),
          money(point.withoutExtra),
        ]),
      }
    : {
        columns: [tb("installmentColumn"), tb("balance")],
        rows: yearly.map((point) => [String(point.period), money(point.withoutExtra)]),
      };

  const explainer: ExplainerItem[] = [];
  if (!compare) {
    const half = Math.floor(input.termMonths / 2);
    const halfRow = baselineSchedule.find((row) => row.period === half);
    if (halfRow) {
      explainer.push({
        paragraphs: [
          tb("slowStart", {
            period: half,
            balance: money(halfRow.closingBalance),
            principal: money(baselineSchedule[0].openingBalance),
          }),
        ],
      });
    }
  } else {
    explainer.push({
      paragraphs: [
        summary.lastPeriod < baselineSummary.lastPeriod
          ? tb("paidOff", {
              zero: money(0),
              period: summary.lastPeriod,
              baselinePeriod: baselineSummary.lastPeriod,
            })
          : tb("paidOffOnTime", { period: summary.lastPeriod }),
      ],
    });
  }
  if (modes) {
    explainer.push({
      question: tb("modesQuestion"),
      paragraphs: [
        modes.loweredInstallment
          ? tb("modes", {
              termSaved: money(modes.reduceTermSaved),
              installmentSaved: money(modes.reduceInstallmentSaved),
              installment: money(modes.loweredInstallment),
            })
          : tb("modesWithoutInstallment", {
              termSaved: money(modes.reduceTermSaved),
              installmentSaved: money(modes.reduceInstallmentSaved),
            }),
        tb("modesAdvice"),
      ],
    });
  }

  return (
    <ChartCard
      title={tb("title")}
      subtitle={tb("subtitle")}
      legend={
        compare
          ? [
              { label: names.withExtra, color: CHART_COLORS.series1, shape: "line" },
              { label: names.withoutExtra, color: CHART_COLORS.reference, shape: "line" },
            ]
          : undefined
      }
      table={table}
      explainer={explainer}
    >
      <BalanceChart
        label={tb("title")}
        description={t("keyboardHint")}
        series={series}
        compare={compare}
        names={names}
        periodLabel={(period) => t("installment", { period })}
        axisMoney={(value) => formatCompactMoney(new Decimal(value), currency)}
        money={(value) => money(value)}
      />
    </ChartCard>
  );
}
