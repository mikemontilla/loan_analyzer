"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { AmortizationSystem, LifeInsurance } from "@/lib/finance";
import { DEFAULT_LOAN_FORM_VALUES } from "@/lib/validation/formValues";
import type { LoanSectionProps } from "./fieldErrors";
import { MoneyInput } from "./MoneyInput";
import { SelectField } from "./SelectField";
import { TextField } from "./TextField";

const SYSTEMS: AmortizationSystem[] = ["fixedInstallment", "constantPrincipal"];
const INSURANCE_KINDS: LifeInsurance["kind"][] = ["monthlyRate", "fixedAmount"];
const INSURANCE_BASES: LifeInsurance["base"][] = ["balance", "principal"];

const ADVANCED_FIELDS = [
  "system",
  "lifeInsuranceKind",
  "lifeInsuranceValue",
  "lifeInsuranceBase",
  "otherMonthlyCharges",
  "upfrontCosts",
] as const;

// REQ-009 to REQ-012: settings with defaults, kept out of the way of the basic form
export function AdvancedOptions({ values, update, errorText, markVisited }: LoanSectionProps) {
  const t = useTranslations("loan.advanced");
  // Reopen when coming back to the form with advanced values already set
  const [open, setOpen] = useState(() =>
    ADVANCED_FIELDS.some((field) => values[field] !== DEFAULT_LOAN_FORM_VALUES[field]),
  );
  const isRate = values.lifeInsuranceKind === "monthlyRate";
  const InsuranceInput = isRate ? TextField : MoneyInput;

  return (
    <details
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      className="rounded-md border border-slate-200"
    >
      <summary className="cursor-pointer rounded-md px-4 py-3 font-semibold text-blue-800 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
        {t("title")}
      </summary>
      <div className="flex flex-col gap-5 border-t border-slate-200 p-4">
        <SelectField
          id="system"
          label={t("systemLabel")}
          value={values.system}
          options={SYSTEMS.map((system) => ({ value: system, label: t(`systems.${system}`) }))}
          onChange={(system) => update({ system })}
          className="sm:max-w-sm"
        />

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 text-sm font-semibold text-slate-900">
            {t("insuranceTitle")}
          </legend>
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField
              id="life-insurance-kind"
              label={t("insuranceKindLabel")}
              value={values.lifeInsuranceKind}
              options={INSURANCE_KINDS.map((kind) => ({
                value: kind,
                label: t(`insuranceKinds.${kind}`),
              }))}
              // The old value means something else under the new kind (% vs pesos)
              onChange={(lifeInsuranceKind) =>
                update({ lifeInsuranceKind, lifeInsuranceValue: "" })
              }
            />
            <InsuranceInput
              id="life-insurance-value"
              label={isRate ? t("insuranceRateLabel") : t("insuranceAmountLabel")}
              hint={isRate ? t("insuranceRateHint") : undefined}
              value={values.lifeInsuranceValue}
              onChange={(lifeInsuranceValue) => update({ lifeInsuranceValue })}
              onBlur={() => markVisited("lifeInsuranceValue")}
              error={errorText("lifeInsuranceValue")}
            />
            {isRate && (
              <SelectField
                id="life-insurance-base"
                label={t("insuranceBaseLabel")}
                value={values.lifeInsuranceBase}
                options={INSURANCE_BASES.map((base) => ({
                  value: base,
                  label: t(`insuranceBases.${base}`),
                }))}
                onChange={(lifeInsuranceBase) => update({ lifeInsuranceBase })}
              />
            )}
          </div>
          {isRate && <p className="text-sm text-slate-700">{t("insuranceBaseNote")}</p>}
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <MoneyInput
            id="other-monthly-charges"
            label={t("otherChargesLabel")}
            hint={t("otherChargesHint")}
            value={values.otherMonthlyCharges}
            onChange={(otherMonthlyCharges) => update({ otherMonthlyCharges })}
            onBlur={() => markVisited("otherMonthlyCharges")}
            error={errorText("otherMonthlyCharges")}
          />
          <MoneyInput
            id="upfront-costs"
            label={t("upfrontCostsLabel")}
            hint={t("upfrontCostsHint")}
            value={values.upfrontCosts}
            onChange={(upfrontCosts) => update({ upfrontCosts })}
            onBlur={() => markVisited("upfrontCosts")}
            error={errorText("upfrontCosts")}
          />
        </div>
      </div>
    </details>
  );
}
