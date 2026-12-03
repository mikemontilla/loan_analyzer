"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { AmortizationSystem } from "@/lib/finance";
import { LIFE_INSURANCE_EXPENSE_ID, type LoanFormValues } from "@/lib/validation/formValues";
import type { LoanSectionProps } from "./fieldErrors";
import { MoneyInput } from "./MoneyInput";
import { MonthlyExpensesEditor } from "./MonthlyExpensesEditor";
import { SelectField } from "./SelectField";

const SYSTEMS: AmortizationSystem[] = ["fixedInstallment", "constantPrincipal"];

/** True when the user changed anything from a new form's advanced defaults. */
function hasAdvancedValues(values: LoanFormValues): boolean {
  const [first, ...others] = values.monthlyExpenses;
  const untouchedExpenses =
    others.length === 0 &&
    first?.id === LIFE_INSURANCE_EXPENSE_ID &&
    first.value === "" &&
    first.kind === "balanceRate";
  return values.system !== "fixedInstallment" || values.upfrontCosts !== "" || !untouchedExpenses;
}

// REQ-009, REQ-010, REQ-012: settings with defaults, kept out of the way of the basic form
export function AdvancedOptions({
  values,
  update,
  errorText,
  markVisited,
  errorAt,
}: LoanSectionProps) {
  const t = useTranslations("loan.advanced");
  // Reopen when coming back to the form with advanced values already set
  const [open, setOpen] = useState(() => hasAdvancedValues(values));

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
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            id="system"
            label={t("systemLabel")}
            value={values.system}
            options={SYSTEMS.map((system) => ({ value: system, label: t(`systems.${system}`) }))}
            onChange={(system) => update({ system })}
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
        <hr className="border-slate-200" />
        <MonthlyExpensesEditor
          expenses={values.monthlyExpenses}
          onChange={(monthlyExpenses) => update({ monthlyExpenses })}
          errorAt={errorAt}
        />
      </div>
    </details>
  );
}
