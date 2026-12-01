"use client";

import { useDeferredValue, useMemo, useSyncExternalStore } from "react";
import {
  analyzeLoan,
  monthAfter,
  type LoanAnalysis,
  type SimulationConfig,
  type YearMonth,
} from "@/lib/finance";
import type { LoanFormValues } from "@/lib/validation/formValues";
import { validateLoanForm, type FieldErrors } from "@/lib/validation/schema";

let cachedFirstPaymentMonth: YearMonth | null = null;
const noSubscription = () => () => {};
const firstPaymentMonthOnClient = () => (cachedFirstPaymentMonth ??= monthAfter(new Date()));
// Today's date is only read in the browser, so the prerendered page never depends on it
const firstPaymentMonthOnServer = () => null;

export interface LoanAnalysisState {
  analysis: LoanAnalysis | null;
  errors: FieldErrors;
  /** True while the results still reflect older input (REQ-029 keeps typing responsive) */
  isUpdating: boolean;
}

/** Validates the form on every keystroke and recalculates the results without blocking typing. */
export function useLoanAnalysis(
  values: LoanFormValues,
  config: SimulationConfig | null,
): LoanAnalysisState {
  const firstPaymentMonth = useSyncExternalStore(
    noSubscription,
    firstPaymentMonthOnClient,
    firstPaymentMonthOnServer,
  );
  const deferredValues = useDeferredValue(values);

  const errors = useMemo(() => {
    if (!firstPaymentMonth) return {};
    const result = validateLoanForm(values, firstPaymentMonth);
    return result.success ? {} : result.errors;
  }, [values, firstPaymentMonth]);

  const analysis = useMemo(() => {
    if (!firstPaymentMonth || !config) return null;
    const result = validateLoanForm(deferredValues, firstPaymentMonth);
    return result.success ? analyzeLoan(result.data, config) : null;
  }, [deferredValues, firstPaymentMonth, config]);

  return { analysis, errors, isUpdating: deferredValues !== values };
}
