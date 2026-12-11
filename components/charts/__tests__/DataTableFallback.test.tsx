import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DataTableFallback } from "../DataTableFallback";

describe("DataTableFallback", () => {
  it("REQ-035: the scrolling table can be reached and scrolled with the keyboard", () => {
    render(
      <DataTableFallback
        caption="Cuánto debes en cada cuota"
        table={{ columns: ["Cuota", "Saldo"], rows: [["1", "$ 99.913.847"]] }}
      />,
    );
    const region = screen.getByRole("region", { name: "Cuánto debes en cada cuota" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region).toContainElement(screen.getByRole("table"));
  });
});
