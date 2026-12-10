"use client";

import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import type { CurrencyCode, ScheduleRow } from "@/lib/finance";
import { toCsv } from "@/lib/export/csv";
import { toXlsx } from "@/lib/export/excel";
import { SCHEDULE_COLUMNS, SCHEDULE_MONEY_COLUMNS, scheduleToRows } from "@/lib/export/toRows";
import { downloadFile } from "./downloadFile";

const CSV_TYPE = "text/csv;charset=utf-8";
const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const MONEY_COLUMNS: ReadonlySet<string> = new Set(SCHEDULE_MONEY_COLUMNS);

type Status = "idle" | "preparing" | "error";

interface ExportButtonsProps {
  rows: ScheduleRow[];
  currency: CurrencyCode;
}

const BUTTON_CLASS =
  "rounded-md border border-blue-700 px-3 py-1.5 font-semibold text-blue-800 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-wait disabled:opacity-60";

// REQ-027: the whole table, not only the rows on screen, as CSV or Excel
export function ExportButtons({ rows, currency }: ExportButtonsProps) {
  const t = useTranslations("table");
  const labelId = useId();
  const [status, setStatus] = useState<Status>("idle");
  const titles = SCHEDULE_COLUMNS.map((column) => t(`columns.${column}`));
  const fileName = t("export.fileName");

  const downloadCsv = () => {
    const csv = toCsv(titles, scheduleToRows(rows, currency));
    downloadFile(new Blob([csv], { type: CSV_TYPE }), `${fileName}.csv`);
    setStatus("idle");
  };

  const downloadExcel = async () => {
    setStatus("preparing");
    try {
      const columns = SCHEDULE_COLUMNS.map((column, index) => ({
        title: titles[index],
        money: MONEY_COLUMNS.has(column),
      }));
      const buffer = await toXlsx(t("export.sheetName"), columns, scheduleToRows(rows, currency));
      downloadFile(new Blob([buffer], { type: XLSX_TYPE }), `${fileName}.xlsx`);
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="flex flex-col gap-2 text-sm">
      <div role="group" aria-labelledby={labelId} className="flex flex-wrap items-center gap-3">
        <p id={labelId} className="text-slate-700">
          {t("export.label")}
        </p>
        <button type="button" onClick={downloadCsv} className={BUTTON_CLASS}>
          {t("export.csv")}
        </button>
        <button
          type="button"
          onClick={downloadExcel}
          disabled={status === "preparing"}
          className={BUTTON_CLASS}
        >
          {t("export.excel")}
        </button>
      </div>
      <p role="status" className="text-slate-700 empty:hidden">
        {status === "preparing" ? t("export.preparing") : ""}
      </p>
      {status === "error" && (
        <p role="alert" className="text-red-800">
          {t("export.error")}
        </p>
      )}
    </div>
  );
}
