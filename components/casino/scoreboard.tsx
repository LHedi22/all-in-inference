"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

/** One character that rolls vertically when it changes (~300 ms). */
function RollingChar({ ch }: { ch: string }) {
  const reduce = useReducedMotion();
  return (
    <span className="relative inline-block overflow-hidden align-bottom">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={ch}
          className="inline-block"
          initial={reduce ? false : { y: "100%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { y: "-100%", opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        >
          {ch === " " ? " " : ch}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

interface ScoreTileProps {
  label: string;
  /** Pre-formatted value, e.g. "4.2 pp" or "0.0031". */
  value: string;
  /** Optional tone for verdict-like tiles. */
  tone?: "default" | "red" | "teal";
  className?: string;
}

/** LED-style tile; digits roll when the value changes. */
export function ScoreTile({ label, value, tone = "default", className }: ScoreTileProps) {
  return (
    <div
      className={cn(
        "flex min-w-24 flex-col items-center rounded-md border border-gold/50 bg-[#050507] px-3 py-2 shadow-[inset_0_2px_8px_rgb(0_0_0/0.9)]",
        className,
      )}
    >
      <span className="font-display text-sm tracking-[0.08em] text-gold-soft">{label}</span>
      <span
        className={cn(
          "font-mono tabular mt-1 text-2xl font-bold sm:text-3xl",
          tone === "red" && "text-neon-red [text-shadow:0_0_10px_rgb(255_59_92/0.6)]",
          tone === "teal" && "text-neon-teal [text-shadow:0_0_10px_rgb(46_230_214/0.6)]",
          tone === "default" && "text-ivory [text-shadow:0_0_8px_rgb(245_240_225/0.25)]",
        )}
        aria-label={`${label}: ${value}`}
      >
        <span aria-hidden>
          {value.split("").map((ch, i) => (
            <RollingChar key={i} ch={ch} />
          ))}
        </span>
      </span>
    </div>
  );
}

/** A row of score tiles. */
export function Scoreboard({
  tiles,
  className,
}: {
  tiles: ScoreTileProps[];
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap justify-center gap-2", className)}>
      {tiles.map((t) => (
        <ScoreTile key={t.label} {...t} />
      ))}
    </div>
  );
}
