/** Writes fixtures/offline-session.json (seeded, reproducible). Run: pnpm fixture */
import { writeFileSync } from "node:fs";
import { buildOfflineSession } from "../lib/game/offline-session-build";

const out = new URL("../fixtures/offline-session.json", import.meta.url);
writeFileSync(out, `${JSON.stringify(buildOfflineSession(), null, 2)}\n`);
console.log(`wrote ${out.pathname}`);
