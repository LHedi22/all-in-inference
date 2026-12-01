import { formatLevel, formatP, formatPct, formatPP, formatStat } from "./format";
import type { Alt, Check, TMeanResult, ZPropResult } from "./types";

/**
 * The only place that turns inference results into words. Wording rules:
 * - intervals: "We are 95% confident that …" (never "95% chance/probability")
 * - tests: "reject H₀" / "fail to reject H₀" (never "accept H₀", never "prove")
 * Enforced by tests/stats/interpret.test.ts.
 */

export interface MeanContext {
  kind: "mean";
  /** Who the sample represents, e.g. "students". */
  population: string;
  /** What μ is, e.g. "mean estimation error". Values are in percentage points. */
  measure: string;
}

export interface ProportionContext {
  kind: "proportion";
  population: string;
  /** What p is, e.g. "proportion of correct key decisions". */
  measure: string;
}

export function interpret(result: TMeanResult, context: MeanContext): string[];
export function interpret(result: ZPropResult, context: ProportionContext): string[];
export function interpret(
  result: TMeanResult | ZPropResult,
  context: MeanContext | ProportionContext,
): string[] {
  if (result.kind === "t-mean" && context.kind === "mean") return interpretMean(result, context);
  if (result.kind === "z-prop" && context.kind === "proportion") {
    return interpretProp(result, context);
  }
  throw new TypeError(`context.kind "${context.kind}" does not match result.kind "${result.kind}"`);
}

const SYMBOL: Record<Alt, string> = { greater: ">", less: "<", "two-sided": "≠" };
const WORDS: Record<Alt, string> = {
  greater: "greater than",
  less: "less than",
  "two-sided": "different from",
};

/** "p-value = 0.0123" or "p-value < 0.0001". */
export function pValuePhrase(p: number): string {
  const f = formatP(p);
  return f.startsWith("<") ? `p-value ${f}` : `p-value = ${f}`;
}

/** "about 1.23% of" or "fewer than 0.01% of". */
function shareOfSamples(p: number): string {
  return p < 0.0001 ? "fewer than 0.01% of" : `about ${formatPct(p)} of`;
}

function intervalNote(alt: Alt, alpha: number, conf: number): string | null {
  if (alt === "two-sided" || alpha >= 0.5) return null;
  const matching = 1 - 2 * alpha;
  if (Math.abs(matching - conf) < 1e-9) return null;
  return `Note: the interval is two-sided at ${formatLevel(conf)} while the test is one-sided at α = ${alpha}; a one-sided test at α = ${alpha} corresponds to a ${formatLevel(matching)} two-sided interval.`;
}

function decision(reject: boolean, pValue: number, alpha: number, claim: string): string {
  return reject
    ? `Since the p-value (${formatP(pValue)}) is at most α = ${alpha}, we reject H₀: there is convincing evidence that ${claim}.`
    : `Since the p-value (${formatP(pValue)}) is greater than α = ${alpha}, we fail to reject H₀: there is not enough evidence that ${claim}.`;
}

function warnings(checks: Check[]): string[] {
  return checks.filter((c) => !c.ok).map((c) => `Caution: ${c.detail}`);
}

function interpretMean(r: TMeanResult, ctx: MeanContext): string[] {
  const { mu0, alpha, conf, alt } = r.options;
  const subject = `the true ${ctx.measure} of ${ctx.population}`;
  if (r.mean === null || r.se === null || r.ci === null || r.df === null) {
    return [
      `Not enough data yet: at least 2 responses are needed to estimate ${subject} (n = ${r.n}).`,
    ];
  }
  const lines: string[] = [];
  if (r.se === 0) {
    lines.push(
      `Every response is identical (${formatPP(r.mean)}), so no meaningful confidence interval for ${subject} can be computed (n = ${r.n}).`,
    );
  } else {
    lines.push(
      `We are ${formatLevel(conf)} confident that ${subject} is between ${formatPP(r.ci[0])} and ${formatPP(r.ci[1])} (n = ${r.n}, sample mean ${formatPP(r.mean)}).`,
    );
  }
  lines.push(`Test: H₀: μ = ${formatPP(mu0)} vs H₁: μ ${SYMBOL[alt]} ${formatPP(mu0)}.`);
  if (r.tStat === null || r.pValue === null || r.reject === null) {
    lines.push("With no spread in the data the t statistic is undefined, so no test can be run.");
  } else {
    const t = formatStat(r.tStat);
    const event =
      alt === "greater"
        ? `a t statistic of ${t} or larger`
        : alt === "less"
          ? `a t statistic of ${t} or smaller`
          : `a t statistic at least ${formatStat(Math.abs(r.tStat))} in size (either sign)`;
    lines.push(`t = ${t} on ${r.df} degrees of freedom, ${pValuePhrase(r.pValue)}.`);
    lines.push(decision(r.reject, r.pValue, alpha, `${subject} is ${WORDS[alt]} ${formatPP(mu0)}`));
    lines.push(
      `Meaning of the p-value: if the true mean were ${formatPP(mu0)} (and the conditions hold), ${event} would occur in ${shareOfSamples(r.pValue)} random samples of size ${r.n}.`,
    );
  }
  const note = intervalNote(alt, alpha, conf);
  if (note) lines.push(note);
  return [...lines, ...warnings(r.checks)];
}

function interpretProp(r: ZPropResult, ctx: ProportionContext): string[] {
  const { p0, alpha, conf, alt } = r.options;
  const subject = `the true ${ctx.measure} among ${ctx.population}`;
  if (
    r.pHat === null ||
    r.se === null ||
    r.ci === null ||
    r.zStat === null ||
    r.pValue === null ||
    r.reject === null
  ) {
    return [`No responses yet, so ${subject} cannot be estimated.`];
  }
  const lines: string[] = [];
  if (r.se === 0) {
    lines.push(
      `All ${r.n} responses are ${r.pHat === 1 ? "successes" : "failures"} (sample proportion ${formatPct(r.pHat)}), so the Wald interval has zero width and no meaningful confidence interval can be given.`,
    );
  } else {
    const lo = Math.max(0, r.ci[0]);
    const hi = Math.min(1, r.ci[1]);
    lines.push(
      `We are ${formatLevel(conf)} confident that ${subject} is between ${formatPct(lo)} and ${formatPct(hi)} (${r.successes} of ${r.n}, sample proportion ${formatPct(r.pHat)}).`,
    );
    if (r.ci[0] < 0 || r.ci[1] > 1) {
      lines.push("The Wald interval extended past 0% or 100% and is shown cut off at those limits.");
    }
  }
  const p0s = formatPct(p0);
  const pHats = formatPct(r.pHat);
  const event =
    alt === "greater"
      ? `a sample proportion of ${pHats} or higher`
      : alt === "less"
        ? `a sample proportion of ${pHats} or lower`
        : `a sample proportion at least ${formatPP(Math.abs(r.pHat - p0) * 100)} away from ${p0s}`;
  lines.push(
    `Test: H₀: p = ${p0s} vs H₁: p ${SYMBOL[alt]} ${p0s}.`,
    `z = ${formatStat(r.zStat)}, ${pValuePhrase(r.pValue)}.`,
    decision(r.reject, r.pValue, alpha, `${subject} is ${WORDS[alt]} ${p0s}`),
    `Meaning of the p-value: if the true proportion were ${p0s} (and the conditions hold), ${event} would occur in ${shareOfSamples(r.pValue)} random samples of size ${r.n}.`,
  );
  const note = intervalNote(alt, alpha, conf);
  if (note) lines.push(note);
  return [...lines, ...warnings(r.checks)];
}
