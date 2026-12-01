import { monthOfPeriod } from "./calendar";
import { Decimal } from "./decimal";
import { fixedInstallment } from "./installment";
import { toMonthlyRate } from "./rates";
import type { LoanInput, ScheduleRow } from "./types";

interface PaymentPlan {
  /** Fixed installment (fixedInstallment) or fixed principal portion (constantPrincipal) */
  amount: Decimal;
}

function planPayments(
  input: LoanInput,
  balance: Decimal,
  monthlyRate: Decimal,
  remainingPeriods: number,
): PaymentPlan {
  return input.system === "fixedInstallment"
    ? { amount: fixedInstallment(balance, monthlyRate, remainingPeriods) }
    : { amount: balance.div(remainingPeriods) };
}

function lifeInsuranceFor(input: LoanInput, balance: Decimal): Decimal {
  const { kind, value, base } = input.lifeInsurance;
  if (kind === "fixedAmount") return new Decimal(value);
  return (base === "principal" ? input.principal : balance).times(value);
}

function scheduledPrincipal(
  input: LoanInput,
  plan: PaymentPlan,
  interest: Decimal,
  balance: Decimal,
  isLastPeriod: boolean,
): Decimal {
  // Last installment absorbs rounding so balance ends at exactly 0
  if (isLastPeriod) return balance;
  const principal = input.system === "fixedInstallment" ? plan.amount.minus(interest) : plan.amount;
  return Decimal.min(principal, balance);
}

export function buildAmortizationSchedule(input: LoanInput): ScheduleRow[] {
  const monthlyRate = toMonthlyRate(input.rate);
  const firstPeriod = 1;
  let balance = new Decimal(input.principal);
  const plan = planPayments(input, balance, monthlyRate, input.termMonths);
  const rows: ScheduleRow[] = [];

  for (let period = firstPeriod; period <= input.termMonths && balance.greaterThan(0); period++) {
    const openingBalance = balance;
    const interest = openingBalance.times(monthlyRate);
    const principalPaid = scheduledPrincipal(input, plan, interest, openingBalance, period === input.termMonths);
    const installment = interest.plus(principalPaid);
    const lifeInsurance = lifeInsuranceFor(input, openingBalance);
    const otherCharges = new Decimal(input.otherMonthlyCharges);
    balance = openingBalance.minus(principalPaid);
    const { year, month } = monthOfPeriod(input.firstPaymentMonth, firstPeriod, period);

    rows.push({
      period,
      year,
      month,
      openingBalance,
      interest,
      principalPaid,
      lifeInsurance,
      otherCharges,
      installment,
      extraPayment: new Decimal(0),
      extraPaymentUnapplied: new Decimal(0),
      totalPayment: installment.plus(lifeInsurance).plus(otherCharges),
      closingBalance: balance,
    });
  }
  return rows;
}
