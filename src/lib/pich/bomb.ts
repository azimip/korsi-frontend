/** Somewhere between 10 and 60 seconds. */
export const randomFuse = (random = Math.random) =>
  10_000 + Math.floor(random() * 50_000);

const SPEEDS = [1_000, 700, 450, 280, 160];

/**
 * A stretch of ticking at one speed. It is deliberately unrelated to the time
 * left on the fuse: fast ticking can be a false alarm, slow ticking is not safe.
 */
export const randomBeat = (random = Math.random) => ({
  interval: SPEEDS[Math.floor(random() * SPEEDS.length)],
  lasts: 1_500 + Math.floor(random() * 5_000),
});
