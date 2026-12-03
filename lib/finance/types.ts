import type { Decimal } from "./decimal";

export type RateType = "effectiveAnnual" | "monthly" | "nominalAnnualMonthly";
export type AmortizationSystem = "fixedInstallment" | "constantPrincipal";
export type ExtraPaymentMode = "reduceTerm" | "reduceInstallment";
export type ExtraPaymentFrequency = "once" | "monthly" | "annual";
export type CurrencyCode = "COP";

export interface InterestRate {
  value: Decimal;
  type: RateType;
}

export interface RateEquivalents {
  effectiveAnnualRate: Decimal;
  monthlyRate: Decimal;
  nominalAnnualRate: Decimal;
}

/** How a monthly expense is charged: a monthly rate on the balance or on the principal, or a fixed amount */
export type MonthlyExpenseKind = "balanceRate" | "principalRate" | "fixedAmount";

/** A cost charged every month on top of the installment: life insurance, handling fee, fire insurance */
export interface MonthlyExpense {
  id: string;
  kind: MonthlyExpenseKind;
  /** Monthly rate as a decimal (0.0005) for rate kinds, or an amount for fixedAmount */
  value: Decimal;
}

export interface ExtraPayment {
  id: string;
  amount: Decimal;
  frequency: ExtraPaymentFrequency;
  startPeriod: number;
  endPeriod?: number;
  mode: ExtraPaymentMode;
}

export interface CurrentLoan {
  currentPeriod: number;
  balance: Decimal | "estimate";
}

export interface YearMonth {
  year: number;
  /** 1–12 */
  month: number;
}

export interface LoanInput {
  principal: Decimal;
  rate: InterestRate;
  termMonths: number;
  system: AmortizationSystem;
  monthlyExpenses: MonthlyExpense[];
  upfrontCosts: Decimal;
  currentLoan?: CurrentLoan;
  extraPayments: ExtraPayment[];
  firstPaymentMonth: YearMonth;
}

export interface SimulationConfig {
  currency: CurrencyCode;
  inflationEnabled: boolean;
  expectedInflation?: Decimal;
  usuryRate?: Decimal;
}

export interface ScheduleRow {
  period: number;
  year: number;
  month: number;
  openingBalance: Decimal;
  interest: Decimal;
  principalPaid: Decimal;
  /** Sum of all monthly expenses charged this month */
  monthlyExpenses: Decimal;
  /** interest + principalPaid */
  installment: Decimal;
  extraPayment: Decimal;
  extraPaymentUnapplied: Decimal;
  /** installment + monthlyExpenses + extraPayment */
  totalPayment: Decimal;
  closingBalance: Decimal;
}
