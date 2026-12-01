import type {
  AmortizationSystem,
  ExtraPaymentFrequency,
  ExtraPaymentMode,
  LifeInsurance,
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

export interface LoanFormValues {
  principal: string;
  /** Percentage as typed: "14" means 14% */
  rate: string;
  rateType: RateType;
  termMonths: string;
  system: AmortizationSystem;
  lifeInsuranceKind: LifeInsurance["kind"];
  /** Monthly percentage ("0,05") or fixed amount, depending on lifeInsuranceKind */
  lifeInsuranceValue: string;
  lifeInsuranceBase: LifeInsurance["base"];
  otherMonthlyCharges: string;
  upfrontCosts: string;
  isCurrentLoan: boolean;
  currentPeriod: string;
  currentBalance: string;
  estimateBalance: boolean;
  extraPayments: ExtraPaymentFormValues[];
}

export interface SimulationConfigFormValues {
  inflationEnabled: boolean;
  /** Percentage EA as typed */
  expectedInflation: string;
  /** Percentage EA as typed; empty means no usury check */
  usuryRate: string;
}

export const DEFAULT_LOAN_FORM_VALUES: LoanFormValues = {
  principal: "",
  rate: "",
  rateType: "effectiveAnnual",
  termMonths: "",
  system: "fixedInstallment",
  lifeInsuranceKind: "monthlyRate",
  lifeInsuranceValue: "",
  lifeInsuranceBase: "balance",
  otherMonthlyCharges: "",
  upfrontCosts: "",
  isCurrentLoan: false,
  currentPeriod: "",
  currentBalance: "",
  estimateBalance: false,
  extraPayments: [],
};

// REQ-001: inflation is off by default
export const DEFAULT_CONFIG_FORM_VALUES: SimulationConfigFormValues = {
  inflationEnabled: false,
  expectedInflation: "",
  usuryRate: "",
};
