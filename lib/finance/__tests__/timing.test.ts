import { describe, expect, it } from "vitest";
import { Decimal } from "../decimal";
import { savingsByTiming, timingSimulation } from "../timing";
import type { SimulationConfig } from "../types";
import { case1Input, expectWithinOnePeso } from "./helpers";

const noInflation: SimulationConfig = { currency: "COP", inflationEnabled: false };

describe("savingsByTiming", () => {
  const points = savingsByTiming(case1Input(), new Decimal(10_000_000), "reduceTerm", noInflation);
  const at = (period: number) => points.find((p) => p.period === period)!;

  it("REQ-024: $10.000.000 at installment 12 saves $71.370.801 and at 120 saves $22.039.031", () => {
    expectWithinOnePeso(at(12).interestSaved, 71_370_801);
    expectWithinOnePeso(at(120).interestSaved, 22_039_031);
  });

  it("REQ-024: samples at most maxPoints periods and savings decrease over time", () => {
    expect(points.length).toBeLessThanOrEqual(120);
    for (let i = 1; i < points.length; i++) {
      expect(points[i].interestSaved.lessThanOrEqualTo(points[i - 1].interestSaved)).toBe(true);
    }
    expect(points.every((p) => p.interestSavedToday === undefined)).toBe(true);
  });

  it("REQ-024: ignores the user's own extra payments when measuring a single payment", () => {
    const withExtras = savingsByTiming(
      case1Input({
        extraPayments: [
          {
            id: "a",
            amount: new Decimal(200_000),
            frequency: "monthly",
            startPeriod: 1,
            mode: "reduceTerm",
          },
        ],
      }),
      new Decimal(10_000_000),
      "reduceTerm",
      noInflation,
    );
    expectWithinOnePeso(withExtras.find((p) => p.period === 12)!.interestSaved, 71_370_801);
  });

  it("REQ-024: with inflation, adds a series in today's pesos that is smaller than the nominal one", () => {
    const withInflation = savingsByTiming(
      case1Input(),
      new Decimal(10_000_000),
      "reduceTerm",
      {
        currency: "COP",
        inflationEnabled: true,
        expectedInflation: new Decimal("0.05"),
      },
      24,
    );
    expect(withInflation.length).toBeLessThanOrEqual(24);
    for (const point of withInflation.filter((p) => p.interestSaved.greaterThan(0))) {
      expect(point.interestSavedToday!.lessThan(point.interestSaved)).toBe(true);
    }
  });
});

describe("timingSimulation", () => {
  it("REQ-024: yields the same points as savingsByTiming, one period at a time", () => {
    const config: SimulationConfig = {
      currency: "COP",
      inflationEnabled: true,
      expectedInflation: new Decimal("0.05"),
    };
    const amount = new Decimal(10_000_000);
    const simulation = timingSimulation(case1Input(), amount, "reduceTerm", config);
    const all = savingsByTiming(case1Input(), amount, "reduceTerm", config);
    expect(simulation.periods).toEqual(all.map((point) => point.period));
    const at120 = simulation.pointAt(120);
    const expected = all.find((point) => point.period === 120)!;
    expect(at120.interestSaved.equals(expected.interestSaved)).toBe(true);
    expect(at120.interestSavedToday!.equals(expected.interestSavedToday!)).toBe(true);
  });
});
