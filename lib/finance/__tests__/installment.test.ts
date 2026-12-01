import { describe, expect, it } from "vitest";
import { Decimal } from "../decimal";
import { fixedInstallment } from "../installment";
import { toMonthlyRate } from "../rates";
import { expectWithinOnePeso } from "./helpers";

const monthlyRate14Ea = toMonthlyRate({ value: new Decimal("0.14"), type: "effectiveAnnual" });

describe("fixedInstallment", () => {
  it("REQ-018 case 1: $100.000.000 at 14% EA over 240 months → $1.184.038", () => {
    expectWithinOnePeso(
      fixedInstallment(new Decimal(100_000_000), monthlyRate14Ea, 240),
      1_184_038,
    );
  });

  it("REQ-018 case 8: 0% rate divides the balance evenly without division by zero", () => {
    const installment = fixedInstallment(new Decimal(12_000_000), new Decimal(0), 12);
    expect(installment.toString()).toBe("1000000");
  });

  it("REQ-018: a 1-month term is a single installment of principal × (1 + i)", () => {
    const principal = new Decimal(100_000_000);
    const installment = fixedInstallment(principal, monthlyRate14Ea, 1);
    const expected = principal.times(monthlyRate14Ea.plus(1));
    expect(installment.minus(expected).abs().lessThan("1e-10")).toBe(true);
  });
});
