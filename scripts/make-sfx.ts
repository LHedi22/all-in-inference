/** Renders the original synthesised sound effects to public/sfx/*.wav. Run: pnpm sfx */
import { mkdirSync, writeFileSync } from "node:fs";
import { encodeWav, SFX, SFX_RATE } from "../lib/sfx/synth";

const dir = new URL("../public/sfx/", import.meta.url);
mkdirSync(dir, { recursive: true });
for (const [name, make] of Object.entries(SFX)) {
  const bytes = encodeWav(make(244), SFX_RATE);
  writeFileSync(new URL(`${name}.wav`, dir), bytes);
  console.log(`public/sfx/${name}.wav  ${bytes.length} bytes`);
}
