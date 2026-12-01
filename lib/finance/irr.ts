import { Decimal } from "./decimal";

const TOLERANCE = new Decimal("1e-12");
const MAX_ITERATIONS = 200;
const INITIAL_GUESS = new Decimal("0.01");
const LOWER_BRACKET = new Decimal("-0.99");
const UPPER_BRACKET = new Decimal(10);

function netPresentValue(cashFlows: Decimal[], rate: Decimal): Decimal {
  const factor = new Decimal(1).div(rate.plus(1));
  let discount = new Decimal(1);
  let total = new Decimal(0);
  for (const flow of cashFlows) {
    total = total.plus(flow.times(discount));
    discount = discount.times(factor);
  }
  return total;
}

function npvDerivative(cashFlows: Decimal[], rate: Decimal): Decimal {
  const factor = new Decimal(1).div(rate.plus(1));
  let discount = factor;
  let total = new Decimal(0);
  cashFlows.forEach((flow, period) => {
    discount = discount.times(factor);
    total = total.minus(flow.times(period).times(discount));
  });
  return total;
}

function hasSignChange(cashFlows: Decimal[]): boolean {
  return cashFlows.some((f) => f.greaterThan(0)) && cashFlows.some((f) => f.lessThan(0));
}

function newton(cashFlows: Decimal[]): Decimal | null {
  let rate = INITIAL_GUESS;
  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const derivative = npvDerivative(cashFlows, rate);
    if (derivative.isZero()) return null;
    const next = rate.minus(netPresentValue(cashFlows, rate).div(derivative));
    if (!next.isFinite() || next.lessThanOrEqualTo(LOWER_BRACKET)) return null;
    if (next.minus(rate).abs().lessThan(TOLERANCE)) return next;
    rate = next;
  }
  return null;
}

function bisection(cashFlows: Decimal[]): Decimal | null {
  let low = LOWER_BRACKET;
  let high = UPPER_BRACKET;
  let npvLow = netPresentValue(cashFlows, low);
  if (npvLow.times(netPresentValue(cashFlows, high)).greaterThan(0)) return null;
  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const mid = low.plus(high).div(2);
    const npvMid = netPresentValue(cashFlows, mid);
    if (high.minus(low).lessThan(TOLERANCE)) return mid;
    if (npvMid.times(npvLow).lessThanOrEqualTo(0)) high = mid;
    else {
      low = mid;
      npvLow = npvMid;
    }
  }
  return null;
}

/** Periodic IRR (per cash-flow period); null when the flows have no rate of return. */
export function internalRateOfReturn(cashFlows: Decimal[]): Decimal | null {
  if (!hasSignChange(cashFlows)) return null;
  // Newton converges in a few steps for loan flows; bisection covers its failures
  return newton(cashFlows) ?? bisection(cashFlows);
}
