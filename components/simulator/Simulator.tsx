"use client";

import { useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { SimulationConfigStep } from "@/components/config/SimulationConfigStep";
import { ExtraPaymentsEditor } from "@/components/extraPayments/ExtraPaymentsEditor";
import { LoanCharts } from "@/components/charts/LoanCharts";
import { useLoanSection } from "@/components/form/fieldErrors";
import { LoanForm } from "@/components/form/LoanForm";
import { ResultsPanel } from "@/components/results/ResultsPanel";
import { UpdatingStatus } from "@/components/results/UpdatingStatus";
import { ShareButton } from "@/components/share/ShareButton";
import { AmortizationSection } from "@/components/table/AmortizationSection";
import { useLoanAnalysis } from "@/hooks/useLoanAnalysis";
import { useScenarioInAddress } from "@/hooks/useScenarioInAddress";
import { decodeScenario, encodeScenario } from "@/lib/share/urlState";
import {
  DEFAULT_CONFIG_FORM_VALUES,
  createDefaultLoanFormValues,
  type LoanFormValues,
  type SimulationConfigFormValues,
} from "@/lib/validation/formValues";
import { validateSimulationConfig } from "@/lib/validation/schema";
import { ConfigSummary } from "./ConfigSummary";

type Step = "config" | "simulate";

const noSubscription = () => () => {};

/**
 * Reads a shared link (REQ-028) once the page is interactive, and again when another link
 * is opened in the same tab; each read starts the simulator from that link's values.
 */
export function Simulator() {
  // The prerendered page can't know the link, so it always shows the configuration step first
  const isHydrated = useSyncExternalStore(
    noSubscription,
    () => true,
    () => false,
  );
  const [linkVersion, setLinkVersion] = useState(0);
  useEffect(() => {
    const openNewLink = () => setLinkVersion((version) => version + 1);
    window.addEventListener("hashchange", openNewLink);
    return () => window.removeEventListener("hashchange", openNewLink);
  }, []);
  return (
    <SimulatorSteps key={isHydrated ? `link-${linkVersion}` : "prerender"} readsLink={isHydrated} />
  );
}

function SimulatorSteps({ readsLink }: { readsLink: boolean }) {
  const t = useTranslations("simulator");
  const tLoan = useTranslations("loan.expenses");
  const [link] = useState(() => (readsLink ? decodeScenario(window.location.hash) : null));
  const shared = link && "form" in link ? link : null;
  const [showLinkError, setShowLinkError] = useState(link !== null && "error" in link);
  const [step, setStep] = useState<Step>(shared ? "simulate" : "config");
  const [configValues, setConfigValues] = useState<SimulationConfigFormValues>(
    () => shared?.config ?? DEFAULT_CONFIG_FORM_VALUES,
  );
  // Lives here, not in the form, so the loan data survives a visit to the configuration step
  const [loanValues, setLoanValues] = useState<LoanFormValues>(
    () => shared?.form ?? createDefaultLoanFormValues(tLoan("lifeInsuranceName")),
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
  // Only a scenario that opens without errors is put in the address or shared
  const shareFragment = useMemo(
    () =>
      config && Object.keys(errors).length === 0 ? encodeScenario(loanValues, configValues) : null,
    [config, errors, loanValues, configValues],
  );
  useScenarioInAddress(step === "simulate" ? shareFragment : null);

  if (step === "config" || !config) {
    return (
      <div className="flex flex-col gap-4">
        {showLinkError && (
          <p
            role="alert"
            className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
          >
            {t("invalidLink")}
          </p>
        )}
        <SimulationConfigStep
          values={configValues}
          onChange={setConfigValues}
          onStart={() => {
            setShowLinkError(false);
            setStep("simulate");
          }}
          headingRef={headingRef}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <ConfigSummary config={config} onOpenConfig={() => setStep("config")}>
        <ShareButton fragment={shareFragment} />
      </ConfigSummary>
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
          <AmortizationSection
            rows={analysis.amortizationSchedule}
            currency={config.currency}
            inflation={config.inflationEnabled ? config.expectedInflation : undefined}
          />
        )}
      </div>
      <UpdatingStatus active={isUpdating} />
    </div>
  );
}
