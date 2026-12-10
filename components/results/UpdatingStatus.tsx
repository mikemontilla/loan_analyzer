"use client";

import { useTranslations } from "next-intl";

/**
 * REQ-029: says the results are catching up with the form. It floats at the bottom of the
 * screen so it is seen while typing far from the results, and the live region stays mounted
 * so screen readers announce it.
 */
export function UpdatingStatus({ active }: { active: boolean }) {
  const t = useTranslations("results");
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex justify-center px-4"
    >
      {active && (
        <p className="flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-lg">
          <span
            aria-hidden="true"
            className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white motion-reduce:animate-none"
          />
          {t("updating")}
        </p>
      )}
    </div>
  );
}
