// PDF pages as pictures, pictures as a PDF, and the pictures inside a PDF.
import { baseName } from "../../parts/files.js";
import { openPdf, pagesOf, readPdf, savePdf } from "../../parts/pdf.js";
import { canvas, decode, encode, toBlob } from "../../parts/pictures.js";
import { problem } from "../../problem.js";
import { count, small, SOME } from "./marks.js";
import { MM, paperChoice, paperSize } from "./papers.js";
import { drawPage, drawPicture } from "./raster.js";

const ENDING = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const pdfToPictures = {
  kind: "files", saving: false, accept: ".pdf,application/pdf", title: "Drop a PDF here", verb: "Make the pictures",
  fields: [
    { id: "type", label: "Format", type: "choice", options: [["image/jpeg", "JPG"], ["image/png", "PNG"], ["image/webp", "WebP"]] },
    { id: "dpi", label: "Sharpness", type: "slider", min: 36, max: 400, step: 2, default: 150, unit: " dpi", hint: "96 is right for a screen, 300 for printing." },
    { id: "quality", label: "Quality", type: "slider", min: 20, max: 100, default: 88, unit: "%", when: (v) => v.type !== "image/png" },
    { id: "long", label: "All pages below each other in one long picture", type: "switch" }, { id: "clear", label: "See-through background", type: "switch", when: (v) => v.type !== "image/jpeg" }, SOME,
  ],
  async run([file], v, { progress, signal }) {
    const pdf = await readPdf(file), base = baseName(file.name), list = pagesOf(v.pages, pdf.numPages), out = [], ext = ENDING[v.type], back = v.clear && v.type !== "image/jpeg" ? "rgba(0,0,0,0)" : "#ffffff";
    try {
      if (v.long) {
        const sizes = [];
        for (const i of list) { const p = (await pdf.getPage(i + 1)).getViewport({ scale: 1 }); sizes.push([p.width, p.height]); }
        const W = Math.max(...sizes.map((s) => s[0])), H = sizes.reduce((n, [w, h]) => n + (h * W) / w, 0), most = v.type === "image/webp" ? 16383 : 32000;
        const k = Math.min(v.dpi / 72, most / H, Math.sqrt(6e7 / (W * H))), c = canvas(W * k, H * k), x = c.getContext("2d");
        if (k * 72 < 30) problem(`${count(list.length)} are too many for one picture. Choose fewer.`);
        let y = 0;
        for (const [n, i] of list.entries()) { if (signal.aborted) return null; const p = await drawPage(pdf, i, { width: W * k, back }), h = (sizes[n][1] * W * k) / sizes[n][0]; x.drawImage(p, 0, Math.round(y), c.width, Math.ceil(h)); y += h; progress((n + 1) / list.length); }
        return { blob: await toBlob(c, v.type, v.quality / 100), name: `${base}.${ext}`, note: `${count(list.length)}, ${c.width} × ${c.height} px${k < v.dpi / 72 - 0.01 ? ", as sharp as one picture can be" : ""}` };
      }
      const digits = String(pdf.numPages).length;
      for (const [n, i] of list.entries()) {
        if (signal.aborted) return null;
        const c = await drawPage(pdf, i, { scale: v.dpi / 72, back });
        out.push({ blob: await toBlob(c, v.type, v.quality / 100), name: pdf.numPages === 1 ? `${base}.${ext}` : `${base}-${String(i + 1).padStart(digits, "0")}.${ext}`, note: `${c.width} × ${c.height} px` });
        c.width = c.height = 1;
        progress((n + 1) / list.length);
      }
    } finally { pdf.destroy(); }
    return out;
  },
};

/** The way a camera held the picture: 1 is upright. Only such a JPEG can go into a PDF as it is. */
export function turnOf(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) return 0;
  for (let p = 2; p + 4 < b.length && b[p] === 0xff && b[p + 1] !== 0xda;) {
    const size = 2 + (b[p + 2] << 8) + b[p + 3];
    if (b[p + 1] === 0xe1 && String.fromCharCode(...b.subarray(p + 4, p + 8)) === "Exif") {
      const v = new DataView(b.buffer, b.byteOffset + p + 10, size - 10), le = v.getUint16(0) === 0x4949, at = v.getUint32(4, le);
      for (let i = 0; i < v.getUint16(at, le); i++) if (v.getUint16(at + 2 + i * 12, le) === 0x0112) return v.getUint16(at + 10 + i * 12, le);
    }
    p += size;
  }
  return 1;
}
/** A photo of a sheet of paper as clean black on white: every spot against its surroundings. */
export function cleanPaper(c, strength) {
  const x = c.getContext("2d"), pic = x.getImageData(0, 0, c.width, c.height), d = pic.data, w = c.width, h = c.height, cell = Math.max(8, Math.round(Math.max(w, h) / 48)), cols = Math.ceil(w / cell), rows = Math.ceil(h / cell), paper = new Float32Array(cols * rows * 3);
  for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) for (let k = 0; k < 3; k++) { // the light places of each square are the paper
    const seen = []; for (let y = r * cell; y < Math.min(h, (r + 1) * cell); y += 2) for (let z = q * cell; z < Math.min(w, (q + 1) * cell); z += 2) seen.push(d[(y * w + z) * 4 + k]);
    seen.sort((a, b) => a - b); paper[(r * cols + q) * 3 + k] = Math.max(40, seen[Math.floor(seen.length * 0.85)] ?? 255);
  }
  const at = (q, r, k) => paper[(Math.min(rows - 1, Math.max(0, r)) * cols + Math.min(cols - 1, Math.max(0, q))) * 3 + k], dark = 0.15 + strength * 0.55, light = 0.98 - strength * 0.1;
  for (let y = 0; y < h; y++) { const fy = y / cell - 0.5, r = Math.floor(fy), v = fy - r; for (let z = 0; z < w; z++) { const fx = z / cell - 0.5, q = Math.floor(fx), u = fx - q, p = (y * w + z) * 4; for (let k = 0; k < 3; k++) { const ground = (at(q, r, k) * (1 - u) + at(q + 1, r, k) * u) * (1 - v) + (at(q, r + 1, k) * (1 - u) + at(q + 1, r + 1, k) * u) * v; d[p + k] = Math.min(1, Math.max(0, (d[p + k] / ground - dark) / (light - dark))) * 255; } } }
  x.putImageData(pic, 0, 0);
}
export const imagesToPdf = {
  kind: "files", saving: false, accept: "image/*,.jpg,.jpeg,.png,.webp,.svg,.gif,.avif", many: true, order: true, auto: small, title: "Drop your pictures here", verb: "Make the PDF",
  fields: [
    paperChoice([["fit", "As large as the picture"]], "a4"), { id: "way", label: "Direction", type: "choice", options: [["auto", "Fits the picture"], ["tall", "Upright"], ["wide", "On its side"]], when: (v) => v.paper !== "fit" },
    { id: "margin", label: "Margin", type: "slider", min: 0, max: 40, default: 10, unit: " mm" }, { id: "per", label: "Pictures on a page", type: "choice", options: [["1", "1"], ["2", "2"], ["4", "4"], ["6", "6"]], when: (v) => v.paper !== "fit" },
    { id: "clean", label: "Clean up photos of paper", type: "switch", hint: "Takes out shadows and makes the paper white." }, { id: "strength", label: "How much", type: "slider", min: 0, max: 100, default: 45, unit: "%", when: (v) => v.clean },
    { id: "most", label: "Make large pictures smaller", type: "switch", default: true, hint: "To 2,500 pixels, enough for a sharp print. Keeps the file small." },
  ],
  async run(files, v, { progress, signal }) {
    const { PDFDocument } = await import("@cantoo/pdf-lib"), out = await PDFDocument.create({ updateMetadata: false }), m = v.margin * MM, per = v.paper === "fit" ? 1 : Number(v.per), put = [];
    for (const [i, file] of files.entries()) {
      if (signal.aborted) return null;
      const bytes = new Uint8Array(await file.arrayBuffer());
      const pic = await decode(file), most = v.most ? 2500 : 8000, k = Math.min(1, most / Math.max(pic.width, pic.height));
      let img;
      if (!v.clean && k === 1 && turnOf(bytes) === 1) img = await out.embedJpg(bytes).catch(() => null); // a photo goes in as it is, without loss
      if (!img) {
        const c = canvas(pic.width * k, pic.height * k), x = c.getContext("2d"), photo = v.clean || turnOf(bytes) || /webp|avif/.test(file.type);
        x.imageSmoothingQuality = "high"; x.drawImage(pic, 0, 0, c.width, c.height);
        if (v.clean) cleanPaper(c, v.strength / 100);
        const blob = await encode(c, photo ? { type: "image/jpeg", quality: 0.88 } : { type: "image/png" }), b = await blob.arrayBuffer();
        img = photo ? await out.embedJpg(b) : await out.embedPng(b);
      }
      await img.embed(); // packed now, not all of them at once when the file is saved
      put.push({ img, w: pic.width, h: pic.height });
      progress((i + 1) / files.length);
    }
    for (let from = 0; from < put.length; from += per) {
      const group = put.slice(from, from + per), one = group[0];
      if (v.paper === "fit") { const k = 72 / 150, page = out.addPage([one.w * k + 2 * m, one.h * k + 2 * m]); page.drawImage(one.img, { x: m, y: m, width: one.w * k, height: one.h * k }); continue; }
      const wide = v.way === "wide" || (v.way === "auto" && (per === 2 ? one.h > one.w : per === 1 || per === 4 ? one.w > one.h : one.h > one.w)), [W, H] = paperSize(v.paper, wide), [cols, rows] = per === 1 ? [1, 1] : per === 4 ? [2, 2] : per === 2 ? (wide ? [2, 1] : [1, 2]) : wide ? [3, 2] : [2, 3], page = out.addPage([W, H]);
      const w = (W - m * (cols + 1)) / cols, h = (H - m * (rows + 1)) / rows;
      group.forEach((p, i) => { const k = Math.min(w / p.w, h / p.h), x = m + (i % cols) * (w + m), y = H - (Math.floor(i / cols) + 1) * (h + m); page.drawImage(p.img, { x: x + (w - p.w * k) / 2, y: y + (h - p.h * k) / 2, width: p.w * k, height: p.h * k }); });
    }
    return { blob: await savePdf(out), name: files.length === 1 ? `${baseName(files[0].name)}.pdf` : "pictures.pdf", note: count(out.getPageCount()) };
  },
};

export const extractPdfImages = {
  kind: "files", saving: false, accept: ".pdf,application/pdf", title: "Drop a PDF here", verb: "Take the pictures out",
  fields: [{ id: "least", label: "Leave out pictures smaller than", type: "slider", min: 0, max: 500, step: 10, default: 40, unit: " px" }],
  async run([file], { least }, { progress, signal }) {
    const { PDFName, PDFNumber, PDFRawStream } = await import("@cantoo/pdf-lib"), doc = await openPdf(file), c = doc.context, N = (s) => PDFName.of(s), all = c.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFRawStream && o.dict.lookup(N("Subtype")) === N("Image")), out = [];
    const size = (d, k) => { const x = d.lookup(N(k)); return x instanceof PDFNumber ? x.asNumber() : 0; }, masks = new Set(all.map(([, o]) => o.dict.get(N("SMask"))).filter(Boolean).map(String));
    let tiny = 0, lost = 0;
    for (const [i, [ref, o]] of all.entries()) {
      if (signal.aborted) return null;
      progress((i + 1) / all.length);
      if (masks.has(String(ref)) || o.dict.lookup(N("ImageMask")) === c.obj(true)) continue;
      const w = size(o.dict, "Width"), h = size(o.dict, "Height"), name = `${baseName(file.name)}-${String(out.length + 1).padStart(String(all.length).length, "0")}`;
      if (Math.min(w, h) < least) { tiny += 1; continue; }
      const plain = o.dict.lookup(N("Filter")) === N("DCTDecode") && !o.dict.has(N("SMask")) && !/CMYK|DeviceN|Separation/.test(String(o.dict.lookup(N("ColorSpace")))) && size(o.dict, "BitsPerComponent") === 8;
      if (plain) { out.push({ blob: new Blob([o.contents], { type: "image/jpeg" }), name: `${name}.jpg`, note: `${w} × ${h} px, the original` }); continue; }
      try { out.push({ blob: await toBlob(await drawPicture(doc, ref)), name: `${name}.png`, note: `${w} × ${h} px` }); } catch { lost += 1; }
    }
    if (!out.length) problem(tiny ? `There ${tiny === 1 ? "is only one small picture" : `are only ${tiny} small pictures`} in it. Move the slider down to get ${tiny === 1 ? "it" : "them"}.` : lost ? "Its pictures are stored in a way that can't be read here." : "There are no pictures in it. What looks like one may be drawn with lines; \"PDF to PNG\" makes a picture of the whole page.");
    return out;
  },
};
