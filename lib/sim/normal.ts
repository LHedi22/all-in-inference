import type { Rng } from "../random";

/**
 * Normal draws (Box–Muller) from a seeded uniform RNG. Returns a generator: call it for each draw.
 * The second value of each Box–Muller pair is kept for the next call.
 */
export function normal(rng: Rng, mean = 0, sd = 1): () => number {
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const z = spare;
      spare = null;
      return mean + sd * z;
    }
    let u = 0;
    while (u === 0) u = rng(); // log(0) guard
    const v = rng();
    const r = Math.sqrt(-2 * Math.log(u));
    spare = r * Math.sin(2 * Math.PI * v);
    return mean + sd * r * Math.cos(2 * Math.PI * v);
  };
}
