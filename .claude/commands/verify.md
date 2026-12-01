---
description: Run every check and report what is broken
---

Run, in order, and stop to fix anything that fails:

1. `pnpm typecheck`
2. `pnpm lint`
3. `pnpm test`
4. `pnpm build`

Then report a short table: check · status · what you fixed. Do not mark anything as passing that you did not actually run.
