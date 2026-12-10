export interface LegendItem {
  label: string;
  color: string;
  /** Mirrors the mark: a rect for bars, a short line for lines */
  shape: "rect" | "line";
}

/** Shown whenever a chart has two or more series, so identity never rests on color alone. */
export function ChartLegend({ items }: { items: LegendItem[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-700">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={item.shape === "rect" ? "h-2.5 w-2.5 rounded-sm" : "h-0.5 w-3 rounded-full"}
            style={{ backgroundColor: item.color }}
          />
          {item.label}
        </li>
      ))}
    </ul>
  );
}
