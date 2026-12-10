import type { ExportCell } from "./toRows";

export interface ExcelColumn {
  title: string;
  /** Amounts get a peso format with thousands separators */
  money: boolean;
}

const MONEY_FORMAT = '"$" #,##0';
const TEXT_COLUMN_WIDTH = 10;
const MONEY_COLUMN_WIDTH = 16;

/**
 * REQ-027: an Excel workbook with one sheet. exceljs is loaded only when a file is requested,
 * so it never weighs on the page load.
 */
export async function toXlsx(
  sheetName: string,
  columns: ExcelColumn[],
  rows: ExportCell[][],
): Promise<ArrayBuffer> {
  const { Workbook } = await import("exceljs");
  const workbook = new Workbook();
  const sheet = workbook.addWorksheet(sheetName, {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  sheet.addRow(columns.map((column) => column.title)).font = { bold: true };
  sheet.addRows(rows);
  columns.forEach(({ money }, index) => {
    const column = sheet.getColumn(index + 1);
    column.width = money ? MONEY_COLUMN_WIDTH : TEXT_COLUMN_WIDTH;
    if (money) column.numFmt = MONEY_FORMAT;
  });
  return (await workbook.xlsx.writeBuffer()) as ArrayBuffer;
}
