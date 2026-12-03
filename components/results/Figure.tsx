"use client";

import { useTranslations } from "next-intl";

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
      <dd
        className={`mt-1 font-semibold break-words text-slate-900 ${
          size === "large" ? "text-2xl" : "text-xl"
        }`}
      >
        {value}
      </dd>
      {details.map((detail) => (
        <p key={detail} className={DETAIL}>
          {detail}
        </p>
      ))}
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
