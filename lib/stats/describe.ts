import { assertFinite } from "./validate";

export interface Description {
  n: number;
  mean: number | null;
  /** Sample standard deviation with n − 1 in the denominator; null when n < 2. */
  sd: number | null;
  /** Standard error s/√n; null when n < 2. */
  se: number | null;
}

export function describe(xs: readonly number[]): Description {
  xs.forEach((x, i) => assertFinite(`xs[${i}]`, x));
  const n = xs.length;
  if (n === 0) return { n, mean: null, sd: null, se: null };
  const mean = xs.reduce((a, b) => a + b, 0) / n;
  if (n === 1) return { n, mean, sd: null, se: null };
  // Constant data: report exactly 0 (and the exact value as the mean) rather than float noise.
  if (xs.every((x) => x === xs[0])) return { n, mean: xs[0], sd: 0, se: 0 };
  const ss = xs.reduce((a, x) => a + (x - mean) ** 2, 0);
  const sd = Math.sqrt(ss / (n - 1));
  return { n, mean, sd, se: sd / Math.sqrt(n) };
}
