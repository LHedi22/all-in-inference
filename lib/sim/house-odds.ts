import { equitySe, monteCarloEquity, type Card } from "../poker";
import { zCritical } from "../stats";
import type { Rng } from "../random";
import { assertInt, assertOpenUnit } from "./validate";

export interface HouseOddsOptions {
  hero: readonly Card[];
  board: readonly Card[];
  trials: number;
  conf: number;
}

export interface HouseOddsPoint {
  trials: number;
  wins: number;
  ties: number;
  losses: number;
  /** Monte Carlo estimate of P(win) + ½·P(tie). */
  equity: number;
  se: number;
  /** z*·se, before the interval is clamped to [0, 1]. */
  margin: number;
  lo: number;
  hi: number;
}

export interface HouseOddsResult {
  points: HouseOddsPoint[];
}

/** 10, 20, 50, 100, 200, 500, … up to `total` (always ending at `total`). */
export function checkpointsUpTo(total: number): number[] {
  const out: number[] = [];
  for (let scale = 10; scale < total; scale *= 10) {
    for (const m of [1, 2, 5]) {
      const c = m * scale;
      if (c < total && total - c >= 10) out.push(c);
    }
  }
  out.push(total);
  return out;
}

/**
 * "Where the true odds come from": deal the spot out many times against a random hand and watch
 * the estimate and its confidence interval close in on the exact equity. Uses lib/poker's
 * monteCarloEquity in batches and pools the win/tie/loss counts.
 */
export function houseOddsRun(
  opts: HouseOddsOptions,
  rng: Rng,
  controls: { batch?: number; onProgress?: (p: HouseOddsPoint) => void } = {},
): HouseOddsResult {
  const { hero, board, trials, conf } = opts;
  assertInt("trials", trials, 10);
  assertOpenUnit("conf", conf);
  const batch = controls.batch ?? 5000;
  const z = zCritical(conf);
  let wins = 0;
  let ties = 0;
  let losses = 0;
  let done = 0;
  const points: HouseOddsPoint[] = [];
  for (const target of checkpointsUpTo(trials)) {
    while (done < target) {
      let k = Math.min(batch, target - done);
      if (target - done - k < 2) k = target - done; // monteCarloEquity needs ≥ 2 trials per call
      const r = monteCarloEquity(hero, board, k, rng, conf);
      wins += r.wins;
      ties += r.ties;
      losses += r.losses;
      done += k;
    }
    const m = (wins + ties / 2) / done;
    const se = equitySe(wins, ties, losses); // pooled counts, same formula as monteCarloEquity
    const margin = z * se;
    const point = { trials: done, wins, ties, losses, equity: m, se, margin, lo: Math.max(0, m - margin), hi: Math.min(1, m + margin) };
    points.push(point);
    controls.onProgress?.(point);
  }
  return { points };
}
