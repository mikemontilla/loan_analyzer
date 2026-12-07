"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { BalanceSeries } from "@/lib/charts/series";
import { CHART_COLORS, CHART_HEIGHT } from "@/lib/charts/palette";
import { installmentTicks } from "@/lib/charts/ticks";
import { ChartTooltip } from "./ChartTooltip";

interface BalanceChartProps {
  /** Accessible name and keyboard hint of the chart's focusable surface */
  label: string;
  description: string;
  series: BalanceSeries;
  /** Two lines with extra payments; otherwise only the loan's own balance */
  compare: boolean;
  names: { withExtra: string; withoutExtra: string; balance: string };
  periodLabel: (period: number) => string;
  axisMoney: (value: number) => string;
  money: (value: number) => string;
}

// REQ-023: balance after each installment, with a mark where each extra payment lands
export function BalanceChart({
  label,
  description,
  series,
  compare,
  names,
  periodLabel,
  axisMoney,
  money,
}: BalanceChartProps) {
  return (
    <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
      <LineChart
        title={label}
        desc={description}
        data={series.points}
        margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
      >
        <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
        <XAxis
          dataKey="period"
          type="number"
          domain={[0, "dataMax"]}
          ticks={installmentTicks(0, series.points.at(-1)?.period ?? 0)}
          tickLine={false}
          stroke={CHART_COLORS.axis}
          tick={{ fill: CHART_COLORS.tick, fontSize: 12 }}
        />
        <YAxis
          tickFormatter={axisMoney}
          axisLine={false}
          tickLine={false}
          width={72}
          tick={{ fill: CHART_COLORS.tick, fontSize: 12 }}
        />
        <Tooltip
          cursor={{ stroke: CHART_COLORS.axis }}
          content={(props) => <ChartTooltip {...props} title={periodLabel} format={money} />}
        />
        {compare && (
          <Line
            dataKey="withoutExtra"
            name={names.withoutExtra}
            stroke={CHART_COLORS.reference}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        )}
        <Line
          dataKey={compare ? "withExtra" : "withoutExtra"}
          name={compare ? names.withExtra : names.balance}
          stroke={CHART_COLORS.series1}
          strokeWidth={2}
          dot={false}
          connectNulls={false}
          isAnimationActive={false}
        />
        {series.payments.map((payment) => (
          <ReferenceDot
            key={payment.period}
            x={payment.period}
            y={payment.balance}
            r={5}
            fill={CHART_COLORS.series1}
            stroke={CHART_COLORS.surface}
            strokeWidth={2}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
