import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { addPayment, type PaymentInput } from "@/test/extraPayments";
import { CASE_1, fillLoan, startSimulation } from "@/test/simulatorHelpers";

async function case1With(payments: PaymentInput[] = []) {
  const user = await startSimulation();
  await fillLoan(user, CASE_1);
  for (const payment of payments) await addPayment(user, payment);
  return user;
}

const chart = async (title: string) => within(await screen.findByRole("figure", { name: title }));
const text = (element: HTMLElement) => element.textContent?.replace(/\s/g, " ");

describe("Installment composition chart", () => {
  it("REQ-022/026 case 1: explains with the user's numbers that early installments are mostly interest", async () => {
    await case1With();
    const card = await chart("¿A dónde va tu cuota?");
    const explainer = card.getByRole("note", { name: "¿Qué significa esto?" });
    expect(text(explainer)).toContain(
      "En tu primera cuota de $ 1.184.038, $ 1.097.885 (93%) son intereses y solo $ 86.153 abonan a capital.",
    );
    expect(text(explainer)).toContain("Desde la cuota 178 pagas más capital que intereses.");
  });

  it("REQ-035 case 1: the table view lists the 20 years of the chart", async () => {
    const user = await case1With();
    const card = await chart("¿A dónde va tu cuota?");
    const toggle = card.getByRole("button", { name: "Ver como tabla" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    const table = card.getByRole("table");
    const [header, ...rows] = within(table).getAllByRole("row");
    expect(
      within(header)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual(["Año", "Intereses", "Capital"]);
    expect(rows).toHaveLength(20);
    expect(within(rows[0]).getAllByRole("cell")[0]).toHaveTextContent("1");
  });

  it("REQ-022/026 case 2: says the bars leave the extra payments out and the loan ends sooner", async () => {
    await case1With([{ amount: "10000000", startPeriod: "12" }]);
    const card = await chart("¿A dónde va tu cuota?");
    expect(text(card.getByRole("note", { name: "¿Qué significa esto?" }))).toContain(
      "Las barras muestran tus cuotas mensuales, sin los abonos extraordinarios; por tus abonos, terminan en el año 15.",
    );
  });
});

describe("Balance chart", () => {
  it("REQ-023/026 case 1: without extra payments explains how slowly the balance falls at first", async () => {
    await case1With();
    const card = await chart("Cuánto debes en cada cuota");
    expect(text(card.getByRole("note", { name: "¿Qué significa esto?" }))).toContain(
      "después de la cuota 120, a mitad del plazo, todavía debes $ 78.756.045 de los $ 100.000.000 que te prestaron.",
    );
  });

  it("REQ-023/026 case 2: compares paying off with and without extra payments and both payment modes", async () => {
    await case1With([{ amount: "10000000", startPeriod: "12" }]);
    const card = await chart("Cuánto debes en cada cuota");
    const explainer = text(card.getByRole("note", { name: "¿Qué significa esto?" }));
    expect(explainer).toContain(
      "Con tus abonos, el saldo llega a $ 0 en la cuota 172 en lugar de la 240.",
    );
    expect(explainer).toContain(
      "Con los mismos abonos, reducir el plazo ahorra $ 71.370.801 en intereses. Reducir la cuota ahorra $ 17.295.936 y baja tu cuota a $ 1.064.319.",
    );
    expect(card.getByText("Con abonos")).toBeInTheDocument();
    expect(card.getByText("Sin abonos")).toBeInTheDocument();
  });
});
