import { render, screen } from "@testing-library/react";
import type { TooltipContentProps } from "recharts";
import { describe, expect, it } from "vitest";
import { ChartTooltip } from "../ChartTooltip";

const props = {
  active: true,
  label: 20,
  payload: [{ dataKey: "interest", name: "Intereses", value: 1_078_023, color: "#ffffff" }],
} as unknown as TooltipContentProps;

describe("ChartTooltip", () => {
  it("REQ-022: a series' swatch uses its own color when the mark's edge is the surface color", () => {
    render(
      <ChartTooltip
        {...props}
        title={(period) => `Cuota ${period}`}
        format={(value) => String(value)}
        colors={{ interest: "#f47230" }}
      />,
    );
    const item = screen.getByText("Intereses").closest("li")!;
    const swatch = item.querySelector("[aria-hidden='true']") as HTMLElement;
    expect(swatch.style.backgroundColor).toBe("rgb(244, 114, 48)");
  });
});
