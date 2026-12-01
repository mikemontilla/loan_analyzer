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

export interface LifeInsurance {
  kind: "monthlyRate" | "fixedAmount";
  value: Decimal;
  base: "balance" | "principal";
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
  lifeInsurance: LifeInsurance;
  otherMonthlyCharges: Decimal;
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
  lifeInsurance: Decimal;
  otherCharges: Decimal;
  /** interest + principalPaid */
  installment: Decimal;
  extraPayment: Decimal;
  extraPaymentUnapplied: Decimal;
  /** installment + lifeInsurance + otherCharges + extraPayment */
  totalPayment: Decimal;
  closingBalance: Decimal;
}
