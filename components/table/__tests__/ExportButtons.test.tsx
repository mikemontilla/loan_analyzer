import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeLoan, Decimal, paymentsInTodayPesos } from "@/lib/finance";
import { case1Input } from "@/lib/finance/__tests__/helpers";
import { renderWithIntl } from "@/test/renderWithIntl";
import { ExportButtons } from "../ExportButtons";

const CASE_8 = case1Input({
  principal: new Decimal(12_000_000),
  rate: { value: new Decimal(0), type: "effectiveAnnual" },
  termMonths: 12,
});

let downloads: { blob: Blob; fileName: string }[];

beforeEach(() => {
  downloads = [];
  let lastBlob: Blob | null = null;
  vi.stubGlobal("URL", {
    ...URL,
    createObjectURL: vi.fn((blob: Blob) => {
      lastBlob = blob;
      return "blob:export";
    }),
    revokeObjectURL: vi.fn(),
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    if (lastBlob) downloads.push({ blob: lastBlob, fileName: this.download });
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function renderButtons(inflation?: Decimal) {
  const rows = analyzeLoan(CASE_8, {
    currency: "COP",
    inflationEnabled: false,
  }).amortizationSchedule;
  const todayPayments = inflation && paymentsInTodayPesos(rows, inflation);
  renderWithIntl(<ExportButtons rows={rows} currency="COP" todayPayments={todayPayments} />);
  return userEvent.setup();
}

describe("ExportButtons", () => {
  it("REQ-027 case 8: downloads the whole table as a CSV", async () => {
    const user = renderButtons();
    await user.click(screen.getByRole("button", { name: "Descargar CSV" }));
    expect(downloads).toHaveLength(1);
    const [{ blob, fileName }] = downloads;
    expect(fileName).toBe("tabla-de-amortizacion.csv");
    expect(blob.type).toBe("text/csv;charset=utf-8");
    const lines = (await blob.text()).trimEnd().split("\r\n");
    expect(lines).toHaveLength(13);
    expect(lines[0]).toContain("Cuota;Fecha;Saldo inicial");
  });

  it("REQ-027 case 8: downloads the whole table as an Excel file", async () => {
    const user = renderButtons();
    await user.click(screen.getByRole("button", { name: "Descargar Excel" }));
    await waitFor(() => expect(downloads).toHaveLength(1));
    const [{ blob, fileName }] = downloads;
    expect(fileName).toBe("tabla-de-amortizacion.xlsx");
    expect(blob.type).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    expect(blob.size).toBeGreaterThan(0);
  });

  it("REQ-021/027: with inflation the CSV adds the payment in today's pesos", async () => {
    const user = renderButtons(new Decimal("0.05"));
    await user.click(screen.getByRole("button", { name: "Descargar CSV" }));
    const header = (await downloads[0].blob.text()).split("\r\n")[0];
    expect(header).toContain("Pago total;Pago total en pesos de hoy;Saldo final");
  });
});
