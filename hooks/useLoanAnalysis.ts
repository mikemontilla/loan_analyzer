"use client";

import { startTransition, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  analyzeLoan,
  monthAfter,
  type LoanAnalysis,
  type LoanInput,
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

/** Results follow the form once typing pauses this long, so keystrokes never wait for them */
export const SETTLE_DELAY_MS = 400;

export interface LoanAnalysisState {
  analysis: LoanAnalysis | null;
  /** The validated input behind `analysis` (may lag the form while typing) */
  input: LoanInput | null;
  errors: FieldErrors;
  /** True from a keystroke until the results reflect it (REQ-029 keeps typing responsive) */
  isUpdating: boolean;
}

/** Validates the form on every keystroke; recalculates the results once typing pauses. */
export function useLoanAnalysis(
  values: LoanFormValues,
  config: SimulationConfig | null,
): LoanAnalysisState {
  const firstPaymentMonth = useSyncExternalStore(
    noSubscription,
    firstPaymentMonthOnClient,
    firstPaymentMonthOnServer,
  );
  // The analysis and every chart render once per pause, not once per keystroke
  const [settledValues, setSettledValues] = useState(values);
  useEffect(() => {
    if (settledValues === values) return;
    const timer = setTimeout(
      () => startTransition(() => setSettledValues(values)),
      SETTLE_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [values, settledValues]);

  const errors = useMemo(() => {
    if (!firstPaymentMonth) return {};
    const result = validateLoanForm(values, firstPaymentMonth);
    return result.success ? {} : result.errors;
  }, [values, firstPaymentMonth]);

  const { analysis, input } = useMemo(() => {
    if (!firstPaymentMonth || !config) return { analysis: null, input: null };
    const result = validateLoanForm(settledValues, firstPaymentMonth);
    if (!result.success) return { analysis: null, input: null };
    return { analysis: analyzeLoan(result.data, config), input: result.data };
  }, [settledValues, firstPaymentMonth, config]);

  return { analysis, input, errors, isUpdating: settledValues !== values };
}
