"use client";

import { useEffect } from "react";

/** The address follows the scenario once typing pauses this long */
export const ADDRESS_UPDATE_DELAY_MS = 300;

/**
 * REQ-028: keeps the scenario in the address bar so a reload or a copied address reopens it.
 * It lives in the fragment (#…), which browsers never send to a server (REQ-033).
 */
export function useScenarioInAddress(fragment: string | null): void {
  useEffect(() => {
    if (fragment === null) return;
    const timer = setTimeout(() => {
      const { pathname, search } = window.location;
      // replaceState, not a hash assignment: no history entry per keystroke and no "hashchange"
      window.history.replaceState(null, "", `${pathname}${search}#${fragment}`);
    }, ADDRESS_UPDATE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [fragment]);
}
