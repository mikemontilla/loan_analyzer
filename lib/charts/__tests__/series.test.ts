import { describe, expect, it } from "vitest";
import { analyzeLoan, Decimal, savingsByTiming, type ExtraPayment } from "@/lib/finance";
import { case1Input } from "@/lib/finance/__tests__/helpers";
import {
  markablePeriods,
  toBalanceShares,
  toCompositionShares,
  toCumulativeInterestShares,
  toBalanceSeries,
  toCompositionSeries,
  toCumulativeInterestSeries,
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
  it("REQ-023 case 1: starts at the principal and ends at 0 in installment 240", () => {
    const { points, payments } = toBalanceSeries(
      analyzeLoan(case1Input(), config).amortizationSchedule,
    );
    expect(points[0]).toEqual({ period: 0, balance: 100_000_000 });
    expect(points).toHaveLength(241);
    expect(points[240].balance).toBeCloseTo(0, 6);
    expect(payments).toEqual([]);
  });

  it("REQ-023 case 2: follows this loan only, stops when it is paid off and marks each extra payment", () => {
    const rows = analyzeLoan(
      case1Input({ extraPayments: [case2Extra] }),
      config,
    ).amortizationSchedule;
    const { points, payments } = toBalanceSeries(rows);
    expect(points).toHaveLength(173);
    expect(points[172].balance).toBeCloseTo(0, 6);
    expect(payments).toEqual([{ period: 12, balance: rows[11].closingBalance.toNumber() }]);
  });
});

describe("toCumulativeInterestSeries", () => {
  it("REQ-023 case 1: starts at 0 and adds up to the total interest by installment 240", () => {
    const { points, payments } = toCumulativeInterestSeries(
      analyzeLoan(case1Input(), config).amortizationSchedule,
    );
    expect(points[0]).toEqual({ period: 0, interest: 0 });
    expect(points).toHaveLength(241);
    expect(points[240].interest).toBeCloseTo(184_169_079, -1);
    expect(
      points.every((point, index) => index === 0 || point.interest > points[index - 1].interest),
    ).toBe(true);
    expect(payments).toEqual([]);
  });

  it("REQ-023 case 2: stops when the loan is paid off and marks each extra payment on the line", () => {
    const rows = analyzeLoan(
      case1Input({ extraPayments: [case2Extra] }),
      config,
    ).amortizationSchedule;
    const { points, payments } = toCumulativeInterestSeries(rows);
    expect(points).toHaveLength(173);
    expect(points[172].interest).toBeCloseTo(112_798_277, -1);
    expect(payments).toEqual([{ period: 12, interest: points[12].interest }]);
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

describe("percentage views", () => {
  const rows = analyzeLoan(case1Input(), config).amortizationSchedule;
  const withExtra = analyzeLoan(
    case1Input({ extraPayments: [case2Extra] }),
    config,
  ).amortizationSchedule;

  it("REQ-022 case 1: each bar splits 100% between interest and principal", () => {
    const { grouping, points } = toCompositionShares(toCompositionSeries(rows));
    expect(grouping).toBe("year");
    for (const point of points) {
      expect(point.interest + point.principal + point.monthlyExpenses).toBeCloseTo(1, 12);
    }
    expect(points[0].interest).toBeCloseTo(0.92268, 5);
    expect(points[19].principal).toBeCloseTo(0.93215, 5);
  });

  it("REQ-023 case 2: the balance falls from 100% of the loan to 0%, marks included", () => {
    const series = toBalanceSeries(withExtra);
    const shares = toBalanceShares(series);
    expect(shares.points[0].balance).toBe(1);
    expect(shares.points.at(-1)!.balance).toBeCloseTo(0, 12);
    expect(shares.payments).toEqual([
      { period: 12, balance: series.payments[0].balance / 100_000_000 },
    ]);
  });

  it("REQ-023 case 2: the interest paid reaches exactly 100% in the last installment", () => {
    const series = toCumulativeInterestSeries(withExtra);
    const shares = toCumulativeInterestShares(series);
    expect(shares.points[0].interest).toBe(0);
    expect(shares.points.at(-1)).toEqual({ period: 172, interest: 1 });
    expect(shares.payments[0].interest).toBeCloseTo(series.payments[0].interest / 112_798_277, 6);
  });

  it("REQ-023: a loan without interest stays at 0% instead of dividing by zero", () => {
    const free = analyzeLoan(
      case1Input({ rate: { value: new Decimal(0), type: "effectiveAnnual" } }),
      config,
    ).amortizationSchedule;
    const { points } = toCumulativeInterestShares(toCumulativeInterestSeries(free));
    expect(points.every((point) => point.interest === 0)).toBe(true);
  });
});

describe("markablePeriods", () => {
  const points = (count: number) =>
    Array.from({ length: count }, (_, index) => ({ period: index + 1, balance: 0 }));

  it("REQ-023: marks each extra payment when there are few of them", () => {
    expect(markablePeriods(points(20))).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
  });

  it("REQ-023: a payment in every installment is not marked, since a dot on every point says nothing", () => {
    expect(markablePeriods(points(240))).toEqual([]);
  });
});
