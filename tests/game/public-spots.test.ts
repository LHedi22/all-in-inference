import { describe, expect, it } from "vitest";
import { HAND_FILES } from "@/lib/game";
import { publicSpots } from "@/lib/game/public-spots";
import { TUTORIAL_SPOT } from "@/lib/game/tutorial";
import { exactEquity, parseCards, potOdds } from "@/lib/poker";

describe("publicSpots", () => {
  const spots = publicSpots(HAND_FILES.v1);

  it("keeps what the player needs to see, in order", () => {
    expect(spots).toHaveLength(5);
    spots.forEach((s, i) => {
      const src = HAND_FILES.v1.spots[i];
      expect(s).toEqual({ index: i, hero: src.hero, board: src.board, pot: src.pot, toCall: src.toCall });
    });
  });

  it("never sends the answers to the browser", () => {
    const json = JSON.stringify(spots);
    for (const secret of ["trueEquity", "correctAction", "isKeySpot"]) {
      expect(json).not.toContain(secret);
    }
  });
});

describe("TUTORIAL_SPOT", () => {
  it("has its stated exact equity", () => {
    const eq = exactEquity(parseCards(TUTORIAL_SPOT.hero), parseCards(TUTORIAL_SPOT.board)).equity;
    expect(Math.abs(eq - TUTORIAL_SPOT.trueEquity)).toBeLessThan(5e-5);
  });

  it("is not one of the study spots, and its odds don't anchor any of them (≥ 10 pp away)", () => {
    for (const s of HAND_FILES.v1.spots) {
      expect([...s.hero, ...s.board].join()).not.toBe([...TUTORIAL_SPOT.hero, ...TUTORIAL_SPOT.board].join());
      expect(Math.abs(s.trueEquity - TUTORIAL_SPOT.trueEquity)).toBeGreaterThanOrEqual(0.1);
    }
  });

  it("states its correct action consistently with pot odds", () => {
    const expected = TUTORIAL_SPOT.trueEquity > potOdds(TUTORIAL_SPOT.pot, TUTORIAL_SPOT.toCall) ? "call" : "fold";
    expect(TUTORIAL_SPOT.correctAction).toBe(expected);
  });
});
