import type { CurrencyCode } from "@/lib/finance";

export interface CurrencyFormat {
  locale: string;
  fractionDigits: number;
}

// REQ-037: currency is a parameter; adding one here is enough to format it
export const CURRENCIES: Record<CurrencyCode, CurrencyFormat> = {
  COP: { locale: "es-CO", fractionDigits: 0 },
};

export const DEFAULT_CURRENCY: CurrencyCode = "COP";
