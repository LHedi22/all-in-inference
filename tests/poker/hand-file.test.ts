import { describe, expect, it } from "vitest";
import handFile from "@/hands/v1.json";
import { correctAction, exactEquity, parseCards } from "@/lib/poker";
import { handFileSchema, KEY_SPOT_MIN_MARGIN, keySpotMargin } from "@/lib/poker/hand-file";
import { SPOTS } from "@/scripts/spots";

describe("hands/v1.json", () => {
  const file = handFileSchema.parse(handFile);

  it("matches the schema: 5 spots, exactly one key spot", () => {
    expect(file.version).toBe("v1");
    expect(file.spots).toHaveLength(5);
    expect(file.spots.filter((s) => s.isKeySpot)).toHaveLength(1);
  });

  it("is in sync with scripts/spots.ts", () => {
    file.spots.forEach((s, i) => {
      expect(s.hero).toEqual(SPOTS[i].hero);
      expect(s.board).toEqual(SPOTS[i].board);
      expect(s.pot).toBe(SPOTS[i].pot);
      expect(s.toCall).toBe(SPOTS[i].toCall);
      expect(s.isKeySpot).toBe(SPOTS[i].isKeySpot);
    });
  });

  it("all spots are post-flop", () => {
    for (const s of file.spots) expect([3, 4]).toContain(s.board.length);
  });

  it("equities and actions recompute exactly", () => {
    for (const s of file.spots) {
      const r = exactEquity(parseCards(s.hero), parseCards(s.board));
      expect(s.trueEquity).toBe(r.equity);
      expect(s.correctAction).toBe(correctAction(r.equity, s.pot, s.toCall));
    }
  }, 30_000);

  it("key spot is at least 10 pp from its pot-odds threshold", () => {
    const key = file.spots.find((s) => s.isKeySpot)!;
    expect(keySpotMargin(key)).toBeGreaterThanOrEqual(KEY_SPOT_MIN_MARGIN);
  });

  it("mixes strong, weak and near-50% hands and both actions", () => {
    const eq = file.spots.map((s) => s.trueEquity);
    expect(eq.some((e) => e >= 0.7)).toBe(true);
    expect(eq.some((e) => e <= 0.3)).toBe(true);
    expect(eq.some((e) => Math.abs(e - 0.5) <= 0.1)).toBe(true);
    const actions = new Set(file.spots.map((s) => s.correctAction));
    expect(actions).toEqual(new Set(["call", "fold"]));
  });
});

describe("handFileSchema rejects bad files", () => {
  const good = handFileSchema.parse(handFile);
  it("two key spots", () => {
    const bad = { ...good, spots: good.spots.map((s) => ({ ...s, isKeySpot: true })) };
    expect(handFileSchema.safeParse(bad).success).toBe(false);
  });
  it("duplicate card", () => {
    const spots = good.spots.map((s, i) => (i === 0 ? { ...s, board: [s.hero[0], ...s.board.slice(1)] } : s));
    expect(handFileSchema.safeParse({ ...good, spots }).success).toBe(false);
  });
  it("correctAction inconsistent with equity", () => {
    const spots = good.spots.map((s, i) =>
      i === 0 ? { ...s, correctAction: s.correctAction === "call" ? ("fold" as const) : ("call" as const) } : s,
    );
    expect(handFileSchema.safeParse({ ...good, spots }).success).toBe(false);
  });
  it("wrong index", () => {
    const spots = good.spots.map((s, i) => (i === 0 ? { ...s, index: 3 } : s));
    expect(handFileSchema.safeParse({ ...good, spots }).success).toBe(false);
  });
});
