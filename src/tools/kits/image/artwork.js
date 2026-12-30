// Pictures made into something else: dots, big pixels, pencil, paint, triangles.
// Same kind of functions as in pixels.js.
import { blurPlane, fromLab, hexOf, labOf, lum, random, rgbOf } from "./pixels.js";

const long = (img) => Math.max(img.width, img.height);
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a || 1e-9)); return t * t * (3 - 2 * t); };
const lightOf = (img) => { const { data } = img, out = new Float32Array(data.length / 4); for (let i = 0, j = 0; i < out.length; i++, j += 4) out[i] = data[j + 3] === 255 ? lum(data[j], data[j + 1], data[j + 2]) : 255 + ((lum(data[j], data[j + 1], data[j + 2]) - 255) * data[j + 3]) / 255; return out; };

/** The average colour of W x H equal fields. */
export function shrink(img, W, H) {
  const { data, width: w, height: h } = img, out = new Float32Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    const y0 = Math.floor((y * h) / H), y1 = Math.max(y0 + 1, Math.floor(((y + 1) * h) / H));
    for (let x = 0; x < W; x++) {
      const x0 = Math.floor((x * w) / W), x1 = Math.max(x0 + 1, Math.floor(((x + 1) * w) / W));
      let r = 0, g = 0, b = 0, a = 0;
      for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) { const p = (j * w + i) * 4, q = data[p + 3]; r += data[p] * q; g += data[p + 1] * q; b += data[p + 2] * q; a += q; }
      const p = (y * W + x) * 4; if (a) { out[p] = r / a; out[p + 1] = g / a; out[p + 2] = b / a; } out[p + 3] = a / ((y1 - y0) * (x1 - x0));
    }
  }
  return out;
}

export const PALETTES = {
  handheld: ["#0f380f", "#306230", "#8bac0f", "#cadc9f"],
  ink: ["#000000", "#ffffff"],
  dusk: ["#1b1033", "#4a1e5c", "#9b2f6b", "#e0526a", "#ff9668", "#ffd9a0"],
  arcade: ["#0b0b14", "#3a3f5c", "#7d86a8", "#f4f4f0", "#d03b45", "#f28c38", "#f8d64e", "#4cae5b", "#2a6b57", "#3f8de0", "#7bd0f0", "#7a4fc0", "#e67fb4", "#8a5a3a", "#f0c49a", "#23285e"],
  sea: ["#04151f", "#0b3a4a", "#14728a", "#46b3b8", "#b7e4d3", "#f6f2d8"],
  coffee: ["#1c120c", "#4b2e1e", "#8a5a3b", "#c79a6b", "#f0dcc0"],
};
/** A picture of n colours, with the fields between them mixed by dots. */
function toPalette(px, W, H, colors, mix) {
  const pal = colors.map(rgbOf), labs = pal.map((c) => labOf(...c));
  const nearest = (r, g, b) => { const l = labOf(clamp(Math.round(r), 0, 255), clamp(Math.round(g), 0, 255), clamp(Math.round(b), 0, 255)); let at = 0, d = Infinity; for (let i = 0; i < labs.length; i++) { const e = (l[0] - labs[i][0]) ** 2 + 2 * ((l[1] - labs[i][1]) ** 2 + (l[2] - labs[i][2]) ** 2); if (e < d) { d = e; at = i; } } return at; };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], step = 210 / Math.max(2, Math.cbrt(pal.length) * 1.6);
  const error = mix === "spread" ? new Float32Array((W + 2) * 3 * 2) : null;
  let row = 0;
  for (let y = 0; y < H; y++) {
    if (error) { error.fill(0, (row ^ 1) * (W + 2) * 3, ((row ^ 1) + 1) * (W + 2) * 3); }
    for (let x = 0; x < W; x++) {
      const p = (y * W + x) * 4;
      let r = px[p], g = px[p + 1], b = px[p + 2];
      if (mix === "grid") { const d = ((BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 - 0.5) * step; r += d; g += d; b += d; }
      const e = error && (row * (W + 2) + x + 1) * 3;
      if (error) { r += error[e]; g += error[e + 1]; b += error[e + 2]; }
      const c = pal[nearest(r, g, b)];
      if (error) for (let k = 0; k < 3; k++) { const d = clamp([r, g, b][k], -40, 295) - c[k], n = ((row ^ 1) * (W + 2) + x + 1) * 3 + k; error[e + 3 + k] += (d * 7) / 16; error[n - 3] += (d * 3) / 16; error[n] += (d * 5) / 16; error[n + 3] += d / 16; }
      px[p] = c[0]; px[p + 1] = c[1]; px[p + 2] = c[2];
    }
    row ^= 1;
  }
}
/** The colours a picture needs most, for `colors` of them (median cut). */
export function mainColors(px, count) {
  const pts = []; for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 127) pts.push([px[i], px[i + 1], px[i + 2]]);
  let groups = pts.length ? [pts] : [];
  while (groups.length < count) {
    let at = -1, best = 0, axis = 0;
    groups.forEach((g, i) => { if (g.length < 2) return; for (let k = 0; k < 3; k++) { let lo = 255, hi = 0; for (const p of g) { if (p[k] < lo) lo = p[k]; if (p[k] > hi) hi = p[k]; } const s = (hi - lo) * Math.sqrt(g.length); if (s > best) { best = s; at = i; axis = k; } } });
    if (at < 0) break;
    const g = groups[at].sort((a, b) => a[axis] - b[axis]), mean = g.reduce((s, p) => s + p[axis], 0) / g.length;
    let cut = g.findIndex((p) => p[axis] > mean); if (cut < 1) cut = g.length >> 1;
    groups.splice(at, 1, g.slice(0, cut), g.slice(cut));
  }
  return groups.map((g) => hexOf(...[0, 1, 2].map((k) => g.reduce((s, p) => s + p[k], 0) / g.length)));
}

/** Big square pixels. The result has the size it can be drawn at without a blurred edge. */
export function pixelate(img, { across = 80, colors = "all", count = 16, mix = "none", exact = false }) {
  const { width: w, height: h } = img, W = Math.min(across, w), H = Math.max(1, Math.round((h * W) / w)), px = shrink(img, W, H);
  if (colors !== "all") toPalette(px, W, H, colors === "own" ? mainColors(px, count) : PALETTES[colors], mix);
  if (exact) { const out = new Uint8ClampedArray(px.length); out.set(px); for (let i = 3; i < out.length; i += 4) out[i] = px[i] > 127 ? 255 : 0; return { data: out, width: W, height: H }; }
  const out = new Uint8ClampedArray(w * h * 4), xs = Uint32Array.from({ length: w }, (_, x) => Math.min(W - 1, Math.floor((x * W) / w)));
  for (let y = 0, i = 0; y < h; y++) { const at = Math.min(H - 1, Math.floor((y * H) / h)) * W; for (let x = 0; x < w; x++, i += 4) { const p = (at + xs[x]) * 4; out[i] = px[p]; out[i + 1] = px[p + 1]; out[i + 2] = px[p + 2]; out[i + 3] = px[p + 3] > 127 ? 255 : 0; } }
  return { data: out, width: w, height: h };
}

/** Printed dots (or lines), in one ink or in four. */
export function halftone(img, { size = 1, angle = 45, shape = "dot", ink = "#111111", paper = "#ffffff", colors = "one", contrast = 20 }) {
  const { data, width: w, height: h } = img, cell = Math.max(2.5, (size / 100) * long(img)), out = new Uint8ClampedArray(data.length);
  const plates = colors === "four" ? [[[0, 174, 239], 15], [[236, 0, 140], 75], [[255, 242, 0], 0], [[20, 20, 24], 45]] : [[rgbOf(ink), angle]];
  const P = rgbOf(paper), n = w * h, page = [new Float32Array(n).fill(P[0]), new Float32Array(n).fill(P[1]), new Float32Array(n).fill(P[2])];
  // how much ink each place wants, already averaged over about one dot
  const want = plates.map((_, k) => {
    const f = new Float32Array(n);
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      const a = data[j + 3] / 255;
      if (colors === "four") { const c = 1 - data[j] / 255, m = 1 - data[j + 1] / 255, y = 1 - data[j + 2] / 255, b = Math.min(c, m, y) ** 1.4; f[i] = a * (k === 3 ? b : clamp(([c, m, y][k] - b) / (1 - b * 0.85))); } else f[i] = a * (1 - lum(data[j], data[j + 1], data[j + 2]) / 255);
    }
    return blurPlane(f, w, h, cell * 0.36);
  });
  const c = 1 + contrast / 60;
  plates.forEach(([color, deg], k) => {
    const a = (deg * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a), f = want[k];
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      const u = (x * cos + y * sin) / cell, v = (-x * sin + y * cos) / cell;
      let cover = 0;
      if (shape === "line") {
        const t = clamp(0.5 + (f[i] - 0.5) * c), d = Math.abs(v - Math.floor(v) - 0.5);
        cover = clamp((t / 2 - d) * cell + 0.5);
      } else {
        const u0 = Math.round(u), v0 = Math.round(v);
        for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
          const cu = u0 + p, cv = v0 + q, du = u - cu, dv = v - cv;
          if (Math.abs(du) > 0.95 || Math.abs(dv) > 0.95) continue;
          const sx = clamp(Math.round((cu * cos - cv * sin) * cell), 0, w - 1), sy = clamp(Math.round((cu * sin + cv * cos) * cell), 0, h - 1), t = clamp(0.5 + (f[sy * w + sx] - 0.5) * c);
          if (t < 0.012) continue;
          const d = shape === "square" ? Math.max(Math.abs(du), Math.abs(dv)) - Math.sqrt(t) * 0.5 : Math.hypot(du, dv) - Math.sqrt(t / Math.PI) * (t > 0.78 ? 1 + (t - 0.78) * 1.9 : 1);
          cover = Math.max(cover, clamp(0.5 - d * cell));
        }
      }
      if (cover) for (let q = 0; q < 3; q++) page[q][i] = colors === "four" ? page[q][i] * (1 - cover * (1 - color[q] / 255)) : page[q][i] + (color[q] - page[q][i]) * cover;
    }
  });
  for (let i = 0, j = 0; i < n; i++, j += 4) { out[j] = page[0][i]; out[j + 1] = page[1][i]; out[j + 2] = page[2][i]; out[j + 3] = 255; }
  return { data: out, width: w, height: h };
}

/** A pencil drawing: the picture divided by its own blurred negative. */
export function sketch(img, { line = 40, dark = 40, look = "gray", hatch = 0 }) {
  const { data, width: w, height: h } = img, l = lightOf(img), b = blurPlane(l, w, h, (0.0012 + (line / 100) * 0.014) * long(img)), g = 0.7 + (dark / 100) * 3.4;
  const cell = Math.max(2, long(img) / 220), a = hatch / 100;
  for (let i = 0, j = 0; i < l.length; i++, j += 4) {
    let v = clamp((l[i] + 2) / (b[i] + 2)) ** g;
    if (a) { // strokes where the picture is dark, in two directions where it is very dark
      const x = i % w, y = (i / w) | 0, t = 1 - l[i] / 255, s1 = Math.abs((((x + y) / cell) % 1) - 0.5) * 2, s2 = Math.abs((((x - y) / cell) % 1 + 1) % 1 - 0.5) * 2;
      v *= 1 - a * 0.75 * smooth(1 - t * 1.05, 1 - t * 1.05 + 0.4, s1) * smooth(0.25, 0.5, t) - a * 0.55 * smooth(1.5 - t * 1.4, 1.9 - t * 1.4, s2) * smooth(0.55, 0.8, t);
      v = clamp(v);
    }
    if (look === "color") { const L = lum(data[j], data[j + 1], data[j + 2]) || 1; for (let k = 0; k < 3; k++) { const c = data[j + k] + (205 - L) * 0.75; data[j + k] = 255 - (255 - clamp(c, 0, 255) * v) * 0.92; } } else { const warm = look === "sepia"; data[j] = warm ? 58 + 192 * v : 24 + 231 * v; data[j + 1] = warm ? 38 + 200 * v : 24 + 231 * v; data[j + 2] = warm ? 24 + 198 * v : 28 + 227 * v; }
    data[j + 3] = 255;
  }
  return img;
}
/** Clean outlines on white: the difference of two blurs, cut off sharply. */
export function outlines(img, { detail = 50, thick = 40, ink = "#111111" }) {
  const { data, width: w, height: h } = img, l = lightOf(img).map((v) => v / 255), s = (0.0007 + (thick / 100) * 0.0026) * long(img), calm = blurPlane(l, w, h, Math.max(0.5, (0.0035 - (detail / 100) * 0.003) * long(img)));
  const a = blurPlane(calm, w, h, s), b = blurPlane(calm, w, h, s * 1.8), I = rgbOf(ink), edge = 0.022 - (detail / 100) * 0.0185;
  for (let i = 0, j = 0; i < l.length; i++, j += 4) { const v = 1 - smooth(edge * 0.55, edge, b[i] - a[i]); for (let k = 0; k < 3; k++) data[j + k] = I[k] + (255 - I[k]) * v; data[j + 3] = 255; }
  return img;
}

/** Oil paint (Kuwahara): each point takes the calmest of eight neighbouring places. */
export function paint(img, { brush = 40, rounds = 1, color = 20 }) {
  let { data } = img;
  const { width: w, height: h } = img, r = Math.max(2, Math.round((0.0025 + (brush / 100) * 0.0105) * long(img)));
  const S = (w + 1) * (h + 1);
  for (let round = 0; round < rounds; round++) {
    const sums = [0, 1, 2, 3].map(() => new Float64Array(S));
    for (let y = 0; y < h; y++) { const run = [0, 0, 0, 0]; for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, l = lum(data[i], data[i + 1], data[i + 2]); run[0] += data[i]; run[1] += data[i + 1]; run[2] += data[i + 2]; run[3] += l * l; const at = (y + 1) * (w + 1) + x + 1; for (let k = 0; k < 4; k++) sums[k][at] = sums[k][at - w - 1] + run[k]; } }
    const out = new Uint8ClampedArray(data.length), q = Math.round(r * 0.62);
    // four corners and four sides, so that strokes are not square
    const places = [[-r, -r, 0, 0], [0, -r, r, 0], [-r, 0, 0, r], [0, 0, r, r], [-q, -r - 1, q, -1], [-q, 1, q, r + 1], [-r - 1, -q, -1, q], [1, -q, r + 1, q]];
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      let R = 0, G = 0, B = 0, W = 0;
      for (const [ax, ay, bx, by] of places) {
        const x0 = Math.max(0, x + ax), y0 = Math.max(0, y + ay), x1 = Math.min(w, x + bx + 1), y1 = Math.min(h, y + by + 1);
        if (x1 <= x0 || y1 <= y0) continue;
        const n = (x1 - x0) * (y1 - y0), A = y0 * (w + 1) + x0, Bb = y0 * (w + 1) + x1, C = y1 * (w + 1) + x0, D = y1 * (w + 1) + x1, get = (k) => (sums[k][D] - sums[k][Bb] - sums[k][C] + sums[k][A]) / n;
        const mr = get(0), mg = get(1), mb = get(2), l = lum(mr, mg, mb), v = Math.max(0, get(3) - l * l), f = 1 / (1 + v * 0.12) ** 4;
        R += mr * f; G += mg * f; B += mb * f; W += f;
      }
      out[i] = R / W; out[i + 1] = G / W; out[i + 2] = B / W; out[i + 3] = data[i + 3];
    }
    data = out;
  }
  if (color) { const s = 1 + color / 70; for (let i = 0; i < data.length; i += 4) { const l = lum(data[i], data[i + 1], data[i + 2]); for (let k = 0; k < 3; k++) data[i + k] = l + (data[i + k] - l) * s; } }
  return { data, width: w, height: h };
}

/** A broken screen: colours apart, slices moved, lines across. */
export function glitch(img, { shift = 30, slices = 40, lines = 30, seed = 1 }) {
  const { data, width: w, height: h } = img, r = random(seed), out = new Uint8ClampedArray(data.length), d = (shift / 100) * 0.035 * w;
  const move = new Float32Array(h), apart = new Float32Array(h).fill(1), n = Math.round((slices / 100) * 26);
  for (let i = 0; i < n; i++) { const y0 = Math.floor(r() * h), y1 = Math.min(h, y0 + Math.ceil((0.004 + r() ** 2 * 0.07) * h)), by = (r() - 0.5) * 0.22 * w * (slices / 100 + 0.25), a = 1 + r() * 3; for (let y = y0; y < y1; y++) { move[y] = by; apart[y] = a; } }
  const line = Math.max(2, Math.round(long(img) / 330)), dim = 1 - (lines / 100) * 0.55;
  for (let y = 0, i = 0; y < h; y++) {
    const m = move[y], e = d * apart[y], at = (x) => (y * w + ((Math.round(x) % w) + w) % w) * 4, k = Math.floor(y / line) % 2 ? dim : 1;
    for (let x = 0; x < w; x++, i += 4) { const g = at(x + m); out[i] = data[at(x + m - e)] * k; out[i + 1] = data[g + 1] * k; out[i + 2] = data[at(x + m + e) + 2] * k; out[i + 3] = data[g + 3]; }
  }
  return { data: out, width: w, height: h };
}

/** Mirrors one wedge of the picture around a point, n times. */
export function kaleidoscope(img, { parts = 8, x = 0.5, y = 0.5, angle = 0, zoom = 100, square = true }) {
  const { data, width: w, height: h } = img, W = square ? Math.min(w, h) : w, H = square ? W : h, out = new Uint8ClampedArray(W * H * 4), wedge = Math.PI / parts, z = 100 / zoom, turn = (angle * Math.PI) / 180;
  const fold = (v, n) => { const m = ((v % (2 * n)) + 2 * n) % (2 * n); return m < n ? m : 2 * n - 1e-6 - m; };
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 4) {
    const dx = k - W / 2, dy = j - H / 2, d = Math.hypot(dx, dy) * z;
    let a = (Math.atan2(dy, dx) + Math.PI * 2 + Math.PI / 2) % (2 * wedge); if (a > wedge) a = 2 * wedge - a;
    const sx = clamp(fold(x * w + Math.cos(a + turn) * d, w), 0, w - 1.001), sy = clamp(fold(y * h + Math.sin(a + turn) * d, h), 0, h - 1.001), x0 = sx | 0, y0 = sy | 0, fx = sx - x0, fy = sy - y0, p = (y0 * w + x0) * 4, q = p + (x0 < w - 1 ? 4 : 0), s = p + (y0 < h - 1 ? w * 4 : 0), t = s + (q - p);
    for (let c = 0; c < 4; c++) out[i + c] = (data[p + c] * (1 - fx) + data[q + c] * fx) * (1 - fy) + (data[s + c] * (1 - fx) + data[t + c] * fx) * fy;
  }
  return { data: out, width: W, height: H };
}

// ── Triangles ──
/** Delaunay triangles over points: a list of three numbers each. */
export function delaunay(pts) {
  const n = pts.length; if (n < 3) return [];
  const order = [...pts.keys()].sort((a, b) => pts[b][0] - pts[a][0]), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), d = Math.max(x1 - x0, y1 - y0) || 1, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const P = [...pts, [mx - 900 * d, my - 400 * d], [mx, my + 900 * d], [mx + 900 * d, my - 400 * d]];
  const round = (i, j, k) => {
    const [ax, ay] = P[i], [bx, by] = P[j], [cx, cy] = P[k], D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
    if (Math.abs(D) < 1e-12) return null;
    const a = ax * ax + ay * ay, b = bx * bx + by * by, c = cx * cx + cy * cy, x = (a * (by - cy) + b * (cy - ay) + c * (ay - by)) / D, y = (a * (cx - bx) + b * (ax - cx) + c * (bx - ax)) / D;
    return { i, j, k, x, y, r: (ax - x) ** 2 + (ay - y) ** 2 };
  };
  let open = [round(n, n + 1, n + 2)]; const done = [];
  for (const c of order) {
    const [x, y] = P[c], edges = new Map();
    const edge = (a, b) => { const key = a < b ? a * (n + 3) + b : b * (n + 3) + a; if (edges.has(key)) edges.set(key, null); else edges.set(key, [a, b]); };
    open = open.filter((t) => {
      const dx = t.x - x;
      if (dx > 0 && dx * dx > t.r) { done.push(t); return false; }
      if ((x - t.x) ** 2 + (y - t.y) ** 2 - t.r > 1e-9) return true;
      edge(t.i, t.j); edge(t.j, t.k); edge(t.k, t.i); return false;
    });
    for (const e of edges.values()) if (e) { const t = round(e[0], e[1], c); if (t) open.push(t); }
  }
  return [...done, ...open].filter((t) => t.i < n && t.j < n && t.k < n).map((t) => [t.i, t.j, t.k]);
}
/** The picture as triangles, small where much happens. */
export function polygons(img, { count = 900, edges = 70, seed = 1 }) {
  const { data, width: w, height: h } = img, r = random(seed), l = blurPlane(lightOf(img), w, h, long(img) * 0.0025), g = new Float32Array(w * h);
  let top = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, v = Math.hypot(l[i + 1] - l[i - 1], l[i + w] - l[i - w]); g[i] = v; if (v > top) top = v; }
  // points are thrown at the picture; edges catch more of them, and none may sit too close to another
  const pts = [[0, 0], [w, 0], [w, h], [0, h]], side = Math.round(Math.sqrt(count) / 2.2), gap = Math.sqrt((w * h) / count) * 0.62, cell = Math.max(1, gap), taken = new Map(), key = (x, y) => Math.floor(x / cell) * 100003 + Math.floor(y / cell);
  for (let i = 1; i < side; i++) { const t = i / side; pts.push([t * w, 0], [t * w, h], [0, t * h], [w, t * h]); }
  for (let tries = 0; pts.length < count && tries < count * 60; tries++) {
    const x = r() * w, y = r() * h, v = g[Math.min(h - 1, y | 0) * w + Math.min(w - 1, x | 0)] / (top || 1), keep = (1 - edges / 100) * 0.4 + (edges / 100) * Math.min(1, v * 3.2) + 0.015;
    if (r() > keep) continue;
    const own = gap * (1.25 - Math.min(1, v * 3) * 0.85 * (edges / 100)); let free = true;
    for (let a = -2; a <= 2 && free; a++) for (let b = -2; b <= 2 && free; b++) for (const p of taken.get(key(x + a * cell, y + b * cell)) ?? []) if (Math.hypot(p[0] - x, p[1] - y) < own) { free = false; break; }
    if (!free) continue;
    const k = key(x, y); if (!taken.has(k)) taken.set(k, []); taken.get(k).push([x, y]); pts.push([x, y]);
  }
  const shapes = delaunay(pts).map(([a, b, c]) => {
    const A = pts[a], B = pts[b], C = pts[c]; let R = 0, G = 0, Bl = 0, al = 0, n = 0;
    // colour: the mean of ten places inside
    for (const [u, v] of [[0.33, 0.33], [0.6, 0.2], [0.2, 0.6], [0.2, 0.2], [0.45, 0.45], [0.1, 0.45], [0.45, 0.1], [0.8, 0.1], [0.1, 0.8], [0.1, 0.1]]) { const x = clamp((A[0] * u + B[0] * v + C[0] * (1 - u - v)) | 0, 0, w - 1), y = clamp((A[1] * u + B[1] * v + C[1] * (1 - u - v)) | 0, 0, h - 1), i = (y * w + x) * 4; R += data[i]; G += data[i + 1]; Bl += data[i + 2]; al += data[i + 3]; n++; }
    return { p: [...A, ...B, ...C].map((v) => Math.round(v * 10) / 10), c: hexOf(R / n, G / n, Bl / n), a: al / n / 255 };
  });
  return { shapes: shapes.filter((s) => s.a > 0.3), width: w, height: h };
}

/** Letters whose weight is the light of the picture. Letters are about twice as high as wide. */
export const RAMPS = { classic: " .:-=+*#%@", fine: " .'`^\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$", blocks: " ░▒▓█", dots: " ⠁⠃⠇⡇⣇⣧⣷⣿", binary: " 01" };
export function letters(img, { across = 100, ramp = "classic", dark = true, contrast = 20 }) {
  const W = across, H = Math.max(1, Math.round((img.height * W) / img.width / 2)), px = shrink(img, W, H), set = [...(RAMPS[ramp] ?? ramp)], c = 1 + contrast / 50, rows = [], colors = [];
  // a dark photo would be nearly empty: its own black and white become the ends of the scale
  const sorted = Float32Array.from({ length: W * H }, (_, i) => lum(px[i * 4], px[i * 4 + 1], px[i * 4 + 2]) / 255).sort(), lo = sorted[Math.floor(sorted.length * 0.01)], hi = sorted[Math.floor(sorted.length * 0.99)], wide = hi - lo > 0.08;
  for (let y = 0; y < H; y++) { let row = ""; for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, a = px[i + 3] / 255, l0 = lum(px[i], px[i + 1], px[i + 2]) / 255, l = wide ? clamp((l0 - lo) / (hi - lo)) ** 0.85 : l0, v = clamp(0.5 + ((dark ? l * a : 1 - (1 - (1 - l) * a)) - 0.5) * c), t = dark ? v : clamp(0.5 + ((1 - l) * a - 0.5) * c); row += set[Math.min(set.length - 1, Math.floor(t * set.length))]; colors.push(hexOf(px[i], px[i + 1], px[i + 2])); } rows.push(row); }
  return { rows, colors, width: W, height: H };
}

/** A pattern for cross stitch or beads: fields with a number for each colour. */
export function stitches(img, { across = 60, count = 16 }) {
  const { width: w, height: h } = img, W = across, H = Math.max(1, Math.round((h * W) / w)), px = shrink(img, W, H), colors = mainColors(px, count), labs = colors.map((c) => labOf(...rgbOf(c)));
  // a few rounds of k-means give calmer fields than the first cut
  const pts = Array.from({ length: W * H }, (_, i) => (px[i * 4 + 3] < 128 ? null : labOf(Math.round(px[i * 4]), Math.round(px[i * 4 + 1]), Math.round(px[i * 4 + 2]))));
  let cells = [];
  for (let round = 0; round < 8; round++) {
    const sum = labs.map(() => [0, 0, 0, 0]);
    cells = pts.map((p) => { if (!p) return -1; let at = 0, d = Infinity; labs.forEach((l, k) => { const e = (p[0] - l[0]) ** 2 + 2 * ((p[1] - l[1]) ** 2 + (p[2] - l[2]) ** 2); if (e < d) { d = e; at = k; } }); const s = sum[at]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; return at; });
    sum.forEach((s, k) => { if (s[3]) labs[k] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
  }
  const many = labs.map((_, k) => cells.filter((c) => c === k).length), order = [...labs.keys()].filter((k) => many[k]).sort((a, b) => many[b] - many[a]), place = new Map(order.map((k, i) => [k, i]));
  return { width: W, height: H, cells: cells.map((c) => (c < 0 ? -1 : place.get(c))), colors: order.map((k) => ({ hex: hexOf(...fromLab(...labs[k])), many: many[k] })) };
}
