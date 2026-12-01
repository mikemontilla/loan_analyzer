import { expect } from "vitest";
import { Decimal } from "../decimal";
import type { LoanInput } from "../types";

/** REQ-032: acceptance figures must match within $1 */
export function expectWithinOnePeso(actual: Decimal, expected: number | string): void {
  const diff = actual.minus(new Decimal(expected)).abs();
  expect(diff.lessThanOrEqualTo(1), `${actual.toFixed(2)} vs ${expected}`).toBe(true);
}

/** Acceptance case 1: $100.000.000, 14% EA, 240 months, fixed installment */
export function case1Input(overrides: Partial<LoanInput> = {}): LoanInput {
  return {
    principal: new Decimal(100_000_000),
    rate: { value: new Decimal("0.14"), type: "effectiveAnnual" },
    termMonths: 240,
    system: "fixedInstallment",
    lifeInsurance: { kind: "monthlyRate", value: new Decimal(0), base: "balance" },
    otherMonthlyCharges: new Decimal(0),
    upfrontCosts: new Decimal(0),
    extraPayments: [],
    firstPaymentMonth: { year: 2027, month: 1 },
    ...overrides,
  };
}
