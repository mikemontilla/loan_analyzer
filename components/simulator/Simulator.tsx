"use client";

import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";
import { SimulationConfigStep } from "@/components/config/SimulationConfigStep";
import { ExtraPaymentsEditor } from "@/components/extraPayments/ExtraPaymentsEditor";
import { LoanCharts } from "@/components/charts/LoanCharts";
import { useLoanSection } from "@/components/form/fieldErrors";
import { LoanForm } from "@/components/form/LoanForm";
import { ResultsPanel } from "@/components/results/ResultsPanel";
import { UpdatingStatus } from "@/components/results/UpdatingStatus";
import { AmortizationSection } from "@/components/table/AmortizationSection";
import { useLoanAnalysis } from "@/hooks/useLoanAnalysis";
import {
  DEFAULT_CONFIG_FORM_VALUES,
  createDefaultLoanFormValues,
  type LoanFormValues,
  type SimulationConfigFormValues,
} from "@/lib/validation/formValues";
import { validateSimulationConfig } from "@/lib/validation/schema";
import { ConfigSummary } from "./ConfigSummary";

type Step = "config" | "simulate";

export function Simulator() {
  const t = useTranslations("simulator");
  const tLoan = useTranslations("loan.expenses");
  const [step, setStep] = useState<Step>("config");
  const [configValues, setConfigValues] = useState<SimulationConfigFormValues>(
    DEFAULT_CONFIG_FORM_VALUES,
  );
  // Lives here, not in the form, so the loan data survives a visit to the configuration step
  const [loanValues, setLoanValues] = useState<LoanFormValues>(() =>
    createDefaultLoanFormValues(tLoan("lifeInsuranceName")),
  );
  const headingRef = useRef<HTMLHeadingElement>(null);
  const hasMounted = useRef(false);

  // Move focus to the new step's heading so keyboard and screen reader users follow along
  useEffect(() => {
    if (hasMounted.current) headingRef.current?.focus();
    hasMounted.current = true;
  }, [step]);

  const configResult = useMemo(() => validateSimulationConfig(configValues), [configValues]);
  const config = configResult.success ? configResult.data : null;
  const { analysis, input, errors, isUpdating } = useLoanAnalysis(loanValues, config);
  const loanSection = useLoanSection(loanValues, setLoanValues, errors);

  if (step === "config" || !config) {
    return (
      <SimulationConfigStep
        values={configValues}
        onChange={setConfigValues}
        onStart={() => setStep("simulate")}
        headingRef={headingRef}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ConfigSummary config={config} onOpenConfig={() => setStep("config")} />
      <section
        aria-labelledby="loan-title"
        className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <h2
          id="loan-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-xl font-semibold text-slate-900 outline-none"
        >
          {t("loanTitle")}
        </h2>
        <LoanForm {...loanSection} />
      </section>
      <section
        aria-labelledby="extra-payments-title"
        className="flex flex-col gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <h2 id="extra-payments-title" className="text-xl font-semibold text-slate-900">
          {t("extraPaymentsTitle")}
        </h2>
        <ExtraPaymentsEditor {...loanSection} />
      </section>
      {/* Older results stay visible, faded, until the new ones are ready */}
      <div
        aria-busy={isUpdating}
        className={`flex flex-col gap-4 transition-opacity ${isUpdating ? "opacity-60" : ""}`}
      >
        <ResultsPanel analysis={analysis} input={input} config={config} />
        {analysis && input && <LoanCharts analysis={analysis} input={input} config={config} />}
        {analysis && (
          <AmortizationSection rows={analysis.amortizationSchedule} currency={config.currency} />
        )}
      </div>
      <UpdatingStatus active={isUpdating} />
    </div>
  );
}
