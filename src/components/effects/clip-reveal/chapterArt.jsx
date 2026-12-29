// The picture inside each chapter, drawn from what the role was about.
// Pure decoration: everything it hints at is written out in the text beside it.
// Marks are grouped into a handful of paths so the wipe stays cheap to paint.

const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const n1 = (n) => n.toFixed(1);

// Job lanes: each lane a stream of runs, brighter along the front of the wave.
const jobs = (() => {
  const rnd = seeded(7);
  const tiers = ["", "", "", ""];
  for (let row = 0; row < 30; row += 1) {
    const y = 14 + row * 15.4;
    let x = -20 - rnd() * 40;
    while (x < 480) {
      const len = 5 + rnd() ** 2.4 * 78;
      const mid = x + len / 2;
      const front = 330 - 120 * Math.sin(row / 6.2) - row * 3;
      const near = Math.exp(-(((mid - front) / 92) ** 2));
      const tier = Math.min(3, Math.floor((near * 0.85 + rnd() * 0.3) * 4));
      tiers[tier] += `M${n1(x)} ${n1(y)}h${n1(len)}`;
      x += len + 9 + rnd() * 16;
    }
  }
  return tiers;
})();

function JobsArt() {
  return (
    <svg viewBox="0 0 460 460" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
      {jobs.map((d, i) => <path key={i} d={d} opacity={[0.13, 0.3, 0.6, 1][i]} />)}
    </svg>
  );
}

// One graph at three moments in time; each later slice has grown more edges.
const graph = (() => {
  const rnd = seeded(21);
  const pts = [];
  for (let tries = 0; pts.length < 17 && tries < 4000; tries += 1) {
    const p = [rnd() * 1.8 - 0.9, rnd() * 1.8 - 0.9];
    if (pts.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.36)) pts.push(p);
  }
  const pairs = [];
  pts.forEach((a, i) => pts.forEach((b, j) => {
    if (j > i) pairs.push([i, j, Math.hypot(a[0] - b[0], a[1] - b[1])]);
  }));
  pairs.sort((a, b) => a[2] - b[2]);
  const flagged = pts.reduce((best, p, i) => (Math.hypot(...p) < Math.hypot(...pts[best]) ? i : best), 0);
  const at = (s, [u, v]) => [230 + (u - v) * 104, 92 + s * 128 + (u + v) * 40];
  const slices = [12, 20, 30].map((edges, s) => {
    const out = { edges: "", hot: "", dots: "", s };
    pairs.slice(0, edges).forEach(([i, j]) => {
      const a = at(s, pts[i]), b = at(s, pts[j]);
      out[i === flagged || j === flagged ? "hot" : "edges"] += `M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}`;
    });
    pts.forEach((p) => { const [x, y] = at(s, p); out.dots += `M${n1(x)} ${n1(y)}h0`; });
    out.plane = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((c) => at(s, c).map(n1).join(" ")).join("L");
    out.flag = at(s, pts[flagged]);
    return out;
  });
  const threads = pts.filter((_, i) => i % 3 === 0 || i === flagged)
    .map((p) => { const a = at(0, p), b = at(2, p); return `M${n1(a[0])} ${n1(a[1])}V${n1(b[1])}`; }).join("");
  return { slices, threads };
})();

function GraphArt() {
  return (
    <svg viewBox="0 0 460 460" preserveAspectRatio="xMaxYMid meet" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <path d={graph.threads} strokeWidth="1" strokeDasharray="1 6" opacity=".55" />
      {graph.slices.map(({ s, plane, edges, hot, dots, flag }) => (
        <g key={s}>
          <path d={`M${plane}Z`} fill="currentColor" fillOpacity={0.05 + s * 0.03} strokeWidth="1" strokeOpacity=".32" />
          <path d={edges} strokeWidth="1.4" opacity=".5" />
          <path d={hot} strokeWidth="2.6" />
          <path d={dots} strokeWidth="7" />
          <circle cx={flag[0]} cy={flag[1]} r={9 + s * 3} strokeWidth="1.6" />
          <circle cx={flag[0]} cy={flag[1]} r="5.5" fill="currentColor" stroke="none" />
        </g>
      ))}
    </svg>
  );
}

// A full arena seen from above, with three places lit.
const field = (() => {
  const rnd = seeded(3);
  const tiers = ["", "", ""];
  for (let ring = 2; ring < 25; ring += 1) {
    const r = 18 + ring * 15;
    const count = Math.round((2 * Math.PI * r) / 13.5);
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + ring * 0.37;
      const x = 230 + Math.cos(a) * r, y = 196 + Math.sin(a) * r;
      if (x < -6 || x > 466 || y < -60 || y > 520) continue;
      tiers[Math.min(2, Math.floor((ring / 25) * 2.2 + rnd() * 1.1))] += `M${n1(x)} ${n1(y)}h0`;
    }
  }
  return tiers;
})();

function FieldArt() {
  return (
    <svg viewBox="0 0 460 460" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" strokeLinecap="round">
      {field.map((d, i) => <path key={i} d={d} strokeWidth={[5, 4, 3][i]} opacity={[0.75, 0.42, 0.22][i]} />)}
      {[[230, 172, 15], [204, 210, 11], [256, 214, 11]].map(([x, y, r]) => (
        <g key={x}>
          <circle cx={x} cy={y} r={r} fill="currentColor" stroke="none" />
          <circle cx={x} cy={y} r={r + 7} strokeWidth="1.4" opacity=".6" />
        </g>
      ))}
    </svg>
  );
}

const ART = { jobs: JobsArt, graph: GraphArt, field: FieldArt };
const ORDER = [JobsArt, GraphArt, FieldArt];

export default function ChapterArt({ name, index = 0 }) {
  const Picture = ART[name] ?? ORDER[index % ORDER.length];
  return <Picture />;
}
