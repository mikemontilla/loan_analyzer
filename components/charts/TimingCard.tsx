"use client";

import { useTranslations } from "next-intl";
import { useDurationFormat } from "@/hooks/useDurationFormat";
import { useId, useMemo, useState } from "react";
import { MoneyInput } from "@/components/form/MoneyInput";
import { SelectField } from "@/components/form/SelectField";
import { useTimingSimulation } from "@/hooks/useTimingSimulation";
import { toTimingSeries } from "@/lib/charts/series";
import { CHART_COLORS } from "@/lib/charts/palette";
import {
  Decimal,
  type ExtraPaymentMode,
  type LoanAnalysis,
  type LoanInput,
  type SimulationConfig,
  type TimingPoint,
} from "@/lib/finance";
import {
  formatCompactMoney,
  formatMoney,
  formatPercent,
  groupThousandsInput,
  parseLocaleNumber,
} from "@/lib/format/format";
import { ChartCard } from "./ChartCard";
import type { ExplainerItem } from "./ChartExplainer";
import { LinesChart, type ChartLine } from "./LinesChart";

/** Without extra payments the card simulates 10% of the loan, like the spec's $10.000.000 example */
const DEFAULT_SHARE_OF_PRINCIPAL = new Decimal("0.1");
const EARLY_PERIOD = 12;
const LATE_SHARE = 5 / 6;

interface TimingCardProps {
  analysis: LoanAnalysis;
  input: LoanInput;
  config: SimulationConfig;
}

/** The sampled points closest to installment 12, mid-term and five sixths of the term. */
function comparisonPoints(points: TimingPoint[], termMonths: number): TimingPoint[] {
  const targets = [EARLY_PERIOD, Math.round(termMonths / 2), Math.round(termMonths * LATE_SHARE)];
  const chosen = new Map<number, TimingPoint>();
  for (const target of targets) {
    const nearest = points.reduce<TimingPoint | undefined>(
      (best, point) =>
        !best || Math.abs(point.period - target) < Math.abs(best.period - target) ? point : best,
      undefined,
    );
    if (nearest) chosen.set(nearest.period, nearest);
  }
  return [...chosen.values()].sort((a, b) => a.period - b.period);
}

// REQ-024, REQ-026
export function TimingCard({ analysis, input, config }: TimingCardProps) {
  const t = useTranslations("charts.timing");
  const tModes = useTranslations("extraPayments.modes");
  const tCharts = useTranslations("charts");
  const duration = useDurationFormat();
  const id = useId();
  const firstPayment = input.extraPayments[0];
  const defaultAmount = firstPayment?.amount ?? input.principal.times(DEFAULT_SHARE_OF_PRINCIPAL);
  // null follows the user's first extra payment until they type their own amount here
  const [amountText, setAmountText] = useState<string | null>(null);
  const [modeChoice, setModeChoice] = useState<ExtraPaymentMode | null>(null);
  const shownAmount = amountText ?? groupThousandsInput(defaultAmount.toFixed(0));
  const mode = modeChoice ?? firstPayment?.mode ?? "reduceTerm";
  const parsed = parseLocaleNumber(shownAmount);
  const amount = parsed && parsed.greaterThan(0) ? parsed : null;
  const { result: simulation, isUpdating } = useTimingSimulation(input, amount, mode, config);
  const series = useMemo(() => (simulation ? toTimingSeries(simulation.points) : []), [simulation]);

  const money = (value: Decimal | number) => formatMoney(new Decimal(value), config.currency);
  const hasToday = series.some((point) => point.savedToday !== undefined);
  const lines: ChartLine<"saved" | "savedToday">[] = [
    { dataKey: "saved", name: t("saved"), color: CHART_COLORS.series1 },
    ...(hasToday
      ? [{ dataKey: "savedToday" as const, name: t("savedToday"), color: CHART_COLORS.series3 }]
      : []),
  ];
  const table = {
    columns: [t("periodColumn"), ...lines.map((line) => line.name)],
    rows: series.map((point) => [
      String(point.period),
      ...lines.map((line) => money(point[line.dataKey] ?? 0)),
    ]),
  };

  const explainer: ExplainerItem[] = [];
  if (simulation && amount) {
    const compared = comparisonPoints(simulation.points, input.termMonths);
    const values = {
      amount: money(amount),
      ...Object.fromEntries(
        compared.flatMap((point, index) => [
          [`period${index + 1}`, point.period],
          [`time${index + 1}`, duration(point.period)],
          [`saved${index + 1}`, money(point.interestSaved)],
        ]),
      ),
    };
    explainer.push({
      question: t("earlyQuestion"),
      paragraphs: [
        ...(compared.length === 3 ? [t("earlyThree", values)] : []),
        ...(compared.length === 2 ? [t("earlyTwo", values)] : []),
        t("earlyYield", { rate: formatPercent(analysis.rates.effectiveAnnualRate) }),
      ],
    });
    const small = simulation.smallPayments;
    if (small) {
      explainer.push({
        question: t("smallQuestion"),
        paragraphs: [
          t("small", {
            monthly: money(small.monthly),
            monthlySaved: money(small.monthlySaved),
            monthlyEnd: small.monthlyEnd,
            monthlyEndTime: duration(small.monthlyEnd),
            term: input.termMonths,
            termTime: duration(input.termMonths),
            annual: money(small.annual),
            annualSaved: money(small.annualSaved),
          }),
          t("smallAdvice"),
        ],
      });
    }
  }
  explainer.push({ question: t("feesQuestion"), paragraphs: [t("fees")] });

  return (
    <ChartCard
      busy={isUpdating}
      title={t("title")}
      subtitle={t("subtitle")}
      controls={
        <div className="grid gap-3 sm:grid-cols-2">
          <MoneyInput
            id={`${id}-amount`}
            label={t("amountLabel")}
            value={shownAmount}
            onChange={(text) => setAmountText(text)}
            error={amount ? undefined : t("invalidAmount")}
          />
          <SelectField<ExtraPaymentMode>
            id={`${id}-mode`}
            label={t("modeLabel")}
            value={mode}
            onChange={setModeChoice}
            options={[
              { value: "reduceTerm", label: tModes("reduceTerm") },
              { value: "reduceInstallment", label: tModes("reduceInstallment") },
            ]}
          />
        </div>
      }
      legend={lines.map((line) => ({ label: line.name, color: line.color, shape: "line" }))}
      table={table}
      explainer={explainer}
    >
      <LinesChart
        label={t("title")}
        description={tCharts("keyboardHint")}
        data={series}
        lines={lines}
        periodLabel={(period) => t("tooltipTitle", { period })}
        axisFormat={(value) => formatCompactMoney(new Decimal(value), config.currency)}
        format={(value) => money(value)}
      />
    </ChartCard>
  );
}
