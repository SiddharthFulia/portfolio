// Work on single pixels, as plain functions: (picture, settings) => picture.
// A picture is { data, width, height }, four bytes a pixel, as canvas gives it.
// They run in a worker (work.worker.js) and in node. Sizes in the settings are
// shares of the longer side, so a small preview looks like the large result.

export const lum = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
export const rgbOf = (hex) => { const n = parseInt(/^#?([0-9a-f]{6})$/i.exec(hex ?? "")?.[1] ?? "000000", 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const hexOf = (r, g, b) => `#${[r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;
const long = (img) => Math.max(img.width, img.height);
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a || 1e-9)); return t * t * (3 - 2 * t); };

/** The same random numbers for the same seed. */
export function random(seed = 1) {
  let a = (seed * 0x9e3779b1) >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ── OKLab, for distances between colours as the eye sees them ──
const LINEAR = Float64Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
export function labOf(r, g, b) {
  const R = LINEAR[r], G = LINEAR[g], B = LINEAR[b];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
export function fromLab(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const g = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(0, v) ** (1 / 2.4) - 0.055);
  return [g(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s), g(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s), g(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)];
}

// ── Blur: three boxes in a row are as good as a Gaussian ──
function boxes(sigma) {
  const ideal = Math.sqrt((12 * sigma * sigma) / 3 + 1);
  let lo = Math.floor(ideal); if (lo % 2 === 0) lo -= 1; if (lo < 1) lo = 1;
  const m = Math.round((12 * sigma * sigma - 3 * lo * lo - 12 * lo - 9) / (-4 * lo - 4));
  return [0, 1, 2].map((i) => ((i < m ? lo : lo + 2) - 1) / 2);
}
function boxRows(src, out, w, h, r) {
  const n = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) {
    const at = y * w, first = src[at], last = src[at + w - 1];
    let sum = first * (r + 1);
    for (let x = 0; x < r; x++) sum += src[at + Math.min(x, w - 1)];
    for (let x = 0; x < w; x++) { sum += (x + r < w ? src[at + x + r] : last) - (x - r - 1 >= 0 ? src[at + x - r - 1] : first); out[at + x] = sum * n; }
  }
}
function boxColumns(src, out, w, h, r) {
  const n = 1 / (2 * r + 1), sum = new Float64Array(w), row = (y) => (y < 0 ? 0 : y >= h ? h - 1 : y) * w;
  for (let k = -r - 1; k < r; k++) { const at = row(k); for (let x = 0; x < w; x++) sum[x] += src[at + x]; }
  for (let y = 0; y < h; y++) {
    const add = row(y + r), less = row(y - r - 1), at = y * w;
    for (let x = 0; x < w; x++) { sum[x] += src[add + x] - src[less + x]; out[at + x] = sum[x] * n; }
  }
}
/** Blurs one channel (any array of numbers); sigma in pixels. */
export function blurPlane(plane, w, h, sigma) {
  if (sigma < 0.3) return Float32Array.from(plane);
  let a = Float32Array.from(plane), b = new Float32Array(a.length);
  for (const r of boxes(sigma)) { if (r < 1) continue; boxRows(a, b, w, h, r); boxColumns(b, a, w, h, r); }
  return a;
}
const planeOf = (img, k) => { const { data } = img, out = new Float32Array(data.length / 4); for (let i = 0, j = k; i < out.length; i++, j += 4) out[i] = data[j]; return out; };
const lightOf = (img) => { const { data } = img, out = new Float32Array(data.length / 4); for (let i = 0, j = 0; i < out.length; i++, j += 4) out[i] = lum(data[j], data[j + 1], data[j + 2]); return out; };

function blurred(img, sigma) {
  const { data, width: w, height: h } = img, n = w * h;
  let clear = false;
  for (let i = 3; i < data.length; i += 4) if (data[i] < 255) { clear = true; break; }
  const out = new Uint8ClampedArray(data.length), alpha = clear ? blurPlane(planeOf(img, 3), w, h, sigma) : null;
  for (let k = 0; k < 3; k++) {
    const p = planeOf(img, k);
    if (clear) for (let i = 0; i < n; i++) p[i] *= data[i * 4 + 3] / 255;
    const b = blurPlane(p, w, h, sigma);
    for (let i = 0; i < n; i++) out[i * 4 + k] = clear ? (alpha[i] > 0.01 ? (b[i] * 255) / alpha[i] : 0) : b[i];
  }
  for (let i = 0; i < n; i++) out[i * 4 + 3] = clear ? alpha[i] : 255;
  return { data: out, width: w, height: h };
}

/** Blur, everywhere or outside one place that stays sharp. */
export function blur(img, { size = 1, keep, x = 0.5, y = 0.5, reach = 0.25, soft = 0.5, angle = 0 }) {
  const sigma = (size / 100) * long(img) * 0.5;
  const out = blurred(img, sigma);
  if (!keep || keep === "none") return out;
  // Between sharp and blurred there is a half blurred step: a mix of the two alone would look doubled
  const half = blurred(img, sigma * 0.4), { data, width: w, height: h } = img, L = long(img), a = (angle * Math.PI) / 180, sin = Math.sin(a), cos = Math.cos(a);
  for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) {
    const dx = (k - x * w) / L, dy = (j - y * h) / L;
    const d = keep === "band" ? Math.abs(dy * cos - dx * sin) : Math.hypot(dx, dy);
    const t = smooth(reach, reach + 0.02 + soft * 0.5, d);
    const [p, q, m] = t < 0.5 ? [data, half.data, t * 2] : [half.data, out.data, t * 2 - 1];
    for (let c = 0; c < 4; c++) out.data[i + c] = p[i + c] + (q[i + c] - p[i + c]) * m;
  }
  return out;
}

/** Sharper edges: what a blur would take away is added once more. */
export function sharpen(img, { amount = 50, radius = 0.12, calm = 0 }) {
  if (!amount) return img;
  const { data, width: w, height: h } = img, l = lightOf(img), b = blurPlane(l, w, h, Math.max(0.6, (radius / 100) * long(img)));
  for (let i = 0, j = 0; i < l.length; i++, j += 4) {
    let d = l[i] - b[i];
    if (Math.abs(d) < calm) continue; // small differences are noise
    d *= amount / 50;
    data[j] += d; data[j + 1] += d; data[j + 2] += d;
  }
  return img;
}

// ── Light and colour ──
export function toneCurve({ exposure = 0, brightness = 0, contrast = 0, highlights = 0, shadows = 0, fade = 0 }) {
  const k = contrast > 0 ? (contrast / 100) * 7 : 0, lo = 1 / (1 + Math.exp(k / 2)), hi = 1 - lo;
  return Uint8ClampedArray.from({ length: 256 }, (_, i) => {
    let v = i / 255;
    if (exposure) v = Math.min(1, (v ** 2.2 * 2 ** (exposure / 50)) ** (1 / 2.2));
    if (brightness) v = v ** (2 ** (-brightness / 70));
    if (shadows) v += (shadows > 0 ? 0.22 : 0.1) * (shadows / 100) * 9.5 * v * (1 - v) ** 3;
    if (highlights) v += (highlights < 0 ? 0.22 : 0.1) * (highlights / 100) * 9.5 * (1 - v) * v ** 3;
    v = clamp(v);
    if (k) { const s = (1 / (1 + Math.exp(-k * (v - 0.5))) - lo) / (hi - lo); v += (s - v) * Math.min(1, contrast / 40); } else if (contrast) v = 0.5 + (v - 0.5) * (1 + contrast / 125);
    if (fade) v = (fade / 100) * 0.28 + v * (1 - (fade / 100) * 0.38);
    return v * 255;
  });
}
export function adjust(img, p) {
  const { data } = img, curve = toneCurve(p), { saturation = 0, warmth = 0, tint = 0 } = p;
  const s = saturation > 0 ? 1 + (saturation / 100) * 1.4 : 1 + saturation / 100;
  const wr = 1 + warmth * 0.0022, wb = 1 - warmth * 0.0026, wg = 1 - tint * 0.0014, wm = 1 + tint * 0.0008;
  for (let i = 0; i < data.length; i += 4) {
    let r = data[i], g = data[i + 1], b = data[i + 2];
    if (warmth || tint) {
      const l = lum(r, g, b);
      r *= wr * wm; g *= wg; b *= wb * wm;
      const n = l / (lum(r, g, b) || 1); r *= n; g *= n; b *= n;
      r = r > 255 ? 255 : r; g = g > 255 ? 255 : g; b = b > 255 ? 255 : b;
    }
    r = curve[(r + 0.5) | 0]; g = curve[(g + 0.5) | 0]; b = curve[(b + 0.5) | 0];
    if (s !== 1) { const l = lum(r, g, b); r = l + (r - l) * s; g = l + (g - l) * s; b = l + (b - l) * s; }
    data[i] = r; data[i + 1] = g; data[i + 2] = b;
  }
  return img;
}
/** Grey, with a share of red, green and blue each. */
export function gray(img, { r = 30, g = 59, b = 11, amount = 100 }) {
  const { data } = img, sum = r + g + b || 1, R = r / sum, G = g / sum, B = b / sum, a = amount / 100;
  for (let i = 0; i < data.length; i += 4) { const v = data[i] * R + data[i + 1] * G + data[i + 2] * B; for (let k = 0; k < 3; k++) data[i + k] += (v - data[i + k]) * a; }
  return img;
}
/** Dark parts in one colour, light parts in another, with a middle if you like. */
export function duotone(img, { dark = "#000000", light = "#ffffff", middle, amount = 100 }) {
  const { data } = img, a = amount / 100, D = rgbOf(dark), L = rgbOf(light), M = middle ? rgbOf(middle) : null;
  const map = [0, 1, 2].map((k) => Float32Array.from({ length: 256 }, (_, i) => { const t = i / 255; return M ? (t < 0.5 ? D[k] + (M[k] - D[k]) * t * 2 : M[k] + (L[k] - M[k]) * (t * 2 - 1)) : D[k] + (L[k] - D[k]) * t; }));
  for (let i = 0; i < data.length; i += 4) { const l = Math.round(lum(data[i], data[i + 1], data[i + 2])); for (let k = 0; k < 3; k++) data[i + k] += (map[k][l] - data[i + k]) * a; }
  return img;
}
/** A colour over the shadows and one over the lights; the drawing stays. */
export function tone(img, { shadow = "#808080", light = "#808080", amount = 40 }) {
  const { data } = img, a = amount / 100, [S, H] = [shadow, light].map((h) => { const c = rgbOf(h), l = lum(...c); return c.map((v) => v - l); });
  for (let i = 0; i < data.length; i += 4) { const t = lum(data[i], data[i + 1], data[i + 2]) / 255; for (let k = 0; k < 3; k++) data[i + k] += (S[k] * (1 - t) + H[k] * t) * a; }
  return img;
}
export function invert(img, { mode = "all" }) {
  const { data } = img;
  if (mode === "all") { for (let i = 0; i < data.length; i += 4) for (let k = 0; k < 3; k++) data[i + k] = 255 - data[i + k]; return img; }
  if (mode === "light") { for (let i = 0; i < data.length; i += 4) { const d = 255 - 2 * lum(data[i], data[i + 1], data[i + 2]); data[i] += d; data[i + 1] += d; data[i + 2] += d; } return img; }
  // a film negative: every layer of the film has its own darkest and lightest point
  const n = data.length / 4;
  for (let k = 0; k < 3; k++) {
    const count = new Uint32Array(256); for (let i = k; i < data.length; i += 4) count[data[i]]++;
    const edge = (from, step) => { let sum = 0; for (let v = from; v >= 0 && v < 256; v += step) { sum += count[v]; if (sum > n * 0.005) return v; } return from; };
    const lo = edge(0, 1), hi = edge(255, -1);
    for (let i = k; i < data.length; i += 4) data[i] = 255 * clamp((hi - data[i]) / (hi - lo || 1)) ** 0.8;
  }
  return img;
}
export function vignette(img, { amount = 40, size = 50, x = 0.5, y = 0.5 }) {
  const { data, width: w, height: h } = img, from = 0.25 + (size / 100) * 0.7, a = amount / 100;
  for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) {
    const d = Math.hypot((k / w - x) * 1.414, (j / h - y) * 1.414), t = smooth(from - 0.25, from + 0.55, d) * a;
    if (a >= 0) { const m = 1 - t; data[i] *= m; data[i + 1] *= m; data[i + 2] *= m; } else { data[i] += (data[i] - 255) * t; data[i + 1] += (data[i + 1] - 255) * t; data[i + 2] += (data[i + 2] - 255) * t; }
  }
  return img;
}
const TILE = 256;
const noise = {};
function noiseTile(seed) {
  if (noise[seed]) return noise[seed];
  const r = random(seed), t = new Float32Array(TILE * TILE);
  for (let i = 0; i < t.length; i++) t[i] = (r() + r() + r() - 1.5) * 1.1;
  return (noise[seed] = t);
}
/** Film grain: strongest in the middle tones, as on film. */
export function grain(img, { amount = 30, size = 1, color = false, seed = 7 }) {
  const { data, width: w, height: h } = img, cell = Math.max(0.5, (size * long(img)) / 1300), a = amount * 0.75, tiles = color ? [1, 2, 3].map((k) => noiseTile(seed + k)) : [noiseTile(seed)];
  const at = (t, x, y) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, p = (u, v) => t[((v & (TILE - 1)) * TILE) + (u & (TILE - 1))]; return cell <= 1 ? p(x0, y0) : (p(x0, y0) * (1 - fx) + p(x0 + 1, y0) * fx) * (1 - fy) + (p(x0, y0 + 1) * (1 - fx) + p(x0 + 1, y0 + 1) * fx) * fy; };
  for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) {
    const l = lum(data[i], data[i + 1], data[i + 2]) / 255, m = a * (0.35 + 2.6 * l * (1 - l));
    const x = k / cell, y = j / cell + ((k / cell / TILE) | 0) * 37;
    if (color) for (let c = 0; c < 3; c++) data[i + c] += at(tiles[c], x, y) * m; else { const v = at(tiles[0], x, y) * m; data[i] += v; data[i + 1] += v; data[i + 2] += v; }
  }
  return img;
}
/** Warm light that got into the camera, from one corner or side. */
export function leak(img, { amount = 40, seed = 3 }) {
  const r = random(seed), { data, width: w, height: h } = img, a = amount / 100;
  const spots = Array.from({ length: 3 }, (_, i) => { const side = r(); return { x: side < 0.5 ? -0.05 + r() * 0.12 : 0.93 + r() * 0.12, y: r(), s: 0.25 + r() * 0.35, c: [[255, 120, 40], [255, 60, 30], [255, 190, 90]][i] }; });
  for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) {
    let R = 0, G = 0, B = 0;
    for (const s of spots) { const d = Math.hypot(k / w - s.x, (j / h - s.y) * 0.7) / s.s, m = Math.exp(-d * d * 2.2) * a; R += s.c[0] * m; G += s.c[1] * m; B += s.c[2] * m; }
    data[i] = 255 - ((255 - data[i]) * (255 - Math.min(255, R))) / 255; data[i + 1] = 255 - ((255 - data[i + 1]) * (255 - Math.min(255, G))) / 255; data[i + 2] = 255 - ((255 - data[i + 2]) * (255 - Math.min(255, B))) / 255;
  }
  return img;
}

// ── Black or white ──
/** The level that parts a picture best into dark and light (Otsu). */
export function bestLevel(img) {
  const count = new Float64Array(256), { data } = img;
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 127) count[Math.round(lum(data[i], data[i + 1], data[i + 2]))]++;
  let all = 0, sum = 0; for (let i = 0; i < 256; i++) { all += count[i]; sum += i * count[i]; }
  let w = 0, s = 0, best = -1, lo = 127, hi = 127;
  for (let i = 0; i < 255; i++) { w += count[i]; s += i * count[i]; if (!w || w === all) continue; const d = s / w - (sum - s) / (all - w), v = w * (all - w) * d * d; if (v > best * (1 + 1e-12)) { best = v; lo = hi = i; } else if (v >= best * (1 - 1e-12)) hi = i; }
  return (lo + hi) / 2 + 0.5;
}
export function threshold(img, { level = 50, auto = true, soft = 0, dark = "#000000", light = "#ffffff" }) {
  const { data } = img, at = auto ? bestLevel(img) : level * 2.55, D = rgbOf(dark), L = rgbOf(light), s = Math.max(0.5, soft * 0.6);
  for (let i = 0; i < data.length; i += 4) { const t = clamp((lum(data[i], data[i + 1], data[i + 2]) - at) / (2 * s) + 0.5); for (let k = 0; k < 3; k++) data[i + k] = D[k] + (L[k] - D[k]) * t; }
  return img;
}

/** A photo of a page as if it came from a scanner: the light of the room is taken out. */
export function clean(img, { strength = 60, look = "color" }) {
  const { data, width: w, height: h } = img, cell = Math.max(2, Math.round(long(img) / 160)), W = Math.ceil(w / cell), H = Math.ceil(h / cell);
  const paper = [0, 1, 2].map((k) => {
    // the paper is the brightest thing in every small area
    let grid = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let sum = 0, n = 0; for (let j = y * cell; j < Math.min(h, (y + 1) * cell); j += Math.max(1, cell >> 2)) for (let i = x * cell; i < Math.min(w, (x + 1) * cell); i += Math.max(1, cell >> 2)) { sum += data[(j * w + i) * 4 + k]; n++; } grid[y * W + x] = sum / n; }
    const r = 7;
    for (const [stepX, stepY] of [[1, 0], [0, 1]]) { const next = new Float32Array(grid.length); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let top = 0; for (let d = -r; d <= r; d++) { const u = clamp(x + d * stepX, 0, W - 1), v = clamp(y + d * stepY, 0, H - 1); const g = grid[v * W + u]; if (g > top) top = g; } next[y * W + x] = top; } grid = next; }
    return blurPlane(grid, W, H, 5);
  });
  const white = 0.97 - (strength / 100) * 0.17, black = 0.05 + (strength / 100) * 0.3;
  for (let y = 0, i = 0; y < h; y++) {
    const v = clamp((y + 0.5) / cell - 0.5, 0, H - 1), y0 = Math.floor(v), y1 = Math.min(H - 1, y0 + 1), fy = v - y0;
    for (let x = 0; x < w; x++, i += 4) {
      const u = clamp((x + 0.5) / cell - 0.5, 0, W - 1), x0 = Math.floor(u), x1 = Math.min(W - 1, x0 + 1), fx = u - x0;
      for (let k = 0; k < 3; k++) { const p = paper[k], g = (p[y0 * W + x0] * (1 - fx) + p[y0 * W + x1] * fx) * (1 - fy) + (p[y1 * W + x0] * (1 - fx) + p[y1 * W + x1] * fx) * fy; data[i + k] = 255 * clamp((data[i + k] / Math.max(g, 24) - black) / (white - black)); }
      if (look !== "color") { let l = lum(data[i], data[i + 1], data[i + 2]); if (look === "ink") l = 255 * smooth(0.42, 0.62, l / 255); data[i] = data[i + 1] = data[i + 2] = l; }
    }
  }
  return img;
}

// ── One colour of a picture ──
const near = (lab, to) => Math.hypot(lab[0] - to[0], (lab[1] - to[1]) * 1.6, (lab[2] - to[2]) * 1.6);
/** Another colour in place of one; light and shadow on it stay. */
export function replace(img, { from = "#ff0000", to = "#0000ff", reach = 20, soft = 30 }) {
  const { data } = img, F = labOf(...rgbOf(from)), T = labOf(...rgbOf(to)), a = (reach / 100) * 0.55, b = a + 0.005 + (soft / 100) * 0.25;
  for (let i = 0; i < data.length; i += 4) {
    const c = labOf(data[i], data[i + 1], data[i + 2]), d = near(c, F);
    if (d >= b) continue;
    const m = 1 - smooth(a, b, d), [R, G, B] = fromLab(c[0] + (T[0] - F[0]) * m, c[1] + (T[1] - F[1]) * m, c[2] + (T[2] - F[2]) * m);
    data[i] = R; data[i + 1] = G; data[i + 2] = B;
  }
  return img;
}
/** Makes a colour see-through: all of it, or only what hangs together with the places that were touched. */
export function clearColor(img, { from = "#ffffff", reach = 12, soft = 25, joined = false, seeds = [] }) {
  const { data, width: w, height: h } = img, F0 = rgbOf(from), spots = [];
  const a = (reach / 100) * 0.55, b = a + 0.004 + (soft / 100) * 0.22, n = w * h;
  const cut = (from, only) => {
    const F = labOf(...from);
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      if (only && !only[i]) continue;
      const d = near(labOf(data[j], data[j + 1], data[j + 2]), F);
      if (d >= b) continue;
      const keep = smooth(a, b, d);
      // the colour that was mixed into the edge goes with it, or there would be a halo
      if (keep > 0.02) for (let k = 0; k < 3; k++) data[j + k] = (data[j + k] - from[k] * (1 - keep)) / keep;
      data[j + 3] *= keep;
    }
  };
  if (!joined || !seeds.length) { cut(F0, null); return img; }
  for (const [sx, sy, hex] of seeds) {
    const x = clamp(Math.floor(sx * w), 0, w - 1), y = clamp(Math.floor(sy * h), 0, h - 1), s = (y * w + x) * 4;
    spots.push({ at: y * w + x, color: hex ? rgbOf(hex) : [data[s], data[s + 1], data[s + 2]] });
  }
  for (const { at, color } of spots) {
    const F = labOf(...color), seen = new Uint8Array(n), todo = [at];
    seen[at] = 1;
    while (todo.length) {
      const i = todo.pop(), j = i * 4;
      if (i !== at && near(labOf(data[j], data[j + 1], data[j + 2]), F) >= b) continue;
      const x = i % w;
      for (const k of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (k >= 0 && k < n && !seen[k]) { seen[k] = 1; todo.push(k); }
    }
    cut(color, seen);
  }
  return img;
}

// ── Looking at a picture ──
export function histogram(img) {
  const { data } = img, out = { r: new Array(256).fill(0), g: new Array(256).fill(0), b: new Array(256).fill(0), l: new Array(256).fill(0), n: 0 };
  for (let i = 0; i < data.length; i += 4) { if (data[i + 3] < 128) continue; out.r[data[i]]++; out.g[data[i + 1]]++; out.b[data[i + 2]]++; out.l[Math.round(lum(data[i], data[i + 1], data[i + 2]))]++; out.n++; }
  return out;
}
/** The main colours with their share, the largest first (k-means in OKLab). */
export function palette(img, { count = 6 }) {
  const { data, width: w, height: h } = img, step = Math.max(1, Math.floor(Math.sqrt((w * h) / 16000))), pts = [];
  for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) { const i = (y * w + x) * 4; if (data[i + 3] > 127) pts.push(labOf(data[i], data[i + 1], data[i + 2])); }
  if (!pts.length) return [];
  // the first is the average; each next one is the point farthest from all others, so small strong colours are found too
  const mean = [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length), dist = (a, b) => (a[0] - b[0]) ** 2 + 2.5 * ((a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
  const r = random(11), centers = [pts.reduce((a, p) => (dist(p, mean) < dist(a, mean) ? p : a))];
  while (centers.length < count) { let best = null, most = -1; for (let i = 0; i < 1500; i++) { const p = pts[Math.floor(r() * pts.length)], d = Math.min(...centers.map((c) => dist(c, p))) * (0.4 + r() * 0.6); if (d > most) { most = d; best = p; } } if (most < 1e-5) break; centers.push(best); }
  let share = [];
  for (let round = 0; round < 14; round++) {
    const sum = centers.map(() => [0, 0, 0, 0]);
    for (const p of pts) { let at = 0, d = Infinity; for (let k = 0; k < centers.length; k++) { const e = dist(p, centers[k]); if (e < d) { d = e; at = k; } } const s = sum[at]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; }
    sum.forEach((s, k) => { if (s[3]) centers[k] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
    share = sum.map((s) => s[3] / pts.length);
  }
  return centers.map((c, k) => ({ hex: hexOf(...fromLab(...c)), share: share[k] })).filter((c) => c.share > 0).sort((a, b) => b.share - a.share);
}
/** What is not the same in two pictures of one size, in red on a pale copy. */
export function difference(img, { other, over = 4 }) {
  const { data } = img, o = other.data; let n = 0, box = null, any = false;
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    const d = Math.max(Math.abs(data[i] - o[i]), Math.abs(data[i + 1] - o[i + 1]), Math.abs(data[i + 2] - o[i + 2]), Math.abs(data[i + 3] - o[i + 3])), l = 200 + lum(data[i], data[i + 1], data[i + 2]) * 0.2;
    any ||= d > 0;
    if (d > over) { n++; const x = p % img.width, y = (p / img.width) | 0; box = box ? [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)] : [x, y, x, y]; const s = clamp(0.35 + d / 160); data[i] = 235; data[i + 1] = 205 * (1 - s) + 20 * s; data[i + 2] = 205 * (1 - s) + 60 * s; } else data[i] = data[i + 1] = data[i + 2] = l;
    data[i + 3] = 255;
  }
  return { ...img, changed: n / (data.length / 4), box, any };
}
/** The part of a picture that is not empty edge. */
export function bounds(img, { reach = 6 }) {
  const { data, width: w, height: h } = img, corners = [0, w - 1, (h - 1) * w, h * w - 1].map((i) => [...data.subarray(i * 4, i * 4 + 4)]);
  // the edge has the colour that most corners share
  const alike = (a, b) => (a[3] < 8 && b[3] < 8) || Math.max(...a.map((v, k) => Math.abs(v - b[k]))) <= reach * 2.55;
  const edge = corners.reduce((a, c) => (corners.filter((d) => alike(c, d)).length > corners.filter((d) => alike(a, d)).length ? c : a));
  const empty = (i) => { const j = i * 4; return edge[3] < 8 ? data[j + 3] <= 8 + reach * 2 : Math.abs(data[j] - edge[0]) <= reach * 2.55 && Math.abs(data[j + 1] - edge[1]) <= reach * 2.55 && Math.abs(data[j + 2] - edge[2]) <= reach * 2.55 && Math.abs(data[j + 3] - edge[3]) <= reach * 2.55; };
  const row = (y) => { for (let x = 0; x < w; x++) if (!empty(y * w + x)) return false; return true; }, column = (x, y0, y1) => { for (let y = y0; y < y1; y++) if (!empty(y * w + x)) return false; return true; };
  let top = 0, bottom = h, left = 0, right = w;
  while (top < bottom && row(top)) top++;
  if (top === bottom) return null;
  while (row(bottom - 1)) bottom--;
  while (column(left, top, bottom)) left++;
  while (column(right - 1, top, bottom)) right--;
  return { x: left, y: top, w: right - left, h: bottom - top };
}
/** 64 bits that stay nearly the same when a picture is resized or saved again. */
export function fingerprint(img) {
  const { data, width: w, height: h } = img, cells = new Float64Array(72), many = new Float64Array(72);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, a = data[i + 3] / 255, c = Math.min(7, Math.floor((y * 8) / h)) * 9 + Math.min(8, Math.floor((x * 9) / w)); cells[c] += lum(data[i], data[i + 1], data[i + 2]) * a + 255 * (1 - a); many[c]++; }
  let out = ""; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const a = cells[y * 9 + x] / many[y * 9 + x], b = cells[y * 9 + x + 1] / many[y * 9 + x + 1]; out += a > b + 0.5 ? 1 : 0; }
  return out;
}

/** How colourful it is, and which way the colours lean. A black and white copy has the same fingerprint but not this. */
export function tint({ data }) {
  let all = 0, red = 0, blue = 0; const n = data.length / 4;
  for (let i = 0; i < data.length; i += 4) { const a = data[i + 3] / 255, r = data[i], g = data[i + 1], b = data[i + 2]; all += (Math.max(r, g, b) - Math.min(r, g, b)) * a; red += (r - g) * a; blue += (b - g) * a; }
  return [all / n, red / n, blue / n];
}

/** Flattens a page that was photographed at an angle. corners: four [x, y] from 0 to 1, clockwise from top left. */
export function flatten(img, { corners, width: W, height: H }) {
  const { data, width: w, height: h } = img, [p0, p1, p2, p3] = corners.map(([x, y]) => [x * w, y * h]);
  // from the unit square to the four corners (Heckbert)
  const dx1 = p1[0] - p2[0], dx2 = p3[0] - p2[0], sx = p0[0] - p1[0] + p2[0] - p3[0], dy1 = p1[1] - p2[1], dy2 = p3[1] - p2[1], sy = p0[1] - p1[1] + p2[1] - p3[1];
  const den = dx1 * dy2 - dx2 * dy1 || 1e-9, g = (sx * dy2 - dx2 * sy) / den, k = (dx1 * sy - sx * dy1) / den;
  const a = p1[0] - p0[0] + g * p1[0], b = p3[0] - p0[0] + k * p3[0], c = p0[0], d = p1[1] - p0[1] + g * p1[1], e = p3[1] - p0[1] + k * p3[1], f = p0[1];
  const out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
    const u = (x + 0.5) / W, v = (y + 0.5) / H, z = g * u + k * v + 1, X = clamp((a * u + b * v + c) / z - 0.5, 0, w - 1), Y = clamp((d * u + e * v + f) / z - 0.5, 0, h - 1);
    const x0 = X | 0, y0 = Y | 0, x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1), fx = X - x0, fy = Y - y0, A = (y0 * w + x0) * 4, B = (y0 * w + x1) * 4, C = (y1 * w + x0) * 4, D = (y1 * w + x1) * 4;
    for (let q = 0; q < 4; q++) out[i + q] = (data[A + q] * (1 - fx) + data[B + q] * fx) * (1 - fy) + (data[C + q] * (1 - fx) + data[D + q] * fx) * fy;
  }
  return { data: out, width: W, height: H };
}
