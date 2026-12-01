"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface VerdictStampProps {
  /** true → "REJECT H₀", false → "FAIL TO REJECT H₀", null → nothing yet. */
  reject: boolean | null;
  size?: "md" | "projector";
  className?: string;
}

/** Rubber-stamp verdict: scale 1.4 → 1 with a slight rotate, 250 ms. */
export function VerdictStamp({ reject, size = "md", className }: VerdictStampProps) {
  const reduce = useReducedMotion();
  if (reject === null) {
    return (
      <div
        className={cn(
          "font-display text-smoke rounded border-2 border-dashed border-smoke/50 px-4 py-2 text-center tracking-[0.12em] uppercase",
          size === "projector" ? "text-2xl" : "text-sm",
          className,
        )}
      >
        Waiting for data
      </div>
    );
  }
  const text = reject ? "Reject H₀" : "Fail to reject H₀";
  return (
    <motion.div
      key={String(reject)}
      role="status"
      initial={reduce ? false : { scale: 1.4, rotate: -14, opacity: 0 }}
      animate={{ scale: 1, rotate: -6, opacity: 1 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={cn(
        "font-display inline-block rounded-md border-4 px-5 py-2 text-center font-bold tracking-[0.12em] uppercase",
        size === "projector" ? "text-4xl" : "text-xl sm:text-2xl",
        "[mask-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='60'%3E%3Cfilter id='r'%3E%3CfeTurbulence baseFrequency='.8' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 -2.2 1.9'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23r)'/%3E%3C/svg%3E\")]",
        reject
          ? "border-neon-red text-neon-red [text-shadow:0_0_12px_rgb(255_59_92/0.55)]"
          : "border-neon-teal text-neon-teal [text-shadow:0_0_12px_rgb(46_230_214/0.55)]",
        className,
      )}
    >
      {text}
    </motion.div>
  );
}
