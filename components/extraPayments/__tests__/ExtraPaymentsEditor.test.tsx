import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { addPayment, addPaymentButton, paymentRow, paymentRows } from "@/test/extraPayments";
import { figure } from "@/test/figures";
import { CASE_1, fillLoan, startSimulation } from "@/test/simulatorHelpers";

async function setupCase1() {
  const user = await startSimulation();
  await fillLoan(user, CASE_1);
  return user;
}

describe("ExtraPaymentsEditor", () => {
  it("REQ-015: starts empty and explains how to add an extra payment", async () => {
    await setupCase1();
    expect(screen.getByRole("heading", { name: "Abonos extraordinarios" })).toBeInTheDocument();
    expect(paymentRows()).toHaveLength(0);
    expect(screen.getByText(/Aún no tienes abonos/)).toBeInTheDocument();
  });

  it("REQ-015/REQ-016: a new payment is one-time, after installment 1, reducing the term, with focus on its amount", async () => {
    const user = await setupCase1();
    await user.click(addPaymentButton());
    const row = paymentRow(1);
    expect(row.getByLabelText("Monto del abono")).toHaveFocus();
    expect(row.getByLabelText("Frecuencia")).toHaveDisplayValue("Una sola vez");
    expect(row.getByLabelText("Después de la cuota")).toHaveValue("1");
    expect(row.queryByLabelText("Hasta la cuota")).not.toBeInTheDocument();
    expect(row.getByLabelText("Al abonar")).toHaveDisplayValue("Reducir el plazo");
  });

  it("REQ-015: a recurring payment asks from and until which installment", async () => {
    const user = await setupCase1();
    await user.click(addPaymentButton());
    await user.selectOptions(paymentRow(1).getByLabelText("Frecuencia"), "monthly");
    expect(paymentRow(1).getByLabelText("Desde la cuota")).toHaveValue("1");
    expect(paymentRow(1).getByLabelText("Hasta la cuota")).toHaveAccessibleDescription(
      "Opcional. Si lo dejas vacío, el abono sigue hasta terminar el crédito.",
    );
  });

  it("REQ-015: a payment without an amount yet does not hide the results", async () => {
    const user = await setupCase1();
    await user.click(addPaymentButton());
    expect(await figure("Cuota mensual")).toBe("$ 1.184.038");
    expect(paymentRow(1).getByLabelText("Monto del abono")).not.toBeInvalid();
  });

  it("REQ-017: payments can be edited and deleted; focus returns to the add button", async () => {
    const user = await setupCase1();
    await addPayment(user, { amount: "10000000", startPeriod: "12" });
    await addPayment(user, { amount: "2400000", frequency: "annual", startPeriod: "12" });
    expect(paymentRows()).toHaveLength(2);
    expect(paymentRow(1).getByLabelText("Monto del abono")).toHaveValue("10.000.000");

    const amount = paymentRow(1).getByLabelText("Monto del abono");
    await user.clear(amount);
    await user.type(amount, "5000000");
    expect(amount).toHaveValue("5.000.000");

    await user.click(screen.getByRole("button", { name: "Eliminar abono 1" }));
    expect(paymentRows()).toHaveLength(1);
    expect(paymentRow(1).getByLabelText("Monto del abono")).toHaveValue("2.400.000");
    expect(addPaymentButton()).toHaveFocus();
  });

  it("REQ-030: a payment after the term shows its message on the field", async () => {
    const user = await setupCase1();
    await addPayment(user, { amount: "1000000", startPeriod: "241" });
    expect(paymentRow(1).getByLabelText("Después de la cuota")).toHaveAccessibleDescription(
      expect.stringContaining("La cuota del abono debe estar entre 0 y el plazo."),
    );
  });

  it("REQ-030: a recurring payment cannot end before it starts", async () => {
    const user = await setupCase1();
    await addPayment(user, {
      amount: "200000",
      frequency: "monthly",
      startPeriod: "12",
      endPeriod: "6",
    });
    expect(paymentRow(1).getByLabelText("Hasta la cuota")).toHaveAccessibleDescription(
      expect.stringContaining("La cuota final no puede ser anterior a la cuota de inicio."),
    );
  });

  it("spec edge case: reminds the user to ask in writing that payments go to principal", async () => {
    await setupCase1();
    expect(screen.getByText(/Pide por escrito/)).toBeInTheDocument();
  });

  it("keeps the extra payments after visiting the configuration step", async () => {
    const user = await setupCase1();
    await addPayment(user, { amount: "10000000", startPeriod: "12" });
    await user.click(screen.getByRole("button", { name: "Configuración" }));
    await user.click(screen.getByRole("button", { name: "Iniciar simulación" }));
    expect(paymentRow(1).getByLabelText("Monto del abono")).toHaveValue("10.000.000");
  });
});
