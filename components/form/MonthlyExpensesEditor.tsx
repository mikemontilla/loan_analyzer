"use client";

import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { MonthlyExpenseKind } from "@/lib/finance";
import type { MonthlyExpenseFormValues } from "@/lib/validation/formValues";
import { MoneyInput } from "./MoneyInput";
import { SelectField } from "./SelectField";
import { TextField } from "./TextField";

const KINDS: MonthlyExpenseKind[] = ["balanceRate", "principalRate", "fixedAmount"];
// Most extra charges (handling fee, fire insurance) are a fixed monthly amount
const NEW_EXPENSE_KIND: MonthlyExpenseKind = "fixedAmount";
const ROW_COLUMNS =
  "sm:grid sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1.2fr)_minmax(0,1fr)_auto] sm:items-start sm:gap-3";

const isRate = (kind: MonthlyExpenseKind) => kind !== "fixedAmount";

interface MonthlyExpensesEditorProps {
  expenses: MonthlyExpenseFormValues[];
  onChange: (expenses: MonthlyExpenseFormValues[]) => void;
  /** Translated error at a nested path such as "monthlyExpenses.0.value" */
  errorAt: (path: string) => string | undefined;
}

// REQ-010: life insurance and any other monthly charge, as a % of the balance or principal or a fixed amount
export function MonthlyExpensesEditor({ expenses, onChange, errorAt }: MonthlyExpensesEditorProps) {
  const t = useTranslations("loan.expenses");
  const addButtonRef = useRef<HTMLButtonElement>(null);
  const [focusTarget, setFocusTarget] = useState<string | null>(null);

  // Keyboard users land on the new row's name, or back on "add" after deleting a row
  useEffect(() => {
    if (!focusTarget) return;
    const target =
      focusTarget === "add" ? addButtonRef.current : document.getElementById(focusTarget);
    target?.focus();
  }, [focusTarget, expenses.length]);

  const updateAt = (index: number, patch: Partial<MonthlyExpenseFormValues>) =>
    onChange(expenses.map((expense, i) => (i === index ? { ...expense, ...patch } : expense)));

  const changeKind = (index: number, kind: MonthlyExpenseKind) => {
    const previous = expenses[index].kind;
    // A % typed as pesos (or the reverse) would silently mean something else
    const keepsUnit = isRate(previous) === isRate(kind);
    updateAt(index, keepsUnit ? { kind } : { kind, value: "" });
  };

  const add = () => {
    const id = crypto.randomUUID();
    onChange([...expenses, { id, name: "", kind: NEW_EXPENSE_KIND, value: "" }]);
    setFocusTarget(`expense-${id}-name`);
  };

  const remove = (index: number) => {
    onChange(expenses.filter((_, i) => i !== index));
    setFocusTarget("add");
  };

  return (
    <section aria-labelledby="expenses-title" className="flex flex-col gap-3">
      <div>
        <h3 id="expenses-title" className="text-base font-semibold text-slate-900">
          {t("title")}
        </h3>
        <p className="text-sm text-slate-700">{t("intro")}</p>
      </div>

      {expenses.length === 0 ? (
        <p className="text-sm text-slate-700">{t("empty")}</p>
      ) : (
        <div>
          <div
            aria-hidden="true"
            className={`hidden border-b border-slate-200 pb-1 text-sm font-medium text-slate-800 ${ROW_COLUMNS}`}
          >
            <span>{t("nameLabel")}</span>
            <span>{t("kindLabel")}</span>
            <span>{t("valueHeader")}</span>
            <span className="w-20" />
          </div>
          <ul className="flex flex-col divide-y divide-slate-200">
            {expenses.map((expense, index) => {
              const number = index + 1;
              const rowLabel = expense.name.trim() || t("unnamed", { number });
              const valueId = `expense-${expense.id}-value`;
              const valueProps = {
                id: valueId,
                label: isRate(expense.kind) ? t("rateValueLabel") : t("amountValueLabel"),
                labelClassName: "sm:sr-only",
                value: expense.value,
                onChange: (value: string) => updateAt(index, { value }),
                error: errorAt(`monthlyExpenses.${index}.value`),
              };
              return (
                <li key={expense.id} className="py-3">
                  <fieldset className={`flex flex-col gap-3 ${ROW_COLUMNS}`}>
                    <legend className="sr-only">
                      {t("rowLegend", { number, name: expense.name.trim() || "-" })}
                    </legend>
                    <TextField
                      id={`expense-${expense.id}-name`}
                      label={t("nameLabel")}
                      labelClassName="sm:sr-only"
                      inputMode="text"
                      value={expense.name}
                      onChange={(name) => updateAt(index, { name })}
                    />
                    <SelectField
                      id={`expense-${expense.id}-kind`}
                      label={t("kindLabel")}
                      labelClassName="sm:sr-only"
                      value={expense.kind}
                      options={KINDS.map((kind) => ({ value: kind, label: t(`kinds.${kind}`) }))}
                      onChange={(kind) => changeKind(index, kind)}
                    />
                    {isRate(expense.kind) ? (
                      <TextField {...valueProps} suffix="%" />
                    ) : (
                      // Same empty suffix width as "%" keeps the value column aligned
                      <MoneyInput {...valueProps} suffix={"\u00a0"} />
                    )}
                    <button
                      type="button"
                      onClick={() => remove(index)}
                      aria-label={t("remove", { name: rowLabel })}
                      className="w-20 self-start rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                    >
                      {t("removeShort")}
                    </button>
                  </fieldset>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <button
        ref={addButtonRef}
        type="button"
        onClick={add}
        className="self-start rounded-md border border-blue-700 px-4 py-2 font-semibold text-blue-800 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        {t("add")}
      </button>
      <p className="text-sm text-slate-700">{t("baseNote")}</p>
    </section>
  );
}
