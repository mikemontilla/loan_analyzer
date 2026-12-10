import { describe, expect, it } from "vitest";
import { Decimal } from "../decimal";
import {
  effectiveAnnualCost,
  paymentsInTodayPesos,
  presentValueTotals,
  summarizeSchedule,
} from "../indicators";
import { buildAmortizationSchedule } from "../schedule";
import { case1Input, expectWithinOnePeso } from "./helpers";

describe("summarizeSchedule", () => {
  it("REQ-018 case 1: totals, total paid $284.169.079 and $2,84 per peso borrowed", () => {
    const input = case1Input();
    const summary = summarizeSchedule(input, buildAmortizationSchedule(input));
    expectWithinOnePeso(summary.firstInstallment, 1_184_038);
    expectWithinOnePeso(summary.totalInterest, 184_169_079);
    expectWithinOnePeso(summary.totalPaid, 284_169_079);
    expect(summary.totalMonthlyExpenses.isZero()).toBe(true);
    expect(summary.lastPeriod).toBe(240);
    expect(summary.costPerPesoBorrowed.toDecimalPlaces(2).toString()).toBe("2.84");
  });

  it("REQ-018: monthly expenses, extra payments and upfront costs are part of the total paid", () => {
    const input = case1Input({
      monthlyExpenses: [
        { id: "life", kind: "fixedAmount", value: new Decimal(30_000) },
        { id: "fee", kind: "fixedAmount", value: new Decimal(10_000) },
      ],
      upfrontCosts: new Decimal(2_000_000),
      extraPayments: [
        {
          id: "a",
          amount: new Decimal(10_000_000),
          frequency: "once",
          startPeriod: 0,
          mode: "reduceTerm",
        },
      ],
    });
    const rows = buildAmortizationSchedule(input);
    const summary = summarizeSchedule(input, rows);
    const monthly = rows.reduce((t, r) => t.plus(r.totalPayment), new Decimal(0));
    expect(summary.totalMonthlyExpenses.equals(new Decimal(40_000).times(rows.length))).toBe(true);
    expect(summary.totalExtraPayments.toString()).toBe("10000000");
    expect(summary.totalPaid.equals(monthly.plus(10_000_000).plus(2_000_000))).toBe(true);
    expect(summary.firstTotalPayment.equals(rows[0].installment.plus(40_000))).toBe(true);
  });
});

describe("effectiveAnnualCost", () => {
  it("REQ-020: without insurance or costs it equals the loan's 14% EA", () => {
    const input = case1Input();
    const cost = effectiveAnnualCost(input, buildAmortizationSchedule(input))!;
    expect(cost.minus("0.14").abs().lessThan("1e-6")).toBe(true);
  });

  it("REQ-020: upfront costs and monthly expenses raise it above the loan rate", () => {
    const input = case1Input({
      upfrontCosts: new Decimal(2_000_000),
      monthlyExpenses: [{ id: "life", kind: "balanceRate", value: new Decimal("0.0005") }],
    });
    expect(effectiveAnnualCost(input, buildAmortizationSchedule(input))!.greaterThan("0.15")).toBe(
      true,
    );
  });

  it("REQ-020 case 8: an interest-free loan with no costs has a 0% effective cost", () => {
    const input = case1Input({
      principal: new Decimal(12_000_000),
      rate: { value: new Decimal(0), type: "effectiveAnnual" },
      termMonths: 12,
    });
    expect(
      effectiveAnnualCost(input, buildAmortizationSchedule(input))!.abs().lessThan("1e-9"),
    ).toBe(true);
  });

  it("REQ-020: is not available when upfront costs eat the whole loan", () => {
    const input = case1Input({ upfrontCosts: new Decimal(100_000_000) });
    expect(effectiveAnnualCost(input, buildAmortizationSchedule(input))).toBeNull();
  });
});

describe("presentValueTotals", () => {
  const input = case1Input();
  const rows = buildAmortizationSchedule(input);
  const summary = summarizeSchedule(input, rows);

  it("REQ-021: with 0% inflation, today's pesos equal nominal pesos", () => {
    const today = presentValueTotals(input, rows, new Decimal(0));
    expect(today.totalPaid.minus(summary.totalPaid).abs().lessThan("1e-6")).toBe(true);
    expect(today.totalInterest.minus(summary.totalInterest).abs().lessThan("1e-6")).toBe(true);
  });

  it("REQ-021: with 0% inflation, monthly expenses and cost per peso in today's pesos equal nominal ones", () => {
    const withExpenses = case1Input({
      monthlyExpenses: [{ id: "x", kind: "fixedAmount", value: new Decimal(15_000) }],
    });
    const expenseRows = buildAmortizationSchedule(withExpenses);
    const nominal = summarizeSchedule(withExpenses, expenseRows);
    const today = presentValueTotals(withExpenses, expenseRows, new Decimal(0));
    expect(
      today.totalMonthlyExpenses.minus(nominal.totalMonthlyExpenses).abs().lessThan("1e-6"),
    ).toBe(true);
    expect(
      today.costPerPesoBorrowed.minus(nominal.costPerPesoBorrowed).abs().lessThan("1e-12"),
    ).toBe(true);
  });

  it("REQ-021: with 5% inflation, today's pesos are lower than nominal pesos", () => {
    const today = presentValueTotals(input, rows, new Decimal("0.05"));
    expect(today.totalPaid.lessThan(summary.totalPaid)).toBe(true);
    expect(today.totalInterest.lessThan(summary.totalInterest)).toBe(true);
    expect(today.costPerPesoBorrowed.equals(today.totalPaid.div(100_000_000))).toBe(true);
  });

  it("REQ-021: a payment one month away is discounted by one monthly inflation step", () => {
    const oneMonth = case1Input({ termMonths: 1 });
    const [row] = buildAmortizationSchedule(oneMonth);
    const today = presentValueTotals(oneMonth, [row], new Decimal("0.05"));
    const monthlyFactor = new Decimal("1.05").pow(new Decimal(1).div(12));
    expect(today.totalPaid.minus(row.totalPayment.div(monthlyFactor)).abs().lessThan("1e-9")).toBe(
      true,
    );
  });
});

describe("paymentsInTodayPesos", () => {
  it("REQ-021/027 case 1 + 5% inflation: each total payment discounted by its month", () => {
    const rows = buildAmortizationSchedule(case1Input());
    const today = paymentsInTodayPesos(rows, new Decimal("0.05"));
    expect(today).toHaveLength(240);
    expectWithinOnePeso(today[0], "1179233.48");
    expectWithinOnePeso(today[239], "446251.40");
    // Adds up to the total paid in today's pesos shown in the cards
    expectWithinOnePeso(
      today.reduce((sum, value) => sum.plus(value), new Decimal(0)),
      181_090_821,
    );
  });

  it("REQ-021: with 0% inflation each payment keeps its nominal value", () => {
    const rows = buildAmortizationSchedule(case1Input());
    const today = paymentsInTodayPesos(rows, new Decimal(0));
    expect(today.every((value, index) => value.equals(rows[index].totalPayment))).toBe(true);
  });
});
