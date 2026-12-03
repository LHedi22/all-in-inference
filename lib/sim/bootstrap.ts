import { randomInt, type Rng } from "../random";
import { assertFiniteValues, assertInt } from "./validate";

/** `size` draws with replacement from `xs`. */
export function bootstrapSample(xs: readonly number[], size: number, rng: Rng): number[] {
  assertFiniteValues("xs", xs);
  assertInt("size", size, 1);
  return Array.from({ length: size }, () => xs[randomInt(xs.length, rng)]);
}

/** Means of `b` bootstrap resamples, each the same size as `xs`. */
export function bootstrapMeans(xs: readonly number[], b: number, rng: Rng): number[] {
  assertInt("b", b, 1);
  const out = new Array<number>(b);
  for (let k = 0; k < b; k++) {
    const s = bootstrapSample(xs, xs.length, rng);
    out[k] = s.reduce((a, x) => a + x, 0) / s.length;
  }
  return out;
}
