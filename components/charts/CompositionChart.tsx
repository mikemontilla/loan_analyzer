"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { CompositionSeries } from "@/lib/charts/series";
import { CHART_COLORS, CHART_HEIGHT, MAX_BAR_SIZE } from "@/lib/charts/palette";
import { SHARE_TICKS } from "@/lib/charts/ticks";
import { ChartTooltip } from "./ChartTooltip";

export interface CompositionBar {
  dataKey: "interest" | "principal" | "monthlyExpenses";
  name: string;
  color: string;
}

interface CompositionChartProps {
  /** Accessible name and keyboard hint of the chart's focusable surface */
  label: string;
  description: string;
  series: CompositionSeries;
  bars: CompositionBar[];
  keyLabel: (key: number) => string;
  axisFormat: (value: number) => string;
  format: (value: number) => string;
  /** Shares from 0 to 1 instead of money: the axis runs from 0% to 100% */
  shareScale?: boolean;
}

const TOP_RADIUS: [number, number, number, number] = [4, 4, 0, 0];

// REQ-022: stacked bars, interest on the baseline so its early weight is plain to see
export function CompositionChart({
  label,
  description,
  series,
  bars,
  keyLabel,
  axisFormat,
  format,
  shareScale = false,
}: CompositionChartProps) {
  const colors = Object.fromEntries(bars.map((bar) => [bar.dataKey, bar.color]));
  return (
    <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
      <BarChart
        aria-label={label}
        desc={description}
        data={series.points}
        margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
      >
        <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
        <XAxis
          dataKey="key"
          tickLine={false}
          stroke={CHART_COLORS.axis}
          tick={{ fill: CHART_COLORS.tick, fontSize: 12 }}
          minTickGap={8}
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
          cursor={{ fill: CHART_COLORS.grid, fillOpacity: 0.5 }}
          content={(props) => (
            <ChartTooltip {...props} title={keyLabel} format={format} colors={colors} />
          )}
        />
        {bars.map((bar, index) => (
          <Bar
            key={bar.dataKey}
            dataKey={bar.dataKey}
            name={bar.name}
            stackId="payment"
            fill={bar.color}
            // A 1px surface stroke on each segment leaves the 2px gap between stacked fills
            stroke={CHART_COLORS.surface}
            strokeWidth={1}
            maxBarSize={MAX_BAR_SIZE}
            radius={index === bars.length - 1 ? TOP_RADIUS : 0}
            isAnimationActive={false}
          />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}
