"use client";

import { useTranslations } from "next-intl";
import { Decimal, type CurrencyCode } from "@/lib/finance";
import { formatMoney } from "@/lib/format/format";

const COST_PER_PESO_DIGITS = 2;

export interface Difference {
  text: string;
  /** "saving" when the extra payments make the figure better */
  tone: "saving" | "neutral";
}

interface FigureProps {
  label: string;
  value: string;
  details?: string[];
  size?: "large" | "small";
}

const CARD = "flex flex-col rounded-lg border border-slate-200 bg-slate-50 p-4";
const LABEL = "text-sm font-medium text-slate-700";
const DETAIL = "mt-1 text-sm text-slate-700";

/** A result figure with a single value; it lives inside a `<dl>`. */
export function Figure({ label, value, details = [], size = "large" }: FigureProps) {
  return (
    <div className={CARD}>
      <dt className={LABEL}>{label}</dt>
      {/* Notes stay inside the definition: a <dl> group may only hold <dt> and <dd> (REQ-035) */}
      <dd className="mt-1 flex flex-col">
        <span
          className={`font-semibold break-words text-slate-900 ${
            size === "large" ? "text-2xl" : "text-xl"
          }`}
        >
          {value}
        </span>
        {details.map((detail) => (
          <span key={detail} className={DETAIL}>
            {detail}
          </span>
        ))}
      </dd>
    </div>
  );
}

interface ComparisonFigureProps {
  label: string;
  withExtra: string;
  withoutExtra: string;
  difference?: Difference;
  details?: string[];
}

// REQ-019: the same figure with and without extra payments, side by side, and their difference
export function ComparisonFigure({
  label,
  withExtra,
  withoutExtra,
  difference,
  details = [],
}: ComparisonFigureProps) {
  const t = useTranslations("results.comparison");
  const row = "flex flex-wrap items-baseline justify-between gap-x-3";
  return (
    <div className={CARD}>
      <dt className={LABEL}>{label}</dt>
      <dd className="mt-2 flex flex-col">
        <dl className="flex flex-col gap-1">
          <div className={row}>
            <dt className="text-sm text-slate-700">{t("withExtra")}</dt>
            <dd className="text-xl font-semibold break-words text-slate-900">{withExtra}</dd>
          </div>
          <div className={row}>
            <dt className="text-sm text-slate-700">{t("withoutExtra")}</dt>
            <dd className="text-base break-words text-slate-700">{withoutExtra}</dd>
          </div>
        </dl>
        {difference && (
          <p
            className={`mt-2 border-t border-slate-200 pt-2 text-sm font-semibold ${
              difference.tone === "saving" ? "text-emerald-800" : "text-slate-800"
            }`}
          >
            {difference.text}
          </p>
        )}
        {details.map((detail) => (
          <p key={detail} className={DETAIL}>
            {detail}
          </p>
        ))}
      </dd>
    </div>
  );
}

type Format = (amount: Decimal) => string;
type Saving = "interestSaved" | "paidLess" | "amountLess";

/** Money formats and difference texts shared by the nominal and the today's-pesos cards. */
export function useFigureFormat(currency: CurrencyCode) {
  const t = useTranslations("results.comparison");
  const money: Format = (amount) => formatMoney(amount, currency);
  const ratio: Format = (amount) =>
    formatMoney(amount, currency, { fractionDigits: COST_PER_PESO_DIGITS });
  /** Baseline minus current; nothing when it rounds to zero on display. */
  const difference = (
    current: Decimal,
    baseline: Decimal,
    saving: Saving,
    format: Format = money,
  ): Difference | undefined => {
    const gap = baseline.minus(current);
    if (format(gap.abs()) === format(new Decimal(0))) return undefined;
    return gap.greaterThan(0)
      ? { text: t(saving, { amount: format(gap) }), tone: "saving" }
      : { text: t("amountMore", { amount: format(gap.abs()) }), tone: "neutral" };
  };
  const installmentsDifference = (current: number, baseline: number): Difference | undefined => {
    if (current === baseline) return undefined;
    return current < baseline
      ? { text: t("installmentsLess", { count: baseline - current }), tone: "saving" }
      : { text: t("installmentsMore", { count: current - baseline }), tone: "neutral" };
  };
  return { money, ratio, difference, installmentsDifference };
}

export interface FigureEntry {
  label: string;
  current: string;
  baseline: string;
  difference?: Difference;
  details?: string[];
}

/** One card per figure: a single value, or both scenarios when there are extra payments. */
export function renderFigure(entry: FigureEntry, compare: boolean, size: "large" | "small") {
  return compare ? (
    <ComparisonFigure
      key={entry.label}
      label={entry.label}
      withExtra={entry.current}
      withoutExtra={entry.baseline}
      difference={entry.difference}
      details={entry.details}
    />
  ) : (
    <Figure
      key={entry.label}
      size={size}
      label={entry.label}
      value={entry.current}
      details={entry.details}
    />
  );
}
