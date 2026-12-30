// PNG files written and read here and not by the browser. Safari and browsers that
// protect against tracking change some colours by one step when they save or open a
// picture, and a hidden text stands in just that step.
import { unzlibSync, zlibSync } from "fflate";
import { HASHES } from "./hashes.js";

const SIGN = [137, 80, 78, 71, 13, 10, 26, 10];
const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
const pack = (b) => (typeof CompressionStream === "undefined" ? zlibSync(b) : through(b, new CompressionStream("deflate")));
const unpack = (b) => (typeof DecompressionStream === "undefined" ? unzlibSync(b) : through(b, new DecompressionStream("deflate")));
const breathe = () => { let last = performance.now(); return async () => { if (performance.now() - last > 40) { await new Promise((ok) => setTimeout(ok)); last = performance.now(); } }; };
const nearest = (a, b, c) => { const p = a + b - c, x = Math.abs(p - a), y = Math.abs(p - b), z = Math.abs(p - c); return x <= y && x <= z ? a : y <= z ? b : c; };

function piece(name, data) {
  const out = new Uint8Array(data.length + 12), v = new DataView(out.buffer), sum = HASHES.crc32[1]();
  v.setUint32(0, data.length); for (let i = 0; i < 4; i++) out[4 + i] = name.charCodeAt(i); out.set(data, 8);
  sum.update(out.subarray(4, data.length + 8)); out.set(sum.digest(), data.length + 8);
  return out;
}

/** The colours [r, g, b, a, …] as a PNG file, without a loss. */
export async function writePng(rgba, width, height) {
  let n = 3; for (let i = 3; i < rgba.length; i += 4) if (rgba[i] !== 255) { n = 4; break; }
  const wide = width * n, raw = new Uint8Array((wide + 1) * height), rest = breathe();
  let line = new Uint8Array(wide), above = new Uint8Array(wide); const left = new Uint8Array(wide), up = new Uint8Array(wide), both = new Uint8Array(wide);
  for (let y = 0, from = 0, to = 0; y < height; y++, to += wide + 1) {
    for (let i = 0; i < wide; from += 4) for (let k = 0; k < n; k++) line[i++] = rgba[from + k];
    // each line is written as the difference to its neighbours, in the way that leaves the least
    let s1 = 0, s2 = 0, s4 = 0;
    for (let i = 0; i < wide; i++) {
      const v = line[i], a = i < n ? 0 : line[i - n], b = above[i], c = i < n ? 0 : above[i - n], d1 = (v - a) & 255, d2 = (v - b) & 255, d4 = (v - nearest(a, b, c)) & 255;
      left[i] = d1; up[i] = d2; both[i] = d4; s1 += d1 < 128 ? d1 : 256 - d1; s2 += d2 < 128 ? d2 : 256 - d2; s4 += d4 < 128 ? d4 : 256 - d4;
    }
    const [how, best] = s4 <= s1 && s4 <= s2 ? [4, both] : s1 <= s2 ? [1, left] : [2, up];
    raw[to] = how; raw.set(best, to + 1); [line, above] = [above, line];
    await rest();
  }
  const head = new Uint8Array(13), v = new DataView(head.buffer); v.setUint32(0, width); v.setUint32(4, height); head[8] = 8; head[9] = n === 4 ? 6 : 2;
  return new Blob([Uint8Array.from(SIGN), piece("IHDR", head), piece("IDAT", await pack(raw)), piece("IEND", new Uint8Array(0))], { type: "image/png" });
}

/** { width, height, data } of a PNG file with 8 bits for each colour. Null for every other kind, the browser opens those. */
export async function readPng(bytes) {
  if (!SIGN.every((x, i) => bytes[i] === x)) return null;
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), parts = []; let width = 0, height = 0, n = 0;
  for (let at = 8; at + 12 <= bytes.length;) {
    const long = v.getUint32(at), name = String.fromCharCode(...bytes.subarray(at + 4, at + 8)), from = at + 8; at = from + long + 4;
    if (at > bytes.length) return null;
    if (name === "IHDR") { width = v.getUint32(from); height = v.getUint32(from + 4); n = { 2: 3, 6: 4 }[bytes[from + 9]]; if (bytes[from + 8] !== 8 || !n || bytes[from + 12] || width * height > 60e6) return null; } else if (name === "tRNS") return null;
    else if (name === "IDAT") parts.push(bytes.subarray(from, from + long)); else if (name === "IEND") break;
  }
  if (!width || !height || !parts.length) return null;
  const wide = width * n; let raw; try { raw = await unpack(new Uint8Array(await new Blob(parts).arrayBuffer())); } catch { return null; }
  if (raw.length !== (wide + 1) * height) return null;
  const data = new Uint8ClampedArray(width * height * 4).fill(255), rest = breathe();
  for (let y = 0, at = 0, to = 0; y < height; y++) {
    const how = raw[at++], up = at - wide - 1; if (how > 4) return null;
    for (let i = 0; i < wide; i++) {
      const a = i < n ? 0 : raw[at + i - n], b = y ? raw[up + i] : 0, c = y && i >= n ? raw[up + i - n] : 0;
      raw[at + i] += how === 1 ? a : how === 2 ? b : how === 3 ? (a + b) >> 1 : how === 4 ? nearest(a, b, c) : 0;
    }
    for (let i = 0; i < wide; to += 4) for (let k = 0; k < n; k++) data[to + k] = raw[at + i++];
    at += wide; await rest();
  }
  return { width, height, data };
}
