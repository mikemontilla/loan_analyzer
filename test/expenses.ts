import { screen, within } from "@testing-library/react";

/** Queries scoped to the n-th monthly expense row (1-based), named "Gasto n: …". */
export function expenseRow(n: number) {
  return within(screen.getByRole("group", { name: new RegExp(`^Gasto ${n}\\b`) }));
}

export const expenseRows = () => screen.queryAllByRole("group", { name: /^Gasto \d+/ });
