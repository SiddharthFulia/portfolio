// Reads what a WebM or MKV file says about itself: only the head of the file.
const NAMES = { V_VP8: "VP8", V_VP9: "VP9", V_AV1: "AV1", "V_MPEG4/ISO/AVC": "H.264", "V_MPEGH/ISO/HEVC": "H.265 (HEVC)", A_OPUS: "Opus", A_VORBIS: "Vorbis", A_AAC: "AAC", "A_MPEG/L3": "MP3", A_AC3: "Dolby Digital", A_EAC3: "Dolby Digital Plus", A_FLAC: "FLAC", "A_PCM/INT/LIT": "PCM", A_DTS: "DTS", "S_TEXT/UTF8": "Subtitles", "S_TEXT/ASS": "Subtitles", "S_TEXT/WEBVTT": "Subtitles" };
const DIVE = new Set([0x18538067, 0x1549a966, 0x1654ae6b, 0xe0, 0xe1, 0x1a45dfa3]), CLUSTER = 0x1f43b675;
export async function readWebm(read, size) {
  const d = await read(0, Math.min(size, 3e6)), v = new DataView(d.buffer, d.byteOffset, d.byteLength);
  if (d.length < 8 || v.getUint32(0) !== 0x1a45dfa3) return null;
  const info = { tracks: [], brand: "webm", seconds: 0, created: null, tags: {}, fast: null };
  let scale = 1e6, ticks = 0;
  const uint = (a, n) => { let x = 0; for (let i = 0; i < n; i++) x = x * 256 + d[a + i]; return x; }, float = (a, n) => (n === 4 ? v.getFloat32(a) : n === 8 ? v.getFloat64(a) : 0), text = (a, n) => new TextDecoder().decode(d.subarray(a, a + n)).replace(/\0+$/, "");
  const walk = (from, to, t) => {
    for (let p = from; p < to;) {
      const n = Math.clz32(d[p]) - 23;
      if (n < 1 || n > 4) return false;
      const id = uint(p, n); p += n;
      const m = Math.clz32(d[p]) - 23;
      if (m < 1 || m > 8) return false;
      let long = d[p] & (0xff >> m), open = long === 0xff >> m;
      for (let i = 1; i < m; i++) { long = long * 256 + d[p + i]; open &&= d[p + i] === 255; }
      p += m;
      const end = open ? to : p + long;
      if (id === CLUSTER) return false;
      if (id === 0xae) { const x = {}; info.tracks.push(x); walk(p, Math.min(end, to), x); } else if (DIVE.has(id)) { if (walk(p, Math.min(end, to), t) === false && id === 0x18538067) return false; } else if (end <= d.length) {
        const say = { 0x4282: () => { info.brand = text(p, long); }, 0x2ad7b1: () => { scale = uint(p, long); }, 0x4489: () => { ticks = float(p, long); }, 0x7ba9: () => { info.tags.nam = text(p, long); }, 0x5741: () => { info.tags.too = text(p, long); }, 0x4461: () => { info.created = new Date(Date.UTC(2001, 0, 1) + Number(v.getBigInt64(p)) / 1e6); },
          0x83: () => { t.kind = { 1: "video", 2: "audio", 17: "text" }[d[p]] ?? "other"; }, 0x86: () => { const c = text(p, long); t.codec = NAMES[c] ?? c.replace(/^[VAS]_/, ""); }, 0x22b59c: () => { t.lang = text(p, long); }, 0x23e383: () => { t.fps = 1e9 / uint(p, long); }, 0xb0: () => { t.w = t.pw = uint(p, long); }, 0xba: () => { t.h = t.ph = uint(p, long); }, 0xb5: () => { t.rate = float(p, long); }, 0x9f: () => { t.channels = uint(p, long); } }[id];
        if (say && (t || ![0x83, 0x86, 0x22b59c, 0x23e383, 0xb0, 0xba, 0xb5, 0x9f].includes(id))) say();
      }
      p = end;
    }
    return true;
  };
  walk(0, d.length, null);
  info.seconds = (ticks * scale) / 1e9;
  info.tracks.forEach((t) => { if (t.kind === "audio") t.channels ??= 1; });
  return info;
}
