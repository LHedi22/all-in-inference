import type { SubmitDb } from "./submit";

/**
 * Practice table for local testing and rehearsal. "DEMO" can never be a real join code
 * (the code alphabet has no "O"). Off unless ALLOW_DEMO_TABLE=1, because it reveals the true
 * odds without storing anything — students must not be able to "practise" the study hands.
 */
export const DEMO_CODE = "DEMO";

export function demoTableEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.ALLOW_DEMO_TABLE === "1";
}

/** A SubmitDb that accepts everything and stores nothing. */
export const demoSubmitDb: SubmitDb = {
  async findSessionByCode(code) {
    return code === DEMO_CODE ? { id: "demo", status: "open", handSetVersion: "v1" } : null;
  },
  async insertResponse() {
    return { ok: true, id: "demo" };
  },
};
