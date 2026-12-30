// Reads a TrueType font just well enough to write with it in a PDF: which letter
// is which shape, how wide it is, and a small font with only the shapes used.
// pdf-lib takes it as its "fontkit": doc.registerFontkit(fontFile).

const tag = (v, p) => String.fromCharCode(v.getUint8(p), v.getUint8(p + 1), v.getUint8(p + 2), v.getUint8(p + 3));

function letters(v, at) {
  // the table for all of Unicode when there is one, else the one for the first 65,536
  let best = 0, rank = -1;
  for (let i = 0; i < v.getUint16(at + 2); i++) {
    const p = at + 4 + i * 8, platform = v.getUint16(p), sub = at + v.getUint32(p + 4), format = v.getUint16(sub);
    const r = platform === 1 ? -1 : format === 12 ? 2 : format === 4 ? 1 : -1;
    if (r > rank) { rank = r; best = sub; }
  }
  const map = new Map();
  if (rank === 2) for (let i = 0, n = v.getUint32(best + 12); i < n; i++) { const p = best + 16 + i * 12, a = v.getUint32(p), b = v.getUint32(p + 4), g = v.getUint32(p + 8); for (let c = a; c <= b; c++) map.set(c, g + c - a); }
  else if (rank === 1) {
    const n = v.getUint16(best + 6), ends = best + 14, starts = ends + n + 2, deltas = starts + n, ranges = deltas + n;
    for (let i = 0; i < n; i += 2) {
      const a = v.getUint16(starts + i), b = v.getUint16(ends + i), delta = v.getUint16(deltas + i), range = v.getUint16(ranges + i);
      for (let c = a; c <= b && c < 0xffff; c++) { let g = range ? v.getUint16(ranges + i + range + (c - a) * 2) : c; if (range && !g) continue; g = (g + delta) & 0xffff; if (g) map.set(c, g); }
    }
  }
  return map;
}

function create(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), tables = {};
  for (let i = 0; i < v.getUint16(4); i++) { const p = 12 + i * 16; tables[tag(v, p)] = { at: v.getUint32(p + 8), size: v.getUint32(p + 12) }; }
  const { head, hhea, hmtx, loca, glyf, maxp, cmap, post } = tables, os2 = tables["OS/2"];
  const wide = v.getUint16(hhea.at + 34), long = v.getInt16(head.at + 50) === 1, map = letters(v, cmap.at);
  const advance = (g) => v.getUint16(hmtx.at + Math.min(g, wide - 1) * 4);
  const bearing = (g) => (g < wide ? v.getInt16(hmtx.at + g * 4 + 2) : v.getInt16(hmtx.at + wide * 4 + (g - wide) * 2));
  const where = (g) => (long ? v.getUint32(loca.at + g * 4) : v.getUint16(loca.at + g * 2) * 2);
  const shape = (g) => bytes.subarray(glyf.at + where(g), glyf.at + where(g + 1));
  const glyphs = new Map();
  const glyphForCodePoint = (c) => { const id = map.get(c); if (!id) return null; if (!glyphs.has(id)) glyphs.set(id, { id, codePoints: [c], advanceWidth: advance(id) }); return glyphs.get(id); };
  const none = { id: 0, codePoints: [], advanceWidth: advance(0) };

  return {
    postscriptName: "LiberationSans", unitsPerEm: v.getUint16(head.at + 18), ascent: v.getInt16(hhea.at + 4), descent: v.getInt16(hhea.at + 6),
    italicAngle: post ? v.getInt32(post.at + 4) / 65536 : 0, xHeight: os2 ? v.getInt16(os2.at + 86) : 0, capHeight: os2 ? v.getInt16(os2.at + 88) : 0,
    bbox: { minX: v.getInt16(head.at + 36), minY: v.getInt16(head.at + 38), maxX: v.getInt16(head.at + 40), maxY: v.getInt16(head.at + 42) },
    "OS/2": { sFamilyClass: 0x0800 }, head: { macStyle: { italic: !!(v.getUint16(head.at + 44) & 2) } }, post: { isFixedPitch: false },
    characterSet: [...map.keys()], glyphForCodePoint,
    layout: (text) => ({ glyphs: Array.from(text, (c) => glyphForCodePoint(c.codePointAt(0)) ?? none) }),
    createSubset() {
      const list = [0], place = new Map([[0, 0]]);
      const include = (id) => { if (!place.has(id)) { place.set(id, list.length); list.push(id); } return place.get(id); };
      return { includeGlyph: (g) => include(typeof g === "number" ? g : g.id), encode: () => small(include, list) };
    },
  };

  /** A font with only these shapes, in this order. */
  function small(include, list) {
    const shapes = [];
    for (let i = 0; i < list.length; i++) { // grows while accents and base letters are found
      const s = Uint8Array.from(shape(list[i])), d = new DataView(s.buffer);
      if (s.length && d.getInt16(0) < 0) for (let p = 10, more = true; more;) {
        const flags = d.getUint16(p);
        d.setUint16(p + 2, include(d.getUint16(p + 2)));
        p += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 0x40 ? 4 : flags & 0x80 ? 8 : 0);
        more = !!(flags & 0x20);
      }
      shapes.push(s);
    }
    const n = list.length, at = new DataView(new ArrayBuffer((n + 1) * 4)), widths = new DataView(new ArrayBuffer(n * 4));
    const body = new Uint8Array(shapes.reduce((sum, s) => sum + ((s.length + 3) & ~3), 0));
    let p = 0;
    shapes.forEach((s, i) => { at.setUint32(i * 4, p); body.set(s, p); p += (s.length + 3) & ~3; widths.setUint16(i * 4, advance(list[i])); widths.setInt16(i * 4 + 2, bearing(list[i])); });
    at.setUint32(n * 4, p);
    const copy = (name) => bytes.slice(tables[name].at, tables[name].at + tables[name].size);
    const change = (name, put) => { const b = copy(name); put(new DataView(b.buffer)); return b; };
    const out = { glyf: body, head: change("head", (d) => { d.setUint32(8, 0); d.setInt16(50, 1); }), hhea: change("hhea", (d) => d.setUint16(34, n)), hmtx: new Uint8Array(widths.buffer), loca: new Uint8Array(at.buffer), maxp: change("maxp", (d) => d.setUint16(4, n)) };
    for (const k of ["cvt ", "fpgm", "prep"]) if (tables[k]) out[k] = copy(k);
    return pack(out);
  }
}

/** Tables as one font file. */
export function pack(tables) {
  const names = Object.keys(tables).sort(), n = names.length, power = 2 ** Math.floor(Math.log2(n));
  const file = new Uint8Array(12 + n * 16 + names.reduce((s, k) => s + ((tables[k].length + 3) & ~3), 0)), d = new DataView(file.buffer);
  d.setUint32(0, 0x00010000); d.setUint16(4, n); d.setUint16(6, power * 16); d.setUint16(8, Math.log2(power)); d.setUint16(10, (n - power) * 16);
  let p = 12 + n * 16, head = 0;
  const sum = (from, size) => { let s = 0; for (let i = 0; i < size; i += 4) s = (s + d.getUint32(from + i)) >>> 0; return s; };
  names.forEach((k, i) => {
    const size = tables[k].length, room = (size + 3) & ~3, e = 12 + i * 16;
    file.set(tables[k], p);
    [...k].forEach((c, j) => d.setUint8(e + j, c.charCodeAt(0)));
    d.setUint32(e + 4, sum(p, room)); d.setUint32(e + 8, p); d.setUint32(e + 12, size);
    if (k === "head") head = p;
    p += room;
  });
  d.setUint32(head + 8, (0xb1b0afba - sum(0, file.length)) >>> 0);
  return file;
}

export const fontFile = { create };
