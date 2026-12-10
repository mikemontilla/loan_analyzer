import { describe, expect, it } from "vitest";
import { installmentTicks } from "../ticks";

describe("installmentTicks", () => {
  it("REQ-023: puts the installment axis on round multiples, at most seven ticks", () => {
    expect(installmentTicks(0, 240)).toEqual([0, 60, 120, 180, 240]);
    expect(installmentTicks(2, 240)).toEqual([60, 120, 180, 240]);
    expect(installmentTicks(1, 172)).toEqual([24, 48, 72, 96, 120, 144, 168]);
    expect(installmentTicks(1, 12)).toEqual([6, 12]);
    expect(installmentTicks(0, 360)).toEqual([0, 60, 120, 180, 240, 300, 360]);
  });
});
