"use client";

import { useTranslations } from "next-intl";
import { ChoiceToggle } from "./ChoiceToggle";

export type ChartUnit = "money" | "percent";

const UNITS: ChartUnit[] = ["money", "percent"];

interface UnitToggleProps {
  value: ChartUnit;
  onChange: (unit: ChartUnit) => void;
}

/** REQ-022/023: pesos or percentage for one chart. */
export function UnitToggle({ value, onChange }: UnitToggleProps) {
  const t = useTranslations("charts.unit");
  return (
    <ChoiceToggle
      label={t("label")}
      options={UNITS.map((unit) => ({ value: unit, label: t(unit) }))}
      value={value}
      onChange={onChange}
    />
  );
}
