import type { AnswerInput } from "./scoring";

/** A hand answered faster than this is "rushed" (docs/ARCHITECTURE.md, Data quality). */
export const RUSHED_MS = 1500;
/** This many rushed hands flag the response. */
export const RUSHED_HANDS_TO_FLAG = 2;

export type FlagReason = "rushed" | "same-estimate";

/** Flag, never delete: flagged rows are excluded from inference by default. */
export function qualityFlags(answers: readonly AnswerInput[]): {
  flagged: boolean;
  reasons: FlagReason[];
} {
  const reasons: FlagReason[] = [];
  const rushed = answers.filter((a) => a.timeMs < RUSHED_MS).length;
  if (rushed >= RUSHED_HANDS_TO_FLAG) reasons.push("rushed");
  if (answers.length > 1 && answers.every((a) => a.estimate === answers[0].estimate)) {
    reasons.push("same-estimate");
  }
  return { flagged: reasons.length > 0, reasons };
}
