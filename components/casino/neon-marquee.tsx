import { cn } from "@/lib/utils";

interface NeonMarqueeProps {
  text?: string;
  /** Smaller line under the sign. */
  subtitle?: string;
  size?: "md" | "lg";
  /** Heading level; only one h1 per page. */
  as?: "h1" | "h2" | "p";
  className?: string;
}

const BULBS_X = 14;
const BULBS_Y = 3;

function Bulbs({ count, vertical }: { count: number; vertical?: boolean }) {
  return (
    <div
      aria-hidden
      className={cn("flex", vertical ? "flex-col justify-around self-stretch px-1.5 py-2" : "w-full justify-between px-4 py-1.5")}
    >
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="animate-bulb-chase size-2 rounded-full bg-gold-soft shadow-[0_0_6px_2px_rgb(241_217_138/0.55)]"
          style={{ animationDelay: i % 2 ? "0.8s" : "0s" }}
        />
      ))}
    </div>
  );
}

/**
 * The casino sign: neon lettering with a red/teal glow and a bulb-dotted frame.
 * Flicker is subtle (one dip every ~7 s) and disabled under prefers-reduced-motion.
 */
export function NeonMarquee({
  text = "ALL-IN INFERENCE",
  subtitle,
  size = "lg",
  as: Tag = "h1",
  className,
}: NeonMarqueeProps) {
  const [first, ...rest] = text.split(" ");
  // Deterministic per-sign offset so several signs do not flicker in unison.
  const seed = [...text].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const flicker = { animationDelay: `-${seed % 7}s`, animationDuration: `${6 + (seed % 5)}s` };
  return (
    <div
      className={cn(
        "relative inline-flex flex-col items-stretch rounded-lg border-2 border-gold/70 bg-[#120609]/80 shadow-[inset_0_0_30px_rgb(0_0_0/0.8)]",
        className,
      )}
    >
      <Bulbs count={BULBS_X} />
      <div className="flex items-stretch">
        <Bulbs count={BULBS_Y} vertical />
        <div className="flex flex-col items-center px-4 py-3 sm:px-8">
          <Tag
            style={flicker}
            className={cn(
              "font-neon animate-neon-flicker text-center leading-tight [word-spacing:0.35em]",
              size === "lg"
                ? "text-[clamp(1.6rem,9vw,2.25rem)] sm:text-6xl md:text-7xl"
                : "text-[clamp(1.25rem,6.5vw,1.5rem)] sm:text-4xl",
            )}
          >
            {/* read as one phrase; the two neon halves are decoration (aria-label isn't allowed on <p>) */}
            <span className="sr-only">{text}</span>
            <span aria-hidden className="inline-block whitespace-nowrap text-[#ff8da0] [text-shadow:0_0_4px_#fff,0_0_10px_var(--neon-red),0_0_24px_var(--neon-red),0_0_48px_var(--neon-red)]">
              {first}
            </span>{" "}
            <span aria-hidden className="inline-block whitespace-nowrap ml-[0.3em] text-[#b8fff8] [text-shadow:0_0_4px_#fff,0_0_10px_var(--neon-teal),0_0_24px_var(--neon-teal),0_0_48px_var(--neon-teal)]">
              {rest.join(" ")}
            </span>
          </Tag>
          {subtitle ? (
            <p className="font-display mt-2 text-sm tracking-[0.2em] text-gold-soft uppercase sm:text-base">
              {subtitle}
            </p>
          ) : null}
        </div>
        <Bulbs count={BULBS_Y} vertical />
      </div>
      <Bulbs count={BULBS_X} />
    </div>
  );
}
