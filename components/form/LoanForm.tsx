"use client";

import { useTranslations } from "next-intl";
import type { RateType } from "@/lib/finance";
import { AdvancedOptions } from "./AdvancedOptions";
import type { LoanSectionProps } from "./fieldErrors";
import { MoneyInput } from "./MoneyInput";
import { SelectField } from "./SelectField";
import { TextField } from "./TextField";

const RATE_TYPES: RateType[] = ["effectiveAnnual", "monthly", "nominalAnnualMonthly"];

// REQ-005/006/008: basic loan data
export function LoanForm(section: LoanSectionProps) {
  const t = useTranslations("loan");
  const { values, update, errorText, markVisited } = section;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MoneyInput
          id="principal"
          label={t("principalLabel")}
          hint={t("principalHint")}
          value={values.principal}
          onChange={(principal) => update({ principal })}
          onBlur={() => markVisited("principal")}
          error={errorText("principal")}
        />
        <TextField
          id="rate"
          label={t("rateLabel")}
          hint={t("rateHint")}
          value={values.rate}
          onChange={(rate) => update({ rate })}
          onBlur={() => markVisited("rate")}
          error={errorText("rate")}
        />
        <SelectField
          id="rate-type"
          label={t("rateTypeLabel")}
          value={values.rateType}
          options={RATE_TYPES.map((type) => ({ value: type, label: t(`rateTypes.${type}`) }))}
          onChange={(rateType) => update({ rateType })}
        />
        <TextField
          id="term-months"
          label={t("termLabel")}
          hint={t("termHint")}
          inputMode="numeric"
          value={values.termMonths}
          onChange={(termMonths) => update({ termMonths })}
          onBlur={() => markVisited("termMonths")}
          error={errorText("termMonths")}
        />
      </div>
      <AdvancedOptions {...section} />
    </div>
  );
}
