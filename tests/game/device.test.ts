import { describe, expect, it } from "vitest";
import {
  DEVICE_KEY,
  detectDeviceType,
  getOrCreateDeviceId,
  loadPlayed,
  savePlayed,
  type KeyValueStore,
} from "@/lib/game/device";
import type { SubmitResult } from "@/lib/game";

function memoryStore(init: Record<string, string> = {}): KeyValueStore & { data: Record<string, string> } {
  const data = { ...init };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = v;
    },
  };
}
const throwingStore: KeyValueStore = {
  getItem: () => {
    throw new Error("SecurityError");
  },
  setItem: () => {
    throw new Error("QuotaExceeded");
  },
};
const UUID = "3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e";

describe("getOrCreateDeviceId", () => {
  it("creates and stores an id once, then reuses it", () => {
    const store = memoryStore();
    let n = 0;
    const make = () => `${UUID.slice(0, -1)}${n++}`;
    const a = getOrCreateDeviceId(store, make);
    const b = getOrCreateDeviceId(store, make);
    expect(a).toBe(b);
    expect(store.data[DEVICE_KEY]).toBe(a);
    expect(n).toBe(1);
  });

  it("replaces a corrupted stored value", () => {
    const store = memoryStore({ [DEVICE_KEY]: "not-a-uuid" });
    expect(getOrCreateDeviceId(store, () => UUID)).toBe(UUID);
    expect(store.data[DEVICE_KEY]).toBe(UUID);
  });

  it("still returns an id when storage is blocked (private mode)", () => {
    expect(getOrCreateDeviceId(throwingStore, () => UUID)).toBe(UUID);
  });
});

const result: SubmitResult = {
  hands: [0, 1, 2, 3, 4].map((index) => ({
    index,
    estimate: 50,
    trueEquityPct: 40,
    error: 10,
    decision: "call",
    correctAction: "call",
    isKeySpot: index === 3,
  })),
  meanError: 10,
  meanAbsError: 10,
  keyDecisionCorrect: true,
  decisionsCorrect: 5,
  profile: { title: "Overconfident Shark", blurb: "x" },
};

describe("played records", () => {
  it("round-trips a result per table code (case-insensitive)", () => {
    const store = memoryStore();
    savePlayed(store, "k7q2", result);
    expect(loadPlayed(store, "K7Q2")).toEqual(result);
    expect(loadPlayed(store, "ABCD")).toBeNull();
  });

  it("returns null for corrupted or wrongly shaped records", () => {
    const store = memoryStore({ "aii:played:K7Q2": "{oops", "aii:played:ABCD": '{"hands":[]}' });
    expect(loadPlayed(store, "K7Q2")).toBeNull();
    expect(loadPlayed(store, "ABCD")).toBeNull();
  });

  it("never throws when storage is blocked", () => {
    expect(() => savePlayed(throwingStore, "K7Q2", result)).not.toThrow();
    expect(loadPlayed(throwingStore, "K7Q2")).toBeNull();
  });
});

describe("detectDeviceType", () => {
  it("coarse pointer → touch, otherwise mouse", () => {
    expect(detectDeviceType((q) => ({ matches: q === "(pointer: coarse)" }))).toBe("touch");
    expect(detectDeviceType(() => ({ matches: false }))).toBe("mouse");
    expect(detectDeviceType(undefined)).toBe("mouse");
  });
});
