import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Figure } from "../Figure";

describe("Figure", () => {
  it("REQ-035: its notes live inside the definition, so the list stays valid", () => {
    const { container } = render(
      <dl>
        <Figure
          label="Costo efectivo anual (CEA)"
          value="14,38% E.A."
          details={["Incluye costos."]}
        />
      </dl>,
    );
    const card = container.querySelector("dl > div");
    expect([...(card?.children ?? [])].map((child) => child.tagName)).toEqual(["DT", "DD"]);
    expect(screen.getByRole("definition")).toHaveTextContent("14,38% E.A.Incluye costos.");
  });
});
