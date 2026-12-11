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
    // Separate paragraphs, so screen readers pause between the value and its note
    const parts = [...screen.getByRole("definition").children];
    expect(parts.map((part) => [part.tagName, part.textContent])).toEqual([
      ["P", "14,38% E.A."],
      ["P", "Incluye costos."],
    ]);
  });
});
