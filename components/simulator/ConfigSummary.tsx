"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import type { SimulationConfig } from "@/lib/finance";
import { formatPercent } from "@/lib/format/format";

interface ConfigSummaryProps {
  config: SimulationConfig;
  onOpenConfig: () => void;
  /** More scenario-wide actions, shown next to "Configuración" */
  children?: ReactNode;
}

export function ConfigSummary({ config, onOpenConfig, children }: ConfigSummaryProps) {
  const t = useTranslations("simulator");
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 text-sm shadow-sm sm:flex-row sm:items-start sm:justify-between">
      <div>
        <p className="font-medium text-slate-900">{t("configSummary")}</p>
        <ul className="text-slate-700">
          <li>
            {config.inflationEnabled && config.expectedInflation
              ? t("inflationOn", { rate: formatPercent(config.expectedInflation) })
              : t("inflationOff")}
          </li>
          <li>
            {config.usuryRate
              ? t("usuryOn", { rate: formatPercent(config.usuryRate) })
              : t("usuryOff")}
          </li>
        </ul>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <button
          type="button"
          onClick={onOpenConfig}
          className="rounded-md border border-blue-700 px-4 py-2 font-semibold text-blue-800 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          {t("openConfig")}
        </button>
        {children}
      </div>
    </div>
  );
}
