import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CASE_1, fillLoan, startSimulation } from "@/test/simulatorHelpers";

async function figure(label: string) {
  const term = await screen.findByText(label, { selector: "dt" });
  const card = term.parentElement;
  if (!card) throw new Error(`No card for ${label}`);
  // Intl separates the currency symbol with a non-breaking space
  return within(card).getByRole("definition").textContent?.replace(/\s/g, " ");
}

describe("SummaryCards", () => {
  it("REQ-018 case 1: installment, total interest, total paid and cost per peso", async () => {
    const user = await startSimulation();
    await fillLoan(user, CASE_1);
    expect(await figure("Cuota mensual")).toBe("$ 1.184.038");
    expect(await figure("Total de intereses")).toBe("$ 184.169.079");
    expect(await figure("Total pagado")).toBe("$ 284.169.079");
    expect(await figure("Por cada $1 prestado pagas")).toBe("$ 2,84");
  });

  it("REQ-018 case 8: a 0% loan has no interest", async () => {
    const user = await startSimulation();
    await fillLoan(user, { principal: "12000000", rate: "0", termMonths: "12" });
    expect(await figure("Cuota mensual")).toBe("$ 1.000.000");
    expect(await figure("Total de intereses")).toBe("$ 0");
    expect(await figure("Total pagado")).toBe("$ 12.000.000");
    expect(await figure("Por cada $1 prestado pagas")).toBe("$ 1,00");
  });

  it("REQ-018: without insurance or charges the installment shows no second amount", async () => {
    const user = await startSimulation();
    await fillLoan(user, CASE_1);
    await screen.findByText("Cuota mensual");
    expect(screen.queryByText(/Con seguros y cargos/)).not.toBeInTheDocument();
  });
});
