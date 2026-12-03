# All-In Inference

**Do you know your odds?** A casino-themed poker game that measures how well people judge probability,
then runs live confidence intervals and hypothesis tests on the class's answers on a big screen, and uses
simulation to show why those methods work. Built for the MATH244 (Probability & Statistics) inferential
statistics project at SMU MedTech.

Chips are points. There is no real money, wagering or prizes anywhere in the app.

| Lobby | A hand | Result card |
| --- | --- | --- |
| ![Lobby](docs/screenshots/lobby.png) | ![A hand](docs/screenshots/hand.png) | ![Result card](docs/screenshots/result.png) |

| Pit Boss Board (live inference) | The Back Room (simulation lab) |
| --- | --- |
| ![Board](docs/screenshots/board.png) | ![Back Room](docs/screenshots/back-room.png) |

## What it does

1. Students scan a QR code and play **five poker hands** on their phones. For each hand they estimate their
   chance of winning (0–100%) and choose CALL or FOLD.
2. The server scores every answer against exact equities (`hands/v1.json`): each player's **mean estimation
   error** (pp) and whether they made the **right call on the key hand**.
3. The **Pit Boss Board** updates live:
   - **Overconfidence Table:** one-sample t test and interval for the mean error (H₀: μ = μ₀ vs H₁: μ > μ₀).
   - **Decision Table:** one-proportion z test and interval (H₀: p = p₀ vs H₁: p > p₀).
   - Assumption checks and plain-language interpretations on both.
4. **The Back Room** runs simulations in a Web Worker:
   - **Coverage:** why "95% confident" means what it means.
   - **False Alarms:** the Type I error rate.
   - **The House Odds:** Monte Carlo equity converging to the exact value.

The concept, data model and design system are in [`docs/`](docs): [IDEA](docs/IDEA.md),
[ARCHITECTURE](docs/ARCHITECTURE.md), [DESIGN](docs/DESIGN.md), [MILESTONES](docs/MILESTONES.md).

## Setup

Requirements: Node 22+, pnpm 10, a Supabase project (free tier is enough) and the Supabase CLI.

```bash
pnpm install
cp .env.example .env.local     # then fill in the values below
supabase link --project-ref <your-project-ref>
pnpm db:push                   # applies supabase/migrations (schema + RLS)
pnpm db:smoke                  # optional: checks the keys and the policies
pnpm dev                       # http://localhost:3000
```

`.env.local` (never committed):

| Variable | What |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key (browser: read + Realtime only) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key used by Server Actions. Never expose it. |
| `NEXT_PUBLIC_SITE_URL` | Public URL used in the QR code (e.g. your Vercel URL) |
| `ALLOW_DEMO_TABLE` | `1` enables the `DEMO` rehearsal table. Leave empty in production. |
| `E2E_HOST_EMAIL` | Optional: host account for the live Playwright test |

Hosts sign in with an email magic link at `/host/login`. In Supabase → Authentication → URL configuration,
add your site URL and `<site>/auth/confirm` as redirect URLs.

## Running a session in class

1. **Before class**
   - Sign in at `/host` and open a new table. The defaults are μ₀ = 0, p₀ = 0.5, α = 0.05, 95% confidence;
     set them before anyone plays.
   - Open the board `/host/<CODE>` on the projector and press **Projector mode**.
2. **Play (about 5 minutes)**
   - Students scan the QR code, answer one question, can try a practice hand, then play five hands.
   - The board fills in live. Rows flagged as rushed are excluded by default; **Include flagged** shows them.
3. **Close the table**
   - **Close table** freezes *n*. The results are final from then on.
   - **Export CSV** downloads one row per player plus the true equities, so `mean_error` and
     `key_decision_correct` can be recomputed in Excel.
4. **Explain**
   - Open **The Back Room** from the board, ideally in projector mode.
   - Coverage and False Alarms use the class's own parameters; Coverage can resample the class's errors.

### If the Wi-Fi fails

- **Board already open:** when the connection drops, a banner appears; answers already in are safe, and the board reloads anything it missed when the Wi-Fi is back. Press
  **Use offline rehearsal data**, or **Data source → Offline rehearsal**, to switch to a bundled, seeded class
  of 60 (`fixtures/offline-session.json`). A velvet ribbon then says *"Rehearsal data — a practice class, not
  this room's answers"*, the status line says so too, and Export and Close are hidden, so it can't be mixed up with real answers. Switch back to **Live
  table** once the network returns.
- **No network at all:** run the app on the laptop and use the rehearsal table. It needs no backend and no
  internet; fonts, sounds and the QR code are all local:

  ```bash
  pnpm build
  ALLOW_DEMO_TABLE=1 pnpm start   # then open http://localhost:3000/host/DEMO and /host/DEMO/lab
  ```

## Development

```bash
pnpm typecheck && pnpm lint && pnpm test   # run before declaring anything done
pnpm test:coverage                         # coverage report for lib/
pnpm test:e2e                              # Playwright on a production build (DEMO + axe accessibility)
E2E_HOST_EMAIL=you@example.com pnpm test:e2e   # also the live Supabase flow (creates and deletes a table)
pnpm lighthouse                            # mobile audit of /play/DEMO (needs a running server)
pnpm equity                                # regenerate hands/v1.json (never hand-edit it)
pnpm fixture                               # regenerate the offline rehearsal class
pnpm sfx                                   # regenerate the synthesised sound effects
```

Stack: Next.js (App Router) · TypeScript · Tailwind CSS · base-ui / shadcn · Framer Motion · Supabase
(Postgres, Realtime, Auth) · zod · pokersolver · jStat · Comlink Web Workers · Vitest · Playwright.

### Ground rules

- The statistics and poker engines (`lib/stats`, `lib/poker`, `lib/sim`) are pure, and every formula is pinned by a unit test.
- Scores are computed on the server, and all writes go through Server Actions.
- Wording is careful: "we are 95% confident…", "fail to reject H₀".

The full list is in [`CLAUDE.md`](CLAUDE.md).

Sound effects are original and synthesised in code (`lib/sfx/synth.ts`). They are muted by default.
