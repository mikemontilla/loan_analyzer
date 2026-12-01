import { describe, expect, it } from "vitest";
import { Decimal } from "../decimal";
import { buildAmortizationSchedule, estimateBalance, scheduleStart } from "../schedule";
import { case1Input, expectWithinOnePeso } from "./helpers";

describe("current loan", () => {
  const fullSchedule = buildAmortizationSchedule(case1Input());

  it("REQ-014: estimates the balance from the theoretical schedule", () => {
    expectWithinOnePeso(
      estimateBalance(case1Input(), 12),
      fullSchedule[11].closingBalance.toString(),
    );
    expect(estimateBalance(case1Input(), 0).toString()).toBe("100000000");
  });

  it("REQ-014: estimated balance ignores extra payments", () => {
    const input = case1Input({
      extraPayments: [
        {
          id: "a",
          amount: new Decimal(1_000_000),
          frequency: "monthly",
          startPeriod: 1,
          mode: "reduceTerm",
        },
      ],
    });
    expectWithinOnePeso(estimateBalance(input, 12), fullSchedule[11].closingBalance.toString());
  });

  it("REQ-013/014: from installment 12 with an estimated balance, the schedule matches rows 13–240 of case 1", () => {
    const rows = buildAmortizationSchedule(
      case1Input({ currentLoan: { currentPeriod: 12, balance: "estimate" } }),
    );
    expect(rows).toHaveLength(228);
    expect(rows[0].period).toBe(13);
    expect(rows.at(-1)!.period).toBe(240);
    rows.forEach((row, index) => {
      const original = fullSchedule[index + 12];
      expectWithinOnePeso(row.installment, original.installment.toString());
      expectWithinOnePeso(row.closingBalance, original.closingBalance.toString());
    });
    expect(rows.at(-1)!.closingBalance.isZero()).toBe(true);
  });

  it("REQ-014: the first simulated installment falls on firstPaymentMonth", () => {
    const rows = buildAmortizationSchedule(
      case1Input({
        currentLoan: { currentPeriod: 12, balance: "estimate" },
        firstPaymentMonth: { year: 2027, month: 3 },
      }),
    );
    expect([rows[0].year, rows[0].month]).toEqual([2027, 3]);
  });

  it("REQ-014: a balance entered by the user is used instead of the estimate", () => {
    const input = case1Input({
      currentLoan: { currentPeriod: 12, balance: new Decimal(95_000_000) },
    });
    const rows = buildAmortizationSchedule(input);
    expect(rows[0].openingBalance.toString()).toBe("95000000");
    expect(scheduleStart(input)).toMatchObject({ startPeriod: 12 });
    expect(rows.at(-1)!.closingBalance.isZero()).toBe(true);
  });

  it("REQ-013: current installment 0 behaves as a new loan", () => {
    const rows = buildAmortizationSchedule(
      case1Input({ currentLoan: { currentPeriod: 0, balance: "estimate" } }),
    );
    expect(rows).toHaveLength(240);
    expect(rows[0].installment.equals(fullSchedule[0].installment)).toBe(true);
  });

  it("REQ-015: an extra payment at the current installment reduces the starting balance", () => {
    const input = case1Input({
      currentLoan: { currentPeriod: 12, balance: new Decimal(95_000_000) },
      extraPayments: [
        {
          id: "a",
          amount: new Decimal(5_000_000),
          frequency: "once",
          startPeriod: 12,
          mode: "reduceTerm",
        },
      ],
    });
    expect(buildAmortizationSchedule(input)[0].openingBalance.toString()).toBe("90000000");
    expect(scheduleStart(input).initialExtraPayment.toString()).toBe("5000000");
  });
});
