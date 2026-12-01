"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { RateType } from "@/lib/finance";
import type { LoanFormValues } from "@/lib/validation/formValues";
import type { FieldErrors } from "@/lib/validation/schema";
import { AdvancedOptions } from "./AdvancedOptions";
import { CurrentLoanFields } from "./CurrentLoanFields";
import type { LoanSectionProps, LoanTextField } from "./fieldErrors";
import { MoneyInput } from "./MoneyInput";
import { SelectField } from "./SelectField";
import { TextField } from "./TextField";

const RATE_TYPES: RateType[] = ["effectiveAnnual", "monthly", "nominalAnnualMonthly"];

interface LoanFormProps {
  values: LoanFormValues;
  onChange: (values: LoanFormValues) => void;
  errors: FieldErrors;
}

// REQ-005/006/008: basic loan data
export function LoanForm({ values, onChange, errors }: LoanFormProps) {
  const t = useTranslations("loan");
  const tRoot = useTranslations();
  const [visited, setVisited] = useState<ReadonlySet<LoanTextField>>(new Set());

  const update = (patch: Partial<LoanFormValues>) => onChange({ ...values, ...patch });
  const markVisited = (field: LoanTextField) =>
    setVisited((current) => new Set(current).add(field));
  // REQ-030: an empty field is only flagged once the user has left it, not while the form is new
  const errorText = (field: LoanTextField) => {
    const key = errors[field];
    if (!key || (values[field] === "" && !visited.has(field))) return undefined;
    return tRoot(key);
  };
  const section: LoanSectionProps = { values, update, errorText, markVisited };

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
      <CurrentLoanFields {...section} />
      <AdvancedOptions {...section} />
    </div>
  );
}
