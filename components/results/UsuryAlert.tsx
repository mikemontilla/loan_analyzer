"use client";

import { useTranslations } from "next-intl";
import type { Decimal } from "@/lib/finance";
import { formatPercent } from "@/lib/format/format";

interface UsuryAlertProps {
  effectiveAnnualRate: Decimal;
  usuryRate: Decimal;
}

// REQ-003: warns without blocking the calculation
export function UsuryAlert({ effectiveAnnualRate, usuryRate }: UsuryAlertProps) {
  const t = useTranslations("results.usury");
  return (
    <div
      role="alert"
      className="rounded-md border border-amber-600 bg-amber-50 p-3 text-sm text-amber-950"
    >
      <p className="font-semibold">{t("title")}</p>
      <p>
        {t("body", {
          rate: formatPercent(effectiveAnnualRate),
          usuryRate: formatPercent(usuryRate),
        })}
      </p>
    </div>
  );
}
