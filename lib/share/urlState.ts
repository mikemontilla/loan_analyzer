import type {
  AmortizationSystem,
  ExtraPaymentFrequency,
  ExtraPaymentMode,
  MonthlyExpenseKind,
  RateType,
} from "@/lib/finance";
import {
  LIFE_INSURANCE_EXPENSE_ID,
  type ExtraPaymentFormValues,
  type LoanFormValues,
  type MonthlyExpenseFormValues,
  type SimulationConfigFormValues,
} from "@/lib/validation/formValues";
import { validateLoanForm, validateSimulationConfig } from "@/lib/validation/schema";

/** Bumped when the format changes, so old links are reported instead of misread (Review Focus 4) */
const SCENARIO_VERSION = "1";
// Any month validates the form; the shared scenario starts next month for whoever opens it
const ANY_FIRST_PAYMENT_MONTH = { year: 2000, month: 1 };

export interface SharedScenario {
  form: LoanFormValues;
  config: SimulationConfigFormValues;
}

export type DecodedScenario = SharedScenario | { error: "invalid" };

/** Short codes keep the address readable; each map is reversed to decode. */
const RATE_TYPES: Record<RateType, string> = {
  effectiveAnnual: "ea",
  monthly: "mv",
  nominalAnnualMonthly: "na",
};
const SYSTEMS: Record<AmortizationSystem, string> = {
  fixedInstallment: "fi",
  constantPrincipal: "cp",
};
const EXPENSE_KINDS: Record<MonthlyExpenseKind, string> = {
  balanceRate: "b",
  principalRate: "p",
  fixedAmount: "f",
};
const FREQUENCIES: Record<ExtraPaymentFrequency, string> = { once: "o", monthly: "m", annual: "a" };
const MODES: Record<ExtraPaymentMode, string> = { reduceTerm: "t", reduceInstallment: "i" };

const KEY = {
  version: "v",
  principal: "m",
  rate: "r",
  rateType: "t",
  termMonths: "n",
  system: "s",
  upfrontCosts: "c",
  expenseName: "en",
  expenseKind: "ek",
  expenseValue: "ev",
  paymentAmount: "pa",
  paymentFrequency: "pf",
  paymentStart: "ps",
  paymentEnd: "pe",
  paymentMode: "pm",
  inflation: "i",
  usury: "u",
} as const;

/** REQ-028: every value of the scenario, as typed, in a URL fragment ("v=1&m=…"). */
export function encodeScenario(form: LoanFormValues, config: SimulationConfigFormValues): string {
  const params = new URLSearchParams({
    [KEY.version]: SCENARIO_VERSION,
    [KEY.principal]: form.principal,
    [KEY.rate]: form.rate,
    [KEY.rateType]: RATE_TYPES[form.rateType],
    [KEY.termMonths]: form.termMonths,
    [KEY.system]: SYSTEMS[form.system],
  });
  if (form.upfrontCosts !== "") params.set(KEY.upfrontCosts, form.upfrontCosts);
  for (const expense of form.monthlyExpenses) {
    params.append(KEY.expenseName, expense.name);
    params.append(KEY.expenseKind, EXPENSE_KINDS[expense.kind]);
    params.append(KEY.expenseValue, expense.value);
  }
  for (const payment of form.extraPayments) {
    params.append(KEY.paymentAmount, payment.amount);
    params.append(KEY.paymentFrequency, FREQUENCIES[payment.frequency]);
    params.append(KEY.paymentStart, payment.startPeriod);
    params.append(KEY.paymentEnd, payment.endPeriod);
    params.append(KEY.paymentMode, MODES[payment.mode]);
  }
  if (config.inflationEnabled) params.set(KEY.inflation, config.expectedInflation);
  if (config.usuryRate !== "") params.set(KEY.usury, config.usuryRate);
  return params.toString();
}

class InvalidScenario extends Error {}

function fromCode<T extends string>(codes: Record<T, string>, code: string | null): T {
  const entry = Object.entries(codes).find(([, value]) => value === code);
  if (!entry) throw new InvalidScenario();
  return entry[0] as T;
}

function required(params: URLSearchParams, key: string): string {
  const value = params.get(key);
  if (value === null) throw new InvalidScenario();
  return value;
}

/** Reads parallel lists ("en", "ek", "ev"…) that must have one entry per item. */
function columns<K extends string>(params: URLSearchParams, keys: Record<K, string>) {
  const lists = Object.fromEntries(
    Object.entries(keys).map(([name, key]) => [name, params.getAll(key as string)]),
  ) as Record<K, string[]>;
  const lengths = new Set(Object.values<string[]>(lists).map((list) => list.length));
  if (lengths.size > 1) throw new InvalidScenario();
  const count = [...lengths][0] ?? 0;
  return Array.from({ length: count }, (_, index) => (name: K) => lists[name][index]);
}

function readExpenses(params: URLSearchParams): MonthlyExpenseFormValues[] {
  const rows = columns(params, {
    name: KEY.expenseName,
    kind: KEY.expenseKind,
    value: KEY.expenseValue,
  });
  return rows.map((cell, index) => ({
    // The first expense keeps the life insurance id, as in a new form
    id: index === 0 ? LIFE_INSURANCE_EXPENSE_ID : `expense-${index}`,
    name: cell("name"),
    kind: fromCode(EXPENSE_KINDS, cell("kind")),
    value: cell("value"),
  }));
}

function readPayments(params: URLSearchParams): ExtraPaymentFormValues[] {
  const rows = columns(params, {
    amount: KEY.paymentAmount,
    frequency: KEY.paymentFrequency,
    start: KEY.paymentStart,
    end: KEY.paymentEnd,
    mode: KEY.paymentMode,
  });
  return rows.map((cell, index) => ({
    id: `payment-${index}`,
    amount: cell("amount"),
    frequency: fromCode(FREQUENCIES, cell("frequency")),
    startPeriod: cell("start"),
    endPeriod: cell("end"),
    mode: fromCode(MODES, cell("mode")),
  }));
}

function readScenario(params: URLSearchParams): SharedScenario {
  if (params.get(KEY.version) !== SCENARIO_VERSION) throw new InvalidScenario();
  const inflation = params.get(KEY.inflation);
  return {
    form: {
      principal: required(params, KEY.principal),
      rate: required(params, KEY.rate),
      rateType: fromCode(RATE_TYPES, params.get(KEY.rateType)),
      termMonths: required(params, KEY.termMonths),
      system: fromCode(SYSTEMS, params.get(KEY.system)),
      monthlyExpenses: readExpenses(params),
      upfrontCosts: params.get(KEY.upfrontCosts) ?? "",
      extraPayments: readPayments(params),
    },
    config: {
      inflationEnabled: inflation !== null,
      expectedInflation: inflation ?? "",
      usuryRate: params.get(KEY.usury) ?? "",
    },
  };
}

/**
 * REQ-028: the scenario in a shared address, checked with the same schema as the form.
 * Null when the address carries no scenario; invalid when it was altered or is from
 * another version (Review Focus 4).
 */
export function decodeScenario(fragment: string): DecodedScenario | null {
  const params = new URLSearchParams(fragment.replace(/^[#?]/, ""));
  if (!params.has(KEY.version)) return null;
  try {
    const scenario = readScenario(params);
    const formIsValid = validateLoanForm(scenario.form, ANY_FIRST_PAYMENT_MONTH).success;
    const configIsValid = validateSimulationConfig(scenario.config).success;
    return formIsValid && configIsValid ? scenario : { error: "invalid" };
  } catch (error) {
    if (error instanceof InvalidScenario) return { error: "invalid" };
    throw error;
  }
}
