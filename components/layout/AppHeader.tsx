"use client";

import { useTranslations } from "next-intl";

export function AppHeader() {
  const t = useTranslations("app");
  return (
    <header className="space-y-2">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{t("title")}</h1>
      <p className="text-slate-700">{t("tagline")}</p>
    </header>
  );
}
