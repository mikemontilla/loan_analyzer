import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { figure } from "@/test/figures";
import { CASE_1, fillLoan, startSimulation } from "@/test/simulatorHelpers";

const currentLoanSwitch = () => screen.getByRole("switch", { name: "Mi crédito ya está en curso" });
const estimateCheckbox = () => screen.getByRole("checkbox", { name: "No lo sé, calcúlalo" });

async function setupCurrentLoan(currentPeriod: string) {
  const user = await startSimulation();
  await fillLoan(user, CASE_1);
  await user.click(currentLoanSwitch());
  await user.type(screen.getByLabelText("Cuota actual"), currentPeriod);
  return user;
}

describe("CurrentLoanFields", () => {
  it("REQ-013: a new loan is the default and the current-loan fields stay hidden", async () => {
    await startSimulation();
    expect(currentLoanSwitch()).not.toBeChecked();
    expect(screen.queryByLabelText("Cuota actual")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Saldo actual")).not.toBeInTheDocument();
  });

  it("REQ-014: an estimated balance is labelled as such and invites to check the statement", async () => {
    const user = await setupCurrentLoan("12");
    await user.click(estimateCheckbox());
    expect(screen.queryByLabelText("Saldo actual")).not.toBeInTheDocument();
    expect(
      await screen.findByText(/Saldo estimado en la cuota 12: \$\s98\.901\.400\./),
    ).toHaveTextContent("puede ser distinto de tu extracto");
    expect(screen.getByText("Cifras desde la cuota 13 hasta la 240.")).toBeInTheDocument();
    expect(await figure("Cuota mensual")).toBe("$ 1.184.038");
    expect(await figure("Total de intereses")).toBe("$ 171.059.225");
  });

  it("REQ-014: a balance that differs from the theoretical one is used and explained", async () => {
    const user = await setupCurrentLoan("12");
    await user.type(screen.getByLabelText("Saldo actual"), "90000000");
    expect(await figure("Cuota mensual")).toBe("$ 1.077.471");
    expect(
      screen.getByText(/Tu saldo \(\$\s90\.000\.000\) es distinto del de la tabla teórica/),
    ).toHaveTextContent("abonos o cambios de tasa pasados");
    expect(screen.queryByText(/Saldo estimado/)).not.toBeInTheDocument();
  });

  it("REQ-014: a balance equal to the theoretical one (to the peso) needs no explanation", async () => {
    const user = await setupCurrentLoan("12");
    await user.type(screen.getByLabelText("Saldo actual"), "98901400");
    await figure("Cuota mensual");
    expect(screen.queryByText(/es distinto del de la tabla teórica/)).not.toBeInTheDocument();
  });

  it("REQ-013/REQ-030: the current installment must be lower than the term", async () => {
    const user = await setupCurrentLoan("240");
    await user.click(estimateCheckbox());
    expect(screen.getByLabelText("Cuota actual")).toHaveAccessibleDescription(
      expect.stringContaining("La cuota actual debe ser menor que el plazo."),
    );
    expect(screen.getByText(/Completa el monto, la tasa y el plazo/)).toBeInTheDocument();
  });

  it("REQ-014/REQ-030: the balance is required unless the user asks to estimate it", async () => {
    const user = await setupCurrentLoan("12");
    await user.click(screen.getByLabelText("Saldo actual"));
    await user.tab();
    expect(screen.getByLabelText("Saldo actual")).toHaveAccessibleDescription(
      expect.stringContaining("Este dato es obligatorio."),
    );
  });
});
