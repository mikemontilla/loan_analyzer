import { Decimal } from "../decimal";
import { describe, expect, it } from "vitest";
import { monthlyToEffectiveAnnual, rateEquivalents, toMonthlyRate } from "../rates";

describe("rates", () => {
  it("REQ-007 case 1: 14% EA converts to 1.0979% monthly", () => {
    const monthlyRate = toMonthlyRate({ value: new Decimal("0.14"), type: "effectiveAnnual" });
    expect(monthlyRate.times(100).toDecimalPlaces(4).toString()).toBe("1.0979");
  });

  it("REQ-007 case 7: 14% NAMV is equivalent to 14.93% EA", () => {
    const rates = rateEquivalents({ value: new Decimal("0.14"), type: "nominalAnnualMonthly" });
    expect(rates.effectiveAnnualRate.times(100).toDecimalPlaces(2).toString()).toBe("14.93");
    expect(rates.monthlyRate.equals(new Decimal("0.14").div(12))).toBe(true);
  });

  it("REQ-007: monthly rate is used directly and annualized both ways", () => {
    const rates = rateEquivalents({ value: new Decimal("0.01"), type: "monthly" });
    expect(rates.monthlyRate.toString()).toBe("0.01");
    expect(rates.nominalAnnualRate.toString()).toBe("0.12");
    expect(rates.effectiveAnnualRate.toDecimalPlaces(10).toString()).toBe("0.1268250301");
  });

  it("REQ-007: EA → MV → EA round trip is lossless", () => {
    const ea = new Decimal("0.14");
    const back = monthlyToEffectiveAnnual(toMonthlyRate({ value: ea, type: "effectiveAnnual" }));
    expect(back.minus(ea).abs().lessThan("1e-20")).toBe(true);
  });

  it("REQ-007: a 0% rate is 0 in all three equivalences", () => {
    const rates = rateEquivalents({ value: new Decimal(0), type: "effectiveAnnual" });
    expect(rates.effectiveAnnualRate.isZero()).toBe(true);
    expect(rates.monthlyRate.isZero()).toBe(true);
    expect(rates.nominalAnnualRate.isZero()).toBe(true);
  });
});
