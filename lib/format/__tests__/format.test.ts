import { describe, expect, it } from "vitest";
import { Decimal } from "@/lib/finance";
import {
  formatCompactMoney,
  formatInteger,
  formatMoney,
  formatPercent,
  formatShare,
  formatYearMonth,
  parseLocaleNumber,
} from "../format";

const NBSP = " ";

describe("formatMoney", () => {
  it("REQ-004: shows COP with thousands separator and no decimals", () => {
    expect(formatMoney(new Decimal("1184037.83"), "COP")).toBe(`$${NBSP}1.184.038`);
    expect(formatMoney(new Decimal(0), "COP")).toBe(`$${NBSP}0`);
  });

  it("REQ-004: rounds half up to whole pesos", () => {
    expect(formatMoney(new Decimal("0.5"), "COP")).toBe(`$${NBSP}1`);
    expect(formatMoney(new Decimal("184169078.516"), "COP")).toBe(`$${NBSP}184.169.079`);
  });

  it("REQ-018: shows cents when a figure is a ratio, like the cost per peso borrowed", () => {
    expect(formatMoney(new Decimal("2.84169079"), "COP", { fractionDigits: 2 })).toBe(
      `$${NBSP}2,84`,
    );
    expect(formatMoney(new Decimal(1), "COP", { fractionDigits: 2 })).toBe(`$${NBSP}1,00`);
  });
});

describe("formatPercent", () => {
  it("REQ-007: formats decimal rates as Colombian percentages", () => {
    expect(formatPercent(new Decimal("0.149342"))).toBe("14,93%");
    expect(formatPercent(new Decimal("0.010978852"), 4)).toBe("1,0979%");
    expect(formatPercent(new Decimal("0.14"), 0)).toBe("14%");
  });
});

describe("formatInteger", () => {
  it("REQ-004: groups thousands with dots", () => {
    expect(formatInteger(new Decimal(100_000_000))).toBe("100.000.000");
  });
});

describe("parseLocaleNumber", () => {
  it("REQ-030: reads Colombian thousands separators", () => {
    expect(parseLocaleNumber("100.000.000")!.toString()).toBe("100000000");
    expect(parseLocaleNumber("$ 1.000")!.toString()).toBe("1000");
  });

  it("REQ-030: reads a comma as the decimal separator", () => {
    expect(parseLocaleNumber("14,5")!.toString()).toBe("14.5");
    expect(parseLocaleNumber("0,14")!.toString()).toBe("0.14");
    expect(parseLocaleNumber("1.234.567,89")!.toString()).toBe("1234567.89");
  });

  it("REQ-030: accepts a dot as decimal separator when it cannot be a thousands separator", () => {
    expect(parseLocaleNumber("14.5")!.toString()).toBe("14.5");
    expect(parseLocaleNumber("0.14")!.toString()).toBe("0.14");
  });

  it("REQ-030: ignores spaces, currency and percent signs, keeps the sign", () => {
    expect(parseLocaleNumber(" 14 % ")!.toString()).toBe("14");
    expect(parseLocaleNumber("-2,5")!.toString()).toBe("-2.5");
  });

  it("REQ-030: returns null for empty or invalid text", () => {
    expect(parseLocaleNumber("")).toBeNull();
    expect(parseLocaleNumber("   ")).toBeNull();
    expect(parseLocaleNumber("abc")).toBeNull();
    expect(parseLocaleNumber("1,2,3")).toBeNull();
    expect(parseLocaleNumber("12a")).toBeNull();
  });
});

describe("formatCompactMoney", () => {
  it("REQ-004: abbreviates millions for chart axes", () => {
    // Same "$ " prefix as formatMoney, whatever Intl's compact currency pattern does
    expect(formatCompactMoney(new Decimal(184_169_079), "COP")).toBe(`$${NBSP}184,2${NBSP}M`);
    expect(formatCompactMoney(new Decimal(1_500_000), "COP")).toBe(`$${NBSP}1,5${NBSP}M`);
    expect(formatCompactMoney(new Decimal(0), "COP")).toBe(`$${NBSP}0`);
  });
});

describe("formatShare", () => {
  it("REQ-022/023: a share of a chart shows one decimal only when it has one", () => {
    expect(formatShare(0.9226798)).toBe("92,3%");
    expect(formatShare(1)).toBe("100%");
    expect(formatShare(0)).toBe("0%");
  });
});

describe("formatYearMonth", () => {
  it("REQ-027: a table date reads as a short month and the year", () => {
    expect(formatYearMonth({ year: 2027, month: 1 })).toBe("ene 2027");
    expect(formatYearMonth({ year: 2046, month: 12 })).toBe("dic 2046");
  });
});
