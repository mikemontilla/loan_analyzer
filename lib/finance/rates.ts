import { MONTHS_PER_YEAR } from "./constants";
import { Decimal } from "./decimal";
import type { InterestRate, RateEquivalents } from "./types";

const ONE = new Decimal(1);

export function effectiveAnnualToMonthly(effectiveAnnualRate: Decimal): Decimal {
  return ONE.plus(effectiveAnnualRate)
    .pow(ONE.div(MONTHS_PER_YEAR))
    .minus(1);
}

export function monthlyToEffectiveAnnual(monthlyRate: Decimal): Decimal {
  return ONE.plus(monthlyRate).pow(MONTHS_PER_YEAR).minus(1);
}

export function toMonthlyRate(rate: InterestRate): Decimal {
  const value = new Decimal(rate.value);
  switch (rate.type) {
    case "effectiveAnnual":
      return effectiveAnnualToMonthly(value);
    case "nominalAnnualMonthly":
      return value.div(MONTHS_PER_YEAR);
    case "monthly":
      return value;
  }
}

// REQ-007
export function rateEquivalents(rate: InterestRate): RateEquivalents {
  const monthlyRate = toMonthlyRate(rate);
  return {
    monthlyRate,
    effectiveAnnualRate: monthlyToEffectiveAnnual(monthlyRate),
    nominalAnnualRate: monthlyRate.times(MONTHS_PER_YEAR),
  };
}
