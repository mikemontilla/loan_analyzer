"use client";

import { useTranslations } from "next-intl";
import { useId, type ReactNode } from "react";

export interface ExplainerItem {
  question?: string;
  paragraphs: string[];
}

// REQ-026: "¿Qué significa esto?" next to each chart, written with the user's numbers
export function ChartExplainer({ items }: { items: ExplainerItem[] }) {
  const t = useTranslations("charts");
  const titleId = useId();
  return (
    <div
      role="note"
      aria-labelledby={titleId}
      className="flex flex-col gap-2 rounded-md bg-sky-50 p-3 text-sm text-slate-800"
    >
      <h4 id={titleId} className="font-semibold text-slate-900">
        {t("explainerTitle")}
      </h4>
      {items.map((item, index) => (
        <ExplainerBlock key={item.question ?? index} question={item.question}>
          {item.paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </ExplainerBlock>
      ))}
    </div>
  );
}

function ExplainerBlock({ question, children }: { question?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      {question && <p className="font-semibold text-slate-900">{question}</p>}
      {children}
    </div>
  );
}
