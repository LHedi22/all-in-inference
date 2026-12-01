import { meanChecks } from "./checks";
import { describe } from "./describe";
import { pValueFrom, tCdf, tCritical } from "./distributions";
import type { TMeanOptions, TMeanResult } from "./types";
import { assertFinite, assertLevel } from "./validate";

/**
 * One-sample t inference for a mean with σ unknown.
 * CI: x̄ ± t*(conf, n−1) · s/√n.  Test: t = (x̄ − μ₀)/(s/√n) on n − 1 df.
 */
export function tMeanInference(xs: readonly number[], options: TMeanOptions): TMeanResult {
  assertFinite("mu0", options.mu0);
  assertLevel("alpha", options.alpha);
  assertLevel("conf", options.conf);
  const { n, mean, sd, se } = describe(xs);
  const checks = meanChecks(xs);
  if (mean === null || sd === null || se === null) {
    return {
      kind: "t-mean",
      options,
      n,
      mean,
      sd,
      se,
      df: null,
      tCrit: null,
      ci: null,
      tStat: null,
      pValue: null,
      reject: null,
      checks,
    };
  }
  const df = n - 1;
  const tCrit = tCritical(options.conf, df);
  const ci: [number, number] = [mean - tCrit * se, mean + tCrit * se];
  // With zero spread the t statistic is undefined: no test.
  const tStat = se > 0 ? (mean - options.mu0) / se : null;
  const pValue = tStat === null ? null : pValueFrom(tStat, (t) => tCdf(t, df), options.alt);
  const reject = pValue === null ? null : pValue <= options.alpha;
  return { kind: "t-mean", options, n, mean, sd, se, df, tCrit, ci, tStat, pValue, reject, checks };
}
