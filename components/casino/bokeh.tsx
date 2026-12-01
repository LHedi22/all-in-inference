/** Slow, blurred casino lights in the background. Decorative only; static under reduced motion. */
const LIGHTS = [
  { x: 8, y: 18, s: 140, c: "rgb(212 175 55 / .22)" },
  { x: 82, y: 12, s: 180, c: "rgb(255 59 92 / .16)" },
  { x: 70, y: 70, s: 220, c: "rgb(212 175 55 / .16)" },
  { x: 18, y: 78, s: 160, c: "rgb(46 230 214 / .07)" },
  { x: 48, y: 40, s: 260, c: "rgb(241 217 138 / .06)" },
  { x: 92, y: 48, s: 120, c: "rgb(200 16 46 / .16)" },
];

export function Bokeh() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="animate-bokeh absolute -inset-[5%]">
        {LIGHTS.map((l, i) => (
          <span
            key={i}
            className="absolute rounded-full blur-2xl"
            style={{
              left: `${l.x}%`,
              top: `${l.y}%`,
              width: l.s,
              height: l.s,
              background: `radial-gradient(circle, ${l.c}, transparent 70%)`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
