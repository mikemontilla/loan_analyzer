"use client";

import { useTranslations } from "next-intl";
import { useId, useState } from "react";

type Status = "idle" | "copied" | "failed";

interface ShareButtonProps {
  /** The scenario's URL fragment, or null while the data can't be shared yet */
  fragment: string | null;
}

// REQ-028: copies a link with every value of the scenario
export function ShareButton({ fragment }: ShareButtonProps) {
  const t = useTranslations("simulator.share");
  const hintId = useId();
  const [status, setStatus] = useState<Status>("idle");
  const [copiedFragment, setCopiedFragment] = useState<string | null>(null);
  // A message about an older link would mislead once the scenario changes
  const shownStatus = fragment === copiedFragment ? status : "idle";

  const copy = async () => {
    if (fragment === null) return;
    const { origin, pathname } = window.location;
    setCopiedFragment(fragment);
    try {
      await navigator.clipboard.writeText(`${origin}${pathname}#${fragment}`);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  };

  return (
    <div className="flex flex-col gap-1 sm:max-w-56">
      <button
        type="button"
        onClick={copy}
        disabled={fragment === null}
        aria-describedby={fragment === null ? hintId : undefined}
        className="rounded-md border border-blue-700 px-4 py-2 font-semibold text-blue-800 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed sm:self-start disabled:border-slate-300 disabled:text-slate-500 disabled:hover:bg-transparent"
      >
        {t("copy")}
      </button>
      {fragment === null && (
        <p id={hintId} className="text-slate-700">
          {t("incomplete")}
        </p>
      )}
      <p role="status" className="text-slate-700 empty:hidden">
        {shownStatus === "copied" && t("copied")}
        {shownStatus === "failed" && t("copyFailed")}
      </p>
    </div>
  );
}
