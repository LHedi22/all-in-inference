import type { Action } from "../poker/odds";
import type { AnswerInput } from "./scoring";
import type { SubmitErrorCode, SubmitResponse, SubmitResult } from "./submit";

/**
 * The player's game as a pure state machine (client-side until submit):
 * seat → tutorial (not stored) → hand 0…n−1 → submitting → result | error.
 * `now` is passed in (performance.now()) so time per hand is testable.
 */
export type Phase =
  | { name: "seat" }
  | { name: "tutorial"; revealed: { estimate: number; decision: Action } | null }
  /** `dealt` = cards have landed; CALL/FOLD are ignored before that (no double-tap into a hand). */
  | { name: "hand"; index: number; shownAt: number; dealt: boolean }
  | { name: "submitting" }
  | { name: "result"; result: SubmitResult; already: boolean }
  | { name: "error"; error: SubmitErrorCode; message: string };

export interface PlayState {
  phase: Phase;
  total: number;
  playedBefore: boolean | null;
  /** Current slider value, whole percent. */
  estimate: number;
  /** The slider was set on this hand. Untouched = no answer yet, so a default 50 is never recorded. */
  touched: boolean;
  answers: AnswerInput[];
}

export type PlayAction =
  | { type: "seat"; playedBefore: boolean; now: number }
  | { type: "setEstimate"; value: number }
  | { type: "tutorialAct"; decision: Action }
  | { type: "tutorialDone"; now: number }
  /** The deal animation finished: the clock for this hand starts now, not while cards fly in. */
  | { type: "handShown"; index: number; now: number }
  | { type: "act"; decision: Action; now: number }
  | { type: "resolved"; response: SubmitResponse }
  | { type: "retry" }
  | { type: "restore"; result: SubmitResult };

export const START_ESTIMATE = 50;

export function initialPlayState(total: number): PlayState {
  return { phase: { name: "seat" }, total, playedBefore: null, estimate: START_ESTIMATE, touched: false, answers: [] };
}

/** Whether CALL/FOLD would be accepted right now (for disabling the buttons). */
export function canAct(s: PlayState): boolean {
  const p = s.phase;
  if (p.name === "hand") return p.dealt && s.touched;
  if (p.name === "tutorial") return !p.revealed && s.touched;
  return false;
}

function clampPct(v: number): number {
  return Math.min(100, Math.max(0, Math.round(v)));
}

export function playReducer(s: PlayState, a: PlayAction): PlayState {
  const p = s.phase;
  switch (a.type) {
    case "seat":
      if (p.name !== "seat") return s;
      return {
        ...s,
        playedBefore: a.playedBefore,
        estimate: START_ESTIMATE,
        touched: false,
        phase: { name: "tutorial", revealed: null },
      };

    case "setEstimate":
      if (p.name !== "tutorial" && p.name !== "hand" && p.name !== "seat") return s;
      return { ...s, estimate: clampPct(a.value), touched: true };

    case "tutorialAct":
      if (!canAct(s) || p.name !== "tutorial") return s;
      return { ...s, phase: { name: "tutorial", revealed: { estimate: s.estimate, decision: a.decision } } };

    case "tutorialDone":
      if (p.name !== "tutorial") return s;
      return { ...s, estimate: START_ESTIMATE, touched: false, phase: { name: "hand", index: 0, shownAt: a.now, dealt: false } };

    case "handShown":
      if (p.name !== "hand" || p.index !== a.index || p.dealt) return s;
      return { ...s, phase: { ...p, shownAt: a.now, dealt: true } };

    case "act": {
      if (!canAct(s) || p.name !== "hand") return s;
      const answer: AnswerInput = {
        handIndex: p.index,
        estimate: s.estimate,
        decision: a.decision,
        timeMs: Math.max(0, Math.round(a.now - p.shownAt)),
      };
      const answers = [...s.answers, answer];
      const next = p.index + 1;
      return {
        ...s,
        answers,
        estimate: START_ESTIMATE,
        touched: false,
        phase:
          next < s.total ? { name: "hand", index: next, shownAt: a.now, dealt: false } : { name: "submitting" },
      };
    }

    case "resolved":
      if (p.name !== "submitting") return s;
      return a.response.ok
        ? { ...s, phase: { name: "result", result: a.response.result, already: false } }
        : { ...s, phase: { name: "error", error: a.response.error, message: a.response.message } };

    case "retry":
      if (p.name !== "error" || s.answers.length !== s.total) return s;
      return { ...s, phase: { name: "submitting" } };

    case "restore":
      return { ...s, phase: { name: "result", result: a.result, already: true } };
  }
}
