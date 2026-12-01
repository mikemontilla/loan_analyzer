import { describe, expect, it } from "vitest";
import { Decimal } from "../decimal";
import { internalRateOfReturn } from "../irr";

const flows = (...values: number[]) => values.map((value) => new Decimal(value));

describe("internalRateOfReturn", () => {
  it("REQ-020: finds the rate of a simple loan", () => {
    // 1000 received, 1100 repaid one month later → 10% per month
    expect(internalRateOfReturn(flows(1000, -1100))!.toDecimalPlaces(10).toString()).toBe("0.1");
  });

  it("REQ-020: returns 0 for interest-free flows", () => {
    expect(
      internalRateOfReturn(
        flows(1200, -100, -100, -100, -100, -100, -100, -100, -100, -100, -100, -100, -100),
      )!
        .abs()
        .lessThan("1e-12"),
    ).toBe(true);
  });

  it("REQ-020: returns null when flows never change sign", () => {
    expect(internalRateOfReturn(flows(-100, -10, -10))).toBeNull();
    expect(internalRateOfReturn(flows(0, -10, -10))).toBeNull();
  });
});
