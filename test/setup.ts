import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach } from "vitest";

// Results follow the form after a typing pause (SETTLE_DELAY_MS) and then render every chart,
// which can take over a second while the suite runs files in parallel
configure({ asyncUtilTimeout: 3000 });

afterEach(() => {
  cleanup();
  // The simulator writes its scenario into the address; the next test must not open it as a link
  if (typeof window !== "undefined") window.history.replaceState(null, "", "/");
});
