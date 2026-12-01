"use client";

import { useTranslations } from "next-intl";
import type { RefObject } from "react";
import { SwitchField } from "@/components/form/SwitchField";
import { TextField } from "@/components/form/TextField";
import { DEFAULT_CURRENCY } from "@/lib/format/currency";
import type { SimulationConfigFormValues } from "@/lib/validation/formValues";
import { validateSimulationConfig } from "@/lib/validation/schema";

interface SimulationConfigStepProps {
  values: SimulationConfigFormValues;
  onChange: (values: SimulationConfigFormValues) => void;
  onStart: () => void;
  headingRef?: RefObject<HTMLHeadingElement | null>;
}

// REQ-001/002/003: settings chosen before simulating, applied to every simulation
export function SimulationConfigStep({
  values,
  onChange,
  onStart,
  headingRef,
}: SimulationConfigStepProps) {
  const t = useTranslations("config");
  const tRoot = useTranslations();
  const result = validateSimulationConfig(values);
  const errors = result.success ? {} : result.errors;
  const errorText = (field: string) => (errors[field] ? tRoot(errors[field]) : undefined);
  const update = (patch: Partial<SimulationConfigFormValues>) => onChange({ ...values, ...patch });

  return (
    <section
      aria-labelledby="config-title"
      className="flex flex-col gap-5 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="space-y-1">
        <h2
          id="config-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-xl font-semibold text-slate-900 outline-none"
        >
          {t("title")}
        </h2>
        <p className="text-sm text-slate-700">{t("intro")}</p>
      </div>

      <div className="flex flex-col gap-3">
        <SwitchField
          id="inflation-enabled"
          label={t("inflationLabel")}
          hint={t("inflationHint")}
          checked={values.inflationEnabled}
          onChange={(inflationEnabled) => update({ inflationEnabled })}
        />
        {values.inflationEnabled && (
          <TextField
            id="expected-inflation"
            label={t("expectedInflationLabel")}
            hint={t("expectedInflationHint")}
            value={values.expectedInflation}
            onChange={(expectedInflation) => update({ expectedInflation })}
            error={errorText("expectedInflation")}
            className="sm:max-w-xs"
          />
        )}
      </div>

      <TextField
        id="usury-rate"
        label={t("usuryRateLabel")}
        hint={t("usuryRateHint")}
        value={values.usuryRate}
        onChange={(usuryRate) => update({ usuryRate })}
        error={errorText("usuryRate")}
        className="sm:max-w-xs"
      />

      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium text-slate-800">{t("currencyLabel")}</span>
        <span className="text-sm text-slate-700">
          {t("currencyValue", { code: DEFAULT_CURRENCY })}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onStart}
          disabled={!result.success}
          className="w-full rounded-md bg-blue-700 px-4 py-2.5 font-semibold text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:bg-slate-400 sm:w-auto sm:self-start"
        >
          {t("start")}
        </button>
        <p aria-live="polite" className="text-sm text-slate-700">
          {result.success ? "" : t("startBlocked")}
        </p>
      </div>
    </section>
  );
}
