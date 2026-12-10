import { describe, expect, it } from "vitest";
import { periodsToDuration } from "../duration";

describe("periodsToDuration", () => {
  it("REQ-026: whole years have no months left", () => {
    expect(periodsToDuration(240)).toEqual({ years: 20, months: 0 });
    expect(periodsToDuration(12)).toEqual({ years: 1, months: 0 });
  });

  it("REQ-026: splits installments into years and the months left over", () => {
    expect(periodsToDuration(89)).toEqual({ years: 7, months: 5 });
    expect(periodsToDuration(172)).toEqual({ years: 14, months: 4 });
  });

  it("REQ-026: less than a year is only months", () => {
    expect(periodsToDuration(11)).toEqual({ years: 0, months: 11 });
    expect(periodsToDuration(0)).toEqual({ years: 0, months: 0 });
  });
});
