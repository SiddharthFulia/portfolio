// GIF files, read and written here. Plain bytes, no DOM.
// A frame is { data (RGBA of the whole picture), delay in hundredths of a second }.

/** How large it is and how many pictures are in it, without unpacking any: { width, height, count }. */
export function measureGif(b) {
  const skip = () => { while (b[at]) at += b[at] + 1; at++; }, table = (f) => { if (f & 128) at += 3 * (2 << (f & 7)); }; let at = 13, count = 0; table(b[10]);
  while (at < b.length) { const kind = b[at++]; if (kind === 0x21) { at++; skip(); } else if (kind === 0x2c) { count++; at += 9; table(b[at - 1]); at++; skip(); } else if (kind) break; }
  return { width: b[6] | (b[7] << 8), height: b[8] | (b[9] << 8), count };
}
/** All frames as whole pictures: { width, height, loops, frames, clear }. */
export function readGif(b, { most = Infinity } = {}) {
  if (String.fromCharCode(...b.subarray(0, 3)) !== "GIF") throw new Error("not a GIF");
  const W = b[6] | (b[7] << 8), H = b[8] | (b[9] << 8), flags = b[10];
  let at = 13, loops = 1, global = null;
  if (flags & 128) { const n = 3 * (2 << (flags & 7)); global = b.subarray(at, at + n); at += n; }
  const page = new Uint8ClampedArray(W * H * 4), frames = [];
  let next = { delay: 0, clear: -1, after: 0 }, clear = false;
  const blocks = () => { const parts = []; let n; while ((n = b[at++])) { parts.push(b.subarray(at, at + n)); at += n; } return parts; };
  while (at < b.length && frames.length < most) {
    const kind = b[at++];
    if (kind === 0x3b) break;
    if (kind === 0x21) {
      const type = b[at++];
      if (type === 0xf9) { const f = b[at + 1]; next = { delay: b[at + 2] | (b[at + 3] << 8), clear: f & 1 ? b[at + 4] : -1, after: (f >> 2) & 7 }; blocks(); }
      else if (type === 0xff) { const name = String.fromCharCode(...b.subarray(at + 1, at + 9)), parts = blocks(); if (/NETSCAPE|ANIMEXTS/.test(name) && parts[1]?.[0] === 1) loops = parts[1][1] | (parts[1][2] << 8); }
      else blocks();
      continue;
    }
    if (kind !== 0x2c) { if (kind === 0) continue; break; }
    const x0 = b[at] | (b[at + 1] << 8), y0 = b[at + 2] | (b[at + 3] << 8), w = b[at + 4] | (b[at + 5] << 8), h = b[at + 6] | (b[at + 7] << 8), f = b[at + 8]; at += 9;
    let table = global;
    if (f & 128) { const n = 3 * (2 << (f & 7)); table = b.subarray(at, at + n); at += n; }
    const bits = b[at++], parts = blocks(), px = unpack(parts, bits, w * h), before = next.after === 3 ? page.slice() : null;
    const rows = f & 64 ? [[0, 8], [4, 8], [2, 4], [1, 2]].flatMap(([s, d]) => { const l = []; for (let y = s; y < h; y += d) l.push(y); return l; }) : null;
    for (let y = 0, i = 0; y < h; y++) { const Y = y0 + (rows ? rows[y] : y); for (let x = 0; x < w; x++, i++) { const c = px[i], X = x0 + x; if (c === next.clear || X >= W || Y >= H || !table) continue; const p = (Y * W + X) * 4; page[p] = table[c * 3]; page[p + 1] = table[c * 3 + 1]; page[p + 2] = table[c * 3 + 2]; page[p + 3] = 255; } }
    const data = page.slice();
    if (!clear) for (let i = 3; i < data.length; i += 4) if (!data[i]) { clear = true; break; }
    frames.push({ data, delay: next.delay });
    if (next.after === 2) for (let y = y0; y < Math.min(H, y0 + h); y++) page.fill(0, (y * W + x0) * 4, (y * W + Math.min(W, x0 + w)) * 4);
    else if (before) page.set(before);
    next = { delay: 0, clear: -1, after: 0 };
  }
  return { width: W, height: H, loops, frames, clear };
}
function unpack(parts, bits, size) {
  const out = new Uint8Array(size), clear = 1 << bits, end = clear + 1, prefix = new Uint16Array(4096), tail = new Uint8Array(4096), stack = new Uint8Array(4097);
  for (let i = 0; i < clear; i++) tail[i] = i;
  let width = bits + 1, next = end + 1, old = -1, first = 0, hold = 0, held = 0, n = 0;
  for (const part of parts) for (let i = 0; i < part.length; i++) {
    hold |= part[i] << held; held += 8;
    while (held >= width) {
      let code = hold & ((1 << width) - 1); hold >>>= width; held -= width;
      if (code === clear) { width = bits + 1; next = end + 1; old = -1; continue; }
      if (code === end || n >= size) return out;
      if (old < 0) { out[n++] = first = tail[code]; old = code; continue; }
      const now = code; let top = 0;
      if (code >= next) { stack[top++] = first; code = old; }
      while (code >= clear) { stack[top++] = tail[code]; code = prefix[code]; }
      first = tail[code]; stack[top++] = first;
      while (top && n < size) out[n++] = stack[--top];
      if (next < 4096) { prefix[next] = old; tail[next] = first; next++; if (next === 1 << width && width < 12) width++; }
      old = now;
    }
  }
  return out;
}
function pack(px, bits) {
  const out = []; let block = [], hold = 0, held = 0, width = bits + 1;
  const clear = 1 << bits, end = clear + 1; let next = end + 1, table = new Map();
  const byte = (v) => { block.push(v); if (block.length === 255) { out.push(255, ...block); block = []; } };
  const put = (code) => { hold |= code << held; held += width; while (held >= 8) { byte(hold & 255); hold >>>= 8; held -= 8; } };
  put(clear); let old = px[0];
  for (let i = 1; i < px.length; i++) {
    const c = px[i], key = (old << 8) | c, code = table.get(key);
    if (code !== undefined) { old = code; continue; }
    put(old);
    if (next < 4096) { table.set(key, next); if (next === 1 << width && width < 12) width++; next++; } else { put(clear); table = new Map(); next = end + 1; width = bits + 1; }
    old = c;
  }
  put(old); put(end); if (held) byte(hold & 255);
  if (block.length) out.push(block.length, ...block);
  out.push(0);
  return out;
}

/** Up to n colours for these pixels: median cut over a table of 32 768 colours. */
export function colorsOf(lists, n) {
  const count = new Uint32Array(32768), sums = new Float64Array(32768 * 3);
  for (const px of lists) for (let i = 0; i < px.length; i += 4) { if (px[i + 3] < 128) continue; const k = ((px[i] >> 3) << 10) | ((px[i + 1] >> 3) << 5) | (px[i + 2] >> 3); count[k]++; sums[k * 3] += px[i]; sums[k * 3 + 1] += px[i + 1]; sums[k * 3 + 2] += px[i + 2]; }
  const all = []; for (let k = 0; k < 32768; k++) if (count[k]) all.push([sums[k * 3] / count[k], sums[k * 3 + 1] / count[k], sums[k * 3 + 2] / count[k], count[k]]);
  if (!all.length) return [[0, 0, 0]];
  const WEIGHT = [1, 1.2, 0.8];
  const box = (list) => { let total = 0; const mean = [0, 0, 0]; for (const c of list) { total += c[3]; for (let k = 0; k < 3; k++) mean[k] += c[k] * c[3]; } let axis = 0, worst = 0; for (let k = 0; k < 3; k++) { mean[k] /= total; let v = 0; for (const c of list) v += c[3] * (c[k] - mean[k]) ** 2; v *= WEIGHT[k] ** 2; if (v > worst) { worst = v; axis = k; } } return { list, mean, axis, worst: list.length > 1 ? worst : 0 }; };
  const boxes = [box(all)];
  while (boxes.length < n) {
    let at = 0; for (let i = 1; i < boxes.length; i++) if (boxes[i].worst > boxes[at].worst) at = i;
    const { list, mean, axis, worst } = boxes[at]; if (!worst) break;
    const a = list.filter((c) => c[axis] <= mean[axis]), z = list.filter((c) => c[axis] > mean[axis]); if (!a.length || !z.length) { boxes[at].worst = 0; continue; }
    boxes.splice(at, 1, box(a), box(z));
  }
  return boxes.map((b) => b.mean.map(Math.round));
}

/** Writes the frames one after another: const g = gifWriter({…}); g.add(rgba, delay); g.done() */
export function gifWriter({ width: W, height: H, loops = 0, colors = 256, mix = true, clear = false }) {
  const out = [Uint8Array.from([71, 73, 70, 56, 57, 97, W & 255, W >> 8, H & 255, H >> 8, 0x70, 0, 0])];
  if (loops !== 1) out.push(Uint8Array.from([0x21, 0xff, 11, ...[..."NETSCAPE2.0"].map((c) => c.charCodeAt(0)), 3, 1, loops & 255, loops >> 8, 0]));
  let before = null;
  return {
    add(rgba, delay) {
      // only the part that changed is written again
      let x0 = 0, y0 = 0, x1 = W, y1 = H;
      if (before && !clear) {
        x0 = W; y0 = H; x1 = 0; y1 = 0;
        for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) if (rgba[i] !== before[i] || rgba[i + 1] !== before[i + 1] || rgba[i + 2] !== before[i + 2]) { if (x < x0) x0 = x; if (x >= x1) x1 = x + 1; if (y < y0) y0 = y; y1 = y + 1; }
        if (x1 <= x0) { x0 = y0 = 0; x1 = y1 = 1; }
      }
      const w = x1 - x0, h = y1 - y0, part = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) part.set(rgba.subarray(((y + y0) * W + x0) * 4, ((y + y0) * W + x1) * 4), y * w * 4);
      const pal = colorsOf([part], Math.max(2, colors) - (clear ? 1 : 0)), n = pal.length + (clear ? 1 : 0), hole = clear ? pal.length : -1;
      let bits = 1; while (1 << bits < n) bits++;
      const cache = new Int16Array(32768).fill(-1), px = new Uint8Array(w * h);
      const nearest = (r, g, b) => { const k = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3); if (cache[k] >= 0) return cache[k]; const R = (r & 248) + 4, G = (g & 248) + 4, B = (b & 248) + 4; let at = 0, d = Infinity; for (let i = 0; i < pal.length; i++) { const e = (pal[i][0] - R) ** 2 + 1.44 * (pal[i][1] - G) ** 2 + 0.64 * (pal[i][2] - B) ** 2; if (e < d) { d = e; at = i; } } return (cache[k] = at); };
      const spread = mix ? [new Float32Array((w + 2) * 3), new Float32Array((w + 2) * 3)] : null;
      for (let y = 0, i = 0; y < h; y++) {
        const now = spread?.[y & 1], below = spread?.[(y & 1) ^ 1]; below?.fill(0);
        for (let x = 0; x < w; x++, i++) {
          const p = i * 4; if (clear && part[p + 3] < 128) { px[i] = hole; continue; }
          let r = part[p], g = part[p + 1], b = part[p + 2]; const e = (x + 1) * 3;
          if (spread) { r += now[e]; g += now[e + 1]; b += now[e + 2]; r = r < 0 ? 0 : r > 255 ? 255 : r; g = g < 0 ? 0 : g > 255 ? 255 : g; b = b < 0 ? 0 : b > 255 ? 255 : b; }
          const c = nearest(r | 0, g | 0, b | 0); px[i] = c;
          // three quarters of the mistake go on, so that calm areas stay calm
          if (spread) { const q = pal[c], d = [r - q[0], g - q[1], b - q[2]]; for (let k = 0; k < 3; k++) { const v = Math.abs(d[k]) < 3 ? 0 : d[k] * 0.78; now[e + 3 + k] += (v * 7) / 16; below[e - 3 + k] += (v * 3) / 16; below[e + k] += (v * 5) / 16; below[e + 3 + k] += v / 16; } }
        }
      }
      const t = new Uint8Array(3 * (1 << bits)); pal.forEach((c, i) => t.set(c, i * 3));
      out.push(Uint8Array.from([0x21, 0xf9, 4, clear ? 0x09 : 0x04, delay & 255, delay >> 8, clear ? hole : 0, 0, 0x2c, x0 & 255, x0 >> 8, y0 & 255, y0 >> 8, w & 255, w >> 8, h & 255, h >> 8, 0x80 | (bits - 1)]), t, Uint8Array.from([Math.max(2, bits)]), Uint8Array.from(pack(px, Math.max(2, bits))));
      before = rgba;
    },
    done() { out.push(Uint8Array.from([0x3b])); const all = new Uint8Array(out.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of out) { all.set(p, at); at += p.length; } return all; },
  };
}

/** Another speed or number of rounds, written into the file as it is: no picture is touched. */
export function retime(b, { speed = 1, loops }) {
  const out = b.slice(); let at = 13, first = 0, netscape = -1; const flags = b[10];
  if (flags & 128) at += 3 * (2 << (flags & 7));
  const start = at, skip = () => { while (b[at]) at += b[at] + 1; at++; };
  while (at < b.length) {
    const kind = b[at++];
    if (kind === 0x3b) break;
    if (kind === 0x21) {
      const type = b[at++];
      if (type === 0xf9) { const d = b[at + 2] | (b[at + 3] << 8), n = Math.max(2, Math.min(65535, Math.round((d < 2 ? 10 : d) / speed))); out[at + 2] = n & 255; out[at + 3] = n >> 8; }
      if (type === 0xff && /NETSCAPE/.test(String.fromCharCode(...b.subarray(at + 1, at + 9)))) netscape = at + 12;
      skip();
    } else if (kind === 0x2c) { const f = b[at + 8]; at += 9; if (f & 128) at += 3 * (2 << (f & 7)); at++; skip(); first++; } else if (kind) break;
  }
  if (loops === undefined || !first) return out;
  if (netscape > 0 && out[netscape] === 3) { out[netscape + 2] = loops & 255; out[netscape + 3] = loops >> 8; return out; }
  const add = Uint8Array.from([0x21, 0xff, 11, ...[..."NETSCAPE2.0"].map((c) => c.charCodeAt(0)), 3, 1, loops & 255, loops >> 8, 0]), all = new Uint8Array(out.length + add.length);
  all.set(out.subarray(0, start)); all.set(add, start); all.set(out.subarray(start), start + add.length);
  return all;
}
