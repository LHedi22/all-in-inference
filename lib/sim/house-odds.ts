import { monteCarloEquity, type Card } from "../poker";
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
  /** Monte Carlo estimate of P(win) + ½·P(tie). */
  equity: number;
  se: number;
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
    // same SE as monteCarloEquity: sample SD of the 1 / ½ / 0 outcomes over √n
    const ss = wins * (1 - m) ** 2 + ties * (0.5 - m) ** 2 + losses * m ** 2;
    const se = Math.sqrt(ss / (done - 1) / done);
    const point = { trials: done, equity: m, se, lo: Math.max(0, m - z * se), hi: Math.min(1, m + z * se) };
    points.push(point);
    controls.onProgress?.(point);
  }
  return { points };
}
