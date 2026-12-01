import { z } from "zod";
import { parseCards } from "./cards";
import { potOdds } from "./odds";

const cardString = z.string().regex(/^[2-9TJQKA][cdhs]$/, "card like 'Ah'");

export const spotSchema = z.object({
  index: z.number().int().min(0).max(4),
  hero: z.tuple([cardString, cardString]),
  board: z.array(cardString).min(3).max(4),
  pot: z.number().positive(),
  toCall: z.number().positive(),
  /** Exact P(win) + ½·P(tie) vs one random hand. */
  trueEquity: z.number().min(0).max(1),
  correctAction: z.enum(["call", "fold"]),
  isKeySpot: z.boolean(),
});

export const handFileSchema = z
  .object({
    version: z.string(),
    spots: z.array(spotSchema).length(5),
  })
  .superRefine((file, ctx) => {
    file.spots.forEach((s, i) => {
      if (s.index !== i) ctx.addIssue({ code: "custom", message: `spot ${i} has index ${s.index}` });
      try {
        parseCards([...s.hero, ...s.board]);
      } catch (e) {
        ctx.addIssue({ code: "custom", message: `spot ${i}: ${(e as Error).message}` });
      }
    });
    file.spots.forEach((s, i) => {
      const expected = s.trueEquity > potOdds(s.pot, s.toCall) ? "call" : "fold";
      if (s.correctAction !== expected) {
        ctx.addIssue({ code: "custom", message: `spot ${i}: correctAction should be ${expected}` });
      }
    });
    const keys = file.spots.filter((s) => s.isKeySpot);
    if (keys.length !== 1) {
      ctx.addIssue({ code: "custom", message: `expected exactly 1 key spot, got ${keys.length}` });
    } else if (keySpotMargin(keys[0]) < KEY_SPOT_MIN_MARGIN) {
      ctx.addIssue({ code: "custom", message: "key spot is < 10 pp from its pot-odds threshold" });
    }
  });

export type Spot = z.infer<typeof spotSchema>;
export type HandFile = z.infer<typeof handFileSchema>;

/** Minimum distance between the key spot's equity and its pot-odds threshold. */
export const KEY_SPOT_MIN_MARGIN = 0.1;

export function keySpotMargin(spot: Pick<Spot, "trueEquity" | "pot" | "toCall">): number {
  return Math.abs(spot.trueEquity - potOdds(spot.pot, spot.toCall));
}
