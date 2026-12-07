import { describe, expect, it } from "vitest";
import { analyzeLoan, Decimal, savingsByTiming, type ExtraPayment } from "@/lib/finance";
import { case1Input } from "@/lib/finance/__tests__/helpers";
import {
  toBalanceSeries,
  toCompositionSeries,
  toMonthlyPaymentSeries,
  toTimingSeries,
} from "../series";

const config = { currency: "COP" as const, inflationEnabled: false };
const case2Extra: ExtraPayment = {
  id: "a",
  amount: new Decimal(10_000_000),
  frequency: "once",
  startPeriod: 12,
  mode: "reduceTerm",
};
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

describe("toCompositionSeries", () => {
  const rows = analyzeLoan(case1Input(), config).amortizationSchedule;

  it("REQ-022: 240 installments are grouped into 20 yearly bars", () => {
    const series = toCompositionSeries(rows);
    expect(series.grouping).toBe("year");
    expect(series.points).toHaveLength(20);
    expect(series.points.map((point) => point.key)).toEqual(
      Array.from({ length: 20 }, (_, index) => index + 1),
    );
  });

  it("REQ-022: grouping keeps the totals of interest and principal", () => {
    const { points } = toCompositionSeries(rows);
    const interest = rows.reduce((total, row) => total.plus(row.interest), new Decimal(0));
    expect(Math.abs(sum(points.map((point) => point.interest)) - interest.toNumber())).toBeLessThan(
      0.01,
    );
    expect(Math.abs(sum(points.map((point) => point.principal)) - 100_000_000)).toBeLessThan(0.01);
  });

  it("REQ-022: up to 60 installments keep one bar per installment", () => {
    const short = analyzeLoan(case1Input({ termMonths: 60 }), config).amortizationSchedule;
    const series = toCompositionSeries(short);
    expect(series.grouping).toBe("installment");
    expect(series.points).toHaveLength(60);
    expect(series.points[0].interest).toBeCloseTo(short[0].interest.toNumber(), 6);
  });

  it("REQ-022: a short last year is its own bar", () => {
    const series = toCompositionSeries(
      analyzeLoan(case1Input({ termMonths: 66 }), config).amortizationSchedule,
    );
    expect(series.points).toHaveLength(6);
  });
});

describe("toBalanceSeries", () => {
  it("REQ-023: starts at the principal, follows both scenarios and stops the paid-off line", () => {
    const analysis = analyzeLoan(case1Input({ extraPayments: [case2Extra] }), config);
    const { points, payments } = toBalanceSeries(analysis);
    expect(points[0]).toEqual({ period: 0, withExtra: 100_000_000, withoutExtra: 100_000_000 });
    expect(points).toHaveLength(241);
    expect(points[172].withExtra).toBeCloseTo(0, 6);
    expect(points[173].withExtra).toBeNull();
    expect(points[240].withoutExtra).toBeCloseTo(0, 6);
    expect(payments).toEqual([
      { period: 12, balance: analysis.amortizationSchedule[11].closingBalance.toNumber() },
    ]);
  });

  it("REQ-023: without extra payments there is a single line and no marks", () => {
    const { points, payments } = toBalanceSeries(analyzeLoan(case1Input(), config));
    expect(points.every((point) => point.withExtra === point.withoutExtra)).toBe(true);
    expect(payments).toEqual([]);
  });
});

describe("toTimingSeries", () => {
  it("REQ-024: turns the engine points into numbers, keeping today's pesos when present", () => {
    const points = savingsByTiming(case1Input(), new Decimal(10_000_000), "reduceTerm", {
      currency: "COP",
      inflationEnabled: true,
      expectedInflation: new Decimal("0.05"),
    });
    const series = toTimingSeries(points);
    expect(series).toHaveLength(points.length);
    expect(series[0].saved).toBeCloseTo(points[0].interestSaved.toNumber(), 6);
    expect(series[0].savedToday).toBeCloseTo(points[0].interestSavedToday!.toNumber(), 6);
  });
});

describe("toMonthlyPaymentSeries", () => {
  it("REQ-025: compares each monthly payment with its value in today's pesos", () => {
    const rows = analyzeLoan(case1Input(), config).amortizationSchedule;
    const series = toMonthlyPaymentSeries(rows, new Decimal("0.05"));
    expect(series).toHaveLength(240);
    expect(series[0].nominal).toBeCloseTo(rows[0].installment.toNumber(), 6);
    const monthlyFactor = 1.05 ** (1 / 12);
    expect(series[0].today).toBeCloseTo(series[0].nominal / monthlyFactor, 4);
    expect(series[239].today).toBeCloseTo(series[239].nominal / 1.05 ** 20, 2);
  });
});
