"use client";

import { useTranslations } from "next-intl";
import { useId } from "react";

export type ChartUnit = "money" | "percent";

const UNITS: ChartUnit[] = ["money", "percent"];

interface UnitToggleProps {
  value: ChartUnit;
  onChange: (unit: ChartUnit) => void;
}

/** Native radios, so arrow keys move between pesos and percentage like any radio group. */
export function UnitToggle({ value, onChange }: UnitToggleProps) {
  const t = useTranslations("charts.unit");
  const labelId = useId();
  const name = useId();
  return (
    <div className="flex items-center gap-2 text-sm text-slate-700">
      <span id={labelId}>{t("label")}</span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="inline-flex rounded-md border border-slate-300 p-0.5"
      >
        {UNITS.map((unit) => (
          <label
            key={unit}
            className="cursor-pointer rounded px-3 py-1 font-medium text-slate-800 has-checked:bg-slate-800 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-sky-700"
          >
            <input
              type="radio"
              name={name}
              value={unit}
              checked={value === unit}
              onChange={() => onChange(unit)}
              className="sr-only"
            />
            {t(unit)}
          </label>
        ))}
      </div>
    </div>
  );
}
