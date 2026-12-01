"use client";

import { DecoPanel, Scoreboard, VerdictStamp } from "@/components/casino";
import type { Board } from "@/lib/game/board";
import type { Check } from "@/lib/stats/types";
import { formatP, formatPct, formatPP, formatStat } from "@/lib/stats/format";
import { cn } from "@/lib/utils";
import { ChipHistogram } from "./chip-histogram";
import { PropGauge } from "./prop-gauge";

type Size = "md" | "projector";

const H0 = () => (
  <>
    H<sub>0</sub>
  </>
);
const H1 = () => (
  <>
    H<sub>1</sub>
  </>
);

/** Assumption "bulbs": lit teal = OK, red = not met — always with ✓/✗ and a label. */
export function AssumptionBulbs({ checks, size }: { checks: Check[]; size: Size }) {
  const big = size === "projector";
  return (
    <div className="w-full">
      <ul className={cn("flex flex-wrap justify-center gap-x-5 gap-y-2", big ? "text-xl" : "text-base")}>
        {checks.map((c) => (
          <li key={c.id} className="flex items-center gap-2" title={c.detail}>
            <span
              aria-hidden
              className={cn(
                "inline-block rounded-full border-2",
                big ? "size-6" : "size-4",
                c.ok
                  ? "border-[#b8fff8] bg-neon-teal shadow-[0_0_10px_var(--neon-teal),0_0_22px_var(--neon-teal)]"
                  : "border-[#ffd0d8] bg-neon-red shadow-[0_0_10px_var(--neon-red),0_0_22px_var(--neon-red)]",
              )}
            />
            <span className="font-mono text-ivory">{c.label}</span>
            <span aria-hidden className={c.ok ? "text-neon-teal" : "text-neon-red-text"}>
              {c.ok ? "✓" : "✗"}
            </span>
            <span className="sr-only">{c.ok ? "met" : "not met"}</span>
          </li>
        ))}
      </ul>
      {!big ? (
        <ul className="text-smoke mt-2 space-y-1 text-sm">
          {checks.map((c) => (
            <li key={c.id}>{c.detail}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function Interpretation({ lines, size }: { lines: string[]; size: Size }) {
  return (
    <div className={cn("space-y-2 text-ivory", size === "projector" ? "text-2xl leading-snug" : "text-base")}>
      {lines.map((l) => (
        <p key={l}>{l}</p>
      ))}
    </div>
  );
}

const dash = "—";

export function MeanPanel({ board, size, mu0, conf }: { board: Board; size: Size; mu0: number; conf: number }) {
  const m = board.mean;
  return (
    <DecoPanel title="The Overconfidence Table" kicker="Mean estimation error (pp) · one-sample t" size={size}>
      <div className="flex flex-col items-center gap-5">
        <p className={cn("font-mono text-gold-soft", size === "projector" ? "text-2xl" : "text-base")}>
          <H0 />: μ = {formatPP(mu0)} · <H1 />: μ &gt; {formatPP(mu0)}
        </p>
        <ChipHistogram bins={board.bins} mean={m.mean} ci={m.ci} conf={conf} mu0={mu0} />
        <Scoreboard
          size={size}
          tiles={[
            { label: "n", value: String(m.n) },
            { label: "x̄", value: m.mean === null ? dash : formatPP(m.mean) },
            { label: "s", value: m.sd === null ? dash : formatPP(m.sd) },
            { label: "t", value: m.tStat === null ? dash : formatStat(m.tStat) },
            {
              label: "p-value",
              value: m.pValue === null ? dash : formatP(m.pValue),
              tone: m.reject === null ? "default" : m.reject ? "red" : "teal",
            },
          ]}
        />
        <VerdictStamp reject={m.reject} size={size} />
        <AssumptionBulbs checks={m.checks} size={size} />
        <Interpretation lines={board.meanText} size={size} />
      </div>
    </DecoPanel>
  );
}

export function PropPanel({ board, size, p0, conf }: { board: Board; size: Size; p0: number; conf: number }) {
  const z = board.prop;
  return (
    <DecoPanel title="The Decision Table" kicker="Right call on the key hand · one-proportion z" size={size}>
      <div className="flex flex-col items-center gap-5">
        <p className={cn("font-mono text-gold-soft", size === "projector" ? "text-2xl" : "text-base")}>
          <H0 />: p = {formatPct(p0)} · <H1 />: p &gt; {formatPct(p0)}
        </p>
        <PropGauge pHat={z.pHat} ci={z.ci} conf={conf} p0={p0} />
        <Scoreboard
          size={size}
          tiles={[
            { label: "n", value: String(z.n) },
            { label: "right", value: String(z.successes) },
            { label: "p̂", value: z.pHat === null ? dash : formatPct(z.pHat) },
            { label: "z", value: z.zStat === null ? dash : formatStat(z.zStat) },
            {
              label: "p-value",
              value: z.pValue === null ? dash : formatP(z.pValue),
              tone: z.reject === null ? "default" : z.reject ? "red" : "teal",
            },
          ]}
        />
        <VerdictStamp reject={z.reject} size={size} />
        <AssumptionBulbs checks={z.checks} size={size} />
        <Interpretation lines={board.propText} size={size} />
      </div>
    </DecoPanel>
  );
}
