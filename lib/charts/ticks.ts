/** Half-year, one, two, five and ten years, in installments */
const STEPS = [6, 12, 24, 60, 120];
const MAX_TICKS = 7;

/** Round installment numbers for an axis from `min` to `max`, so ticks never land on 46 or 91. */
export function installmentTicks(min: number, max: number): number[] {
  const step =
    STEPS.find(
      (candidate) => Math.floor(max / candidate) - Math.ceil(min / candidate) + 1 <= MAX_TICKS,
    ) ?? STEPS[STEPS.length - 1];
  const ticks: number[] = [];
  for (let tick = Math.ceil(min / step) * step; tick <= max; tick += step) ticks.push(tick);
  return ticks;
}
