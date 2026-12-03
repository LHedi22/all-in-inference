import { describe } from "../stats";
import { pValueFrom, tCdf } from "../stats/distributions";
import type { Rng } from "../random";
import type { RunControls } from "./coverage";
import { normal } from "./normal";
import { assertInt, assertOpenUnit, assertPositive } from "./validate";

export interface FalseAlarmOptions {
  /** Players per simulated class. */
  n: number;
  /** Spread of individual errors (pp). */
  sigma: number;
  /** H₀ value; the simulated players are exactly calibrated: their true mean error is μ₀. */
  mu0: number;
  alpha: number;
  reps: number;
}

export interface FalseAlarmProgress {
  done: number;
  rejections: number;
  /** p-values added since the previous progress call. */
  latest: number[];
}

export interface FalseAlarmResult {
  pValues: number[];
  rejections: number;
  /** Share of tests that rejected H₀ although H₀ is true: the Type I error rate. */
  rate: number;
  samples?: number[][];
}

/**
 * Type I error: simulate classes of perfectly calibrated players (H₀ true) and run the one-sided
 * t test H₁: μ > μ₀ on each. The share of rejections should be close to α.
 */
export function falseAlarmRun(opts: FalseAlarmOptions, rng: Rng, controls: RunControls<FalseAlarmProgress> = {}): FalseAlarmResult {
  const { n, sigma, mu0, alpha, reps } = opts;
  assertInt("n", n, 2);
  assertPositive("sigma", sigma);
  assertOpenUnit("alpha", alpha);
  assertInt("reps", reps, 1);
  if (!Number.isFinite(mu0)) throw new Error("mu0 must be a finite number");
  const draw = normal(rng, mu0, sigma);
  const cdf = (x: number) => tCdf(x, n - 1);
  const chunk = controls.chunk ?? 500;
  const pValues: number[] = [];
  const samples: number[][] = [];
  let rejections = 0;
  let reported = 0;
  for (let k = 0; k < reps; k++) {
    const xs = Array.from({ length: n }, draw);
    const d = describe(xs);
    const t = ((d.mean as number) - mu0) / (d.se as number);
    const p = pValueFrom(t, cdf, "greater");
    pValues.push(p);
    if (controls.keepSamples) samples.push(xs);
    if (p <= alpha) rejections++;
    if (controls.onProgress && ((k + 1) % chunk === 0 || k + 1 === reps)) {
      controls.onProgress({ done: k + 1, rejections, latest: pValues.slice(reported) });
      reported = k + 1;
    }
  }
  return { pValues, rejections, rate: rejections / reps, ...(controls.keepSamples ? { samples } : {}) };
}

/** For each α, the share of p-values at or below it (the rejection rate if the test were run at that α). */
export function rejectionCurve(pValues: readonly number[], alphas: readonly number[]): { alpha: number; rate: number }[] {
  return alphas.map((alpha) => ({
    alpha,
    rate: pValues.length === 0 ? 0 : pValues.filter((p) => p <= alpha).length / pValues.length,
  }));
}
