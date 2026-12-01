import { describe, expect, it } from "vitest";
import handFile from "@/hands/v1.json";
import { handFileSchema } from "@/lib/poker/hand-file";
import { submitResponseCore, type SubmitDb, type SubmitInput } from "@/lib/game";
import { submitResponseSchema } from "@/app/actions/submit-response-schema";

const file = handFileSchema.parse(handFile);
const SESSION = { id: "11111111-1111-4111-8111-111111111111", status: "open" as const, handSetVersion: "v1" };

function input(over: Partial<SubmitInput> = {}): SubmitInput {
  return {
    code: "K7Q2",
    deviceId: "22222222-2222-4222-8222-222222222222",
    playedBefore: true,
    deviceType: "touch",
    answers: file.spots.map((s, i) => ({
      handIndex: i,
      estimate: 40 + i,
      decision: s.correctAction,
      timeMs: 4000,
    })),
    ...over,
  };
}

function fakeDb(over: Partial<SubmitDb> = {}) {
  const inserted: Parameters<SubmitDb["insertResponse"]>[0][] = [];
  const db: SubmitDb = {
    findSessionByCode: async (code) => (code === "K7Q2" ? SESSION : null),
    insertResponse: async (row) => {
      inserted.push(row);
      return { ok: true, id: "33333333-3333-4333-8333-333333333333" };
    },
    ...over,
  };
  return { db, inserted };
}

describe("submitResponseCore", () => {
  it("computes derived values on the server and inserts one response + 5 answers", async () => {
    const { db, inserted } = fakeDb();
    const res = await submitResponseCore(db, input(), { handFiles: { v1: file } });
    expect(res.ok).toBe(true);
    expect(inserted).toHaveLength(1);
    const row = inserted[0];
    const expectedMean =
      file.spots.reduce((a, s, i) => a + (40 + i - s.trueEquity * 100), 0) / 5;
    expect(row.meanError).toBeCloseTo(expectedMean, 10);
    expect(row.keyDecisionCorrect).toBe(true);
    expect(row.flagged).toBe(false);
    expect(row.sessionId).toBe(SESSION.id);
    expect(row.answers).toHaveLength(5);
    if (res.ok) {
      expect(res.result.meanError).toBeCloseTo(expectedMean, 10);
      expect(res.result.hands).toHaveLength(5);
      expect(res.result.profile.title).toBeTruthy();
    }
  });

  it("ignores any client attempt to send derived values", async () => {
    const { db, inserted } = fakeDb();
    const sneaky = { ...input(), meanError: -99, keyDecisionCorrect: false, flagged: false };
    const parsed = submitResponseSchema.parse(sneaky);
    await submitResponseCore(db, parsed, { handFiles: { v1: file } });
    expect(inserted[0].meanError).not.toBe(-99);
    expect(inserted[0].keyDecisionCorrect).toBe(true);
  });

  it("unknown code → invalid_code", async () => {
    const { db, inserted } = fakeDb();
    const res = await submitResponseCore(db, input({ code: "ZZZZ" }), { handFiles: { v1: file } });
    expect(res).toMatchObject({ ok: false, error: "invalid_code" });
    expect(inserted).toHaveLength(0);
  });

  it("closed session → session_closed", async () => {
    const { db } = fakeDb({ findSessionByCode: async () => ({ ...SESSION, status: "closed" }) });
    const res = await submitResponseCore(db, input(), { handFiles: { v1: file } });
    expect(res).toMatchObject({ ok: false, error: "session_closed" });
  });

  it("unique violation → already_played", async () => {
    const { db } = fakeDb({ insertResponse: async () => ({ ok: false, error: "already_played" }) });
    const res = await submitResponseCore(db, input(), { handFiles: { v1: file } });
    expect(res).toMatchObject({ ok: false, error: "already_played" });
  });

  it("session closed between lookup and insert → session_closed", async () => {
    const { db } = fakeDb({ insertResponse: async () => ({ ok: false, error: "session_closed" }) });
    const res = await submitResponseCore(db, input(), { handFiles: { v1: file } });
    expect(res).toMatchObject({ ok: false, error: "session_closed" });
  });

  it("unknown hand set version → server_error", async () => {
    const { db } = fakeDb({ findSessionByCode: async () => ({ ...SESSION, handSetVersion: "v9" }) });
    const res = await submitResponseCore(db, input(), { handFiles: { v1: file } });
    expect(res).toMatchObject({ ok: false, error: "server_error" });
  });
});

describe("submitResponseSchema", () => {
  it("accepts a valid payload and upper-cases the code", () => {
    const p = submitResponseSchema.parse({ ...input(), code: "k7q2" });
    expect(p.code).toBe("K7Q2");
  });

  it.each([
    ["estimate > 100", { answers: input().answers.map((a) => ({ ...a, estimate: 101 })) }],
    ["fractional estimate", { answers: input().answers.map((a) => ({ ...a, estimate: 50.5 })) }],
    ["4 answers", { answers: input().answers.slice(0, 4) }],
    ["duplicate hand", { answers: input().answers.map((a) => ({ ...a, handIndex: 0 })) }],
    ["bad decision", { answers: input().answers.map((a) => ({ ...a, decision: "raise" })) }],
    ["negative time", { answers: input().answers.map((a) => ({ ...a, timeMs: -1 })) }],
    ["device id not a uuid", { deviceId: "abc" }],
    ["bad code", { code: "K7-Q2" }],
    ["bad device type", { deviceType: "tv" }],
  ])("rejects %s", (_, over) => {
    expect(submitResponseSchema.safeParse({ ...input(), ...over }).success).toBe(false);
  });
});
