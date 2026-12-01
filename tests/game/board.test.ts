import { describe, expect, it } from "vitest";
import {
  boardCsv,
  computeBoard,
  histogram,
  upsertRow,
  type BoardRow,
  type ExportRow,
} from "@/lib/game/board";
import { fixtureRows } from "@/lib/game/fixture";
import { tMeanInference, zPropInference } from "@/lib/stats";

const params = { mu0: 0, p0: 0.5, alpha: 0.05, conf: 0.95 };

function row(i: number, meanError: number, correct: boolean, flagged = false): BoardRow {
  return {
    id: `r${i}`,
    mean_error: meanError,
    key_decision_correct: correct,
    flagged,
    played_before: i % 2 === 0,
    device_type: "touch",
    created_at: new Date(Date.UTC(2026, 11, 1, 12, 0, i)).toISOString(),
  };
}

describe("computeBoard", () => {
  const rows = [row(1, 4, true), row(2, -2, true), row(3, 10, false), row(4, 6, true), row(5, 50, true, true)];

  it("excludes flagged rows by default and counts them", () => {
    const b = computeBoard(rows, params, false);
    expect(b.total).toBe(5);
    expect(b.excluded).toBe(1);
    expect(b.n).toBe(4);
    expect(b.mean.n).toBe(4);
    expect(b.prop.n).toBe(4);
    expect(b.prop.successes).toBe(3);
  });

  it("includes flagged rows when asked", () => {
    const b = computeBoard(rows, params, true);
    expect(b.excluded).toBe(0);
    expect(b.n).toBe(5);
  });

  it("runs exactly the study's tests: one-sided t on mean_error vs μ₀, one-sided z on key decisions vs p₀", () => {
    const b = computeBoard(rows, { mu0: 1, p0: 0.6, alpha: 0.1, conf: 0.9 }, false);
    const t = tMeanInference([4, -2, 10, 6], { mu0: 1, alpha: 0.1, conf: 0.9, alt: "greater" });
    const z = zPropInference(3, 4, { p0: 0.6, alpha: 0.1, conf: 0.9, alt: "greater" });
    expect(b.mean).toEqual(t);
    expect(b.prop).toEqual(z);
  });

  it("produces the interpretation text from interpret() (approved wording)", () => {
    const b = computeBoard(fixtureRows(40, 7), params, false);
    const text = [...b.meanText, ...b.propText].join(" ");
    expect(text).toMatch(/confident/);
    expect(text).not.toMatch(/accept H₀|chance that μ|probability that μ/i);
  });

  it("pins a worked example (checked with jStat): t on [4, −2, 10, 6], z on 3 of 4", () => {
    const b = computeBoard([row(1, 4, true), row(2, -2, true), row(3, 10, false), row(4, 6, true)], params, false);
    expect(b.mean.mean).toBeCloseTo(4.5, 10);
    expect(b.mean.sd).toBeCloseTo(5, 10);
    expect(b.mean.se).toBeCloseTo(2.5, 10);
    expect(b.mean.df).toBe(3);
    expect(b.mean.tStat).toBeCloseTo(1.8, 10);
    expect(b.mean.pValue).toBeCloseTo(0.0848, 4);
    expect(b.mean.ci![0]).toBeCloseTo(4.5 - 3.18245 * 2.5, 3);
    expect(b.mean.ci![1]).toBeCloseTo(4.5 + 3.18245 * 2.5, 3);
    expect(b.mean.reject).toBe(false);
    expect(b.prop.pHat).toBe(0.75);
    expect(b.prop.zStat).toBeCloseTo(1, 10);
    expect(b.prop.pValue).toBeCloseTo(0.1587, 4);
    expect(b.prop.reject).toBe(false);
  });

  it("handles an empty table without throwing", () => {
    const b = computeBoard([], params, false);
    expect(b.n).toBe(0);
    expect(b.mean.mean).toBeNull();
    expect(b.prop.pHat).toBeNull();
    expect(b.bins.every((x) => x.count === 0)).toBe(true);
  });
});

describe("histogram", () => {
  it("puts the zero line on a bin edge and bins [lo, hi)", () => {
    const bins = histogram([-0.01, 0, 9.99, 10]);
    const at = (lo: number) => bins.find((b) => b.lo === lo)!.count;
    expect(at(-10)).toBe(1);
    expect(at(0)).toBe(2);
    expect(at(10)).toBe(1);
  });

  it("collects values beyond the range into open-ended edge bins", () => {
    const bins = histogram([-99, -60.5, 60, 75]);
    expect(bins[0]).toMatchObject({ lo: -60, hi: -50, count: 2, openLo: true });
    expect(bins.at(-1)).toMatchObject({ lo: 50, hi: 60, count: 2, openHi: true });
  });

  it("never loses a value", () => {
    const xs = fixtureRows(200, 3).map((r) => r.mean_error);
    expect(histogram(xs).reduce((s, b) => s + b.count, 0)).toBe(200);
  });
});

describe("upsertRow (Realtime)", () => {
  it("appends new rows, replaces updated ones, ignores duplicates, keeps time order", () => {
    let rows: BoardRow[] = [row(2, 1, true)];
    rows = upsertRow(rows, row(1, 3, false));
    expect(rows.map((r) => r.id)).toEqual(["r1", "r2"]);
    const again = upsertRow(rows, row(1, 3, false));
    expect(again).toHaveLength(2);
    rows = upsertRow(rows, { ...row(2, 1, true), flagged: true });
    expect(rows.find((r) => r.id === "r2")!.flagged).toBe(true);
    expect(rows).toHaveLength(2);
  });
});

describe("boardCsv", () => {
  const exportRow: ExportRow = {
    ...row(1, 4.123456789, true),
    answers: [
      { hand_index: 1, estimate: 50, decision: "fold", time_ms: 2000 },
      { hand_index: 0, estimate: 80, decision: "call", time_ms: 1500 },
    ],
  };

  it("has one row per response, answers in hand order, 1/0 booleans, full-precision numbers", () => {
    const csv = boardCsv([exportRow], [
      { trueEquity: 0.8739, correctAction: "call", isKeySpot: false },
      { trueEquity: 0.5509, correctAction: "fold", isKeySpot: true },
    ]);
    const [header, line] = csv.trim().split("\r\n");
    expect(header.split(",").slice(0, 8)).toEqual([
      "response_id",
      "created_at",
      "mean_error_pp",
      "key_decision_correct",
      "flagged",
      "played_before",
      "device_type",
      "key_hand",
    ]);
    expect(header).toContain("estimate_1,decision_1,time_ms_1,true_equity_pct_1,correct_decision_1");
    const cells = line.split(",");
    expect(cells[2]).toBe("4.123456789");
    expect(cells[3]).toBe("1");
    expect(cells[4]).toBe("0");
    expect(cells[7]).toBe("2");
    expect(cells.slice(8, 13)).toEqual(["80", "call", "1500", "87.39", "call"]);
    expect(cells.slice(13, 18)).toEqual(["50", "fold", "2000", "55.09", "fold"]);
  });

  it("quotes cells that contain commas, quotes or newlines", () => {
    const csv = boardCsv([{ ...exportRow, id: 'a,"b"\nc', answers: [] }], []);
    expect(csv).toContain('"a,""b""\nc"');
  });
});

describe("fixtureRows", () => {
  it("is deterministic for a seed and plausible", () => {
    const a = fixtureRows(60, 42);
    expect(fixtureRows(60, 42)).toEqual(a);
    expect(a).toHaveLength(60);
    for (const r of a) {
      expect(r.mean_error).toBeGreaterThanOrEqual(-100);
      expect(r.mean_error).toBeLessThanOrEqual(100);
    }
    expect(new Set(a.map((r) => r.id)).size).toBe(60);
  });
});
