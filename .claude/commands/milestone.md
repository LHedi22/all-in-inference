---
description: Plan and build a milestone from docs/MILESTONES.md
argument-hint: <milestone number, e.g. 1 or M1>
---

Work on milestone **$ARGUMENTS** of All-In Inference.

1. Read `CLAUDE.md`, `docs/MILESTONES.md` (the section for $ARGUMENTS), and whichever of `docs/ARCHITECTURE.md`, `docs/DESIGN.md`, `docs/IDEA.md` the milestone touches.
2. Check that the milestones it depends on are done. If not, say which boxes are still open and stop.
3. Write a short plan: the files you will create or change, the tests you will write, and any open question. Ask me only if something in the docs is ambiguous or contradictory; otherwise proceed.
4. Implement task by task. For engine code (`lib/stats`, `lib/poker`, `lib/sim`), write the tests first.
5. After each task: run `pnpm typecheck && pnpm lint && pnpm test`, fix failures, tick the box in `docs/MILESTONES.md`, and make a small commit.
6. Before closing the milestone, run the matching reviewer agent(s): `stats-reviewer` for stats/sim, `poker-reviewer` for poker, `casino-ui-reviewer` for any UI. Fix what they report.
7. Finish with a summary: what was built, the "Done when" criteria with ✅/❌, and anything I need to do by hand (accounts, keys, phone testing).
