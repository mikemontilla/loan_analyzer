import { expect, test } from "@playwright/test";
import { addPayment, fillCase1, startSimulation, waitForResults } from "./helpers";

// REQ-034: results in under 200 ms for loans of up to 360 installments
const MAX_TASK_MS = 200;

test("REQ-034: a 360-installment loan with a monthly payment updates without a long freeze", async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Long-task timing is only reported by Chromium");
  await startSimulation(page);
  await fillCase1(page, "360");
  await waitForResults(page);
  await page.evaluate(() => {
    const longest = { ms: 0 };
    Object.assign(window, { longestTask: longest });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) longest.ms = Math.max(longest.ms, entry.duration);
    }).observe({ type: "longtask" });
  });
  await addPayment(page, { amount: "200000", startPeriod: "1", frequency: "Cada mes" });
  await waitForResults(page);
  const longest = await page.evaluate(
    () => (window as unknown as { longestTask: { ms: number } }).longestTask.ms,
  );
  expect(longest).toBeLessThan(MAX_TASK_MS);
});
