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
import { CHART_COLORS, CHART_HEIGHT } from "@/lib/charts/palette";
import { installmentTicks, SHARE_TICKS } from "@/lib/charts/ticks";
import { ChartTooltip } from "./ChartTooltip";

export interface ChartLine<K extends string> {
  dataKey: K;
  name: string;
  color: string;
}

/** A point drawn over a line, such as an extra payment */
export interface ChartMark {
  period: number;
  value: number;
  color: string;
}

interface LinesChartProps<K extends string> {
  /** Accessible name and keyboard hint of the chart's focusable surface */
  label: string;
  description: string;
  data: ({ period: number } & Partial<Record<K, number>>)[];
  lines: ChartLine<K>[];
  marks?: ChartMark[];
  periodLabel: (period: number) => string;
  axisFormat: (value: number) => string;
  format: (value: number) => string;
  /** Shares from 0 to 1 instead of money: the axis runs from 0% to 100% */
  shareScale?: boolean;
}

/** One or two lines over the installments, sharing one axis and one readout, with optional marks. */
export function LinesChart<K extends string>({
  label,
  description,
  data,
  lines,
  marks = [],
  periodLabel,
  axisFormat,
  format,
  shareScale = false,
}: LinesChartProps<K>) {
  return (
    <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
      <LineChart
        title={label}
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
        {lines.map((line) => (
          <Line
            key={line.dataKey}
            dataKey={line.dataKey}
            name={line.name}
            stroke={line.color}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        ))}
        {marks.map((mark) => (
          <ReferenceDot
            key={mark.period}
            x={mark.period}
            y={mark.value}
            r={5}
            fill={mark.color}
            stroke={CHART_COLORS.surface}
            strokeWidth={2}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
