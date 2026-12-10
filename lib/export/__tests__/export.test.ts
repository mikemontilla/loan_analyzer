import { describe, expect, it } from "vitest";
import { analyzeLoan, Decimal, paymentsInTodayPesos, type LoanInput } from "@/lib/finance";
import { case1Input } from "@/lib/finance/__tests__/helpers";
import { toCsv } from "../csv";
import { scheduleColumns, scheduleToRows } from "../toRows";

const BOM = "﻿";
const HEADER = ["Cuota", "Fecha", "Saldo inicial"];

function schedule(input: LoanInput) {
  return analyzeLoan(input, { currency: "COP", inflationEnabled: false }).amortizationSchedule;
}

const CASE_8 = case1Input({
  principal: new Decimal(12_000_000),
  rate: { value: new Decimal(0), type: "effectiveAnnual" },
  termMonths: 12,
});

describe("scheduleToRows", () => {
  it("REQ-027 case 1: one row per installment, amounts in whole pesos", () => {
    const rows = scheduleToRows(schedule(case1Input()), "COP");
    expect(rows).toHaveLength(240);
    expect(rows[0]).toEqual([1, "ene 2027", 100000000, 1097885, 86153, 0, 0, 1184038, 99913847]);
    expect(rows[239][8]).toBe(0);
  });
});

describe("scheduleColumns", () => {
  it("REQ-021/027: with inflation, the payment in today's pesos follows the total payment", () => {
    expect(scheduleColumns(false)).not.toContain("totalPaymentToday");
    expect(scheduleColumns(true).slice(7)).toEqual([
      "totalPayment",
      "totalPaymentToday",
      "closingBalance",
    ]);
  });
});

describe("scheduleToRows with inflation", () => {
  it("REQ-021/027 case 1 + 5% inflation: adds each payment in today's pesos", () => {
    const rows = schedule(case1Input());
    const exported = scheduleToRows(rows, "COP", paymentsInTodayPesos(rows, new Decimal("0.05")));
    expect(exported[0].slice(7)).toEqual([1184038, 1179233, 99913847]);
    expect(exported[239][8]).toBe(446251);
  });
});

describe("toCsv", () => {
  it("REQ-027 case 8: starts with a BOM, has a header and 12 rows, and ends at 0", () => {
    const csv = toCsv(
      [
        "Cuota",
        "Fecha",
        "Saldo inicial",
        "Interés",
        "Capital",
        "Gastos mensuales",
        "Abono extra",
        "Pago total",
        "Saldo final",
      ],
      scheduleToRows(schedule(CASE_8), "COP"),
    );
    expect(csv.startsWith(BOM)).toBe(true);
    const lines = csv.slice(BOM.length).trimEnd().split("\r\n");
    expect(lines).toHaveLength(13);
    expect(lines[0]).toBe(
      "Cuota;Fecha;Saldo inicial;Interés;Capital;Gastos mensuales;Abono extra;Pago total;Saldo final",
    );
    expect(lines[1]).toBe("1;ene 2027;12000000;0;1000000;0;0;1000000;11000000");
    expect(lines[12].split(";").at(-1)).toBe("0");
  });

  it("REQ-027: quotes cells that contain the separator, quotes or line breaks", () => {
    const csv = toCsv(HEADER, [[1, 'Seguro; "vida"', "línea\nnueva"]]);
    expect(csv.slice(BOM.length).split("\r\n")[1]).toBe('1;"Seguro; ""vida""";"línea\nnueva"');
  });

  it("REQ-027: writes decimals with a comma for currencies that have them", () => {
    const csv = toCsv(HEADER, [[1, "ene 2027", 2.5]]);
    expect(csv.slice(BOM.length).split("\r\n")[1]).toBe("1;ene 2027;2,5");
  });
});
