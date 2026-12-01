"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

// U+FE0E forces text (not emoji) presentation on phones.
const SUIT_SYMBOL = { c: "\u2663\uFE0E", d: "\u2666\uFE0E", h: "\u2665\uFE0E", s: "\u2660\uFE0E" } as const;
const SUIT_NAME = { c: "clubs", d: "diamonds", h: "hearts", s: "spades" } as const;
const RANK_LABEL: Record<string, string> = { T: "10" };
const RANK_NAME: Record<string, string> = {
  A: "Ace",
  K: "King",
  Q: "Queen",
  J: "Jack",
  T: "Ten",
};

type Suit = keyof typeof SUIT_SYMBOL;

export function cardLabel(card: string): string {
  const rank = card[0];
  const suit = card[1] as Suit;
  return `${RANK_NAME[rank] ?? rank} of ${SUIT_NAME[suit]}`;
}

interface PlayingCardProps {
  /** e.g. "Ah", "Td". Omit to show the back. */
  card?: string;
  faceDown?: boolean;
  size?: "sm" | "md" | "lg";
  /** Deal-in animation delay in seconds. */
  dealDelay?: number;
  /** Animate dealing from the dealer position. */
  deal?: boolean;
  className?: string;
}

const SIZES = {
  sm: "w-10 h-14 text-sm",
  md: "w-12 h-[4.25rem] text-base min-[380px]:w-14 min-[380px]:h-20 min-[380px]:text-lg sm:w-16 sm:h-[5.5rem]",
  lg: "w-20 h-28 text-2xl sm:w-24 sm:h-36",
};

function Face({ card }: { card: string }) {
  const rank = card[0];
  const suit = card[1] as Suit;
  const red = suit === "h" || suit === "d";
  const label = RANK_LABEL[rank] ?? rank;
  const corner = (
    <span className="flex flex-col items-center leading-[0.9] font-semibold">
      <span className={label.length > 1 ? "tracking-[-0.08em]" : undefined}>{label}</span>
      <span className="text-[0.8em]">{SUIT_SYMBOL[suit]}</span>
    </span>
  );
  return (
    <div
      className={cn(
        "absolute inset-0 overflow-hidden rounded-[10%] border border-black/20 bg-ivory shadow-[0_2px_6px_rgb(0_0_0/0.45)] [backface-visibility:hidden]",
        red ? "text-[#b3122b]" : "text-[#121212]",
      )}
    >
      <span className="absolute top-[5%] left-[7%] text-[0.8em]">{corner}</span>
      <span aria-hidden className="absolute right-[7%] bottom-[5%] rotate-180 text-[0.8em]">
        {corner}
      </span>
      <span
        aria-hidden
        className="absolute inset-0 flex items-center justify-center text-[1.7em] leading-none"
      >
        {SUIT_SYMBOL[suit]}
      </span>
    </div>
  );
}

function Back() {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[10%] border border-gold/70 bg-velvet p-[7%] shadow-[0_2px_6px_rgb(0_0_0/0.45)] [backface-visibility:hidden] [transform:rotateY(180deg)]">
      <svg viewBox="0 0 40 60" className="size-full text-gold" aria-hidden>
        <rect x="1" y="1" width="38" height="58" rx="3" fill="none" stroke="currentColor" strokeWidth=".8" />
        <path
          d="M20 6 L34 30 L20 54 L6 30 Z M20 14 L29 30 L20 46 L11 30 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth=".7"
        />
        <path d="M20 22 L24 30 L20 38 L16 30 Z" fill="currentColor" opacity=".8" />
        {[6, 54].map((y) =>
          [8, 14, 26, 32].map((x) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r=".9" fill="currentColor" opacity=".7" />
          )),
        )}
      </svg>
    </div>
  );
}

/**
 * SVG-styled card with ivory face / velvet + gold Deco back.
 * Flip is a 400 ms Y rotation; dealing slides in from above with a slight rotation.
 */
export function PlayingCard({
  card,
  faceDown = false,
  size = "md",
  dealDelay = 0,
  deal = false,
  className,
}: PlayingCardProps) {
  const reduce = useReducedMotion();
  const showBack = faceDown || !card;
  return (
    <motion.div
      role="img"
      aria-label={showBack ? "Face-down card" : cardLabel(card!)}
      className={cn("relative shrink-0 [perspective:600px]", SIZES[size], className)}
      initial={deal && !reduce ? { y: -160, x: 40, rotate: -12, opacity: 0 } : false}
      animate={{ y: 0, x: 0, rotate: 0, opacity: 1 }}
      transition={{ duration: 0.3, delay: dealDelay, ease: "easeOut" }}
    >
      <motion.div
        className="relative size-full [transform-style:preserve-3d]"
        initial={false}
        animate={{ rotateY: showBack ? 180 : 0 }}
        transition={reduce ? { duration: 0 } : { duration: 0.4, ease: "easeInOut" }}
      >
        {card ? <Face card={card} /> : null}
        <Back />
      </motion.div>
    </motion.div>
  );
}
