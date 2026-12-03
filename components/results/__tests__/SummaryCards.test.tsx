import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { addPayment, type PaymentInput } from "@/test/extraPayments";
import { comparison, figure } from "@/test/figures";
import { CASE_1, fillLoan, startSimulation } from "@/test/simulatorHelpers";

async function case1With(payments: PaymentInput[]) {
  const user = await startSimulation();
  await fillLoan(user, CASE_1);
  for (const payment of payments) await addPayment(user, payment);
}

describe("SummaryCards", () => {
  it("REQ-018 case 1: installment, total interest, total paid and cost per peso", async () => {
    const user = await startSimulation();
    await fillLoan(user, CASE_1);
    expect(await figure("Cuota mensual")).toBe("$ 1.184.038");
    expect(await figure("Total de intereses")).toBe("$ 184.169.079");
    expect(await figure("Total pagado")).toBe("$ 284.169.079");
    expect(await figure("Por cada $1 prestado pagas")).toBe("$ 2,84");
  });

  it("REQ-018 case 8: a 0% loan has no interest", async () => {
    const user = await startSimulation();
    await fillLoan(user, { principal: "12000000", rate: "0", termMonths: "12" });
    expect(await figure("Cuota mensual")).toBe("$ 1.000.000");
    expect(await figure("Total de intereses")).toBe("$ 0");
    expect(await figure("Total pagado")).toBe("$ 12.000.000");
    expect(await figure("Por cada $1 prestado pagas")).toBe("$ 1,00");
  });

  it("REQ-018: without monthly expenses the installment shows no second amount", async () => {
    const user = await startSimulation();
    await fillLoan(user, CASE_1);
    await screen.findByText("Cuota mensual");
    expect(screen.queryByText(/Con gastos mensuales/)).not.toBeInTheDocument();
  });

  it("REQ-018: without extra payments each figure has a single value, including the number of installments", async () => {
    await case1With([]);
    expect(await figure("Número de cuotas")).toBe("240");
    expect(screen.queryByText("Con abonos")).not.toBeInTheDocument();
  });
});

describe("SummaryCards — with extra payments", () => {
  it("REQ-019 case 2: each figure shows the loan with and without extra payments and the difference", async () => {
    await case1With([{ amount: "10000000", startPeriod: "12" }]);
    expect(await comparison("Total de intereses")).toEqual({
      withExtra: "$ 112.798.277",
      withoutExtra: "$ 184.169.079",
      notes: ["Ahorras $ 71.370.801"],
    });
    expect(await comparison("Total pagado")).toEqual({
      withExtra: "$ 212.798.277",
      withoutExtra: "$ 284.169.079",
      notes: ["Pagas $ 71.370.801 menos"],
    });
    expect(await comparison("Número de cuotas")).toEqual({
      withExtra: "172",
      withoutExtra: "240",
      notes: ["68 cuotas menos"],
    });
    expect(await comparison("Por cada $1 prestado pagas")).toEqual({
      withExtra: "$ 2,13",
      withoutExtra: "$ 2,84",
      notes: ["$ 0,71 menos"],
    });
  });

  it("REQ-019 case 2: a figure that does not change shows both values and no difference", async () => {
    await case1With([{ amount: "10000000", startPeriod: "12" }]);
    expect(await comparison("Cuota mensual")).toEqual({
      withExtra: "$ 1.184.038",
      withoutExtra: "$ 1.184.038",
      notes: [],
    });
  });

  it("REQ-019 case 4: reducing the installment shows the new installment on the installment card", async () => {
    await case1With([{ amount: "10000000", startPeriod: "12", mode: "reduceInstallment" }]);
    expect((await comparison("Cuota mensual")).notes).toEqual(["Desde la cuota 13: $ 1.064.319"]);
  });

  it("REQ-019: the comparison lives in the cards, not in loose text lines", async () => {
    await case1With([{ amount: "10000000", startPeriod: "12" }]);
    await comparison("Total pagado");
    expect(screen.queryByText(/^Sin abonos:/)).not.toBeInTheDocument();
    expect(screen.queryByText(/frente a no abonar/)).not.toBeInTheDocument();
    expect(screen.queryByText(/menos que sin abonos/)).not.toBeInTheDocument();
  });
});
