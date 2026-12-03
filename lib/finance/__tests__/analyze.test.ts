import { describe, expect, it } from "vitest";
import { analyzeLoan } from "../analyze";
import { Decimal } from "../decimal";
import type { ExtraPayment, SimulationConfig } from "../types";
import { case1Input, expectWithinOnePeso } from "./helpers";

const config: SimulationConfig = { currency: "COP", inflationEnabled: false };
const case2Extra: ExtraPayment = {
  id: "a",
  amount: new Decimal(10_000_000),
  frequency: "once",
  startPeriod: 12,
  mode: "reduceTerm",
};

describe("analyzeLoan", () => {
  it("REQ-018/007: case 1 summary, rate equivalences and no savings without extra payments", () => {
    const analysis = analyzeLoan(case1Input(), config);
    expectWithinOnePeso(analysis.summary.totalInterest, 184_169_079);
    expect(analysis.rates.monthlyRate.times(100).toDecimalPlaces(4).toString()).toBe("1.0979");
    expect(analysis.savings).toBeUndefined();
    expect(analysis.today).toBeUndefined();
    expect(analysis.effectiveAnnualCost!.minus("0.14").abs().lessThan("1e-6")).toBe(true);
  });

  it("REQ-019 case 2: compares against the scenario without extra payments", () => {
    const analysis = analyzeLoan(case1Input({ extraPayments: [case2Extra] }), config);
    expectWithinOnePeso(analysis.savings!.interestSaved, 71_370_801);
    expect(analysis.savings!.monthsSaved).toBe(68);
    expect(analysis.baselineSummary.lastPeriod).toBe(240);
    expect(analysis.savings!.interestSavedToday).toBeUndefined();
  });

  it("REQ-021 case 2 + 5% inflation: today's pesos for both scenarios", () => {
    const analysis = analyzeLoan(case1Input({ extraPayments: [case2Extra] }), {
      currency: "COP",
      inflationEnabled: true,
      expectedInflation: new Decimal("0.05"),
    });
    const { current, baseline } = analysis.today!;
    expectWithinOnePeso(current.totalInterest, 87_938_160);
    expectWithinOnePeso(current.totalPaid, 155_305_335);
    expectWithinOnePeso(baseline.totalInterest, 128_938_331);
    expectWithinOnePeso(baseline.totalPaid, 181_090_821);
    expectWithinOnePeso(analysis.savings!.interestSavedToday!, 41_000_171);
  });

  it("REQ-003: flags a rate above the configured usury rate without blocking the calculation", () => {
    const input = case1Input({ rate: { value: new Decimal("0.30"), type: "effectiveAnnual" } });
    const analysis = analyzeLoan(input, { ...config, usuryRate: new Decimal("0.25") });
    expect(analysis.usuryExceeded).toBe(true);
    expect(analysis.amortizationSchedule).toHaveLength(240);
    expect(
      analyzeLoan(case1Input(), { ...config, usuryRate: new Decimal("0.25") }).usuryExceeded,
    ).toBe(false);
  });

  it("REQ-003: without a usury rate there is no usury check", () => {
    expect(analyzeLoan(case1Input(), config).usuryExceeded).toBeNull();
  });

  it("REQ-014: reports estimated and theoretical balances for loans in progress", () => {
    const estimated = analyzeLoan(
      case1Input({ currentLoan: { currentPeriod: 12, balance: "estimate" } }),
      config,
    );
    expect(estimated.currentLoan).toMatchObject({ balanceIsEstimated: true });
    expect(
      estimated.currentLoan!.startBalance.equals(estimated.currentLoan!.theoreticalBalance),
    ).toBe(true);

    const entered = analyzeLoan(
      case1Input({ currentLoan: { currentPeriod: 12, balance: new Decimal(95_000_000) } }),
      config,
    );
    expect(entered.currentLoan).toMatchObject({ balanceIsEstimated: false });
    expect(entered.currentLoan!.startBalance.toString()).toBe("95000000");
    expect(entered.currentLoan!.theoreticalBalance.greaterThan(95_000_000)).toBe(true);
  });

  it("REQ-034: analyzes a 360-month loan with monthly extra payments in under 200 ms", () => {
    const input = case1Input({
      termMonths: 360,
      extraPayments: [
        { ...case2Extra, amount: new Decimal(50_000), frequency: "monthly", startPeriod: 1 },
      ],
    });
    analyzeLoan(input, config); // warm-up
    const started = performance.now();
    analyzeLoan(input, {
      ...config,
      inflationEnabled: true,
      expectedInflation: new Decimal("0.05"),
    });
    expect(performance.now() - started).toBeLessThan(200);
  });
});
