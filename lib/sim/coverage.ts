import { describe, tCritical } from "../stats";
import { randomInt, type Rng } from "../random";
import { normal } from "./normal";
import { assertFiniteValues, assertInt, assertOpenUnit, assertPositive } from "./validate";

/** Where the samples come from: a normal population, or resampling the class's own errors. */
export type Population = { kind: "normal"; mu: number; sigma: number } | { kind: "resample"; values: readonly number[] };

export interface CoverageOptions {
  /** Sample size of each simulated class. */
  n: number;
  conf: number;
  reps: number;
  population: Population;
}

export interface Interval {
  lo: number;
  hi: number;
  mean: number;
  /** Did the interval capture the true mean? */
  hit: boolean;
  sample?: number[];
}

export interface CoverageProgress {
  done: number;
  hits: number;
  /** Intervals added since the previous progress call. */
  latest: Interval[];
}

export interface CoverageResult {
  trueMean: number;
  tCrit: number;
  intervals: Interval[];
  hits: number;
  reps: number;
  /** Share of intervals that captured the true mean. */
  rate: number;
}

export interface RunControls<P> {
  /** Progress is reported every `chunk` repetitions and at the end. */
  chunk?: number;
  onProgress?: (p: P) => void;
  /** Keep each simulated sample (tests only: memory). */
  keepSamples?: boolean;
}

/**
 * CI coverage: draw `reps` samples of size n, build the t interval x̄ ± t*·s/√n for each, and count
 * how many capture the true mean. With normal data the long-run share is exactly `conf`.
 */
export function coverageRun(opts: CoverageOptions, rng: Rng, controls: RunControls<CoverageProgress> = {}): CoverageResult {
  const { n, conf, reps, population } = opts;
  assertInt("n", n, 2);
  assertOpenUnit("conf", conf);
  assertInt("reps", reps, 1);
  let draw: () => number;
  let trueMean: number;
  if (population.kind === "normal") {
    assertPositive("sigma", population.sigma);
    draw = normal(rng, population.mu, population.sigma);
    trueMean = population.mu;
  } else {
    const values = population.values;
    assertFiniteValues("values", values);
    draw = () => values[randomInt(values.length, rng)];
    trueMean = values.reduce((a, x) => a + x, 0) / values.length;
  }
  const tCrit = tCritical(conf, n - 1);
  const chunk = controls.chunk ?? 500;
  const intervals: Interval[] = [];
  let hits = 0;
  let reported = 0;
  for (let k = 0; k < reps; k++) {
    const xs = Array.from({ length: n }, draw);
    const d = describe(xs);
    const mean = d.mean as number;
    const half = tCrit * (d.se as number);
    const iv: Interval = { lo: mean - half, hi: mean + half, mean, hit: false };
    iv.hit = iv.lo <= trueMean && trueMean <= iv.hi;
    if (controls.keepSamples) iv.sample = xs;
    if (iv.hit) hits++;
    intervals.push(iv);
    if (controls.onProgress && ((k + 1) % chunk === 0 || k + 1 === reps)) {
      controls.onProgress({ done: k + 1, hits, latest: intervals.slice(reported) });
      reported = k + 1;
    }
  }
  return { trueMean, tCrit, intervals, hits, reps, rate: hits / reps };
}
