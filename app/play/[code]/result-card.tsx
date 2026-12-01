"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { DecoCorner, DecoDivider, PlayingCard } from "@/components/casino";
import { Button } from "@/components/ui/button";
import type { PublicSpot } from "@/lib/game/public-spots";
import type { SubmitResult } from "@/lib/game/submit";
import { cn } from "@/lib/utils";
import { isClose, shareText, signedNumber, signedPP } from "./result-format";
import { renderResultImage, shareResultImage } from "./share-image";

interface ResultCardProps {
  result: SubmitResult;
  spots: PublicSpot[];
  tableTitle: string;
  already?: boolean;
}

type ShareState = "preparing" | "ready" | "working" | "downloaded" | "error";

/** The reveal: true odds vs guesses per hand, average error, profile — on a spotlit card. */
export function ResultCard({ result, spots, tableTitle, already }: ResultCardProps) {
  const reduce = useReducedMotion();
  const [shareState, setShareState] = useState<ShareState>("preparing");
  const blobRef = useRef<Blob | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const step = reduce ? 0 : 0.18;
  const base = reduce ? 0 : 0.5;

  // Move focus to the result so keyboard / screen-reader users land on it.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  // Render the image up front: Safari only allows navigator.share right inside the click.
  useEffect(() => {
    let alive = true;
    renderResultImage(result, tableTitle)
      .then((b) => {
        if (!alive) return;
        blobRef.current = b;
        setShareState("ready");
      })
      .catch((e) => {
        console.error("share image failed", e);
        if (alive) setShareState("error");
      });
    return () => {
      alive = false;
    };
  }, [result, tableTitle]);

  async function share() {
    const blob = blobRef.current;
    if (!blob) return;
    setShareState("working");
    try {
      const outcome = await shareResultImage(
        blob,
        shareText(result.profile.title, result.meanError),
      );
      setShareState(outcome === "downloaded" ? "downloaded" : "ready");
    } catch (e) {
      console.error("share failed", e);
      setShareState("error");
    }
  }

  return (
    <div className="relative flex w-full flex-col items-center gap-5 overflow-x-clip [perspective:900px]">
      {/* spotlight */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/2 h-[min(36rem,100vw)] w-[min(36rem,100vw)] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgb(212_175_55/0.18),transparent_65%)]"
      />
      {already ? (
        <p
          role="status"
          className="rounded-full border border-gold/50 bg-black/50 px-4 py-1.5 text-center text-sm text-gold-soft"
        >
          You&apos;ve already played at this table — here is your result.
        </p>
      ) : null}

      <motion.article
        aria-labelledby="result-title"
        initial={reduce ? false : { opacity: 0, rotateY: 90, scale: 0.92 }}
        animate={{ opacity: 1, rotateY: 0, scale: 1 }}
        transition={{ duration: reduce ? 0 : 0.6, ease: "easeOut" }}
        className="deco-glass relative w-full max-w-md rounded-2xl border-2 border-gold p-4 shadow-[0_0_40px_rgb(212_175_55/0.25)] min-[380px]:p-5 sm:p-6"
      >
        <DecoCorner className="absolute top-2 left-2" />
        <DecoCorner className="absolute top-2 right-2 -scale-x-100" />
        <DecoCorner className="absolute bottom-2 left-2 -scale-y-100" />
        <DecoCorner className="absolute right-2 bottom-2 -scale-100" />

        <p className="font-display text-center text-xs tracking-[0.25em] text-smoke uppercase">
          Your profile
        </p>
        <motion.h1
          id="result-title"
          ref={headingRef}
          tabIndex={-1}
          initial={reduce ? false : { opacity: 0, scale: 1.4, rotate: -4 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ delay: base + step * (spots.length + 1), duration: reduce ? 0 : 0.25 }}
          className="font-display text-gold-engraved mt-1 text-center text-3xl font-bold tracking-[0.06em] uppercase outline-none"
        >
          {result.profile.title}
        </motion.h1>
        <p className="mt-2 text-center text-ivory">{result.profile.blurb}</p>

        <DecoDivider className="my-4" />

        <table className="w-full border-separate border-spacing-y-1.5 text-left">
          <caption className="sr-only">
            Your guesses versus the true chance of winning, per hand
          </caption>
          <thead>
            <tr className="font-display text-[0.7rem] tracking-[0.1em] text-gold-soft uppercase">
              <th scope="col" className="px-1 font-semibold">
                Hand
              </th>
              <th scope="col" className="px-1 text-right font-semibold">
                You
              </th>
              <th scope="col" className="px-1 text-right font-semibold">
                True
              </th>
              <th scope="col" className="px-1 text-right font-semibold whitespace-nowrap">
                Error <span className="normal-case">(pp)</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {result.hands.map((h, i) => {
              const spot = spots[h.index];
              const close = isClose(h.error);
              const right = h.decision === h.correctAction;
              return (
                <motion.tr
                  key={h.index}
                  initial={reduce ? false : { opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: base + step * i, duration: reduce ? 0 : 0.25 }}
                  className="bg-felt/40"
                >
                  <th scope="row" className="rounded-l-lg px-1 py-1.5 font-normal">
                    <span className="flex items-center gap-1.5 whitespace-nowrap">
                      <span className="font-mono w-4 text-center text-sm text-smoke">
                        {h.index + 1}
                      </span>
                      {spot ? (
                        <span className="hidden gap-0.5 min-[380px]:flex">
                          {spot.hero.map((c) => (
                            <PlayingCard key={c} card={c} size="sm" className="h-10 w-7 text-xs" />
                          ))}
                        </span>
                      ) : null}
                      <span
                        className={cn("text-sm", right ? "text-neon-teal" : "text-neon-red-text")}
                      >
                        {h.decision === "call" ? "Call" : "Fold"}
                        <span aria-hidden> {right ? "✓" : "✗"}</span>
                        <span className="sr-only">
                          {right ? " (right decision)" : " (wrong decision)"}
                        </span>
                      </span>
                    </span>
                  </th>
                  <td className="font-mono tabular px-1 text-right whitespace-nowrap text-ivory">
                    {h.estimate}%
                  </td>
                  <td className="font-mono tabular px-1 text-right whitespace-nowrap text-gold-soft">
                    {h.trueEquityPct.toFixed(1)}%
                  </td>
                  <td
                    className={cn(
                      "font-mono tabular rounded-r-lg px-1 text-right whitespace-nowrap",
                      close ? "text-neon-teal" : "text-neon-red-text",
                    )}
                  >
                    {signedNumber(h.error)}
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>

        <div className="mt-4 grid grid-cols-2 gap-3 text-center">
          <div className="rounded-xl border border-gold/40 bg-black/50 p-3">
            <p className="font-display text-[0.7rem] tracking-[0.12em] text-gold-soft uppercase">
              Average error
            </p>
            <p className="font-mono tabular mt-1 text-2xl font-bold text-gold">
              {signedPP(result.meanError)}
            </p>
            <p className="mt-1 text-sm text-smoke">+ means you guessed too high</p>
          </div>
          <div className="rounded-xl border border-gold/40 bg-black/50 p-3">
            <p className="font-display text-[0.7rem] tracking-[0.12em] text-gold-soft uppercase">
              Right decisions
            </p>
            <p className="font-mono tabular mt-1 text-2xl font-bold text-gold">
              {result.decisionsCorrect}/{result.hands.length}
            </p>
            <p className="mt-1 text-sm text-smoke">
              right = call when the true chance beats the pot odds
            </p>
          </div>
        </div>
      </motion.article>

      <motion.div
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: base + step * (spots.length + 2) }}
        className="flex w-full max-w-md flex-col items-center gap-2"
      >
        <Button
          size="lg"
          className="w-full"
          onClick={share}
          disabled={
            shareState === "preparing" || shareState === "working" || shareState === "error"
          }
        >
          {shareState === "preparing" ? "Printing your card…" : "Share my card"}
        </Button>
        <p role="status" className="min-h-6 text-center text-base text-smoke">
          {shareState === "downloaded"
            ? "Saved as an image — check your downloads."
            : shareState === "error"
              ? "Couldn't make the image on this device."
              : ""}
        </p>
        <p className="text-center text-base text-smoke">
          Keep the true odds to yourself until the table closes — then watch the big screen.
        </p>
      </motion.div>
    </div>
  );
}
