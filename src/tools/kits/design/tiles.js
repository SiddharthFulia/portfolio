// Seamless tiles as SVG. Each one: size of the tile and width of a line → [width, height, shapes].
// INK, MORE and PAPER stand for the colours.
const r = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d + 0;
const line = (d, w, more = "") => `<path d="${d}" fill="none" stroke="INK" stroke-width="${r(w)}"${more}/>`;
const fill = (d, color = "INK", more = "") => `<path d="${d}" fill="${color}"${more}/>`;
const dot = (x, y, radius, more = 'fill="INK"') => `<circle cx="${r(x)}" cy="${r(y)}" r="${r(radius)}" ${more}/>`;
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** The same numbers every time, so a picture stays as it was. */
export const dice = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

const slant = (n) => `M${r(-n / 2)} ${r(n / 2)}L${r(n / 2)} ${r(-n / 2)}M0 ${n}L${n} 0M${r(n / 2)} ${r(n * 1.5)}L${r(n * 1.5)} ${r(n / 2)}`;
const back = (n) => `M${r(-n / 2)} ${r(n / 2)}L${r(n / 2)} ${r(n * 1.5)}M0 0L${n} ${n}M${r(n / 2)} ${r(-n / 2)}L${r(n * 1.5)} ${r(n / 2)}`;
const SIN = Math.sqrt(3);
const scales = (n, w, rings) => [n, n / 2, range(-2, 4).flatMap((j) => (j % 2 ? [0, n] : [n / 2]).flatMap((x) => rings.map((k) => dot(x, (j * n) / 4, (n / 2 - w / 2) * k, `fill="PAPER" stroke="INK" stroke-width="${r(w)}"`)))).join("")];
const cube = (x, y, n, s) => fill(`M${r(x)} ${r(y - s)}l${r(n / 2)} ${r(s / 2)}l${r(-n / 2)} ${r(s / 2)}l${r(-n / 2)} ${r(-s / 2)}Z`, "INK", ' fill-opacity=".35"') + fill(`M${r(x - n / 2)} ${r(y - s / 2)}l${r(n / 2)} ${r(s / 2)}v${r(s)}l${r(-n / 2)} ${r(-s / 2)}Z`) + fill(`M${r(x + n / 2)} ${r(y - s / 2)}l${r(-n / 2)} ${r(s / 2)}v${r(s)}l${r(n / 2)} ${r(-s / 2)}Z`, "INK", ' fill-opacity=".68"');

export const TILES = {
  dots: ["Dots", (n, w) => [n, n, dot(n / 2, n / 2, w)]],
  offset: ["Offset dots", (n, w) => [n, n, [[0, 0], [n, 0], [0, n], [n, n], [n / 2, n / 2]].map(([x, y]) => dot(x, y, w)).join("")]],
  stripes: ["Slanted stripes", (n, w) => [n, n, line(slant(n), w)]],
  lines: ["Straight stripes", (n, w) => [n, n, fill(`M0 0H${w}V${n}H0Z`)]],
  grid: ["Grid", (n, w) => [n, n, fill(`M0 0H${n}V${w}H${w}V${n}H0Z`)]],
  graph: ["Graph paper", (n, w) => { const s = n / 5, t = Math.max(0.5, w / 2); return [n, n, fill(range(1, 4).map((i) => `M${r(i * s)} 0h${r(t)}V${n}h${r(-t)}ZM0 ${r(i * s)}H${n}v${r(t)}H0Z`).join(""), "INK", ' fill-opacity=".45"') + fill(`M0 0H${n}V${w}H${w}V${n}H0Z`)]; }],
  crossed: ["Crossed lines", (n, w) => [n, n, line(slant(n) + back(n), w)]],
  checks: ["Checks", (n) => [n, n, fill(`M0 0H${r(n / 2)}V${r(n / 2)}H0ZM${r(n / 2)} ${r(n / 2)}H${n}V${n}H${r(n / 2)}Z`)]],
  cloth: ["Table cloth", (n) => [n, n, fill(`M0 0H${r(n / 2)}V${n}H0Z`, "INK", ' fill-opacity=".5"') + fill(`M0 0H${n}V${r(n / 2)}H0Z`, "INK", ' fill-opacity=".5"')]],
  diamonds: ["Diamonds", (n) => [r(n * 0.7), n, fill(`M${r(n * 0.35)} 0L${r(n * 0.7)} ${r(n / 2)}L${r(n * 0.35)} ${n}L0 ${r(n / 2)}Z`)]],
  triangles: ["Triangles", (n) => { const h = r((n * SIN) / 2); return [n, h, fill(`M0 ${h}L${r(n / 2)} 0L${n} ${h}Z`)]; }],
  zigzag: ["Zigzag", (n, w) => { const h = r(n / 2 + w), a = r(h * 0.22), b = r(h * 0.78); return [n, h, line(`M${r(-n / 2)} ${a}L0 ${b}L${r(n / 2)} ${a}L${n} ${b}L${r(n * 1.5)} ${a}`, w)]; }],
  waves: ["Waves", (n, w) => { const h = r(n / 2 + w); return [n, h, line(`M${r(-n / 2)} ${r(h / 2)}q${r(n / 4)} ${r(-n * 0.32)} ${r(n / 2)} 0t${r(n / 2)} 0t${r(n / 2)} 0t${r(n / 2)} 0`, w)]; }],
  scales: ["Scales", (n, w) => scales(n, w, [1])],
  sea: ["Sea waves", (n, w) => scales(n, w, [1, 0.68, 0.36])],
  petals: ["Petals", (n, w) => [n, n, [[0, 0], [n, 0], [0, n], [n, n], [n / 2, n / 2]].map(([x, y]) => dot(x, y, n / 2, `fill="none" stroke="INK" stroke-width="${r(w)}"`)).join("")]],
  honeycomb: ["Honeycomb", (n, w) => { const s = n / SIN; return [n, r(3 * s), line(`M${r(n / 2)} 0L${n} ${r(s / 2)}V${r(1.5 * s)}L${r(n / 2)} ${r(2 * s)}L0 ${r(1.5 * s)}V${r(s / 2)}ZM${r(n / 2)} ${r(2 * s)}V${r(3 * s)}M0 ${r(3.5 * s)}L${r(n / 2)} ${r(3 * s)}L${n} ${r(3.5 * s)}`, w)]; }],
  cubes: ["Cubes", (n) => { const s = n / SIN; return [n, r(3 * s), [[n / 2, s], [0, 2.5 * s], [n, 2.5 * s], [0, -0.5 * s], [n, -0.5 * s]].map(([x, y]) => cube(x, y, n, s)).join("")]; }],
  bricks: ["Bricks", (n, w) => { const h = r(n / 2), m = r(n / 4); return [n, h, fill(`M0 0H${n}V${w}H0ZM0 ${m}H${n}v${w}H0ZM0 0H${w}V${m}H0ZM${h} ${m}h${w}V${h}h${-w}Z`)]; }],
  plus: ["Plus signs", (n, w) => { const arm = Math.min(n * 0.3, w * 2.6), at = (x, y) => `M${r(x - arm)} ${r(y - w / 2)}h${r(arm - w / 2)}v${r(w / 2 - arm)}h${r(w)}v${r(arm - w / 2)}h${r(arm - w / 2)}v${r(w)}h${r(w / 2 - arm)}v${r(arm - w / 2)}h${r(-w)}v${r(w / 2 - arm)}h${r(w / 2 - arm)}Z`; return [n, n, fill([[0, 0], [n, 0], [0, n], [n, n], [n / 2, n / 2]].map(([x, y]) => at(x, y)).join(""))]; }],
  confetti: ["Confetti", (n, w, seed) => {
    const go = dice(seed), all = [], placed = [];
    for (let t = 0; t < 400 && placed.length < 18; t++) {
      const x = go() * n, y = go() * n, size = n * 0.045 + w * 0.6;
      if (placed.some(([a, b]) => { const dx = Math.min(Math.abs(a - x), n - Math.abs(a - x)), dy = Math.min(Math.abs(b - y), n - Math.abs(b - y)); return Math.hypot(dx, dy) < n * 0.17; })) continue;
      placed.push([x, y]);
      const kind = placed.length % 3, turn = Math.round(go() * 180), color = go() < 0.5 ? "INK" : "MORE";
      for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) {
        const X = x + dx, Y = y + dy, e = size * 1.6;
        if (X < -e || X > n + e || Y < -e || Y > n + e) continue;
        all.push(kind === 0 ? dot(X, Y, size * 0.5, `fill="${color}"`) : kind === 1 ? `<path d="M${r(-size)} 0H${r(size)}" stroke="${color}" stroke-width="${r(w)}" stroke-linecap="round" transform="translate(${r(X)} ${r(Y)}) rotate(${turn})"/>` : `<path d="M0 ${r(-size * 0.8)}L${r(size * 0.75)} ${r(size * 0.5)}H${r(-size * 0.75)}Z" fill="${color}" transform="translate(${r(X)} ${r(Y)}) rotate(${turn})"/>`);
      }
    }
    return [n, n, all.join("")];
  }],
};
export const TWO_INKS = ["confetti"];

/** { kind, size, line, ink, more, paper, seed } → the tile as SVG. */
export function tile(s, wrap = 1) {
  const [w, h, body] = TILES[s.kind][1](s.size, s.line, s.seed ?? 1), paint = (t) => t.replaceAll("INK", s.ink).replaceAll("MORE", s.more ?? s.ink).replaceAll("PAPER", s.paper);
  return { w, h, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${r(w * wrap)}" height="${r(h * wrap)}" viewBox="0 0 ${w} ${h}">${paint(body)}</svg>` };
}
/** SVG as an address for CSS: only what must be changed is changed. */
export const cssUrl = (svg) => `url("data:image/svg+xml,${svg.replace(/"/g, "'").replace(/%/g, "%25").replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E").replace(/&/g, "%26").replace(/\s+/g, " ").trim()}")`;
