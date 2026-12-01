"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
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
  /** Text or a node (e.g. x with an overline for x̄). */
  label: ReactNode;
  /** Pre-formatted value, e.g. "4.2 pp" or "0.0031". */
  value: string;
  /** Optional tone for verdict-like tiles. */
  tone?: "default" | "red" | "teal";
  /** "projector" for the host dashboard (readable from the back of a room). */
  size?: "md" | "projector";
  className?: string;
}

/** LED-style tile; digits roll when the value changes. */
export function ScoreTile({
  label,
  value,
  tone = "default",
  size = "md",
  className,
}: ScoreTileProps) {
  const big = size === "projector";
  return (
    <div
      className={cn(
        big ? "min-w-40 px-5 py-3" : "min-w-24 px-3 py-2",
        "flex flex-col items-center rounded-md border border-gold/50 bg-[#050507] shadow-[inset_0_2px_8px_rgb(0_0_0/0.9)]",
        className,
      )}
    >
      <span className={cn("font-mono text-gold-soft", big ? "text-2xl" : "text-sm")}>{label}</span>
      <span
        className={cn(
          "font-mono tabular mt-1 font-bold",
          big ? "text-5xl" : "text-2xl sm:text-3xl",
          tone === "red" && "text-neon-red [text-shadow:0_0_10px_rgb(255_59_92/0.6)]",
          tone === "teal" && "text-neon-teal [text-shadow:0_0_10px_rgb(46_230_214/0.6)]",
          tone === "default" && "text-ivory [text-shadow:0_0_8px_rgb(245_240_225/0.25)]",
        )}
      >
        <span className="sr-only">
          {label}: {value}
        </span>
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
  size,
  className,
}: {
  tiles: ScoreTileProps[];
  size?: ScoreTileProps["size"];
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap justify-center gap-2", className)}>
      {tiles.map((t, i) => (
        <ScoreTile key={i} size={size} {...t} />
      ))}
    </div>
  );
}
