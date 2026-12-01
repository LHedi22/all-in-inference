import type { SubmitResult } from "./submit";

/** The subset of Storage used here, so tests can pass an in-memory store. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const DEVICE_KEY = "aii:device-id";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Anonymous per-browser id (one response per session). If storage is blocked, a fresh id is
 * returned each time — the server's unique constraint still holds per id.
 */
export function getOrCreateDeviceId(store: KeyValueStore, makeId: () => string = () => crypto.randomUUID()): string {
  try {
    const existing = store.getItem(DEVICE_KEY);
    if (existing && UUID_RE.test(existing)) return existing;
  } catch {
    return makeId();
  }
  const id = makeId();
  try {
    store.setItem(DEVICE_KEY, id);
  } catch {
    // private mode / quota — keep the in-memory id
  }
  return id;
}

function playedKey(code: string): string {
  return `aii:played:${code.toUpperCase()}`;
}

/** Remembers this device's result at a table, for the "already played" screen. */
export function savePlayed(store: KeyValueStore, code: string, result: SubmitResult): void {
  try {
    store.setItem(playedKey(code), JSON.stringify(result));
  } catch {
    // ignore — the server still enforces one seat per device
  }
}

function looksLikeResult(x: unknown): x is SubmitResult {
  if (!x || typeof x !== "object") return false;
  const r = x as Partial<SubmitResult>;
  return (
    Array.isArray(r.hands) &&
    r.hands.length > 0 &&
    typeof r.meanError === "number" &&
    typeof r.meanAbsError === "number" &&
    typeof r.keyDecisionCorrect === "boolean" &&
    typeof r.profile?.title === "string"
  );
}

export function loadPlayed(store: KeyValueStore, code: string): SubmitResult | null {
  try {
    const raw = store.getItem(playedKey(code));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return looksLikeResult(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** Side variable for the limitations slide: touch screens vs mouse. */
export function detectDeviceType(
  matchMedia: ((query: string) => { matches: boolean }) | undefined,
): "touch" | "mouse" {
  return matchMedia?.("(pointer: coarse)").matches ? "touch" : "mouse";
}
