import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { figure } from "@/test/figures";
import { expenseRow } from "@/test/expenses";
import { CASE_1, fillLoan, startSimulation } from "@/test/simulatorHelpers";

async function setupCase1() {
  const user = await startSimulation();
  await fillLoan(user, CASE_1);
  await user.click(screen.getByText("Opciones avanzadas"));
  return user;
}

const field = (label: string) => screen.getByLabelText(label);

describe("AdvancedOptions", () => {
  it("is collapsed by default with fixed installment, an empty life insurance and no costs", async () => {
    await startSimulation();
    const details = screen.getByText("Opciones avanzadas").closest("details");
    expect(details).not.toHaveAttribute("open");
    expect(field("Sistema de amortización")).toHaveDisplayValue("Cuota fija (francesa)");
    expect(expenseRow(1).getByLabelText("Nombre")).toHaveValue("Seguro de vida");
    expect(field("Costos iniciales")).toHaveValue("");
  });

  it("REQ-009: constant principal shows the first installment and how it decreases", async () => {
    const user = await setupCase1();
    await user.selectOptions(field("Sistema de amortización"), "constantPrincipal");
    expect(await figure("Primera cuota")).toBe("$ 1.514.552");
    expect(screen.getByText("Baja cada mes hasta $ 421.241 en la última cuota.")).toBeVisible();
    expect(await figure("Total de intereses")).toBe("$ 132.295.166");
    expect(screen.queryByText("Cuota mensual", { selector: "dt" })).not.toBeInTheDocument();
  });

  it("REQ-009/REQ-010: constant principal with a monthly expense shows both notes", async () => {
    const user = await setupCase1();
    await user.selectOptions(field("Sistema de amortización"), "constantPrincipal");
    await user.type(expenseRow(1).getByLabelText("Valor (% mensual)"), "0,05");
    expect(await screen.findByText(/^Con gastos mensuales:/)).toBeInTheDocument();
    expect(screen.getByText(/^Baja cada mes hasta/)).toBeInTheDocument();
  });

  it("REQ-020: without extra costs the effective annual cost equals the E.A. rate", async () => {
    await setupCase1();
    expect(await figure("Costo efectivo anual (CEA)")).toBe("14,00% E.A.");
  });

  it("REQ-012/REQ-020: upfront costs raise the total paid and the effective annual cost", async () => {
    const user = await setupCase1();
    await user.type(field("Costos iniciales"), "2000000");
    expect(await figure("Costo efectivo anual (CEA)")).toBe("14,38% E.A.");
    expect(await figure("Total pagado")).toBe("$ 286.169.079");
  });

  it("REQ-020: shows 'No disponible' when the effective annual cost cannot be computed", async () => {
    const user = await setupCase1();
    await fillLoan(user, { principal: "1000000" });
    await user.type(field("Costos iniciales"), "1000000");
    expect(await figure("Costo efectivo anual (CEA)")).toBe("No disponible");
  });
});
