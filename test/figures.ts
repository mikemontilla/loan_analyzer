import { screen, within } from "@testing-library/react";

/** Text of the result figure whose term (`<dt>`) is `label`, with spaces normalized. */
export async function figure(label: string): Promise<string | undefined> {
  const term = await screen.findByText(label, { selector: "dt" });
  const card = term.parentElement;
  if (!card) throw new Error(`No figure for ${label}`);
  // Intl separates the currency symbol with a non-breaking space
  return within(card).getByRole("definition").textContent?.replace(/\s/g, " ");
}
