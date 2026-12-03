import { screen, within } from "@testing-library/react";
import type userEvent from "@testing-library/user-event";

type User = ReturnType<typeof userEvent.setup>;

/** Queries scoped to the n-th extra payment (1-based), a group named "Abono n". */
export function paymentRow(n: number) {
  return within(screen.getByRole("group", { name: new RegExp(`^Abono ${n}$`) }));
}

export const paymentRows = () => screen.queryAllByRole("group", { name: /^Abono \d+$/ });

export const addPaymentButton = () => screen.getByRole("button", { name: "Agregar abono" });

export interface PaymentInput {
  amount: string;
  frequency?: "once" | "monthly" | "annual";
  startPeriod: string;
  endPeriod?: string;
  mode?: "reduceTerm" | "reduceInstallment";
}

/** Adds an extra payment through the editor and fills it in. */
export async function addPayment(user: User, payment: PaymentInput) {
  await user.click(addPaymentButton());
  const row = paymentRow(paymentRows().length);
  await user.type(row.getByLabelText("Monto del abono"), payment.amount);
  if (payment.frequency)
    await user.selectOptions(row.getByLabelText("Frecuencia"), payment.frequency);
  const start = row.getByLabelText(/^(Después de la cuota|Desde la cuota)$/);
  await user.clear(start);
  await user.type(start, payment.startPeriod);
  if (payment.endPeriod) await user.type(row.getByLabelText("Hasta la cuota"), payment.endPeriod);
  if (payment.mode) await user.selectOptions(row.getByLabelText("Al abonar"), payment.mode);
}
