import { describe, expect, it } from "vitest";
import { Decimal } from "@/lib/finance";
import {
  createDefaultLoanFormValues,
  DEFAULT_CONFIG_FORM_VALUES,
  type ExtraPaymentFormValues,
  type LoanFormValues,
  type MonthlyExpenseFormValues,
} from "../formValues";
import { validateLoanForm, validateSimulationConfig } from "../schema";

const FIRST_PAYMENT_MONTH = { year: 2027, month: 1 };

const case1: LoanFormValues = {
  ...createDefaultLoanFormValues("Seguro de vida"),
  principal: "100.000.000",
  rate: "14",
  termMonths: "240",
};

const extra = (overrides: Partial<ExtraPaymentFormValues> = {}): ExtraPaymentFormValues => ({
  id: "x",
  amount: "10.000.000",
  frequency: "once",
  startPeriod: "12",
  endPeriod: "",
  mode: "reduceTerm",
  ...overrides,
});

const expense = (overrides: Partial<MonthlyExpenseFormValues>): MonthlyExpenseFormValues => ({
  id: "e",
  name: "Gasto",
  kind: "fixedAmount",
  value: "",
  ...overrides,
});

function errorsOf(values: LoanFormValues) {
  const result = validateLoanForm(values, FIRST_PAYMENT_MONTH);
  if (result.success) throw new Error("expected validation errors");
  return result.errors;
}

function inputOf(values: LoanFormValues) {
  const result = validateLoanForm(values, FIRST_PAYMENT_MONTH);
  if (!result.success) throw new Error(JSON.stringify(result.errors));
  return result.data;
}

describe("validateLoanForm — valid input", () => {
  it("REQ-005/006/008: converts case 1 to engine input with the rate as a decimal", () => {
    const input = inputOf(case1);
    expect(input.principal.toString()).toBe("100000000");
    expect(input.rate.value.toString()).toBe("0.14");
    expect(input.rate.type).toBe("effectiveAnnual");
    expect(input.termMonths).toBe(240);
    expect(input.system).toBe("fixedInstallment");
    expect(input.upfrontCosts.isZero()).toBe(true);
    expect(input.monthlyExpenses).toEqual([
      { id: "life-insurance", kind: "balanceRate", value: new Decimal(0) },
    ]);
    expect(input.extraPayments).toEqual([]);
    expect(input.firstPaymentMonth).toEqual(FIRST_PAYMENT_MONTH);
  });

  it("REQ-030: the rate is always read as a percentage (0,14 means 0.14%)", () => {
    expect(inputOf({ ...case1, rate: "0,14" }).rate.value.toString()).toBe("0.0014");
  });

  it("REQ-018 case 8: a 0% rate is accepted", () => {
    expect(inputOf({ ...case1, rate: "0" }).rate.value.isZero()).toBe(true);
  });

  it("REQ-010: the default form has an empty life insurance charged on the balance", () => {
    expect(createDefaultLoanFormValues("Seguro de vida").monthlyExpenses).toEqual([
      { id: "life-insurance", name: "Seguro de vida", kind: "balanceRate", value: "" },
    ]);
  });

  it("REQ-010: % expenses are monthly percentages and fixed expenses are amounts; names stay in the form", () => {
    const input = inputOf({
      ...case1,
      monthlyExpenses: [
        expense({ id: "a", name: "Seguro de vida", kind: "balanceRate", value: "0,05" }),
        expense({ id: "b", name: "Seguro de incendio", kind: "principalRate", value: "0,01" }),
        expense({ id: "c", name: "Cuota de manejo", kind: "fixedAmount", value: "30.000" }),
        expense({ id: "d", name: "", kind: "fixedAmount", value: "" }),
      ],
    });
    expect(input.monthlyExpenses).toEqual([
      { id: "a", kind: "balanceRate", value: new Decimal("0.0005") },
      { id: "b", kind: "principalRate", value: new Decimal("0.0001") },
      { id: "c", kind: "fixedAmount", value: new Decimal(30_000) },
      { id: "d", kind: "fixedAmount", value: new Decimal(0) },
    ]);
  });

  it("REQ-012: upfront costs are read as an amount", () => {
    expect(inputOf({ ...case1, upfrontCosts: "2.000.000" }).upfrontCosts.toString()).toBe(
      "2000000",
    );
  });

  it("REQ-015: converts extra payments; one-time payments ignore the end period", () => {
    const input = inputOf({
      ...case1,
      extraPayments: [
        extra({ endPeriod: "50" }),
        extra({
          id: "y",
          amount: "200.000",
          frequency: "monthly",
          startPeriod: "1",
          endPeriod: "",
        }),
        extra({ id: "z", frequency: "annual", endPeriod: "120", mode: "reduceInstallment" }),
      ],
    });
    expect(input.extraPayments).toEqual([
      {
        id: "x",
        amount: new Decimal(10_000_000),
        frequency: "once",
        startPeriod: 12,
        mode: "reduceTerm",
      },
      {
        id: "y",
        amount: new Decimal(200_000),
        frequency: "monthly",
        startPeriod: 1,
        mode: "reduceTerm",
      },
      {
        id: "z",
        amount: new Decimal(10_000_000),
        frequency: "annual",
        startPeriod: 12,
        endPeriod: 120,
        mode: "reduceInstallment",
      },
    ]);
  });

  it("REQ-015: a payment whose amount is still empty is left out instead of blocking the results", () => {
    const input = inputOf({
      ...case1,
      extraPayments: [extra({ id: "draft", amount: "" }), extra({ id: "ok" })],
    });
    expect(input.extraPayments.map((payment) => payment.id)).toEqual(["ok"]);
  });

  it("REQ-015: an extra payment at installment 0 is allowed", () => {
    expect(
      inputOf({ ...case1, extraPayments: [extra({ startPeriod: "0" })] }).extraPayments[0]
        .startPeriod,
    ).toBe(0);
  });
});

describe("validateLoanForm — errors", () => {
  it("REQ-030: principal must be a positive whole amount", () => {
    expect(errorsOf({ ...case1, principal: "" }).principal).toBe("errors.required");
    expect(errorsOf({ ...case1, principal: "abc" }).principal).toBe("errors.invalidNumber");
    expect(errorsOf({ ...case1, principal: "0" }).principal).toBe("errors.mustBePositive");
    expect(errorsOf({ ...case1, principal: "1000,5" }).principal).toBe("errors.mustBeInteger");
  });

  it("REQ-008/030: term must be a whole number of months between 1 and 360", () => {
    expect(errorsOf({ ...case1, termMonths: "0" }).termMonths).toBe("errors.termRange");
    expect(errorsOf({ ...case1, termMonths: "361" }).termMonths).toBe("errors.termRange");
    expect(errorsOf({ ...case1, termMonths: "12,5" }).termMonths).toBe("errors.mustBeInteger");
  });

  it("REQ-030: rate, monthly expenses and costs cannot be negative", () => {
    const errors = errorsOf({
      ...case1,
      rate: "-1",
      monthlyExpenses: [expense({ kind: "balanceRate", value: "-1" })],
      upfrontCosts: "-1",
    });
    expect(errors).toMatchObject({
      rate: "errors.mustBeNonNegative",
      "monthlyExpenses.0.value": "errors.mustBeNonNegative",
      upfrontCosts: "errors.mustBeNonNegative",
    });
  });

  it("REQ-030: a mistyped monthly expense is flagged on its own row", () => {
    const errors = errorsOf({
      ...case1,
      monthlyExpenses: [expense({ id: "a" }), expense({ id: "b", value: "abc" })],
    });
    expect(errors["monthlyExpenses.1.value"]).toBe("errors.invalidNumber");
    expect(errors["monthlyExpenses.0.value"]).toBeUndefined();
  });

  it("REQ-015/030: extra payment amount must be positive", () => {
    expect(
      errorsOf({ ...case1, extraPayments: [extra({ amount: "0" })] })["extraPayments.0.amount"],
    ).toBe("errors.mustBePositive");
  });

  it("REQ-015/030: extra payment cannot start after the term", () => {
    const errors = errorsOf({ ...case1, extraPayments: [extra({ startPeriod: "241" })] });
    expect(errors["extraPayments.0.startPeriod"]).toBe("errors.extraStartRange");
  });

  it("REQ-015/030: a recurring payment cannot end before it starts or after the term", () => {
    const before = errorsOf({
      ...case1,
      extraPayments: [extra({ frequency: "monthly", endPeriod: "6" })],
    });
    expect(before["extraPayments.0.endPeriod"]).toBe("errors.extraEndBeforeStart");
    const after = errorsOf({
      ...case1,
      extraPayments: [extra({ frequency: "annual", endPeriod: "300" })],
    });
    expect(after["extraPayments.0.endPeriod"]).toBe("errors.extraEndAfterTerm");
  });
});

describe("validateSimulationConfig", () => {
  it("REQ-001: inflation is disabled by default and the default config is valid", () => {
    const result = validateSimulationConfig(DEFAULT_CONFIG_FORM_VALUES);
    expect(result).toEqual({ success: true, data: { currency: "COP", inflationEnabled: false } });
  });

  it("REQ-002: inflation enabled without a value blocks the simulation", () => {
    const result = validateSimulationConfig({
      ...DEFAULT_CONFIG_FORM_VALUES,
      inflationEnabled: true,
    });
    expect(result).toEqual({
      success: false,
      errors: { expectedInflation: "errors.inflationRequired" },
    });
  });

  it("REQ-002: enabled inflation is stored as a decimal EA rate", () => {
    const result = validateSimulationConfig({
      ...DEFAULT_CONFIG_FORM_VALUES,
      inflationEnabled: true,
      expectedInflation: "5,2",
    });
    expect(result.success && result.data.expectedInflation!.toString()).toBe("0.052");
  });

  it("REQ-002: a typed inflation value is ignored while inflation is disabled", () => {
    const result = validateSimulationConfig({
      ...DEFAULT_CONFIG_FORM_VALUES,
      expectedInflation: "abc",
    });
    expect(result.success && result.data.expectedInflation).toBeUndefined();
  });

  it("REQ-003: the usury rate is optional and stored as a decimal", () => {
    const result = validateSimulationConfig({ ...DEFAULT_CONFIG_FORM_VALUES, usuryRate: "25" });
    expect(result.success && result.data.usuryRate!.toString()).toBe("0.25");
    const invalid = validateSimulationConfig({ ...DEFAULT_CONFIG_FORM_VALUES, usuryRate: "0" });
    expect(invalid).toEqual({ success: false, errors: { usuryRate: "errors.mustBePositive" } });
  });
});
