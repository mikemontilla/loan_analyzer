import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CASE_1, fillLoan, startSimulation } from "@/test/simulatorHelpers";

function equivalences() {
  return within(screen.getByRole("region", { name: "Tu tasa en sus tres equivalencias" }));
}

describe("RateEquivalences", () => {
  it("REQ-007 case 1: 14% E.A. is shown as E.A., M.V. and N.A.M.V.", async () => {
    const user = await startSimulation();
    await fillLoan(user, CASE_1);
    expect(await equivalencesText()).toEqual(["14,00% E.A.", "1,0979% M.V.", "13,17% N.A.M.V."]);
    expect(equivalences().queryByText(/equivale a/)).not.toBeInTheDocument();
  });

  it("REQ-007 case 7: 14% N.A.M.V. notes that it equals 14,93% E.A.", async () => {
    const user = await startSimulation();
    await fillLoan(user, { ...CASE_1, rateType: "N.A.M.V." });
    expect(await screen.findByText("14,00% N.A.M.V. equivale a 14,93% E.A.")).toBeInTheDocument();
    expect(await equivalencesText()).toEqual(["14,93% E.A.", "1,1667% M.V.", "14,00% N.A.M.V."]);
  });

  it("REQ-007: a monthly rate is also explained in E.A.", async () => {
    const user = await startSimulation();
    await fillLoan(user, { ...CASE_1, rate: "1", rateType: "M.V." });
    expect(await screen.findByText("1,0000% M.V. equivale a 12,68% E.A.")).toBeInTheDocument();
  });
});

async function equivalencesText() {
  await screen.findByRole("region", { name: "Tu tasa en sus tres equivalencias" });
  return equivalences()
    .getAllByRole("listitem")
    .map((item) => item.textContent);
}

describe("UsuryAlert", () => {
  it("REQ-003: a rate above the usury rate shows an alert and keeps the results", async () => {
    const user = await startSimulation({ usuryRate: "25" });
    await fillLoan(user, { ...CASE_1, rate: "30" });
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "La tasa de tu crédito (30,00% E.A.) supera la tasa de usura que configuraste (25,00% E.A.).",
    );
    expect(screen.getByText("Cuota mensual")).toBeInTheDocument();
  });

  it("REQ-003: a N.A.M.V. rate is compared with the usury rate in its E.A. equivalent", async () => {
    const user = await startSimulation({ usuryRate: "26" });
    // 24% N.A.M.V. = 26,82% E.A., above the 26% usury rate
    await fillLoan(user, { ...CASE_1, rate: "24", rateType: "N.A.M.V." });
    expect(await screen.findByRole("alert")).toHaveTextContent("26,82% E.A.");
  });

  it("REQ-003: a rate below the usury rate shows no alert", async () => {
    const user = await startSimulation({ usuryRate: "25" });
    await fillLoan(user, CASE_1);
    await screen.findByText("Cuota mensual");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("REQ-003: without a usury rate there is never an alert", async () => {
    const user = await startSimulation();
    await fillLoan(user, { ...CASE_1, rate: "80" });
    await screen.findByText("Cuota mensual");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
