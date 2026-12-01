import type { HandFile } from "../poker/hand-file";
import { qualityFlags } from "./flags";
import { classifyProfile, type Profile } from "./profile";
import { orderAnswers, scoreAnswers, type AnswerInput, type ScoredHand } from "./scoring";

export interface SubmitInput {
  code: string;
  deviceId: string;
  playedBefore: boolean;
  deviceType: "touch" | "mouse";
  answers: AnswerInput[];
}

export interface SessionLookup {
  id: string;
  status: "open" | "closed";
  handSetVersion: string;
}

export interface ResponseRow {
  sessionId: string;
  deviceId: string;
  meanError: number;
  keyDecisionCorrect: boolean;
  playedBefore: boolean;
  deviceType: "touch" | "mouse";
  flagged: boolean;
  answers: AnswerInput[];
}

export type InsertError = "already_played" | "session_closed" | "server_error";

/** The database operations submit needs; injected so the core is testable and reusable by scripts. */
export interface SubmitDb {
  findSessionByCode(code: string): Promise<SessionLookup | null>;
  /** Inserts the response and its answers in one transaction. */
  insertResponse(row: ResponseRow): Promise<{ ok: true; id: string } | { ok: false; error: InsertError }>;
}

export type SubmitErrorCode = "invalid_code" | "rate_limited" | "invalid_input" | InsertError;

export interface SubmitResult {
  hands: ScoredHand[];
  meanError: number;
  meanAbsError: number;
  keyDecisionCorrect: boolean;
  decisionsCorrect: number;
  profile: Profile;
}

export type SubmitResponse =
  | { ok: true; result: SubmitResult }
  | { ok: false; error: SubmitErrorCode; message: string };

export const ERROR_MESSAGES: Record<SubmitErrorCode, string> = {
  invalid_code: "That table code doesn't exist. Check the code on the screen.",
  session_closed: "This table is closed — no more hands are being dealt.",
  already_played: "You've already played at this table. One seat per player.",
  rate_limited: "Too many tries from this network. Wait a minute and try again.",
  invalid_input: "Something was off with your answers. Please play the hands again.",
  server_error: "The dealer dropped the cards. Please try again.",
};

function fail(error: SubmitErrorCode): SubmitResponse {
  return { ok: false, error, message: ERROR_MESSAGES[error] };
}

/**
 * Validated input → session open? → recompute derived values from the hand file →
 * quality flags → transactional insert → result card data.
 */
export async function submitResponseCore(
  db: SubmitDb,
  input: SubmitInput,
  deps: { handFiles: Record<string, HandFile> },
): Promise<SubmitResponse> {
  const session = await db.findSessionByCode(input.code);
  if (!session) return fail("invalid_code");
  if (session.status !== "open") return fail("session_closed");
  const file = deps.handFiles[session.handSetVersion];
  if (!file) return fail("server_error");

  let answers: AnswerInput[];
  try {
    answers = orderAnswers(file, input.answers);
  } catch {
    return fail("invalid_input");
  }
  const score = scoreAnswers(file, answers);
  const { flagged } = qualityFlags(answers);

  const inserted = await db.insertResponse({
    sessionId: session.id,
    deviceId: input.deviceId,
    meanError: score.meanError,
    keyDecisionCorrect: score.keyDecisionCorrect,
    playedBefore: input.playedBefore,
    deviceType: input.deviceType,
    flagged,
    answers,
  });
  if (!inserted.ok) return fail(inserted.error);

  return {
    ok: true,
    result: {
      hands: score.hands,
      meanError: score.meanError,
      meanAbsError: score.meanAbsError,
      keyDecisionCorrect: score.keyDecisionCorrect,
      decisionsCorrect: score.decisionsCorrect,
      profile: classifyProfile(score.meanError, score.meanAbsError),
    },
  };
}
