// Pictures out of a film, all of them on one sheet, and what a film says about itself.
import { problem } from "../../problem.js";
import { baseName, sizeOf } from "../../parts/files.js";
import { canvas, toBlob } from "../../parts/pictures.js";
import { clockOf, lasting, partOf } from "./clock.js";
import { FILMS, checkStop, openFilm, readFilm } from "./film.js";

const KIND = { jpg: ["image/jpeg", 0.92], png: ["image/png"], webp: ["image/webp", 0.9] };
/** The times of the pictures: every so many seconds, or a number of them spread out evenly. */
export function timesOf({ how, every, count }, a, b) {
  if (how === "count") return Array.from({ length: count }, (_, i) => a + ((i + 0.5) * (b - a)) / count);
  const out = [];
  for (let i = 0; a + i * every < b - 0.001; i++) out.push(a + i * every);
  return out;
}
const stampOf = (t) => clockOf(t, 2, true).replaceAll(":", "-");
export const videoToPictures = {
  kind: "files", accept: FILMS, verb: "Take the pictures", title: "Drop a video here", note: "MP4, MOV or WebM",
  fields: [
    { id: "how", label: "Take", type: "choice", options: [["count", "A number"], ["every", "Every few seconds"]], wide: true },
    { id: "count", label: "Pictures", type: "slider", min: 1, max: 100, default: 12, when: (v) => v.how === "count" }, { id: "every", label: "One every", type: "slider", min: 0.1, max: 30, step: 0.1, unit: " s", default: 1, when: (v) => v.how === "every" },
    { id: "from", label: "Start", type: "text", placeholder: "0:00", default: "" }, { id: "to", label: "End", type: "text", placeholder: "The end", default: "" },
    { id: "type", label: "Save as", type: "choice", options: [["jpg", "JPG"], ["png", "PNG"], ["webp", "WebP"]] }, { id: "width", label: "Width", type: "choice", options: [["0", "As it is"], ["1280", "1280"], ["640", "640"]] },
  ],
  async run([file], v, { progress, signal }) {
    const [a, end] = partOf(v), f = await openFilm(file);
    try {
      const b = Math.min(end ?? f.seconds, f.seconds);
      if (a >= f.seconds) problem(`The film is only ${lasting(f.seconds)} long. Start earlier.`);
      const times = timesOf(v, a, b);
      if (times.length > 300) problem(`That would be ${times.length.toLocaleString("en-US")} pictures. Up to 300 work here: take one less often, or a shorter part.`);
      const w = Number(v.width) ? Math.min(Number(v.width), f.w) : f.w, h = Math.round((f.h * w) / f.w), c = canvas(w, h), x = c.getContext("2d"), [type, q] = KIND[v.type], out = [], digits = String(times.length).length;
      for (const [i, t] of times.entries()) { checkStop(signal); x.drawImage(await f.at(t), 0, 0, w, h); out.push({ blob: await toBlob(c, type, q), name: `${baseName(file.name)}-${String(i + 1).padStart(digits, "0")}-at-${stampOf(t)}.${v.type}`, note: `At ${clockOf(t, 1)}` }); progress((i + 1) / times.length); }
      return out;
    } finally { f.close(); }
  },
};

export const contactSheet = {
  kind: "files", accept: FILMS, verb: "Make the sheet", title: "Drop a video here", note: "MP4, MOV or WebM",
  fields: [
    { id: "cols", label: "Columns", type: "slider", min: 1, max: 10, default: 4 }, { id: "rows", label: "Rows", type: "slider", min: 1, max: 12, default: 4 }, { id: "wide", label: "Width of the sheet", type: "choice", options: [["1280", "1280"], ["1920", "1920"], ["3840", "3840"]], default: "1920", wide: true },
    { id: "times", label: "Time on every picture", type: "switch", default: true }, { id: "head", label: "Name, size and length above", type: "switch", default: true }, { id: "back", label: "Background", type: "color", default: "#111015" },
  ],
  async run([file], v, { progress, signal }) {
    const f = await openFilm(file);
    try {
      const W = Number(v.wide), gap = Math.round(W / 160), n = v.cols * v.rows, w = Math.floor((W - gap * (v.cols + 1)) / v.cols), h = Math.round((w * f.h) / f.w), k = W / 1920, top = v.head ? Math.round(96 * k) : 0, H = top + gap + v.rows * (h + gap);
      if (H > 16000) problem("That sheet would be too tall for a picture. Take fewer rows or more columns.");
      const back = /^#[0-9a-f]{6}$/i.test(v.back) ? v.back : "#111015", light = [1, 3, 5].reduce((s, i, j) => s + parseInt(back.slice(i, i + 2), 16) * [0.299, 0.587, 0.114][j], 0) > 140, c = canvas(W, H), x = c.getContext("2d");
      x.fillStyle = back; x.fillRect(0, 0, W, H);
      if (v.head) { const pad = gap * 2; x.fillStyle = light ? "#17161c" : "#f4f2ee"; x.textBaseline = "alphabetic"; x.font = `600 ${Math.round(34 * k)}px Inter, Arial, sans-serif`; let name = file.name; while (x.measureText(name).width > W - pad * 2 && name.length > 8) name = `${name.slice(0, -5)}…`; x.fillText(name, pad, 48 * k); x.globalAlpha = 0.75; x.font = `${Math.round(24 * k)}px Inter, Arial, sans-serif`; x.fillText(`${f.w} x ${f.h}   ${clockOf(f.seconds, 0)}   ${sizeOf(file.size)}`, pad, 84 * k); x.globalAlpha = 1; }
      for (const [i, t] of timesOf({ how: "count", count: n }, 0, f.seconds).entries()) {
        checkStop(signal);
        const X = gap + (i % v.cols) * (w + gap), Y = top + gap + Math.floor(i / v.cols) * (h + gap);
        x.drawImage(await f.at(t), X, Y, w, h);
        if (v.times) { const size = Math.max(12, Math.round(w / 16)), say = clockOf(t, f.seconds < 60 ? 1 : 0, f.seconds < 60); x.font = `600 ${size}px Inter, Arial, sans-serif`; const long = x.measureText(say).width; x.fillStyle = "rgb(0 0 0 / 0.66)"; x.fillRect(X + w - long - size, Y + h - size * 1.6, long + size, size * 1.6); x.fillStyle = "#fff"; x.fillText(say, X + w - long - size / 2, Y + h - size * 0.5); }
        progress((i + 1) / n);
      }
      return [{ blob: await toBlob(c, "image/jpeg", 0.92), name: `${baseName(file.name)}-sheet.jpg`, note: `${n} pictures, ${W} x ${H}` }];
    } finally { f.close(); }
  },
};

const mbit = (b) => (b >= 1e6 ? `${(b / 1e6).toFixed(b < 1e7 ? 2 : 1)} Mbit/s` : `${Math.round(b / 1000)} kbit/s`), gcd = (a, b) => (b ? gcd(b, a % b) : a);
const SHAPES = { "16:9": "16:9, wide", "9:16": "9:16, upright", "4:3": "4:3", "3:4": "3:4, upright", "1:1": "1:1, square", "4:5": "4:5, upright", "21:9": "21:9, cinema" };
export const shapeOf = (w, h) => { const g = gcd(w, h), exact = `${w / g}:${h / g}`; if (SHAPES[exact]) return SHAPES[exact]; const near = Object.keys(SHAPES).find((s) => { const [a, b] = s.split(":"); return Math.abs(w / h / (a / b) - 1) < 0.012; }); return near ? `about ${SHAPES[near]}` : `${(w / h).toFixed(2)}:1`; };
const BRANDS = { qt: "MOV (QuickTime)", "M4A": "M4A", webm: "WebM", matroska: "MKV (Matroska)", M4V: "M4V", "3gp4": "3GP", "3gp5": "3GP" };
const TAGS = { nam: "Title", ART: "Artist", alb: "Album", day: "Date", too: "Written by", swr: "Written by", mak: "Camera maker", mod: "Camera", cmt: "Comment", des: "Description", desc: "Description", xyz: "Place", gen: "Kind", wrt: "Composer", cpy: "Rights" };
const say = (n, d = 2) => n.toLocaleString("en-US", { maximumFractionDigits: d });
export const videoInfo = {
  kind: "files", accept: `${FILMS},audio/*,.m4a`, auto: true, title: "Drop a video here", note: "MP4, MOV, M4A, WebM and MKV say the most",
  async run([file]) {
    const info = await readFilm(file);
    let shown = null;
    try { const f = await openFilm(file); shown = { w: f.w, h: f.h, seconds: f.seconds }; f.close(); } catch { if (!info) problem(`"${file.name}" is not a film I can read. MP4, MOV, WebM and MKV work.`); }
    const film = info?.tracks.find((t) => t.kind === "video" && t.pw), sounds = info?.tracks.filter((t) => t.kind === "audio") ?? [], texts = info?.tracks.filter((t) => t.kind === "text") ?? [], seconds = info?.seconds || shown?.seconds || film?.seconds || 0, turned = film && [90, 270].includes(film.turn), w = film ? (turned ? film.ph : film.pw) : shown?.w, h = film ? (turned ? film.pw : film.ph) : shown?.h, rows = [];
    const add = (k, v, more) => { if (v) rows.push([k, String(v), more]); }, tongue = (t) => (t.lang && !["und", "```"].includes(t.lang) ? `, language ${t.lang}` : "");
    add("Kind of file", info ? BRANDS[info.brand] ?? "MP4" : file.type || "unknown"); add("Size", sizeOf(file.size), `${file.size.toLocaleString("en-US")} bytes`); add("Length", clockOf(seconds, 2), lasting(seconds)); if (seconds) add("Data in all", mbit((file.size * 8) / seconds));
    if (w) { add("Picture", `${w} x ${h}`, shapeOf(w, h)); if (film) { add("Picture codec", film.codec); if (film.fps) add("Pictures a second", say(film.fps, 3), film.frames ? `${film.frames.toLocaleString("en-US")} pictures` : undefined); if (film.bps) add("Data of the picture", mbit(film.bps)); if (film.turn) add("Turned by", `${film.turn}°`, "The camera was held another way. Old players show the film on its side."); } }
    sounds.forEach((t, i) => { const n = sounds.length > 1 ? ` ${i + 1}` : ""; add(`Sound${n}`, t.codec, `${say(t.rate ?? 0, 0)} Hz, ${{ 1: "mono", 2: "stereo", 6: "5.1", 8: "7.1" }[t.channels] ?? `${t.channels} channels`}${t.bps ? `, ${mbit(t.bps)}` : ""}${tongue(t)}`); });
    if (info && film && !sounds.length) add("Sound", "None"); if (texts.length) add("Subtitles", texts.length, texts.map((t) => t.lang ?? "").filter(Boolean).join(", "));
    if (info?.created) add("Made on", info.created.toISOString().slice(0, 16).replace("T", " "), "World time (UTC), as the camera says");
    for (const [k, name] of Object.entries(TAGS)) add(name, info?.tags[k]);
    if (info && info.fast !== null) add("Starts on the web", info.fast ? "At once" : "After loading", info.fast ? "The list of pictures is at the front of the file" : "The list of pictures is at the end. Converting it to MP4 puts it in front");
    const place = info?.tags.xyz;
    return { stats: [["Length", clockOf(seconds, 0)], ...(w ? [["Picture", `${w} x ${h}`]] : []), ...(film?.fps ? [["Pictures a second", say(film.fps)]] : []), ["Size", sizeOf(file.size)]], rows, note: place ? `This film says where it was recorded (${place}). Whoever gets the file can read that. "Convert a video" makes a copy without it.` : info ? (rows.length < 6 ? "The file says little about itself." : undefined) : "This kind of file keeps its details in a form I can't read, so only what the player knows is shown." };
  },
};
