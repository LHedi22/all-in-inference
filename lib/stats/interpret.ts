import { formatLevel, formatP, formatPct, formatPP, formatStat } from "./format";
import type { Alt, TMeanResult, ZPropResult } from "./types";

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
  if (result.kind === "z-prop" && context.kind === "proportion") return interpretProp(result, context);
  throw new TypeError(`context.kind "${context.kind}" does not match result.kind "${result.kind}"`);
}

const SYMBOL: Record<Alt, string> = { greater: ">", less: "<", "two-sided": "≠" };
const WORDS: Record<Alt, string> = {
  greater: "greater than",
  less: "less than",
  "two-sided": "different from",
};
const EXTREME: Record<Alt, string> = {
  greater: "at least this far above",
  less: "at least this far below",
  "two-sided": "at least this far (in either direction) from",
};

function intervalNote(alt: Alt, alpha: number, conf: number): string | null {
  if (alt === "two-sided") return null;
  return `Note: the interval is two-sided at ${formatLevel(conf)} while the test is one-sided at α = ${alpha}; a one-sided test at α = ${alpha} corresponds to a ${formatLevel(1 - 2 * alpha)} two-sided interval.`;
}

function decision(
  reject: boolean,
  pValue: number,
  alpha: number,
  claim: string,
): string {
  return reject
    ? `Since the p-value (${formatP(pValue)}) is at most α = ${alpha}, we reject H₀: there is convincing evidence that ${claim}.`
    : `Since the p-value (${formatP(pValue)}) is greater than α = ${alpha}, we fail to reject H₀: there is not enough evidence that ${claim}.`;
}

function warnings(checks: { ok: boolean; detail: string }[]): string[] {
  return checks.filter((c) => !c.ok).map((c) => `Caution: ${c.detail}`);
}

function interpretMean(r: TMeanResult, ctx: MeanContext): string[] {
  const { mu0, alpha, conf, alt } = r.options;
  const subject = `the true ${ctx.measure} of ${ctx.population}`;
  if (r.mean === null || r.ci === null || r.df === null) {
    return [
      `Not enough data yet: at least 2 responses are needed to estimate ${subject} (n = ${r.n}).`,
    ];
  }
  const lines: string[] = [
    `We are ${formatLevel(conf)} confident that ${subject} is between ${formatPP(r.ci[0])} and ${formatPP(r.ci[1])} (n = ${r.n}, sample mean ${formatPP(r.mean)}).`,
  ];
  lines.push(
    `Test: H₀: μ = ${formatPP(mu0)} vs H₁: μ ${SYMBOL[alt]} ${formatPP(mu0)}.`,
  );
  if (r.tStat === null || r.pValue === null || r.reject === null) {
    lines.push(
      `Every response equals ${formatPP(mu0)} exactly, so the t statistic is undefined and no test can be run.`,
    );
  } else {
    lines.push(`t = ${formatStat(r.tStat)} on ${r.df} degrees of freedom, p-value = ${formatP(r.pValue)}.`);
    lines.push(decision(r.reject, r.pValue, alpha, `${subject} is ${WORDS[alt]} ${formatPP(mu0)}`));
    lines.push(
      `Meaning of the p-value: if the true mean were ${formatPP(mu0)}, a sample mean ${EXTREME[alt]} ${formatPP(mu0)} would occur in about ${formatP(r.pValue)} of samples of this size.`,
    );
  }
  const note = intervalNote(alt, alpha, conf);
  if (note) lines.push(note);
  return [...lines, ...warnings(r.checks)];
}

function interpretProp(r: ZPropResult, ctx: ProportionContext): string[] {
  const { p0, alpha, conf, alt } = r.options;
  const subject = `the true ${ctx.measure} among ${ctx.population}`;
  if (r.pHat === null || r.ci === null || r.zStat === null || r.pValue === null || r.reject === null) {
    return [`No responses yet, so ${subject} cannot be estimated.`];
  }
  const lo = Math.max(0, r.ci[0]);
  const hi = Math.min(1, r.ci[1]);
  const lines: string[] = [
    `We are ${formatLevel(conf)} confident that ${subject} is between ${formatPct(lo)} and ${formatPct(hi)} (${r.successes} of ${r.n}, sample proportion ${formatPct(r.pHat)}).`,
    `Test: H₀: p = ${p0} vs H₁: p ${SYMBOL[alt]} ${p0}.`,
    `z = ${formatStat(r.zStat)}, p-value = ${formatP(r.pValue)}.`,
    decision(r.reject, r.pValue, alpha, `${subject} is ${WORDS[alt]} ${formatPct(p0)}`),
    `Meaning of the p-value: if the true proportion were ${formatPct(p0)}, a sample proportion ${EXTREME[alt]} ${formatPct(p0)} would occur in about ${formatP(r.pValue)} of samples of this size.`,
  ];
  if (r.ci[0] < 0 || r.ci[1] > 1) {
    lines.push("The Wald interval extended past 0% or 100% and is shown cut off at those limits.");
  }
  const note = intervalNote(alt, alpha, conf);
  if (note) lines.push(note);
  return [...lines, ...warnings(r.checks)];
}
