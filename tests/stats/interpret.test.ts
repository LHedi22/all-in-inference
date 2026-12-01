import { describe, expect, it } from "vitest";
import {
  formatP,
  formatPct,
  formatPP,
  interpret,
  tMeanInference,
  zPropInference,
  type Alt,
} from "@/lib/stats";

const MEAN_CTX = { kind: "mean", population: "students", measure: "mean estimation error" } as const;
const PROP_CTX = {
  kind: "proportion",
  population: "students",
  measure: "proportion of correct key decisions",
} as const;

// Wording that is statistically wrong and must never appear.
const BANNED: RegExp[] = [
  /accept(s|ed|ing)?\s+(the\s+)?(H₀|H0|null)/i,
  /\d+(\.\d+)?%\s+(chance|probability)/i,
  /probability\s+that\s+(the\s+)?(true\s+)?(mean|μ|proportion|p\b|parameter)/i,
  /\bprov(e|es|ed|en)\b/i,
  /H₀\s+is\s+(true|false)/i,
  /p-value\s+is\s+the\s+probability\s+(that\s+)?H₀/i,
];

function assertClean(lines: string[]) {
  const text = lines.join(" ");
  for (const re of BANNED) expect(text, `banned wording ${re}`).not.toMatch(re);
}

describe("formatting", () => {
  it("formats percentage points with 1 decimal", () => {
    expect(formatPP(3.14159)).toBe("3.1 pp");
    expect(formatPP(-0.04)).toBe("0.0 pp");
    expect(formatPP(-2.25)).toBe("−2.3 pp");
  });
  it("formats proportions as percentages with 1 decimal", () => {
    expect(formatPct(0.625)).toBe("62.5%");
  });
  it("formats p-values to 4 decimals, < 0.0001 below that", () => {
    expect(formatP(0.0123456)).toBe("0.0123");
    expect(formatP(0.00005)).toBe("< 0.0001");
    expect(formatP(0)).toBe("< 0.0001");
    expect(formatP(1)).toBe("1.0000");
  });
});

describe("interpret — mean", () => {
  it("uses confidence wording for the CI and 'reject H₀' when significant", () => {
    const r = tMeanInference([5, 7, 3, 9, 6, 4, 8, 5], {
      mu0: 0,
      alpha: 0.05,
      conf: 0.95,
      alt: "greater",
    });
    const lines = interpret(r, MEAN_CTX);
    const text = lines.join(" ");
    expect(text).toMatch(/We are 95% confident that the true mean estimation error/);
    expect(text).toMatch(/reject H₀/);
    expect(text).not.toMatch(/fail to reject/);
    assertClean(lines);
  });

  it("says 'fail to reject H₀' when not significant", () => {
    const r = tMeanInference([1, -2, 0.5, -1, 2, -0.5], {
      mu0: 0,
      alpha: 0.05,
      conf: 0.95,
      alt: "greater",
    });
    const text = interpret(r, MEAN_CTX).join(" ");
    expect(text).toMatch(/fail to reject H₀/);
    expect(text).toMatch(/not enough evidence/);
  });

  it("explains that there is not enough data at n < 2", () => {
    const r = tMeanInference([3], { mu0: 0, alpha: 0.05, conf: 0.95, alt: "greater" });
    expect(interpret(r, MEAN_CTX).join(" ")).toMatch(/at least 2/);
  });

  it("notes the one-sided test vs two-sided CI mismatch", () => {
    const r = tMeanInference([5, 7, 3, 9], { mu0: 0, alpha: 0.05, conf: 0.95, alt: "greater" });
    expect(interpret(r, MEAN_CTX).join(" ")).toMatch(/one-sided/);
  });
});

describe("interpret — proportion", () => {
  it("uses confidence wording and reject/fail to reject", () => {
    const r = zPropInference(62, 100, { p0: 0.5, alpha: 0.05, conf: 0.95, alt: "greater" });
    const lines = interpret(r, PROP_CTX);
    expect(lines.join(" ")).toMatch(/We are 95% confident that the true proportion/);
    expect(lines.join(" ")).toMatch(/reject H₀/);
    assertClean(lines);
  });

  it("n = 0", () => {
    const r = zPropInference(0, 0, { p0: 0.5, alpha: 0.05, conf: 0.95, alt: "greater" });
    expect(interpret(r, PROP_CTX).join(" ")).toMatch(/No responses yet/);
  });
});

describe("interpret — banned wording never appears", () => {
  const alts: Alt[] = ["greater", "less", "two-sided"];
  const datasets = [
    [5, 7, 3, 9, 6, 4, 8, 5],
    [1, -2, 0.5, -1, 2, -0.5],
    [-6, -8, -3, -9, -7],
    [2, 2, 2],
    [0, 0, 0],
    [4],
    [],
  ];
  for (const alt of alts) {
    for (const xs of datasets) {
      for (const conf of [0.9, 0.95, 0.99]) {
        it(`mean alt=${alt} n=${xs.length} conf=${conf}`, () => {
          const r = tMeanInference(xs, { mu0: 0, alpha: 0.05, conf, alt });
          assertClean(interpret(r, MEAN_CTX));
        });
      }
    }
    for (const [x, n] of [
      [62, 100],
      [45, 100],
      [0, 20],
      [20, 20],
      [0, 0],
      [3, 5],
    ] as const) {
      it(`proportion alt=${alt} ${x}/${n}`, () => {
        const r = zPropInference(x, n, { p0: 0.5, alpha: 0.05, conf: 0.95, alt });
        assertClean(interpret(r, PROP_CTX));
      });
    }
  }
});
