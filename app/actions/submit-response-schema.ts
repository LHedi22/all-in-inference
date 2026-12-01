import { z } from "zod";

/** Shared by the submitResponse action and the player form (M5). Unknown keys are stripped. */
export const answerSchema = z.object({
  handIndex: z.number().int().min(0).max(4),
  estimate: z.number().int().min(0).max(100),
  decision: z.enum(["call", "fold"]),
  timeMs: z.number().int().min(0).max(30 * 60 * 1000),
});

export const sessionCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{4,8}$/, "Table codes are 4–8 letters or digits");

export const submitResponseSchema = z.object({
  code: sessionCodeSchema,
  deviceId: z.uuid(),
  playedBefore: z.boolean(),
  deviceType: z.enum(["touch", "mouse"]),
  answers: z
    .array(answerSchema)
    .length(5)
    .refine((as) => new Set(as.map((a) => a.handIndex)).size === as.length, {
      message: "One answer per hand",
    }),
});

export type SubmitResponseInput = z.infer<typeof submitResponseSchema>;
