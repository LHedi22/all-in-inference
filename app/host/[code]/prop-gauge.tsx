"use client";

import { motion, useReducedMotion } from "framer-motion";
import { formatLevel, formatPct } from "@/lib/stats/format";
import { cn } from "@/lib/utils";

const W = 520;
const H = 370;
const CX = W / 2;
const CY = 310;
const R = 210;

/** Point on the dial for proportion p (0 = far left, 1 = far right). */
function polar(p: number, r: number): [number, number] {
  const a = Math.PI * (1 - Math.min(1, Math.max(0, p)));
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)];
}

function arc(p1: number, p2: number, r: number): string {
  const [x1, y1] = polar(p1, r);
  const [x2, y2] = polar(p2, r);
  return `M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`;
}

interface PropGaugeProps {
  pHat: number | null;
  ci: [number, number] | null;
  conf: number;
  p0: number;
  size?: "md" | "projector";
}

/**
 * p̂ as a roulette-style dial: a red/black rim, the confidence interval as a gold arc,
 * p₀ as a teal tick and an ivory needle on p̂.
 */
export function PropGauge({ pHat, ci, conf, p0, size = "md" }: PropGaugeProps) {
  const reduce = useReducedMotion();
  const big = size === "projector";
  const fs = (px: number) => ({ fontSize: px * (big ? 1.5 : 1) });
  const clamped = ci !== null && (ci[0] < 0 || ci[1] > 1);
  const segments = 20;
  const angle = pHat === null ? -90 : -90 + 180 * pHat; // needle drawn pointing up, rotated
  return (
    <figure className="w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className={big ? "mx-auto h-[27vh] w-auto max-w-full" : "w-full"} role="img" aria-label={pHat === null ? "No data yet" : `Sample proportion ${formatPct(pHat)}`}>
        {/* roulette rim */}
        {Array.from({ length: segments }, (_, i) => (
          <path
            key={i}
            d={arc(i / segments, (i + 1) / segments, R + 16)}
            stroke={i % 2 ? "var(--chip-black)" : "var(--chip-red)"}
            strokeWidth={22}
            fill="none"
          />
        ))}
        <path d={arc(0, 1, R + 30)} stroke="var(--gold)" strokeWidth={2} fill="none" />
        {/* felt face */}
        <path d={`${arc(0, 1, R)} L ${CX} ${CY} Z`} fill="var(--felt)" />
        <path d={arc(0, 1, R)} stroke="rgb(212 175 55 / 0.6)" strokeWidth={2} fill="none" />

        {/* ticks */}
        {Array.from({ length: 11 }, (_, i) => {
          const p = i / 10;
          const [x1, y1] = polar(p, R - 4);
          const [x2, y2] = polar(p, R - (i % 5 === 0 ? 26 : 14));
          const [lx, ly] = polar(p, R - 58);
          // keep the 50% label off the p₀ line; pull 0% / 100% inside their ticks
          const showLabel = i % 5 === 0 && Math.abs(p - p0) > 0.06;
          const anchor = i === 0 ? "start" : i === 10 ? "end" : "middle";
          return (
            <g key={i}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--ivory)" strokeWidth={i % 5 === 0 ? 3 : 1.5} opacity={0.8} />
              {showLabel ? (
                <text x={i === 0 ? lx - 22 : i === 10 ? lx + 22 : lx} y={i % 10 === 0 ? ly - 14 : ly + 6} textAnchor={anchor} style={fs(18)} className="fill-ivory font-mono">
                  {i * 10}%
                </text>
              ) : null}
            </g>
          );
        })}

        {/* CI arc */}
        {ci ? <path d={arc(Math.max(0, ci[0]), Math.min(1, ci[1]), R - 64)} stroke="var(--gold)" strokeWidth={14} strokeLinecap="round" fill="none" opacity={0.9} /> : null}

        {/* p₀ marker */}
        {(() => {
          const [x1, y1] = polar(p0, R + 4);
          const [x2, y2] = polar(p0, R - 82);
          const [px, py] = polar(p0, R + 52);
          const lx = Math.min(W - 90, Math.max(90, px));
          const ly = Math.max(26, py);
          return (
            <g>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--neon-teal)" strokeWidth={3} strokeDasharray="7 5" />
              <text x={lx} y={ly} textAnchor="middle" style={fs(17)} className="fill-neon-teal font-mono">
                p₀ = {formatPct(p0)}
              </text>
            </g>
          );
        })()}

        {/* needle */}
        {pHat !== null ? (
          <motion.g
            initial={false}
            animate={{ rotate: angle }}
            transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 70, damping: 14 }}
            style={{ originX: `${CX}px`, originY: `${CY}px`, transformBox: "view-box" }}
          >
            <path d={`M ${CX - 7} ${CY} L ${CX} ${CY - R + 30} L ${CX + 7} ${CY} Z`} fill="var(--ivory)" stroke="var(--night)" strokeWidth={1.5} />
          </motion.g>
        ) : null}
        <circle cx={CX} cy={CY} r={20} fill="var(--chip-black)" stroke="var(--gold)" strokeWidth={3} />
        <circle cx={CX} cy={CY} r={11} fill="none" stroke="var(--ivory)" strokeWidth={2} strokeDasharray="3 3" />
      </svg>
      <figcaption className="-mt-2 text-center">
        <span className={cn("font-mono tabular font-bold text-gold", big ? "text-6xl" : "text-4xl")}>{pHat === null ? "—" : formatPct(pHat)}</span>
        <span className={cn("text-smoke ml-2", big ? "text-2xl" : "text-base")}>p̂, right on the key hand</span>
        {ci ? (
          <span className={cn("mt-1 block font-mono text-gold-soft", big ? "text-2xl" : "text-base")}>
            {formatLevel(conf)} CI {formatPct(Math.max(0, ci[0]))} to {formatPct(Math.min(1, ci[1]))}
            {clamped ? " (cut off at 0%/100%)" : ""}
          </span>
        ) : null}
      </figcaption>
    </figure>
  );
}
