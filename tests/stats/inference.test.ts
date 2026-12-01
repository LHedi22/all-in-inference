import { describe as group, expect, it } from "vitest";
import { describe, tMeanInference, zPropInference, type Alt } from "@/lib/stats";
import fixture from "../fixtures/stats-crosscheck.json";

const DP4 = 4; // toBeCloseTo(x, 4) => |diff| < 0.5e-4

group("describe", () => {
  it("returns n, mean, sample sd (n-1) and se", () => {
    const d = describe([2, 4, 4, 4, 5, 5, 7, 9]);
    expect(d.n).toBe(8);
    expect(d.mean).toBe(5);
    expect(d.sd).toBeCloseTo(2.13809, 5); // sqrt(32/7)
    expect(d.se).toBeCloseTo(2.13809 / Math.sqrt(8), 5);
  });

  it("n = 1 has a mean but no sd / se", () => {
    const d = describe([3.5]);
    expect(d).toEqual({ n: 1, mean: 3.5, sd: null, se: null });
  });

  it("n = 0 has nothing", () => {
    expect(describe([])).toEqual({ n: 0, mean: null, sd: null, se: null });
  });

  it("constant data has sd = 0", () => {
    const d = describe([2, 2, 2]);
    expect(d.sd).toBe(0);
    expect(d.se).toBe(0);
  });

  it("rejects non-finite values", () => {
    expect(() => describe([1, Number.NaN])).toThrow();
  });
});

group("tMeanInference — worked examples", () => {
  it("Student's sleep data (R t.test, paired differences), two-sided", () => {
    // R: t = 4.0621, df = 9, p-value = 0.002833, 95% CI 0.7001142 2.4598858
    const r = tMeanInference([1.2, 2.4, 1.3, 1.3, 0.0, 1.0, 1.8, 0.8, 4.6, 1.4], {
      mu0: 0,
      alpha: 0.05,
      conf: 0.95,
      alt: "two-sided",
    });
    expect(r.n).toBe(10);
    expect(r.df).toBe(9);
    expect(r.mean).toBeCloseTo(1.58, DP4);
    expect(r.sd).toBeCloseTo(1.229995, DP4);
    expect(r.se).toBeCloseTo(0.388959, DP4);
    expect(r.tCrit).toBeCloseTo(2.262157, DP4);
    expect(r.ci![0]).toBeCloseTo(0.7001142, DP4);
    expect(r.ci![1]).toBeCloseTo(2.4598858, DP4);
    expect(r.tStat).toBeCloseTo(4.062128, DP4);
    expect(r.pValue).toBeCloseTo(0.002833, DP4);
    expect(r.reject).toBe(true);
  });

  // Expected values below: scipy.stats.ttest_1samp / t.ppf (scipy 1.17).
  it("one-sided greater: H0 mu = 5", () => {
    const r = tMeanInference([5.3, 4.9, 5.8, 6.1, 5.5, 5.0, 5.9, 6.2, 5.4, 5.7], {
      mu0: 5,
      alpha: 0.05,
      conf: 0.95,
      alt: "greater",
    });
    expect(r.mean).toBeCloseTo(5.58, DP4);
    expect(r.sd).toBeCloseTo(0.439191, DP4);
    expect(r.ci![0]).toBeCloseTo(5.265822, DP4);
    expect(r.ci![1]).toBeCloseTo(5.894178, DP4);
    expect(r.tStat).toBeCloseTo(4.176134, DP4);
    expect(r.pValue).toBeCloseTo(0.001195, DP4);
    expect(r.reject).toBe(true);
  });

  it("one-sided less with a 90% CI: fails to reject", () => {
    const r = tMeanInference([11.2, 9.8, 10.1, 9.5, 10.4, 9.1, 9.9, 9.6, 10.0, 9.3, 9.7, 9.4], {
      mu0: 10,
      alpha: 0.05,
      conf: 0.9,
      alt: "less",
    });
    expect(r.df).toBe(11);
    expect(r.tCrit).toBeCloseTo(1.795885, DP4);
    expect(r.ci![0]).toBeCloseTo(9.541458, DP4);
    expect(r.ci![1]).toBeCloseTo(10.125208, DP4);
    expect(r.tStat).toBeCloseTo(-1.025488, DP4);
    expect(r.pValue).toBeCloseTo(0.163578, DP4);
    expect(r.reject).toBe(false);
  });

  it("matches the scipy cross-check fixture", () => {
    const { xs, mu0, conf, alt, expected: e } = fixture.mean;
    const r = tMeanInference(xs, { mu0, alpha: 0.05, conf, alt: alt as Alt });
    expect(r.mean).toBeCloseTo(e.mean, DP4);
    expect(r.sd).toBeCloseTo(e.sd, DP4);
    expect(r.se).toBeCloseTo(e.se, DP4);
    expect(r.tCrit).toBeCloseTo(e.tCrit, DP4);
    expect(r.ci![0]).toBeCloseTo(e.ci[0], DP4);
    expect(r.ci![1]).toBeCloseTo(e.ci[1], DP4);
    expect(r.tStat).toBeCloseTo(e.tStat, DP4);
    expect(r.pValue!).toBeCloseTo(e.pValue, 8);
  });
});

group("tMeanInference — edge cases", () => {
  const opts = { mu0: 0, alpha: 0.05, conf: 0.95, alt: "greater" as const };

  it("n = 0 gives no inference", () => {
    const r = tMeanInference([], opts);
    expect(r.ci).toBeNull();
    expect(r.tStat).toBeNull();
    expect(r.pValue).toBeNull();
    expect(r.reject).toBeNull();
  });

  it("n = 1 gives no inference (df = 0)", () => {
    const r = tMeanInference([4], opts);
    expect(r.n).toBe(1);
    expect(r.mean).toBe(4);
    expect(r.df).toBeNull();
    expect(r.ci).toBeNull();
    expect(r.pValue).toBeNull();
    expect(r.checks.find((c) => c.id === "min-n")?.ok).toBe(false);
  });

  it("sd = 0: degenerate CI and no test (t undefined)", () => {
    for (const xs of [[3, 3, 3, 3], [0, 0, 0], [-2, -2]]) {
      const r = tMeanInference(xs, opts);
      expect(r.sd).toBe(0);
      expect(r.ci).toEqual([xs[0], xs[0]]);
      expect(r.tStat).toBeNull();
      expect(r.pValue).toBeNull();
      expect(r.reject).toBeNull();
      expect(r.checks.find((c) => c.id === "variance")?.ok).toBe(false);
    }
  });

  it("constant data that is not exact in floating point still has sd = 0", () => {
    const r = tMeanInference([0.1, 0.1, 0.1], { ...opts, mu0: 0.1, alt: "two-sided" });
    expect(r.mean).toBe(0.1);
    expect(r.sd).toBe(0);
    expect(r.tStat).toBeNull();
  });

  it("two-sided p-value is twice the one-sided tail", () => {
    const xs = [1, 2, 3, 4, 6];
    const g = tMeanInference(xs, { ...opts, mu0: 2 });
    const two = tMeanInference(xs, { ...opts, mu0: 2, alt: "two-sided" });
    const less = tMeanInference(xs, { ...opts, mu0: 2, alt: "less" });
    expect(two.pValue!).toBeCloseTo(2 * g.pValue!, 10);
    expect(g.pValue! + less.pValue!).toBeCloseTo(1, 10);
  });

  it("rejects invalid options", () => {
    expect(() => tMeanInference([1, 2], { ...opts, alpha: 0 })).toThrow();
    expect(() => tMeanInference([1, 2], { ...opts, conf: 1 })).toThrow();
  });
});

group("zPropInference — worked examples (expected values from scipy.stats 1.17; z test checked by hand)", () => {
  it("62 of 100, H0 p = 0.5 vs greater", () => {
    const r = zPropInference(62, 100, { p0: 0.5, alpha: 0.05, conf: 0.95, alt: "greater" });
    expect(r.pHat).toBe(0.62);
    expect(r.se).toBeCloseTo(0.048539, DP4);
    expect(r.zCrit).toBeCloseTo(1.959964, DP4);
    expect(r.ci![0]).toBeCloseTo(0.524866, DP4);
    expect(r.ci![1]).toBeCloseTo(0.715134, DP4);
    expect(r.zStat).toBeCloseTo(2.4, DP4);
    expect(r.pValue).toBeCloseTo(0.008198, DP4);
    expect(r.reject).toBe(true);
  });

  it("520 of 1000, two-sided: fails to reject", () => {
    const r = zPropInference(520, 1000, { p0: 0.5, alpha: 0.05, conf: 0.95, alt: "two-sided" });
    expect(r.ci![0]).toBeCloseTo(0.489035, DP4);
    expect(r.ci![1]).toBeCloseTo(0.550965, DP4);
    expect(r.zStat).toBeCloseTo(1.264911, DP4);
    expect(r.pValue).toBeCloseTo(0.205903, DP4);
    expect(r.reject).toBe(false);
  });

  it("18 of 60, H0 p = 0.4 vs less, 99% CI", () => {
    const r = zPropInference(18, 60, { p0: 0.4, alpha: 0.05, conf: 0.99, alt: "less" });
    expect(r.zCrit).toBeCloseTo(2.575829, DP4);
    expect(r.ci![0]).toBeCloseTo(0.147612, DP4);
    expect(r.ci![1]).toBeCloseTo(0.452388, DP4);
    expect(r.zStat).toBeCloseTo(-1.581139, DP4);
    expect(r.pValue).toBeCloseTo(0.056923, DP4);
    expect(r.reject).toBe(false);
  });

  it("matches the scipy cross-check fixture", () => {
    const { successes, n, p0, conf, alt, expected: e } = fixture.proportion;
    const r = zPropInference(successes, n, { p0, alpha: 0.05, conf, alt: alt as Alt });
    expect(r.pHat).toBeCloseTo(e.pHat, DP4);
    expect(r.se).toBeCloseTo(e.se, DP4);
    expect(r.ci![0]).toBeCloseTo(e.ci[0], DP4);
    expect(r.ci![1]).toBeCloseTo(e.ci[1], DP4);
    expect(r.zStat).toBeCloseTo(e.zStat, DP4);
    expect(r.pValue).toBeCloseTo(e.pValue, DP4);
  });
});

group("zPropInference — edge cases", () => {
  const opts = { p0: 0.5, alpha: 0.05, conf: 0.95, alt: "greater" as const };

  it("n = 0 gives no inference", () => {
    const r = zPropInference(0, 0, opts);
    expect(r.pHat).toBeNull();
    expect(r.ci).toBeNull();
    expect(r.pValue).toBeNull();
  });

  it("p-hat = 0: zero-width Wald CI, success/failure check fails", () => {
    const r = zPropInference(0, 20, opts);
    expect(r.pHat).toBe(0);
    expect(r.se).toBe(0);
    expect(r.ci).toEqual([0, 0]);
    expect(r.zStat).toBeCloseTo(-4.472136, DP4); // test SE uses p0, so z is still defined
    expect(r.reject).toBe(false);
    expect(r.checks.find((c) => c.id === "ci-success-failure")?.ok).toBe(false);
  });

  it("p-hat = 1: zero-width CI, rejects H0 vs greater", () => {
    const r = zPropInference(20, 20, opts);
    expect(r.ci).toEqual([1, 1]);
    expect(r.reject).toBe(true);
  });

  it("validates counts and p0", () => {
    expect(() => zPropInference(5, 3, opts)).toThrow();
    expect(() => zPropInference(-1, 3, opts)).toThrow();
    expect(() => zPropInference(1.5, 3, opts)).toThrow();
    expect(() => zPropInference(1, 3, { ...opts, p0: 1 })).toThrow();
  });
});
