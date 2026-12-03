"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { LoanFormValues } from "@/lib/validation/formValues";
import type { FieldErrors } from "@/lib/validation/schema";

/** Loan form fields typed as text, the only ones that can be left empty or mistyped. */
export type LoanTextField = {
  [K in keyof LoanFormValues]: LoanFormValues[K] extends string ? K : never;
}[keyof LoanFormValues];

/** Props every loan form section needs to edit values and show their errors. */
export interface LoanSectionProps {
  values: LoanFormValues;
  update: (patch: Partial<LoanFormValues>) => void;
  /** Translated error for a top-level field, or undefined when it should not be shown yet */
  errorText: (field: LoanTextField) => string | undefined;
  /** Same rule for a nested field such as "extraPayments.0.startPeriod" with its current text */
  errorFor: (path: string, value: string) => string | undefined;
  /** Translated error at a nested path, shown as soon as it exists */
  errorAt: (path: string) => string | undefined;
  markVisited: (path: string) => void;
}

/** Shared editing and error rules for every section of the loan form. */
export function useLoanSection(
  values: LoanFormValues,
  onChange: (values: LoanFormValues) => void,
  errors: FieldErrors,
): LoanSectionProps {
  const tRoot = useTranslations();
  const [visited, setVisited] = useState<ReadonlySet<string>>(new Set());

  const errorAt = (path: string) => (errors[path] ? tRoot(errors[path]) : undefined);
  // REQ-030: an empty field is only flagged once the user has left it, not while the form is new
  const errorFor = (path: string, value: string) =>
    value === "" && !visited.has(path) ? undefined : errorAt(path);

  return {
    values,
    update: (patch) => onChange({ ...values, ...patch }),
    errorText: (field) => errorFor(field, values[field]),
    errorFor,
    errorAt,
    markVisited: (path) => setVisited((current) => new Set(current).add(path)),
  };
}
