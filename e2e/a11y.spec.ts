import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { addPayment, fillCase1, startSimulation, waitForResults } from "./helpers";

// REQ-035: WCAG 2.1 AA
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const summary = violations.map(({ id, nodes }) => ({
    id,
    targets: nodes.map((node) => node.target.join(" ")),
  }));
  expect(summary).toEqual([]);
}

/** REQ-031: nothing wider than the screen, down to 360 px */
async function expectNoHorizontalScroll(page: Page) {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
}

test("REQ-031/035: the configuration step", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Iniciar simulación" })).toBeVisible();
  await expectNoViolations(page);
  await expectNoHorizontalScroll(page);
});

test("REQ-031/035 case 2 + 5% inflation: results, charts and the table", async ({
  page,
  browserName,
}) => {
  // axe's aria-allowed-attr rule crashes Playwright's Firefox build on this page, while the app
  // itself runs fine there (the flow specs pass); axe checks the DOM, covered by Chromium
  test.skip(browserName === "firefox", "axe crashes Playwright's Firefox on the results page");
  await startSimulation(page, { inflation: "5" });
  await fillCase1(page);
  await addPayment(page, { amount: "10000000", startPeriod: "12" });
  await waitForResults(page);
  // A chart's table view and the monthly composition are part of what users meet
  const composition = page.getByRole("figure", { name: "¿A dónde va tu cuota?" });
  await composition.getByText("Mes", { exact: true }).click();
  await composition.getByRole("button", { name: "Ver como tabla" }).click();
  await expectNoViolations(page);
  await expectNoHorizontalScroll(page);
});

test("REQ-035: an altered link's notice", async ({ page }) => {
  await page.goto("/#v=99");
  await expect(page.getByText(/No pudimos abrir el enlace/)).toBeVisible();
  await expectNoViolations(page);
});
