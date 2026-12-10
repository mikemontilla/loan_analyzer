"use client";

import { useTranslations } from "next-intl";
import { useCallback } from "react";
import { periodsToDuration } from "@/lib/format/duration";

/** REQ-026: "7 años y 5 meses" next to an installment number reads more naturally than "cuota 89" alone. */
export function useDurationFormat(): (periods: number) => string {
  const t = useTranslations("duration");
  return useCallback(
    (periods: number) => {
      const { years, months } = periodsToDuration(periods);
      if (years === 0) return t("months", { months });
      if (months === 0) return t("years", { years });
      return t("yearsAndMonths", { years, months });
    },
    [t],
  );
}
