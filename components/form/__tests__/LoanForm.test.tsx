import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CASE_1, fillLoan, loanFields, startSimulation } from "@/test/simulatorHelpers";

describe("LoanForm", () => {
  it("REQ-005/REQ-004: the principal shows thousands separators while typing", async () => {
    const user = await startSimulation();
    await user.type(loanFields.principal(), "100000000");
    expect(loanFields.principal()).toHaveValue("100.000.000");
  });

  it("REQ-005: a pasted amount with decimals keeps only the whole pesos", async () => {
    const user = await startSimulation();
    await user.click(loanFields.principal());
    await user.paste("$ 100.000.000,50");
    expect(loanFields.principal()).toHaveValue("100.000.000");
  });

  it("REQ-005: editing in the middle of the amount keeps the caret next to the edited digit", async () => {
    const user = await startSimulation();
    await user.type(loanFields.principal(), "1000000");
    // "1.000.000": put the caret after the first "1" and insert a 5
    loanFields.principal().setSelectionRange(1, 1);
    await user.keyboard("5");
    expect(loanFields.principal()).toHaveValue("15.000.000");
    expect(loanFields.principal().selectionStart).toBe(2);
  });

  it("REQ-006: the rate type defaults to E.A. and offers M.V. and N.A.M.V.", async () => {
    await startSimulation();
    const rateType = loanFields.rateType();
    expect(rateType).toHaveDisplayValue(/E\.A\./);
    expect(screen.getByRole("option", { name: /M\.V\. \(mes vencido\)/ })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /N\.A\.M\.V\./ })).toBeInTheDocument();
  });

  it("REQ-029: results recalculate when the term changes, without pressing any button", async () => {
    const user = await startSimulation();
    await fillLoan(user, CASE_1);
    expect(await screen.findByText("$ 1.184.038")).toBeInTheDocument();

    await fillLoan(user, { termMonths: "120" });
    expect(await screen.findByText("$ 1.503.425")).toBeInTheDocument();
    expect(screen.queryByText("$ 1.184.038")).not.toBeInTheDocument();
  });

  it("REQ-008/REQ-030: an out-of-range term shows its message next to the field", async () => {
    const user = await startSimulation();
    await fillLoan(user, { ...CASE_1, termMonths: "400" });
    expect(loanFields.termMonths()).toBeInvalid();
    expect(loanFields.termMonths()).toHaveAccessibleDescription(
      expect.stringContaining("El plazo debe estar entre 1 y 360 meses."),
    );
    expect(screen.getByText(/Completa el monto, la tasa y el plazo/)).toBeInTheDocument();
  });

  it("REQ-030: empty fields are not flagged until the user leaves them", async () => {
    const user = await startSimulation();
    expect(loanFields.principal()).not.toBeInvalid();
    await user.click(loanFields.principal());
    await user.tab();
    expect(loanFields.principal()).toHaveAccessibleDescription(
      expect.stringContaining("Este dato es obligatorio."),
    );
  });

  it("keeps the loan data after visiting the configuration step", async () => {
    const user = await startSimulation();
    await fillLoan(user, { ...CASE_1, rateType: "N.A.M.V." });
    await user.click(screen.getByRole("button", { name: "Configuración" }));
    await user.click(screen.getByRole("button", { name: "Iniciar simulación" }));

    expect(loanFields.principal()).toHaveValue("100.000.000");
    expect(loanFields.rate()).toHaveValue("14");
    expect(loanFields.rateType()).toHaveValue("nominalAnnualMonthly");
    expect(loanFields.termMonths()).toHaveValue("240");
  });
});
