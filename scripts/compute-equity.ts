/**
 * Computes exact equities for the study spots and writes hands/v1.json.
 * Run with `pnpm equity`. Never hand-edit the output.
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { correctAction, exactEquity, parseCards, potOdds } from "../lib/poker";
import { handFileSchema, KEY_SPOT_MIN_MARGIN, keySpotMargin, type HandFile } from "../lib/poker/hand-file";
import { SPOTS, VERSION } from "./spots";

const out: HandFile = {
  version: VERSION,
  spots: SPOTS.map((s, index) => {
    const t0 = performance.now();
    const r = exactEquity(parseCards(s.hero), parseCards(s.board));
    const ms = Math.round(performance.now() - t0);
    const action = correctAction(r.equity, s.pot, s.toCall);
    const odds = potOdds(s.pot, s.toCall);
    console.log(
      `#${index} ${s.hero.join(" ")} | ${s.board.join(" ")} | equity ${(r.equity * 100).toFixed(2)}% ` +
        `vs pot odds ${(odds * 100).toFixed(2)}% -> ${action.toUpperCase()}` +
        `${s.isKeySpot ? " [KEY]" : ""} (${r.total.toLocaleString()} outcomes, ${ms} ms) — ${s.label}`,
    );
    return {
      index,
      hero: s.hero,
      board: s.board,
      pot: s.pot,
      toCall: s.toCall,
      trueEquity: r.equity,
      correctAction: action,
      isKeySpot: s.isKeySpot,
    };
  }),
};

const parsed = handFileSchema.parse(out);
const key = parsed.spots.find((s) => s.isKeySpot)!;
const margin = keySpotMargin(key);
if (margin < KEY_SPOT_MIN_MARGIN) {
  throw new Error(
    `Key spot is only ${(margin * 100).toFixed(1)} pp from its pot-odds threshold (need ≥ ${KEY_SPOT_MIN_MARGIN * 100} pp)`,
  );
}
console.log(`Key spot margin: ${(margin * 100).toFixed(2)} pp`);

const file = path.join(import.meta.dirname, "..", "hands", `${VERSION}.json`);
writeFileSync(file, JSON.stringify(parsed, null, 2) + "\n");
console.log(`Wrote ${file}`);
