"use client";

import { useTranslations } from "next-intl";
import type { ExtraPaymentFrequency, ExtraPaymentMode } from "@/lib/finance";
import type { ExtraPaymentFormValues } from "@/lib/validation/formValues";
import type { LoanSectionProps } from "@/components/form/fieldErrors";
import { MoneyInput } from "@/components/form/MoneyInput";
import { SelectField } from "@/components/form/SelectField";
import { TextField } from "@/components/form/TextField";

const FREQUENCIES: ExtraPaymentFrequency[] = ["once", "monthly", "annual"];
const MODES: ExtraPaymentMode[] = ["reduceTerm", "reduceInstallment"];

interface ExtraPaymentRowProps {
  payment: ExtraPaymentFormValues;
  index: number;
  onChange: (patch: Partial<ExtraPaymentFormValues>) => void;
  onRemove: () => void;
  section: Pick<LoanSectionProps, "errorFor" | "markVisited">;
}

// REQ-015/016: one extra payment, one-time or recurring, reducing the term or the installment
export function ExtraPaymentRow({
  payment,
  index,
  onChange,
  onRemove,
  section,
}: ExtraPaymentRowProps) {
  const t = useTranslations("extraPayments");
  const number = index + 1;
  const id = (field: keyof ExtraPaymentFormValues) => `extra-${payment.id}-${field}`;
  const path = (field: keyof ExtraPaymentFormValues) => `extraPayments.${index}.${field}`;
  const errorOf = (field: "amount" | "startPeriod" | "endPeriod") =>
    section.errorFor(path(field), payment[field]);
  const isRecurring = payment.frequency !== "once";

  return (
    // The legend must be the fieldset's first child to name the group; the button sits beside it
    <fieldset className="relative flex flex-col gap-3 rounded-md border border-slate-200 p-3 sm:p-4">
      <legend className="float-left py-1.5 font-semibold text-slate-900">
        {t("rowLegend", { number })}
      </legend>
      <button
        type="button"
        onClick={onRemove}
        aria-label={t("remove", { number })}
        className="absolute top-3 right-3 rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 sm:top-4 sm:right-4"
      >
        {t("removeShort")}
      </button>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MoneyInput
          id={id("amount")}
          label={t("amountLabel")}
          value={payment.amount}
          onChange={(amount) => onChange({ amount })}
          onBlur={() => section.markVisited(path("amount"))}
          error={errorOf("amount")}
        />
        <SelectField
          id={id("frequency")}
          label={t("frequencyLabel")}
          value={payment.frequency}
          options={FREQUENCIES.map((frequency) => ({
            value: frequency,
            label: t(`frequencies.${frequency}`),
          }))}
          onChange={(frequency) => onChange({ frequency })}
        />
        <TextField
          id={id("startPeriod")}
          label={isRecurring ? t("startRecurringLabel") : t("startOnceLabel")}
          hint={t("startHint")}
          inputMode="numeric"
          value={payment.startPeriod}
          onChange={(startPeriod) => onChange({ startPeriod })}
          onBlur={() => section.markVisited(path("startPeriod"))}
          error={errorOf("startPeriod")}
        />
        {isRecurring && (
          <TextField
            id={id("endPeriod")}
            label={t("endLabel")}
            hint={t("endHint")}
            inputMode="numeric"
            value={payment.endPeriod}
            onChange={(endPeriod) => onChange({ endPeriod })}
            onBlur={() => section.markVisited(path("endPeriod"))}
            error={errorOf("endPeriod")}
          />
        )}
        <SelectField
          id={id("mode")}
          label={t("modeLabel")}
          value={payment.mode}
          options={MODES.map((mode) => ({ value: mode, label: t(`modes.${mode}`) }))}
          onChange={(mode) => onChange({ mode })}
        />
      </div>
    </fieldset>
  );
}
