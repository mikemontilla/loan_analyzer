import type { ExportCell } from "./toRows";

// Spanish-language Excel expects ";" between cells and a comma for decimals,
// and needs the byte order mark to read accents as UTF-8
const SEPARATOR = ";";
const LINE_BREAK = "\r\n";
const BOM = "﻿";
const NEEDS_QUOTES = /[;"\r\n]/;

function csvCell(cell: ExportCell): string {
  const text = typeof cell === "number" ? String(cell).replace(".", ",") : cell;
  return NEEDS_QUOTES.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** REQ-027: a CSV that Excel in Spanish opens with accents and numbers intact. */
export function toCsv(header: string[], rows: ExportCell[][]): string {
  const lines = [header, ...rows].map((row) => row.map(csvCell).join(SEPARATOR));
  return BOM + lines.join(LINE_BREAK) + LINE_BREAK;
}
