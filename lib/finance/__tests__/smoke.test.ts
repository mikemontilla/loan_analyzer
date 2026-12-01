import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";

describe("test runner", () => {
  it("runs with decimal.js available", () => {
    expect(new Decimal("0.1").plus("0.2").equals("0.3")).toBe(true);
  });
});
