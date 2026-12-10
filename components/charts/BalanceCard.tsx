"use client";

import { useTranslations } from "next-intl";
import { useChartUnit } from "@/hooks/useChartUnit";
import { useDurationFormat } from "@/hooks/useDurationFormat";
import { useMemo } from "react";
import { Decimal, MONTHS_PER_YEAR, type CurrencyCode, type LoanAnalysis } from "@/lib/finance";
import { toBalanceSeries, toBalanceShares } from "@/lib/charts/series";
import { CHART_COLORS } from "@/lib/charts/palette";
import { formatMoney } from "@/lib/format/format";
import { ChartCard } from "./ChartCard";
import { LinesChart, type ChartLine } from "./LinesChart";
import { UnitToggle } from "./UnitToggle";

interface BalanceCardProps {
  analysis: LoanAnalysis;
  termMonths: number;
  currency: CurrencyCode;
}

/** The debt keeps the hue principal has in the composition chart */
const BALANCE_COLOR = CHART_COLORS.series1;

// REQ-023, REQ-026: what is still owed after each installment, one line for one loan
export function BalanceCard({ analysis, termMonths, currency }: BalanceCardProps) {
  const t = useTranslations("charts");
  const tb = useTranslations("charts.balance");
  const duration = useDurationFormat();
  const rows = analysis.amortizationSchedule;
  const series = useMemo(() => toBalanceSeries(rows), [rows]);
  const shares = useMemo(() => toBalanceShares(series), [series]);
  const unit = useChartUnit(currency);
  const shown = unit.percent ? shares : series;
  const money = (value: Decimal | number) => formatMoney(new Decimal(value), currency);
  const lines: ChartLine<"balance">[] = [
    { dataKey: "balance", name: tb("balance"), color: BALANCE_COLOR },
  ];
  const hasPayments = series.payments.length > 0;
  const { summary, baselineSummary } = analysis;

  // One row per year keeps the table readable; the chart has every installment
  const yearly = shown.points.filter(
    (point) =>
      point.period > 0 &&
      (point.period % MONTHS_PER_YEAR === 0 || point.period === summary.lastPeriod),
  );
  const table = {
    columns: [tb("installmentColumn"), tb("balance")],
    rows: yearly.map((point) => [String(point.period), unit.format(point.balance)]),
  };

  const paragraphs: string[] = [];
  if (analysis.savings) {
    paragraphs.push(
      summary.lastPeriod < baselineSummary.lastPeriod
        ? tb("paidOff", {
            zero: money(0),
            period: summary.lastPeriod,
            time: duration(summary.lastPeriod),
            baselinePeriod: baselineSummary.lastPeriod,
            baselineTime: duration(baselineSummary.lastPeriod),
          })
        : tb("paidOffOnTime", { period: summary.lastPeriod, time: duration(summary.lastPeriod) }),
    );
  } else {
    const half = Math.floor(termMonths / 2);
    const halfPoint = series.points.find((point) => point.period === half);
    if (half > 0 && halfPoint) {
      paragraphs.push(
        tb("slowStart", {
          period: half,
          time: duration(half),
          balance: money(halfPoint.balance),
          principal: money(series.points[0].balance),
        }),
      );
    }
  }

  return (
    <ChartCard
      title={tb("title")}
      subtitle={[
        tb(unit.percent ? "subtitlePercent" : "subtitle"),
        hasPayments && t("paymentsMarked"),
      ]
        .filter(Boolean)
        .join(" ")}
      controls={<UnitToggle value={unit.unit} onChange={unit.setUnit} />}
      table={table}
      explainer={paragraphs.length > 0 ? [{ paragraphs }] : []}
    >
      <LinesChart
        label={tb("title")}
        description={t("keyboardHint")}
        data={shown.points}
        lines={lines}
        marks={shown.payments.map((payment) => ({
          period: payment.period,
          value: payment.balance,
          color: BALANCE_COLOR,
        }))}
        periodLabel={(period) => t("installment", { period })}
        axisFormat={unit.axisFormat}
        format={unit.format}
        shareScale={unit.percent}
      />
    </ChartCard>
  );
}
