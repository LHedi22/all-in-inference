---
description: Make a screen feel more like a casino, following docs/DESIGN.md
argument-hint: <route or component, e.g. /play/[code] or ChipSlider>
---

Polish **$ARGUMENTS** so it feels like a high-stakes casino at night.

1. Read `docs/DESIGN.md` fully.
2. Open the route/component and list every place it falls short of the design system: default shadcn styling, flat backgrounds, missing textures, missing motion, wrong fonts or colors, weak hierarchy, numbers not in the mono scoreboard style.
3. Fix them using only the tokens and `components/casino/` components. Add a new casino component only if none fits, and add it to `/styleguide`.
4. Keep it usable: mobile-first for player screens, projector-readable for host screens, `prefers-reduced-motion` respected, text contrast ≥ 4.5:1, no flashing faster than 3 times per second, no money language.
5. Run `pnpm typecheck && pnpm lint`, then summarise what changed.
