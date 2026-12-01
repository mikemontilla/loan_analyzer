import { monthOfPeriod } from "./calendar";
import { Decimal } from "./decimal";
import { expandExtraPayments, type PeriodExtraPayment } from "./extraPayments";
import { fixedInstallment } from "./installment";
import { toMonthlyRate } from "./rates";
import type { LoanInput, ScheduleRow } from "./types";

const ZERO = new Decimal(0);

interface ScheduleContext {
  input: LoanInput;
  monthlyRate: Decimal;
  /** Period whose installment was the last one already paid (0 for a new loan) */
  startPeriod: number;
  extras: Map<number, PeriodExtraPayment>;
}

/** Fixed installment (fixedInstallment) or fixed principal portion (constantPrincipal) */
function planAmount(ctx: ScheduleContext, balance: Decimal, paidPeriods: number): Decimal {
  const remaining = ctx.input.termMonths - paidPeriods;
  return ctx.input.system === "fixedInstallment"
    ? fixedInstallment(balance, ctx.monthlyRate, remaining)
    : balance.div(remaining);
}

function lifeInsuranceFor(input: LoanInput, balance: Decimal): Decimal {
  const { kind, value, base } = input.lifeInsurance;
  if (kind === "fixedAmount") return new Decimal(value);
  return (base === "principal" ? input.principal : balance).times(value);
}

function scheduledPrincipal(
  ctx: ScheduleContext,
  plan: Decimal,
  interest: Decimal,
  balance: Decimal,
  period: number,
): Decimal {
  // Last installment absorbs rounding so balance ends at exactly 0
  if (period === ctx.input.termMonths) return balance;
  const principal = ctx.input.system === "fixedInstallment" ? plan.minus(interest) : plan;
  return Decimal.min(principal, balance);
}

/** Spec 5: extra payments go 100% to principal; any surplus over the balance is not applied. */
function applyExtra(balance: Decimal, extra: PeriodExtraPayment | undefined) {
  if (!extra) return { applied: ZERO, unapplied: ZERO };
  const applied = Decimal.min(extra.amount, balance);
  return { applied, unapplied: extra.amount.minus(applied) };
}

function buildRow(
  ctx: ScheduleContext,
  period: number,
  openingBalance: Decimal,
  plan: Decimal,
): ScheduleRow {
  const { input } = ctx;
  const interest = openingBalance.times(ctx.monthlyRate);
  const principalPaid = scheduledPrincipal(ctx, plan, interest, openingBalance, period);
  const installment = interest.plus(principalPaid);
  const lifeInsurance = lifeInsuranceFor(input, openingBalance);
  const otherCharges = new Decimal(input.otherMonthlyCharges);
  const afterInstallment = openingBalance.minus(principalPaid);
  const { applied, unapplied } = applyExtra(afterInstallment, ctx.extras.get(period));
  const { year, month } = monthOfPeriod(input.firstPaymentMonth, ctx.startPeriod + 1, period);

  return {
    period,
    year,
    month,
    openingBalance,
    interest,
    principalPaid,
    lifeInsurance,
    otherCharges,
    installment,
    extraPayment: applied,
    extraPaymentUnapplied: unapplied,
    totalPayment: installment.plus(lifeInsurance).plus(otherCharges).plus(applied),
    closingBalance: afterInstallment.minus(applied),
  };
}

function shouldReplan(ctx: ScheduleContext, row: ScheduleRow): boolean {
  const extra = ctx.extras.get(row.period);
  return Boolean(extra?.reduceInstallment) && row.closingBalance.greaterThan(0);
}

function scheduleFrom(ctx: ScheduleContext, initialBalance: Decimal): ScheduleRow[] {
  // Spec edge case: an extra payment at the starting period acts as a smaller loan
  let balance = initialBalance.minus(
    applyExtra(initialBalance, ctx.extras.get(ctx.startPeriod)).applied,
  );
  let plan = planAmount(ctx, balance, ctx.startPeriod);
  const rows: ScheduleRow[] = [];

  for (
    let period = ctx.startPeriod + 1;
    period <= ctx.input.termMonths && balance.greaterThan(0);
    period++
  ) {
    const row = buildRow(ctx, period, balance, plan);
    rows.push(row);
    balance = row.closingBalance;
    // Reduce installment keeps the end date; reduce term keeps the installment (spec 5)
    if (shouldReplan(ctx, row)) plan = planAmount(ctx, balance, period);
  }
  return rows;
}

export interface ScheduleStart {
  /** Last installment already paid (0 for a new loan) */
  startPeriod: number;
  startBalance: Decimal;
  /** Extra payment applied at startPeriod, before the first simulated installment */
  initialExtraPayment: Decimal;
}

function contextFor(input: LoanInput): ScheduleContext {
  return {
    input,
    monthlyRate: toMonthlyRate(input.rate),
    startPeriod: 0,
    extras: expandExtraPayments(input.extraPayments, input.termMonths),
  };
}

export function scheduleStart(input: LoanInput): ScheduleStart {
  const ctx = contextFor(input);
  const startBalance = new Decimal(input.principal);
  const { applied } = applyExtra(startBalance, ctx.extras.get(ctx.startPeriod));
  return { startPeriod: ctx.startPeriod, startBalance, initialExtraPayment: applied };
}

export function buildAmortizationSchedule(input: LoanInput): ScheduleRow[] {
  return scheduleFrom(contextFor(input), scheduleStart(input).startBalance);
}
