import { describe, expect, it } from "vitest";
import { Decimal } from "../decimal";
import { buildAmortizationSchedule } from "../schedule";
import type { ScheduleRow } from "../types";
import { case1Input, expectWithinOnePeso } from "./helpers";

const sum = (rows: ScheduleRow[], pick: (row: ScheduleRow) => Decimal) =>
  rows.reduce((total, row) => total.plus(pick(row)), new Decimal(0));

describe("buildAmortizationSchedule — base schedule", () => {
  it("REQ-018 case 1: 240 rows and total interest $184.169.079", () => {
    const rows = buildAmortizationSchedule(case1Input());
    expect(rows).toHaveLength(240);
    expectWithinOnePeso(
      sum(rows, (r) => r.interest),
      184_169_079,
    );
    expectWithinOnePeso(rows[0].installment, 1_184_038);
    expect(rows[0].openingBalance.toString()).toBe("100000000");
  });

  it("REQ-032 case 9: final balance is exactly 0", () => {
    const rows = buildAmortizationSchedule(case1Input());
    expect(rows.at(-1)!.closingBalance.isZero()).toBe(true);
  });

  it("REQ-018 case 8: $12.000.000 at 0% over 12 months → $1.000.000 installments, $0 interest", () => {
    const rows = buildAmortizationSchedule(
      case1Input({
        principal: new Decimal(12_000_000),
        rate: { value: new Decimal(0), type: "effectiveAnnual" },
        termMonths: 12,
      }),
    );
    expect(rows).toHaveLength(12);
    expect(rows.every((r) => r.installment.toString() === "1000000")).toBe(true);
    expect(sum(rows, (r) => r.interest).isZero()).toBe(true);
    expect(rows.at(-1)!.closingBalance.isZero()).toBe(true);
  });

  it("REQ-009: constant principal pays principal / n every month with a decreasing installment", () => {
    const rows = buildAmortizationSchedule(case1Input({ system: "constantPrincipal" }));
    const expectedPrincipal = new Decimal(100_000_000).div(240);
    expect(rows).toHaveLength(240);
    for (const row of rows) {
      expect(row.principalPaid.minus(expectedPrincipal).abs().lessThan("1e-10")).toBe(true);
    }
    expect(rows[1].installment.lessThan(rows[0].installment)).toBe(true);
    expect(rows.at(-1)!.closingBalance.isZero()).toBe(true);
  });

  it("REQ-010: a % expense on the initial amount is constant and costs more than on the balance", () => {
    const onBalance = buildAmortizationSchedule(
      case1Input({
        monthlyExpenses: [{ id: "life", kind: "balanceRate", value: new Decimal("0.0005") }],
      }),
    );
    const onPrincipal = buildAmortizationSchedule(
      case1Input({
        monthlyExpenses: [{ id: "life", kind: "principalRate", value: new Decimal("0.0005") }],
      }),
    );
    expect(onBalance[0].monthlyExpenses.toString()).toBe("50000");
    expect(onBalance[1].monthlyExpenses.lessThan(onBalance[0].monthlyExpenses)).toBe(true);
    expect(onPrincipal.every((r) => r.monthlyExpenses.toString() === "50000")).toBe(true);
    expect(
      sum(onPrincipal, (r) => r.monthlyExpenses).greaterThan(
        sum(onBalance, (r) => r.monthlyExpenses),
      ),
    ).toBe(true);
  });

  it("REQ-010: a fixed monthly expense is the same every month", () => {
    const rows = buildAmortizationSchedule(
      case1Input({
        monthlyExpenses: [{ id: "fee", kind: "fixedAmount", value: new Decimal(30_000) }],
      }),
    );
    expect(rows.every((r) => r.monthlyExpenses.toString() === "30000")).toBe(true);
  });

  it("REQ-010: several monthly expenses add up and are part of the total payment", () => {
    const rows = buildAmortizationSchedule(
      case1Input({
        monthlyExpenses: [
          { id: "life", kind: "balanceRate", value: new Decimal("0.0005") },
          { id: "fire", kind: "principalRate", value: new Decimal("0.0001") },
          { id: "fee", kind: "fixedAmount", value: new Decimal(15_000) },
        ],
      }),
    );
    const first = rows[0];
    // 50.000 on the balance + 10.000 on the principal + 15.000 fixed
    expect(first.monthlyExpenses.toString()).toBe("75000");
    expect(first.totalPayment.equals(first.installment.plus(75_000))).toBe(true);
  });

  it("assigns calendar months from firstPaymentMonth, rolling December into January", () => {
    const rows = buildAmortizationSchedule(
      case1Input({ firstPaymentMonth: { year: 2026, month: 11 } }),
    );
    expect(rows.slice(0, 3).map((r) => [r.period, r.year, r.month])).toEqual([
      [1, 2026, 11],
      [2, 2026, 12],
      [3, 2027, 1],
    ]);
  });
});
