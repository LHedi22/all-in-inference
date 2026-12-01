import { describe, expect, it } from "vitest";
import { canAct, initialPlayState, playReducer, type PlayState } from "@/lib/game/play-state";
import type { SubmitResult } from "@/lib/game";

const result: SubmitResult = {
  hands: [],
  meanError: 3,
  meanAbsError: 8,
  keyDecisionCorrect: true,
  decisionsCorrect: 4,
  profile: { title: "Calibrated Pro", blurb: "" },
};

function seated(): PlayState {
  return playReducer(initialPlayState(5), { type: "seat", playedBefore: true, now: 0 });
}

/** Plays hand `index`: cards land at `shownAt`, slider set to `estimate`, action at `actAt`. */
function playHand(s: PlayState, index: number, shownAt: number, estimate: number, actAt: number, decision: "call" | "fold" = "call") {
  s = playReducer(s, { type: "handShown", index, now: shownAt });
  s = playReducer(s, { type: "setEstimate", value: estimate });
  return playReducer(s, { type: "act", decision, now: actAt });
}

function playAll(s: PlayState, times = [1000, 2000, 3000, 4000, 5000]): PlayState {
  s = playReducer(s, { type: "tutorialDone", now: 10_000 });
  let t = 10_000;
  times.forEach((dt, i) => {
    s = playHand(s, i, t, 10 * (i + 1), t + dt, i % 2 ? "fold" : "call");
    t += dt;
  });
  return s;
}

describe("playReducer", () => {
  it("starts at the seat screen with no answers", () => {
    const s = initialPlayState(5);
    expect(s.phase.name).toBe("seat");
    expect(s.answers).toEqual([]);
    expect(s.playedBefore).toBeNull();
    expect(s.touched).toBe(false);
  });

  it("seat → tutorial, remembering played-before", () => {
    const s = seated();
    expect(s.phase.name).toBe("tutorial");
    expect(s.playedBefore).toBe(true);
  });

  it("the tutorial needs the slider to be set, reveals, and never records an answer", () => {
    let s = seated();
    expect(playReducer(s, { type: "tutorialAct", decision: "call" })).toBe(s);
    s = playReducer(s, { type: "setEstimate", value: 80 });
    s = playReducer(s, { type: "tutorialAct", decision: "call" });
    expect(s.phase).toMatchObject({ name: "tutorial", revealed: { estimate: 80, decision: "call" } });
    expect(s.answers).toEqual([]);
    s = playReducer(s, { type: "tutorialDone", now: 5 });
    expect(s.phase).toEqual({ name: "hand", index: 0, shownAt: 5, dealt: false });
    expect(s.answers).toEqual([]);
    expect(s.estimate).toBe(50);
    expect(s.touched).toBe(false);
  });

  it("records estimate, decision and time per hand, then moves to submitting", () => {
    const s = playAll(seated());
    expect(s.phase.name).toBe("submitting");
    expect(s.answers).toEqual([
      { handIndex: 0, estimate: 10, decision: "call", timeMs: 1000 },
      { handIndex: 1, estimate: 20, decision: "fold", timeMs: 2000 },
      { handIndex: 2, estimate: 30, decision: "call", timeMs: 3000 },
      { handIndex: 3, estimate: 40, decision: "fold", timeMs: 4000 },
      { handIndex: 4, estimate: 50, decision: "call", timeMs: 5000 },
    ]);
  });

  it("ignores CALL/FOLD before the cards have landed (no double-tap into the next hand)", () => {
    let s = playReducer(seated(), { type: "tutorialDone", now: 0 });
    s = playHand(s, 0, 700, 90, 3000);
    expect(s.phase).toMatchObject({ name: "hand", index: 1, dealt: false });
    // second tap 100 ms later, on a hand the player hasn't seen
    const again = playReducer(s, { type: "act", decision: "call", now: 3100 });
    expect(again).toBe(s);
    expect(canAct(s)).toBe(false);
  });

  it("ignores CALL/FOLD until the slider has been touched on this hand (no silent 50%)", () => {
    let s = playReducer(seated(), { type: "tutorialDone", now: 0 });
    s = playReducer(s, { type: "handShown", index: 0, now: 700 });
    expect(canAct(s)).toBe(false);
    expect(playReducer(s, { type: "act", decision: "call", now: 3000 })).toBe(s);
    // choosing 50 deliberately still counts as touching it
    s = playReducer(s, { type: "setEstimate", value: 50 });
    expect(canAct(s)).toBe(true);
    s = playReducer(s, { type: "act", decision: "call", now: 3000 });
    expect(s.answers[0]).toMatchObject({ estimate: 50, timeMs: 2300 });
    expect(s.touched).toBe(false);
  });

  it("resets the slider to 50 (untouched) for every new hand", () => {
    let s = playReducer(seated(), { type: "tutorialDone", now: 0 });
    s = playHand(s, 0, 0, 90, 3000);
    expect(s.phase).toEqual({ name: "hand", index: 1, shownAt: 3000, dealt: false });
    expect(s.estimate).toBe(50);
    expect(s.touched).toBe(false);
  });

  it("clamps and rounds estimates to whole percents", () => {
    let s = seated();
    expect(playReducer(s, { type: "setEstimate", value: 140 }).estimate).toBe(100);
    expect(playReducer(s, { type: "setEstimate", value: -3 }).estimate).toBe(0);
    s = playReducer(s, { type: "setEstimate", value: 33.6 });
    expect(s.estimate).toBe(34);
  });

  it("starts the hand clock when the deal animation finishes; stale 'shown' events are ignored", () => {
    let s = playReducer(seated(), { type: "tutorialDone", now: 0 });
    s = playHand(s, 0, 700, 60, 2700);
    expect(s.answers[0].timeMs).toBe(2000);
    expect(playReducer(s, { type: "handShown", index: 0, now: 9999 })).toBe(s);
  });

  it("never records a negative or fractional time (clock skew)", () => {
    let s = playReducer(seated(), { type: "tutorialDone", now: 1000 });
    s = playHand(s, 0, 1000, 60, 500);
    expect(s.answers[0].timeMs).toBe(0);
    s = playHand(s, 1, 500, 60, 1234.7);
    expect(s.answers[1].timeMs).toBe(735);
  });

  it("ignores actions that don't belong to the current phase", () => {
    const s0 = initialPlayState(5);
    expect(playReducer(s0, { type: "act", decision: "call", now: 1 })).toBe(s0);
    expect(playReducer(s0, { type: "tutorialAct", decision: "call" })).toBe(s0);
    const sub = playAll(seated());
    expect(playReducer(sub, { type: "act", decision: "call", now: 1 })).toBe(sub);
    expect(playReducer(sub, { type: "setEstimate", value: 10 })).toBe(sub);
  });

  it("a successful submit shows the result", () => {
    const s = playReducer(playAll(seated()), { type: "resolved", response: { ok: true, result } });
    expect(s.phase).toEqual({ name: "result", result, already: false });
  });

  it("a failed submit keeps the answers, and retry goes back to submitting", () => {
    let s = playReducer(playAll(seated()), {
      type: "resolved",
      response: { ok: false, error: "server_error", message: "boom" },
    });
    expect(s.phase).toEqual({ name: "error", error: "server_error", message: "boom" });
    expect(s.answers).toHaveLength(5);
    s = playReducer(s, { type: "retry" });
    expect(s.phase.name).toBe("submitting");
    expect(s.answers).toHaveLength(5);
  });

  it("restoring a saved result jumps straight to the already-played result", () => {
    const s = playReducer(initialPlayState(5), { type: "restore", result });
    expect(s.phase).toEqual({ name: "result", result, already: true });
  });
});
