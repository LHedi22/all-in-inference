import { cn } from "@/lib/utils";

const POCKETS = 18;

/** Small spinning roulette wheel used as a loading state. */
export function RouletteLoader({
  label = "Loading…",
  size = 64,
  className,
}: {
  label?: string;
  size?: number;
  className?: string;
}) {
  return (
    <div role="status" className={cn("flex flex-col items-center gap-3", className)}>
      <svg viewBox="0 0 64 64" width={size} height={size} className="animate-roulette" aria-hidden>
        <circle cx="32" cy="32" r="31" fill="var(--mahogany)" stroke="var(--gold)" strokeWidth="1.5" />
        {Array.from({ length: POCKETS }, (_, i) => {
          const a0 = (i / POCKETS) * Math.PI * 2;
          const a1 = ((i + 1) / POCKETS) * Math.PI * 2;
          const r = 26;
          const p = (a: number, rr: number) =>
            `${(32 + rr * Math.cos(a)).toFixed(2)} ${(32 + rr * Math.sin(a)).toFixed(2)}`;
          const fill = i === 0 ? "var(--felt)" : i % 2 ? "var(--chip-red)" : "var(--chip-black)";
          return (
            <path
              key={i}
              d={`M ${p(a0, 14)} L ${p(a0, r)} A ${r} ${r} 0 0 1 ${p(a1, r)} L ${p(a1, 14)} A 14 14 0 0 0 ${p(a0, 14)} Z`}
              fill={fill}
              stroke="var(--gold)"
              strokeWidth=".4"
            />
          );
        })}
        <circle cx="32" cy="32" r="13" fill="var(--mahogany)" stroke="var(--gold)" strokeWidth="1" />
        <path d="M32 22v20M22 32h20" stroke="var(--gold)" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="32" cy="9" r="2.4" fill="var(--ivory)" />
      </svg>
      <span className="font-display text-sm tracking-[0.12em] text-gold-soft uppercase">{label}</span>
    </div>
  );
}
