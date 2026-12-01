import { Decimal } from "./decimal";

/** Spec formula 2: C = S · i / (1 − (1 + i)^−n) */
export function fixedInstallment(balance: Decimal, monthlyRate: Decimal, periods: number): Decimal {
  // Spec edge case: 0% rate → installment = balance / n (the formula would divide by zero)
  if (monthlyRate.isZero()) return balance.div(periods);
  const discount = new Decimal(1).minus(monthlyRate.plus(1).pow(-periods));
  return balance.times(monthlyRate).div(discount);
}
