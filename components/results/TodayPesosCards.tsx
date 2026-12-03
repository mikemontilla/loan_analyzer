"use client";

import { useTranslations } from "next-intl";
import type { CurrencyCode, Decimal, TodayPesos } from "@/lib/finance";
import { formatPercent } from "@/lib/format/format";
import { renderFigure, useFigureFormat, type FigureEntry } from "./Figure";

interface TodayPesosCardsProps {
  today: TodayPesos;
  inflation: Decimal;
  /** True when there are extra payments: the cards then compare both scenarios */
  compare: boolean;
  currency: CurrencyCode;
}

// REQ-021: the totals in today's pesos, in cards that line up with the nominal ones
export function TodayPesosCards({ today, inflation, compare, currency }: TodayPesosCardsProps) {
  const t = useTranslations("results.today");
  const tSummary = useTranslations("results.summary");
  const { money, ratio, difference } = useFigureFormat(currency);
  const { current, baseline } = today;
  const interestSaved = baseline.totalInterest.minus(current.totalInterest);
  const paidSaved = baseline.totalPaid.minus(current.totalPaid);
  // Paying principal earlier weighs more in today's pesos, so this saving trails the interest one
  const paidNote =
    compare && paidSaved.greaterThan(0) && paidSaved.lessThan(interestSaved)
      ? [t("totalPaidNote")]
      : [];

  const entries: FigureEntry[] = [
    {
      label: tSummary("totalInterest"),
      current: money(current.totalInterest),
      baseline: money(baseline.totalInterest),
      difference: difference(current.totalInterest, baseline.totalInterest, "interestSaved"),
    },
    {
      label: tSummary("totalPaid"),
      current: money(current.totalPaid),
      baseline: money(baseline.totalPaid),
      difference: difference(current.totalPaid, baseline.totalPaid, "paidLess"),
      details: paidNote,
    },
    {
      label: tSummary("costPerPeso"),
      current: ratio(current.costPerPesoBorrowed),
      baseline: ratio(baseline.costPerPesoBorrowed),
      difference: difference(
        current.costPerPesoBorrowed,
        baseline.costPerPesoBorrowed,
        "amountLess",
        ratio,
      ),
    },
    {
      label: tSummary("totalMonthlyExpenses"),
      current: money(current.totalMonthlyExpenses),
      baseline: money(baseline.totalMonthlyExpenses),
      difference: difference(
        current.totalMonthlyExpenses,
        baseline.totalMonthlyExpenses,
        "amountLess",
      ),
    },
  ];

  return (
    <section
      aria-labelledby="today-pesos-title"
      className="flex flex-col gap-3 border-t border-slate-200 pt-4"
    >
      <div>
        <h3 id="today-pesos-title" className="text-base font-semibold text-slate-900">
          {t("title")}
        </h3>
        <p className="text-sm text-slate-700">{t("intro", { rate: formatPercent(inflation) })}</p>
      </div>
      <dl className={`grid gap-3 sm:grid-cols-2 ${compare ? "lg:grid-cols-3" : "xl:grid-cols-4"}`}>
        {entries.map((entry) => renderFigure(entry, compare, "large"))}
      </dl>
    </section>
  );
}
