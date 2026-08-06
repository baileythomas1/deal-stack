/** Calendar arithmetic for mortgage dates — not financial math, so it lives outside src/lib/calc. */

export function addMonths(date: Date, months: number): Date {
  const result = new Date(date);
  result.setMonth(result.getMonth() + months);
  return result;
}

/** Whole months elapsed from `from` to `to` (default now), floored, never negative. */
export function monthsElapsed(from: Date, to: Date = new Date()): number {
  const months = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
  const adjusted = to.getDate() < from.getDate() ? months - 1 : months;
  return Math.max(0, adjusted);
}
