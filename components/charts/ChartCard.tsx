"use client";

import { useTranslations } from "next-intl";
import { useId, useState, type ReactNode } from "react";
import { ChartExplainer, type ExplainerItem } from "./ChartExplainer";
import { ChartLegend, type LegendItem } from "./ChartLegend";
import { DataTableFallback, type ChartTable } from "./DataTableFallback";

interface ChartCardProps {
  title: string;
  subtitle: string;
  /** Inputs that change what this chart simulates */
  controls?: ReactNode;
  legend?: LegendItem[];
  table: ChartTable;
  explainer: ExplainerItem[];
  /** The chart itself, drawn from already computed data */
  children: ReactNode;
  /** True while a newer chart is being computed: the current one stays, faded */
  busy?: boolean;
}

/** Title, chart, legend, a table view (REQ-035) and the explainer (REQ-026). */
export function ChartCard({
  title,
  subtitle,
  controls,
  legend,
  table,
  explainer,
  children,
  busy = false,
}: ChartCardProps) {
  const t = useTranslations("charts");
  const titleId = useId();
  const tableId = useId();
  const [showTable, setShowTable] = useState(false);
  return (
    <figure
      aria-labelledby={titleId}
      className="flex min-w-0 flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4"
    >
      <div>
        <h3 id={titleId} className="text-base font-semibold text-slate-900">
          {title}
        </h3>
        <p className="text-sm text-slate-700">{subtitle}</p>
      </div>
      {controls}
      {legend && legend.length > 1 && <ChartLegend items={legend} />}
      <div aria-busy={busy} className={`transition-opacity ${busy ? "opacity-60" : ""}`}>
        {children}
      </div>
      <div>
        <button
          type="button"
          aria-expanded={showTable}
          aria-controls={tableId}
          onClick={() => setShowTable((shown) => !shown)}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-700"
        >
          {showTable ? t("hideTable") : t("showTable")}
        </button>
      </div>
      <div id={tableId} hidden={!showTable}>
        {showTable && <DataTableFallback caption={title} table={table} />}
      </div>
      <ChartExplainer items={explainer} />
    </figure>
  );
}
