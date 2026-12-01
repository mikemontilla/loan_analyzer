import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Simulator } from "@/components/simulator/Simulator";
import { renderWithIntl } from "./renderWithIntl";

type User = ReturnType<typeof userEvent.setup>;

export interface ConfigInput {
  inflation?: string;
  usuryRate?: string;
}

export interface LoanFieldsInput {
  principal?: string;
  rate?: string;
  rateType?: "E.A." | "M.V." | "N.A.M.V.";
  termMonths?: string;
}

export const loanFields = {
  principal: () => screen.getByLabelText<HTMLInputElement>("Monto del crédito"),
  rate: () => screen.getByLabelText("Tasa de interés (%)"),
  rateType: () => screen.getByLabelText("Tipo de tasa"),
  termMonths: () => screen.getByLabelText("Plazo (meses)"),
};

const RATE_TYPE_VALUES = {
  "E.A.": "effectiveAnnual",
  "M.V.": "monthly",
  "N.A.M.V.": "nominalAnnualMonthly",
} as const;

/** Renders the simulator, fills the configuration step and starts the simulation. */
export async function startSimulation(config: ConfigInput = {}) {
  const user = userEvent.setup();
  renderWithIntl(<Simulator />);
  if (config.inflation !== undefined) {
    await user.click(screen.getByRole("switch", { name: "Incluir inflación" }));
    await user.type(screen.getByLabelText("Inflación esperada (% E.A.)"), config.inflation);
  }
  if (config.usuryRate !== undefined) {
    await user.type(screen.getByLabelText("Tasa de usura (% E.A.)"), config.usuryRate);
  }
  await user.click(screen.getByRole("button", { name: "Iniciar simulación" }));
  return user;
}

export async function fillLoan(user: User, fields: LoanFieldsInput) {
  const entries: [keyof typeof loanFields, string | undefined][] = [
    ["principal", fields.principal],
    ["rate", fields.rate],
    ["termMonths", fields.termMonths],
  ];
  for (const [name, value] of entries) {
    if (value === undefined) continue;
    await user.clear(loanFields[name]());
    await user.type(loanFields[name](), value);
  }
  if (fields.rateType) {
    await user.selectOptions(loanFields.rateType(), RATE_TYPE_VALUES[fields.rateType]);
  }
}

/** Acceptance case 1: 100.000.000 at 14% EA over 240 months. */
export const CASE_1: LoanFieldsInput = { principal: "100000000", rate: "14", termMonths: "240" };
