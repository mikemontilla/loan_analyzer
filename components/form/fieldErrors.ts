import type { LoanFormValues } from "@/lib/validation/formValues";

/** Loan form fields typed as text, the only ones that can be left empty or mistyped. */
export type LoanTextField = {
  [K in keyof LoanFormValues]: LoanFormValues[K] extends string ? K : never;
}[keyof LoanFormValues];

/** Props every loan form section needs to edit values and show their errors. */
export interface LoanSectionProps {
  values: LoanFormValues;
  update: (patch: Partial<LoanFormValues>) => void;
  /** Translated error for the field, or undefined when it should not be shown yet */
  errorText: (field: LoanTextField) => string | undefined;
  markVisited: (field: LoanTextField) => void;
  /** Translated error at a nested path such as "monthlyExpenses.0.value" */
  errorAt: (path: string) => string | undefined;
}
