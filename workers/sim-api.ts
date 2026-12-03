import { parseCards } from "../lib/poker";
import { mulberry32 } from "../lib/random";
import {
  coverageRun,
  falseAlarmRun,
  houseOddsRun,
  rejectionCurve,
  type CoverageOptions,
  type FalseAlarmOptions,
  type HouseOddsPoint,
  type Interval,
} from "../lib/sim";

/** Intervals drawn on the coverage ladder. */
export const LADDER_SIZE = 100;
/** p-value histogram: 100 bins of width 0.01, so any α on a 0.01 step falls on a bin edge. */
export const P_BINS = 100;
/** α values for the rejection-rate curve: 0.005, 0.010, …, 0.200. */
export const CURVE_ALPHAS = Array.from({ length: 40 }, (_, k) => Number(((k + 1) * 0.005).toFixed(3)));

export interface RunProgress {
  done: number;
  total: number;
  /** Captures (coverage) or rejections (false alarms) so far. */
  count: number;
}

export interface CoverageSummary {
  trueMean: number;
  reps: number;
  hits: number;
  rate: number;
  /** The first LADDER_SIZE intervals, for the ladder. */
  ladder: Interval[];
}

export interface FalseAlarmSummary {
  reps: number;
  rejections: number;
  rate: number;
  /** Counts of p-values in [k/100, (k+1)/100), the last bin including 1. */
  pBins: number[];
  curve: { alpha: number; rate: number }[];
}

export interface HouseOddsSpec {
  hero: string[];
  board: string[];
  trials: number;
  conf: number;
}

/** How often progress is reported: about 50 updates per run. */
const chunkFor = (reps: number) => Math.max(1, Math.ceil(reps / 50));

/** Everything the lab worker can run. Plain functions (testable without a Worker); seeded per run. */
export const simApi = {
  coverage(opts: CoverageOptions, seed: number, onProgress?: (p: RunProgress) => void): CoverageSummary {
    const r = coverageRun(opts, mulberry32(seed), {
      chunk: chunkFor(opts.reps),
      onProgress: onProgress && ((p) => onProgress({ done: p.done, total: opts.reps, count: p.hits })),
    });
    return { trueMean: r.trueMean, reps: r.reps, hits: r.hits, rate: r.rate, ladder: r.intervals.slice(0, LADDER_SIZE) };
  },

  falseAlarms(opts: FalseAlarmOptions, seed: number, onProgress?: (p: RunProgress) => void): FalseAlarmSummary {
    const r = falseAlarmRun(opts, mulberry32(seed), {
      chunk: chunkFor(opts.reps),
      onProgress: onProgress && ((p) => onProgress({ done: p.done, total: opts.reps, count: p.rejections })),
    });
    const pBins = new Array<number>(P_BINS).fill(0);
    for (const p of r.pValues) pBins[Math.min(P_BINS - 1, Math.floor(p * P_BINS))]++;
    return { reps: opts.reps, rejections: r.rejections, rate: r.rate, pBins, curve: rejectionCurve(r.pValues, CURVE_ALPHAS) };
  },

  houseOdds(spec: HouseOddsSpec, seed: number, onProgress?: (p: HouseOddsPoint) => void): HouseOddsPoint[] {
    const { points } = houseOddsRun(
      { hero: parseCards(spec.hero), board: parseCards(spec.board), trials: spec.trials, conf: spec.conf },
      mulberry32(seed),
      { onProgress },
    );
    return points;
  },
};

export type SimApi = typeof simApi;
