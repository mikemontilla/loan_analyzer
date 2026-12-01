"use client";

import { useTranslations } from "next-intl";
import type { LoanAnalysis, LoanInput, SimulationConfig } from "@/lib/finance";
import { CurrentLoanNotice } from "./CurrentLoanNotice";
import { RateEquivalences } from "./RateEquivalences";
import { SummaryCards } from "./SummaryCards";
import { UsuryAlert } from "./UsuryAlert";

interface ResultsPanelProps {
  analysis: LoanAnalysis | null;
  input: LoanInput | null;
  config: SimulationConfig;
  isUpdating: boolean;
}

export function ResultsPanel({ analysis, input, config, isUpdating }: ResultsPanelProps) {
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
      {analysis && input ? (
        <div className={`flex flex-col gap-5 transition-opacity ${isUpdating ? "opacity-60" : ""}`}>
          {analysis.usuryExceeded && config.usuryRate && (
            <UsuryAlert
              effectiveAnnualRate={analysis.rates.effectiveAnnualRate}
              usuryRate={config.usuryRate}
            />
          )}
          {analysis.currentLoan && input.currentLoan && (
            <CurrentLoanNotice
              status={analysis.currentLoan}
              currentPeriod={input.currentLoan.currentPeriod}
              lastPeriod={analysis.summary.lastPeriod}
              currency={config.currency}
            />
          )}
          <SummaryCards analysis={analysis} input={input} currency={config.currency} />
          <RateEquivalences rates={analysis.rates} rateType={input.rate.type} />
        </div>
      ) : (
        <p className="text-sm text-slate-700">{t("empty")}</p>
      )}
    </section>
  );
}
