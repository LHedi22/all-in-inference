"use client";

import { useEffect, useId, useState } from "react";
import { cardLabel, DecoPanel, PlayingCard, Scoreboard } from "@/components/casino";
import { Button } from "@/components/ui/button";
import type { HouseOddsPoint } from "@/lib/sim";
import { formatLevel } from "@/lib/stats/format";
import { cn } from "@/lib/utils";
import { ChartScroll, count, Explain, LiveResult, RunProgress, Segmented, useBig, useSvgScale } from "./lab-ui";
import type { LabSpot } from "./lab";
import { progress, useSimWorker } from "./use-sim-worker";

/**
 * Equity with 2 decimals — a documented exception to "1 decimal" (docs/DESIGN.md): after a million
 * deals the Monte Carlo margin is about 0.1 pp, so 1 decimal would hide the convergence.
 */
const pct2 = (p: number) => `${(p * 100).toFixed(2)}%`;
/** The CI band starts here: with only 10–20 deals the normal approximation is too rough to draw. */
const BAND_FROM = 50;

const SUIT: Record<string, { glyph: string; red: boolean }> = {
  s: { glyph: "♠", red: false },
  c: { glyph: "♣", red: false },
  h: { glyph: "♥", red: true },
  d: { glyph: "♦", red: true },
};
const RANK_SHORT: Record<string, string> = { T: "10" };

function MiniCard({ card }: { card: string }) {
  const s = SUIT[card[1]];
  return (
    <span className={cn("font-mono", s.red ? "text-chip-red-text" : "text-ivory")}>
      {RANK_SHORT[card[0]] ?? card[0]}
      {s.glyph}
    </span>
  );
}

/** Estimate (gold line) and its CI (gold band) against the number of deals, log scale; exact equity in teal. */
function Convergence({ points, exact, total, conf }: { points: HouseOddsPoint[]; exact: number; total: number; conf: number }) {
  const id = useId();
  const k = useSvgScale();
  const big = useBig();
  const fs = (px: number) => ({ fontSize: px * k });
  const W = 760;
  const H = 300 + 40 * k;
  const M = { left: 26 + 34 * k, right: 32 + 18 * k, top: 24, bottom: 26 + 30 * k };
  const lo = Math.max(0, exact - 0.25);
  const hi = Math.min(1, exact + 0.25);
  const x = (t: number) => M.left + ((Math.log10(t) - 1) / Math.max(1e-9, Math.log10(total) - 1)) * (W - M.left - M.right);
  const y = (p: number) => M.top + (1 - (Math.min(hi, Math.max(lo, p)) - lo) / (hi - lo)) * (H - M.top - M.bottom);
  const decades: number[] = [];
  for (let t = 10; t <= total; t *= 10) decades.push(t);
  const yTicks: number[] = [];
  for (let v = Math.ceil(lo * 10) / 10; v <= hi + 1e-9; v += 0.1) yTicks.push(Number(v.toFixed(1)));
  const banded = points.filter((p) => p.trials >= BAND_FROM);
  const band = banded.length
    ? [...banded.map((p) => `${x(p.trials)},${y(p.hi)}`), ...[...banded].reverse().map((p) => `${x(p.trials)},${y(p.lo)}`)].join(" ")
    : "";
  const last = points.at(-1);
  return (
    <figure aria-labelledby={id} className="w-full">
      <figcaption id={id} className="sr-only">
        Monte Carlo estimate of the equity and its {formatLevel(conf)} confidence interval after 10 up to {count(total)} simulated
        deals, closing in on the exact equity of {pct2(exact)}.
        {last ? ` Latest: ${pct2(last.equity)} after ${count(last.trials)} deals.` : ""}
      </figcaption>
      <ChartScroll label="Monte Carlo convergence chart">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" aria-hidden>
          <defs>
            <clipPath id={`${id}-plot`}>
              <rect x={M.left} y={M.top} width={W - M.left - M.right} height={H - M.top - M.bottom} />
            </clipPath>
          </defs>
          <rect x={M.left} y={M.top} width={W - M.left - M.right} height={H - M.top - M.bottom} className="fill-black/35" />
          {yTicks.map((v) => (
            <g key={v}>
              <line x1={M.left} x2={W - M.right} y1={y(v)} y2={y(v)} className="stroke-gold/15" />
              <text x={M.left - 10} y={y(v) + 5} textAnchor="end" className="fill-ivory font-mono" style={fs(14)}>
                {`${Math.round(v * 100)}%`}
              </text>
            </g>
          ))}
          {decades.map((t) => (
            <g key={t}>
              <line x1={x(t)} x2={x(t)} y1={M.top} y2={H - M.bottom + 6} className="stroke-gold/15" />
              <text x={x(t)} y={H - M.bottom + 8 + 15 * k} textAnchor="middle" className="fill-ivory font-mono" style={fs(14)}>
                {t >= 1_000_000 ? "1M" : count(t)}
              </text>
            </g>
          ))}
          <g clipPath={`url(#${id}-plot)`}>
            {band ? <polygon points={band} className="fill-gold/30" /> : null}
            <line x1={M.left} x2={W - M.right} y1={y(exact)} y2={y(exact)} stroke="var(--neon-teal)" strokeWidth={2} strokeDasharray="7 5" />
            {points.length > 1 ? (
              <polyline
                points={points.map((p) => `${x(p.trials)},${y(p.equity)}`).join(" ")}
                fill="none"
                stroke="var(--gold)"
                strokeWidth={3}
                strokeLinejoin="round"
              />
            ) : null}
            {points.map((p) => (
              <circle key={p.trials} cx={x(p.trials)} cy={y(p.equity)} r={4} fill="var(--gold-soft)" stroke="var(--night)" />
            ))}
          </g>
          <text x={W - M.right - 4} y={y(exact) - 8} textAnchor="end" className="fill-neon-teal font-mono" style={fs(15)}>
            {`exact ${pct2(exact)}`}
          </text>
          <line x1={M.left} x2={W - M.right} y1={H - M.bottom} y2={H - M.bottom} stroke="var(--gold)" strokeWidth={1.5} />
          <text x={(W + M.left) / 2} y={H - 4} textAnchor="middle" className="fill-smoke" style={fs(13)}>
            simulated deals (log scale)
          </text>
        </svg>
      </ChartScroll>
      <p className={cn("text-smoke text-center", big ? "text-xl" : "text-sm")}>
        Gold band: the {formatLevel(conf)} CI at each point (drawn from {BAND_FROM} deals on; with fewer, the normal
        approximation is too rough).
      </p>
    </figure>
  );
}

interface Final {
  point: HouseOddsPoint;
  spot: LabSpot;
}

export function HouseOddsTab({ spots, conf, enabled }: { spots: LabSpot[]; conf: number; enabled: boolean }) {
  const big = useBig();
  const [spotIdx, setSpotIdx] = useState(0);
  const [trials, setTrials] = useState(100_000);
  const [seed, setSeed] = useState(244);
  const [points, setPoints] = useState<HouseOddsPoint[]>([]);
  // Tiles and text show the last finished run (no digit churn while a run streams in).
  const [final, setFinal] = useState<Final | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { run, busy } = useSimWorker();
  const spot = spots[spotIdx];

  useEffect(() => {
    if (!enabled) return;
    const t = setTimeout(() => {
      let first = true; // the chart keeps the previous run until the new one's first point lands
      run((api, isCurrent) =>
        api.houseOdds(
          { hero: spot.hero, board: spot.board, trials, conf },
          seed,
          progress((p: HouseOddsPoint) => {
            if (!isCurrent()) return;
            const fresh = first;
            first = false;
            setPoints((ps) => (fresh ? [p] : [...ps, p]));
          }),
        ),
      )
        .then((r) => {
          if (r) {
            setPoints(r);
            setFinal({ point: r[r.length - 1], spot });
            setError(null);
          }
        })
        .catch(() => setError("The simulation stopped unexpectedly. Deal again."));
    }, 120);
    return () => clearTimeout(t);
  }, [enabled, spot, trials, seed, conf, run]);

  const done = busy ? (points.at(-1)?.trials ?? 0) : trials;
  const f = final?.point;
  const captured = final && f ? f.lo <= final.spot.trueEquity && final.spot.trueEquity <= f.hi : null;
  const tileSize = big ? "projector" : "md";
  const label = cn("text-ivory", big ? "text-xl" : "text-sm");

  return (
    <DecoPanel title="The House Odds" kicker="Where the true odds come from: deal the hand out again and again" size={tileSize}>
      <div className="flex flex-col gap-6">
        <div role="group" aria-label="Hand" className="flex flex-col gap-2">
          <span aria-hidden className={cn("font-display tracking-[0.12em] text-gold-soft uppercase", big ? "text-xl" : "text-sm")}>
            Hand
          </span>
          <div className="flex flex-wrap gap-2">
            {spots.map((s, i) => (
              <button
                key={s.index}
                type="button"
                aria-pressed={i === spotIdx}
                onClick={() => setSpotIdx(i)}
                className={cn(
                  "flex flex-col items-start gap-0.5 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft",
                  i === spotIdx ? "gold-glow border-gold bg-felt-deep" : "border-gold/40 bg-black/40 hover:border-gold",
                )}
              >
                <span className={cn("font-display tracking-[0.12em] text-gold-soft uppercase", big ? "text-base" : "text-xs")}>
                  Hand {i + 1}
                  {/* the name starts with the visible "Hand n" (WCAG 2.5.3); the cards are read in words */}
                  <span className="sr-only">
                    : {s.hero.map(cardLabel).join(", ")}; board: {s.board.map(cardLabel).join(", ")}
                  </span>
                </span>
                <span className={cn("flex gap-1.5", big ? "text-2xl" : "text-base")} aria-hidden>
                  {s.hero.map((c) => (
                    <MiniCard key={c} card={c} />
                  ))}
                  <span className="text-smoke">|</span>
                  {s.board.map((c) => (
                    <MiniCard key={c} card={c} />
                  ))}
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-x-8 gap-y-5">
          <Segmented
            label="Deals"
            value={trials}
            onChange={setTrials}
            options={[1_000, 10_000, 100_000, 1_000_000].map((v) => ({ value: v, label: count(v) }))}
          />
          <Button className="ml-auto" onClick={() => setSeed((s) => s + 1)}>
            Deal again
          </Button>
        </div>

        <div className="min-h-2">{busy ? <RunProgress done={done} total={trials} label="Dealing" /> : null}</div>
        <LiveResult
          text={
            final && f && !busy
              ? `Estimate ${pct2(f.equity)} after ${count(f.trials)} deals, exact ${pct2(final.spot.trueEquity)}; the interval ${captured ? "captures" : "misses"} it.`
              : ""
          }
        />

        {error ? (
          <p role="alert" className="text-neon-red-text">
            {error}
          </p>
        ) : null}

        <div className={cn("grid gap-6", big ? "xl:grid-cols-[minmax(0,1fr)_36rem]" : "xl:grid-cols-[minmax(0,1fr)_26rem]")}>
          <div className="flex flex-col gap-4">
            {/* the hand on a strip of felt with a mahogany rail */}
            <div className="felt flex flex-wrap items-center justify-center gap-6 rounded-2xl border-4 border-mahogany p-4 shadow-[inset_0_0_0_2px_var(--gold),inset_0_0_30px_rgb(0_0_0/0.5)]">
              <div className="flex flex-col items-center gap-1">
                <span className={label}>Your hand</span>
                <div className="flex gap-1.5">
                  {spot.hero.map((c) => (
                    <PlayingCard key={c} card={c} size={big ? "md" : "sm"} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col items-center gap-1">
                <span className={label}>Board</span>
                <div className="flex gap-1.5">
                  {spot.board.map((c) => (
                    <PlayingCard key={c} card={c} size={big ? "md" : "sm"} />
                  ))}
                </div>
              </div>
              <div className="flex flex-col items-center gap-1">
                <span className={label}>Opponent: any 2 cards</span>
                <div className="flex gap-1.5">
                  <PlayingCard faceDown size={big ? "md" : "sm"} />
                  <PlayingCard faceDown size={big ? "md" : "sm"} />
                </div>
              </div>
            </div>
            <Convergence points={points} exact={spot.trueEquity} total={trials} conf={conf} />
          </div>
          <div className="flex flex-col items-center gap-6">
            <Scoreboard
              size={tileSize}
              tiles={[
                { label: "deals", value: f ? count(f.trials) : "—" },
                { label: "estimate", value: f ? pct2(f.equity) : "—" },
              ]}
            />
            <Scoreboard
              size={tileSize}
              tiles={[
                { label: "± margin", value: f ? `${(f.margin * 100).toFixed(2)} pp` : "—" },
                { label: "exact", value: pct2(final?.spot.trueEquity ?? spot.trueEquity), tone: "teal" },
              ]}
            />
            {final && f ? (
              <Explain dim={busy}>
                <p>
                  After {count(f.trials)} simulated deals against a random hand, the estimated equity (chance of winning,
                  counting a tie as half a win) is {pct2(f.equity)} ({formatLevel(conf)} CI {pct2(f.lo)} to {pct2(f.hi)}). The
                  exact value, found by going through every opponent hand and every remaining card, is{" "}
                  {pct2(final.spot.trueEquity)}.
                  {captured
                    ? " This interval captures it."
                    : ` This interval misses it, which happens in about ${formatLevel(1 - conf)} of runs.`}
                </p>
                <p>
                  The equity is a sample mean of the simulated deals (1 = win, ½ = tie, 0 = loss), so its CI is estimate ±
                  z*·s/√n. Each 100× more deals makes the interval about 10× narrower: the margin shrinks like 1/√n.
                </p>
              </Explain>
            ) : null}
          </div>
        </div>
      </div>
    </DecoPanel>
  );
}
