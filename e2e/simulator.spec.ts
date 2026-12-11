import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { addPayment, figure, fillCase1, startSimulation, waitForResults } from "./helpers";

test("REQ-018/019/027 cases 1 and 2: figures, savings and the table that ends at 0", async ({
  page,
}) => {
  await startSimulation(page);
  await fillCase1(page);
  await waitForResults(page);
  await expect(figure(page, "Cuota mensual")).toContainText("$ 1.184.038");
  await expect(figure(page, "Total de intereses")).toContainText("$ 184.169.079");
  await expect(figure(page, "Total pagado")).toContainText("$ 284.169.079");

  await addPayment(page, { amount: "10000000", startPeriod: "12" });
  await waitForResults(page);
  await expect(figure(page, "Total de intereses")).toContainText("Ahorras $ 71.370.801");
  await expect(figure(page, "Número de cuotas")).toContainText("68 cuotas menos");

  const table = page.getByRole("region", { name: "Tabla de amortización" });
  await table.getByRole("button", { name: "Mostrar todas" }).click();
  const rows = table.getByRole("table").locator("tbody tr");
  await expect(rows).toHaveCount(172);
  await expect(rows.nth(11).locator("td").nth(5)).toHaveText("$ 10.000.000");
  await expect(rows.last().locator("td").last()).toHaveText("$ 0");
});

test("REQ-027 case 2: the CSV and Excel files hold every installment", async ({ page }) => {
  await startSimulation(page);
  await fillCase1(page);
  await addPayment(page, { amount: "10000000", startPeriod: "12" });
  await waitForResults(page);

  const [csvDownload] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Descargar CSV" }).click(),
  ]);
  expect(csvDownload.suggestedFilename()).toBe("tabla-de-amortizacion.csv");
  const csv = await readFile(await csvDownload.path(), "utf8");
  const lines = csv.replace(/^﻿/, "").trimEnd().split("\r\n");
  expect(lines).toHaveLength(173);
  expect(lines[0]).toBe(
    "Cuota;Fecha;Saldo inicial;Interés;Capital;Gastos mensuales;Abono extra;Pago total;Saldo final",
  );
  expect(lines.at(-1)?.split(";").at(-1)).toBe("0");

  const [excelDownload] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Descargar Excel" }).click(),
  ]);
  expect(excelDownload.suggestedFilename()).toBe("tabla-de-amortizacion.xlsx");
  expect((await readFile(await excelDownload.path())).byteLength).toBeGreaterThan(0);
});

test("REQ-028: the address reopens the same scenario in a fresh window", async ({
  page,
  browser,
}) => {
  await startSimulation(page, { inflation: "5" });
  await fillCase1(page);
  await addPayment(page, { amount: "10000000", startPeriod: "12" });
  await waitForResults(page);
  await expect(page).toHaveURL(/#v=1&.*pa=10\.000\.000/);
  const link = page.url();

  const fresh = await browser.newContext();
  const other = await fresh.newPage();
  await other.goto(link);
  await expect(other.getByLabel("Monto del crédito")).toHaveValue("100.000.000");
  await expect(other.getByText("Inflación esperada: 5,00% E.A.")).toBeVisible();
  await waitForResults(other);
  await expect(figure(other, "Total de intereses")).toContainText("Ahorras $ 71.370.801");
  await fresh.close();
});

test("REQ-028: 'Copiar enlace' puts the scenario's address on the clipboard", async ({
  page,
  context,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium lets tests read the clipboard");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await startSimulation(page);
  await fillCase1(page);
  await waitForResults(page);
  await page.getByRole("button", { name: "Copiar enlace" }).click();
  await expect(page.getByText(/Enlace copiado/)).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("#v=1&m=100.000.000");
});

test("Review Focus 4: an altered link shows a notice and the defaults", async ({ page }) => {
  await page.goto("/#v=1&m=abc&r=14&t=ea&n=240&s=fi");
  await expect(page.getByText(/No pudimos abrir el enlace/)).toBeVisible();
  await expect(page.getByRole("switch", { name: "Incluir inflación" })).not.toBeChecked();
  await expect(page.getByRole("button", { name: "Iniciar simulación" })).toBeVisible();
});

test("REQ-033/028: no loan data reaches the server while simulating, exporting or sharing", async ({
  page,
}) => {
  const sent: string[] = [];
  page.on("request", (request) => sent.push(`${request.url()} ${request.postData() ?? ""}`));
  await startSimulation(page, { inflation: "5" });
  await fillCase1(page);
  await addPayment(page, { amount: "10000000", startPeriod: "12" });
  await waitForResults(page);
  await page.getByRole("button", { name: "Descargar CSV" }).click();
  await page.reload();
  await waitForResults(page);
  await expect(page.getByLabel("Monto del crédito")).toHaveValue("100.000.000");
  // The reload reopened the scenario from the fragment, which the browser keeps to itself
  const leaks = sent.filter((entry) => /100\.?000\.?000|10\.?000\.?000|#v=/.test(entry));
  expect(leaks).toEqual([]);
});

test("REQ-039: the educational notice is visible from the start", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Herramienta educativa", { exact: true })).toBeVisible();
  await expect(page.getByText(/no constituye asesoría financiera/)).toBeVisible();
});
