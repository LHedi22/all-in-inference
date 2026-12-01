# All-In Inference

A casino-themed poker decision game that measures how well students judge probability, then runs live confidence intervals and hypothesis tests on their answers, and uses simulation to show why those methods work. Built for the MATH244 (Probability & Statistics) inferential statistics project at SMU MedTech, presented in Week 14.

## Source of truth — read before working

| File | What it holds |
| --- | --- |
| `docs/IDEA.md` | The product concept, variables and presentation |
| `docs/ARCHITECTURE.md` | Stack, data model, engines, flows, security — follow it, don't redesign it |
| `docs/DESIGN.md` | The casino design system — every UI change must follow it |
| `docs/MILESTONES.md` | The build plan with checklists — the current milestone is the first unchecked one |

If a task conflicts with these docs, stop and ask before deviating. If a decision changes, update the doc in the same change.

## Stack

Next.js (App Router) + TypeScript strict · Tailwind CSS + shadcn/ui · Framer Motion · Supabase (Postgres, Realtime, Auth) · zod · pokersolver · jStat · Recharts · Comlink Web Workers · Vitest + Playwright · pnpm · Vercel.

## Commands

```bash
pnpm dev            # local dev server
pnpm build          # production build
pnpm typecheck      # tsc --noEmit
pnpm lint           # eslint
pnpm test           # vitest run
pnpm test:e2e       # playwright
pnpm equity         # tsx scripts/compute-equity.ts -> hands/v1.json
```

Run `pnpm typecheck && pnpm lint && pnpm test` before declaring any task done.

## Layout

```
app/play/[code]/        player game (mobile-first)
app/host/               host: sessions, live dashboard, simulation lab
app/actions/            Server Actions (all writes)
lib/stats/              t + z inference, assumption checks, interpret()
lib/poker/              cards, equity enumeration, pot odds
lib/sim/                bootstrap, CI coverage, Type I error, Monte Carlo equity
workers/                Web Workers wrapping lib/sim
components/casino/      design-system components (Card, Chip, FeltTable, Marquee…)
hands/v1.json           generated hand file — never hand-edit
supabase/migrations/    schema + RLS
tests/                  vitest + playwright
```

## Hard rules

1. **Correctness first.** `lib/stats` and `lib/poker` are graded. Pure functions, no I/O, 100% unit-tested. Never change a formula without a test that pins the expected number.
2. **The client never computes what gets stored.** `mean_error` and `key_decision_correct` are computed on the server in `submitResponse` from the hand file.
3. **No direct DB writes from the browser.** All writes go through Server Actions using the service-role key. Never expose that key to client code.
4. **Statistical wording.** Never write "95% chance μ is in the interval" or "accept H₀". Use "We are 95% confident…" and "fail to reject H₀". This lives in `interpret()` — reuse it.
5. **Not gambling.** Chips are points. Never add real money, wagering, deposits or prize language.
6. **Casino UI, always.** Use the tokens and components in `docs/DESIGN.md`. No default shadcn grey screens shipped. Respect `prefers-reduced-motion` and keep text contrast ≥ 4.5:1.
7. **No secrets in git.** `.env.local` only; keep `.env.example` updated.

## Code style

- TypeScript strict, no `any`. Named exports. Small files.
- Server Components by default; `'use client'` only where interaction needs it.
- zod schemas live next to the action that uses them and are shared with forms.
- Numbers shown to users: estimates and errors in percentage points with 1 decimal; p-values to 4 decimals (`< 0.0001` below that).

## Workflow

- Work one milestone at a time (`/milestone <n>`). Plan first, then implement, then verify.
- After finishing a task, tick its box in `docs/MILESTONES.md`.
- Small commits with clear messages, one concern each.
- Use the `stats-reviewer`, `poker-reviewer` and `casino-ui-reviewer` agents before closing a milestone that touches their area.
