// @vitest-environment node
import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { toXlsx } from "../excel";

describe("toXlsx", () => {
  it("REQ-027: writes a sheet with a bold, frozen header and numeric amounts", async () => {
    const columns = [
      { title: "Cuota", money: false },
      { title: "Fecha", money: false },
      { title: "Saldo final", money: true },
    ];
    const buffer = await toXlsx("Tabla de amortización", columns, [
      [1, "ene 2027", 99913847],
      [2, "feb 2027", 0],
    ]);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    const sheet = workbook.getWorksheet("Tabla de amortización");
    expect(sheet).toBeDefined();
    expect(sheet!.getRow(1).values).toEqual([undefined, "Cuota", "Fecha", "Saldo final"]);
    expect(sheet!.getRow(1).font?.bold).toBe(true);
    expect(sheet!.getRow(2).values).toEqual([undefined, 1, "ene 2027", 99913847]);
    expect(sheet!.getCell("C3").value).toBe(0);
    expect(sheet!.getColumn(3).numFmt).toBe('"$" #,##0');
    expect(sheet!.getColumn(1).numFmt).toBeUndefined();
    expect(sheet!.views[0]).toMatchObject({ state: "frozen", ySplit: 1 });
  });
});
