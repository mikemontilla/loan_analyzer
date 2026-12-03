import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { addPayment } from "@/test/extraPayments";
import { comparison, figure } from "@/test/figures";
import { CASE_1, fillLoan, startSimulation } from "@/test/simulatorHelpers";

const todaySection = async () =>
  within(await screen.findByRole("region", { name: "En pesos de hoy" }));

async function case1(inflation?: string, withCase2Payment = false) {
  const user = await startSimulation(inflation ? { inflation } : {});
  await fillLoan(user, CASE_1);
  if (withCase2Payment) await addPayment(user, { amount: "10000000", startPeriod: "12" });
}

describe("TodayPesosCards", () => {
  it("REQ-021 case 1 + 5% inflation: totals in today's pesos, one value each", async () => {
    await case1("5");
    const section = await todaySection();
    expect(await figure("Total de intereses", section)).toBe("$ 128.938.331");
    expect(await figure("Total pagado", section)).toBe("$ 181.090.821");
    expect(await figure("Por cada $1 prestado pagas", section)).toBe("$ 1,81");
    expect(await figure("Total de gastos mensuales", section)).toBe("$ 0");
    expect(section.getByText(/inflación esperada de 5,00%/)).toBeInTheDocument();
  });

  it("REQ-021 case 2 + 5% inflation: compares both scenarios in today's pesos", async () => {
    await case1("5", true);
    const section = await todaySection();
    expect(await comparison("Total de intereses", section)).toEqual({
      withExtra: "$ 87.938.160",
      withoutExtra: "$ 128.938.331",
      notes: ["Ahorras $ 41.000.171"],
    });
    expect(await comparison("Por cada $1 prestado pagas", section)).toEqual({
      withExtra: "$ 1,55",
      withoutExtra: "$ 1,81",
      notes: ["$ 0,26 menos"],
    });
  });

  it("REQ-021 case 2 + 5% inflation: explains why the total-paid saving is smaller than the interest saving", async () => {
    await case1("5", true);
    expect(await comparison("Total pagado", await todaySection())).toEqual({
      withExtra: "$ 155.305.335",
      withoutExtra: "$ 181.090.821",
      notes: [
        "Pagas $ 25.785.486 menos",
        "Es menos que tu ahorro en intereses porque, al abonar, pagas capital antes, y un peso pagado antes pesa más en pesos de hoy que uno pagado al final.",
      ],
    });
  });

  it("REQ-021: today's pesos are no longer loose lines under the nominal figures", async () => {
    await case1("5");
    await todaySection();
    expect(screen.queryByText(/Equivale a/)).not.toBeInTheDocument();
  });

  it("REQ-021: without inflation there is no today's-pesos section", async () => {
    await case1();
    await screen.findByText("Total pagado", { selector: "dt" });
    expect(screen.queryByRole("region", { name: "En pesos de hoy" })).not.toBeInTheDocument();
  });
});
