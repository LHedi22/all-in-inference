# Milestones — All-In Inference

Work top to bottom. The current milestone is the first one with unchecked boxes. Each milestone ends with its **Done when** criteria all true and `pnpm typecheck && pnpm lint && pnpm test` green.

Start any milestone in Claude Code with `/milestone <number>`.

Order rationale: the graded core (stats + poker engines) comes first and is tested in isolation; the casino look comes before screens so every screen is built in-style from day one; data collection and slides get real time at the end.

| # | Milestone | Est. | Depends on |
| --- | --- | --- | --- |
| M0 | Project setup | 0.5 day | — |
| M1 | Stats engine | 1.5 days | M0 |
| M2 | Poker engine + hand file | 1.5 days | M0 |
| M3 | Casino design system | 1.5 days | M0 |
| M4 | Backend: Supabase + submit action | 1 day | M2 |
| M5 | Player flow | 2 days | M3, M4 |
| M6 | Live dashboard ("Pit Boss Board") | 1.5 days | M1, M3, M4 |
| M7 | Simulation lab ("The Back Room") | 1 day | M1, M2, M3 |
| M8 | Hardening + demo safety | 1 day | M5, M6 |
| M9 | Data collection + presentation | 2 days | M8 |

M1, M2 and M3 can run in parallel (one partner on engines, one on design).

---

## M0 — Project setup
- [x] `create-next-app` (TypeScript, App Router, Tailwind, ESLint) with pnpm
- [x] Install: shadcn/ui, framer-motion, zod, @supabase/supabase-js, @supabase/ssr, pokersolver, jstat, recharts, comlink, qrcode.react
- [x] Dev deps: vitest, @vitest/coverage-v8, playwright, tsx, prettier
- [x] Scripts in package.json: `typecheck`, `lint`, `test`, `test:e2e`, `equity`
- [x] Folder skeleton from `CLAUDE.md`; `.env.example` with `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- [ ] GitHub repo + Vercel project connected; first deploy of the blank app
- [x] GitHub Action: typecheck, lint, test on every push

**Done when:** a pushed commit deploys to Vercel and CI runs green.

## M1 — Stats engine (`lib/stats`)
- [x] `describe(xs)`: n, mean, sd (n−1), se
- [x] `tMeanInference` with `alt: greater | less | two-sided`
- [x] `zPropInference` (Wald CI, p₀ in test SE)
- [x] `checks`: sample size, success/failure counts, 3-SD outliers
- [x] `interpret()`: plain-language sentences, banned wording enforced by a test
- [x] Tests: ≥ 3 textbook/course examples reproduced to 4 decimals; edge cases (n = 1, sd = 0, p̂ = 0 or 1)
- [ ] Cross-check one random dataset with R/Excel and save the expected numbers as a fixture

**Done when:** coverage of `lib/stats` ≥ 95% and `stats-reviewer` agent finds no issues.

## M2 — Poker engine + hand file (`lib/poker`)
- [x] Card/deck types and parsing (`"Ah"`, `"Td"`)
- [x] Exact equity by enumeration vs one random hand (ties = ½)
- [x] Monte Carlo equity (used later by the lab) with its own CI
- [x] `potOdds`, `correctAction`
- [x] `scripts/compute-equity.ts` → `hands/v1.json`
- [x] Choose the 5 spots: mix of strong / weak / near-50%, all post-flop; one key spot ≥ 10 pp from its pot-odds threshold
- [x] Tests: known matchups, symmetry (hero + villain = 1), Monte Carlo within 0.2 pp of exact

**Done when:** `hands/v1.json` is committed, spots reviewed by both partners, `poker-reviewer` agent passes.

## M3 — Casino design system (`components/casino`)
- [x] Color tokens + fonts from `docs/DESIGN.md` wired into Tailwind and `globals.css`
- [x] Textures: night spotlight background, felt with vignette + noise, Deco corner ornament SVG
- [x] Components: `NeonMarquee`, `FeltTable`, `PlayingCard` (+ flip), `Chip`/`ChipStack`, `ChipSlider`, `ActionButtons`, `DealerButton`, `Scoreboard`, `VerdictStamp`, `DecoPanel`, `RouletteLoader`, `SoundToggle`
- [x] shadcn primitives restyled (button, dialog, tabs, toggle)
- [x] `/styleguide` page showing every component and state
- [x] Reduced-motion handling; contrast checked
- [x] Lobby page `/` with marquee and TAKE A SEAT

**Done when:** opening `/` and `/styleguide` feels like a casino floor, and `casino-ui-reviewer` passes.

## M4 — Backend: Supabase + submit action
- [x] Migrations: `sessions`, `responses`, `answers`, enums, unique constraint
- [x] RLS policies exactly as in `docs/ARCHITECTURE.md`
- [x] Supabase clients: server (service role), browser (anon), SSR auth helper
- [x] Host magic-link login; `/host` page to create a session (title, μ₀, p₀, α, confidence) and get a join code
- [x] `submitResponse` Server Action: zod → session open → recompute derived values → quality flags → transactional insert → result payload
- [x] Per-IP rate limit
- [x] Tests for the action's pure parts (scoring, flags)

**Done when:** a script can submit a response and it appears in Supabase with correct derived values; anon cannot insert directly.

## M5 — Player flow (`/play/[code]`)
- [x] Device ID in localStorage; "already played" screen
- [x] Seat screen: played-before question + tutorial hand (not stored)
- [x] Hands 1–5 on the felt table with deal animations, ChipSlider, CALL/FOLD, DealerButton progress
- [x] Time per hand recorded
- [x] Submit → result card (true vs guessed per hand, average error, profile) with reveal animation
- [x] Share result card as an image
- [x] Closed-session and invalid-code screens
- [ ] Mobile testing on a real phone (iOS + Android)

**Done when:** a full game on a phone takes ~1 minute, feels like sitting at a casino table, and writes one correct row.

## M6 — Live dashboard (`/host/[code]`)
- [x] Realtime subscription + initial load; live player counter
- [x] QR code panel ("SCAN TO PLAY")
- [x] Overconfidence Table: chip-stack histogram, zero line, CI bracket, Scoreboard tiles, VerdictStamp
- [x] Decision Table: p̂ gauge, CI bracket, tiles, stamp
- [x] Assumption bulbs + interpretation text under each panel
- [x] Toggle: include flagged rows; show count excluded
- [x] Close session button; CSV export
- [x] Projector mode (big type, full screen)

**Done when:** 10 phones playing at once update the board within ~1 s and the numbers match the CSV recomputed in Excel.

## M7 — Simulation lab (`/host/[code]/lab`)
- [x] `lib/sim`: bootstrap sampling, CI coverage run, Type I error run, Monte Carlo equity run (seeded RNG for reproducible demos)
- [x] Web Worker via Comlink; progress streaming
- [x] Coverage tab: 100 intervals ladder, misses in neon red, coverage counter; sliders for n and confidence
- [x] False Alarms tab: simulate calibrated players, rejection rate vs α
- [x] House Odds tab: Monte Carlo estimate + CI converging to the exact equity of a chosen spot
- [x] Tests for `lib/sim` (coverage ≈ nominal within tolerance over many runs)

**Done when:** each tab runs smoothly on a laptop with no UI freeze and results match theory.

## M8 — Hardening + demo safety
- [x] Offline fixture session (seeded JSON) selectable on the dashboard
- [x] Error boundaries and empty states in casino style
- [x] Playwright e2e: create session → play → appears on dashboard
- [x] Accessibility pass: keyboard, focus states, contrast, reduced motion
- [x] Performance: Lighthouse mobile ≥ 85 on `/play`
- [x] Sound effects added (muted by default)
- [x] README with setup, screenshots and how to run a session

**Done when:** a full rehearsal works with Wi-Fi on and off.

## M9 — Data collection + presentation
- [ ] Run sessions on campus / at an IEEE SMU or club event; target n ≥ 50
- [ ] Close the session; export CSV; verify numbers in Excel/R
- [ ] Build the 6 slides (Title & motivation · Data · Mean · Proportion · Interpretation & conclusion · Live demo)
- [ ] State assumptions and limitations (convenience sample, device type, flagged exclusions, one-sided test vs two-sided CI)
- [ ] Rehearse the live demo with a fresh session + fallback ready

**Done when:** slides are final, numbers on slides = numbers on the closed session, demo rehearsed twice.
