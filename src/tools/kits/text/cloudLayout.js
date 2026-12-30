// Where the words of a cloud go: the largest first, each on a spiral from the
// middle to the first place where its letters touch nothing.
const CELL = 3; // a coarse grid is enough, and quick

export const SHAPES = {
  cloud: (x, y) => (x * x) + y * y <= 1,
  box: () => true,
  round: (x, y, k) => (x * k) ** 2 + y * y <= 1,
  heart: (x, y, k) => { const X = x * k * 1.18, Y = -y * 1.18 + 0.12; const a = X * X + Y * Y - 0.92; return a * a * a - X * X * Y * Y * Y <= 0; },
};
export const mulberry = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** items: [[word, weight], …] from heavy to light. Gives back { word, x, y, size, turned } and what found no room. */
export function layOut(items, { width, height, font, weight, shape, turn, seed, ink }) {
  const W = Math.floor(width / CELL), H = Math.floor(height / CELL), full = new Uint8Array(W * H), inside = SHAPES[shape], rnd = mulberry(seed * 9973 + 7);
  let area = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inside(((x + 0.5) / W) * 2 - 1, ((y + 0.5) / H) * 2 - 1, width / height)) area += 1; else full[y * W + x] = 1;
  const c = ink(1, 1), g = c.getContext("2d", { willReadFrequently: true });
  const top = items[0]?.[1] ?? 1, low = items.at(-1)?.[1] ?? 1;
  const sizeOf = (n) => (top === low ? 0.6 : 0.2 + 0.8 * Math.sqrt((n - low) / (top - low)));
  // how large the largest may be, so that all of them fill about half of the shape
  g.font = `${weight} 100px ${font}`;
  const need = items.reduce((s, [w, n]) => s + g.measureText(w).width * 78 * (sizeOf(n) / 100) ** 2, 0);
  let big = Math.min(height * 0.34, Math.sqrt((area * CELL * CELL * 0.58) / need), (width * 0.86) / (g.measureText(items[0]?.[0] ?? "a").width / 100));
  for (let tries = 0; ; tries++) {
    const used = full.slice(), placed = [], left = [];
    for (const [word, n] of items) {
      const size = Math.max(11, big * sizeOf(n)), turned = turn === "some" ? rnd() < 0.3 : turn === "all" ? true : false;
      const spot = place(word, size, turned, used);
      if (spot) placed.push({ word, n, size, turned, ...spot }); else left.push(word);
    }
    if (!left.length || tries === 5) return { placed, left };
    big *= 0.86; // what does not fit makes all of them a little smaller
  }
  function place(word, size, turned, used) {
    g.font = `${weight} ${size}px ${font}`;
    const m = g.measureText(word), wide = m.width, up = m.actualBoundingBoxAscent, down = m.actualBoundingBoxDescent, pad = Math.max(3, size * 0.06);
    const bw = Math.ceil(((turned ? up + down : wide) + pad * 2) / CELL), bh = Math.ceil(((turned ? wide : up + down) + pad * 2) / CELL);
    if (bw >= W || bh >= H) return null;
    // the letters, drawn small and a little fat, tell which cells are taken
    c.width = bw; c.height = bh;
    g.setTransform(1 / CELL, 0, 0, 1 / CELL, 0, 0);
    g.font = `${weight} ${size}px ${font}`; g.lineWidth = pad * 1.6; g.lineJoin = "round";
    g.translate((bw * CELL) / 2, (bh * CELL) / 2); if (turned) g.rotate(-Math.PI / 2);
    g.fillText(word, -wide / 2, (up - down) / 2); g.strokeText(word, -wide / 2, (up - down) / 2);
    const px = g.getImageData(0, 0, bw, bh).data, cells = [];
    for (let i = 3, k = 0; i < px.length; i += 4, k++) if (px[i] > 24) cells.push(k);
    if (!cells.length) return null;
    // tried in a scattered order, a clash shows after a few cells
    for (let i = cells.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [cells[i], cells[k]] = [cells[k], cells[i]]; }
    const flat = H / W, from = rnd() * 6.283, way = rnd() < 0.5 ? 1 : -1;
    const reach = Math.max(W, H) * 0.72;
    for (let t = 0; t < 9000; t++) {
      const r = reach * Math.sqrt(t / 9000), a = from + way * 2.399963 * t, x = Math.round(W / 2 - bw / 2 + r * Math.cos(a)), y = Math.round(H / 2 - bh / 2 + r * Math.sin(a) * flat);
      if (x < 0 || y < 0 || x + bw > W || y + bh > H) continue;
      let free = true;
      for (const k of cells) if (used[(y + Math.floor(k / bw)) * W + x + (k % bw)]) { free = false; break; }
      if (!free) continue;
      for (const k of cells) used[(y + Math.floor(k / bw)) * W + x + (k % bw)] = 1;
      return { x: (x + bw / 2) * CELL, y: (y + bh / 2) * CELL, base: (up - down) / 2 };
    }
    return null;
  }
}
