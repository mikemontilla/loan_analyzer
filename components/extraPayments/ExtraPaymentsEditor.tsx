"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { LoanSectionProps } from "@/components/form/fieldErrors";
import type { ExtraPaymentFormValues } from "@/lib/validation/formValues";
import { ExtraPaymentRow } from "./ExtraPaymentRow";

// A new payment starts right after the next installment; the user only has to type the amount
const NEW_PAYMENT: Omit<ExtraPaymentFormValues, "id"> = {
  amount: "",
  frequency: "once",
  startPeriod: "1",
  endPeriod: "",
  mode: "reduceTerm",
};

// REQ-015 to REQ-017: add, edit and delete extra payments
export function ExtraPaymentsEditor(section: LoanSectionProps) {
  const t = useTranslations("extraPayments");
  const payments = section.values.extraPayments;
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const [focusTarget, setFocusTarget] = useState<string | null>(null);

  // Keyboard users land on the new payment's amount, or back on "add" after deleting one
  useEffect(() => {
    if (!focusTarget) return;
    const target =
      focusTarget === "add" ? addButtonRef.current : document.getElementById(focusTarget);
    target?.focus();
  }, [focusTarget, payments.length]);

  const setPayments = (extraPayments: ExtraPaymentFormValues[]) =>
    section.update({ extraPayments });

  const add = () => {
    const id = crypto.randomUUID();
    setPayments([...payments, { id, ...NEW_PAYMENT }]);
    setFocusTarget(`extra-${id}-amount`);
  };

  const remove = (index: number) => {
    setPayments(payments.filter((_, i) => i !== index));
    setFocusTarget("add");
  };

  const updateAt = (index: number, patch: Partial<ExtraPaymentFormValues>) =>
    setPayments(payments.map((payment, i) => (i === index ? { ...payment, ...patch } : payment)));

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-slate-700">{t("intro")}</p>
      {payments.length === 0 ? (
        <p className="text-sm text-slate-700">{t("empty")}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {payments.map((payment, index) => (
            <li key={payment.id}>
              <ExtraPaymentRow
                payment={payment}
                index={index}
                onChange={(patch) => updateAt(index, patch)}
                onRemove={() => remove(index)}
                section={section}
              />
            </li>
          ))}
        </ul>
      )}
      <button
        ref={addButtonRef}
        type="button"
        onClick={add}
        className="self-start rounded-md border border-blue-700 px-4 py-2 font-semibold text-blue-800 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        {t("add")}
      </button>
      {/* Spec edge case: some banks apply extra payments to future installments instead of principal */}
      <p className="rounded-md bg-slate-50 p-3 text-sm text-slate-700">{t("principalNote")}</p>
    </div>
  );
}
