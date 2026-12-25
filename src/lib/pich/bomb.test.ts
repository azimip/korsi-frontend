import { expect, it } from "vitest";
import { randomBeat, randomFuse } from "./bomb";

it("lights fuses from 10 to 60 seconds", () => {
  expect(randomFuse(() => 0)).toBe(10_000);
  expect(randomFuse(() => 0.9999)).toBeLessThan(60_000);
});

it("ticks at varying speeds for varying stretches", () => {
  const beats = Array.from({ length: 200 }, () => randomBeat());
  expect(new Set(beats.map((beat) => beat.interval)).size).toBe(5);
  for (const { lasts } of beats) {
    expect(lasts).toBeGreaterThanOrEqual(1_500);
    expect(lasts).toBeLessThan(6_500);
  }
});
