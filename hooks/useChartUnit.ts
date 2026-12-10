"use client";

import { useState } from "react";
import { Decimal, type CurrencyCode } from "@/lib/finance";
import { formatCompactMoney, formatMoney, formatShare } from "@/lib/format/format";
import type { ChartUnit } from "@/components/charts/UnitToggle";

/** REQ-022/023: a chart's unit (pesos or %) and the formatters that go with it. */
export function useChartUnit(currency: CurrencyCode) {
  const [unit, setUnit] = useState<ChartUnit>("money");
  const percent = unit === "percent";
  return {
    unit,
    setUnit,
    percent,
    axisFormat: (value: number) =>
      percent ? formatShare(value) : formatCompactMoney(new Decimal(value), currency),
    format: (value: number) =>
      percent ? formatShare(value) : formatMoney(new Decimal(value), currency),
  };
}
