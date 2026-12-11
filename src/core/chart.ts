import { Day, diffDays } from "./date";

export type Seg = { left: number; width: number };

/**
 * Where a date window sits on a year strip, in percent. Only the part inside the strip is drawn,
 * so a window in January or December, or one crossing New Year, is cut at the edge and never moved.
 */
export function segment(from: Day, to: Day, start: Day, span: number): Seg | null {
  const a = diffDays(start, from), b = diffDays(start, to);
  if (b < 0 || a > span) return null;
  const left = (Math.max(0, a) / span) * 100, right = (Math.min(span, b) / span) * 100;
  return { left, width: Math.max(0, right - left) };
}

/** A single day on the strip, or null when it falls outside it. */
export function mark(day: Day, start: Day, span: number): number | null {
  const a = diffDays(start, day);
  return a < 0 || a > span ? null : (a / span) * 100;
}
