// What a photo knows about itself: read, taken out and written. Plain bytes, no DOM.
import { join, jpgParts, kindOfPicture, pngChunk, pngChunks } from "./formats.js";

const ascii = (b, at = 0, n = b.length - at) => { let s = ""; for (let i = at; i < Math.min(b.length, at + n); i++) s += String.fromCharCode(b[i]); return s; };
const utf8 = (b) => new TextDecoder().decode(b);

// ── The little file inside: TIFF with its lists of tags ──
const SIZE = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];
function readIfd(t, v, le, at, base = {}) {
  if (!at || at + 2 > t.length) return base;
  const n = v.getUint16(at, le);
  for (let i = 0; i < n && at + 2 + (i + 1) * 12 <= t.length; i++) {
    const p = at + 2 + i * 12, tag = v.getUint16(p, le), type = v.getUint16(p + 2, le), count = v.getUint32(p + 4, le), size = (SIZE[type] ?? 0) * count;
    if (!size || size > t.length) continue;
    const o = size > 4 ? v.getUint32(p + 8, le) : p + 8;
    if (o + size > t.length) continue;
    const one = (k) => { const q = o + k * SIZE[type]; switch (type) { case 1: case 7: return t[q]; case 3: return v.getUint16(q, le); case 4: return v.getUint32(q, le); case 5: return v.getUint32(q, le) / (v.getUint32(q + 4, le) || NaN); case 6: return v.getInt8(q); case 8: return v.getInt16(q, le); case 9: return v.getInt32(q, le); case 10: return v.getInt32(q, le) / (v.getInt32(q + 4, le) || NaN); case 11: return v.getFloat32(q, le); default: return v.getFloat64(q, le); } };
    base[tag] = type === 2 ? utf8(t.subarray(o, o + count)).replace(/\0[\s\S]*$/, "").trim() : type === 7 ? t.subarray(o, o + count) : count === 1 ? one(0) : Array.from({ length: Math.min(count, 64) }, (_, k) => one(k));
  }
  return base;
}
export function readTiff(t) {
  const v = new DataView(t.buffer, t.byteOffset, t.byteLength), le = t[0] === 73;
  if (t.length < 8 || v.getUint16(2, le) !== 42) return null;
  const main = readIfd(t, v, le, v.getUint32(4, le));
  return { main, photo: readIfd(t, v, le, main[0x8769]), gps: readIfd(t, v, le, main[0x8825]) };
}

// ── Where it is in each kind of file ──
function find(b) {
  const kind = kindOfPicture(b), out = { kind, exif: null, xmp: "", texts: [], extra: [] };
  if (kind === "jpeg") for (const p of jpgParts(b).parts) {
    if (p.marker === 0xe1 && ascii(p.data, 0, 6) === "Exif\0\0") out.exif ??= p.data.subarray(6);
    else if (p.marker === 0xe1 && ascii(p.data, 0, 28) === "http://ns.adobe.com/xap/1.0/") out.xmp = utf8(p.data.subarray(29));
    else if (p.marker === 0xed) out.extra.push("Caption and keywords (IPTC)");
    else if (p.marker === 0xfe) out.texts.push(["Comment", utf8(p.data).trim()]);
    else if (p.marker === 0xe2 && ascii(p.data, 0, 11) === "ICC_PROFILE") out.icc = true;
  }
  if (kind === "png") for (const c of pngChunks(b)) {
    if (c.type === "eXIf") out.exif = c.data;
    if (c.type === "iCCP") out.icc = true;
    if (c.type === "tEXt") { const z = c.data.indexOf(0); out.texts.push([ascii(c.data, 0, z), Array.from(c.data.subarray(z + 1), (x) => String.fromCharCode(x)).join("")]); }
    if (c.type === "iTXt") { const z = c.data.indexOf(0), name = ascii(c.data, 0, z); let at = z + 3; for (let k = 0; k < 2; k++) at = c.data.indexOf(0, at) + 1; if (name === "XML:com.adobe.xmp") out.xmp = utf8(c.data.subarray(at)); else out.texts.push([name, c.data[z + 1] ? "(packed text)" : utf8(c.data.subarray(at))]); }
    if (c.type === "zTXt") out.texts.push([ascii(c.data, 0, c.data.indexOf(0)), "(packed text)"]);
    if (c.type === "tIME") out.texts.push(["Last changed", `${(c.data[0] << 8) | c.data[1]}-${String(c.data[2]).padStart(2, "0")}-${String(c.data[3]).padStart(2, "0")}`]);
  }
  if (kind === "webp") for (const c of riff(b)) { if (c.type === "EXIF") out.exif = ascii(c.data, 0, 6) === "Exif\0\0" ? c.data.subarray(6) : c.data; if (c.type === "XMP ") out.xmp = utf8(c.data); if (c.type === "ICCP") out.icc = true; }
  if (kind === "tiff") out.exif = b;
  if (kind === "heic" || kind === "avif") for (let i = 0; i + 14 < b.length; i++) if (b[i] === 69 && b[i + 1] === 120 && b[i + 2] === 105 && b[i + 3] === 102 && !b[i + 4] && !b[i + 5] && ["II*\0", "MM\0*"].includes(ascii(b, i + 6, 4))) { out.exif = b.subarray(i + 6, i + 6 + 200_000); break; }
  return out;
}
function riff(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), out = [];
  for (let at = 12; at + 8 <= b.length;) { const n = v.getUint32(at + 4, true); out.push({ type: ascii(b, at, 4), at, size: 8 + n + (n & 1), data: b.subarray(at + 8, at + 8 + n) }); at += 8 + n + (n & 1); }
  return out;
}

const ONE = { exposure: ["", "by hand", "automatic", "aperture chosen", "time chosen", "creative", "action", "portrait", "landscape"], meter: { 1: "average", 2: "centre", 3: "spot", 4: "several spots", 5: "pattern", 6: "part" }, turn: { 1: "upright", 2: "mirrored", 3: "upside down", 4: "mirrored, upside down", 5: "mirrored, lying", 6: "turned right", 7: "mirrored, lying", 8: "turned left" } };
const date = (s) => { const m = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):?(\d\d)?/.exec(s ?? ""); return m && m[1] !== "0000" ? `${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}${m[6] ? `:${m[6]}` : ""}` : null; };
const short = (n, d = 1) => String(Math.round(n * 10 ** d) / 10 ** d);
export function place(gps) {
  const part = (v, sign, minus) => { if (!Array.isArray(v) || !v.every(Number.isFinite)) return null; const d = v[0] + v[1] / 60 + (v[2] ?? 0) / 3600; return sign === minus ? -d : d; };
  const lat = part(gps?.[2], gps?.[1], "S"), lon = part(gps?.[4], gps?.[3], "W");
  return lat === null || lon === null || Math.abs(lat) > 90 || Math.abs(lon) > 180 || (!lat && !lon) ? null : { lat, lon, height: Number.isFinite(gps[6]) ? gps[6] * (gps[5] === 1 ? -1 : 1) : null, toward: Number.isFinite(gps[17]) ? gps[17] : null };
}
const xmpValue = (xmp, name) => (new RegExp(`${name}(?:="([^"]*)"|[^>]*>(?:\\s*<rdf:(?:Alt|Seq|Bag)>\\s*<rdf:li[^>]*>)?([^<]+)<)`).exec(xmp)?.slice(1).find(Boolean) ?? "").trim();

/** Everything a visitor may want to know: { kind, groups: [[title, [[name, value]]]], place, taken, turned }. */
export function readMeta(b) {
  const got = find(b), tiff = got.exif ? readTiff(got.exif) : null, m = tiff?.main ?? {}, p = tiff?.photo ?? {}, at = place(tiff?.gps);
  const code = p[0x9286], comment = code?.length > 8 ? (ascii(code, 0, 7) === "UNICODE" ? "" : utf8(code.subarray(8)).replace(/\0/g, "").trim()) : "";
  const camera = [["Camera", [m[0x10f], m[0x110]].filter(Boolean).reduce((a, s) => (a && s.toLowerCase().startsWith(a.toLowerCase().split(" ")[0]) ? s : `${a} ${s}`.trim()), "")], ["Lens", p[0xa434]], ["Serial number", p[0xa431] || ""], ["Software", m[0x131]]];
  const time = p[0x829a], shot = [["Shutter", time ? (time < 0.4 ? `1/${Math.round(1 / time)} s` : `${short(time)} s`) : ""], ["Aperture", p[0x829d] ? `f/${short(p[0x829d])}` : ""], ["ISO", Array.isArray(p[0x8827]) ? p[0x8827][0] : p[0x8827]], ["Focal length", p[0x920a] ? `${short(p[0x920a])} mm${p[0xa405] ? `, like ${p[0xa405]} mm on full frame` : ""}` : ""], ["Exposure", ONE.exposure[p[0x8822]]], ["Correction", p[0x9204] ? `${p[0x9204] > 0 ? "+" : ""}${short(p[0x9204], 2)} EV` : ""], ["Metering", ONE.meter[p[0x9207]]], ["Flash", p[0x9209] === undefined ? "" : p[0x9209] & 1 ? "fired" : "off"], ["Held", ONE.turn[m[0x112]]]];
  const taken = date(p[0x9003]) ?? date(p[0x9004]) ?? date(m[0x132]) ?? (xmpValue(got.xmp, "photoshop:DateCreated") || null);
  const when = [["Taken", taken], ["Time zone", p[0x9011]], ["Last changed", date(m[0x132]) !== taken ? date(m[0x132]) : ""]];
  const who = [["Made by", m[0x13b] || xmpValue(got.xmp, "dc:creator")], ["Copyright", m[0x8298] || xmpValue(got.xmp, "dc:rights")], ["Title", xmpValue(got.xmp, "dc:title")], ["Description", m[0x10e] || xmpValue(got.xmp, "dc:description")], ["Comment", comment], ["Edited with", xmpValue(got.xmp, "xmp:CreatorTool")], ...got.texts.map(([k, v]) => [k, v.slice(0, 1500)]), ...got.extra.map((e) => [e, "yes"])];
  const where = at ? [["Latitude", at.lat.toFixed(6)], ["Longitude", at.lon.toFixed(6)], ["Height", at.height === null ? "" : `${Math.round(at.height)} m`], ["Facing", at.toward === null ? "" : `${Math.round(at.toward)}°`]] : [];
  const groups = [["When", when], ["Where", where], ["Camera", camera], ["Settings", shot], ["Words in the file", who]].map(([t, l]) => [t, l.filter(([, v]) => v !== undefined && v !== null && v !== "" && !/NaN/.test(String(v))).map(([k, v]) => [k, String(v)])]).filter(([, l]) => l.length);
  return { kind: got.kind, groups, place: at, taken, turned: m[0x112] ?? 1, profile: !!got.icc, dpi: m[0x11a] && m[0x128] === 2 ? m[0x11a] : null, xmp: got.xmp };
}

// ── Taking it out ──
/** A tiny note with only the direction the camera was held in: without it the photo would lie on its side. */
const turnNote = (turn) => Uint8Array.from([0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, turn, 0, 0, 0, 0, 0, 0]);
const appOne = (tiff) => join([Uint8Array.from([0xff, 0xe1, (tiff.length + 8) >> 8, (tiff.length + 8) & 255, 69, 120, 105, 102, 0, 0]), tiff]);
/** The same picture without the words around it: { bytes, removed: [names] }, or null for a kind of file this can't do. */
export function stripMeta(b) {
  const kind = kindOfPicture(b), removed = [], drop = (n) => { if (!removed.includes(n)) removed.push(n); }, turn = readMeta(b).turned;
  if (kind === "jpeg") {
    const { parts, end } = jpgParts(b), keep = [];
    for (const p of parts) {
      const s = b.subarray(p.at, p.at + p.size), name = ascii(p.data, 0, 12);
      if (p.marker === 0xe1) { drop(name.startsWith("Exif") ? "Camera data (EXIF)" : name.startsWith("http://ns.ado") ? "Editing data (XMP)" : "Other notes"); continue; }
      if (p.marker === 0xfe) { drop("Comment"); continue; }
      if (p.marker === 0xed) { drop("Caption and keywords (IPTC)"); continue; }
      // needed for the picture itself: its header, colour profile and colour coding
      if (p.marker >= 0xe2 && p.marker <= 0xef && !(p.marker === 0xe2 && name.startsWith("ICC_PROFILE")) && p.marker !== 0xee) { drop(name.startsWith("MPF") ? "Second pictures (MPF)" : "Notes of the camera maker"); continue; }
      keep.push(s);
    }
    const jfif = keep[0]?.[1] === 0xe0 ? [keep.shift()] : [];
    // everything after the end of the picture goes too: phones hide films and depth maps there
    let stop = b.length; const last = endOfJpg(b, end); if (last && last < b.length - 1) { stop = last; if (b.length - last > 16) drop("Hidden data after the picture"); }
    return { bytes: join([b.subarray(0, 2), ...jfif, ...(turn > 1 ? [appOne(turnNote(turn))] : []), ...keep, b.subarray(end, stop)]), removed, turn };
  }
  if (kind === "png") {
    const NAMES = { eXIf: "Camera data (EXIF)", tEXt: "Words", zTXt: "Words", iTXt: "Words", tIME: "Date of the last change" };
    const list = pngChunks(b), tail = list.at(-1);
    const keep = list.filter((c) => { if (!NAMES[c.type]) return true; drop(NAMES[c.type]); return false; });
    if (tail && tail.at + tail.size < b.length) drop("Hidden data after the picture");
    const out = [b.subarray(0, 8)]; for (const c of keep) { out.push(b.subarray(c.at, c.at + c.size)); if (c.type === "IHDR" && turn > 1) out.push(pngChunk("eXIf", turnNote(turn))); }
    return { bytes: join(out), removed, turn };
  }
  if (kind === "webp") {
    const keep = riff(b).filter((c) => { if (c.type === "EXIF") { drop("Camera data (EXIF)"); return false; } if (c.type === "XMP ") { drop("Editing data (XMP)"); return false; } return true; });
    const body = join(keep.map((c) => { const s = b.slice(c.at, c.at + c.size); if (c.type === "VP8X") s[8] &= ~0x0c; return s; })), head = b.slice(0, 12); new DataView(head.buffer).setUint32(4, body.length + 4, true);
    return { bytes: join([head, body]), removed, turn: 1 };
  }
  return null;
}
function endOfJpg(b, from) {
  // walks over the scans: inside them FF is always followed by 00 or a restart mark
  let at = from;
  while (at < b.length - 1) {
    if (b[at] !== 0xff) { at++; continue; }
    const m = b[at + 1];
    if (m === 0xd9) return at + 2;
    if (m === 0 || m === 0xff || (m >= 0xd0 && m <= 0xd7)) { at += m === 0xff ? 1 : 2; continue; }
    at += 2 + ((b[at + 2] << 8) | b[at + 3]);
  }
  return null;
}

// ── Writing it ──
/** The entries of a list of tags as they are: [[tag, type, count, bytes]]. */
function rawIfd(t, v, le, at) {
  const out = []; if (!at || at + 2 > t.length) return out;
  for (let i = 0, n = v.getUint16(at, le); i < n && at + 2 + (i + 1) * 12 <= t.length; i++) {
    const p = at + 2 + i * 12, type = v.getUint16(p + 2, le), count = v.getUint32(p + 4, le), size = (SIZE[type] ?? 0) * count, o = size > 4 ? v.getUint32(p + 8, le) : p + 8;
    if (size && o + size <= t.length) out.push([v.getUint16(p, le), type, count, t.slice(o, o + size)]);
  }
  return out;
}
/** One entry from values: a text, whole numbers, or fractions as [over, under]. */
export function entry(tag, type, value, le = false) {
  if (type === 2) { const b = join([new TextEncoder().encode(value), new Uint8Array(1)]); return [tag, 2, b.length, b]; }
  const all = type === 5 ? (Array.isArray(value[0]) ? value : [value]) : [value].flat(), step = SIZE[type], b = new Uint8Array(all.length * step), v = new DataView(b.buffer);
  all.forEach((x, i) => { if (type === 5) { v.setUint32(i * 8, x[0], le); v.setUint32(i * 8 + 4, x[1], le); } else if (type === 3) v.setUint16(i * 2, x, le); else if (type === 4) v.setUint32(i * 4, x, le); else b[i] = x; });
  return [tag, type, all.length, b];
}
/** The little file from three lists of entries. */
export function buildTiff({ main = [], photo = [], gps = [] }, le = false) {
  const under = [[0x8769, photo], [0x8825, gps]].filter(([, l]) => l.length), first = [...main, ...under.map(([tag]) => [tag, 4, 1, new Uint8Array(4)])];
  const parts = [Uint8Array.from(le ? [73, 73, 42, 0, 8, 0, 0, 0] : [77, 77, 0, 42, 0, 0, 0, 8])]; let at = 8;
  const put = (list) => {
    const l = [...list].sort((a, b) => a[0] - b[0]), head = new Uint8Array(2 + l.length * 12 + 4), v = new DataView(head.buffer), tail = [], where = new Map(); let end = at + head.length; v.setUint16(0, l.length, le);
    l.forEach(([tag, type, count, bytes], i) => { const p = 2 + i * 12; where.set(tag, p + 8); v.setUint16(p, tag, le); v.setUint16(p + 2, type, le); v.setUint32(p + 4, count, le); if (bytes.length <= 4) head.set(bytes, p + 8); else { v.setUint32(p + 8, end, le); const even = bytes.length % 2 ? join([bytes, new Uint8Array(1)]) : bytes; tail.push(even); end += even.length; } });
    parts.push(head, ...tail); at = end; return { v, where };
  };
  const top = put(first); for (const [tag, list] of under) { top.v.setUint32(top.where.get(tag), at, le); put(list); }
  return join(parts);
}
/** Puts a little file into a JPG or PNG in place of the one that is there. */
export function withExif(b, tiff) {
  if (kindOfPicture(b) === "png") return join([b.subarray(0, 8), ...pngChunks(b).filter((c) => c.type !== "eXIf").flatMap((c) => { const s = b.subarray(c.at, c.at + c.size); return c.type === "IHDR" ? [s, pngChunk("eXIf", tiff)] : [s]; })]);
  const { parts, end } = jpgParts(b), keep = parts.filter((p) => !(p.marker === 0xe1 && ascii(p.data, 0, 6) === "Exif\0\0")).map((p) => b.subarray(p.at, p.at + p.size)), jfif = keep[0]?.[1] === 0xe0 ? [keep.shift()] : [];
  return join([b.subarray(0, 2), ...jfif, appOne(tiff), ...keep, b.subarray(end)]);
}
/**
 * A JPG or PNG with who made it, what it shows and when it was taken. An empty value takes the entry
 * out, undefined leaves it alone. What the camera wrote stays, except its private notes: they can't be moved.
 */
export function writeMeta(b, { artist, copyright, description, taken, noPlace }) {
  const kind = kindOfPicture(b); if (kind !== "jpeg" && kind !== "png") return null;
  const t = find(b).exif, v = t && new DataView(t.buffer, t.byteOffset, t.byteLength), le = !!t && t[0] === 73, ok = t?.length >= 8 && v.getUint16(2, le) === 42, main = ok ? rawIfd(t, v, le, v.getUint32(4, le)) : [], under = (tag) => { const e = main.find((m) => m[0] === tag); return e ? rawIfd(t, v, le, new DataView(e[3].buffer).getUint32(0, le)) : []; };
  const lists = { photo: under(0x8769).filter((e) => ![0x927c, 0xa005].includes(e[0])), gps: noPlace ? [] : under(0x8825), main: main.filter((e) => ![0x8769, 0x8825].includes(e[0])) };
  const set = (name, tag, text) => { if (text === undefined) return; lists[name] = lists[name].filter((e) => e[0] !== tag); if (text) lists[name].push(entry(tag, 2, text, le)); };
  set("main", 0x10e, description); set("main", 0x13b, artist); set("main", 0x8298, copyright);
  if (taken !== undefined) { const m = /^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)(?::(\d\d))?/.exec(taken), when = m ? `${m[1]}:${m[2]}:${m[3]} ${m[4]}:${m[5]}:${m[6] ?? "00"}` : ""; set("photo", 0x9003, when); set("photo", 0x9004, when); }
  return withExif(b, buildTiff(lists, le));
}
