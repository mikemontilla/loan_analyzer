"use client";

import { useTranslations } from "next-intl";

// REQ-039
export function Disclaimer() {
  const t = useTranslations("disclaimer");
  return (
    <aside
      role="note"
      className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"
    >
      <p className="font-semibold">{t("title")}</p>
      <p className="mt-1">{t("body")}</p>
    </aside>
  );
}
