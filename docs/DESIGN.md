# Design System — "The Inference Casino"

**North star:** the moment the page loads you should feel like you walked onto a high-stakes casino floor at night — green felt, brass and gold, warm low light, a neon sign buzzing overhead, the clack of chips. Then the statistics show up looking like they belong there: the dashboard is the casino's scoreboard, the simulation lab is the back room where the house checks the math.

Luxury Monte Carlo / Art Deco, not cheap slot-machine. Rich, dark, warm, restrained gold — never rainbow.

> Chips are points. Never show real-money, deposit, wager or prize language anywhere.

## 1. Color tokens

Define as CSS variables in `app/globals.css` and map them in Tailwind.

| Token | Hex | Use |
| --- | --- | --- |
| `--felt` | `#0B5D3B` | Poker table surface |
| `--felt-deep` | `#06402A` | Table edge shading, radial vignette |
| `--night` | `#0A0A0F` | Page background (casino floor at night) |
| `--velvet` | `#5B0F1A` | Secondary surfaces, curtains, modals |
| `--mahogany` | `#3B1F14` | Table rail, wood trims |
| `--gold` | `#D4AF37` | Primary accent: borders, headings, key numbers |
| `--gold-soft` | `#F1D98A` | Gold highlights, hover glow |
| `--ivory` | `#F5F0E1` | Body text on dark, card faces |
| `--smoke` | `#A39E93` | Secondary text |
| `--neon-red` | `#FF3B5C` | Neon sign, "reject H₀" stamp, alerts |
| `--neon-red-text` | `#FF7088` | Readable red for error text on dark (7.3:1); `--neon-red` is for glow and borders, not body text |
| `--night-deep` | `#060609` | The Back Room walls (simulation lab), darker than `--night` |
| `--chip-red-text` | `#FF8DA0` | Readable chip-red for chart labels on dark (9.0:1) |
| `--chip-blue-text` | `#8FB3FF` | Readable chip-blue for chart labels on dark (9.5:1) |
| `--neon-teal` | `#2EE6D6` | Live indicators, "fail to reject" |
| `--chip-red` | `#C8102E` | Chip colors (denominations / series) |
| `--chip-blue` | `#1F4FB4` | |
| `--chip-black` | `#1A1A1A` | |
| `--chip-purple` | `#6A2C91` | |

Rules: gold is an accent, max ~10% of the screen. Text on felt or night is `--ivory`. Check contrast ≥ 4.5:1 for all body text.

## 2. Typography (Google Fonts via `next/font`)

| Role | Font | Notes |
| --- | --- | --- |
| Display / headings | **Cinzel** or **Playfair Display** (700) | Uppercase, letter-spacing 0.08em, gold |
| Neon sign | **Monoton** or **Bungee Shade** | Title marquee only |
| Body | **Inter** | Ivory, 16px min on mobile |
| Numbers / stats | **JetBrains Mono** (tabular) | Scoreboard digits, p-values, CIs |

## 3. Surfaces & textures

- **Page:** `--night` with a faint radial spotlight from the top (`radial-gradient` warm gold at ~6% opacity) — like a lamp over the table.
- **Felt table:** `--felt` with a radial vignette to `--felt-deep`, subtle noise texture (SVG `feTurbulence` at low opacity), oval shape with a thick `--mahogany` rail and a thin gold inlay line.
- **Panels:** dark glass (`rgba(10,10,15,0.7)` + backdrop-blur) with a 1px gold border and Art Deco corner ornaments (small SVG).
- **Dividers:** thin gold line with a centered diamond ♦.
- Soft gold glow (`box-shadow` with `--gold` at low alpha) on focus/hover — never hard drop shadows.

## 4. Core components (`components/casino/`)

| Component | Description |
| --- | --- |
| `NeonMarquee` | "ALL-IN INFERENCE" in neon font, red/teal glow, occasional flicker; bulb-dotted frame like a casino sign |
| `FeltTable` | Oval felt with rail; slots for board cards, hero cards, pot |
| `PlayingCard` | SVG card, ivory face, classic suit pips, red/black suits; back = velvet + gold Deco pattern. Flip animation |
| `ChipStack` / `Chip` | SVG casino chips (edge stripes, denomination ring); stacks for the pot |
| `ChipSlider` | The win-chance input (0–100%): a draggable chip on a gold track; the number shown big in mono; haptic `navigator.vibrate(5)` on mobile every 5%. Starts **unset** ("—%", no thumb, no fill) on every hand so no default anchors the guess; CALL/FOLD stay disabled until it is set |
| `ActionButtons` | CALL (gold, filled) / FOLD (velvet, outlined) — large, thumb-friendly, embossed |
| `DealerButton` | Round white "D" puck used as step indicator (hand 1–5) |
| `Scoreboard` | Mechanical/LED-style number tiles for n, x̄, p̂, p-values; digits roll when values change |
| `VerdictStamp` | Rubber-stamp animation: "REJECT H₀" (neon red) / "FAIL TO REJECT H₀" (teal) |
| `DecoPanel` | Glass panel with gold border + corner ornaments |
| `RouletteLoader` | Small spinning roulette wheel as loading state |
| `SoundToggle` | Speaker icon, default muted on first visit, remembered in localStorage |

## 5. Screens

### Lobby / landing (`/`)
Neon marquee over a dark casino floor, slow bokeh lights in the background. Tagline: *"Do you know your odds?"* One gold button: **TAKE A SEAT**. Small print: "Points only — no real money."

### Player flow (`/play/[code]`)
1. **Seat screen:** "Have you played poker before?" (two chips to tap) + a 20-second tutorial hand.
2. **Hand 1–5:** felt table fills the screen; cards are **dealt** (slide in from the dealer with a flick + flip), pot chips slide to the middle, the opponent's seat shows "ALL-IN" in a pulsing chip badge. Player sets the `ChipSlider`, then taps CALL or FOLD — chips push forward or cards fold away.
3. **Reveal / result card:** dramatic pause, spotlight on a card-shaped result: true odds vs their guesses per hand, average error, profile title ("Overconfident Shark", "Calibrated Pro", "Cautious Rock", "Lucky Gambler"). Share button exports the card as an image.

### Host dashboard (`/host/[code]`) — "The Pit Boss Board"
Full-screen for a projector. Top: neon session title + big QR code in a gold frame ("SCAN TO PLAY") + live player counter. Two big `DecoPanel`s side by side:
- **The Overconfidence Table** (mean): histogram of errors as chip-stack bars around a gold zero line; CI drawn as a gold bracket; `Scoreboard` tiles for n, x̄, s, t, p; `VerdictStamp`.
- **The Decision Table** (proportion): p̂ as a big roulette-style gauge; CI bracket; tiles; stamp.
Each panel: assumption "bulbs" (lit green = OK, red = violated) and the plain-language interpretation in ivory.

### Simulation lab (`/host/[code]/lab`) — "The Back Room"
Darker, smoky, single overhead lamp. Three tabs styled as card-room doors: **Coverage**, **False Alarms** (Type I error), **The House Odds** (Monte Carlo equity converging to the exact value). Intervals drawn as horizontal gold bars, misses in neon red; counters in `Scoreboard` tiles. Projector mode (full screen) scales every label to ≥ 24 px, like the board. Exception to the 1-decimal rule: The House Odds shows equity and its margin with 2 decimals, because after a million deals the margin is about 0.1 pp.

## 6. Motion (Framer Motion)

- Card deal: 250–350ms, ease-out, slight rotation settle; flip 400ms on Y axis.
- Chip push: spring, small bounce. Number changes: digit roll ~300ms.
- Neon flicker: random, subtle, at most every few seconds.
- Verdict stamp: scale 1.4 → 1 with a slight rotate, 250ms.
- **`prefers-reduced-motion`:** disable flicker, deal and roll animations; keep instant state changes.

## 7. Sound (optional, muted by default)

Card flick, chip clack, soft crowd murmur in lobby (very low). Small files in `public/sfx/`, loaded lazily, played via a single `useSfx()` hook that respects the toggle. Use royalty-free / CC0 sounds only.

As built: `flick.wav` (each face-up card as it lands) and `clack.wav` (CALL / FOLD; fold is quieter), about 4 KB and 7 KB. They are **original**: synthesised by `lib/sfx/synth.ts` (seeded, unit-tested) and rendered by `pnpm sfx`, so there is no third-party licence. Nothing is fetched until a player turns sound on (toggle on the seat screen, remembered on the device). The lobby murmur was left out: a looping background sound on a phone in a lecture hall does more harm than good.

## 8. Do / Don't

- **Do** keep the statistics readable: big mono numbers, plain-language interpretation under every result.
- **Do** design player screens mobile-first (one-thumb), dashboard projector-first (readable from the back of a room: min 24px text).
- **Don't** use real casino brand names, logos or copyrighted card art — everything original.
- **Don't** use slot-machine rainbow colors, "JACKPOT"/"WIN $$$" language or flashing that could trigger photosensitivity (no flashing > 3 times/second).
- **Don't** ship default shadcn styling — every shadcn primitive gets restyled with these tokens.
