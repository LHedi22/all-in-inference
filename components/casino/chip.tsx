import { cn } from "@/lib/utils";

export type ChipColor = "red" | "blue" | "black" | "purple" | "gold";

const FILL: Record<ChipColor, string> = {
  red: "var(--chip-red)",
  blue: "var(--chip-blue)",
  black: "var(--chip-black)",
  purple: "var(--chip-purple)",
  gold: "var(--gold)",
};

interface ChipProps {
  color?: ChipColor;
  /** Point value printed in the centre ring (points, never money). */
  label?: string | number;
  size?: number;
  className?: string;
}

/** SVG casino chip with edge stripes and a denomination ring. */
export function Chip({ color = "red", label, size = 40, className }: ChipProps) {
  const fill = FILL[color];
  const ink = color === "gold" ? "#0a0a0f" : "#f5f0e1";
  return (
    <svg
      viewBox="0 0 40 40"
      width={size}
      height={size}
      className={cn("shrink-0 drop-shadow-[0_2px_2px_rgb(0_0_0/0.5)]", className)}
      aria-hidden={label === undefined}
      role={label === undefined ? undefined : "img"}
      aria-label={label === undefined ? undefined : `${label} point chip`}
    >
      <circle cx="20" cy="20" r="19" fill={fill} stroke="rgb(0 0 0 / .35)" />
      {Array.from({ length: 8 }, (_, i) => (
        <rect
          key={i}
          x="17.5"
          y="1"
          width="5"
          height="6"
          rx="1"
          fill={ink}
          opacity=".9"
          transform={`rotate(${i * 45} 20 20)`}
        />
      ))}
      <circle cx="20" cy="20" r="12.5" fill={fill} stroke={ink} strokeWidth="1" strokeDasharray="2 1.6" />
      <circle cx="20" cy="20" r="10" fill="rgb(0 0 0 / .15)" />
      {label !== undefined ? (
        <text
          x="20"
          y="20"
          dy=".35em"
          textAnchor="middle"
          fontSize={String(label).length > 3 ? 6.5 : 8.5}
          fontFamily="var(--font-jetbrains), monospace"
          fontWeight="700"
          fill={ink}
        >
          {label}
        </text>
      ) : null}
    </svg>
  );
}

interface ChipStackProps {
  /** Number of chips in the stack. */
  count: number;
  color?: ChipColor;
  size?: number;
  className?: string;
  /** Accessible description, e.g. "Pot: 150 points". */
  label?: string;
}

/** A vertical stack of chips seen from the side (each chip offset upward). */
export function ChipStack({ count, color = "red", size = 36, className, label }: ChipStackProps) {
  const shown = Math.max(1, Math.min(count, 12));
  const step = size * 0.14;
  return (
    <div
      className={cn("relative", className)}
      style={{ width: size, height: size + step * (shown - 1) }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {Array.from({ length: shown }, (_, i) => (
        <div key={i} className="absolute left-0" style={{ bottom: i * step }}>
          <Chip color={color} size={size} />
        </div>
      ))}
    </div>
  );
}
