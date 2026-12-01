"use client";

import { useTranslations } from "next-intl";
import type { LoanSectionProps } from "./fieldErrors";
import { MoneyInput } from "./MoneyInput";
import { SwitchField } from "./SwitchField";
import { TextField } from "./TextField";

// REQ-013/014: simulate a loan that is already being paid
export function CurrentLoanFields({ values, update, errorText, markVisited }: LoanSectionProps) {
  const t = useTranslations("loan.currentLoan");
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="sr-only">{t("title")}</legend>
      <SwitchField
        id="is-current-loan"
        label={t("switchLabel")}
        hint={t("switchHint")}
        checked={values.isCurrentLoan}
        onChange={(isCurrentLoan) => update({ isCurrentLoan })}
      />
      {values.isCurrentLoan && (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            id="current-period"
            label={t("periodLabel")}
            hint={t("periodHint")}
            inputMode="numeric"
            value={values.currentPeriod}
            onChange={(currentPeriod) => update({ currentPeriod })}
            onBlur={() => markVisited("currentPeriod")}
            error={errorText("currentPeriod")}
          />
          <div className="flex flex-col gap-3">
            {!values.estimateBalance && (
              <MoneyInput
                id="current-balance"
                label={t("balanceLabel")}
                hint={t("balanceHint")}
                value={values.currentBalance}
                onChange={(currentBalance) => update({ currentBalance })}
                onBlur={() => markVisited("currentBalance")}
                error={errorText("currentBalance")}
              />
            )}
            <SwitchField
              id="estimate-balance"
              kind="checkbox"
              label={t("estimateLabel")}
              hint={t("estimateHint")}
              checked={values.estimateBalance}
              onChange={(estimateBalance) => update({ estimateBalance })}
            />
          </div>
        </div>
      )}
    </fieldset>
  );
}
