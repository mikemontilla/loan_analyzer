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
    expect(text(explainer)).toContain(
      "Desde la cuota 178 (14 años y 10 meses) pagas más capital que intereses.",
    );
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
      "La gráfica muestra tus cuotas mensuales, sin los abonos extraordinarios; por tus abonos, terminan en el año 15.",
    );
  });
});

const BALANCE = "Cuánto debes en cada cuota";

describe("Balance chart", () => {
  it("REQ-023/026 case 1: explains how slowly the balance falls at first", async () => {
    await case1With();
    const card = await chart(BALANCE);
    expect(text(card.getByRole("note", { name: "¿Qué significa esto?" }))).toContain(
      "después de la cuota 120 (10 años), a mitad del plazo, todavía debes $ 78.756.045 de los $ 100.000.000 que te prestaron.",
    );
    expect(card.queryByText(/Los puntos marcan tus abonos/)).not.toBeInTheDocument();
  });

  it("REQ-023/026 case 2: draws only this loan, marks the extra payment and says when it is paid off", async () => {
    await case1With([{ amount: "10000000", startPeriod: "12" }]);
    const card = await chart(BALANCE);
    expect(card.getByText(/Los puntos marcan tus abonos/)).toBeInTheDocument();
    expect(text(card.getByRole("note", { name: "¿Qué significa esto?" }))).toContain(
      "Con tus abonos, el saldo llega a $ 0 en la cuota 172 (14 años y 4 meses) en lugar de la 240 (20 años).",
    );
    expect(card.queryByText("Sin abonos")).not.toBeInTheDocument();
  });

  it("REQ-035 case 1: the table view lists the balance at the end of each year", async () => {
    const user = await case1With();
    const card = await chart(BALANCE);
    await user.click(card.getByRole("button", { name: "Ver como tabla" }));
    const [header, ...rows] = within(card.getByRole("table")).getAllByRole("row");
    expect(
      within(header)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual(["Cuota", "Saldo"]);
    expect(rows).toHaveLength(20);
    expect(
      within(rows[9])
        .getAllByRole("cell")
        .map((cell) => text(cell)),
    ).toEqual(["120", "$ 78.756.045"]);
  });
});

const INTEREST = "¿Cuántos intereses llevas pagados?";

describe("Cumulative interest chart", () => {
  it("REQ-023/026 case 1: explains with the user's numbers that half the interest is paid early", async () => {
    await case1With();
    const card = await chart(INTEREST);
    const explainer = text(card.getByRole("note", { name: "¿Qué significa esto?" }));
    expect(explainer).toContain(
      "En total pagas $ 184.169.079 de intereses en 240 cuotas (20 años).",
    );
    expect(explainer).toContain(
      "En la cuota 89 (7 años y 5 meses) ya pagaste la mitad de esos intereses, cuando apenas llevas el 37% de las cuotas.",
    );
    expect(card.queryByText(/Los puntos marcan tus abonos/)).not.toBeInTheDocument();
  });

  it("REQ-035 case 1: the table view lists the interest paid so far at the end of each year", async () => {
    const user = await case1With();
    const card = await chart(INTEREST);
    await user.click(card.getByRole("button", { name: "Ver como tabla" }));
    const [header, ...rows] = within(card.getByRole("table")).getAllByRole("row");
    expect(
      within(header)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual(["Cuota", "Intereses pagados"]);
    expect(rows).toHaveLength(20);
    expect(
      within(rows[19])
        .getAllByRole("cell")
        .map((cell) => text(cell)),
    ).toEqual(["240", "$ 184.169.079"]);
  });

  it("REQ-023/026 case 2: draws only this loan, marks the extra payment and compares both payment modes", async () => {
    await case1With([{ amount: "10000000", startPeriod: "12" }]);
    const card = await chart(INTEREST);
    expect(card.getByText(/Los puntos marcan tus abonos/)).toBeInTheDocument();
    const explainer = text(card.getByRole("note", { name: "¿Qué significa esto?" }));
    expect(explainer).toContain(
      "En total pagas $ 112.798.277 de intereses en 172 cuotas (14 años y 4 meses).",
    );
    expect(explainer).toContain(
      "Con los mismos abonos, reducir el plazo ahorra $ 71.370.801 en intereses. Reducir la cuota ahorra $ 17.295.936 y baja tu cuota a $ 1.064.319.",
    );
    expect(card.queryByText("Sin abonos")).not.toBeInTheDocument();
  });
});

describe("Percentage view", () => {
  async function tableInPercent(title: string) {
    const user = await case1With();
    const card = await chart(title);
    const pesos = card.getByRole("radio", { name: "Pesos" });
    expect(pesos).toBeChecked();
    await user.click(card.getByRole("radio", { name: "Porcentaje" }));
    await user.click(card.getByRole("button", { name: "Ver como tabla" }));
    const [header, ...rows] = within(card.getByRole("table")).getAllByRole("row");
    const cells = (row: HTMLElement) =>
      within(row)
        .getAllByRole(row === header ? "columnheader" : "cell")
        .map((cell) => text(cell));
    return { header: cells(header), row: (index: number) => cells(rows[index]) };
  }

  it("REQ-022 case 1: the composition shows the share of interest and principal in each year", async () => {
    const table = await tableInPercent("¿A dónde va tu cuota?");
    expect(table.row(0)).toEqual(["1", "92,3%", "7,7%"]);
    expect(table.row(19)).toEqual(["20", "6,8%", "93,2%"]);
  });

  it("REQ-023 case 1: the balance shows the share of the loan still owed", async () => {
    const table = await tableInPercent(BALANCE);
    expect(table.row(9)).toEqual(["120", "78,8%"]);
    expect(table.row(19)).toEqual(["240", "0%"]);
  });

  it("REQ-023 case 1: the interest paid so far reaches 100% in the last installment", async () => {
    const table = await tableInPercent(INTEREST);
    expect(table.row(19)).toEqual(["240", "100%"]);
  });
});

describe("Extra payment marks", () => {
  it("REQ-023: a monthly extra payment is not marked on the balance and interest lines", async () => {
    await case1With([{ amount: "200000", startPeriod: "1", frequency: "monthly" }]);
    for (const title of [BALANCE, INTEREST]) {
      const card = await chart(title);
      expect(card.queryByText(/Los puntos marcan tus abonos/)).not.toBeInTheDocument();
    }
  });
});

describe("Composition by month", () => {
  const COMPOSITION = "¿A dónde va tu cuota?";
  const rowsOf = async (
    user: Awaited<ReturnType<typeof case1With>>,
    card: ReturnType<typeof within>,
  ) => {
    await user.click(card.getByRole("button", { name: "Ver como tabla" }));
    const [header, ...rows] = within(card.getByRole("table")).getAllByRole("row");
    const cells = (row: HTMLElement, role: "cell" | "columnheader") =>
      within(row)
        .getAllByRole(role)
        .map((cell) => text(cell));
    return { header: cells(header, "columnheader"), rows, cells };
  };

  it("REQ-022 case 1: switching to months shows every installment's interest and principal", async () => {
    const user = await case1With();
    const card = await chart(COMPOSITION);
    expect(card.getByRole("radio", { name: "Año" })).toBeChecked();
    await user.click(card.getByRole("radio", { name: "Mes" }));
    expect(card.getByText(/en cada cuota\./)).toBeInTheDocument();
    const table = await rowsOf(user, card);
    expect(table.header).toEqual(["Cuota", "Intereses", "Capital"]);
    expect(table.rows).toHaveLength(240);
    expect(table.cells(table.rows[0], "cell")).toEqual(["1", "$ 1.097.885", "$ 86.153"]);
  });

  it("REQ-022 case 1: by month in percent each installment splits 100%", async () => {
    const user = await case1With();
    const card = await chart(COMPOSITION);
    await user.click(card.getByRole("radio", { name: "Mes" }));
    await user.click(card.getByRole("radio", { name: "Porcentaje" }));
    const table = await rowsOf(user, card);
    expect(table.cells(table.rows[0], "cell")).toEqual(["1", "92,7%", "7,3%"]);
  });

  it("REQ-022: a loan of up to 60 installments already shows one bar each, so there is no choice", async () => {
    const user = await startSimulation();
    await fillLoan(user, { ...CASE_1, termMonths: "60" });
    const card = await chart(COMPOSITION);
    expect(card.queryByRole("radio", { name: "Mes" })).not.toBeInTheDocument();
  });
});
