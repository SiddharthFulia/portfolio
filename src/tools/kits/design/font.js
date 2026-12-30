// Reads what a font file says about itself: names, sizes, characters, axes, features.
// TTF, OTF, collections and WOFF. (A WOFF2 is packed in a way a browser does not open for a page.)
import { problem } from "../../problem.js";

const NAMES = { 0: "copyright", 1: "family", 2: "style", 4: "full", 5: "version", 6: "postscript", 8: "maker", 9: "designer", 13: "license", 14: "licenseUrl", 16: "family2", 17: "style2" };
const text16 = (v, at, n) => { let s = ""; for (let i = 0; i + 1 < n; i += 2) s += String.fromCharCode(v.getUint16(at + i)); return s; };
const tagAt = (v, at) => String.fromCharCode(v.getUint8(at), v.getUint8(at + 1), v.getUint8(at + 2), v.getUint8(at + 3));

async function inflate(bytes) {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
}

/** The tables of the file: name → DataView. */
async function tablesOf(buffer) {
  if (buffer.byteLength < 12) problem("This file is too short to be a font.");
  const v = new DataView(buffer), kind = tagAt(v, 0), out = {};
  if (kind === "wOF2") return null;
  if (kind === "wOFF") {
    for (let i = 0, n = v.getUint16(12); i < n; i++) {
      const at = 44 + i * 20, from = v.getUint32(at + 4), packed = v.getUint32(at + 8), full = v.getUint32(at + 12), bytes = new Uint8Array(buffer, from, packed), data = packed < full ? await inflate(bytes) : bytes;
      out[tagAt(v, at)] = new DataView(data.buffer, data.byteOffset, data.byteLength);
    }
    return out;
  }
  const at = kind === "ttcf" ? v.getUint32(12) : 0, own = kind === "ttcf" ? tagAt(v, at) : kind;
  if (own !== "OTTO" && own !== "true" && v.getUint32(at) !== 0x00010000) problem("This is not a font this tool can read. It opens TTF, OTF, WOFF and WOFF2.");
  for (let i = 0, n = v.getUint16(at + 4); i < n; i++) { const p = at + 12 + i * 16; out[tagAt(v, p)] = new DataView(buffer, v.getUint32(p + 8), v.getUint32(p + 12)); }
  return out;
}

function namesOf(v) {
  const out = {}, rank = {}, strings = v.getUint16(4);
  for (let i = 0, n = v.getUint16(2); i < n; i++) {
    const p = 6 + i * 12, platform = v.getUint16(p), lang = v.getUint16(p + 4), key = NAMES[v.getUint16(p + 6)];
    if (!key) continue;
    const size = v.getUint16(p + 8), from = strings + v.getUint16(p + 10), good = platform === 3 && lang === 0x409 ? 3 : platform === 0 ? 2 : platform === 1 && lang === 0 ? 1 : 0;
    if (good <= (rank[key] ?? 0)) continue;
    rank[key] = good;
    out[key] = platform === 1 ? Array.from({ length: size }, (_, k) => String.fromCharCode(v.getUint8(from + k))).join("") : text16(v, from, size);
  }
  return out;
}

/** All code points the font has a drawing for. */
function charsOf(v) {
  let best = 0, at = 0;
  for (let i = 0, n = v.getUint16(2); i < n; i++) { const p = 4 + i * 8, platform = v.getUint16(p), enc = v.getUint16(p + 2), from = v.getUint32(p + 4), format = v.getUint16(from), score = format === 12 ? 4 : format === 4 ? (platform === 3 && enc === 1 ? 3 : platform === 0 ? 2 : 1) : 0; if (score > best) { best = score; at = from; } }
  const out = new Set();
  if (best === 4) {
    for (let g = 0, n = v.getUint32(at + 12); g < n; g++) { const p = at + 16 + g * 12, a = v.getUint32(p), b = Math.min(v.getUint32(p + 4), 0x10ffff), first = v.getUint32(p + 8); for (let c = a; c <= b && out.size < 120_000; c++) if (first + c - a) out.add(c); }
  } else if (best) {
    const n = v.getUint16(at + 6) / 2, ends = at + 14, starts = ends + n * 2 + 2, deltas = starts + n * 2, ranges = deltas + n * 2;
    for (let i = 0; i < n; i++) {
      const a = v.getUint16(starts + i * 2), b = v.getUint16(ends + i * 2), d = v.getUint16(deltas + i * 2), r = v.getUint16(ranges + i * 2);
      for (let c = a; c <= b && c < 0xffff; c++) { let g = (c + d) & 0xffff; if (r) { const p = ranges + i * 2 + r + (c - a) * 2; if (p + 1 >= v.byteLength) continue; g = v.getUint16(p); if (g) g = (g + d) & 0xffff; } if (g) out.add(c); }
    }
  }
  return [...out].sort((a, b) => a - b);
}

function featuresOf(...tables) {
  const out = new Set();
  for (const v of tables) { if (!v) continue; const at = v.getUint16(6); for (let i = 0, n = v.getUint16(at); i < n; i++) out.add(tagAt(v, at + 2 + i * 6)); }
  return [...out].sort();
}

export async function readFont(buffer) {
  let t;
  try { t = await tablesOf(buffer); } catch (e) { if (e instanceof RangeError || e instanceof TypeError) problem("This font file is damaged: it ends too early."); throw e; }
  if (!t) return { packed: true, chars: [], features: [], axes: [] };
  try {
    const names = t.name ? namesOf(t.name) : {}, os2 = t["OS/2"], head = t.head, em = head ? head.getUint16(18) : 1000, axes = [];
    if (t.fvar) { const v = t.fvar, at = v.getUint16(4), n = v.getUint16(8), size = v.getUint16(10), fix = (p) => v.getInt32(p) / 65536; for (let i = 0; i < n; i++) { const p = at + i * size; axes.push({ tag: tagAt(v, p), min: fix(p + 4), start: fix(p + 8), max: fix(p + 12) }); } }
    return {
      family: names.family2 || names.family || "", style: names.style2 || names.style || "", ...Object.fromEntries(["full", "version", "designer", "maker", "copyright", "license", "licenseUrl", "postscript"].map((k) => [k, names[k] ?? ""])),
      em, weight: os2?.getUint16(4) ?? null, italic: !!(head && head.getUint16(44) & 2), glyphs: t.maxp?.getUint16(4) ?? null,
      up: t.hhea?.getInt16(4) ?? null, down: t.hhea?.getInt16(6) ?? null, gap: t.hhea?.getInt16(8) ?? null,
      xHeight: os2 && os2.getUint16(0) >= 2 ? os2.getInt16(86) : null, capHeight: os2 && os2.getUint16(0) >= 2 ? os2.getInt16(88) : null,
      embed: os2 ? os2.getUint16(8) & 0xf : null, mono: !!(t.post && t.post.getUint32(12)), chars: t.cmap ? charsOf(t.cmap) : [], features: featuresOf(t.GSUB, t.GPOS), axes,
    };
  } catch (e) { if (e instanceof RangeError) problem("This font file is damaged: one of its tables ends too early."); throw e; }
}
