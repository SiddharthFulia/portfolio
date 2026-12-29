// RatingArc — hand-coded competitive-programming rating gauge (no chart lib).
// A 180° arc: token-hairline track, brand-gradient fill drawn to the rating,
// star-threshold ticks, and a marker dot at the current/peak rating. All
// colours are CSS-var tokens so it re-skins itself in both themes; the draw
// animation runs once in-view and is skipped for prefers-reduced-motion.
//
// <RatingArc rating={2114} caption="peak rating" />
import { motion, useReducedMotion } from "framer-motion";

const CX = 120;
const CY = 118;
const R = 96;

// CodeChef star bands — tick marks on the dial.
const DEFAULT_THRESHOLDS = [
  { value: 1400, label: "2★" },
  { value: 1600, label: "3★" },
  { value: 1800, label: "4★" },
  { value: 2000, label: "5★" },
  { value: 2200, label: "6★" },
  { value: 2500, label: "7★" },
];

// 0 → left end of the arc, 1 → right end.
const point = (f, r = R) => {
  const t = Math.PI * (1 - f); // π at f=0 … 0 at f=1
  return { x: CX + r * Math.cos(t), y: CY - r * Math.sin(t) };
};

export default function RatingArc({
  rating,
  min = 1000,
  max = 2600,
  thresholds = DEFAULT_THRESHOLDS,
  caption = "peak rating",
}) {
  const reduce = useReducedMotion();
  const frac = Math.min(1, Math.max(0, (rating - min) / (max - min)));
  const pct = frac * 100;
  const dot = point(frac);
  const arcD = `M ${CX - R} ${CY} A ${R} ${R} 0 0 1 ${CX + R} ${CY}`;
  const gradId = "rating-arc-grad";

  return (
    <div className="relative mx-auto w-full max-w-[300px]">
      <svg viewBox="0 0 240 132" role="img" aria-label={`Rating ${rating}`} className="block w-full">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--accent)" />
            <stop offset="55%" stopColor="var(--rose)" />
            <stop offset="100%" stopColor="var(--fuchsia)" />
          </linearGradient>
        </defs>

        {/* track */}
        <path d={arcD} fill="none" stroke="var(--line-strong)" strokeWidth="10" strokeLinecap="round" />

        {/* star-threshold ticks + labels */}
        {thresholds
          .filter((t) => t.value >= min && t.value <= max)
          .map((t) => {
            const f = (t.value - min) / (max - min);
            const a = point(f, R - 9);
            const b = point(f, R + 9);
            const l = point(f, R - 24);
            return (
              <g key={t.value}>
                <line
                  x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                  stroke="var(--text-3)" strokeWidth="1" opacity="0.45"
                />
                <text
                  x={l.x} y={l.y}
                  textAnchor="middle" dominantBaseline="middle"
                  fontFamily="var(--font-mono)" fontSize="8"
                  fill="var(--text-3)"
                >
                  {t.label}
                </text>
              </g>
            );
          })}

        {/* rating fill — pathLength=100 so the dasharray is a plain percentage */}
        <motion.path
          d={arcD}
          pathLength="100"
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth="10"
          strokeLinecap="round"
          initial={reduce ? false : { strokeDasharray: "0 100" }}
          whileInView={{ strokeDasharray: `${pct} 100` }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        />

        {/* marker dot at the rating */}
        <motion.g
          initial={reduce ? false : { opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ delay: reduce ? 0 : 0.3, duration: 0.25 }}
        >
          <circle cx={dot.x} cy={dot.y} r="10" fill="var(--fuchsia)" opacity="0.22" />
          <circle cx={dot.x} cy={dot.y} r="5" fill="var(--bg)" stroke="var(--fuchsia)" strokeWidth="2.5" />
        </motion.g>

        {/* dial endpoints */}
        <text
          x={CX - R} y={CY + 12} textAnchor="middle"
          fontFamily="var(--font-mono)" fontSize="8" fill="var(--text-3)"
        >
          {min}
        </text>
        <text
          x={CX + R} y={CY + 12} textAnchor="middle"
          fontFamily="var(--font-mono)" fontSize="8" fill="var(--text-3)"
        >
          {max}
        </text>
      </svg>

      {/* centre readout — HTML so the serif gradient type matches the site */}
      <div className="pointer-events-none absolute inset-x-0 bottom-1 text-center">
        <p className="w-fit mx-auto font-serif text-4xl italic leading-none text-grad">{rating}</p>
        <p className="mt-1 text-[11px] uppercase tracking-wider text-ink-3">{caption}</p>
      </div>
    </div>
  );
}
