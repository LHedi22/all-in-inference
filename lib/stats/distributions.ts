import { jStat } from "jstat";
import type { Alt } from "./types";

/** Two-sided critical value t* with P(|T| ≤ t*) = conf. */
export function tCritical(conf: number, df: number): number {
  return jStat.studentt.inv(1 - (1 - conf) / 2, df);
}

/** Two-sided critical value z* with P(|Z| ≤ z*) = conf. */
export function zCritical(conf: number): number {
  return jStat.normal.inv(1 - (1 - conf) / 2, 0, 1);
}

export function tCdf(t: number, df: number): number {
  if (t === Infinity) return 1;
  if (t === -Infinity) return 0;
  return jStat.studentt.cdf(t, df);
}

export function zCdf(z: number): number {
  if (z === Infinity) return 1;
  if (z === -Infinity) return 0;
  return jStat.normal.cdf(z, 0, 1);
}

/** Upper tail P(X ≥ x) computed as the lower tail at −x (symmetric distributions) to avoid 1 − cdf cancellation. */
function upper(x: number, cdf: (x: number) => number): number {
  return cdf(-x);
}

/** p-value for a statistic from a symmetric distribution, given its CDF and the alternative. */
export function pValueFrom(stat: number, cdf: (x: number) => number, alt: Alt): number {
  switch (alt) {
    case "greater":
      return upper(stat, cdf);
    case "less":
      return cdf(stat);
    case "two-sided":
      return Math.min(1, 2 * upper(Math.abs(stat), cdf));
  }
}
