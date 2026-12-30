// Another kind of file, another size, fewer bytes: tools that open many pictures and give them back.
import { baseName, sizeOf } from "../../parts/files";
import { SaveButton } from "../../parts/actions";
import { canvas, decode, encode, toBlob } from "../../parts/pictures";
import useUrl from "../../parts/useUrl";
import { problem } from "../../problem";
import { dpiOf, kindOfPicture, setDpi } from "./formats";
import { asNumber, call, cover, drawn, EXT, fileOf, keepAs, kinds, onlyFirst, pixelsOf, sayAll } from "./lib";
import { Samples } from "./parts";
import { IconSizes, TwoPrints } from "./views";

const bytesOf = async (f) => new Uint8Array(await f.arrayBuffer());
const pictures = { kind: "files", accept: "image/*", many: true, each: true, auto: true, Before: Samples };
const quality = (when) => ({ id: "quality", label: "Quality", type: "slider", min: 5, max: 100, default: 90, unit: "%", when });
const back = (when) => ({ id: "back", label: "Colour behind see-through parts", type: "color", default: "#ffffff", when });
/** The type "image/tiff" can't be shown by any browser but one, so the result line stands without a picture. */
const unseen = async (blob) => new Blob([await blob.arrayBuffer()], { type: "application/tiff" });

async function gifOf(c) {
  const { data, width, height } = pixelsOf(c), id = Math.random(), clear = data.some((v, i) => i % 4 === 3 && v < 128);
  await call("gifStart", { id, width, height, loops: 1, colors: 256, mix: true, clear }, []);
  await call("gifAdd", { id, data, delay: 0 }, [data.buffer]);
  return new Blob([await call("gifDone", { id }, [])], { type: "image/gif" });
}
export const convertImage = {
  ...pictures, compare: true,
  fields: [
    { id: "to", label: "Save as", type: "choice", options: [["jpeg", "JPG"], ["png", "PNG"], ["webp", "WebP"], ["gif", "GIF"], ["bmp", "BMP"], ["tiff", "TIFF"], ["ico", "ICO, icon for Windows and websites"]] },
    quality((v) => ["jpeg", "webp"].includes(v.to)), back((v) => v.to === "jpeg"),
  ],
  async run(file, { to, quality: q, back: color }) {
    const pic = await decode(file), c = drawn(pic, pic.width, pic.height); pic.close();
    const blob = to === "gif" ? await gifOf(c) : await fileOf(c, to, { quality: q / 100, back: color });
    return { blob: to === "tiff" ? await unseen(blob) : blob, name: `${baseName(file.name)}.${EXT[to]}`, note: sayAll(to === "ico" ? "16, 32, 48 and 256 px in one file" : `${c.width} × ${c.height} px`, await onlyFirst(file)), node: blob.list && <IconSizes list={blob.list} /> };
  },
};

// ── Drawings ──
/** An SVG with a width and a height of its own, so that every browser draws it sharp. */
export function readSvg(text) {
  const doc = new DOMParser().parseFromString(text, "image/svg+xml"), root = doc.documentElement, bad = doc.querySelector("parsererror");
  if (bad) problem(`That SVG has a mistake in it: ${bad.textContent.replace(/\s+/g, " ").replace(/^.*?error (on|at) /i, "error $1 ").slice(0, 140)}`);
  if (root.localName !== "svg") problem("That file is not an SVG.");
  const box = (root.getAttribute("viewBox") ?? "").trim().split(/[\s,]+/).map(Number), px = (s) => (/^\s*[\d.]+(px)?\s*$/.test(s ?? "") ? parseFloat(s) : 0), good = box.length === 4 && box[2] > 0 && box[3] > 0;
  const width = px(root.getAttribute("width")) || (good ? box[2] : 300), height = px(root.getAttribute("height")) || (good ? (width * box[3]) / box[2] : 150);
  if (!good) root.setAttribute("viewBox", `0 0 ${width} ${height}`);
  if (!root.getAttribute("xmlns")) root.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  return { doc, root, width, height };
}
export async function drawSvg(text, W, H) {
  const { doc, root } = readSvg(text); root.setAttribute("width", W); root.setAttribute("height", H);
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(doc)], { type: "image/svg+xml" }));
  try { const img = new Image(); img.src = url; await img.decode().catch(() => problem("That SVG can't be drawn.")); const c = canvas(W, H); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); return c; } finally { URL.revokeObjectURL(url); }
}
export const svgToPng = {
  kind: "files", accept: ".svg,image/svg+xml", many: true, each: true, auto: true, title: "Open your SVG",
  fields: [
    { id: "width", label: "Width", type: "number", default: "1024", unit: "px", hint: "The height follows." }, { id: "to", label: "Save as", type: "choice", options: kinds(["png", "PNG"], ["jpeg", "JPG"], ["webp", "WebP"], ["ico", "ICO"]) },
    { id: "behind", label: "Colour behind it", type: "switch", when: (v) => v.to !== "jpeg" }, { id: "back", label: "Colour", type: "color", default: "#ffffff", when: (v) => v.behind || v.to === "jpeg" },
  ],
  async run(file, { width, to, behind, back: color }) {
    const W = Math.round(asNumber(width)); if (!(W >= 1 && W <= 12000)) problem("Write a width from 1 to 12000.");
    const text = await file.text(), size = readSvg(text), H = Math.max(1, Math.round((W * size.height) / size.width)); if (W * H > 80e6) problem("That is more than 80 megapixels. Choose a smaller width.");
    const c = await drawSvg(text, W, H), done = behind ? drawn(c, W, H, { back: color }) : c;
    const blob = await fileOf(done, to, { back: color, quality: 0.95 });
    return { blob, name: `${baseName(file.name)}-${W}.${EXT[to]}`, note: blob.list ? "16, 32, 48 and 256 px in one file" : `${W} × ${H} px`, node: blob.list && <IconSizes list={blob.list} /> };
  },
};

// ── Size ──
const number = (s, name, most = 16000) => { const n = asNumber(s); if (!(n >= 1 && n <= most)) problem(`Write a number from 1 to ${most} for the ${name}.`); return Math.round(n); };
/** What comes out: { w, h } of the picture and { W, H } of the file. */
export function newSize(w, h, v) {
  if (v.how === "percent") return { W: Math.max(1, Math.round((w * v.percent) / 100)), H: Math.max(1, Math.round((h * v.percent) / 100)) };
  if (v.how === "edge") { const e = number(v.edge, "longest side"), k = v.larger ? e / Math.max(w, h) : Math.min(1, e / Math.max(w, h)); return { W: Math.max(1, Math.round(w * k)), H: Math.max(1, Math.round(h * k)) }; }
  const a = String(v.width).trim(), b = String(v.height).trim(); if (!a && !b) problem("Write a width, a height or both.");
  if (!a || !b) { const k = a ? number(a, "width") / w : number(b, "height") / h; return { W: Math.max(1, Math.round(w * k)), H: Math.max(1, Math.round(h * k)) }; }
  const W = number(a, "width"), H = number(b, "height"); if (v.fit === "inside") { const k = Math.min(W / w, H / h); return { W: Math.max(1, Math.round(w * k)), H: Math.max(1, Math.round(h * k)) }; }
  return { W, H, fit: v.fit };
}
const both = (v) => v.how === "px" && String(v.width).trim() && String(v.height).trim();
export const resizeImage = {
  ...pictures, compare: true,
  fields: [
    { id: "how", label: "New size", type: "choice", options: [["px", "Pixels"], ["percent", "Percent"], ["edge", "Longest side"]], wide: true },
    { id: "width", label: "Width", type: "number", default: "1200", unit: "px", when: (v) => v.how === "px" }, { id: "height", label: "Height", type: "number", default: "", placeholder: "follows", unit: "px", when: (v) => v.how === "px" },
    { id: "fit", label: "When the shape differs", type: "choice", options: [["inside", "Fit inside"], ["cut", "Cut off"], ["pad", "Add edges"], ["stretch", "Stretch"]], when: both, wide: true },
    { id: "percent", label: "Percent", type: "slider", min: 1, max: 400, default: 50, unit: "%", when: (v) => v.how === "percent" }, { id: "edge", label: "Longest side", type: "number", default: "1600", unit: "px", when: (v) => v.how === "edge" }, { id: "larger", label: "Also make small pictures larger", type: "switch", when: (v) => v.how === "edge" },
    { id: "to", label: "Save as", type: "choice", options: kinds(["same", "As it was"], ["jpeg", "JPG"], ["png", "PNG"], ["webp", "WebP"]), wide: true }, quality((v) => v.to !== "png"), back((v) => v.to === "jpeg" || (both(v) && v.fit === "pad")),
  ],
  async run(file, v) {
    const pic = await decode(file), { W, H, fit } = newSize(pic.width, pic.height, v), keep = v.to === "same" ? keepAs(file, pic) : { to: v.to }, { to } = keep; if (W * H > 80e6) problem("That is more than 80 megapixels, too much for a browser.");
    let c;
    if (fit === "cut" || fit === "pad") {
      const k = (fit === "cut" ? Math.max : Math.min)(W / pic.width, H / pic.height), small = drawn(pic, pic.width * k, pic.height * k); c = canvas(W, H); const x = c.getContext("2d");
      if (fit === "cut") cover(x, small, 0, 0, W, H); else { x.fillStyle = v.back; x.fillRect(0, 0, W, H); x.drawImage(small, Math.round((W - small.width) / 2), Math.round((H - small.height) / 2)); }
    } else c = drawn(pic, W, H);
    const from = `${pic.width} × ${pic.height}`; pic.close();
    return { blob: await fileOf(c, to, { quality: v.quality / 100, back: v.back }), name: `${baseName(file.name)}-${W}x${H}.${EXT[to]}`, note: sayAll(`${W} × ${H} px, was ${from}`, keep.note, await onlyFirst(file)) };
  },
};

export const compressImage = {
  ...pictures, compare: true,
  fields: [
    { id: "how", label: "Aim for", type: "choice", options: [["quality", "Quality"], ["size", "File size"]] },
    { id: "quality", label: "Quality", type: "slider", min: 10, max: 95, default: 72, unit: "%", when: (v) => v.how === "quality" }, { id: "kb", label: "At most", type: "slider", min: 20, max: 2000, step: 10, default: 300, unit: " KB", when: (v) => v.how === "size" },
    { id: "to", label: "Save as", type: "choice", options: kinds(["webp", "WebP"], ["jpeg", "JPG"]) }, { id: "edge", label: "Longest side", type: "choice", options: [["0", "As it is"], ["2560", "2560 px"], ["1600", "1600 px"], ["1080", "1080 px"]] }, back((v) => v.to === "jpeg"),
  ],
  async run(file, { how, quality: q, kb, to, edge, back: color }) {
    // each time a JPG or WebP is written anew it loses a little, so one that is light enough is left alone
    const side = String(edge).trim() ? number(edge, "longest side", 20000) : 0;
    if (how === "size" && !side && file.type === `image/${to}` && file.size <= kb * 1000) { const p = await decode(file), note = `${p.width} × ${p.height} px. Under ${kb} KB already, so it stays as it was`; p.close(); return { blob: file, name: file.name, note }; }
    const pic = await decode(file), k = side ? Math.min(1, side / Math.max(pic.width, pic.height)) : 1, type = `image/${to}`, back2 = to === "jpeg" ? color : null, most = kb * 1000;
    let c = drawn(pic, pic.width * k, pic.height * k, { back: back2 }), blob = await toBlob(c, type, how === "quality" ? q / 100 : 0.92);
    // first less quality, then fewer pixels, until it fits
    for (let pass = 0; how === "size" && blob.size > most && pass < 9; pass++) {
      let lo = 0.3, hi = 0.92, best = null;
      for (let i = 0; i < 6; i++) { const m = (lo + hi) / 2, b = await toBlob(c, type, m); if (b.size <= most) { best = b; lo = m; } else hi = m; }
      if (best) { blob = best; break; }
      blob = await toBlob(c, type, 0.3); const less = Math.min(0.85, Math.sqrt(most / blob.size) * 1.15); c = drawn(pic, Math.max(16, c.width * less), Math.max(16, c.height * less), { back: back2 });
    }
    const size = `${c.width} × ${c.height} px`, fewer = c.width < Math.round(pic.width * k) - 1, was = `${Math.round(pic.width * k)} × ${Math.round(pic.height * k)}`, larger = !side && blob.size >= file.size, first = await onlyFirst(file); pic.close();
    // a file that was small already is not made larger
    if (larger && (file.type === type || to === "webp")) return { blob: file, name: file.name, note: `${size}. ${file.type === type ? "It can't get smaller at this quality" : "As WebP it would be larger"}, so it stays as it was` };
    return { blob, name: `${baseName(file.name)}-small.${EXT[to]}`, note: sayAll(size, blob.size > most && how === "size" ? `It does not get down to ${kb} KB` : fewer ? `Less quality was not enough for ${kb} KB, so it has fewer pixels too: it was ${was}` : "", larger ? "Larger than before: JPG doesn't suit this picture" : "", first) };
  },
};

// ── Several sizes for a website ──
export const responsiveImages = {
  ...pictures, many: false, each: false,
  fields: [{ id: "widths", label: "Widths", type: "text", default: "400, 800, 1200, 1600", wide: true }, { id: "to", label: "Save as", type: "choice", options: kinds(["webp", "WebP"], ["jpeg", "JPG"], ["png", "PNG"]) }, quality((v) => v.to !== "png"), { id: "alt", label: "What the picture shows", type: "text", placeholder: "For people who can't see it", wide: true }, { id: "sizes", label: "How wide it is on the page", type: "text", default: "(max-width: 700px) 100vw, 700px", wide: true }],
  async run([file], { widths, to, quality: q, alt, sizes }) {
    const asked = [...new Set((widths.match(/\d+/g) ?? []).map(Number).filter((n) => n >= 16 && n <= 8000))].sort((a, b) => a - b); if (!asked.length) problem("Write the widths as numbers, such as 400, 800, 1200."); if (asked.length > 12) problem("Twelve sizes at most.");
    const pic = await decode(file), list = asked.filter((w) => w <= pic.width), name = baseName(file.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "picture", out = [], safe = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;"); const left = asked.length - list.length; if (left && list.at(-1) !== pic.width) list.push(pic.width); // the largest there is
    for (const w of list) { const c = drawn(pic, w, (w * pic.height) / pic.width); out.push({ blob: await fileOf(c, to, { quality: q / 100 }), name: `${name}-${w}.${EXT[to]}`, note: `${c.width} × ${c.height} px`, w, h: c.height }); }
    const mid = out[Math.floor((out.length - 1) / 2)], big = out.at(-1); pic.close();
    return [...out, { text: `<img\n  src="${mid.name}"\n  srcset="${out.map((o) => `${o.name} ${o.w}w`).join(",\n          ")}"\n  sizes="${safe(sizes)}"\n  width="${big.w}" height="${big.h}"\n  loading="lazy" decoding="async"\n  alt="${safe(alt)}"\n>`, label: "HTML", file: "picture.html", mono: true, note: left > 0 ? `${left} ${left === 1 ? "size is" : "sizes are"} wider than the picture. Its own width, ${big.w} px, is the largest one instead.` : null }];
  },
};

// ── As text ──
const TYPES = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", bmp: "image/bmp", tiff: "image/tiff", avif: "image/avif", heic: "image/heic" };
const base64 = (b) => { let s = ""; for (let i = 0; i < b.length; i += 32766) s += btoa(String.fromCharCode(...b.subarray(i, i + 32766))); return s; };
export const imageToBase64 = {
  ...pictures, many: false,
  fields: [{ id: "form", label: "Written as", type: "choice", options: [["uri", "Address"], ["css", "CSS"], ["html", "HTML"], ["plain", "Only base64"]], wide: true }],
  async run(file, { form }) {
    if (file.size > 12e6) problem("That file is larger than 12 MB. As text it would be too long for any page.");
    const b = await bytesOf(file), svg = /svg/.test(file.type), type = svg ? "image/svg+xml" : TYPES[kindOfPicture(b)] ?? (/icon|jxl/.test(file.type) ? file.type : problem("That file is not a picture.")), code = base64(b), uri = `data:${type};base64,${code}`;
    return { text: { uri, css: `background-image: url("${uri}");`, html: `<img src="${uri}" alt="">`, plain: code }[form], label: "As text", file: `${baseName(file.name)}-base64.txt`, mono: true, stats: [["File", sizeOf(file.size)], ["As text", sizeOf(uri.length)], ["Longer by", `${Math.round((uri.length / file.size - 1) * 100)}%`]], note: file.size > 40_000 ? "Worth it only for small pictures: text like this can't be loaded later or kept on its own by the browser." : null };
  },
};
function Decoded({ blob, name }) { const url = useUrl(blob); return <div className="im-decoded"><img src={url} alt="The picture in the text" className="im-shown" /><div className="tl-actions"><SaveButton blob={blob} name={name} /></div></div>; }
const LEAF = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxNjAgMTYwIj48cmVjdCB3aWR0aD0iMTYwIiBoZWlnaHQ9IjE2MCIgcng9IjM2IiBmaWxsPSIjZjZiMjNjIi8+PHBhdGggZD0iTTQwIDEyMEM0MCA2MCA4MCA0MCAxMjQgMzZjNCA1MC0yNCA4OC04NCA4NFoiIGZpbGw9IiMxYTEyMDYiLz48cGF0aCBkPSJNNDQgMTE2IDkyIDY4IiBzdHJva2U9IiNmNmIyM2MiIHN0cm9rZS13aWR0aD0iNiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9zdmc+";
export const base64ToImage = {
  kind: "text", input: { label: "Base64 or a data address", placeholder: "data:image/png;base64,…", sample: LEAF, mono: true },
  async run(text) {
    const inside = /data:([\w+./-]*)((?:;[\w=-]+)*),([^"')\s]*(?:\s+[A-Za-z0-9+/=]+)*)/.exec(text), plain = inside ? inside[3] : text, packed = !inside || /;base64/i.test(inside[2]); let bytes;
    if (packed) { const code = plain.replace(/\s/g, "").replace(/-/g, "+").replace(/_/g, "/").replace(/%3D/gi, "=").replace(/=+$/, ""), odd = /[^A-Za-z0-9+/]/.exec(code); if (odd) problem(`Base64 has only letters, digits, + and /. At place ${odd.index + 1} there is “${odd[0]}”.`); if (code.length % 4 === 1) problem("A piece is missing: the text stops in the middle."); bytes = Uint8Array.from(atob(code), (c) => c.charCodeAt(0)); }
    else { try { bytes = new TextEncoder().encode(decodeURIComponent(plain)); } catch { problem("The address has broken characters in it."); } }
    const kind = kindOfPicture(bytes), svg = !kind && /<svg[\s>]/i.test(new TextDecoder().decode(bytes.subarray(0, 4000))); if (!kind && !svg) problem("The text can be read, but what is in it is not a picture.");
    const blob = new Blob([bytes], { type: svg ? "image/svg+xml" : TYPES[kind] }), pic = await decode(Object.assign(blob, { name: "x" })).catch(() => null), size = svg ? readSvg(await blob.text()) : pic, name = `picture.${svg ? "svg" : EXT[kind] ?? kind}`; if (!size) problem("There is a picture in the text, but it is damaged or cut off.");
    return { node: <Decoded blob={blob} name={name} />, stats: [["Kind", svg ? "SVG" : (EXT[kind] ?? kind).toUpperCase()], ["Size", `${Math.round(size.width)} × ${Math.round(size.height)} px`], ["File", sizeOf(blob.size)]] };
  },
};

// ── Dots per inch ──
export const setDpiTool = {
  ...pictures,
  fields: [{ id: "dpi", label: "Dots per inch", type: "choice", options: [["300", "300, print"], ["600", "600, fine print"], ["150", "150, posters"], ["96", "96, screen"], ["72", "72, old screens"], ["own", "Another number"]] }, { id: "own", label: "Number", type: "number", default: "240", unit: "dpi", when: (v) => v.dpi === "own" }],
  async run(file, { dpi, own }) {
    const n = dpi === "own" ? Math.round(asNumber(own)) : Number(dpi); if (!(n >= 1 && n <= 9999)) problem("Write a number from 1 to 9999.");
    const b = await bytesOf(file), pic = await decode(file), { width: w, height: h } = pic, was = dpiOf(b), done = setDpi(b, n), cm = (px) => String(Math.round((px / n) * 25.4) / 10), kind = kindOfPicture(b);
    // other kinds of files have no place for it, so they become a PNG
    const blob = done ? new Blob([done], { type: TYPES[kind] }) : new Blob([setDpi(await bytesOf(await encode(pic)), n)], { type: "image/png" }); pic.close();
    return { blob, name: `${baseName(file.name)}-${n}dpi.${done ? EXT[kind] : "png"}`, node: <TwoPrints file={file} w={w} h={h} was={was} now={n} />,
      note: sayAll(`${w} × ${h} px print as ${cm(w)} × ${cm(h)} cm`, done ? "" : "Saved as PNG, because this kind of file has no place for the number", dpi === "own" && asNumber(own) !== n ? `Only whole numbers can be written, so ${n}` : "", await onlyFirst(done ? null : file)) };
  },
};
