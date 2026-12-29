// The calm version of the landing liquid: one still moment of the burst, with
// the pools standing open around the headline. No motion, no WebGL. The
// viewBox is the film's own size, so it lines up with the frame behind it.
import { WIDE, TALL } from './poolShapes';

// A smooth closed curve through the traced points.
const outline = (flat) => {
  const n = flat.split(' ').map(Number), pts = [];
  for (let i = 0; i < n.length; i += 2) pts.push([n[i], n[i + 1]]);
  const at = (i) => pts[(i + pts.length) % pts.length], r = (v) => Math.round(v * 10) / 10;
  return pts.reduce((d, p, i) => {
    const a = at(i - 1), b = at(i + 1), c = at(i + 2);
    return `${d}C${r(p[0] + (b[0] - a[0]) / 6)} ${r(p[1] + (b[1] - a[1]) / 6)} ${r(b[0] - (c[0] - p[0]) / 6)} ${r(b[1] - (c[1] - p[1]) / 6)} ${b[0]} ${b[1]}`;
  }, `M${pts[0][0]} ${pts[0][1]}`) + 'Z';
};
const SHAPES = [['wide', WIDE.map(outline).join('')], ['tall', TALL.map(outline).join('')]];

export default function StillPools({ film, hidden }) {
  return (
    <svg aria-hidden className="landing-still absolute inset-0 h-full w-full" style={{ opacity: hidden ? 0 : 1 }} viewBox="0 0 1280 612" preserveAspectRatio="xMidYMid slice">
      <defs>
        {/* The shader's grade: cold by brightness, with the glowing traces kept hot. */}
        <filter id="landing-cold" colorInterpolationFilters="sRGB" x="0" y="0" width="1" height="1">
          <feColorMatrix in="SourceGraphic" result="light" values="0.6 1.18 0.22 0 0  0.6 1.18 0.22 0 0  0.6 1.18 0.22 0 0  0 0 0 1 0" />
          <feComponentTransfer in="light" result="cold">
            <feFuncR type="table" tableValues="0.006 0.015 0.032 0.269 0.9" />
            <feFuncG type="table" tableValues="0.02 0.107 0.284 0.569 0.99" />
            <feFuncB type="table" tableValues="0.04 0.145 0.357 0.646 1" />
          </feComponentTransfer>
          <feColorMatrix in="SourceGraphic" result="hot" values="0 0 0 0 1  0 0 0 0 0.42  0 0 0 0 0.28  3.3 -2 0 0 -1.3" />
          <feMerge><feMergeNode in="cold" /><feMergeNode in="hot" /></feMerge>
        </filter>
        <filter id="landing-shade" x="-0.1" y="-0.1" width="1.2" height="1.2"><feGaussianBlur stdDeviation="3.2" /></filter>
        <linearGradient id="landing-rim" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="420" y2="420" spreadMethod="reflect">
          <stop offset="0" stopColor="#ff8a96" stopOpacity="0.35" /><stop offset="1" stopColor="#dffcff" stopOpacity="0.95" />
        </linearGradient>
        {SHAPES.map(([id, d]) => <clipPath key={id} id={`landing-${id}`}><path d={d} clipRule="evenodd" /></clipPath>)}
      </defs>
      {SHAPES.map(([id, d]) => (
        <g key={id} className={`landing-${id}`}>
          <g clipPath={`url(#landing-${id})`}>
            <image href={film} width="1280" height="612" filter="url(#landing-cold)" />
            <path d={d} transform="translate(2.5 3.5)" fill="none" stroke="#01060a" strokeOpacity="0.75" strokeWidth="7" filter="url(#landing-shade)" />
          </g>
          <path d={d} fill="none" stroke="url(#landing-rim)" strokeWidth="1" />
        </g>
      ))}
    </svg>
  );
}
