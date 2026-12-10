"use client";

import { useTranslations } from "next-intl";
import { memo } from "react";
import type { LoanAnalysis, LoanInput, SimulationConfig } from "@/lib/finance";
import { BalanceCard } from "./BalanceCard";
import { CompositionCard } from "./CompositionCard";
import { InterestCard } from "./InterestCard";
import { TimingCard } from "./TimingCard";
import { TodayPaymentsCard } from "./TodayPaymentsCard";

interface LoanChartsProps {
  analysis: LoanAnalysis;
  input: LoanInput;
  config: SimulationConfig;
}

// REQ-022 to REQ-026: the charts, each with its table view and explanation
// Memoized: typing re-renders the form, not the charts, until the analysis changes (REQ-029)
export const LoanCharts = memo(function LoanCharts({ analysis, input, config }: LoanChartsProps) {
  const t = useTranslations("charts");
  return (
    <section
      aria-labelledby="charts-title"
      className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <h2 id="charts-title" className="text-xl font-semibold text-slate-900">
        {t("title")}
      </h2>
      <div className="flex flex-col gap-4">
        <CompositionCard analysis={analysis} currency={config.currency} />
        <BalanceCard analysis={analysis} termMonths={input.termMonths} currency={config.currency} />
        <InterestCard analysis={analysis} input={input} currency={config.currency} />
        <TimingCard analysis={analysis} input={input} config={config} />
        {config.inflationEnabled && config.expectedInflation && (
          <TodayPaymentsCard
            analysis={analysis}
            inflation={config.expectedInflation}
            currency={config.currency}
          />
        )}
      </div>
    </section>
  );
});
