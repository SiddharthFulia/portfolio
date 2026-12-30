// Picture files that a canvas can't write, and the resolution inside PNG and JPG.
// Plain bytes, no DOM.
import { measureGif } from "./gif.js";

export const crc32 = (() => {
  const T = Uint32Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  return (bytes) => { let c = -1; for (let i = 0; i < bytes.length; i++) c = T[(c ^ bytes[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
})();
export function join(parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}
const u16 = (v, n, little) => v.setUint16(n[0], n[1], little);
const view = (n) => { const b = new Uint8Array(n); return [b, new DataView(b.buffer)]; };

/** BMP: 24 bits a pixel on white, or 32 bits when something is see-through. */
export function writeBmp({ data, width: w, height: h }, { clear = false, dpi = 96 } = {}) {
  const bytes = clear ? 4 : 3, row = Math.ceil((w * bytes) / 4) * 4, head = clear ? 14 + 108 : 54, [b, v] = view(head + row * h), ppm = Math.round(dpi / 0.0254);
  b[0] = 66; b[1] = 77; v.setUint32(2, b.length, true); v.setUint32(10, head, true);
  v.setUint32(14, head - 14, true); v.setInt32(18, w, true); v.setInt32(22, h, true); u16(v, [26, 1], true); u16(v, [28, bytes * 8], true);
  v.setUint32(30, clear ? 3 : 0, true); v.setUint32(34, row * h, true); v.setInt32(38, ppm, true); v.setInt32(42, ppm, true);
  if (clear) { v.setUint32(54, 0xff0000, true); v.setUint32(58, 0xff00, true); v.setUint32(62, 0xff, true); v.setUint32(66, 0xff000000, true); v.setUint32(70, 0x73524742, true); }
  for (let y = 0; y < h; y++) { let at = head + (h - 1 - y) * row; for (let x = 0, i = y * w * 4; x < w; x++, i += 4) { const a = clear ? 1 : data[i + 3] / 255; for (const k of [2, 1, 0]) b[at++] = clear ? data[i + k] : Math.round(data[i + k] * a + 255 * (1 - a)); if (clear) b[at++] = data[i + 3]; } }
  return b;
}
/** TIFF without compression, RGB or RGBA. */
export function writeTiff({ data, width: w, height: h }, { clear = false, dpi = 96 } = {}) {
  const n = clear ? 4 : 3, size = w * h * n, tags = clear ? 13 : 12, ifd = 8 + size + (size % 2), more = ifd + 2 + tags * 12 + 4, [b, v] = view(more + 8 + 16);
  b[0] = b[1] = 73; u16(v, [2, 42], true); v.setUint32(4, ifd, true);
  for (let i = 0, at = 8; i < data.length; i += 4) { const a = clear ? 1 : data[i + 3] / 255; for (let k = 0; k < 3; k++) b[at++] = clear ? data[i + k] : Math.round(data[i + k] * a + 255 * (1 - a)); if (clear) b[at++] = data[i + 3]; }
  u16(v, [ifd, tags], true); let at = ifd + 2;
  const tag = (id, type, count, value) => { u16(v, [at, id], true); u16(v, [at + 2, type], true); v.setUint32(at + 4, count, true); if (type === 3 && count === 1) u16(v, [at + 8, value], true); else v.setUint32(at + 8, value, true); at += 12; };
  tag(256, 4, 1, w); tag(257, 4, 1, h); tag(258, 3, n, more); tag(259, 3, 1, 1); tag(262, 3, 1, 2); tag(273, 4, 1, 8); tag(277, 3, 1, n); tag(278, 4, 1, h); tag(279, 4, 1, size); tag(282, 5, 1, more + 8); tag(283, 5, 1, more + 16); tag(296, 3, 1, 2);
  if (clear) tag(338, 3, 1, 2);
  for (let k = 0; k < n; k++) u16(v, [more + k * 2, 8], true);
  for (const k of [8, 16]) { v.setUint32(more + k, dpi, true); v.setUint32(more + k + 4, 1, true); }
  return b;
}
/** ICO from PNG files of up to 256 pixels: [{ size, png }]. */
export function writeIco(list) {
  const [head, v] = view(6 + 16 * list.length); u16(v, [2, 1], true); u16(v, [4, list.length], true); let at = head.length;
  list.forEach(({ size, png }, i) => { const o = 6 + i * 16; head[o] = head[o + 1] = size & 255; u16(v, [o + 4, 1], true); u16(v, [o + 6, 32], true); v.setUint32(o + 8, png.length, true); v.setUint32(o + 12, at, true); at += png.length; });
  return join([head, ...list.map((l) => l.png)]);
}

// ── What kind of file ──
const ascii = (b, at, n) => String.fromCharCode(...b.subarray(at, at + n));
export function kindOfPicture(b) {
  if (b[0] === 0xff && b[1] === 0xd8) return "jpeg";
  if (b[0] === 0x89 && ascii(b, 1, 3) === "PNG") return "png";
  if (ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 4) === "WEBP") return "webp";
  if (ascii(b, 0, 3) === "GIF") return "gif";
  if (ascii(b, 0, 2) === "BM") return "bmp";
  if (["II*\0", "MM\0*"].includes(ascii(b, 0, 4))) return "tiff";
  if (ascii(b, 4, 4) === "ftyp") return /avi[fs]/.test(ascii(b, 8, 4)) ? "avif" : "heic";
  return null;
}
/** Whether several pictures follow each other in it. */
export function isMoving(b) {
  const kind = kindOfPicture(b);
  if (kind === "gif") return measureGif(b).count > 1;
  if (kind === "webp") return ascii(b, 12, 4) === "VP8X" && (b[20] & 2) > 0;
  if (kind === "avif") return ascii(b, 8, 4) === "avis";
  // the note about an animation stands before the first pixels
  if (kind === "png") { const v = new DataView(b.buffer, b.byteOffset, b.byteLength); for (let at = 8; at + 8 <= b.length;) { const type = ascii(b, at + 4, 4); if (type === "acTL") return v.getUint32(at + 8) > 1; if (type === "IDAT") return false; at += 12 + v.getUint32(at); } }
  return false;
}
/** The chunks of a PNG: [{ type, at, size, data }]. */
export function pngChunks(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), out = [];
  for (let at = 8; at + 12 <= b.length;) { const n = v.getUint32(at), type = ascii(b, at + 4, 4); if (at + 12 + n > b.length) break; out.push({ type, at, size: n + 12, data: b.subarray(at + 8, at + 8 + n) }); at += n + 12; if (type === "IEND") break; }
  return out;
}
export function pngChunk(type, data) {
  const [b, v] = view(data.length + 12); v.setUint32(0, data.length); for (let i = 0; i < 4; i++) b[4 + i] = type.charCodeAt(i); b.set(data, 8); v.setUint32(8 + data.length, crc32(b.subarray(4, 8 + data.length))); return b;
}
/** The segments of a JPG up to the picture itself: [{ marker, at, size, data }]. */
export function jpgParts(b) {
  const out = []; let at = 2;
  while (at + 4 <= b.length && b[at] === 0xff) {
    const marker = b[at + 1]; if (marker === 0xff) { at++; continue; }
    if (marker === 0xda || marker === 0xd9) break;
    const n = (b[at + 2] << 8) | b[at + 3]; if (n < 2 || at + 2 + n > b.length) break;
    out.push({ marker, at, size: n + 2, data: b.subarray(at + 4, at + 2 + n) }); at += n + 2;
  }
  return { parts: out, end: at };
}

// ── Dots per inch ──
/** Dots per inch written in a PNG or JPG, or null when nothing is written. */
export function dpiOf(b) {
  const kind = kindOfPicture(b);
  if (kind === "png") { const c = pngChunks(b).find((c) => c.type === "pHYs"); if (!c || c.data[8] !== 1) return null; const v = new DataView(c.data.buffer, c.data.byteOffset); return Math.round(v.getUint32(0) * 0.0254 * 100) / 100; }
  if (kind === "jpeg") { const p = jpgParts(b).parts.find((p) => p.marker === 0xe0 && ascii(p.data, 0, 4) === "JFIF"); if (!p || !p.data[7]) return null; const x = (p.data[8] << 8) | p.data[9]; return p.data[7] === 2 ? Math.round(x * 2.54 * 100) / 100 : x; }
  return null;
}
/** The same picture with another resolution written into it; not one pixel changes. */
export function setDpi(b, dpi) {
  const kind = kindOfPicture(b);
  if (kind === "png") {
    const [d, v] = view(9), ppm = Math.round(dpi / 0.0254); v.setUint32(0, ppm); v.setUint32(4, ppm); d[8] = 1;
    const list = pngChunks(b);
    return join([b.subarray(0, 8), ...list.flatMap((c) => (c.type === "pHYs" ? [] : c.type === "IHDR" ? [b.subarray(c.at, c.at + c.size), pngChunk("pHYs", d)] : [b.subarray(c.at, c.at + c.size)]))]);
  }
  if (kind === "jpeg") {
    const { parts } = jpgParts(b), old = parts.find((p) => p.marker === 0xe0 && ascii(p.data, 0, 4) === "JFIF"), rest = parts.filter((p) => p !== old), first = parts.length ? parts.at(-1) : null, end = first ? first.at + first.size : 2;
    const app0 = Uint8Array.from([0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1, 1, 1, dpi >> 8, dpi & 255, dpi >> 8, dpi & 255, 0, 0]);
    // the camera's own note of the resolution has to say the same
    const fixed = rest.map((p) => { const s = b.slice(p.at, p.at + p.size); if (p.marker === 0xe1 && ascii(p.data, 0, 6) === "Exif\0\0") setExifDpi(s.subarray(10), dpi); return s; });
    return join([b.subarray(0, 2), app0, ...fixed, b.subarray(end)]);
  }
  return null;
}
function setExifDpi(t, dpi) {
  const v = new DataView(t.buffer, t.byteOffset, t.byteLength), le = t[0] === 73, at = v.getUint32(4, le);
  if (at + 2 > t.length) return;
  for (let i = 0, n = v.getUint16(at, le); i < n; i++) {
    const p = at + 2 + i * 12; if (p + 12 > t.length) return;
    const tag = v.getUint16(p, le), o = v.getUint32(p + 8, le);
    if ((tag === 0x11a || tag === 0x11b) && o + 8 <= t.length) { v.setUint32(o, dpi, le); v.setUint32(o + 4, 1, le); }
    if (tag === 0x128) v.setUint16(p + 8, 2, le);
  }
}
