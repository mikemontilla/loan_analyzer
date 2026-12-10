import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { addPayment, type PaymentInput } from "@/test/extraPayments";
import { CASE_1, fillLoan, startSimulation, type ConfigInput } from "@/test/simulatorHelpers";

async function case1With(payments: PaymentInput[] = [], config: ConfigInput = {}) {
  const user = await startSimulation(config);
  await fillLoan(user, CASE_1);
  for (const payment of payments) await addPayment(user, payment);
  return user;
}

const TIMING = "¿Cuándo conviene abonar?";
const TODAY = "Tus cuotas en pesos de hoy";
const chart = async (title: string) => within(await screen.findByRole("figure", { name: title }));
const explainerText = (card: ReturnType<typeof within>) =>
  card.getByRole("note", { name: "¿Qué significa esto?" }).textContent?.replace(/\s/g, " ");
/** The timing chart is computed after render, a few points at a time */
const SIMULATION_WAIT = { timeout: 4000 };
const timingCard = async () => {
  const card = await chart(TIMING);
  await card.findByText(/^Un abono de/, {}, SIMULATION_WAIT);
  return card;
};

describe("Savings by timing chart", () => {
  it("REQ-024/026 case 1: without extra payments it simulates 10% of the loan and compares early and late payments", async () => {
    await case1With();
    const card = await timingCard();
    expect(card.getByLabelText<HTMLInputElement>("Monto a simular").value).toBe("10.000.000");
    const explainer = explainerText(card);
    expect(explainer).toContain(
      "Un abono de $ 10.000.000 después de la cuota 12 (1 año) ahorra $ 71.370.801 en intereses; después de la cuota 120 (10 años), $ 22.039.031;",
    );
    expect(explainer).toContain(
      "cada peso que abonas rinde siempre la tasa de tu crédito, 14,00% E.A.",
    );
  });

  it("REQ-024/026 case 5 and 6: small steady payments are worth it", async () => {
    await case1With();
    expect(explainerText(await timingCard())).toContain(
      "Sí: $ 200.000 al mes desde la cuota 1 ahorran $ 84.372.064 y terminan el crédito en la cuota 145 (12 años y 1 mes) en lugar de la 240 (20 años). Abonar lo mismo una vez al año ($ 2.400.000 desde la cuota 12) ahorra $ 80.150.706.",
    );
  });

  it("REQ-024: starts from the user's first extra payment and follows the amount typed in the card", async () => {
    const user = await case1With([{ amount: "20000000", startPeriod: "12" }]);
    const card = await timingCard();
    const amount = card.getByLabelText<HTMLInputElement>("Monto a simular");
    expect(amount.value).toBe("20.000.000");
    await user.clear(amount);
    await user.type(amount, "5000000");
    expect(
      await card.findByText(
        /Un abono de \$ 5\.000\.000 después de la cuota 12/,
        {},
        SIMULATION_WAIT,
      ),
    ).toBeInTheDocument();
  });

  it("REQ-026: explains that prepaying carries no penalty under Colombian law", async () => {
    await case1With();
    expect(explainerText(await chart(TIMING))).toContain("Ley 1555 de 2012");
  });

  it("REQ-024: with inflation the table adds the saving in today's pesos", async () => {
    const user = await case1With([], { inflation: "5" });
    const card = await timingCard();
    await user.click(card.getByRole("button", { name: "Ver como tabla" }));
    const header = within(card.getByRole("table")).getAllByRole("columnheader");
    expect(header.map((cell) => cell.textContent)).toEqual([
      "Abono después de la cuota",
      "Ahorro en intereses",
      "En pesos de hoy",
    ]);
  });
});

describe("Payments in today's pesos chart", () => {
  it("REQ-025/026 case 1 + 5% inflation: shows how much the last installment and the total weigh today", async () => {
    await case1With([], { inflation: "5" });
    const explainer = explainerText(await chart(TODAY));
    expect(explainer).toContain(
      "tu cuota 240 (20 años), de $ 1.184.038, equivale a $ 446.251 de hoy.",
    );
    expect(explainer).toContain("En total pagas $ 284.169.079; en pesos de hoy, $ 181.090.821.");
  });

  it("REQ-025 case 2 + 5% inflation: quotes the last full installment, not the smaller final one", async () => {
    await case1With([{ amount: "10000000", startPeriod: "12" }], { inflation: "5" });
    expect(explainerText(await chart(TODAY))).toMatch(
      /tu cuota 171 \(14 años y 3 meses\), de \$ 1\.184\.038, equivale a \$ [\d.]+ de hoy\./,
    );
  });

  it("REQ-025: without inflation the chart is not shown", async () => {
    await case1With();
    await chart(TIMING);
    expect(screen.queryByRole("figure", { name: TODAY })).not.toBeInTheDocument();
  });
});
