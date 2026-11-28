import { describe, it, expect } from "vitest";
import { meterTone, goalReached, clampMeter } from "../lib/meter";

describe("meter direction", () => {
  it("lower is better: low anxiety near goal is green", () => {
    expect(meterTone(28, 25, "lower_is_better")).toBe("good");
    expect(meterTone(80, 25, "lower_is_better")).toBe("bad");
  });
  it("higher is better: high stability near goal is green", () => {
    expect(meterTone(80, 85, "higher_is_better")).toBe("good");
    expect(meterTone(30, 85, "higher_is_better")).toBe("bad");
  });
  it("goal reached follows direction", () => {
    expect(goalReached(85, 85, "higher_is_better")).toBe(true);
    expect(goalReached(30, 25, "lower_is_better")).toBe(false);
  });
  it("clamps to 0-100", () => {
    expect(clampMeter(130)).toBe(100);
    expect(clampMeter(-5)).toBe(0);
  });
});
