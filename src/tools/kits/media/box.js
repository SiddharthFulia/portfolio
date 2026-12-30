// Writes MP4 and M4A files from what the browser's own encoders give back, and
// reads what is in such a file.

const cat = (...l) => { const o = new Uint8Array(l.reduce((s, x) => s + x.length, 0)); let at = 0; for (const x of l) { o.set(x, at); at += x.length; } return o; };
const u8 = (...n) => Uint8Array.from(n), u16 = (...n) => cat(...n.map((v) => u8((v >> 8) & 255, v & 255))), u32 = (...n) => cat(...n.map((v) => u8((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255)));
const str = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0)), zeros = (n) => new Uint8Array(n);
const box = (type, ...body) => { const b = cat(...body); return cat(u32(b.length + 8), str(type), b); };
const full = (type, version, flags, ...body) => box(type, u8(version, (flags >> 16) & 255, (flags >> 8) & 255, flags & 255), ...body);
const MATRIX = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);
const runs = (l) => { const out = []; for (const v of l) if (out.at(-1)?.[1] === v) out.at(-1)[0] += 1; else out.push([1, v]); return out; };
const tag = (id, ...body) => { const b = cat(...body); return cat(u8(id, 0x80, 0x80, 0x80, b.length), b); };

function entryOf(t) {
  if (t.kind === "audio") {
    const config = t.config ?? u8((2 << 3) | (rateIndex(t.scale) >> 1), ((rateIndex(t.scale) & 1) << 7) | (t.channels << 3));
    return box("mp4a", zeros(6), u16(1), zeros(8), u16(t.channels, 16, 0, 0), u32(t.scale * 65536), full("esds", 0, 0, tag(3, u16(0), u8(0), tag(4, u8(0x40, 0x15), zeros(3), u32(t.bitrate ?? 0, t.bitrate ?? 0), tag(5, config)), tag(6, u8(2)))));
  }
  return box("avc1", zeros(6), u16(1), zeros(16), u16(t.w, t.h), u32(0x480000, 0x480000, 0), u16(1), zeros(32), u16(24, 0xffff), box("avcC", t.config));
}
const RATES = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000];
const rateIndex = (r) => Math.max(0, RATES.indexOf(r));

/** tracks: [{ kind: "audio", scale: rate, channels, config, samples: [Uint8Array], lengths: [ticks] } | { kind: "video", scale, w, h, config: avcC, samples, lengths, keys: [bool] }] */
export function mp4Of(tracks, brand = "isom") {
  // half a second of each track in turn, so that a player never has to jump
  const chunks = [];
  tracks.forEach((t, k) => { let from = 0, time = 0, start = 0; t.samples.forEach((_, i) => { time += t.lengths[i]; if (time - start >= t.scale / 2 || i === t.samples.length - 1) { chunks.push({ k, from, to: i + 1, at: start / t.scale }); from = i + 1; start = time; } }); });
  chunks.sort((a, b) => a.at - b.at || a.k - b.k);
  const head = box("ftyp", str(brand), u32(512), str("isomiso2mp41"), ...(brand === "M4A " ? [str("M4A ")] : [str("avc1")]));
  const long = (t) => t.lengths.reduce((a, b) => a + b, 0), most = Math.max(...tracks.map((t) => (long(t) * 1000) / t.scale));
  const moov = (offsets) => box("moov",
    full("mvhd", 0, 0, u32(0, 0, 1000, Math.round(most), 0x10000), u16(0x100, 0), zeros(8), MATRIX, zeros(24), u32(tracks.length + 1)),
    ...tracks.map((t, k) => {
      const mine = chunks.map((c, i) => [c, offsets[i]]).filter(([c]) => c.k === k), per = [];
      mine.forEach(([c], i) => { if (per.at(-1)?.[1] !== c.to - c.from) per.push([i + 1, c.to - c.from]); });
      const times = runs(t.lengths), keys = t.keys?.map((x, i) => (x ? i + 1 : 0)).filter(Boolean);
      return box("trak",
        full("tkhd", 0, 3, u32(0, 0, k + 1, 0, Math.round((long(t) * 1000) / t.scale), 0, 0), u16(0, 0, t.kind === "audio" ? 0x100 : 0, 0), MATRIX, u32((t.w ?? 0) * 65536, (t.h ?? 0) * 65536)),
        box("mdia", full("mdhd", 0, 0, u32(0, 0, t.scale, long(t)), u16(0x55c4, 0)), full("hdlr", 0, 0, u32(0), str(t.kind === "audio" ? "soun" : "vide"), zeros(12), str(t.kind === "audio" ? "Sound\0" : "Video\0")),
          box("minf", t.kind === "audio" ? full("smhd", 0, 0, u32(0)) : full("vmhd", 0, 1, zeros(8)), box("dinf", full("dref", 0, 0, u32(1), full("url ", 0, 1))),
            box("stbl", full("stsd", 0, 0, u32(1), entryOf(t)), full("stts", 0, 0, u32(times.length), ...times.map((r) => u32(...r))), full("stsc", 0, 0, u32(per.length), ...per.map(([i, c]) => u32(i, c, 1))),
              full("stsz", 0, 0, u32(0, t.samples.length), numbers(t.samples.map((s) => s.length))), full("stco", 0, 0, u32(mine.length), numbers(mine.map(([, o]) => o))), ...(keys && keys.length < t.samples.length ? [full("stss", 0, 0, u32(keys.length), numbers(keys))] : [])))));
    }));
  const size = moov(chunks.map(() => 0)).length;
  let at = head.length + size + 8;
  const offsets = chunks.map((c) => { const o = at; for (let i = c.from; i < c.to; i++) at += tracks[c.k].samples[i].length; return o; });
  return cat(head, moov(offsets), u32(at - head.length - size), str("mdat"), ...chunks.flatMap((c) => tracks[c.k].samples.slice(c.from, c.to)));
}
function numbers(l) { const v = new DataView(new ArrayBuffer(l.length * 4)); l.forEach((n, i) => v.setUint32(i * 4, n)); return new Uint8Array(v.buffer); }

// ── Reading ───────────────────────────────────────────────────
const HOLDS = new Set(["moov", "trak", "mdia", "minf", "stbl", "edts", "udta", "ilst", "mvex", "moof", "traf"]);
const CODECS = { avc1: "H.264", avc3: "H.264", hvc1: "H.265 (HEVC)", hev1: "H.265 (HEVC)", av01: "AV1", vp08: "VP8", vp09: "VP9", mp4v: "MPEG-4 Visual", apcn: "ProRes 422", apch: "ProRes 422 HQ", apcs: "ProRes 422 LT", apco: "ProRes 422 Proxy", ap4h: "ProRes 4444", jpeg: "Motion JPEG", mp4a: "AAC", Opus: "Opus", "ac-3": "Dolby Digital", "ec-3": "Dolby Digital Plus", alac: "Apple Lossless", fLaC: "FLAC", sowt: "PCM", twos: "PCM", lpcm: "PCM", samr: "AMR", ".mp3": "MP3" };
/** What an MP4, MOV or M4A says about itself. `read(from, to)` gives bytes of the file, so that a long film isn't loaded whole. */
export async function readMp4(read, size) {
  const info = { tracks: [], brand: "", seconds: 0, created: null, tags: {}, fast: null };
  const text = (d, a, n) => String.fromCharCode(...d.subarray(a, a + n)), dv = (d) => new DataView(d.buffer, d.byteOffset, d.byteLength);
  let at = 0, moov = null, media = false;
  while (at + 8 <= size) {
    const h = await read(at, Math.min(size, at + 16)), v = dv(h);
    let n = v.getUint32(0), head = 8;
    const type = text(h, 4, 4);
    if (at === 0 && !/^(ftyp|moov|mdat|wide|free|skip|pnot)$/.test(type)) return null;
    if (n === 1) { n = Number(v.getBigUint64(8)); head = 16; } else if (n === 0) n = size - at;
    if (n < head) break;
    if (type === "ftyp") info.brand = text(await read(at + head, at + head + 4), 0, 4).trim();
    if (type === "mdat") media = true;
    if (type === "moov") { moov = await read(at + head, Math.min(size, at + n)); info.fast = !media; break; }
    at += n;
  }
  if (!moov) return null;
  const walk = (d, visit) => { const v = dv(d); for (let p = 0; p + 8 <= d.length;) { let n = v.getUint32(p); const type = text(d, p + 4, 4); if (n === 0) n = d.length - p; if (n < 8) return; visit(type, d.subarray(p + 8, p + n)); p += n; } };
  const day = (v, d, long) => { const s = long ? Number(v.getBigUint64(4)) : v.getUint32(4); return s > 2082844800 ? new Date((s - 2082844800) * 1000) : null; };
  const dive = (d, t) => walk(d, (type, b) => {
    const v = b.length >= 8 ? dv(b) : null;
    if (type === "trak") { const x = {}; dive(b, x); info.tracks.push(x); return; }
    if (HOLDS.has(type)) { dive(b, t); return; }
    if (type === "meta") { dive(b.length > 8 && text(b, 4, 4) === "hdlr" ? b : b.subarray(4), t); return; }
    if (!v) return;
    if (type === "mvhd") { const long = b[0] === 1, scale = v.getUint32(long ? 20 : 12); info.seconds = (long ? Number(v.getBigUint64(24)) : v.getUint32(16)) / scale; info.created = day(v, b, long); }
    if (type === "tkhd" && t) { const o = b[0] === 1 ? 52 : 40, a = v.getInt32(o) / 65536, c = v.getInt32(o + 4) / 65536; t.turn = (Math.round((Math.atan2(c, a) * 180) / Math.PI) + 360) % 360; t.w = v.getUint32(b.length - 8) / 65536; t.h = v.getUint32(b.length - 4) / 65536; }
    if (type === "mdhd" && t) { const long = b[0] === 1; t.scale = v.getUint32(long ? 20 : 12); t.ticks = long ? Number(v.getBigUint64(24)) : v.getUint32(16); const l = v.getUint16(long ? 32 : 20); t.lang = [10, 5, 0].map((s) => String.fromCharCode(((l >> s) & 31) + 96)).join(""); }
    if (type === "hdlr" && t && !t.kind) t.kind = { vide: "video", soun: "audio", sbtl: "text", text: "text", subt: "text", tmcd: "time" }[text(b, 8, 4)] ?? "other";
    if (type === "stsd" && t) { const e = text(b, 12, 4); t.code = e; t.codec = CODECS[e] ?? e.trim(); if (t.kind === "video") { t.pw = v.getUint16(40); t.ph = v.getUint16(42); } if (t.kind === "audio" && b.length > 42) { t.channels = v.getUint16(32); t.rate = v.getUint32(40) / 65536; } }
    if (type === "stts" && t) { t.frames = 0; for (let i = 0, n = v.getUint32(4); i < n && 12 + i * 8 <= b.length - 4; i++) t.frames += v.getUint32(8 + i * 8); }
    if (type === "stsz" && t) { const same = v.getUint32(4), n = v.getUint32(8); t.bytes = same ? same * n : 0; if (!same) for (let i = 0; i < n && 16 + i * 4 <= b.length; i++) t.bytes += v.getUint32(12 + i * 4); }
    if (/^\xa9|^(aART|desc)$/.test(type)) { const say = b.length > 16 && text(b, 4, 4) === "data" ? b.subarray(16, v.getUint32(0)) : b.subarray(4); const s = new TextDecoder().decode(say).replace(/\0/g, "").trim(); if (s) info.tags[type.replace("\xa9", "")] = s.slice(0, 300); }
  });
  dive(moov, null);
  for (const t of info.tracks) { t.seconds = t.scale ? t.ticks / t.scale : 0; if (t.kind === "video" && t.seconds && t.frames > 1) t.fps = t.frames / t.seconds; if (t.bytes && t.seconds) t.bps = (t.bytes * 8) / t.seconds; }
  return info;
}
