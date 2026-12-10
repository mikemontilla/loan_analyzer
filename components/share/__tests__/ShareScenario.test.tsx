import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Simulator } from "@/components/simulator/Simulator";
import { decodeScenario, encodeScenario } from "@/lib/share/urlState";
import { createDefaultLoanFormValues, type LoanFormValues } from "@/lib/validation/formValues";
import { comparison, figure } from "@/test/figures";
import { renderWithIntl } from "@/test/renderWithIntl";
import { CASE_1, fillLoan, loanFields, startSimulation } from "@/test/simulatorHelpers";

const CASE_2_FORM: LoanFormValues = {
  ...createDefaultLoanFormValues("Seguro de vida"),
  principal: "100.000.000",
  rate: "14",
  termMonths: "240",
  extraPayments: [
    {
      id: "payment",
      amount: "10.000.000",
      frequency: "once",
      startPeriod: "12",
      endPeriod: "",
      mode: "reduceTerm",
    },
  ],
};
const WITH_INFLATION = { inflationEnabled: true, expectedInflation: "5", usuryRate: "" };

function openLink(fragment: string) {
  window.history.replaceState(null, "", `/#${fragment}`);
  renderWithIntl(<Simulator />);
  return userEvent.setup();
}

describe("Opening a shared link", () => {
  it("REQ-028 case 2: goes straight to the simulator with the shared values and results", async () => {
    openLink(encodeScenario(CASE_2_FORM, WITH_INFLATION));
    expect(screen.getByRole("heading", { name: "Datos del crédito" })).toBeInTheDocument();
    expect(loanFields.principal()).toHaveValue("100.000.000");
    expect(screen.getByText("Inflación esperada: 5,00% E.A.")).toBeInTheDocument();
    // Today's pesos prove the inflation came along; the comparison proves the extra payment did
    const today = within(await screen.findByRole("region", { name: "En pesos de hoy" }));
    expect((await comparison("Total de intereses", today)).withExtra).toBe("$ 87.938.160");
  });

  it("Review Focus 4: an altered link shows a notice and starts from the defaults", () => {
    openLink("v=99&m=100");
    expect(screen.getByRole("alert")).toHaveTextContent(/No pudimos abrir el enlace/);
    expect(screen.getByRole("switch", { name: "Incluir inflación" })).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Iniciar simulación" })).toBeInTheDocument();
  });

  it("REQ-028: a link pasted into the same tab loads its scenario", async () => {
    openLink(encodeScenario(CASE_2_FORM, WITH_INFLATION));
    const other = { ...CASE_2_FORM, principal: "50.000.000", extraPayments: [] };
    act(() => {
      window.location.hash = encodeScenario(other, WITH_INFLATION);
    });
    await waitFor(() => expect(loanFields.principal()).toHaveValue("50.000.000"));
  });
});

describe("Sharing the current scenario", () => {
  it("REQ-028 case 1: the address follows the scenario once its data is valid", async () => {
    const user = await startSimulation();
    expect(window.location.hash).toBe("");
    await fillLoan(user, CASE_1);
    await waitFor(() => {
      const shared = decodeScenario(window.location.hash);
      expect(shared && "form" in shared && shared.form.termMonths).toBe("240");
    });
  });

  it("REQ-028 case 1: 'Copiar enlace' copies a link that reopens the scenario", async () => {
    const user = await startSimulation();
    const button = screen.getByRole("button", { name: "Copiar enlace" });
    expect(button).toBeDisabled();
    await fillLoan(user, CASE_1);
    await waitFor(() => expect(button).toBeEnabled());
    await user.click(button);
    expect(await screen.findByText(/Enlace copiado/)).toBeInTheDocument();
    const link = new URL(await navigator.clipboard.readText());
    expect(link.origin + link.pathname).toBe(window.location.origin + "/");
    const shared = decodeScenario(link.hash);
    expect(shared && "form" in shared && shared.form.principal).toBe("100.000.000");
    expect(await figure("Cuota mensual")).toBe("$ 1.184.038");
  });
});
