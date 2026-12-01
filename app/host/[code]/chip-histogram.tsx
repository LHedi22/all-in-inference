"use client";

import { useId, useState } from "react";
import type { Bin } from "@/lib/game/board";
import { formatLevel, formatPP } from "@/lib/stats/format";
import { cn } from "@/lib/utils";

const W = 760;
const MAX_CHIPS = 14;

interface ChipHistogramProps {
  bins: Bin[];
  mean: number | null;
  /** null when there is no interval to show (n < 2 or zero spread). */
  ci: [number, number] | null;
  conf: number;
  mu0: number;
  size?: "md" | "projector";
}

function binLabel(b: Bin): string {
  if (b.openLo) return `below ${formatPP(b.hi)}`;
  if (b.openHi) return `${formatPP(b.lo)} or more`;
  return `${formatPP(b.lo)} to ${formatPP(b.hi)}`;
}

function tick(v: number): string {
  return v > 0 ? `+${v}` : v === 0 ? "0" : `−${-v}`;
}

/**
 * Distribution of players' mean estimation errors as stacks of casino chips on a felt strip,
 * around a gold zero line, with the confidence interval as a bracket under the axis.
 * Red chips: error 0 or above (guessed too high); blue: below 0 (too low).
 */
export function ChipHistogram({ bins, mean, ci, conf, mu0, size = "md" }: ChipHistogramProps) {
  const [hover, setHover] = useState<number | null>(null);
  const titleId = useId();
  const big = size === "projector";
  /** SVG text scale: the panel is ~900 px wide on a 1920 projector, so 1.6× keeps labels ≥ 24 px. */
  const k = big ? 1.6 : 1;
  const fs = (px: number) => ({ fontSize: px * k });
  const M = { left: 24, right: 24, top: 60 + 30 * k, axis: 330 + 30 * k };
  const H = M.axis + 50 + 40 * k;
  const lo = bins[0].lo;
  const hi = bins[bins.length - 1].hi;
  const x = (v: number) => M.left + ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * (W - M.left - M.right);
  const binW = (W - M.left - M.right) / bins.length;
  const maxCount = Math.max(0, ...bins.map((b) => b.count));
  const perChip = Math.max(1, Math.ceil(maxCount / MAX_CHIPS));
  const chipH = 17;
  const rx = binW * 0.36;
  const ry = rx * 0.32;
  const ciY = M.axis + 22 * k + 24;

  return (
    <figure className="relative w-full" aria-labelledby={titleId}>
      <figcaption id={titleId} className="sr-only">
        Histogram of players&apos; mean estimation errors in percentage points; one chip ={" "}
        {perChip === 1 ? "one player" : `${perChip} players`}.
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className={big ? "mx-auto h-[30vh] w-auto max-w-full" : "w-full"} aria-hidden>
        <defs>
          <radialGradient id={`${titleId}-felt`} cx="50%" cy="40%" r="75%">
            <stop offset="0%" stopColor="var(--felt)" />
            <stop offset="100%" stopColor="var(--felt-deep)" />
          </radialGradient>
        </defs>

        {/* direction labels */}
        <text x={x(0) - 14} y={20 * k} textAnchor="end" style={fs(15)} className="fill-chip-blue-text font-display tracking-[0.1em]">
          ← GUESSED TOO LOW
        </text>
        <text x={x(0) + 14} y={20 * k} style={fs(15)} className="fill-chip-red-text font-display tracking-[0.1em]">
          GUESSED TOO HIGH →
        </text>

        {/* felt strip with a gold rail */}
        <rect
          x={M.left - 10}
          y={M.top - 6}
          width={W - M.left - M.right + 20}
          height={M.axis - M.top + 6}
          rx={14}
          fill={`url(#${titleId}-felt)`}
          stroke="rgb(212 175 55 / 0.55)"
          strokeWidth={2}
        />

        {/* axis */}
        <line x1={M.left} x2={W - M.right} y1={M.axis} y2={M.axis} stroke="var(--gold)" strokeWidth={2} />
        {bins.map((b, i) =>
          i === 0 ? null : (
            <g key={`t${i}`}>
              <line x1={x(b.lo)} x2={x(b.lo)} y1={M.axis} y2={M.axis + 6} stroke="rgb(212 175 55 / 0.6)" />
              {b.lo % 20 === 0 ? (
                <text x={x(b.lo)} y={M.axis + 8 + 16 * k} textAnchor="middle" style={fs(14)} className="fill-ivory font-mono">
                  {tick(b.lo)}
                </text>
              ) : null}
            </g>
          ),
        )}
        <text x={x(lo) + binW / 2} y={M.axis + 8 + 16 * k} textAnchor="middle" style={fs(13)} className="fill-ivory font-mono">
          {`<${tick(bins[0].hi)}`}
        </text>
        <text x={x(hi) - binW / 2} y={M.axis + 8 + 16 * k} textAnchor="middle" style={fs(13)} className="fill-ivory font-mono">
          {`≥${tick(bins[bins.length - 1].lo)}`}
        </text>

        {/* chip stacks */}
        {bins.map((b, i) => {
          const cx = x(b.lo) + binW / 2;
          const chips = Math.ceil(b.count / perChip);
          const face = b.lo >= 0 ? "var(--chip-red)" : "var(--chip-blue)";
          return (
            <g
              key={`b${i}`}
              onPointerEnter={() => setHover(i)}
              onPointerLeave={() => setHover((h) => (h === i ? null : h))}
            >
              {/* generous hit target */}
              <rect x={x(b.lo)} y={M.top} width={binW} height={M.axis - M.top} fill="transparent" />
              {Array.from({ length: chips }, (_, c) => {
                const cy = M.axis - ry - 2 - c * chipH;
                return (
                  <g key={c}>
                    <ellipse cx={cx} cy={cy + 5} rx={rx} ry={ry} fill="rgb(0 0 0 / 0.45)" />
                    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={face} stroke="var(--night)" strokeWidth={2} />
                    <ellipse
                      cx={cx}
                      cy={cy}
                      rx={rx * 0.72}
                      ry={ry * 0.72}
                      fill="none"
                      stroke="var(--ivory)"
                      strokeWidth={1.5}
                      strokeDasharray="4 4"
                      opacity={0.85}
                    />
                  </g>
                );
              })}
              {b.count > 0 ? (
                <text
                  x={cx}
                  y={M.axis - ry - 8 - chips * chipH}
                  textAnchor="middle"
                  style={fs(15)}
                  className="fill-ivory font-mono font-bold"
                >
                  {b.count}
                </text>
              ) : null}
            </g>
          );
        })}

        {/* zero line, and μ₀ if different */}
        <line x1={x(0)} x2={x(0)} y1={M.top - 6} y2={M.axis + 6} stroke="var(--gold)" strokeWidth={3} />
        <text x={x(0)} y={M.top - 14} textAnchor="middle" style={fs(14)} className="fill-gold font-display tracking-[0.08em]">
          0 = CALIBRATED
        </text>
        {mu0 !== 0 ? (
          <g>
            <line x1={x(mu0)} x2={x(mu0)} y1={M.top} y2={M.axis} stroke="var(--neon-teal)" strokeWidth={2} strokeDasharray="6 5" />
            <text x={x(mu0) + (mu0 > 0 ? 6 : -6)} y={M.top + 18 * k} textAnchor={mu0 > 0 ? "start" : "end"} style={fs(14)} className="fill-neon-teal font-mono">
              μ₀
            </text>
          </g>
        ) : null}

        {/* CI bracket */}
        {ci && mean !== null ? (
          <g>
            <line x1={x(ci[0])} x2={x(ci[1])} y1={ciY} y2={ciY} stroke="var(--gold)" strokeWidth={4} />
            <line x1={x(ci[0])} x2={x(ci[0])} y1={ciY - 10} y2={ciY + 10} stroke="var(--gold)" strokeWidth={4} />
            <line x1={x(ci[1])} x2={x(ci[1])} y1={ciY - 10} y2={ciY + 10} stroke="var(--gold)" strokeWidth={4} />
            <circle cx={x(mean)} cy={ciY} r={8} fill="var(--ivory)" stroke="var(--night)" strokeWidth={2} />
            <text
              x={Math.min(W - 220 * k, Math.max(220 * k, x(mean)))}
              y={ciY + 14 + 16 * k}
              textAnchor="middle"
              style={fs(15)}
              className="fill-gold-soft font-mono"
            >
              {`${formatLevel(conf)} CI  ${formatPP(ci[0])} to ${formatPP(ci[1])}`}
            </text>
          </g>
        ) : null}
      </svg>

      {hover !== null && bins[hover] ? (
        <div
          className="pointer-events-none absolute top-2 rounded-md border border-gold/60 bg-night/95 px-3 py-1.5 font-mono text-sm text-ivory shadow-lg"
          style={{ left: `${(x(bins[hover].lo) / W) * 100}%` }}
        >
          {binLabel(bins[hover])}: <b>{bins[hover].count}</b> {bins[hover].count === 1 ? "player" : "players"}
        </div>
      ) : null}

      <p className={cn("text-smoke flex flex-wrap items-center justify-center gap-x-5 gap-y-1", big ? "text-2xl" : "text-sm")}>
        <span className="flex items-center gap-2">
          <span aria-hidden className="inline-block size-3 rounded-full border border-night bg-chip-blue" /> below 0
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden className="inline-block size-3 rounded-full border border-night bg-chip-red" /> 0 or above
        </span>
        <span>{perChip === 1 ? "one chip = one player" : `one chip = ${perChip} players`}</span>
      </p>

      <table className="sr-only">
        <caption>Players per error range</caption>
        <thead>
          <tr>
            <th scope="col">Mean estimation error</th>
            <th scope="col">Players</th>
          </tr>
        </thead>
        <tbody>
          {bins.map((b) => (
            <tr key={b.lo}>
              <th scope="row">{binLabel(b)}</th>
              <td>{b.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
