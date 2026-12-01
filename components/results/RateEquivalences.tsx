"use client";

import { useTranslations } from "next-intl";
import type { RateEquivalents, RateType } from "@/lib/finance";
import { formatPercent } from "@/lib/format/format";

// A monthly rate needs more precision to be meaningful (1,0979% vs 1,10%)
const MONTHLY_RATE_DECIMALS = 4;

interface RateEquivalencesProps {
  rates: RateEquivalents;
  rateType: RateType;
}

const RATE_BY_TYPE = {
  effectiveAnnual: "effectiveAnnualRate",
  monthly: "monthlyRate",
  nominalAnnualMonthly: "nominalAnnualRate",
} as const satisfies Record<RateType, keyof RateEquivalents>;

function format(rates: RateEquivalents, type: RateType): string {
  const decimals = type === "monthly" ? MONTHLY_RATE_DECIMALS : undefined;
  return formatPercent(rates[RATE_BY_TYPE[type]], decimals);
}

// REQ-007: the typed rate in its three equivalents, plus a note against confusing E.A. with N.A.M.V.
export function RateEquivalences({ rates, rateType }: RateEquivalencesProps) {
  const t = useTranslations("results.rates");
  const types = Object.keys(RATE_BY_TYPE) as RateType[];
  return (
    <section aria-labelledby="rates-title" className="flex flex-col gap-2">
      <h3 id="rates-title" className="text-base font-semibold text-slate-900">
        {t("title")}
      </h3>
      <ul className="flex flex-wrap gap-2">
        {types.map((type) => (
          <li
            key={type}
            className={`rounded-md border px-3 py-1.5 text-sm ${
              type === rateType
                ? "border-blue-700 bg-blue-50 font-semibold text-blue-900"
                : "border-slate-300 text-slate-800"
            }`}
          >
            {t("value", { rate: format(rates, type), type: t(`types.${type}`) })}
          </li>
        ))}
      </ul>
      {rateType !== "effectiveAnnual" && (
        <p className="text-sm text-slate-700">
          {t("note", {
            rate: format(rates, rateType),
            type: t(`types.${rateType}`),
            effectiveAnnual: format(rates, "effectiveAnnual"),
          })}
        </p>
      )}
    </section>
  );
}
