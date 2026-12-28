// StudioArt — one small line drawing per AI studio, used on the hub.
//
// Each shows what the studio does rather than a screenshot of it: agents
// around one question, a storyboard, a picture resolving out of dots, a
// waveform, a wireframe solid, a face being found. Inline SVG, drawn with the
// theme's ink plus the studio hue (--h), so both themes work and nothing is
// downloaded. Decorative only. Motion is hover-only, transform/opacity, and
// lives in styles/ai.css (.ai-art-*).

const ink = "rgb(var(--ink-1-c))";
const hue = "var(--h)";
const range = (n) => Array.from({ length: n }, (_, i) => i);
const r1 = (n) => Math.round(n * 10) / 10;

/* ── Chat: one question, four agents ── */
const AGENTS = [
  { label: "research", x: 62, y: 34 },
  { label: "write", x: 258, y: 34 },
  { label: "code", x: 62, y: 116 },
  { label: "remember", x: 258, y: 116 },
];
function ChatArt() {
  return (
    <svg viewBox="0 0 320 150" className="h-full w-full">
      {AGENTS.map((a, i) => {
        const d = `M160 75 C ${a.x < 160 ? 118 : 202} 75, ${a.x < 160 ? 128 : 192} ${a.y}, ${a.x} ${a.y}`;
        return (
          <g key={a.label} fill="none" strokeWidth="1.25" strokeLinecap="round">
            <path d={d} stroke={ink} strokeOpacity=".2" />
            <path d={d} stroke={hue} className="ai-art-lit" style={{ transitionDelay: `${i * 70}ms` }} />
          </g>
        );
      })}
      <circle cx="160" cy="75" r="26" fill={hue} fillOpacity=".12" />
      <circle cx="160" cy="75" r="11" fill={hue} />
      {AGENTS.map((a) => {
        const w = a.label.length * 7.2 + 26;
        return (
          <g key={a.label}>
            <rect x={a.x - w / 2} y={a.y - 14} width={w} height="28" rx="14" fill="rgb(var(--surface-2-c))" stroke={ink} strokeOpacity=".16" />
            <text x={a.x} y={a.y + 4} textAnchor="middle" fontSize="12" fill={ink} fillOpacity=".78" style={{ fontFamily: "var(--font-mono)" }}>{a.label}</text>
          </g>
        );
      })}
    </svg>
  );
}

/* ── Video: a storyboard, one shot per frame ── */
const FRAMES = 9;
function VideoArt() {
  const w = 104, gap = 10, h = 118;
  return (
    <svg viewBox={`0 0 ${FRAMES * (w + gap) - gap} ${h}`} preserveAspectRatio="xMidYMid slice" className="h-full w-full">
      <defs>
        <clipPath id="ai-frame"><rect width={w} height={h} rx="12" /></clipPath>
      </defs>
      {range(FRAMES).map((i) => {
        const t = i / (FRAMES - 1);
        const cx = r1(14 + t * (w - 28));
        const cy = r1(78 - Math.sin(t * Math.PI) * 50);
        const pan = -t * 46;
        return (
          <g key={i} transform={`translate(${i * (w + gap)} 0)`}>
            <g clipPath="url(#ai-frame)">
              <rect width={w} height={h} fill={hue} fillOpacity={0.04 + Math.sin(t * Math.PI) * 0.07} />
              <circle cx={cx} cy={cy} r="9" fill={hue} fillOpacity={0.35 + Math.sin(t * Math.PI) * 0.65} />
              <path d={`M${pan} 92 q 26 -30 52 -4 t 46 -10 t 54 4 V ${h} H ${pan} Z`} fill="rgb(var(--surface-2-c))" stroke={ink} strokeOpacity=".2" />
            </g>
            <rect x=".5" y=".5" width={w - 1} height={h - 1} rx="11.5" fill="none" stroke={ink} strokeOpacity=".12" />
          </g>
        );
      })}
    </svg>
  );
}

/* ── Image: a picture resolving out of dots ── */
const N = 14;
const DOTS = range(N * N).map((i) => {
  const x = i % N, y = Math.floor(i / N);
  const sun = Math.hypot(x - 9.5, y - 3.5) < 2.6;
  const ridge = 8.6 + Math.sin(x * 0.55 + 2.8) * 2;
  const depth = (y - ridge) / (N - ridge);
  return { x: 4.5 + x * 8.54, y: 4.5 + y * 8.54, sun, r: r1(sun ? 3.7 : depth > 0 ? 1.5 + depth * 2.3 : 0.8) };
});
function ImageArt() {
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full">
      {DOTS.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={d.sun ? hue : ink} fillOpacity={d.sun ? 1 : 0.32} />
      ))}
    </svg>
  );
}

/* ── Audio: a waveform ── */
const BARS = [14, 26, 44, 34, 58, 82, 60, 96, 72, 48, 78, 56, 36, 50, 28, 18, 10];
function AudioArt() {
  return (
    <svg viewBox="0 0 120 120" className="h-full w-full">
      {BARS.map((h, i) => (
        <rect key={i} x={3 + i * 6.8} y={r1(60 - h / 2)} width="3.6" height={h} rx="1.8"
          fill={i < 9 ? hue : ink} fillOpacity={i < 9 ? 1 : 0.32}
          className="ai-art-bar" style={{ transitionDelay: `${i * 14}ms` }} />
      ))}
    </svg>
  );
}

/* ── 3D: an icosahedron, near edges brighter than far ones ── */
const SOLID = (() => {
  const p = (1 + Math.sqrt(5)) / 2;
  const raw = [];
  for (const a of [-1, 1]) for (const b of [-p, p]) raw.push([0, a, b], [a, b, 0], [b, 0, a]);
  const [ax, ay] = [0.42, 0.5];
  const pts = raw.map(([x, y, z]) => {
    const y1 = y * Math.cos(ax) - z * Math.sin(ax), z1 = y * Math.sin(ax) + z * Math.cos(ax);
    return [x * Math.cos(ay) + z1 * Math.sin(ay), y1, -x * Math.sin(ay) + z1 * Math.cos(ay)];
  });
  const edges = [];
  raw.forEach((a, i) => raw.forEach((b, j) => {
    if (j > i && Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - 2) < 0.01) edges.push([i, j]);
  }));
  const at = ([x, y]) => [r1(75 + x * 33), r1(75 + y * 33)];
  return {
    edges: edges.map(([i, j]) => ({ a: at(pts[i]), b: at(pts[j]), near: (pts[i][2] + pts[j][2]) / 2 > 0 })),
    nodes: pts.filter((v) => v[2] > 0).map(at),
  };
})();
function SolidArt() {
  return (
    <svg viewBox="0 0 150 150" className="h-full w-full">
      <ellipse cx="75" cy="140" rx="40" ry="4" fill={ink} fillOpacity=".08" />
      <g className="ai-art-turn">
        {SOLID.edges.map((e, i) => (
          <line key={i} x1={e.a[0]} y1={e.a[1]} x2={e.b[0]} y2={e.b[1]} strokeLinecap="round"
            stroke={e.near ? hue : ink} strokeOpacity={e.near ? 1 : 0.22} strokeWidth={e.near ? 1.4 : 1} />
        ))}
        {SOLID.nodes.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.4" fill={hue} />)}
      </g>
    </svg>
  );
}

/* ── Vision: a face, found ── */
const FACE = [[75, 30], [97, 38], [107, 60], [103, 86], [90, 106], [75, 113], [60, 106], [47, 86], [43, 60], [53, 38]];
const FEATURES = [[58, 62], [92, 62], [75, 80], [64, 94], [86, 94]];
const MESH = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 0]];
const INNER = [[9, 10], [0, 10], [8, 10], [0, 11], [1, 11], [2, 11], [10, 11], [10, 12], [11, 12], [7, 13], [12, 13], [12, 14], [3, 14], [13, 14], [6, 13], [5, 13], [5, 14], [4, 14], [7, 10], [3, 11]];
function VisionArt() {
  const v = [...FACE, ...FEATURES];
  const line = ([a, b], i, o) => <line key={`${o}${i}`} x1={v[a][0]} y1={v[a][1]} x2={v[b][0]} y2={v[b][1]} stroke={ink} strokeOpacity={o} />;
  return (
    <svg viewBox="0 0 150 150" className="h-full w-full">
      {MESH.map((e, i) => line(e, i, 0.34))}
      {INNER.map((e, i) => line(e, i, 0.18))}
      {v.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i > 9 ? 2.8 : 1.8} fill={i > 9 ? hue : ink} fillOpacity={i > 9 ? 1 : 0.6} />)}
      <path d="M24 38 V26 a10 10 0 0 1 10-10 H46 M104 16 H116 a10 10 0 0 1 10 10 V38 M126 108 V120 a10 10 0 0 1-10 10 H104 M46 130 H34 a10 10 0 0 1-10-10 V108"
        fill="none" stroke={hue} strokeWidth="2" strokeLinecap="round" className="ai-art-frame" />
    </svg>
  );
}

const ART = { chat: ChatArt, video: VideoArt, image: ImageArt, audio: AudioArt, "3d": SolidArt, vision: VisionArt };

export default function StudioArt({ id, className = "" }) {
  const Art = ART[id];
  return Art ? <div aria-hidden className={className}><Art /></div> : null;
}
