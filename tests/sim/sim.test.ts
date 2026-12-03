import { describe as group, expect, it } from "vitest";
import { describe, tCritical, tMeanInference } from "@/lib/stats";
import { mulberry32 } from "@/lib/random";
import { HAND_FILES } from "@/lib/game";
import { equitySe, monteCarloEquity, parseCards } from "@/lib/poker";
import {
  bootstrapMeans,
  bootstrapSample,
  checkpointsUpTo,
  coverageRun,
  falseAlarmRun,
  houseOddsRun,
  normal,
  rejectionCurve,
} from "@/lib/sim";

/** k standard errors of a proportion estimated from `reps` draws. */
const tol = (p: number, reps: number, k = 4) => k * Math.sqrt((p * (1 - p)) / reps);

group("normal", () => {
  it("is seeded, and has mean ≈ 0 and SD ≈ 1", () => {
    const a = Array.from({ length: 20_000 }, normal(mulberry32(1)));
    const b = Array.from({ length: 5 }, normal(mulberry32(1)));
    expect(a.slice(0, 5)).toEqual(b);
    const d = describe(a);
    expect(Math.abs(d.mean!)).toBeLessThan(4 / Math.sqrt(20_000));
    expect(Math.abs(d.sd! - 1)).toBeLessThan(0.02);
    // the Box–Muller spare must be the independent sine partner, not a repeat
    expect(a[0]).not.toBe(a[1]);
    const xs = a.filter((_, i) => i % 2 === 0);
    const ys = a.filter((_, i) => i % 2 === 1);
    const mx = describe(xs).mean!;
    const my = describe(ys).mean!;
    const cov = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / (xs.length - 1);
    const r = cov / (describe(xs).sd! * describe(ys).sd!);
    expect(Math.abs(r)).toBeLessThan(4 / Math.sqrt(xs.length));
    // about 95% within ±1.96
    const inside = a.filter((x) => Math.abs(x) < 1.959964).length / a.length;
    expect(Math.abs(inside - 0.95)).toBeLessThan(tol(0.95, a.length));
  });

  it("scales by mean and SD", () => {
    const d = describe(Array.from({ length: 20_000 }, normal(mulberry32(2), 5, 10)));
    expect(d.mean!).toBeCloseTo(5, 0);
    expect(d.sd!).toBeGreaterThan(9.8);
    expect(d.sd!).toBeLessThan(10.2);
  });
});

group("bootstrap", () => {
  it("draws with replacement from the data only", () => {
    const xs = [1, 2, 3];
    const s = bootstrapSample(xs, 1000, mulberry32(3));
    expect(s).toHaveLength(1000);
    expect(new Set(s)).toEqual(new Set(xs));
    // each value ≈ 1/3 of the draws
    for (const x of xs) expect(Math.abs(s.filter((v) => v === x).length / 1000 - 1 / 3)).toBeLessThan(tol(1 / 3, 1000));
  });

  it("bootstrap means centre on the sample mean with spread ≈ s/√n", () => {
    const xs = Array.from({ length: 40 }, normal(mulberry32(4), 3, 8));
    const d = describe(xs);
    const means = bootstrapMeans(xs, 4000, mulberry32(5));
    const m = describe(means);
    expect(means).toHaveLength(4000);
    expect(Math.abs(m.mean! - d.mean!)).toBeLessThan(0.1);
    // plug-in bootstrap SE is s·√((n−1)/n)/√n
    expect(m.sd! / (d.se! * Math.sqrt(39 / 40))).toBeGreaterThan(0.93);
    expect(m.sd! / (d.se! * Math.sqrt(39 / 40))).toBeLessThan(1.07);
  });

  it("rejects empty data and bad sizes", () => {
    expect(() => bootstrapSample([], 3, mulberry32(1))).toThrow();
    expect(() => bootstrapSample([1], 0, mulberry32(1))).toThrow();
    expect(() => bootstrapMeans([1, 2], 0, mulberry32(1))).toThrow();
  });
});

group("coverageRun", () => {
  it("each interval is exactly the t interval of its sample", () => {
    const run = coverageRun({ n: 12, conf: 0.9, reps: 3, population: { kind: "normal", mu: 0, sigma: 10 } }, mulberry32(6), {
      keepSamples: true,
    });
    for (const iv of run.intervals) {
      const r = tMeanInference(iv.sample!, { mu0: 0, alpha: 0.05, conf: 0.9, alt: "two-sided" });
      expect(iv.lo).toBeCloseTo(r.ci![0], 10);
      expect(iv.hi).toBeCloseTo(r.ci![1], 10);
      expect(iv.mean).toBeCloseTo(r.mean!, 10);
      expect(iv.hit).toBe(iv.lo <= 0 && 0 <= iv.hi);
    }
    expect(run.trueMean).toBe(0);
  });

  it.each([0.8, 0.95, 0.99])("normal data: coverage ≈ %s over many runs", (conf) => {
    const reps = 4000;
    const run = coverageRun({ n: 10, conf, reps, population: { kind: "normal", mu: 4, sigma: 10 } }, mulberry32(7));
    expect(run.reps).toBe(reps);
    expect(run.hits).toBe(run.intervals.filter((i) => i.hit).length);
    expect(Math.abs(run.rate - conf)).toBeLessThan(tol(conf, reps));
  });

  it("resampling the class: the true mean is the class mean", () => {
    const values = [-10, -2, 0, 3, 5, 8, 12, 20];
    const run = coverageRun({ n: 30, conf: 0.95, reps: 2000, population: { kind: "resample", values } }, mulberry32(8));
    expect(run.trueMean).toBeCloseTo(describe(values).mean!, 12);
    // sanity bound only (≈ 6 SE): coverage is not exactly nominal for a lumpy 8-point population
    expect(Math.abs(run.rate - 0.95)).toBeLessThan(0.03);
  });

  it("is reproducible from the seed and reports progress up to reps", () => {
    const opts = { n: 5, conf: 0.95, reps: 250, population: { kind: "normal", mu: 0, sigma: 1 } } as const;
    const seen: number[] = [];
    const a = coverageRun(opts, mulberry32(9), { chunk: 100, onProgress: (p) => seen.push(p.done) });
    const b = coverageRun(opts, mulberry32(9));
    expect(a).toEqual(b);
    expect(seen).toEqual([100, 200, 250]);
  });

  it("validates its options", () => {
    const pop = { kind: "normal", mu: 0, sigma: 1 } as const;
    expect(() => coverageRun({ n: 1, conf: 0.95, reps: 10, population: pop }, mulberry32(1))).toThrow();
    expect(() => coverageRun({ n: 5, conf: 1, reps: 10, population: pop }, mulberry32(1))).toThrow();
    expect(() => coverageRun({ n: 5, conf: 0.95, reps: 0, population: pop }, mulberry32(1))).toThrow();
    expect(() => coverageRun({ n: 5, conf: 0.95, reps: 10, population: { kind: "normal", mu: 0, sigma: 0 } }, mulberry32(1))).toThrow();
    expect(() => coverageRun({ n: 5, conf: 0.95, reps: 10, population: { kind: "resample", values: [] } }, mulberry32(1))).toThrow();
    expect(() => coverageRun({ n: 5, conf: 0.95, reps: 10, population: { kind: "resample", values: [1, Number.NaN] } }, mulberry32(1))).toThrow();
  });

  it("uses the same critical value as lib/stats", () => {
    const run = coverageRun({ n: 8, conf: 0.95, reps: 1, population: { kind: "normal", mu: 0, sigma: 1 } }, mulberry32(10));
    expect(run.tCrit).toBe(tCritical(0.95, 7));
  });
});

group("falseAlarmRun", () => {
  it.each([0.01, 0.05, 0.1])("calibrated players: rejection rate ≈ α = %s", (alpha) => {
    const reps = 4000;
    const run = falseAlarmRun({ n: 15, sigma: 10, mu0: 0, alpha, reps }, mulberry32(11));
    expect(run.rejections).toBe(run.pValues.filter((p) => p <= alpha).length);
    expect(Math.abs(run.rate - alpha)).toBeLessThan(tol(alpha, reps));
  });

  it("each p-value is the one-sided t test of a calibrated sample", () => {
    const run = falseAlarmRun({ n: 6, sigma: 3, mu0: 2, alpha: 0.05, reps: 3 }, mulberry32(12), { keepSamples: true });
    run.samples!.forEach((xs, k) => {
      const r = tMeanInference(xs, { mu0: 2, alpha: 0.05, conf: 0.95, alt: "greater" });
      expect(run.pValues[k]).toBeCloseTo(r.pValue!, 12);
    });
  });

  it("p-values are uniform under H₀", () => {
    const run = falseAlarmRun({ n: 20, sigma: 10, mu0: 0, alpha: 0.05, reps: 5000 }, mulberry32(13));
    for (let k = 1; k < 10; k++) {
      const q = k / 10;
      const frac = run.pValues.filter((p) => p <= q).length / run.pValues.length;
      expect(Math.abs(frac - q)).toBeLessThan(tol(q, 5000));
    }
  });

  it("rejectionCurve gives the share of p-values at or below each α, non-decreasing", () => {
    expect(rejectionCurve([0.01, 0.04, 0.05, 0.3, 0.9], [0.01, 0.05, 0.1, 1])).toEqual([
      { alpha: 0.01, rate: 0.2 },
      { alpha: 0.05, rate: 0.6 },
      { alpha: 0.1, rate: 0.6 },
      { alpha: 1, rate: 1 },
    ]);
    expect(rejectionCurve([], [0.05])).toEqual([{ alpha: 0.05, rate: 0 }]);
  });

  it("is reproducible, reports progress, and validates", () => {
    const opts = { n: 5, sigma: 1, mu0: 0, alpha: 0.05, reps: 150 };
    const seen: number[] = [];
    expect(falseAlarmRun(opts, mulberry32(14), { chunk: 100, onProgress: (p) => seen.push(p.done) })).toEqual(
      falseAlarmRun(opts, mulberry32(14)),
    );
    expect(seen).toEqual([100, 150]);
    expect(() => falseAlarmRun({ ...opts, n: 1 }, mulberry32(1))).toThrow();
    expect(() => falseAlarmRun({ ...opts, alpha: 0 }, mulberry32(1))).toThrow();
    expect(() => falseAlarmRun({ ...opts, sigma: -1 }, mulberry32(1))).toThrow();
    expect(() => falseAlarmRun({ ...opts, mu0: Number.NaN }, mulberry32(1))).toThrow();
  });
});

group("houseOddsRun", () => {
  const spot = HAND_FILES.v1.spots[0]; // turn spot, exact equity known
  const hero = parseCards(spot.hero);
  const board = parseCards(spot.board);

  it("checkpointsUpTo: roughly log-spaced, ends at the total", () => {
    expect(checkpointsUpTo(1000)).toEqual([10, 20, 50, 100, 200, 500, 1000]);
    expect(checkpointsUpTo(1500)).toEqual([10, 20, 50, 100, 200, 500, 1000, 1500]);
    expect(checkpointsUpTo(10)).toEqual([10]);
  });

  it("matches lib/poker monteCarloEquity on a single batch", () => {
    // 10 trials = one checkpoint = one batch, so both consume the RNG identically
    const run = houseOddsRun({ hero, board, trials: 10, conf: 0.95 }, mulberry32(15));
    const mc = monteCarloEquity(hero, board, 10, mulberry32(15), 0.95);
    const last = run.points.at(-1)!;
    expect(run.points).toHaveLength(1);
    expect(last.trials).toBe(10);
    expect(last.se).toBeCloseTo(mc.se, 12);
    expect(last.equity).toBeCloseTo(mc.equity, 12);
    expect(last.lo).toBeCloseTo(mc.ci[0], 12);
    expect(last.hi).toBeCloseTo(mc.ci[1], 12);
  });

  it("converges to the exact equity: the CI narrows and covers it", () => {
    const run = houseOddsRun({ hero, board, trials: 40_000, conf: 0.95 }, mulberry32(16));
    const widths = run.points.map((p) => p.hi - p.lo);
    for (let k = 3; k < widths.length; k++) expect(widths[k]).toBeLessThan(widths[k - 1]);
    const last = run.points.at(-1)!;
    expect(last.trials).toBe(40_000);
    expect(Math.abs(last.equity - spot.trueEquity)).toBeLessThan(4 * last.se);
    // width ~ 1/√trials: 80× the trials → √(1/80) ≈ 0.112 of the width
    const at500 = run.points.find((p) => p.trials === 500)!;
    expect((last.hi - last.lo) / (at500.hi - at500.lo)).toBeLessThan(0.13);
  });

  it("pools counts across many small batches: se and margin follow the pooled formula", () => {
    const run = houseOddsRun({ hero, board, trials: 100, conf: 0.95 }, mulberry32(18), { batch: 7 });
    for (const p of run.points) {
      expect(p.wins + p.ties + p.losses).toBe(p.trials);
      expect(p.se).toBeCloseTo(equitySe(p.wins, p.ties, p.losses), 12);
      expect(p.margin).toBeCloseTo(1.959964 * p.se, 5);
    }
  });

  it("margin is z·se even where the CI is clamped at 0 or 1", () => {
    // a near-certain spot: early checkpoints often clamp at 100%
    const run = houseOddsRun({ hero, board, trials: 20, conf: 0.95 }, mulberry32(19));
    for (const p of run.points) {
      expect(p.hi).toBeLessThanOrEqual(1);
      expect(p.margin).toBeGreaterThanOrEqual((p.hi - p.lo) / 2 - 1e-12);
    }
  });

  it("is reproducible, streams progress, and validates", () => {
    const seen: number[] = [];
    const a = houseOddsRun({ hero, board, trials: 300, conf: 0.95 }, mulberry32(17), { onProgress: (p) => seen.push(p.trials) });
    expect(a).toEqual(houseOddsRun({ hero, board, trials: 300, conf: 0.95 }, mulberry32(17)));
    expect(seen).toEqual(a.points.map((p) => p.trials));
    expect(() => houseOddsRun({ hero, board, trials: 5, conf: 0.95 }, mulberry32(1))).toThrow();
    expect(() => houseOddsRun({ hero, board, trials: 100, conf: 1.2 }, mulberry32(1))).toThrow();
  });
});
