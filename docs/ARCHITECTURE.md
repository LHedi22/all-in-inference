# Architecture — All-In Inference

Guiding rule: everything that must be correct (true equities, correct decisions, formulas) is fixed and unit-tested ahead of time; everything live (dashboard numbers, simulations) is recomputed in the browser from raw responses.

## Key decisions

| Decision | Choice | Why |
| --- | --- | --- |
| Architecture | Modular monolith: one Next.js app (App Router) | Two people, ~2 weeks; nothing extra to deploy |
| Database + realtime | Supabase (Postgres + Realtime + Auth) | Live updates without a WebSocket server |
| Hosting | Vercel + Supabase cloud | Free tiers, preview URL per branch |
| Writes | Server Actions + zod + service-role key | Data can't be forged from the browser |
| Dashboard reads | Realtime subscription + client-side recompute | n < ~1,000, recomputing is instant |
| Hand equities | Precomputed offline, committed in `hands/v1.json` | Same 5 hands for everyone |
| Stats | Hand-written TS; jStat only for quantiles/CDFs | Formulas visible and explainable |
| Simulation lab | Browser Web Worker | No server cost, UI never freezes |
| Player identity | Anonymous `device_id`, one response per session | Independence assumption |
| Host identity | Supabase magic link | Only hosts create/close/export sessions |

## System

```
Player phone (/play/[code]) --answers--> submitResponse (Server Action, Vercel)
                                              | uses lib/poker + hands/v1.json
                                              v insert (service role)
                                         Supabase Postgres (RLS)
                                              | insert event
                                              v
                                         Supabase Realtime --pushes rows--> Host dashboard (/host/[code])
Shared engines (lib/stats, lib/sim) are bundled into the browser for the dashboard and the Simulation lab (Web Worker).
```

## Data model

**sessions**
| Column | Type | Notes |
| --- | --- | --- |
| id | uuid PK | |
| code | text unique | Join code, e.g. `/play/K7Q2` |
| title | text | |
| host_id | uuid FK auth.users | |
| hand_set_version | text | e.g. `v1` |
| mu0 | numeric default 0 | H₀ for mean estimation error (pp) |
| p0 | numeric default 0.5 | H₀ for correct-decision proportion |
| alpha | numeric default 0.05 | |
| conf_level | numeric default 0.95 | |
| status | enum open/closed | Closed rejects new responses |
| created_at | timestamptz | |

**responses** — one per player per session (unit of analysis)
| Column | Type | Notes |
| --- | --- | --- |
| id | uuid PK | |
| session_id | uuid FK | UNIQUE(session_id, device_id) |
| device_id | text | Random UUID from localStorage |
| mean_error | numeric | Computed on server |
| key_decision_correct | boolean | Computed on server |
| played_before | boolean | Side variable |
| device_type | enum touch/mouse | Limitations slide |
| flagged | boolean default false | Excluded from inference by default |
| created_at | timestamptz | |

**answers** — raw per-hand inputs, PK (response_id, hand_index)
| Column | Type | Notes |
| --- | --- | --- |
| response_id | uuid FK | |
| hand_index | smallint 0–4 | |
| estimate | smallint 0–100 | Win-chance guess, % |
| decision | enum call/fold | |
| time_ms | integer | Rushed-answer flag only |

## Poker engine (`lib/poker`)

- 5 spots, all post-flop (flop or turn), heads-up vs **one opponent holding a random hand** (players are told the opponent's cards are random and they go all-in whatever they hold).
- Hand evaluation is a small custom 7-card evaluator (`lib/poker/evaluate.ts`) fast enough for exact enumeration; `pokersolver` is used only as a test oracle for it.
- The key spot must give the same correct action under any reasonable read of the opponent (e.g. also vs "any pair"), so the proportion measures decision quality, not whether students noticed the random-hand rule.
- Equity = P(win) + ½·P(tie), by **exact enumeration** over all opponent hands × all runouts (flop ≈ 1,081 × 990 ≈ 1.07M evaluations; turn ≈ 45k). No preflop spots.
- Correct decision: call iff equity > pot odds = toCall / (pot + toCall).
- Exactly one **key spot** (`isKeySpot: true`) for the categorical variable; its equity ≥ 10 pp away from the pot-odds threshold.
- Spot mix: strong, weak and near-50% hands.
- `scripts/compute-equity.ts` writes `hands/v1.json`:

```json
{ "version": "v1", "spots": [ { "index": 0, "hero": ["Ah","Kh"], "board": ["Qh","7c","2h"], "pot": 100, "toCall": 50, "trueEquity": 0.0, "correctAction": "call", "isKeySpot": false } ] }
```

- Tests: known matchups, hero + villain equity = 1, Monte Carlo (1M) within 0.2 pp of exact.

## Stats engine (`lib/stats`)

Mean of estimation error (σ unknown):
- CI: x̄ ± t(α/2, n−1) · s/√n
- Test H₀: μ = μ₀ vs H₁: μ > μ₀; t = (x̄ − μ₀)/(s/√n); p = P(T(n−1) ≥ t)

Proportion of correct decisions:
- CI (Wald): p̂ ± z(α/2) · √(p̂(1−p̂)/n)
- Test H₀: p = p₀ vs H₁: p > p₀; z = (p̂ − p₀)/√(p₀(1−p₀)/n); p = P(Z ≥ z)

```ts
tMeanInference(xs, { mu0, alpha, conf, alt }) // -> { n, mean, sd, se, df, tCrit, ci, tStat, pValue, reject, checks }
zPropInference(successes, n, { p0, alpha, conf, alt }) // -> { n, pHat, se, zCrit, ci, zStat, pValue, reject, checks }
interpret(result, context) // -> plain-language sentences
```

Checks: mean n ≥ 30 (else warn + histogram), outliers beyond 3 SD; proportion n·p̂, n(1−p̂) ≥ 10 for CI and n·p₀, n(1−p₀) ≥ 10 for test.
Note on slides: a one-sided test at α corresponds to a (1−2α) two-sided interval.
Tests: reproduce ≥ 3 textbook/course examples to 4 decimals; cross-check one dataset against R or Excel.

## Simulation engine (`lib/sim`)

Pure functions, seeded with `mulberry32` (`lib/random.ts`) so every demo run is reproducible. Each run reports progress in chunks so the Web Worker can stream it to the lab.

- `normal(rng, mean, sd)`: Box–Muller normal draws. `bootstrapSample` / `bootstrapMeans`: resampling with replacement.
- `coverageRun({ n, conf, reps, population })`: draws `reps` samples of size n and builds the t interval x̄ ± t*·s/√n for each (same `describe` + `tCritical` as `lib/stats`). Population = normal(μ, σ), or **resample the class's own unflagged errors** (bootstrap world: the true mean is the class mean). With normal data the long-run capture rate is exactly `conf`.
- `falseAlarmRun({ n, sigma, mu0, alpha, reps })`: players whose true mean error is exactly μ₀, so H₀ is true ("perfectly calibrated" when μ₀ = 0), one-sided t test H₁: μ > μ₀ on each class; rejection rate ≈ α. `rejectionCurve(pValues, alphas)` gives the rate at every α from the same runs (p-values are uniform under H₀).
- `houseOddsRun({ hero, board, trials, conf })`: `lib/poker` `monteCarloEquity` in batches, pooled counts, estimate ± z*·`equitySe` (sample SD of the 1 / ½ / 0 deal outcomes over √n) at log-spaced checkpoints (10, 20, 50, …) converging to the exact equity in `hands/v1.json`.
- Tests: each interval / p-value equals `lib/stats` on the same sample; coverage and Type I rates within 4 SE of nominal over thousands of runs; Monte Carlo within 4 SE of exact with the CI shrinking like 1/√trials.

## Request flow

1. `/play/[code]` loads session + hand file; creates `device_id` if missing.
2. Player answers 5 spots; state stays client-side until submit.
3. `submitResponse`: zod → per-IP rate limit → session open? → recompute derived values → quality flags → insert responses + answers in one transaction (the `submit_response()` Postgres function, callable only by `service_role`; it re-checks the session is open under a row lock) → return result card data.
4. Postgres insert → Realtime → `/host/[code]` appends row → recomputes stats client-side.

## Security

- RLS on every table. `anon`: no insert/update. `anon` select: analytic columns of `responses` only (no `device_id`, no `answers`).
- Hosts (`auth.uid() = host_id`) manage only their sessions.
- Host magic link: set the Supabase "Magic Link" email template to `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/host` so the link works on any device or browser. `/auth/confirm` also accepts the default PKCE `?code=`, but that only works in the browser that requested the link.
- Unique (session_id, device_id) + per-IP rate limit in the action: 120 submissions per IP per minute, because a class on campus Wi-Fi shares one public IP (a 10/min limit blocked everyone after the 10th player).
- No personal data stored (no names, emails, IPs).

## Data quality (flag, never delete)

- Hand answered in < 1.5 s = rushed; ≥ 2 rushed hands → flagged.
- Same estimate on all 5 hands → flagged.
- Dashboard toggle to include flagged rows; slides report exclusions.
- Hand clock starts when the last card has landed (after the previous hand's exit), not at the tap.
- CALL/FOLD are ignored until the cards have landed and the slider was set on that hand: no default
  50% is ever recorded, and a double-tap cannot answer the next hand blind.

## Performance

- Lighthouse mobile (simulated slow 4G, production build, `pnpm lighthouse` against a running `ALLOW_DEMO_TABLE=1 pnpm start`), 2026-12-03:
  `/play/DEMO` performance 96, accessibility 100, best practices 100 (FCP/LCP 0.9 s, TBT 220 ms, CLS 0); lobby 100/100/100.
  Target ≥ 85 on `/play`.

## Known limitations (for the slides)

- Pot odds are shown on every hand (IDEA.md). They sit next to the slider and can anchor estimates
  (mean pot odds 41.7% vs mean true equity 51.9% → pulls μ down, against H₁), and they make the key
  decision a comparison with a displayed threshold.
- One practice hand with feedback (guess vs true chance) precedes the study; it can be skipped and
  skipping is not recorded.
- Fixed hand order for everyone; order/learning effects are part of the protocol, not separated.
- After submitting, each player sees the true odds of the five hands; neighbours in the room can see
  phones. Ask players to keep results private until the table closes. The share image omits per-hand odds.
- `time_ms` is measured on the client; it is used only for the rushed flag.

## Presentation safety

- Close session = frozen n. CSV export (responses + answers). Offline fixture session for the live demo if Wi-Fi fails.
  - CSV (`/host/[code]/export`, host only): one row per response, flagged rows included and marked; per hand `estimate_k, decision_k, time_ms_k, true_equity_pct_k, correct_decision_k`, plus `key_hand`, so `mean_error` and `key_decision_correct` can be recomputed in Excel.
  - Rehearsal board: `/host/DEMO` with `ALLOW_DEMO_TABLE=1` streams seeded fixture rows (no backend), for screenshots and practice; never enabled in production.
  - Offline fixture session: `fixtures/offline-session.json` (60 seeded players, `pnpm fixture` regenerates it; a test keeps it in sync). It is bundled into the board, so **Data source → Offline rehearsal** works even after the Wi-Fi drops; when the network goes (`offline` event or Realtime error) the board offers the switch. Realtime doesn't replay missed events, so on `online` and on every re-`SUBSCRIBED` the board re-reads its rows (host RLS) and merges them. The status line then reads "Offline rehearsal data — not this table", and Export / Close are hidden so the fake class can never be mistaken for, or mixed with, the real one. `/host/DEMO` uses the same JSON.
