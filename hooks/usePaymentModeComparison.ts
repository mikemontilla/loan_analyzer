"use client";

import { useMemo } from "react";
import { lowerInstallment } from "@/components/results/lowerInstallment";
import {
  analyzeLoan,
  type CurrencyCode,
  type Decimal,
  type ExtraPaymentMode,
  type LoanInput,
} from "@/lib/finance";

export interface PaymentModeComparison {
  reduceTermSaved: Decimal;
  reduceInstallmentSaved: Decimal;
  /** Installment right after the first payment when every payment reduces the installment */
  loweredInstallment?: Decimal;
}

function withMode(input: LoanInput, mode: ExtraPaymentMode): LoanInput {
  return { ...input, extraPayments: input.extraPayments.map((payment) => ({ ...payment, mode })) };
}

// REQ-026: "¿Reducir plazo o reducir cuota?" answered with the user's own extra payments
export function usePaymentModeComparison(
  input: LoanInput,
  currency: CurrencyCode,
): PaymentModeComparison | null {
  return useMemo(() => {
    if (input.extraPayments.length === 0) return null;
    // Nominal pesos only: inflation adds nothing to this comparison
    const config = { currency, inflationEnabled: false };
    const termInput = withMode(input, "reduceTerm");
    const installmentInput = withMode(input, "reduceInstallment");
    const term = analyzeLoan(termInput, config);
    const installment = analyzeLoan(installmentInput, config);
    if (!term.savings || !installment.savings) return null;
    return {
      reduceTermSaved: term.savings.interestSaved,
      reduceInstallmentSaved: installment.savings.interestSaved,
      loweredInstallment: lowerInstallment(installment, installmentInput)?.installment,
    };
  }, [input, currency]);
}
