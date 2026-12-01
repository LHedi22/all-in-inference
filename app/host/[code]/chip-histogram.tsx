"use client";

import { useId, useState } from "react";
import type { Bin } from "@/lib/game/board";
import { formatLevel, formatPP } from "@/lib/stats/format";

const W = 760;
const H = 410;
const M = { left: 24, right: 24, top: 74, axis: 330 };
const MAX_CHIPS = 14;

interface ChipHistogramProps {
  bins: Bin[];
  mean: number | null;
  ci: [number, number] | null;
  conf: number;
  mu0: number;
}

function binLabel(b: Bin): string {
  if (b.openLo) return `below ${formatPP(b.hi)}`;
  if (b.openHi) return `${formatPP(b.lo)} or more`;
  return `${formatPP(b.lo)} to ${formatPP(b.hi)}`;
}

/**
 * Distribution of players' mean estimation errors as stacks of casino chips around a gold
 * zero line, with the confidence interval as a bracket under the axis.
 * Right of zero (red chips) = guessed too high; left (blue) = too low.
 */
export function ChipHistogram({ bins, mean, ci, conf, mu0 }: ChipHistogramProps) {
  const [hover, setHover] = useState<number | null>(null);
  const titleId = useId();
  const lo = bins[0].lo;
  const hi = bins[bins.length - 1].hi;
  const x = (v: number) => M.left + ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * (W - M.left - M.right);
  const binW = (W - M.left - M.right) / bins.length;
  const maxCount = Math.max(0, ...bins.map((b) => b.count));
  const perChip = Math.max(1, Math.ceil(maxCount / MAX_CHIPS));
  const chipH = 17;
  const rx = binW * 0.36;
  const ry = rx * 0.32;

  return (
    <figure className="relative w-full" aria-labelledby={titleId}>
      <figcaption id={titleId} className="sr-only">
        Histogram of players&apos; mean estimation errors in percentage points; one chip ={" "}
        {perChip === 1 ? "one player" : `${perChip} players`}.
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-hidden>
        {/* direction labels */}
        <text x={x(0) - 14} y={22} textAnchor="end" className="fill-[#8fb3ff] font-display text-[15px] tracking-[0.1em]">
          ← GUESSED TOO LOW
        </text>
        <text x={x(0) + 14} y={22} className="fill-[#ff8da0] font-display text-[15px] tracking-[0.1em]">
          GUESSED TOO HIGH →
        </text>

        {/* axis */}
        <line x1={M.left} x2={W - M.right} y1={M.axis} y2={M.axis} stroke="rgb(212 175 55 / 0.45)" strokeWidth={1.5} />
        {bins.map((b, i) =>
          i === 0 ? null : (
            <g key={`t${i}`}>
              <line x1={x(b.lo)} x2={x(b.lo)} y1={M.axis} y2={M.axis + 6} stroke="rgb(212 175 55 / 0.45)" />
              {b.lo % 20 === 0 ? (
                <text x={x(b.lo)} y={M.axis + 22} textAnchor="middle" className="fill-smoke font-mono text-[14px]">
                  {b.lo > 0 ? `+${b.lo}` : b.lo === 0 ? "0" : `−${-b.lo}`}
                </text>
              ) : null}
            </g>
          ),
        )}
        <text x={x(lo) + binW / 2} y={M.axis + 22} textAnchor="middle" className="fill-smoke font-mono text-[13px]">
          {`<−${-bins[0].hi}`}
        </text>
        <text x={x(hi) - binW / 2} y={M.axis + 22} textAnchor="middle" className="fill-smoke font-mono text-[13px]">
          {`≥+${bins[bins.length - 1].lo}`}
        </text>

        {/* chip stacks */}
        {bins.map((b, i) => {
          const cx = x(b.lo) + binW / 2;
          const chips = Math.ceil(b.count / perChip);
          const positive = b.lo >= 0;
          const face = positive ? "var(--chip-red)" : "var(--chip-blue)";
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
                    <ellipse cx={cx} cy={cy + 5} rx={rx} ry={ry} fill="rgb(0 0 0 / 0.55)" />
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
                  className="fill-ivory font-mono text-[15px] font-bold"
                >
                  {b.count}
                </text>
              ) : null}
            </g>
          );
        })}

        {/* zero line (and μ₀ if different) */}
        <line x1={x(0)} x2={x(0)} y1={M.top - 8} y2={M.axis + 6} stroke="var(--gold)" strokeWidth={3} />
        <text x={x(0)} y={M.top - 16} textAnchor="middle" className="fill-gold font-display text-[14px] tracking-[0.08em]">
          0 = CALIBRATED
        </text>
        {mu0 !== 0 ? (
          <line x1={x(mu0)} x2={x(mu0)} y1={M.top} y2={M.axis} stroke="var(--neon-teal)" strokeWidth={2} strokeDasharray="6 5" />
        ) : null}

        {/* CI bracket */}
        {ci && mean !== null ? (
          <g>
            <line x1={x(ci[0])} x2={x(ci[1])} y1={M.axis + 46} y2={M.axis + 46} stroke="var(--gold)" strokeWidth={4} />
            <line x1={x(ci[0])} x2={x(ci[0])} y1={M.axis + 36} y2={M.axis + 56} stroke="var(--gold)" strokeWidth={4} />
            <line x1={x(ci[1])} x2={x(ci[1])} y1={M.axis + 36} y2={M.axis + 56} stroke="var(--gold)" strokeWidth={4} />
            <circle cx={x(mean)} cy={M.axis + 46} r={8} fill="var(--ivory)" stroke="var(--night)" strokeWidth={2} />
            <text
              x={Math.min(W - 200, Math.max(200, x(mean)))}
              y={M.axis + 74}
              textAnchor="middle"
              className="fill-gold-soft font-mono text-[15px]"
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

      {perChip > 1 ? <p className="text-smoke text-center text-sm">One chip = {perChip} players</p> : null}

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
