import type { TooltipContentProps } from "recharts";

interface ChartTooltipProps extends TooltipContentProps {
  title: (label: number) => string;
  format: (value: number) => string;
  /** Series colors by dataKey, for marks whose edge is the surface color (areas, stacked bars) */
  colors?: Record<string, string>;
}

/** One readout for every series at the hovered position: value first, series name second. */
export function ChartTooltip({ active, payload, label, title, format, colors }: ChartTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm shadow-md">
      <p className="mb-1 text-slate-700">{title(Number(label))}</p>
      <ul className="flex flex-col gap-0.5">
        {payload
          .filter((item) => typeof item.value === "number")
          .map((item) => (
            <li key={String(item.dataKey)} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="h-0.5 w-3 rounded-full"
                style={{ backgroundColor: colors?.[String(item.dataKey)] ?? item.color }}
              />
              <span className="font-semibold text-slate-900 tabular-nums">
                {format(Number(item.value))}
              </span>
              <span className="text-slate-700">{item.name}</span>
            </li>
          ))}
      </ul>
    </div>
  );
}
