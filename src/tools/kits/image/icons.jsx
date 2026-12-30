// Icons for websites and apps, in every size they are asked for.
import { useEffect, useState } from "react";
import { zipSync } from "fflate";
import { TextOut } from "../../parts/Answer";
import { canvas, toBlob } from "../../parts/pictures";
import { problem } from "../../problem";
import { writeIco } from "./formats";
import { FONTS, cover, drawn, fontOf, pixelsOf, ready } from "./lib";
import { Shown } from "./parts";
import { studio } from "./Studio";

const enc = new TextEncoder(), png = async (c) => new Uint8Array(await (await toBlob(c)).arrayBuffer());
export const zipped = (files) => new Blob([zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, typeof v === "string" ? enc.encode(v) : [v, { level: 0 }]])))], { type: "application/zip" });

const outline = (x, s, shape) => { x.beginPath(); if (shape === "circle") x.arc(s / 2, s / 2, s / 2, 0, 7); else if (shape === "round") x.roundRect(0, 0, s, s, s * 0.225); else x.rect(0, 0, s, s); };
/** One icon. `full`: the background fills the whole square, because the device cuts the shape itself. `safe`: more room around, for round masks. */
export async function iconOf(pic, v, size, { full = false, safe = 1 } = {}) {
  const c = canvas(size, size), x = c.getContext("2d"), room = (1 - (2 * v.pad) / 100) * safe; x.save(); outline(x, size, full ? "square" : v.shape); x.clip();
  if (v.fill || full) { x.fillStyle = v.back; x.fillRect(0, 0, size, size); }
  if (v.from === "letters") {
    const words = v.words.trim() || "A", font = (px) => `${v.bold ? 700 : 400} ${px}px ${fontOf(v.font)}`; await ready(font(40)); let px = size * room; x.font = font(px); const m = x.measureText(words), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, k = Math.min((size * room * 0.86) / Math.max(w, 1), (size * room * 0.7) / Math.max(h, 1)); px *= k; x.font = font(px);
    const n = x.measureText(words); x.fillStyle = v.color; x.fillText(words, size / 2 - (n.actualBoundingBoxRight - n.actualBoundingBoxLeft) / 2, size / 2 + (n.actualBoundingBoxAscent - n.actualBoundingBoxDescent) / 2);
  } else {
    const box = size * room, k = Math.min(box / pic.width, box / pic.height);
    if (v.fit === "cut") cover(x, drawn(pic, ...(pic.width > pic.height ? [(box * pic.width) / pic.height, box] : [box, (box * pic.height) / pic.width])), (size - box) / 2, (size - box) / 2, box, box); else { const w = Math.max(1, Math.round(pic.width * k)), h = Math.max(1, Math.round(pic.height * k)); x.drawImage(drawn(pic, w, h), Math.round((size - w) / 2), Math.round((size - h) / 2)); }
  }
  x.restore(); return c;
}
const base = (pad, extra = []) => [
  { id: "from", label: "Made from", type: "choice", options: [["letters", "Letters"], ["picture", "A picture"]], wide: true },
  { id: "words", label: "One to three letters", type: "text", default: "S", when: (v) => v.from === "letters" }, { id: "font", label: "Letters", type: "choice", options: FONTS.map(([k, n]) => [k, n]), when: (v) => v.from === "letters" }, { id: "color", label: "Colour of the letters", type: "color", default: "#1a1206", when: (v) => v.from === "letters" }, { id: "bold", label: "Bold", type: "switch", default: true, when: (v) => v.from === "letters" },
  { id: "fit", label: "When it is not square", type: "choice", options: [["cut", "Cut off"], ["all", "Show all of it"]], when: (v) => v.from === "picture" }, ...extra, { id: "back", label: "Background", type: "color", default: "#f6b23c", when: (v) => v.fill !== false }, { id: "pad", label: "Space around", type: "slider", min: 0, max: 40, default: pad, unit: "%" },
];
/** What suits somebody's own picture: a photo fills the icon and its own edge goes on around it; a logo with see-through parts stands on nothing, or on white where a phone wants a full square. */
function suits(small) {
  const { data, width: w, height: h } = pixelsOf(small), rim = [0, 0, 0]; let clear = 0, sum = 0, n = 0, m = 0;
  for (let i = 0; i < data.length; i += 4) { if (data[i + 3] < 128) clear++; else { sum += 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2]; n++; } }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x += y && y < h - 1 ? Math.max(1, w - 1) : 1) { m++; for (let k = 0; k < 3; k++) rim[k] += data[(y * w + x) * 4 + k]; }
  return clear < data.length / 400 ? { pad: 0, back: `#${rim.map((s) => Math.round(s / m).toString(16).padStart(2, "0")).join("")}` } : { fill: false, back: sum / Math.max(1, n) > 200 ? "#16161c" : "#ffffff" };
}
/** Letters are what it starts with; an opened picture takes their place. */
function Turn({ work, small, own }) {
  const file = work.files[0];
  useEffect(() => { if (file && work.state.seen !== file.name) work.set((s) => ({ ...s, seen: file.name, values: { ...s.values, from: "picture" } })); }, [file, work]);
  // only as long as nobody has chosen something else
  useEffect(() => { if (file && own && small && work.state.suited !== file.name) { const now = suits(small); work.set((s) => ({ ...s, suited: file.name, values: { ...s.values, ...(s.values.back === "#f6b23c" || s.suited ? now : {}) } })); } }, [file, own, small, work]);
  return null;
}
function Small({ pic, v, size, full, safe, label }) {
  const [c, set] = useState(null);
  useEffect(() => { let here = true; iconOf(pic, v, size, { full, safe }).then((r) => here && set(r)); return () => { here = false; }; }, [pic, v, size, full, safe]);
  return c ? <Shown canvas={c} label={label} /> : null;
}

// ── For a website ──
const HEAD = (v) => `<link rel="icon" href="/favicon.ico" sizes="32x32">\n<link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">\n<link rel="manifest" href="/site.webmanifest">\n<meta name="theme-color" content="${v.back}">\n`;
const manifest = (v) => `${JSON.stringify({ name: v.name, short_name: v.name.slice(0, 12), start_url: "/", display: "standalone", background_color: v.back, theme_color: v.back, icons: [["icon-192.png", "192x192"], ["icon-512.png", "512x512"], ["icon-maskable-512.png", "512x512", "maskable"]].map(([src, sizes, purpose]) => ({ src: `/${src}`, sizes, type: "image/png", ...(purpose && { purpose }) })) }, null, 2)}\n`;
function Places({ small, v }) {
  const name = v.name || "My website";
  return (
    <div className="tl-panel im-places">
      <div className="im-tab" data-look="light"><Small pic={small} v={v} size={32} label="In a light tab" /><span>{name}</span><b aria-hidden>×</b></div>
      <div className="im-tab" data-look="dark"><Small pic={small} v={v} size={32} label="In a dark tab" /><span>{name}</span><b aria-hidden>×</b></div>
      <div className="im-homes"><figure><Small pic={small} v={v} size={180} full label="On an iPhone" /><figcaption>iPhone</figcaption></figure><figure data-round><Small pic={small} v={v} size={192} full safe={0.8} label="On Android" /><figcaption>Android</figcaption></figure><figure data-tiny><Small pic={small} v={v} size={16} label="At its smallest, 16 pixels" /><figcaption>16 px, real size</figcaption></figure></div>
      <TextOut text={HEAD(v)} label="For the head of your page" file="head.html" mono />
    </div>
  );
}
const SHAPE = { id: "shape", label: "Shape", type: "choice", options: [["round", "Rounded"], ["circle", "Circle"], ["square", "Square"]] };
export const faviconMaker = studio({
  sample: "robot", tag: "favicon", many: false, hold: false, saveAs: [["zip", "ZIP"]], free: (v) => v.from === "letters", fileName: () => "favicon.zip", Controls: Turn, Below: Places,
  presets: [["Amber", { back: "#f6b23c", color: "#1a1206" }, ["#f6b23c", "#1a1206"]], ["Night", { back: "#12121a", color: "#ffffff" }, ["#12121a", "#ffffff"]], ["Sea", { back: "#0e7490", color: "#ecfeff" }, ["#0e7490", "#ecfeff"]], ["Rose", { back: "#e11d48", color: "#fff1f2" }, ["#e11d48", "#fff1f2"]], ["Leaf", { back: "#15803d", color: "#f0fdf4" }, ["#15803d", "#f0fdf4"]]],
  fields: [...base(8, [SHAPE, { id: "fill", label: "Coloured background", type: "switch", default: true }]), { id: "name", label: "Name of the website", type: "text", default: "My website", wide: true }],
  draw: (pic, v) => iconOf(pic, v, 512).then((c) => Object.assign(c, { from: pic })),
  files: {
    zip: async ({ from: pic }, v) => {
      const at = async (size, opt) => png(await iconOf(pic, v, size, opt)), ico = []; for (const size of [16, 32, 48]) ico.push({ size, png: await at(size) });
      return zipped({ "favicon.ico": writeIco(ico), "apple-touch-icon.png": await at(180, { full: true }), "icon-192.png": await at(192), "icon-512.png": await at(512), "icon-maskable-512.png": await at(512, { full: true, safe: 0.8 }), "site.webmanifest": manifest(v), "head.html": HEAD(v) });
    },
  },
});

// ── For apps ──
const IOS = [["iphone", "20x20", 2], ["iphone", "20x20", 3], ["iphone", "29x29", 2], ["iphone", "29x29", 3], ["iphone", "40x40", 2], ["iphone", "40x40", 3], ["iphone", "60x60", 2], ["iphone", "60x60", 3], ["ipad", "20x20", 1], ["ipad", "20x20", 2], ["ipad", "29x29", 1], ["ipad", "29x29", 2], ["ipad", "40x40", 1], ["ipad", "40x40", 2], ["ipad", "76x76", 1], ["ipad", "76x76", 2], ["ipad", "83.5x83.5", 2], ["ios-marketing", "1024x1024", 1]];
const DROID = [["mdpi", 1], ["hdpi", 1.5], ["xhdpi", 2], ["xxhdpi", 3], ["xxxhdpi", 4]];
const Phones = ({ small, v }) => <div className="tl-panel im-places"><div className="im-homes"><figure><Small pic={small} v={v} size={180} full label="On an iPhone" /><figcaption>iPhone</figcaption></figure><figure data-round><Small pic={small} v={v} size={192} full safe={0.72} label="On Android, round" /><figcaption>Android, round</figcaption></figure><figure data-soft><Small pic={small} v={v} size={192} full safe={0.72} label="On Android, soft square" /><figcaption>Android, soft</figcaption></figure></div><p className="tl-hint">Phones cut the shape themselves, so the files are full squares. Keep what matters in the middle.</p></div>;
export const appIconSet = studio({
  sample: "runner", tag: "app-icons", many: false, hold: false, saveAs: [["zip", "ZIP"]], free: (v) => v.from === "letters", fileName: () => "app-icons.zip", Controls: Turn, Below: Phones,
  fields: [...base(6, []), { id: "ios", label: "iPhone and iPad", type: "switch", default: true }, { id: "droid", label: "Android", type: "switch", default: true }, { id: "store", label: "Pictures for the shops", type: "switch", default: true }],
  draw: (pic, v) => iconOf(pic, { ...v, fill: true }, 1024, { full: true }).then((c) => Object.assign(c, { from: pic })),
  files: {
    zip: async ({ from: pic }, v) => {
      if (!v.ios && !v.droid && !v.store) problem("Choose at least one of iPhone, Android and shops.");
      const out = {}, at = async (size, opt) => png(await iconOf(pic, { ...v, fill: true }, size, opt)), clear = (size, safe) => iconOf(pic, { ...v, fill: false, shape: "square" }, size, { safe }).then(png);
      if (v.ios) { const images = []; for (const [idiom, size, scale] of IOS) { const px = parseFloat(size) * scale, filename = `icon-${px}.png`; out[`ios/AppIcon.appiconset/${filename}`] ??= await at(px, { full: true }); images.push({ idiom, size, scale: `${scale}x`, filename }); } out["ios/AppIcon.appiconset/Contents.json"] = `${JSON.stringify({ images, info: { version: 1, author: "xcode" } }, null, 2)}\n`; }
      if (v.droid) {
        for (const [name, k] of DROID) { const dir = `android/res/mipmap-${name}`; out[`${dir}/ic_launcher.png`] = await png(await iconOf(pic, { ...v, fill: true, shape: "round" }, 48 * k)); out[`${dir}/ic_launcher_round.png`] = await png(await iconOf(pic, { ...v, fill: true, shape: "circle", pad: Math.max(v.pad, 12) }, 48 * k)); out[`${dir}/ic_launcher_foreground.png`] = await clear(108 * k, 0.61); }
        const xml = `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@color/ic_launcher_background" />\n    <foreground android:drawable="@mipmap/ic_launcher_foreground" />\n</adaptive-icon>\n`; out["android/res/mipmap-anydpi-v26/ic_launcher.xml"] = xml; out["android/res/mipmap-anydpi-v26/ic_launcher_round.xml"] = xml; out["android/res/values/ic_launcher_background.xml"] = `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${v.back.toUpperCase()}</color>\n</resources>\n`;
      }
      if (v.store) { out["app-store-1024.png"] = await at(1024, { full: true }); out["play-store-512.png"] = await at(512, { full: true }); }
      return zipped(out);
    },
  },
});
