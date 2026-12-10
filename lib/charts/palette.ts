// Validated with the dataviz palette validator (light surface #ffffff, adjacent pairs):
// worst CVD ΔE 12.6, normal-vision ΔE 28.1. Series 2 and 3 sit below 3:1 on white,
// so every chart ships a table view (the validator's relief rule).
export const CHART_COLORS = {
  series1: "#257de0",
  series2: "#f47230",
  series3: "#00b894",
  /** De-emphasis ink for the reference scenario (the loan without extra payments) */
  reference: "#8c8c8c",
  surface: "#ffffff",
  grid: "#e7e7e7",
  axis: "#c2c2c2",
  tick: "#666666",
} as const;

export const CHART_HEIGHT = 260;
export const MAX_BAR_SIZE = 24;
