import { Decimal, type CurrencyCode, type YearMonth } from "@/lib/finance";
import { APP_LOCALE } from "@/lib/i18n/config";
import { CURRENCIES } from "./currency";

const PERCENT_SCALE = 100;
const THOUSANDS_GROUPED = /^-?\d{1,3}(\.\d{3})+$/;
const NUMERIC_CHARS = /^-?[\d.,]+$/;
const IGNORED_CHARS = /[\s $%]/g;

const formatters = new Map<string, Intl.NumberFormat>();

function formatter(key: string, locale: string, options: Intl.NumberFormatOptions) {
  let cached = formatters.get(key);
  if (!cached) {
    cached = new Intl.NumberFormat(locale, options);
    formatters.set(key, cached);
  }
  return cached;
}

function rounded(value: Decimal, digits: number): number {
  return new Decimal(value).toDecimalPlaces(digits, Decimal.ROUND_HALF_UP).toNumber();
}

export interface MoneyFormatOptions {
  /** Overrides the currency's digits, e.g. 2 for "por cada $1 prestado pagas $ 2,84" */
  fractionDigits?: number;
}

/** REQ-004: money rounded the way it is shown, as a number for exported files. */
export function roundMoney(amount: Decimal, currency: CurrencyCode): number {
  return rounded(amount, CURRENCIES[currency].fractionDigits);
}

/** REQ-004: the single function that formats money for display. */
export function formatMoney(
  amount: Decimal,
  currency: CurrencyCode,
  options: MoneyFormatOptions = {},
): string {
  const { locale } = CURRENCIES[currency];
  const fractionDigits = options.fractionDigits ?? CURRENCIES[currency].fractionDigits;
  const intlOptions: Intl.NumberFormatOptions = {
    style: "currency",
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  };
  return formatter(`money:${currency}:${fractionDigits}`, locale, intlOptions).format(
    rounded(amount, fractionDigits),
  );
}

/** Short money for chart axes and marks: "$ 184,2 M". */
export function formatCompactMoney(amount: Decimal, currency: CurrencyCode): string {
  const { locale } = CURRENCIES[currency];
  // Intl's compact currency pattern drops the space after "$" only for some magnitudes,
  // so the prefix comes from the regular money format and the number from a compact one
  const prefix = formatter(`money:${currency}:0`, locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
    .formatToParts(0)
    .filter((part) => part.type === "currency" || part.type === "literal")
    .map((part) => part.value)
    .join("");
  const compact = formatter(`compact:${locale}`, locale, {
    notation: "compact",
    maximumFractionDigits: 1,
  });
  return prefix + compact.format(rounded(amount, 0));
}

/** REQ-022/023: a chart share (0 to 1), with one decimal only when it has one: "92,3%", "100%". */
export function formatShare(share: number): string {
  return formatter("share", APP_LOCALE, {
    style: "percent",
    minimumFractionDigits: 0,
    maximumFractionDigits: 1,
  }).format(share);
}

/** Formats a decimal rate (0.14) as a percentage ("14,00%"). */
export function formatPercent(rate: Decimal, decimals = 2): string {
  const options = {
    style: "percent",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  } as const;
  return formatter(`percent:${decimals}`, APP_LOCALE, options).format(
    rounded(new Decimal(rate).times(PERCENT_SCALE), decimals) / PERCENT_SCALE,
  );
}

const yearMonthFormat = new Intl.DateTimeFormat(APP_LOCALE, {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** REQ-027: the month of an installment, "ene 2027" (Intl's own pattern adds "de"). */
export function formatYearMonth({ year, month }: YearMonth): string {
  const parts = yearMonthFormat.formatToParts(Date.UTC(year, month - 1, 1));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((candidate) => candidate.type === type)?.value ?? "";
  return `${part("month").replace(".", "")} ${part("year")}`;
}

export function formatInteger(value: Decimal): string {
  return formatter("integer", APP_LOCALE, { maximumFractionDigits: 0 }).format(rounded(value, 0));
}

/**
 * REQ-004: groups thousands while the user types an amount in pesos. Everything after a
 * decimal comma is dropped, so a pasted "100.000.000,50" stays 100.000.000.
 */
export function groupThousandsInput(text: string): string {
  const wholeDigits = text.split(",")[0].replace(/\D/g, "");
  return wholeDigits === "" ? "" : formatInteger(new Decimal(wholeDigits));
}

function normalize(text: string): string | null {
  if (!NUMERIC_CHARS.test(text)) return null;
  const commas = text.split(",").length - 1;
  if (commas > 1) return null;
  // Colombian format: dots group thousands and the comma is the decimal separator
  if (commas === 1) return text.replace(/\./g, "").replace(",", ".");
  if (THOUSANDS_GROUPED.test(text)) return text.replace(/\./g, "");
  const dots = text.split(".").length - 1;
  // A lone dot that cannot be a thousands separator ("14.5") is read as decimal
  return dots <= 1 ? text : null;
}

/** REQ-030: parses what a Colombian user types ("100.000.000", "14,5"); null when it isn't a number. */
export function parseLocaleNumber(text: string): Decimal | null {
  const cleaned = text.replace(IGNORED_CHARS, "");
  if (cleaned === "") return null;
  const normalized = normalize(cleaned);
  if (normalized === null || !/\d/.test(normalized) || normalized.endsWith(".")) return null;
  try {
    return new Decimal(normalized);
  } catch {
    return null;
  }
}
