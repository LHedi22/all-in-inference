import { describe } from "./describe";
import type { Check } from "./types";

export const MIN_N_MEAN = 30;
export const MIN_EXPECTED_COUNT = 10;
export const OUTLIER_SD = 3;

export function meanChecks(xs: readonly number[]): Check[] {
  const { n, mean, sd } = describe(xs);
  const checks: Check[] = [
    {
      id: "min-n",
      label: "n ≥ 2",
      ok: n >= 2,
      detail:
        n >= 2
          ? `There are ${n} observations, enough to estimate the spread.`
          : `There ${n === 1 ? "is 1 observation" : "are no observations"}; at least 2 are needed to estimate the spread.`,
    },
    {
      id: "sample-size",
      label: `n ≥ ${MIN_N_MEAN}`,
      ok: n >= MIN_N_MEAN,
      detail:
        n >= MIN_N_MEAN
          ? `n = ${n} ≥ ${MIN_N_MEAN}, so the t procedure is approximately valid even if the data are not normal (Central Limit Theorem).`
          : `n = ${n} < ${MIN_N_MEAN}: the t procedure relies on roughly normal data, so check the histogram for strong skew or outliers.`,
    },
  ];
  if (mean !== null && sd !== null) {
    if (sd === 0) {
      checks.push({
        id: "variance",
        label: "Spread > 0",
        ok: false,
        detail:
          "Every value is identical (s = 0), so the interval has zero width and the t statistic is degenerate.",
      });
    } else if (n <= 10) {
      // max |x − x̄|/s is (n−1)/√n, below 3 for n ≤ 10: the rule cannot fire.
      checks.push({
        id: "outliers",
        label: "No 3-SD outliers",
        ok: true,
        detail: `With n = ${n} no value can lie more than ${OUTLIER_SD} SD from the mean, so this check is not informative yet; inspect the histogram instead.`,
      });
    } else {
      const outliers = xs.filter((x) => Math.abs(x - mean) > OUTLIER_SD * sd).length;
      checks.push({
        id: "outliers",
        label: "No 3-SD outliers",
        ok: outliers === 0,
        detail:
          outliers === 0
            ? `No value lies more than ${OUTLIER_SD} standard deviations from the mean.`
            : `${outliers} value${outliers === 1 ? " lies" : "s lie"} more than ${OUTLIER_SD} standard deviations from the mean and may pull the mean.`,
      });
    }
  }
  return checks;
}

/** "1 success", "6 failures". */
const count = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;

export function propChecks(successes: number, n: number, p0: number): Check[] {
  const failures = n - successes;
  const ciOk = successes >= MIN_EXPECTED_COUNT && failures >= MIN_EXPECTED_COUNT;
  const e1 = n * p0;
  const e0 = n * (1 - p0);
  // Tolerance: n·(1 − p₀) can land at 9.999999999999998 for an exact 10.
  const EPS = 1e-9;
  const testOk = e1 >= MIN_EXPECTED_COUNT - EPS && e0 >= MIN_EXPECTED_COUNT - EPS;
  return [
    {
      id: "ci-success-failure",
      label: `n·p̂, n(1−p̂) ≥ ${MIN_EXPECTED_COUNT}`,
      ok: ciOk,
      detail: ciOk
        ? `${count(successes, "success", "successes")} and ${count(failures, "failure", "failures")}, both at least ${MIN_EXPECTED_COUNT}: the normal approximation for the interval is reasonable.`
        : `${count(successes, "success", "successes")} and ${count(failures, "failure", "failures")}: at least ${MIN_EXPECTED_COUNT} of each are needed for the Wald interval to be reliable.`,
    },
    {
      id: "test-success-failure",
      label: `n·p₀, n(1−p₀) ≥ ${MIN_EXPECTED_COUNT}`,
      ok: testOk,
      detail: testOk
        ? `Expected counts under H₀ are ${round1(e1)} and ${round1(e0)}, both at least ${MIN_EXPECTED_COUNT}: the normal approximation for the test is reasonable.`
        : `Expected counts under H₀ are ${round1(e1)} and ${round1(e0)}: both should be at least ${MIN_EXPECTED_COUNT} for the z test to be reliable.`,
    },
  ];
}

function round1(x: number): string {
  return (Math.round(x * 10) / 10).toString();
}
