import { describe, expect, it } from "vitest";
import {
  DEFAULT_CONFIG_FORM_VALUES,
  type LoanFormValues,
  type SimulationConfigFormValues,
} from "@/lib/validation/formValues";
import { decodeScenario, encodeScenario } from "../urlState";

const FORM: LoanFormValues = {
  principal: "100.000.000",
  rate: "14,5",
  rateType: "nominalAnnualMonthly",
  termMonths: "240",
  system: "constantPrincipal",
  monthlyExpenses: [
    { id: "life-insurance", name: "Seguro de vida", kind: "balanceRate", value: "0,05" },
    {
      id: "expense-1",
      name: "Cuota de manejo; tarjeta & más, 50%",
      kind: "fixedAmount",
      value: "15.000",
    },
    { id: "expense-2", name: "", kind: "principalRate", value: "" },
  ],
  upfrontCosts: "2.000.000",
  extraPayments: [
    {
      id: "payment-0",
      amount: "10.000.000",
      frequency: "once",
      startPeriod: "12",
      endPeriod: "",
      mode: "reduceTerm",
    },
    {
      id: "payment-1",
      amount: "200.000",
      frequency: "monthly",
      startPeriod: "1",
      endPeriod: "60",
      mode: "reduceInstallment",
    },
    {
      id: "payment-2",
      amount: "2.400.000",
      frequency: "annual",
      startPeriod: "12",
      endPeriod: "",
      mode: "reduceTerm",
    },
  ],
};

const CONFIG: SimulationConfigFormValues = {
  inflationEnabled: true,
  expectedInflation: "5",
  usuryRate: "25,5",
};

describe("encodeScenario / decodeScenario", () => {
  it("REQ-028: a scenario with expenses, extra payments, inflation and usury survives the round trip", () => {
    const fragment = encodeScenario(FORM, CONFIG);
    expect(fragment.startsWith("v=1&")).toBe(true);
    expect(decodeScenario(`#${fragment}`)).toEqual({ form: FORM, config: CONFIG });
  });

  it("REQ-028: a scenario without inflation, usury or expenses survives the round trip", () => {
    const form = { ...FORM, monthlyExpenses: [], extraPayments: [], upfrontCosts: "" };
    const fragment = encodeScenario(form, DEFAULT_CONFIG_FORM_VALUES);
    expect(decodeScenario(fragment)).toEqual({ form, config: DEFAULT_CONFIG_FORM_VALUES });
  });

  it("REQ-028: an address without a scenario loads nothing", () => {
    expect(decodeScenario("")).toBeNull();
    expect(decodeScenario("#")).toBeNull();
    expect(decodeScenario("#seccion")).toBeNull();
  });

  it.each([
    ["another version", (f: string) => f.replace("v=1", "v=99")],
    ["an unknown rate type", (f: string) => f.replace("t=na", "t=xx")],
    ["a missing principal", (f: string) => f.replace(/(^|&)m=[^&]*/, "")],
    ["an out-of-range term", (f: string) => f.replace("n=240", "n=400")],
    ["text instead of a number", (f: string) => f.replace("r=14%2C5", "r=abc")],
    ["an expense missing its value", (f: string) => f.replace(/&ev=[^&]*/, "")],
    ["a payment missing its mode", (f: string) => f.replace("&pm=i", "")],
  ])("Review Focus 4: an address with %s is invalid", (_, tamper) => {
    const fragment = tamper(encodeScenario(FORM, CONFIG));
    expect(decodeScenario(fragment)).toEqual({ error: "invalid" });
  });
});
