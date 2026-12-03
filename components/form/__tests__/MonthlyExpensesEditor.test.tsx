import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { expenseRow, expenseRows } from "@/test/expenses";
import { figure } from "@/test/figures";
import { CASE_1, fillLoan, startSimulation } from "@/test/simulatorHelpers";

async function setupCase1() {
  const user = await startSimulation();
  await fillLoan(user, CASE_1);
  await user.click(screen.getByText("Opciones avanzadas"));
  return user;
}

const addButton = () => screen.getByRole("button", { name: "Agregar gasto mensual" });

describe("MonthlyExpensesEditor", () => {
  it("REQ-010: starts with a life insurance charged as a % of the balance", async () => {
    await setupCase1();
    expect(screen.getByRole("heading", { name: "Gastos mensuales" })).toBeInTheDocument();
    expect(expenseRows()).toHaveLength(1);
    expect(expenseRow(1).getByLabelText("Nombre")).toHaveValue("Seguro de vida");
    expect(expenseRow(1).getByLabelText("Tipo")).toHaveDisplayValue("% del saldo");
    expect(expenseRow(1).getByLabelText("Valor (% mensual)")).toHaveValue("");
    expect(await figure("Total de gastos mensuales")).toBe("$ 0");
  });

  it("REQ-010: a % of the balance is added to the installment and to the total", async () => {
    const user = await setupCase1();
    await user.type(expenseRow(1).getByLabelText("Valor (% mensual)"), "0,05");
    expect(await screen.findByText("Con gastos mensuales: $ 1.234.038")).toBeInTheDocument();
    expect(await figure("Total de gastos mensuales")).toBe("$ 8.387.447");
  });

  it("REQ-010: a % of the initial principal costs more in total and keeps the typed %", async () => {
    const user = await setupCase1();
    await user.type(expenseRow(1).getByLabelText("Valor (% mensual)"), "0,05");
    await user.selectOptions(expenseRow(1).getByLabelText("Tipo"), "principalRate");
    expect(expenseRow(1).getByLabelText("Valor (% mensual)")).toHaveValue("0,05");
    expect(await figure("Total de gastos mensuales")).toBe("$ 12.000.000");
  });

  it("REQ-010: adds a fixed monthly expense in a new row that receives the focus", async () => {
    const user = await setupCase1();
    await user.type(expenseRow(1).getByLabelText("Valor (% mensual)"), "0,05");
    await user.click(addButton());

    expect(expenseRows()).toHaveLength(2);
    const name = expenseRow(2).getByLabelText("Nombre");
    expect(name).toHaveFocus();
    expect(expenseRow(2).getByLabelText("Tipo")).toHaveDisplayValue("Valor fijo");
    await user.type(name, "Cuota de manejo");
    await user.type(expenseRow(2).getByLabelText("Valor mensual ($)"), "15000");
    expect(expenseRow(2).getByLabelText("Valor mensual ($)")).toHaveValue("15.000");

    expect(await screen.findByText("Con gastos mensuales: $ 1.249.038")).toBeInTheDocument();
    expect(await figure("Total de gastos mensuales")).toBe("$ 11.987.447");
  });

  it("REQ-010: deletes any row, including the life insurance, and returns focus to the add button", async () => {
    const user = await setupCase1();
    await user.click(addButton());
    await user.type(expenseRow(2).getByLabelText("Nombre"), "Cuota de manejo");
    await user.type(expenseRow(2).getByLabelText("Valor mensual ($)"), "15000");

    await user.click(screen.getByRole("button", { name: "Eliminar Seguro de vida" }));
    expect(expenseRows()).toHaveLength(1);
    expect(expenseRow(1).getByLabelText("Nombre")).toHaveValue("Cuota de manejo");
    expect(addButton()).toHaveFocus();
    expect(await figure("Total de gastos mensuales")).toBe("$ 3.600.000");

    await user.click(screen.getByRole("button", { name: "Eliminar Cuota de manejo" }));
    expect(expenseRows()).toHaveLength(0);
    expect(screen.getByText(/No tienes gastos mensuales/)).toBeInTheDocument();
  });

  it("REQ-010: an unnamed row can still be deleted by its number", async () => {
    const user = await setupCase1();
    await user.click(addButton());
    await user.click(screen.getByRole("button", { name: "Eliminar gasto 2" }));
    expect(expenseRows()).toHaveLength(1);
  });

  it("REQ-010: switching between a % and a fixed amount clears the value", async () => {
    const user = await setupCase1();
    await user.type(expenseRow(1).getByLabelText("Valor (% mensual)"), "0,05");
    await user.selectOptions(expenseRow(1).getByLabelText("Tipo"), "fixedAmount");
    expect(expenseRow(1).getByLabelText("Valor mensual ($)")).toHaveValue("");
  });

  it("REQ-030: a mistyped value is flagged on its own row", async () => {
    const user = await setupCase1();
    await user.type(expenseRow(1).getByLabelText("Valor (% mensual)"), "abc");
    expect(expenseRow(1).getByLabelText("Valor (% mensual)")).toHaveAccessibleDescription(
      expect.stringContaining("Escribe un número válido"),
    );
  });

  it("keeps the monthly expenses after visiting the configuration step", async () => {
    const user = await setupCase1();
    await user.click(addButton());
    await user.type(expenseRow(2).getByLabelText("Nombre"), "Cuota de manejo");
    await user.click(screen.getByRole("button", { name: "Configuración" }));
    await user.click(screen.getByRole("button", { name: "Iniciar simulación" }));

    expect(screen.getByText("Opciones avanzadas").closest("details")).toHaveAttribute("open");
    expect(expenseRow(2).getByLabelText("Nombre")).toHaveValue("Cuota de manejo");
  });
});
