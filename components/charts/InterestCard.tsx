"use client";

import { useTranslations } from "next-intl";
import { useChartUnit } from "@/hooks/useChartUnit";
import { useDurationFormat } from "@/hooks/useDurationFormat";
import { useMemo } from "react";
import {
  Decimal,
  MONTHS_PER_YEAR,
  type CurrencyCode,
  type LoanAnalysis,
  type LoanInput,
} from "@/lib/finance";
import { toCumulativeInterestSeries, toCumulativeInterestShares } from "@/lib/charts/series";
import { CHART_COLORS } from "@/lib/charts/palette";
import { formatMoney, formatPercent } from "@/lib/format/format";
import { usePaymentModeComparison } from "@/hooks/usePaymentModeComparison";
import { ChartCard } from "./ChartCard";
import type { ExplainerItem } from "./ChartExplainer";
import { LinesChart, type ChartLine } from "./LinesChart";
import { UnitToggle } from "./UnitToggle";

interface InterestCardProps {
  analysis: LoanAnalysis;
  input: LoanInput;
  currency: CurrencyCode;
}

/** Interest keeps the hue it has in the composition chart */
const INTEREST_COLOR = CHART_COLORS.series2;

// REQ-023, REQ-026: the interest this loan has cost so far, one line for one loan
export function InterestCard({ analysis, input, currency }: InterestCardProps) {
  const t = useTranslations("charts");
  const ti = useTranslations("charts.interest");
  const duration = useDurationFormat();
  const rows = analysis.amortizationSchedule;
  const series = useMemo(() => toCumulativeInterestSeries(rows), [rows]);
  const shares = useMemo(() => toCumulativeInterestShares(series), [series]);
  const unit = useChartUnit(currency);
  const shown = unit.percent ? shares : series;
  const modes = usePaymentModeComparison(input, currency);
  const money = (value: Decimal | number) => formatMoney(new Decimal(value), currency);
  const lines: ChartLine<"interest">[] = [
    { dataKey: "interest", name: ti("line"), color: INTEREST_COLOR },
  ];
  const hasPayments = series.payments.length > 0;
  const { totalInterest, lastPeriod } = analysis.summary;

  // One row per year keeps the table readable; the chart has every installment
  const yearly = shown.points.filter(
    (point) =>
      point.period > 0 && (point.period % MONTHS_PER_YEAR === 0 || point.period === lastPeriod),
  );
  const table = {
    columns: [ti("installmentColumn"), ti("line")],
    rows: yearly.map((point) => [String(point.period), unit.format(point.interest)]),
  };

  const paragraphs = [
    ti("total", { total: money(totalInterest), count: lastPeriod, time: duration(lastPeriod) }),
  ];
  if (totalInterest.greaterThan(0)) {
    const halfway = totalInterest.div(2).toNumber();
    const half = series.points.find((point) => point.interest >= halfway);
    if (half && half.period < lastPeriod) {
      paragraphs.push(
        ti("half", {
          period: half.period,
          time: duration(half.period),
          share: formatPercent(new Decimal(half.period).div(lastPeriod), 0),
        }),
      );
    }
    paragraphs.push(ti("why"));
    if (hasPayments) paragraphs.push(ti("afterPayments"));
  }
  const explainer: ExplainerItem[] = [{ paragraphs }];
  if (modes) {
    explainer.push({
      question: ti("modesQuestion"),
      paragraphs: [
        modes.loweredInstallment
          ? ti("modes", {
              termSaved: money(modes.reduceTermSaved),
              installmentSaved: money(modes.reduceInstallmentSaved),
              installment: money(modes.loweredInstallment),
            })
          : ti("modesWithoutInstallment", {
              termSaved: money(modes.reduceTermSaved),
              installmentSaved: money(modes.reduceInstallmentSaved),
            }),
        ti("modesAdvice"),
      ],
    });
  }

  return (
    <ChartCard
      title={ti("title")}
      subtitle={[
        ti(unit.percent ? "subtitlePercent" : "subtitle"),
        hasPayments && t("paymentsMarked"),
      ]
        .filter(Boolean)
        .join(" ")}
      controls={<UnitToggle value={unit.unit} onChange={unit.setUnit} />}
      table={table}
      explainer={explainer}
    >
      <LinesChart
        label={ti("title")}
        description={t("keyboardHint")}
        data={shown.points}
        lines={lines}
        marks={shown.payments.map((payment) => ({
          period: payment.period,
          value: payment.interest,
          color: INTEREST_COLOR,
        }))}
        periodLabel={(period) => t("installment", { period })}
        axisFormat={unit.axisFormat}
        format={unit.format}
        shareScale={unit.percent}
      />
    </ChartCard>
  );
}
