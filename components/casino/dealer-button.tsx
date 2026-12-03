import { cn } from "@/lib/utils";

/** Round white "D" puck. */
export function DealerButton({ className, size = 36 }: { className?: string; size?: number }) {
  return (
    <span
      aria-hidden
      className={cn(
        "font-display inline-flex items-center justify-center rounded-full border-2 border-[#c9c2ae] bg-ivory font-bold text-night shadow-[0_2px_4px_rgb(0_0_0/0.6),inset_0_-2px_0_rgb(0_0_0/0.15)]",
        className,
      )}
      style={{ width: size, height: size, fontSize: size * 0.45 }}
    >
      D
    </span>
  );
}

interface HandProgressProps {
  /** 0-based index of the current hand. */
  current: number;
  total?: number;
  className?: string;
}

/** Step indicator: the dealer button sits on the current hand. */
export function HandProgress({ current, total = 5, className }: HandProgressProps) {
  return (
    <div role="group" aria-label="Hand progress" className={cn("flex items-center gap-2", className)}>
      <ol className="flex items-center gap-0.5 min-[380px]:gap-2">
        {Array.from({ length: total }, (_, i) => {
          const state = i < current ? "done" : i === current ? "current" : "todo";
          return (
            <li
              key={i}
              aria-current={state === "current" ? "step" : undefined}
              className="flex size-8 items-center justify-center min-[380px]:size-9"
            >
              {state === "current" ? (
                <DealerButton size={30} />
              ) : (
                <span
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full font-mono text-xs",
                    state === "done"
                      ? "bg-gold text-night"
                      : "border border-gold/50 text-smoke",
                  )}
                >
                  {i + 1}
                </span>
              )}
              <span className="sr-only">
                Hand {i + 1} {state === "done" ? "(done)" : state === "current" ? "(current)" : ""}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
