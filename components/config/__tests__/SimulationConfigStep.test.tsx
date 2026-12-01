import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Simulator } from "@/components/simulator/Simulator";
import { renderWithIntl } from "@/test/renderWithIntl";

function setup() {
  const user = userEvent.setup();
  renderWithIntl(<Simulator />);
  return {
    user,
    inflationSwitch: () => screen.getByRole("switch", { name: "Incluir inflación" }),
    startButton: () => screen.getByRole("button", { name: "Iniciar simulación" }),
  };
}

describe("SimulationConfigStep", () => {
  it("REQ-001: inflation is disabled by default and the simulation can start", () => {
    const { inflationSwitch, startButton } = setup();
    expect(inflationSwitch()).not.toBeChecked();
    expect(screen.queryByLabelText("Inflación esperada (% E.A.)")).not.toBeInTheDocument();
    expect(startButton()).toBeEnabled();
    expect(screen.getByText("COP (peso colombiano)")).toBeInTheDocument();
  });

  it("REQ-002: inflation enabled without a value blocks the start and explains why", async () => {
    const { user, inflationSwitch, startButton } = setup();
    await user.click(inflationSwitch());
    const input = screen.getByLabelText("Inflación esperada (% E.A.)");
    expect(startButton()).toBeDisabled();
    expect(input).toHaveAccessibleDescription(
      expect.stringContaining("Escribe la inflación esperada o desactiva la inflación."),
    );
    await user.type(input, "5");
    expect(startButton()).toBeEnabled();
  });

  it("REQ-002: turning inflation off again unblocks the start", async () => {
    const { user, inflationSwitch, startButton } = setup();
    await user.click(inflationSwitch());
    await user.click(inflationSwitch());
    expect(startButton()).toBeEnabled();
  });

  it("REQ-003: the usury rate is optional but must be valid when typed", async () => {
    const { user, startButton } = setup();
    const usury = screen.getByLabelText("Tasa de usura (% E.A.)");
    await user.type(usury, "abc");
    expect(startButton()).toBeDisabled();
    expect(usury).toHaveAccessibleDescription(expect.stringContaining("Escribe un número válido"));
    await user.clear(usury);
    await user.type(usury, "25,5");
    expect(startButton()).toBeEnabled();
  });

  it("starts the simulation and comes back to the configuration with values kept", async () => {
    const { user, inflationSwitch, startButton } = setup();
    await user.click(inflationSwitch());
    await user.type(screen.getByLabelText("Inflación esperada (% E.A.)"), "5");
    await user.type(screen.getByLabelText("Tasa de usura (% E.A.)"), "25");
    await user.click(startButton());

    expect(screen.getByRole("heading", { name: "Datos del crédito" })).toBeInTheDocument();
    expect(screen.getByText("Inflación esperada: 5,00% E.A.")).toBeInTheDocument();
    expect(screen.getByText("Tasa de usura: 25,00% E.A.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Configuración" }));
    expect(inflationSwitch()).toBeChecked();
    expect(screen.getByLabelText("Inflación esperada (% E.A.)")).toHaveValue("5");
    expect(screen.getByLabelText("Tasa de usura (% E.A.)")).toHaveValue("25");
  });
});
