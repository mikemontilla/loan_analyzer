"use client";

import { useTranslations } from "next-intl";
import { memo } from "react";
import type { LoanAnalysis, LoanInput, SimulationConfig } from "@/lib/finance";
import { RateEquivalences } from "./RateEquivalences";
import { SavingsBanner } from "./SavingsBanner";
import { SummaryCards } from "./SummaryCards";
import { TodayPesosCards } from "./TodayPesosCards";
import { UsuryAlert } from "./UsuryAlert";

interface ResultsPanelProps {
  analysis: LoanAnalysis | null;
  input: LoanInput | null;
  config: SimulationConfig;
}

/** Memoized: typing re-renders the form, not the results, until the analysis changes (REQ-029) */
export const ResultsPanel = memo(function ResultsPanel({
  analysis,
  input,
  config,
}: ResultsPanelProps) {
  const t = useTranslations("results");
  return (
    <section
      aria-labelledby="results-title"
      className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <h2 id="results-title" className="text-xl font-semibold text-slate-900">
        {t("title")}
      </h2>
      {analysis && input ? (
        <div className="flex flex-col gap-5">
          {analysis.usuryExceeded && config.usuryRate && (
            <UsuryAlert
              effectiveAnnualRate={analysis.rates.effectiveAnnualRate}
              usuryRate={config.usuryRate}
            />
          )}
          <SavingsBanner analysis={analysis} input={input} currency={config.currency} />
          <SummaryCards analysis={analysis} input={input} currency={config.currency} />
          {analysis.today && config.expectedInflation && (
            <TodayPesosCards
              today={analysis.today}
              inflation={config.expectedInflation}
              compare={Boolean(analysis.savings)}
              currency={config.currency}
            />
          )}
          <RateEquivalences rates={analysis.rates} rateType={input.rate.type} />
        </div>
      ) : (
        <p className="text-sm text-slate-700">{t("empty")}</p>
      )}
    </section>
  );
});
