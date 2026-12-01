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

  it("REQ-010: life insurance on the initial amount is constant and costs more than on the balance", () => {
    const onBalance = buildAmortizationSchedule(
      case1Input({
        lifeInsurance: { kind: "monthlyRate", value: new Decimal("0.0005"), base: "balance" },
      }),
    );
    const onPrincipal = buildAmortizationSchedule(
      case1Input({
        lifeInsurance: { kind: "monthlyRate", value: new Decimal("0.0005"), base: "principal" },
      }),
    );
    expect(onBalance[0].lifeInsurance.toString()).toBe("50000");
    expect(onBalance[1].lifeInsurance.lessThan(onBalance[0].lifeInsurance)).toBe(true);
    expect(onPrincipal.every((r) => r.lifeInsurance.toString() === "50000")).toBe(true);
    expect(
      sum(onPrincipal, (r) => r.lifeInsurance).greaterThan(sum(onBalance, (r) => r.lifeInsurance)),
    ).toBe(true);
  });

  it("REQ-010: fixed-amount life insurance is the same every month", () => {
    const rows = buildAmortizationSchedule(
      case1Input({
        lifeInsurance: { kind: "fixedAmount", value: new Decimal(30_000), base: "balance" },
      }),
    );
    expect(rows.every((r) => r.lifeInsurance.toString() === "30000")).toBe(true);
  });

  it("REQ-011: other monthly charges are added to the total payment", () => {
    const rows = buildAmortizationSchedule(
      case1Input({
        otherMonthlyCharges: new Decimal(15_000),
        lifeInsurance: { kind: "fixedAmount", value: new Decimal(30_000), base: "balance" },
      }),
    );
    const first = rows[0];
    expect(first.otherCharges.toString()).toBe("15000");
    expect(first.totalPayment.equals(first.installment.plus(45_000))).toBe(true);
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
