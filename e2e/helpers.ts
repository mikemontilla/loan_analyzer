import { expect, type Page } from "@playwright/test";

export interface PaymentInput {
  amount: string;
  startPeriod: string;
  frequency?: "Una sola vez" | "Cada mes" | "Cada año";
}

/** Opens the app, fills the configuration step and starts the simulation. */
export async function startSimulation(page: Page, options: { inflation?: string } = {}) {
  await page.goto("/");
  if (options.inflation !== undefined) {
    await page.getByRole("switch", { name: "Incluir inflación" }).click();
    await page.getByLabel("Inflación esperada (% E.A.)").fill(options.inflation);
  }
  await page.getByRole("button", { name: "Iniciar simulación" }).click();
  await expect(page.getByRole("heading", { name: "Datos del crédito" })).toBeVisible();
}

/** Acceptance case 1: 100.000.000 at 14% EA over 240 months (or another term). */
export async function fillCase1(page: Page, termMonths = "240") {
  await page.getByLabel("Monto del crédito").fill("100000000");
  await page.getByLabel("Tasa de interés (%)").fill("14");
  await page.getByLabel("Plazo (meses)").fill(termMonths);
}

export async function addPayment(page: Page, payment: PaymentInput) {
  await page.getByRole("button", { name: "Agregar abono" }).click();
  const row = page.getByRole("group", { name: /^Abono \d+$/ }).last();
  await row.getByLabel("Monto del abono").fill(payment.amount);
  if (payment.frequency)
    await row.getByLabel("Frecuencia").selectOption({ label: payment.frequency });
  await row.getByLabel(/^(Después de|Desde) la cuota$/).fill(payment.startPeriod);
}

/** Waits until the results reflect the last keystroke (REQ-029). */
export async function waitForResults(page: Page) {
  await expect(page.getByText("Actualizando resultados…")).toBeHidden();
  await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
}

/** The first summary figure whose term is `label` (the nominal one, before today's pesos). */
export function figure(page: Page, label: string) {
  return page
    .getByRole("region", { name: "Resultados" })
    .locator("dt", { hasText: new RegExp(`^${label}$`) })
    .first()
    .locator("xpath=..");
}
