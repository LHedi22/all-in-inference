import { interpret, tMeanInference, zPropInference } from "../stats";
import type { TMeanResult, ZPropResult } from "../stats/types";

/** One response as the dashboard sees it (analytic columns only — never device_id). */
export interface BoardRow {
  id: string;
  mean_error: number;
  key_decision_correct: boolean;
  flagged: boolean;
  played_before: boolean;
  device_type: "touch" | "mouse";
  created_at: string;
}

export interface BoardParams {
  mu0: number;
  p0: number;
  alpha: number;
  conf: number;
}

export interface Bin {
  lo: number;
  hi: number;
  count: number;
  /** Also holds everything below `lo` / at or above `hi`. */
  openLo?: boolean;
  openHi?: boolean;
}

export interface Board {
  /** All responses, flagged or not (the live player counter). */
  total: number;
  /** Flagged responses left out of the analysis. */
  excluded: number;
  /** Responses analysed. */
  n: number;
  mean: TMeanResult;
  prop: ZPropResult;
  meanText: string[];
  propText: string[];
  bins: Bin[];
}

export const BIN_WIDTH = 10;
export const BIN_MIN = -60;
export const BIN_MAX = 60;

/** Fixed-width bins with 0 on an edge; values outside [min, max) go to the open edge bins. */
export function histogram(xs: readonly number[], width = BIN_WIDTH, min = BIN_MIN, max = BIN_MAX): Bin[] {
  const k = Math.round((max - min) / width);
  const bins: Bin[] = Array.from({ length: k }, (_, i) => ({ lo: min + i * width, hi: min + (i + 1) * width, count: 0 }));
  bins[0].openLo = true;
  bins[k - 1].openHi = true;
  for (const x of xs) {
    const i = Math.min(k - 1, Math.max(0, Math.floor((x - min) / width)));
    bins[i].count++;
  }
  return bins;
}

/**
 * Everything the Pit Boss Board shows, from the rows. The study's hypotheses (IDEA.md):
 * H₁: μ > μ₀ for mean estimation error, H₁: p > p₀ for correct key decisions.
 */
export function computeBoard(rows: readonly BoardRow[], params: BoardParams, includeFlagged: boolean): Board {
  const used = includeFlagged ? rows : rows.filter((r) => !r.flagged);
  const errors = used.map((r) => r.mean_error);
  const successes = used.filter((r) => r.key_decision_correct).length;
  const mean = tMeanInference(errors, { mu0: params.mu0, alpha: params.alpha, conf: params.conf, alt: "greater" });
  const prop = zPropInference(successes, used.length, {
    p0: params.p0,
    alpha: params.alpha,
    conf: params.conf,
    alt: "greater",
  });
  return {
    total: rows.length,
    excluded: rows.length - used.length,
    n: used.length,
    mean,
    prop,
    meanText: interpret(mean, { kind: "mean", population: "students", measure: "mean estimation error" }),
    propText: interpret(prop, {
      kind: "proportion",
      population: "students",
      measure: "proportion of correct decisions on the key hand",
    }),
    bins: histogram(errors),
  };
}

/** Realtime merge: insert or replace by id, keep arrival (created_at) order. */
export function upsertRow(rows: readonly BoardRow[], row: BoardRow): BoardRow[] {
  const i = rows.findIndex((r) => r.id === row.id);
  const next = i === -1 ? [...rows, row] : rows.map((r, j) => (j === i ? row : r));
  return next.sort((a, b) => a.created_at.localeCompare(b.created_at));
}

export interface ExportAnswer {
  hand_index: number;
  estimate: number;
  decision: "call" | "fold";
  time_ms: number;
}

export interface ExportRow extends BoardRow {
  answers: ExportAnswer[];
}

function cell(v: string | number | boolean): string {
  const s = typeof v === "boolean" ? (v ? "1" : "0") : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Equity as a percentage without float noise (0.8739 → "87.39"). */
function pct(x: number): string {
  return String(Number((x * 100).toFixed(10)));
}

/** What the CSV needs from each spot of the hand file. */
export interface CsvSpot {
  trueEquity: number;
  correctAction: "call" | "fold";
  isKeySpot: boolean;
}

/**
 * CSV for Excel/R: one row per response (the unit of analysis), the five answers side by side,
 * and each hand's true equity and correct action, so mean_error (average of estimate − true equity)
 * and key_decision_correct (decision on the key hand = its correct action) can be recomputed by hand.
 */
export function boardCsv(rows: readonly ExportRow[], spots: readonly CsvSpot[]): string {
  const hands = spots.length;
  const keyHand = spots.findIndex((s) => s.isKeySpot) + 1;
  const header = [
    "response_id",
    "created_at",
    "mean_error_pp",
    "key_decision_correct",
    "flagged",
    "played_before",
    "device_type",
    "key_hand",
    ...Array.from({ length: hands }, (_, i) => [
      `estimate_${i + 1}`,
      `decision_${i + 1}`,
      `time_ms_${i + 1}`,
      `true_equity_pct_${i + 1}`,
      `correct_decision_${i + 1}`,
    ]).flat(),
  ];
  const lines = rows.map((r) => {
    const byHand = new Map(r.answers.map((a) => [a.hand_index, a]));
    const answerCells = Array.from({ length: hands }, (_, i) => {
      const a = byHand.get(i);
      return [a?.estimate ?? "", a?.decision ?? "", a?.time_ms ?? "", pct(spots[i].trueEquity), spots[i].correctAction];
    }).flat();
    return [
      r.id,
      r.created_at,
      r.mean_error,
      r.key_decision_correct,
      r.flagged,
      r.played_before,
      r.device_type,
      keyHand,
      ...answerCells,
    ]
      .map(cell)
      .join(",");
  });
  return [header.join(","), ...lines].join("\r\n") + "\r\n";
}
