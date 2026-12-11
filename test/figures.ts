import { screen, within } from "@testing-library/react";

type Scope = ReturnType<typeof within>;

// Intl separates the currency symbol with a non-breaking space
const normalized = (text: string | null | undefined) => text?.replace(/\s/g, " ");

async function card(label: string, scope: Scope) {
  const term = await scope.findByText(label, { selector: "dt" });
  const element = term.parentElement;
  if (!element) throw new Error(`No figure for ${label}`);
  return element;
}

/** Text of the single-value result figure whose term (`<dt>`) is `label`. */
export async function figure(label: string, scope: Scope = screen): Promise<string | undefined> {
  const element = await card(label, scope);
  // The definition holds the value first, then any notes
  const definition = within(element).getByRole("definition");
  return normalized((definition.firstElementChild ?? definition).textContent);
}

/** Values of a figure that compares the loan with and without extra payments, plus its notes. */
export async function comparison(label: string, scope: Scope = screen) {
  const element = await card(label, scope);
  const value = (term: string) =>
    normalized(within(element).getByText(term, { selector: "dt" }).nextElementSibling?.textContent);
  return {
    withExtra: value("Con abonos"),
    withoutExtra: value("Sin abonos"),
    notes: [...element.querySelectorAll("p")].map((note) => normalized(note.textContent)),
  };
}
