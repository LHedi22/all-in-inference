import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Small Art Deco corner ornament (gold). Rotate for each corner. */
export function DecoCorner({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden
      className={cn("pointer-events-none size-6 text-gold", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
    >
      <path d="M1 31V1h30" />
      <path d="M5 31V5h26" opacity=".6" />
      <path d="M1 9h4M9 1v4" />
      <path d="M9 9l5 5M9 9h6M9 9v6" opacity=".8" />
      <rect x="7.5" y="7.5" width="3" height="3" transform="rotate(45 9 9)" fill="currentColor" />
    </svg>
  );
}

const CORNERS = [
  "left-1.5 top-1.5",
  "right-1.5 top-1.5 rotate-90",
  "right-1.5 bottom-1.5 rotate-180",
  "left-1.5 bottom-1.5 -rotate-90",
];

interface DecoPanelProps extends Omit<ComponentProps<"section">, "title"> {
  title?: ReactNode;
  /** Small text under the title. */
  kicker?: ReactNode;
  size?: "md" | "projector";
}

/** Dark glass panel with a 1px gold border and Deco corners (§3). */
export function DecoPanel({
  title,
  kicker,
  size = "md",
  className,
  children,
  ...props
}: DecoPanelProps) {
  const big = size === "projector";
  return (
    <section
      className={cn("deco-glass relative rounded-md px-5 pt-6 pb-5 sm:px-7", className)}
      {...props}
    >
      {CORNERS.map((pos) => (
        <DecoCorner key={pos} className={cn("absolute", pos)} />
      ))}
      {title ? (
        <header className="mb-4 text-center">
          <h2
            className={cn(
              "font-display text-gold-engraved font-bold tracking-[0.08em] uppercase",
              big ? "text-4xl" : "text-lg sm:text-xl",
            )}
          >
            {title}
          </h2>
          {kicker ? <p className={cn("text-smoke mt-1", big ? "text-2xl" : "text-sm")}>{kicker}</p> : null}
        </header>
      ) : null}
      {children}
    </section>
  );
}

/** Thin gold line with a centred diamond. */
export function DecoDivider({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3 text-gold", className)} role="separator">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-gold/70" />
      <span aria-hidden className="text-xs">
        {"\u2666\uFE0E"}
      </span>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-gold/70" />
    </div>
  );
}

/** Uppercase gold display heading. */
export function DecoHeading({ className, ...props }: ComponentProps<"h1">) {
  return (
    <h1
      className={cn(
        "font-display text-gold-engraved font-bold tracking-[0.08em] uppercase",
        className,
      )}
      {...props}
    />
  );
}
