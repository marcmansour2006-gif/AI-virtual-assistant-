import type { Direction } from "./cases";

export function clampMeter(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

/** 0 = at start, 1 = goal reached; works for both directions. */
export function goalProgress(value: number, start: number, goal: number): number {
  if (start === goal) return 1;
  return Math.max(0, Math.min(1, (value - start) / (goal - start)));
}

export function goalReached(value: number, goal: number, direction: Direction): boolean {
  return direction === "lower_is_better" ? value <= goal : value >= goal;
}

export type MeterTone = "good" | "warn" | "bad";

/** Green when close to the goal, amber midway, red when far, whichever direction. */
export function meterTone(value: number, goal: number, direction: Direction): MeterTone {
  const distance = direction === "lower_is_better" ? value - goal : goal - value;
  if (distance <= 10) return "good";
  if (distance <= 35) return "warn";
  return "bad";
}
