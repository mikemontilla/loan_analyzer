"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { SimulationConfigStep } from "@/components/config/SimulationConfigStep";
import {
  DEFAULT_CONFIG_FORM_VALUES,
  type SimulationConfigFormValues,
} from "@/lib/validation/formValues";
import { validateSimulationConfig } from "@/lib/validation/schema";
import { ConfigSummary } from "./ConfigSummary";

type Step = "config" | "simulate";

export function Simulator() {
  const t = useTranslations("simulator");
  const [step, setStep] = useState<Step>("config");
  const [configValues, setConfigValues] = useState<SimulationConfigFormValues>(
    DEFAULT_CONFIG_FORM_VALUES,
  );
  const headingRef = useRef<HTMLHeadingElement>(null);
  const hasMounted = useRef(false);

  // Move focus to the new step's heading so keyboard and screen reader users follow along
  useEffect(() => {
    if (hasMounted.current) headingRef.current?.focus();
    hasMounted.current = true;
  }, [step]);

  const config = validateSimulationConfig(configValues);

  if (step === "config" || !config.success) {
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
      <ConfigSummary config={config.data} onOpenConfig={() => setStep("config")} />
      <section
        aria-labelledby="loan-title"
        className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <h2
          id="loan-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-xl font-semibold text-slate-900 outline-none"
        >
          {t("loanTitle")}
        </h2>
      </section>
    </div>
  );
}
