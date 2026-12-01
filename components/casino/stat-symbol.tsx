import { cn } from "@/lib/utils";

/**
 * A statistical symbol such as μ₀, p₀ or α, set in Inter so it survives inside Cinzel labels
 * (Cinzel has no Greek and turns lowercase into small caps, so "p₀" would read as P₀).
 * The subscript uses <sub> because U+2080 is not in any loaded font subset.
 */
export function StatSymbol({ base, sub, className }: { base: string; sub?: string; className?: string }) {
  return (
    <span className={cn("font-sans normal-case tracking-normal", className)}>
      {base}
      {sub ? <sub className="text-[0.7em]">{sub}</sub> : null}
    </span>
  );
}
