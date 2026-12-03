import { describe, expect, it } from "vitest";
import { Decimal } from "../decimal";
import { expandExtraPayments } from "../extraPayments";
import { buildAmortizationSchedule } from "../schedule";
import type { ExtraPayment, ScheduleRow } from "../types";
import { case1Input, expectWithinOnePeso } from "./helpers";

const totalInterest = (rows: ScheduleRow[]) =>
  rows.reduce((total, row) => total.plus(row.interest), new Decimal(0));

const extra = (overrides: Partial<ExtraPayment>): ExtraPayment => ({
  id: "x",
  amount: new Decimal(10_000_000),
  frequency: "once",
  startPeriod: 12,
  mode: "reduceTerm",
  ...overrides,
});

const baseInterest = totalInterest(buildAmortizationSchedule(case1Input()));

function runCase1With(extraPayments: ExtraPayment[]) {
  const rows = buildAmortizationSchedule(case1Input({ extraPayments }));
  return { rows, saved: baseInterest.minus(totalInterest(rows)), last: rows.at(-1)! };
}

describe("expandExtraPayments", () => {
  it("REQ-015: expands once, monthly and annual payments up to the end period", () => {
    const byPeriod = expandExtraPayments(
      [
        extra({ id: "a", frequency: "once", startPeriod: 5, amount: new Decimal(100) }),
        extra({
          id: "b",
          frequency: "monthly",
          startPeriod: 3,
          endPeriod: 5,
          amount: new Decimal(10),
        }),
        extra({
          id: "c",
          frequency: "annual",
          startPeriod: 12,
          endPeriod: 36,
          amount: new Decimal(1),
        }),
      ],
      240,
    );
    expect([...byPeriod.keys()].sort((x, y) => x - y)).toEqual([3, 4, 5, 12, 24, 36]);
    expect(byPeriod.get(5)!.amount.toString()).toBe("110");
  });

  it("REQ-015: a recurring payment without end period runs until the last period", () => {
    const byPeriod = expandExtraPayments([extra({ frequency: "annual", startPeriod: 12 })], 240);
    expect(byPeriod.size).toBe(20);
    expect(byPeriod.has(240)).toBe(true);
  });

  it("REQ-016: several payments in the same month add up and any reduceInstallment marks the month", () => {
    const byPeriod = expandExtraPayments(
      [extra({ id: "a", mode: "reduceTerm" }), extra({ id: "b", mode: "reduceInstallment" })],
      240,
    );
    expect(byPeriod.get(12)).toEqual({ amount: new Decimal(20_000_000), reduceInstallment: true });
  });
});

describe("buildAmortizationSchedule — extra payments", () => {
  it("REQ-019 case 2: $10.000.000 after installment 12, reduce term → saves $71.370.801, ends at 172", () => {
    const { rows, saved, last } = runCase1With([extra({})]);
    expectWithinOnePeso(saved, 71_370_801);
    expect(last.period).toBe(172);
    expect(last.closingBalance.isZero()).toBe(true);
    expect(rows[11].extraPayment.toString()).toBe("10000000");
    expect(rows[12].installment.minus(rows[0].installment).abs().lessThan("1e-10")).toBe(true);
  });

  it("REQ-019 case 3: same payment at installment 120 → saves $22.039.031, ends at 213", () => {
    const { saved, last } = runCase1With([extra({ startPeriod: 120 })]);
    expectWithinOnePeso(saved, 22_039_031);
    expect(last.period).toBe(213);
  });

  it("REQ-019 case 4: reduce installment → saves $17.295.936, new installment $1.064.319, ends at 240", () => {
    const { rows, saved, last } = runCase1With([extra({ mode: "reduceInstallment" })]);
    expectWithinOnePeso(saved, 17_295_936);
    expectWithinOnePeso(rows[12].installment, 1_064_319);
    expect(last.period).toBe(240);
    expect(last.closingBalance.isZero()).toBe(true);
  });

  it("REQ-019 case 5: $200.000 every month from installment 1 → saves $84.372.064, ends at 145", () => {
    const { saved, last } = runCase1With([
      extra({ amount: new Decimal(200_000), frequency: "monthly", startPeriod: 1 }),
    ]);
    expectWithinOnePeso(saved, 84_372_064);
    expect(last.period).toBe(145);
    expect(last.closingBalance.isZero()).toBe(true);
  });

  it("REQ-019 case 6: $2.400.000 every 12 installments → saves $80.150.706, ends at 148", () => {
    const { saved, last } = runCase1With([
      extra({ amount: new Decimal(2_400_000), frequency: "annual", startPeriod: 12 }),
    ]);
    expectWithinOnePeso(saved, 80_150_706);
    expect(last.period).toBe(148);
  });

  it("REQ-015: a payment larger than the balance cancels the loan and reports the surplus as unapplied", () => {
    const { rows, last } = runCase1With([extra({ amount: new Decimal(500_000_000) })]);
    expect(last.period).toBe(12);
    expect(last.closingBalance.isZero()).toBe(true);
    expect(last.extraPayment.equals(rows[11].openingBalance.minus(rows[11].principalPaid))).toBe(
      true,
    );
    expect(last.extraPayment.plus(last.extraPaymentUnapplied).toString()).toBe("500000000");
  });

  it("REQ-015: a recurring payment stops once the balance reaches 0", () => {
    const { rows, last } = runCase1With([
      extra({ amount: new Decimal(40_000_000), frequency: "monthly", startPeriod: 1 }),
    ]);
    expect(last.period).toBe(3);
    expect(last.closingBalance.isZero()).toBe(true);
    const applied = rows.reduce((total, row) => total.plus(row.extraPayment), new Decimal(0));
    expect(applied.lessThan(100_000_000)).toBe(true);
  });

  it("REQ-015 case 5: a recurring payment due when the installment already paid off the loan is not reported as unapplied", () => {
    const { last } = runCase1With([
      extra({ amount: new Decimal(200_000), frequency: "monthly", startPeriod: 1 }),
    ]);
    expect(last.period).toBe(145);
    expect(last.extraPayment.isZero()).toBe(true);
    expect(last.extraPaymentUnapplied.isZero()).toBe(true);
  });

  it("REQ-015: a payment at installment 0 is treated as a smaller loan", () => {
    const withInitialExtra = buildAmortizationSchedule(
      case1Input({ extraPayments: [extra({ startPeriod: 0, mode: "reduceInstallment" })] }),
    );
    const smallerLoan = buildAmortizationSchedule(
      case1Input({ principal: new Decimal(90_000_000) }),
    );
    expect(withInitialExtra).toHaveLength(240);
    expect(withInitialExtra[0].openingBalance.toString()).toBe("90000000");
    expect(
      withInitialExtra[0].installment.minus(smallerLoan[0].installment).abs().lessThan("1e-10"),
    ).toBe(true);
  });

  it("REQ-016: mixed modes in the same month are summed and the installment is recalculated", () => {
    const mixed = runCase1With([
      extra({ id: "a", amount: new Decimal(5_000_000), mode: "reduceTerm" }),
      extra({ id: "b", amount: new Decimal(5_000_000), mode: "reduceInstallment" }),
    ]);
    const single = runCase1With([extra({ mode: "reduceInstallment" })]);
    expect(mixed.saved.minus(single.saved).abs().lessThan("1e-10")).toBe(true);
    expect(mixed.last.period).toBe(240);
  });

  it("REQ-009/016: constant principal + reduce term keeps the principal portion and shortens the term", () => {
    const rows = buildAmortizationSchedule(
      case1Input({ system: "constantPrincipal", extraPayments: [extra({})] }),
    );
    const portion = new Decimal(100_000_000).div(240);
    expect(rows[12].principalPaid.minus(portion).abs().lessThan("1e-10")).toBe(true);
    expect(rows.length).toBeLessThan(240);
    expect(rows.at(-1)!.closingBalance.isZero()).toBe(true);
  });

  it("REQ-009/016: constant principal + reduce installment spreads the balance over the remaining periods", () => {
    const rows = buildAmortizationSchedule(
      case1Input({
        system: "constantPrincipal",
        extraPayments: [extra({ mode: "reduceInstallment" })],
      }),
    );
    const expectedPortion = rows[11].closingBalance.div(240 - 12);
    expect(rows[12].principalPaid.minus(expectedPortion).abs().lessThan("1e-10")).toBe(true);
    expect(rows).toHaveLength(240);
  });
});
