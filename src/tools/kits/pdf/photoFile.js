// What a camera or a program wrote into the photos of a PDF: place, time, names,
// small copies, anything after the end of the picture. The picture itself is not
// touched, its pixels stay exactly the same.
import { unzlibSync } from "fflate";

/** A JPEG with only what is needed to show it; null when there was nothing else in it. */
export function cleanJpeg(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  const keep = [], word = (p, s) => [...s].every((ch, i) => b[p + i] === ch.charCodeAt(0));
  let p = 2, from = 0, cut = false;
  const drop = (a, z) => { keep.push([from, a]); from = z; cut = true; };
  while (p + 4 <= b.length && b[p] === 0xff) {
    const m = b[p + 1];
    if (m === 0xff) { p += 1; continue; }
    if (m === 0xd9) { p += 2; if (p < b.length) { const rest = b.subarray(p); if (rest.some((v) => v > 32)) drop(p, b.length); } break; }
    const end = p + 2 + (b[p + 2] << 8) + b[p + 3];
    if (end > b.length) return null;
    // the colour profile, the plain header and Adobe's note on the colours are needed
    const needed = m < 0xe0 || (m > 0xef && m !== 0xfe) || (m === 0xe0 && word(p + 4, "JFIF")) || (m === 0xe2 && word(p + 4, "ICC_PROFILE")) || (m === 0xee && word(p + 4, "Adobe"));
    if (!needed) drop(p, end);
    p = end;
    if (m === 0xda) while (p + 1 < b.length && !(b[p] === 0xff && b[p + 1] && b[p + 1] !== 0xff && !(b[p + 1] >= 0xd0 && b[p + 1] <= 0xd7))) p += 1;
  }
  if (!cut) return null;
  keep.push([from, b.length]);
  return joined(b, keep);
}
/** The same for a JPEG 2000 file, which is made of boxes. */
export function cleanJp2(b) {
  const u32 = (p) => ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0;
  if (u32(0) !== 12 || u32(4) !== 0x6a502020) return null;
  const keep = [];
  let cut = false;
  for (let p = 0; p + 8 <= b.length;) {
    const size = u32(p), kind = String.fromCharCode(...b.subarray(p + 4, p + 8)), end = size === 0 ? b.length : size === 1 ? p + u32(p + 12) : p + size;
    if (end <= p || end > b.length) return null;
    if (["jP  ", "ftyp", "jp2h", "jp2c"].includes(kind)) keep.push([p, end]); else cut = true;
    p = end;
  }
  return cut ? joined(b, keep) : null;
}
function joined(b, parts) {
  const out = new Uint8Array(parts.reduce((n, [x, y]) => n + y - x, 0));
  let at = 0;
  for (const [x, y] of parts) { out.set(b.subarray(x, y), at); at += y - x; }
  return out;
}

/** Cleans a picture of a PDF where it stands. True when something was taken out. */
export async function cleanPhoto(stream, ref) {
  const { PDFName, PDFArray, PDFRawStream } = await import("@cantoo/pdf-lib"), N = (s) => PDFName.of(s), d = stream.dict, c = d.context;
  const f = d.lookup(N("Filter")), filters = (f instanceof PDFArray ? f.asArray().map((x) => c.lookup(x)) : [f]).map((x) => x?.decodeText?.()), last = filters.at(-1);
  if (!["DCTDecode", "JPXDecode"].includes(last) || filters.length > 2 || (filters.length === 2 && filters[0] !== "FlateDecode")) return false;
  let raw = stream.contents;
  if (filters.length === 2) try { raw = unzlibSync(raw); } catch { return false; }
  const bytes = last === "DCTDecode" ? cleanJpeg(raw) : cleanJp2(raw);
  if (!bytes) return false;
  if (filters.length === 2) { const how = d.lookup(N("DecodeParms")), own = how instanceof PDFArray ? how.get(1) : null; d.set(N("Filter"), N(last)); if (own) d.set(N("DecodeParms"), own); else d.delete(N("DecodeParms")); }
  d.set(N("Length"), c.obj(bytes.length));
  c.assign(ref, PDFRawStream.of(d, bytes));
  return true;
}
