// Taking letters out of the fonts of a PDF. Many programs put only the letters
// into a font that a document uses, in the order in which they come. The font
// of a page that stays would then still spell the first words of a page that
// was blacked out. After this it only knows the letters that are still used:
// its tables, names, widths and shapes for all others are gone.
import { pack } from "./fontFile.js";

const u16 = (b, p) => (b[p] << 8) | b[p + 1], u32 = (b, p) => ((b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3]) >>> 0;
const hex = (n, wide) => n.toString(16).padStart(wide, "0");
const latin = (b) => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return s; };

/** Which letters each code stands for: { "0041": "0041" } both in hex. */
function tableOf(text) {
  const map = new Map();
  for (const [, block] of text.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) for (const [, a, b] of block.matchAll(/<([^>]*)>\s*<([^>]*)>/g)) map.set(a.replace(/\s/g, "").toLowerCase(), b.replace(/\s/g, ""));
  for (const [, block] of text.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) for (const [, a, z, list, first] of block.matchAll(/<([^>]*)>\s*<([^>]*)>\s*(?:\[([^\]]*)\]|<([^>]*)>)/g)) {
    const from = parseInt(a, 16), wide = a.replace(/\s/g, "").length, n = Math.min(parseInt(z, 16) - from, 65535), many = list?.match(/<([^>]*)>/g)?.map((s) => s.slice(1, -1).replace(/\s/g, "")), start = first?.replace(/\s/g, "");
    for (let i = 0; i <= n; i++) { const to = many ? many[i] : start.slice(0, -4) + hex((parseInt(start.slice(-4), 16) + i) & 0xffff, Math.min(4, start.length)); if (to) map.set(hex(from + i, wide), to); }
  }
  return map;
}
function writeTable(map, wide) {
  const lines = [...map].map(([a, b]) => `<${a}> <${b}>`), blocks = [];
  for (let i = 0; i < lines.length; i += 100) blocks.push(`${lines.slice(i, i + 100).length} beginbfchar\n${lines.slice(i, i + 100).join("\n")}\nendbfchar`);
  return `/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<${"0".repeat(wide)}> <${"f".repeat(wide)}>\nendcodespacerange\n${blocks.join("\n")}\nendcmap\nCMapName currentdict /CMap defineresource pop\nend\nend`;
}

// ── TrueType ─────────────────────────────────────────────────────────
function sfnt(b) {
  const t = {};
  for (let i = 0; i < u16(b, 4); i++) { const p = 12 + i * 16; t[latin(b.subarray(p, p + 4))] = b.slice(u32(b, p + 8), u32(b, p + 8) + u32(b, p + 12)); }
  return t;
}
/** The parts of a cmap: [{ platform, encoding, map }]. null when one can't be read. */
function readCmap(c) {
  const out = [];
  for (let i = 0; i < u16(c, 2); i++) {
    const e = 4 + i * 8, p = u32(c, e + 4), format = u16(c, p), map = new Map();
    if (format === 0) for (let k = 0; k < 256; k++) { if (c[p + 6 + k]) map.set(k, c[p + 6 + k]); }
    else if (format === 6) for (let k = 0; k < u16(c, p + 8); k++) { const g = u16(c, p + 10 + k * 2); if (g) map.set(u16(c, p + 6) + k, g); }
    else if (format === 12) for (let k = 0; k < u32(c, p + 12); k++) { const q = p + 16 + k * 12, a = u32(c, q), z = Math.min(u32(c, q + 4), a + 65535); for (let x = a; x <= z; x++) map.set(x, u32(c, q + 8) + x - a); }
    else if (format === 4) {
      const n = u16(c, p + 6), ends = p + 14, starts = ends + n + 2, deltas = starts + n, ranges = deltas + n;
      for (let k = 0; k < n; k += 2) {
        const a = u16(c, starts + k), z = u16(c, ends + k), delta = u16(c, deltas + k), range = u16(c, ranges + k);
        for (let x = a; x <= z && x < 0xffff; x++) { let g = x; if (range && range !== 0xffff) { g = u16(c, ranges + k + range + (x - a) * 2); if (!g) continue; } g = (g + delta) & 0xffff; if (g) map.set(x, g); }
      }
    } else return null;
    out.push({ platform: u16(c, e), encoding: u16(c, e + 2), map });
  }
  return out;
}
function writeCmap(parts) {
  const bodies = parts.map(({ map }) => {
    const list = [...map].sort((a, b) => a[0] - b[0]);
    if (list.some(([x]) => x > 0xffff)) { const b = new Uint8Array(16 + list.length * 12), d = new DataView(b.buffer); d.setUint16(0, 12); d.setUint32(4, b.length); d.setUint32(12, list.length); list.forEach(([x, g], i) => { d.setUint32(16 + i * 12, x); d.setUint32(20 + i * 12, x); d.setUint32(24 + i * 12, g); }); return b; }
    if (list.every(([x, g]) => x < 256 && g < 256)) { const b = new Uint8Array(262), d = new DataView(b.buffer); d.setUint16(2, 262); list.forEach(([x, g]) => { b[6 + x] = g; }); return b; }
    // each letter is a stretch of its own
    const n = list.length + 1, b = new Uint8Array(16 + n * 8), d = new DataView(b.buffer), power = 2 ** Math.floor(Math.log2(n));
    [4, b.length, 0, n * 2, power * 2, Math.log2(power), (n - power) * 2].forEach((v, i) => d.setUint16(i * 2, v));
    [...list, [0xffff, 0]].forEach(([x, g], i) => { d.setUint16(14 + i * 2, x); d.setUint16(16 + (n + i) * 2, x); d.setUint16(16 + (2 * n + i) * 2, (g - x) & 0xffff); });
    return b;
  });
  const out = new Uint8Array(4 + parts.length * 8 + bodies.reduce((n, b) => n + b.length, 0)), d = new DataView(out.buffer);
  d.setUint16(2, parts.length);
  let at = 4 + parts.length * 8;
  parts.forEach((p, i) => { d.setUint16(4 + i * 8, p.platform); d.setUint16(6 + i * 8, p.encoding); d.setUint32(8 + i * 8, at); out.set(bodies[i], at); at += bodies[i].length; });
  return out;
}
/** The font with only some of its shapes; their numbers stay as they are. */
function fewerShapes(t, keep) {
  const long = u16(t.head, 50) === 1, n = u16(t.maxp, 4), at = (g) => (long ? u32(t.loca, g * 4) : u16(t.loca, g * 2) * 2), shape = (g) => t.glyf.subarray(at(g), at(g + 1));
  const all = new Set([0, ...keep]);
  for (const g of all) { // letters made of other letters
    if (g >= n) { all.delete(g); continue; }
    const s = shape(g);
    if (s.length < 10 || s[0] < 128) continue;
    for (let p = 10, more = true; more;) { const flags = u16(s, p); all.add(u16(s, p + 2)); p += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 0x40 ? 4 : flags & 0x80 ? 8 : 0); more = !!(flags & 0x20) && p < s.length; }
  }
  const parts = [], loca = new DataView(new ArrayBuffer((n + 1) * 4)), wide = u16(t.hhea, 34), hmtx = t.hmtx.slice();
  let p = 0;
  for (let g = 0; g < n; g++) {
    loca.setUint32(g * 4, p);
    if (all.has(g)) { const s = shape(g); parts.push([p, s]); p += (s.length + 3) & ~3; }
    else if (g < wide - 1) hmtx.fill(0, g * 4, g * 4 + 4); // the last width counts for all after it
    else if (g >= wide) hmtx.fill(0, wide * 4 + (g - wide) * 2, wide * 4 + (g - wide) * 2 + 2);
  }
  loca.setUint32(n * 4, p);
  const glyf = new Uint8Array(p), head = t.head.slice(), maps = t.cmap && readCmap(t.cmap);
  parts.forEach(([q, s]) => glyf.set(s, q));
  new DataView(head.buffer).setUint32(8, 0); new DataView(head.buffer).setInt16(50, 1);
  const out = { head, hmtx, loca: new Uint8Array(loca.buffer), glyf };
  for (const k of ["OS/2", "cvt ", "fpgm", "prep", "hhea", "maxp", "gasp"]) if (t[k]) out[k] = t[k];
  if (maps) out.cmap = writeCmap(maps.map((m) => ({ ...m, map: new Map([...m.map].filter(([, g]) => all.has(g))) })));
  if (t.post) { out.post = t.post.slice(0, 32); new DataView(out.post.buffer).setUint32(0, 0x00030000); } // without names
  return pack(out);
}

// ── CFF, the letters of PostScript fonts ─────────────────────────────
function cffIndex(b, p) {
  const n = u16(b, p);
  if (!n) return { list: [], end: p + 2 };
  const size = b[p + 2], off = (i) => { let v = 0; for (let k = 0; k < size; k++) v = v * 256 + b[p + 3 + i * size + k]; return v; }, base = p + 2 + (n + 1) * size;
  return { list: Array.from({ length: n }, (_, i) => [base + off(i), base + off(i + 1)]), end: base + off(n) };
}
function cffDict(b, [p, end]) {
  const out = {};
  for (let args = []; p < end;) {
    const v = b[p];
    if (v <= 21) { const key = v === 12 ? 1200 + b[p + 1] : v; out[key] = args; args = []; p += v === 12 ? 2 : 1; }
    else if (v === 28) { args.push((u16(b, p + 1) << 16) >> 16); p += 3; } else if (v === 29) { args.push(u32(b, p + 1) | 0); p += 5; }
    else if (v === 30) { p += 1; while (p < end && (b[p] & 15) !== 15 && b[p] >> 4 !== 15) p += 1; p += 1; args.push(0); }
    else if (v < 247) { args.push(v - 139); p += 1; } else if (v < 251) { args.push((v - 247) * 256 + b[p + 1] + 108); p += 2; } else { args.push(-(v - 251) * 256 - b[p + 1] - 108); p += 2; }
  }
  return out;
}
/** Empties the shapes that keep() does not want, where they stand. keep({ shape, cid, name, codes }) */
function fewerCff(b, keep) {
  b = b.slice();
  const top = cffIndex(b, cffIndex(b, b[2]).end), strings = cffIndex(b, top.end), d = cffDict(b, top.list[0]), shapes = cffIndex(b, d[17][0]).list, n = shapes.length, cid = 1230 in d, ids = [0], places = [];
  const c = d[15]?.[0] ?? 0, format = b[c];
  if (c > 2) {
    if (format === 0) for (let g = 1; g < n; g++) { places[g] = c + 1 + (g - 1) * 2; ids.push(u16(b, places[g])); }
    else for (let p = c + 1; ids.length < n && p < b.length;) { const first = u16(b, p), left = format === 1 ? b[p + 2] : u16(b, p + 2); for (let i = 0; i <= left; i++) ids.push(first + i); p += format === 1 ? 3 : 4; }
  } else for (let g = 1; g < n; g++) ids.push(g);
  const codes = new Map(), e = d[16]?.[0] ?? 0;
  if (!cid && e > 1) {
    const kind = b[e] & 127, put = (g, code) => codes.set(g, [...(codes.get(g) ?? []), code]);
    if (kind === 0) for (let i = 0; i < b[e + 1]; i++) put(i + 1, b[e + 2 + i]); else for (let i = 0, g = 1; i < b[e + 1]; i++) for (let k = 0; k <= b[e + 3 + i * 2]; k++) put(g++, b[e + 2 + i * 2] + k);
  }
  const nameOf = (id) => (id >= 391 ? (strings.list[id - 391] ? latin(b.subarray(...strings.list[id - 391])) : "") : id >= 1 && id <= 95 ? STANDARD[id] ?? String.fromCharCode(id + 31) : `#${id}`);
  const gone = new Set();
  for (let g = 1; g < n; g++) if (!keep({ shape: g, cid: cid ? ids[g] : g, name: cid ? null : nameOf(ids[g]), codes: codes.get(g) ?? [], built: codes.size > 0 })) { b.fill(14, ...shapes[g]); if (places[g]) { gone.add(ids[g]); b[places[g]] = b[places[g] + 1] = 0; } }
  if (!cid) for (const id of gone) if (id >= 391 && strings.list[id - 391]) b.fill(120, ...strings.list[id - 391]); // names of its own
  return b;
}
const DIGITS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
// the names of the first 95 letters, where the name is not the letter itself
const STANDARD = Object.fromEntries("space exclam quotedbl numbersign dollar percent ampersand quoteright parenleft parenright asterisk plus comma hyphen period slash zero one two three four five six seven eight nine colon semicolon less equal greater question at".split(" ").map((s, i) => [i + 1, s]).concat("bracketleft backslash bracketright asciicircum underscore quoteleft".split(" ").map((s, i) => [i + 60, s]), "braceleft bar braceright asciitilde".split(" ").map((s, i) => [i + 92, s])));
const ACCENTS = { "\u0300": "grave", "\u0301": "acute", "\u0302": "circumflex", "\u0303": "tilde", "\u0304": "macron", "\u0306": "breve", "\u0307": "dotaccent", "\u0308": "dieresis", "\u030a": "ring", "\u0327": "cedilla", "\u030b": "hungarumlaut", "\u0328": "ogonek", "\u030c": "caron" };

const ALSO = { "\u2018": "quoteleft", "\u2019": "quoteright", "\u00ad": "hyphen", "\u2010": "hyphen", "\u2011": "hyphen", "\u00a0": "space" };
/** The names a letter may have in a font, with those of the parts it is made of. */
function namesOf(ch) {
  const out = [];
  for (const c of [ch, ...ch.normalize("NFD")]) { const x = c.codePointAt(0); out.push(c, `uni${hex(x, 4).toUpperCase()}`, ACCENTS[c] ?? ""); if (x >= 48 && x <= 57) out.push(DIGITS[x - 48]); if (x >= 32 && x <= 126) out.push(STANDARD[x - 31] ?? c); if (ALSO[c]) out.push(ALSO[c]); }
  return out;
}

/**
 * uses: Map(font as a PDFDict -> texts it shows, each as a string of bytes).
 * Gives back the fonts that could not be cleaned (by their dictionary).
 */
export async function lessFonts(doc, uses) {
  const lib = await import("@cantoo/pdf-lib"), { PDFName, PDFDict, PDFArray, PDFNumber, PDFRawStream, PDFStream, decodePDFRawStream } = lib;
  const c = doc.context, N = (s) => PDFName.of(s), files = new Map(), bad = new Set();
  const bytesOf = (s) => (s instanceof PDFRawStream ? decodePDFRawStream(s).decode() : s.getUnencodedContents());
  const num = (o) => (o instanceof PDFNumber ? o.asNumber() : 0);

  for (const [f, texts] of uses) {
    const type = f.lookup(N("Subtype"))?.decodeText?.(), whole = type === "Type0", wide = whole ? 2 : 1, codes = new Set();
    const enc = f.lookup(N("Encoding"));
    for (const t of texts) for (let i = 0; i + wide <= t.length; i += wide) codes.add(whole ? (t.charCodeAt(i) << 8) | t.charCodeAt(i + 1) : t.charCodeAt(i));
    // a list of codes that is not simply the number of the shape: the names say nothing about their order then
    if (whole && !/^Identity-[HV]$/.test(enc?.decodeText?.() ?? "")) { if (enc instanceof PDFStream) bad.add(f); continue; }
    const letters = new Map(), table = f.lookup(N("ToUnicode"));
    if (table instanceof PDFStream) {
      const all = tableOf(latin(bytesOf(table))), few = new Map();
      for (const [k, v] of all) if (codes.has(parseInt(k, 16))) { few.set(k, v); const s = String.fromCharCode(...(v.match(/.{4}/g) ?? []).map((h) => parseInt(h, 16))); letters.set(parseInt(k, 16), s); }
      f.set(N("ToUnicode"), c.register(c.flateStream(writeTable(few, wide * 2))));
    }
    const names = new Map();
    if (!whole) {
      const first = num(f.lookup(N("FirstChar"))), widths = f.lookup(N("Widths"));
      if (widths instanceof PDFArray) f.set(N("Widths"), c.obj(widths.asArray().map((w, i) => (codes.has(first + i) ? num(c.lookup(w)) : 0))));
      const diff = enc instanceof PDFDict && enc.lookup(N("Differences"));
      if (diff instanceof PDFArray) {
        const list = []; let at = 0, last = -2;
        for (const o of diff.asArray().map((x) => c.lookup(x))) { if (o instanceof PDFNumber) { at = o.asNumber(); continue; } if (codes.has(at)) { if (last !== at - 1) list.push(at); list.push(o); last = at; names.set(at, o.decodeText()); } at += 1; }
        const copy = c.obj({}); for (const [k, v] of enc.entries()) copy.set(k, v);
        copy.set(N("Differences"), c.obj(list)); f.set(N("Encoding"), copy);
      }
      if (type === "Type3") {
        const draw = f.lookup(N("CharProcs")), few = c.obj({}), stay = new Set(names.values());
        if (draw instanceof PDFDict && diff) { for (const [k, v] of draw.entries()) if (stay.has(k.decodeText())) few.set(k, v); f.set(N("CharProcs"), few); }
        continue;
      }
    }
    const kid = whole ? f.lookup(N("DescendantFonts"))?.lookup?.(0) : f, look = kid?.lookup?.(N("FontDescriptor"));
    if (whole && kid instanceof PDFDict) {
      const w = kid.lookup(N("W")), few = [], list = w instanceof PDFArray ? w.asArray().map((x) => c.lookup(x)) : [];
      for (let i = 0; i < list.length;) {
        const a = num(list[i]);
        if (list[i + 1] instanceof PDFArray) { list[i + 1].asArray().forEach((x, k) => codes.has(a + k) && few.push(a + k, [num(c.lookup(x))])); i += 2; }
        else { for (const g of codes) if (g >= a && g <= num(list[i + 1])) few.push(g, [num(list[i + 2])]); i += 3; }
      }
      if (list.length) kid.set(N("W"), c.obj(few));
    }
    if (!(look instanceof PDFDict)) continue;
    look.delete(N("CharSet")); look.delete(N("CIDSet"));
    const key = ["FontFile2", "FontFile3"].find((k) => look.lookup(N(k)) instanceof PDFStream);
    if (!key) continue;
    // several fonts can share one file: it has to keep the letters of all of them
    const stream = look.lookup(N(key)), job = files.get(stream) ?? { looks: [], fonts: [] };
    files.set(stream, job); job.looks.push([look, key]); job.fonts.push({ f, kid, whole, codes, letters, names, enc });
  }

  for (const [stream, { looks, fonts }] of files) {
    try {
      let b = bytesOf(stream), out;
      const kind = u32(b, 0), t = kind === 0x00010000 || kind === 0x74727565 || kind === 0x4f54544f ? sfnt(b) : null;
      if (t?.glyf) {
        const keep = new Set(), maps = t.cmap ? readCmap(t.cmap) : [];
        for (const { f, kid, whole, codes, letters, names, enc } of fonts) {
          const to = whole && kid.lookup(N("CIDToGIDMap")), list = to instanceof PDFStream ? bytesOf(to) : null;
          if (whole) {
            for (const g of codes) keep.add(list ? u16(list, g * 2) || 0 : g);
            if (list) { const few = new Uint8Array((Math.max(0, ...codes) + 1) * 2); for (const g of codes) if (g * 2 + 1 < list.length) { few[g * 2] = list[g * 2]; few[g * 2 + 1] = list[g * 2 + 1]; } kid.set(N("CIDToGIDMap"), c.register(c.flateStream(few))); }
            continue;
          }
          if (!maps) throw new Error("its table can't be read");
          for (const code of codes) {
            const one = new Uint8Array([code]), said = names.get(code), ways = [code, 0xf000 + code, 0xf100 + code, 0xf200 + code, new TextDecoder("windows-1252").decode(one).charCodeAt(0), new TextDecoder("macintosh").decode(one).charCodeAt(0), ...[...(letters.get(code) ?? "")].map((s) => s.codePointAt(0))];
            if (said) { const m = /^(?:uni|u)([0-9A-F]{4,6})$/.exec(said); if (said.length === 1) ways.push(said.charCodeAt(0)); else if (m) ways.push(parseInt(m[1], 16)); }
            let hit = false;
            for (const { map } of maps) for (const w of ways) if (map.has(w)) { keep.add(map.get(w)); hit = true; }
            if (!hit && enc && said && !/^(\.notdef|space)$/.test(said)) throw new Error(`${f.lookup(N("BaseFont"))}: no shape for ${said}`);
          }
        }
        out = fewerShapes(t, keep);
      } else {
        const cff = t ? t["CFF "] : b;
        if (!cff || cff[0] !== 1) throw new Error("not a font that can be read");
        const cids = new Set(), wanted = new Set(), used = new Set();
        let named = false;
        for (const { whole, codes, letters, names, enc } of fonts) {
          if (whole) { codes.forEach((g) => cids.add(g)); continue; }
          codes.forEach((g) => used.add(g)); if (enc) named = true;
          for (const code of codes) { if (names.has(code)) wanted.add(names.get(code)); else for (const how of ["windows-1252", "macintosh"]) namesOf(new TextDecoder(how).decode(new Uint8Array([code]))).forEach((s) => wanted.add(s)); for (const ch of letters.get(code) ?? "") namesOf(ch).forEach((s) => wanted.add(s)); for (const ch of names.get(code)?.length === 1 ? names.get(code) : "") namesOf(ch).forEach((s) => wanted.add(s)); }
        }
        const less = fewerCff(cff, ({ cid, name, codes, built }) => (name === null || !used.size ? cids.has(cid) : cids.has(cid) || wanted.has(name) || codes.some((x) => used.has(x)) || (name[0] === "#" && (named || !built))));
        if (t) { const at = latin(b.subarray(0, 12 + u16(b, 4) * 16)).indexOf("CFF "); b = b.slice(); b.set(less, u32(b, at + 8)); out = b; } else out = less;
      }
      const next = c.flateStream(out), old = stream.dict.lookup(N("Subtype"));
      if (old) next.dict.set(N("Subtype"), old); if (t?.glyf) next.dict.set(N("Length1"), c.obj(out.length));
      const ref = c.register(next);
      for (const [look, key] of looks) look.set(N(key), ref);
    } catch (e) { console.warn(e); fonts.forEach(({ f }) => bad.add(f)); }
  }
  return bad;
}
