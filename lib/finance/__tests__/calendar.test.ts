import { describe, expect, it } from "vitest";
import { monthAfter } from "../calendar";

describe("monthAfter", () => {
  it("REQ-027: the first payment falls in the month after today", () => {
    expect(monthAfter(new Date(2026, 4, 31))).toEqual({ year: 2026, month: 6 });
  });

  it("REQ-027: December rolls over to January of the next year", () => {
    expect(monthAfter(new Date(2026, 11, 1))).toEqual({ year: 2027, month: 1 });
  });
});
