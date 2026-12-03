import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { addPayment, type PaymentInput } from "@/test/extraPayments";
import { figure } from "@/test/figures";
import { CASE_1, fillLoan, startSimulation, type ConfigInput } from "@/test/simulatorHelpers";

async function case1With(payments: PaymentInput[], config: ConfigInput = {}) {
  const user = await startSimulation(config);
  await fillLoan(user, CASE_1);
  for (const payment of payments) await addPayment(user, payment);
  return user;
}

const banner = () => screen.findByRole("region", { name: "Lo que ganas con tus abonos" });
const text = (element: HTMLElement) => element.textContent?.replace(/\s/g, " ");

describe("SavingsBanner", () => {
  it("REQ-019 case 2: $10.000.000 after installment 12, reducing the term", async () => {
    await case1With([{ amount: "10000000", startPeriod: "12" }]);
    expect(text(await banner())).toContain(
      "Con tus abonos ahorras $ 71.370.801 en intereses y terminas el crédito en la cuota 172, 68 meses antes.",
    );
  });

  it("REQ-019 case 3: the same payment at installment 120 saves less", async () => {
    await case1With([{ amount: "10000000", startPeriod: "120" }]);
    expect(text(await banner())).toContain("ahorras $ 22.039.031 en intereses");
    expect(text(await banner())).toContain("en la cuota 213, 27 meses antes");
  });

  it("REQ-019 case 4: reducing the installment keeps the term and lowers the installment", async () => {
    await case1With([{ amount: "10000000", startPeriod: "12", mode: "reduceInstallment" }]);
    const content = text(await banner());
    expect(content).toContain("ahorras $ 17.295.936 en intereses");
    expect(content).toContain("en la cuota 240, en el plazo original");
    expect(content).toContain("Desde la cuota 13, tu cuota baja a $ 1.064.319.");
  });

  it("REQ-019 case 5: $200.000 every month from installment 1", async () => {
    await case1With([{ amount: "200000", frequency: "monthly", startPeriod: "1" }]);
    expect(text(await banner())).toContain(
      "ahorras $ 84.372.064 en intereses y terminas el crédito en la cuota 145, 95 meses antes",
    );
  });

  it("REQ-019 case 6: $2.400.000 every year from installment 12", async () => {
    await case1With([{ amount: "2400000", frequency: "annual", startPeriod: "12" }]);
    expect(text(await banner())).toContain(
      "ahorras $ 80.150.706 en intereses y terminas el crédito en la cuota 148, 92 meses antes",
    );
  });

  it("REQ-019: every headline figure shows its difference against not paying extra", async () => {
    await case1With([{ amount: "10000000", startPeriod: "12" }]);
    await banner();
    expect(screen.getByText("Ahorras $ 71.370.801 frente a no abonar.")).toBeInTheDocument();
    expect(await figure("Total pagado")).toBe("$ 212.798.277");
    expect(screen.getByText("Pagas $ 71.370.801 menos que sin abonos.")).toBeInTheDocument();
    expect(screen.getByText("Sin abonos: $ 2,84.")).toBeInTheDocument();
  });

  it("spec edge case: a payment larger than the balance pays off the loan and shows the unapplied rest", async () => {
    await case1With([{ amount: "500000000", startPeriod: "12" }]);
    const content = text(await banner());
    expect(content).toContain("terminas el crédito en la cuota 12, 228 meses antes");
    expect(content).toContain(
      "$ 401.098.600 de tus abonos no se aplicaron porque el crédito ya estaba pagado.",
    );
  });

  it("REQ-021: with inflation, the saving is also shown in today's pesos", async () => {
    await case1With([{ amount: "10000000", startPeriod: "12" }], { inflation: "5" });
    expect(text(await banner())).toContain("En pesos de hoy, ese ahorro equivale a $ 41.000.171.");
  });

  it("REQ-021: with inflation, total interest and total paid are also shown in today's pesos", async () => {
    const user = await startSimulation({ inflation: "5" });
    await fillLoan(user, CASE_1);
    await figure("Total pagado");
    expect(screen.getByText("Equivale a $ 128.938.331 en pesos de hoy.")).toBeInTheDocument();
    expect(screen.getByText("Equivale a $ 181.090.821 en pesos de hoy.")).toBeInTheDocument();
  });

  it("REQ-021: a figure's today's-pesos value sits right under it, before the comparison with not paying extra", async () => {
    await case1With([{ amount: "10000000", startPeriod: "12" }], { inflation: "5" });
    await banner();
    const card = screen.getByText("Total de intereses", { selector: "dt" }).parentElement!;
    const lines = [...card.querySelectorAll("p")].map((line) =>
      line.textContent?.replace(/\s/g, " "),
    );
    expect(lines).toEqual([
      "Equivale a $ 87.938.160 en pesos de hoy.",
      "Ahorras $ 71.370.801 frente a no abonar.",
    ]);
  });

  it("REQ-021: without inflation there is no today's-pesos line", async () => {
    await case1With([{ amount: "10000000", startPeriod: "12" }]);
    expect(text(await banner())).not.toContain("pesos de hoy");
  });
});
