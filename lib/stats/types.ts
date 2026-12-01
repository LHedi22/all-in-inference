export type Alt = "greater" | "less" | "two-sided";

export interface Check {
  /** Stable identifier, e.g. "sample-size". */
  id: string;
  /** Short label for an assumption "bulb". */
  label: string;
  ok: boolean;
  /** One plain-language sentence explaining the result. */
  detail: string;
}

export interface TMeanOptions {
  mu0: number;
  /** Significance level of the test, 0 < alpha < 1. */
  alpha: number;
  /** Confidence level of the two-sided interval, 0 < conf < 1. */
  conf: number;
  alt: Alt;
}

export interface ZPropOptions {
  p0: number;
  alpha: number;
  conf: number;
  alt: Alt;
}

export interface TMeanResult {
  kind: "t-mean";
  options: TMeanOptions;
  n: number;
  mean: number | null;
  sd: number | null;
  se: number | null;
  df: number | null;
  tCrit: number | null;
  ci: [number, number] | null;
  /** ±Infinity when sd = 0 and mean ≠ μ₀; null when undefined. */
  tStat: number | null;
  pValue: number | null;
  reject: boolean | null;
  checks: Check[];
}

export interface ZPropResult {
  kind: "z-prop";
  options: ZPropOptions;
  n: number;
  successes: number;
  pHat: number | null;
  /** Wald standard error √(p̂(1−p̂)/n), used for the interval. */
  se: number | null;
  zCrit: number;
  ci: [number, number] | null;
  zStat: number | null;
  pValue: number | null;
  reject: boolean | null;
  checks: Check[];
}
