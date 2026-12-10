import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach } from "vitest";

// Results follow the form after a typing pause (SETTLE_DELAY_MS) and then render every chart,
// which can take over a second while the suite runs files in parallel
configure({ asyncUtilTimeout: 3000 });

afterEach(() => cleanup());
