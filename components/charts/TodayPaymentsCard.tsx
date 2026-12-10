"use client";

import { useTranslations } from "next-intl";
import { useDurationFormat } from "@/hooks/useDurationFormat";
import { useMemo } from "react";
import { toMonthlyPaymentSeries } from "@/lib/charts/series";
import { CHART_COLORS } from "@/lib/charts/palette";
import { Decimal, MONTHS_PER_YEAR, type CurrencyCode, type LoanAnalysis } from "@/lib/finance";
import { formatCompactMoney, formatMoney, formatPercent } from "@/lib/format/format";
import { ChartCard } from "./ChartCard";
import { LinesChart, type ChartLine } from "./LinesChart";

/** A final payment under 99% of the previous one is a remainder, not a regular installment */
const FULL_SHARE = 0.99;

interface TodayPaymentsCardProps {
  analysis: LoanAnalysis;
  inflation: Decimal;
  currency: CurrencyCode;
}

// REQ-025, REQ-026: shown only with inflation enabled
export function TodayPaymentsCard({ analysis, inflation, currency }: TodayPaymentsCardProps) {
  const t = useTranslations("charts.today");
  const tCharts = useTranslations("charts");
  const duration = useDurationFormat();
  const rows = analysis.amortizationSchedule;
  const series = useMemo(() => toMonthlyPaymentSeries(rows, inflation), [rows, inflation]);
  const money = (value: Decimal | number) => formatMoney(new Decimal(value), currency);
  const lines: ChartLine<"nominal" | "today">[] = [
    { dataKey: "nominal", name: t("nominal"), color: CHART_COLORS.series1 },
    { dataKey: "today", name: t("today"), color: CHART_COLORS.series3 },
  ];
  const last = series.at(-1);
  // The final installment is often a smaller remainder; quote the last full one instead
  const beforeLast = series.at(-2);
  const quoted =
    last && beforeLast && last.nominal < beforeLast.nominal * FULL_SHARE ? beforeLast : last;
  const yearly = series.filter((point) => point.period % MONTHS_PER_YEAR === 0 || point === last);
  const table = {
    columns: [t("periodColumn"), ...lines.map((line) => line.name)],
    rows: yearly.map((point) => [String(point.period), money(point.nominal), money(point.today)]),
  };
  const paragraphs = [
    ...(quoted
      ? [
          t("lastInstallment", {
            period: quoted.period,
            time: duration(quoted.period),
            nominal: money(quoted.nominal),
            today: money(quoted.today),
          }),
        ]
      : []),
    ...(analysis.today
      ? [
          t("total", {
            total: money(analysis.summary.totalPaid),
            totalToday: money(analysis.today.current.totalPaid),
          }),
        ]
      : []),
    t("lateSaving"),
  ];

  return (
    <ChartCard
      title={t("title")}
      subtitle={t("subtitle", { rate: formatPercent(inflation) })}
      legend={lines.map((line) => ({ label: line.name, color: line.color, shape: "line" }))}
      table={table}
      explainer={[{ question: t("question"), paragraphs }]}
    >
      <LinesChart
        label={t("title")}
        description={tCharts("keyboardHint")}
        data={series}
        lines={lines}
        periodLabel={(period) => tCharts("installment", { period })}
        axisFormat={(value) => formatCompactMoney(new Decimal(value), currency)}
        format={(value) => money(value)}
      />
    </ChartCard>
  );
}
