"use client";

import { useTranslations } from "next-intl";
import { useChartUnit } from "@/hooks/useChartUnit";
import { useDurationFormat } from "@/hooks/useDurationFormat";
import { useMemo, useState } from "react";
import { Decimal, type CurrencyCode, type LoanAnalysis } from "@/lib/finance";
import { toCompositionSeries, toCompositionShares } from "@/lib/charts/series";
import { CHART_COLORS } from "@/lib/charts/palette";
import { formatMoney, formatPercent } from "@/lib/format/format";
import { ChartCard } from "./ChartCard";
import { ChoiceToggle } from "./ChoiceToggle";
import { CompositionAreaChart } from "./CompositionAreaChart";
import type { ExplainerItem } from "./ChartExplainer";
import { CompositionChart, type CompositionBar } from "./CompositionChart";
import { UnitToggle } from "./UnitToggle";

interface CompositionCardProps {
  analysis: LoanAnalysis;
  currency: CurrencyCode;
}

type Grouping = "year" | "month";

// REQ-022, REQ-026
export function CompositionCard({ analysis, currency }: CompositionCardProps) {
  const t = useTranslations("charts");
  const tc = useTranslations("charts.composition");
  const duration = useDurationFormat();
  const rows = analysis.amortizationSchedule;
  const yearly = useMemo(() => toCompositionSeries(rows), [rows]);
  // Long loans are grouped by year; they can also be seen installment by installment
  const canShowMonths = yearly.grouping === "year";
  const [grouping, setGrouping] = useState<Grouping>("year");
  const byMonth = canShowMonths && grouping === "month";
  const monthly = useMemo(
    () => (byMonth ? toCompositionSeries(rows, Number.POSITIVE_INFINITY) : null),
    [byMonth, rows],
  );
  const series = monthly ?? yearly;
  const shares = useMemo(() => toCompositionShares(series), [series]);
  const unit = useChartUnit(currency);
  const shown = unit.percent ? shares : series;
  const money = (value: Decimal | number) => formatMoney(new Decimal(value), currency);
  const byYear = series.grouping === "year";
  const keyLabel = (key: number) =>
    byYear ? t("year", { year: key }) : t("installment", { period: key });

  // Interest in the warm hue reads as the cost; principal in blue as what you pay down
  const bars: CompositionBar[] = [
    { dataKey: "interest", name: tc("interest"), color: CHART_COLORS.series2 },
    { dataKey: "principal", name: tc("principal"), color: CHART_COLORS.series1 },
  ];
  if (analysis.summary.totalMonthlyExpenses.greaterThan(0)) {
    bars.push({
      dataKey: "monthlyExpenses",
      name: tc("monthlyExpenses"),
      color: CHART_COLORS.series3,
    });
  }

  const table = {
    columns: [byYear ? tc("yearColumn") : tc("installmentColumn"), ...bars.map((bar) => bar.name)],
    rows: shown.points.map((point) => [
      String(point.key),
      ...bars.map((bar) => unit.format(point[bar.dataKey])),
    ]),
  };

  const explainer: ExplainerItem[] = [];
  const first = rows[0];
  if (first && first.installment.greaterThan(0)) {
    const crossover = rows.find((row) => row.principalPaid.greaterThan(row.interest))?.period;
    explainer.push({
      paragraphs: [
        tc("firstInstallment", {
          installment: money(first.installment),
          interest: money(first.interest),
          share: formatPercent(first.interest.div(first.installment), 0),
          principal: money(first.principalPaid),
        }),
        ...(crossover === undefined
          ? []
          : [
              crossover === first.period
                ? tc("crossoverFirst")
                : tc("crossover", { period: crossover, time: duration(crossover) }),
            ]),
        tc("why"),
      ],
    });
  }
  const lastKey = series.points.at(-1)?.key;
  if (analysis.savings && lastKey !== undefined) {
    explainer.push({
      paragraphs: [
        byYear
          ? tc("extraPaymentsYear", { year: lastKey })
          : tc("extraPaymentsInstallment", { period: lastKey, time: duration(lastKey) }),
      ],
    });
  }

  return (
    <ChartCard
      title={tc("title")}
      subtitle={
        byYear
          ? tc(unit.percent ? "subtitleYearPercent" : "subtitleYear")
          : tc(unit.percent ? "subtitleInstallmentPercent" : "subtitleInstallment")
      }
      controls={
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {canShowMonths && (
            <ChoiceToggle<Grouping>
              label={tc("groupingLabel")}
              options={[
                { value: "year", label: tc("groupingYear") },
                { value: "month", label: tc("groupingMonth") },
              ]}
              value={grouping}
              onChange={setGrouping}
            />
          )}
          <UnitToggle value={unit.unit} onChange={unit.setUnit} />
        </div>
      }
      legend={bars.map((bar) => ({ label: bar.name, color: bar.color, shape: "rect" }))}
      table={table}
      explainer={explainer}
    >
      {byMonth ? (
        <CompositionAreaChart
          label={tc("title")}
          description={t("keyboardHint")}
          series={shown}
          bars={bars}
          keyLabel={keyLabel}
          axisFormat={unit.axisFormat}
          format={unit.format}
          shareScale={unit.percent}
        />
      ) : (
        <CompositionChart
          label={tc("title")}
          description={t("keyboardHint")}
          series={shown}
          bars={bars}
          keyLabel={keyLabel}
          axisFormat={unit.axisFormat}
          format={unit.format}
          shareScale={unit.percent}
        />
      )}
    </ChartCard>
  );
}
