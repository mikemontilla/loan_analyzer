import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { analyzeLoan, Decimal, paymentsInTodayPesos, type LoanInput } from "@/lib/finance";
import { case1Input } from "@/lib/finance/__tests__/helpers";
import { renderWithIntl } from "@/test/renderWithIntl";
import { CASE_1, fillLoan, startSimulation } from "@/test/simulatorHelpers";
import { AmortizationTable } from "../AmortizationTable";

const CASE_2 = case1Input({
  extraPayments: [
    {
      id: "payment",
      amount: new Decimal(10_000_000),
      frequency: "once",
      startPeriod: 12,
      mode: "reduceTerm",
    },
  ],
});

function renderTable(input: LoanInput, inflation?: Decimal) {
  const rows = analyzeLoan(input, {
    currency: "COP",
    inflationEnabled: false,
  }).amortizationSchedule;
  const todayPayments = inflation && paymentsInTodayPesos(rows, inflation);
  renderWithIntl(<AmortizationTable rows={rows} currency="COP" todayPayments={todayPayments} />);
  return userEvent.setup();
}

const table = () => screen.getByRole("table", { name: "Tabla de amortización" });
const bodyRows = () => within(table()).getAllByRole("row").slice(1);
const cells = (row: HTMLElement) =>
  [within(row).getByRole("rowheader"), ...within(row).getAllByRole("cell")].map((cell) =>
    cell.textContent?.replace(/\s/g, " "),
  );

describe("AmortizationTable", () => {
  it("REQ-027: has the spec's columns", () => {
    renderTable(CASE_2);
    const header = within(table()).getAllByRole("row")[0];
    expect(
      within(header)
        .getAllByRole("columnheader")
        .map((cell) => cell.textContent),
    ).toEqual([
      "Cuota",
      "Fecha",
      "Saldo inicial",
      "Interés",
      "Capital",
      "Gastos mensuales",
      "Abono extra",
      "Pago total",
      "Saldo final",
    ]);
  });

  it("REQ-027 case 1: the first row splits the installment into interest and principal", () => {
    renderTable(CASE_2);
    expect(cells(bodyRows()[0])).toEqual([
      "1",
      "ene 2027",
      "$ 100.000.000",
      "$ 1.097.885",
      "$ 86.153",
      "$ 0",
      "$ 0",
      "$ 1.184.038",
      "$ 99.913.847",
    ]);
  });

  it("REQ-027 case 2: shows the installments in blocks and ends at 0 in installment 172", async () => {
    const user = renderTable(CASE_2);
    expect(bodyRows()).toHaveLength(60);
    expect(screen.getByText("Mostrando 60 de 172 cuotas")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Mostrar 60 cuotas más" }));
    expect(bodyRows()).toHaveLength(120);

    await user.click(screen.getByRole("button", { name: "Mostrar todas" }));
    const rows = bodyRows();
    expect(rows).toHaveLength(172);
    expect(screen.queryByRole("button", { name: /Mostrar/ })).not.toBeInTheDocument();
    const twelfth = cells(rows[11]);
    expect(twelfth[1]).toBe("dic 2027");
    expect(twelfth[6]).toBe("$ 10.000.000");
    const last = cells(rows[171]);
    expect(last[0]).toBe("172");
    expect(last[8]).toBe("$ 0");
  });

  it("REQ-021/027 case 1 + 5% inflation: adds what each total payment is worth today", () => {
    renderTable(case1Input(), new Decimal("0.05"));
    const header = within(table()).getAllByRole("row")[0];
    const titles = within(header)
      .getAllByRole("columnheader")
      .map((cell) => cell.textContent);
    expect(titles.slice(7, 10)).toEqual([
      "Pago total",
      "Pago total en pesos de hoy",
      "Saldo final",
    ]);
    expect(cells(bodyRows()[0]).slice(7, 10)).toEqual([
      "$ 1.184.038",
      "$ 1.179.233",
      "$ 99.913.847",
    ]);
  });

  it("REQ-027 case 8: a short loan shows every installment without paging", () => {
    renderTable(
      case1Input({
        principal: new Decimal(12_000_000),
        rate: { value: new Decimal(0), type: "effectiveAnnual" },
        termMonths: 12,
      }),
    );
    expect(bodyRows()).toHaveLength(12);
    expect(screen.queryByRole("button", { name: /Mostrar/ })).not.toBeInTheDocument();
  });
});

describe("Amortization table in the simulator", () => {
  it("REQ-021/027 case 1 + 5% inflation: shows the payment in today's pesos and explains it", async () => {
    const user = await startSimulation({ inflation: "5" });
    await fillLoan(user, CASE_1);
    const section = within(await screen.findByRole("region", { name: "Tabla de amortización" }));
    expect(
      await section.findByRole("columnheader", { name: "Pago total en pesos de hoy" }),
    ).toBeInTheDocument();
    expect(
      section.getByText(/descuenta la inflación esperada de 5,00% E\.A\./),
    ).toBeInTheDocument();
  });

  it("REQ-027 case 1: without inflation there is no today's-pesos column", async () => {
    const user = await startSimulation();
    await fillLoan(user, CASE_1);
    await screen.findByRole("heading", { name: "Tabla de amortización" });
    expect(
      screen.queryByRole("columnheader", { name: "Pago total en pesos de hoy" }),
    ).not.toBeInTheDocument();
  });

  it("REQ-027 case 1: appears with the results", async () => {
    const user = await startSimulation();
    await fillLoan(user, CASE_1);
    expect(
      await screen.findByRole("heading", { name: "Tabla de amortización" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Mostrando 60 de 240 cuotas")).toBeInTheDocument();
  });
});
