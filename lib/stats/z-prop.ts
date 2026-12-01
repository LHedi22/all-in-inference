import { propChecks } from "./checks";
import { pValueFrom, zCdf, zCritical } from "./distributions";
import type { ZPropOptions, ZPropResult } from "./types";
import { assertLevel } from "./validate";

/**
 * One-proportion z inference.
 * CI (Wald): p̂ ± z* · √(p̂(1−p̂)/n).  Test: z = (p̂ − p₀)/√(p₀(1−p₀)/n).
 */
export function zPropInference(successes: number, n: number, options: ZPropOptions): ZPropResult {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`n must be a non-negative integer, got ${n}`);
  }
  if (!Number.isInteger(successes) || successes < 0 || successes > n) {
    throw new RangeError(`successes must be an integer in [0, n], got ${successes}`);
  }
  assertLevel("p0", options.p0);
  assertLevel("alpha", options.alpha);
  assertLevel("conf", options.conf);
  const zCrit = zCritical(options.conf);
  const checks = propChecks(successes, n, options.p0);
  if (n === 0) {
    return {
      kind: "z-prop",
      options,
      n,
      successes,
      pHat: null,
      se: null,
      zCrit,
      ci: null,
      zStat: null,
      pValue: null,
      reject: null,
      checks,
    };
  }
  const pHat = successes / n;
  const se = Math.sqrt((pHat * (1 - pHat)) / n);
  const ci: [number, number] = [pHat - zCrit * se, pHat + zCrit * se];
  const se0 = Math.sqrt((options.p0 * (1 - options.p0)) / n);
  const zStat = (pHat - options.p0) / se0;
  const pValue = pValueFrom(zStat, zCdf, options.alt);
  const reject = pValue <= options.alpha;
  return {
    kind: "z-prop",
    options,
    n,
    successes,
    pHat,
    se,
    zCrit,
    ci,
    zStat,
    pValue,
    reject,
    checks,
  };
}
