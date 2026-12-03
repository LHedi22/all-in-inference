"use client";

import { useEffect, useId, useState } from "react";
import { DecoPanel, PlayingCard, Scoreboard } from "@/components/casino";
import { Button } from "@/components/ui/button";
import type { HouseOddsPoint } from "@/lib/sim";
import { formatLevel } from "@/lib/stats/format";
import { cn } from "@/lib/utils";
import { count, Explain, RunProgress, Segmented } from "./lab-ui";
import type { LabSpot } from "./lab";
import { progress, useSimWorker } from "./use-sim-worker";

/** Equity as a percentage with 2 decimals: the Monte Carlo margin gets small. */
const pct2 = (p: number) => `${(p * 100).toFixed(2)}%`;
const SUIT: Record<string, { glyph: string; red: boolean }> = {
  s: { glyph: "♠", red: false },
  c: { glyph: "♣", red: false },
  h: { glyph: "♥", red: true },
  d: { glyph: "♦", red: true },
};
const RANK_WORD: Record<string, string> = { T: "10", J: "J", Q: "Q", K: "K", A: "A" };

function MiniCard({ card }: { card: string }) {
  const s = SUIT[card[1]];
  return (
    <span className={cn("font-mono", s.red ? "text-chip-red-text" : "text-ivory")}>
      {RANK_WORD[card[0]] ?? card[0]}
      {s.glyph}
    </span>
  );
}

/** Estimate (gold line) and its CI (gold band) against the number of deals, log scale; exact equity in teal. */
function Convergence({ points, exact, total, conf }: { points: HouseOddsPoint[]; exact: number; total: number; conf: number }) {
  const id = useId();
  const W = 760;
  const H = 340;
  const M = { left: 64, right: 48, top: 24, bottom: 54 };
  const lo = Math.max(0, exact - 0.25);
  const hi = Math.min(1, exact + 0.25);
  const lx = (t: number) => Math.log10(t);
  const x = (t: number) => M.left + ((lx(t) - 1) / Math.max(1e-9, lx(total) - 1)) * (W - M.left - M.right);
  const y = (p: number) => M.top + (1 - (Math.min(hi, Math.max(lo, p)) - lo) / (hi - lo)) * (H - M.top - M.bottom);
  const decades: number[] = [];
  for (let t = 10; t <= total; t *= 10) decades.push(t);
  const yTicks: number[] = [];
  for (let v = Math.ceil(lo * 10) / 10; v <= hi + 1e-9; v += 0.1) yTicks.push(Number(v.toFixed(1)));
  const band = points.length
    ? [...points.map((p) => `${x(p.trials)},${y(p.hi)}`), ...[...points].reverse().map((p) => `${x(p.trials)},${y(p.lo)}`)].join(" ")
    : "";
  const last = points.at(-1);
  return (
    <figure aria-labelledby={id} className="w-full">
      <figcaption id={id} className="sr-only">
        Monte Carlo estimate of the equity and its {formatLevel(conf)} confidence interval after 10 up to {count(total)} simulated
        deals, closing in on the exact equity of {pct2(exact)}.
        {last ? ` Latest: ${pct2(last.equity)} after ${count(last.trials)} deals.` : ""}
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" aria-hidden>
        <defs>
          <clipPath id={`${id}-plot`}>
            <rect x={M.left} y={M.top} width={W - M.left - M.right} height={H - M.top - M.bottom} />
          </clipPath>
        </defs>
        <rect x={M.left} y={M.top} width={W - M.left - M.right} height={H - M.top - M.bottom} fill="rgb(0 0 0 / 0.35)" />
        {yTicks.map((v) => (
          <g key={v}>
            <line x1={M.left} x2={W - M.right} y1={y(v)} y2={y(v)} stroke="rgb(212 175 55 / 0.15)" />
            <text x={M.left - 10} y={y(v) + 5} textAnchor="end" className="fill-ivory font-mono" style={{ fontSize: 14 }}>
              {`${Math.round(v * 100)}%`}
            </text>
          </g>
        ))}
        {decades.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={M.top} y2={H - M.bottom + 6} stroke="rgb(212 175 55 / 0.15)" />
            <text x={x(t)} y={H - M.bottom + 24} textAnchor="middle" className="fill-ivory font-mono" style={{ fontSize: 14 }}>
              {count(t)}
            </text>
          </g>
        ))}
        <g clipPath={`url(#${id}-plot)`}>
          {band ? <polygon points={band} fill="rgb(212 175 55 / 0.28)" /> : null}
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
        <text x={W - M.right - 4} y={y(exact) - 8} textAnchor="end" className="fill-neon-teal font-mono" style={{ fontSize: 15 }}>
          {`exact ${pct2(exact)}`}
        </text>
        <line x1={M.left} x2={W - M.right} y1={H - M.bottom} y2={H - M.bottom} stroke="var(--gold)" strokeWidth={1.5} />
        <text x={(W + M.left) / 2} y={H - 8} textAnchor="middle" className="fill-smoke" style={{ fontSize: 13 }}>
          simulated deals (log scale) · gold band = {formatLevel(conf)} CI
        </text>
      </svg>
    </figure>
  );
}

export function HouseOddsTab({ spots, conf }: { spots: LabSpot[]; conf: number }) {
  const [spotIdx, setSpotIdx] = useState(0);
  const [trials, setTrials] = useState(100_000);
  const [seed, setSeed] = useState(244);
  const [points, setPoints] = useState<HouseOddsPoint[]>([]);
  const [error, setError] = useState<string | null>(null);
  const { run, busy } = useSimWorker();
  const spot = spots[spotIdx];

  useEffect(() => {
    const t = setTimeout(() => {
      setPoints([]);
      run((api, isCurrent) =>
        api.houseOdds(
          { hero: spot.hero, board: spot.board, trials, conf },
          seed,
          progress((p: HouseOddsPoint) => isCurrent() && setPoints((ps) => [...ps, p])),
        ),
      )
        .then((r) => {
          if (r) {
            setPoints(r);
            setError(null);
          }
        })
        .catch(() => setError("The simulation stopped unexpectedly. Deal again."));
    }, 120);
    return () => clearTimeout(t);
  }, [spot, trials, seed, conf, run]);

  const last = points.at(-1);
  const done = last?.trials ?? 0;
  const captured = last ? last.lo <= spot.trueEquity && spot.trueEquity <= last.hi : null;

  return (
    <DecoPanel title="The House Odds" kicker="Where the true odds come from: deal the hand out again and again">
      <div className="flex flex-col gap-6">
        <div role="group" aria-label="Hand" className="flex flex-col gap-2">
          <span aria-hidden className="font-display text-sm tracking-[0.12em] text-gold-soft uppercase">
            Hand
          </span>
          <div className="flex flex-wrap gap-2">
            {spots.map((s, i) => (
              <button
                key={s.index}
                type="button"
                aria-pressed={i === spotIdx}
                aria-label={`Hand ${i + 1}: ${s.hero.join(" ")} on ${s.board.join(" ")}`}
                onClick={() => setSpotIdx(i)}
                className={cn(
                  "flex flex-col items-start gap-0.5 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft",
                  i === spotIdx ? "border-gold bg-felt-deep shadow-[0_0_14px_rgb(212_175_55/0.35)]" : "border-gold/40 bg-black/40 hover:border-gold",
                )}
              >
                <span className="font-display text-xs tracking-[0.12em] text-gold-soft uppercase">Hand {i + 1}</span>
                <span className="flex gap-1.5 text-base" aria-hidden>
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
          <Button onClick={() => setSeed((s) => s + 1)} disabled={busy}>
            Deal again
          </Button>
        </div>

        <div className="min-h-2" aria-live="polite">
          {busy ? <RunProgress done={done} total={trials} label="Dealing" /> : null}
        </div>

        {error ? (
          <p role="alert" className="text-neon-red-text">
            {error}
          </p>
        ) : null}

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_auto]">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-center gap-6 rounded-2xl bg-felt-deep/70 p-4 ring-1 ring-gold/40">
              <div className="flex flex-col items-center gap-1">
                <span className="text-smoke text-sm">Your hand</span>
                <div className="flex gap-1.5">
                  {spot.hero.map((c) => (
                    <PlayingCard key={c} card={c} size="sm" />
                  ))}
                </div>
              </div>
              <div className="flex flex-col items-center gap-1">
                <span className="text-smoke text-sm">Board</span>
                <div className="flex gap-1.5">
                  {spot.board.map((c) => (
                    <PlayingCard key={c} card={c} size="sm" />
                  ))}
                </div>
              </div>
              <div className="flex flex-col items-center gap-1">
                <span className="text-smoke text-sm">Opponent</span>
                <div className="flex gap-1.5">
                  <PlayingCard faceDown size="sm" />
                  <PlayingCard faceDown size="sm" />
                </div>
              </div>
            </div>
            <Convergence points={points} exact={spot.trueEquity} total={trials} conf={conf} />
          </div>
          <div className="flex flex-col items-center gap-6 xl:w-[26rem]">
            <Scoreboard
              tiles={[
                { label: "deals", value: count(done) },
                { label: "estimate", value: last ? pct2(last.equity) : "—" },
              ]}
            />
            <Scoreboard
              tiles={[
                { label: "± margin", value: last ? `${((last.hi - last.lo) * 50).toFixed(2)} pp` : "—" },
                { label: "exact", value: pct2(spot.trueEquity), tone: "teal" },
              ]}
            />
            {last && !busy ? (
              <Explain>
                <p>
                  After {count(last.trials)} simulated deals against a random hand, the estimated chance of winning is{" "}
                  {pct2(last.equity)} ({formatLevel(conf)} CI {pct2(last.lo)} to {pct2(last.hi)}). The exact value, found by
                  going through every opponent hand and every remaining card, is {pct2(spot.trueEquity)}.
                  {captured ? " This interval captures it." : ` This interval misses it, which happens in about ${formatLevel(1 - conf)} of runs.`}
                </p>
                <p>
                  The win chance is itself a proportion estimated from simulated hands. Each 100× more deals makes the
                  interval about 10× narrower: the margin shrinks like 1/√n.
                </p>
              </Explain>
            ) : null}
          </div>
        </div>
      </div>
    </DecoPanel>
  );
}
