"use client";

import { useTranslations } from "next-intl";
import type { LoanAnalysis, SimulationConfig } from "@/lib/finance";
import { SummaryCards } from "./SummaryCards";

interface ResultsPanelProps {
  analysis: LoanAnalysis | null;
  config: SimulationConfig;
  isUpdating: boolean;
}

export function ResultsPanel({ analysis, config, isUpdating }: ResultsPanelProps) {
  const t = useTranslations("results");
  return (
    <section
      aria-labelledby="results-title"
      aria-busy={isUpdating}
      className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <h2 id="results-title" className="text-xl font-semibold text-slate-900">
        {t("title")}
      </h2>
      {analysis ? (
        <div className={isUpdating ? "opacity-60 transition-opacity" : "transition-opacity"}>
          <SummaryCards analysis={analysis} currency={config.currency} />
        </div>
      ) : (
        <p className="text-sm text-slate-700">{t("empty")}</p>
      )}
    </section>
  );
}
