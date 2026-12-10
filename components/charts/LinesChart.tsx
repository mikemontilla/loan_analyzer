"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_COLORS, CHART_HEIGHT } from "@/lib/charts/palette";
import { installmentTicks, SHARE_TICKS } from "@/lib/charts/ticks";
import { ChartTooltip } from "./ChartTooltip";

export interface ChartLine<K extends string> {
  dataKey: K;
  name: string;
  color: string;
}

interface LinesChartProps<K extends string> {
  /** Accessible name and keyboard hint of the chart's focusable surface */
  label: string;
  description: string;
  data: ({ period: number } & Partial<Record<K, number>>)[];
  lines: ChartLine<K>[];
  /** Installments marked with a dot on the first line, such as extra payments */
  markedPeriods?: number[];
  periodLabel: (period: number) => string;
  axisFormat: (value: number) => string;
  format: (value: number) => string;
  /** Shares from 0 to 1 instead of money: the axis runs from 0% to 100% */
  shareScale?: boolean;
}

/** One or two lines over the installments, sharing one axis and one readout, with optional marks. */
const MARK_RADIUS = 5;

export function LinesChart<K extends string>({
  label,
  description,
  data,
  lines,
  markedPeriods = [],
  periodLabel,
  axisFormat,
  format,
  shareScale = false,
}: LinesChartProps<K>) {
  const marked = new Set(markedPeriods);
  return (
    <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
      <LineChart
        aria-label={label}
        desc={description}
        data={data}
        margin={{ top: 8, right: 12, bottom: 0, left: 0 }}
      >
        <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
        <XAxis
          dataKey="period"
          type="number"
          domain={["dataMin", "dataMax"]}
          ticks={installmentTicks(data[0]?.period ?? 0, data.at(-1)?.period ?? 0)}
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
          content={(props) => <ChartTooltip {...props} title={periodLabel} format={format} />}
        />
        {lines.map((line, index) => (
          <Line
            key={line.dataKey}
            dataKey={line.dataKey}
            name={line.name}
            stroke={line.color}
            strokeWidth={2}
            // The line draws its own marks: one ReferenceDot per mark costs a chart update each
            dot={
              index === 0 && marked.size > 0
                ? ({ cx, cy, payload }) =>
                    marked.has(payload.period) ? (
                      <circle
                        key={payload.period}
                        cx={cx}
                        cy={cy}
                        r={MARK_RADIUS}
                        fill={line.color}
                        stroke={CHART_COLORS.surface}
                        strokeWidth={2}
                      />
                    ) : null
                : false
            }
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
