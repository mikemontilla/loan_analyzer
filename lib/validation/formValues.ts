import type {
  AmortizationSystem,
  ExtraPaymentFrequency,
  ExtraPaymentMode,
  MonthlyExpenseKind,
  RateType,
} from "@/lib/finance";

/** Raw values as typed by the user; numbers stay as text until validated. */
export interface ExtraPaymentFormValues {
  id: string;
  amount: string;
  frequency: ExtraPaymentFrequency;
  startPeriod: string;
  endPeriod: string;
  mode: ExtraPaymentMode;
}

export interface MonthlyExpenseFormValues {
  id: string;
  /** Free text such as "Seguro de vida"; only shown in the form */
  name: string;
  kind: MonthlyExpenseKind;
  /** Monthly percentage ("0,05") for rate kinds, or an amount ("30.000") for fixedAmount */
  value: string;
}

export interface LoanFormValues {
  principal: string;
  /** Percentage as typed: "14" means 14% */
  rate: string;
  rateType: RateType;
  termMonths: string;
  system: AmortizationSystem;
  monthlyExpenses: MonthlyExpenseFormValues[];
  upfrontCosts: string;
  extraPayments: ExtraPaymentFormValues[];
}

export interface SimulationConfigFormValues {
  inflationEnabled: boolean;
  /** Percentage EA as typed */
  expectedInflation: string;
  /** Percentage EA as typed; empty means no usury check */
  usuryRate: string;
}

export const LIFE_INSURANCE_EXPENSE_ID = "life-insurance";

/** REQ-010: a new form starts with an empty life insurance; its name comes from the translations */
export function createDefaultLoanFormValues(lifeInsuranceName: string): LoanFormValues {
  return {
    principal: "",
    rate: "",
    rateType: "effectiveAnnual",
    termMonths: "",
    system: "fixedInstallment",
    monthlyExpenses: [
      { id: LIFE_INSURANCE_EXPENSE_ID, name: lifeInsuranceName, kind: "balanceRate", value: "" },
    ],
    upfrontCosts: "",
    extraPayments: [],
  };
}

// REQ-001: inflation is off by default
export const DEFAULT_CONFIG_FORM_VALUES: SimulationConfigFormValues = {
  inflationEnabled: false,
  expectedInflation: "",
  usuryRate: "",
};
