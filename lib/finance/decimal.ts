import DecimalJs from "decimal.js";

// Higher than decimal.js' default 20 digits so long schedules don't accumulate rounding (REQ-032)
const ENGINE_PRECISION = 40;

export const Decimal = DecimalJs.clone({ precision: ENGINE_PRECISION });
export type Decimal = DecimalJs;
