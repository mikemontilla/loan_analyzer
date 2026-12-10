"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CompositionSeries } from "@/lib/charts/series";
import { CHART_COLORS, CHART_HEIGHT } from "@/lib/charts/palette";
import { installmentTicks, SHARE_TICKS } from "@/lib/charts/ticks";
import { ChartTooltip } from "./ChartTooltip";
import type { CompositionBar } from "./CompositionChart";

interface CompositionAreaChartProps {
  /** Accessible name and keyboard hint of the chart's focusable surface */
  label: string;
  description: string;
  /** One point per installment */
  series: CompositionSeries;
  bars: CompositionBar[];
  keyLabel: (key: number) => string;
  axisFormat: (value: number) => string;
  format: (value: number) => string;
  /** Shares from 0 to 1 instead of money: the axis runs from 0% to 100% */
  shareScale?: boolean;
}

/**
 * REQ-022 by installment: stacked areas instead of 240+ bars. Each part is a single path,
 * so drawing costs the same for 24 or 360 installments, and thin bars would be unreadable.
 */
export function CompositionAreaChart({
  label,
  description,
  series,
  bars,
  keyLabel,
  axisFormat,
  format,
  shareScale = false,
}: CompositionAreaChartProps) {
  const first = series.points[0]?.key ?? 1;
  const last = series.points.at(-1)?.key ?? 1;
  const colors = Object.fromEntries(bars.map((bar) => [bar.dataKey, bar.color]));
  return (
    <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
      <AreaChart
        aria-label={label}
        desc={description}
        data={series.points}
        margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
      >
        <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
        <XAxis
          dataKey="key"
          type="number"
          domain={[first, last]}
          ticks={installmentTicks(first, last)}
          tickLine={false}
          stroke={CHART_COLORS.axis}
          tick={{ fill: CHART_COLORS.tick, fontSize: 12 }}
        />
        <YAxis
          tickFormatter={axisFormat}
          domain={shareScale ? [0, 1] : undefined}
          ticks={shareScale ? SHARE_TICKS : undefined}
          axisLine={false}
          tickLine={false}
          width={72}
          tick={{ fill: CHART_COLORS.tick, fontSize: 12 }}
        />
        <Tooltip
          cursor={{ stroke: CHART_COLORS.axis }}
          content={(props) => (
            <ChartTooltip {...props} title={keyLabel} format={format} colors={colors} />
          )}
        />
        {bars.map((bar) => (
          <Area
            key={bar.dataKey}
            dataKey={bar.dataKey}
            name={bar.name}
            stackId="payment"
            type="linear"
            fill={bar.color}
            fillOpacity={1}
            // A surface-colored edge keeps the boundary between stacked parts crisp
            stroke={CHART_COLORS.surface}
            strokeWidth={1}
            activeDot={{ r: 4, stroke: CHART_COLORS.surface, strokeWidth: 2, fill: bar.color }}
            isAnimationActive={false}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
}
