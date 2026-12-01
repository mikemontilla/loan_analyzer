import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { figure } from "@/test/figures";
import { CASE_1, fillLoan, startSimulation } from "@/test/simulatorHelpers";

async function setupCase1() {
  const user = await startSimulation();
  await fillLoan(user, CASE_1);
  await user.click(screen.getByText("Opciones avanzadas"));
  return user;
}

const field = (label: string) => screen.getByLabelText(label);

describe("AdvancedOptions", () => {
  it("is collapsed by default with fixed installment, no insurance and no costs", async () => {
    await startSimulation();
    const details = screen.getByText("Opciones avanzadas").closest("details");
    expect(details).not.toHaveAttribute("open");
    expect(field("Sistema de amortización")).toHaveDisplayValue("Cuota fija (francesa)");
    expect(field("Seguro de vida (% mensual)")).toHaveValue("");
  });

  it("REQ-009: constant principal shows the first installment and how it decreases", async () => {
    const user = await setupCase1();
    await user.selectOptions(field("Sistema de amortización"), "constantPrincipal");
    expect(await figure("Primera cuota")).toBe("$ 1.514.552");
    expect(screen.getByText("Baja cada mes hasta $ 421.241 en la última cuota.")).toBeVisible();
    expect(await figure("Total de intereses")).toBe("$ 132.295.166");
    expect(screen.queryByText("Cuota mensual", { selector: "dt" })).not.toBeInTheDocument();
  });

  it("REQ-009/REQ-010: constant principal with insurance shows both notes", async () => {
    const user = await setupCase1();
    await user.selectOptions(field("Sistema de amortización"), "constantPrincipal");
    await user.type(field("Seguro de vida (% mensual)"), "0,05");
    expect(await screen.findByText(/^Con seguros y cargos:/)).toBeInTheDocument();
    expect(screen.getByText(/^Baja cada mes hasta/)).toBeInTheDocument();
  });

  it("REQ-010: insurance on the balance adds to the installment and its total", async () => {
    const user = await setupCase1();
    await user.type(field("Seguro de vida (% mensual)"), "0,05");
    expect(await screen.findByText("Con seguros y cargos: $ 1.234.038")).toBeInTheDocument();
    expect(await figure("Total de seguros y cargos")).toBe("$ 8.387.447");
  });

  it("REQ-010: insurance on the initial principal costs more in total than on the balance", async () => {
    const user = await setupCase1();
    await user.type(field("Seguro de vida (% mensual)"), "0,05");
    await user.selectOptions(field("El seguro se calcula sobre"), "principal");
    expect(await figure("Total de seguros y cargos")).toBe("$ 12.000.000");
  });

  it("REQ-010: a fixed monthly insurance is charged every month and clears the old value", async () => {
    const user = await setupCase1();
    await user.type(field("Seguro de vida (% mensual)"), "0,05");
    await user.selectOptions(field("Cómo se cobra el seguro de vida"), "fixedAmount");
    const amount = field("Seguro de vida (valor mensual)");
    expect(amount).toHaveValue("");
    expect(screen.queryByLabelText("El seguro se calcula sobre")).not.toBeInTheDocument();
    await user.type(amount, "30000");
    expect(amount).toHaveValue("30.000");
    expect(await figure("Total de seguros y cargos")).toBe("$ 7.200.000");
  });

  it("REQ-011: other monthly charges add to the monthly payment", async () => {
    const user = await setupCase1();
    await user.type(field("Otros cargos mensuales"), "15000");
    expect(await screen.findByText("Con seguros y cargos: $ 1.199.038")).toBeInTheDocument();
    expect(await figure("Total de seguros y cargos")).toBe("$ 3.600.000");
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

  it("REQ-030: an invalid insurance percentage is flagged next to its field", async () => {
    const user = await setupCase1();
    await user.type(field("Seguro de vida (% mensual)"), "abc");
    expect(field("Seguro de vida (% mensual)")).toHaveAccessibleDescription(
      expect.stringContaining("Escribe un número válido"),
    );
  });
});
