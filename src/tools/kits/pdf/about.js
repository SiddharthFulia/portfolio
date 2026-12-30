// What a PDF says about itself: reading it, and taking it out.
import { baseName, sizeOf } from "../../parts/files.js";
import { openPdf, savePdf } from "../../parts/pdf.js";
import { problem } from "../../problem.js";
import { sweep } from "./assemble.js";
import { small } from "./marks.js";
import { frameOf } from "./paint.js";
import { paperName } from "./papers.js";

const PDF = { kind: "files", saving: false, accept: ".pdf,application/pdf", auto: small, title: "Drop a PDF here" };
const FACTS = [["Title", "Title"], ["Author", "Author"], ["Subject", "Subject"], ["Keywords", "Keywords"], ["Creator", "Made with"], ["Producer", "Written by"], ["CreationDate", "Created"], ["ModDate", "Changed"]];
const dateOf = (s) => { const m = /^D:(\d{4})(\d\d)?(\d\d)?(\d\d)?(\d\d)?(\d\d)?(?:(Z)|([+-])(\d\d)'?(\d\d)?)?/.exec(s); return m ? `${m[1]}-${m[2] ?? "01"}-${m[3] ?? "01"}${m[4] ? ` ${m[4]}:${m[5] ?? "00"}` : ""}${m[8] ? ` (UTC${m[8]}${m[9]}:${m[10] ?? "00"})` : m[7] ? " (UTC)" : ""}` : s; };

/** The entries of the information dictionary as text: { Title: "…" }. */
export async function infoOf(doc) {
  const { PDFDict, PDFHexString, PDFString } = await import("@cantoo/pdf-lib"), info = doc.context.lookup(doc.context.trailerInfo.Info), out = {};
  if (info instanceof PDFDict) for (const [k] of info.entries()) { const v = info.lookup(k); if (v instanceof PDFString || v instanceof PDFHexString) { const t = v.decodeText().replace(/\u0000/g, "").trim(); if (t) out[k.decodeText()] = t; } }
  return out;
}

export const pdfInfo = {
  ...PDF, auto: true,
  async run([file]) {
    const lib = await import("@cantoo/pdf-lib"), { PDFDict, PDFName, PDFRawStream, PDFStream } = lib, N = (s) => PDFName.of(s), doc = await openPdf(file), { context: c, catalog } = doc;
    const info = await infoOf(doc), head = new TextDecoder("latin1").decode(await file.slice(0, 1024).arrayBuffer()), sizes = new Map(), fonts = new Map(), has = { pics: 0, links: 0, notes: 0, scripts: 0, signed: 0 };
    for (const p of doc.getPages()) { const { W, H } = frameOf(p), s = paperName(W, H); sizes.set(s, (sizes.get(s) ?? 0) + 1); }
    for (const [, o] of c.enumerateIndirectObjects()) {
      const d = o instanceof PDFStream ? o.dict : o instanceof PDFDict ? o : null;
      if (!d) continue;
      const is = (k, v) => d.lookup(N(k)) === N(v);
      if (o instanceof PDFRawStream && is("Subtype", "Image")) has.pics += 1;
      if (is("Subtype", "Link")) has.links += 1; else if (is("Type", "Annot") && !is("Subtype", "Widget") && !is("Subtype", "Popup")) has.notes += 1;
      if (is("S", "JavaScript")) has.scripts += 1;
      if (d.has(N("ByteRange"))) has.signed += 1;
      if (is("Type", "Font") && d.has(N("BaseFont")) && !["CIDFontType0", "CIDFontType2"].some((k) => is("Subtype", k))) {
        const kid = d.lookup(N("DescendantFonts"))?.lookup?.(0), desc = d.lookup(N("FontDescriptor")) ?? kid?.lookup?.(N("FontDescriptor")), name = d.lookup(N("BaseFont")).decodeText?.() ?? "", type = (kid ?? d).lookup(N("Subtype"))?.decodeText?.() ?? "";
        fonts.set(name.replace(/^[A-Z]{6}\+/, ""), [{ CIDFontType2: "TrueType", CIDFontType0: "OpenType", Type1: "Type 1", MMType1: "Type 1", Type3: "Drawn" }[type] ?? type, desc && ["FontFile", "FontFile2", "FontFile3"].some((k) => desc.has?.(N(k))) ? "yes" : type === "Type3" ? "yes" : "no"]);
      }
    }
    const xmp = catalog.lookup(N("Metadata")), meta = xmp instanceof PDFRawStream ? new TextDecoder().decode(lib.decodePDFRawStream(xmp).decode()) : "", a = /pdfaid:part\W+(\d)/.exec(meta), form = catalog.lookup(N("AcroForm")), fields = form instanceof PDFDict ? doc.getForm().getFields().length : 0;
    const rows = FACTS.filter(([k]) => info[k]).map(([k, label]) => [label, /Date$/.test(k) ? dateOf(info[k]) : info[k]]);
    for (const [k, v] of Object.entries(info)) if (!FACTS.some(([f]) => f === k) && k !== "Trapped") rows.push([k, v.slice(0, 300)]);
    rows.push(["Size of the file", sizeOf(file.size)], ["Paper", [...sizes].sort((x, y) => y[1] - x[1]).map(([s, k]) => (sizes.size > 1 ? `${k} × ${s}` : s)).slice(0, 5).join(", ")]);
    const version = String(catalog.lookup(N("Version")) ?? "").replace("/", "") || /%PDF-(\d\.\d)/.exec(head)?.[1];
    if (version) rows.push(["PDF version", a ? `${version}, says it is PDF/A-${a[1]} (for archives)` : version]);
    let parts = 0; try { parts = doc.getAttachments().length; } catch { parts = 0; }
    const more = [[has.pics, "picture", "pictures"], [has.links, "link", "links"], [has.notes, "note", "notes"], [fields, "form field", "form fields"], [parts, "attached file", "attached files"], [has.scripts, "script", "scripts"]].filter(([k]) => k).map(([k, one, many]) => `${k.toLocaleString("en-US")} ${k === 1 ? one : many}`);
    if (more.length) rows.push(["In it", more.join(", ")]);
    rows.push(["Tagged for screen readers", catalog.has(N("StructTreeRoot")) ? "yes" : "no"]);
    if (has.signed) rows.push(["Signed digitally", "yes, any change here would break the signature"]);
    if (doc.isEncrypted || /\/Encrypt\b/.test(new TextDecoder("latin1").decode(await file.slice(-2048).arrayBuffer()))) rows.push(["Locked", "opens without a password, but asks programs not to allow everything"]);
    return { big: { label: "Pages", value: doc.getPageCount().toLocaleString("en-US") }, rows, table: fonts.size ? { head: ["Font", "Kind", "In the file"], rows: [...fonts].sort((x, y) => (x[0] < y[0] ? -1 : 1)).map(([name, r]) => [name, ...r]), file: "fonts.csv" } : undefined };
  },
};

/** A JPEG without what the camera wrote into it. The picture itself is not touched. */
export function cleanJpeg(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  const keep = [[0, 2]];
  let p = 2, cut = false;
  while (p + 4 <= b.length && b[p] === 0xff && b[p + 1] !== 0xda) { const m = b[p + 1], size = 2 + (b[p + 2] << 8) + b[p + 3]; if (m === 0xe1 || m === 0xed || m === 0xfe) cut = true; else keep.push([p, p + size]); p += size; }
  if (!cut) return null;
  keep.push([p, b.length]);
  const out = new Uint8Array(keep.reduce((n, [x, y]) => n + Math.min(y, b.length) - x, 0));
  let at = 0;
  for (const [x, y] of keep) { out.set(b.subarray(x, y), at); at += Math.min(y, b.length) - x; }
  return out;
}

export const removePdfMetadata = {
  ...PDF, many: true, each: true, title: "Drop your PDFs here",
  fields: [{ id: "files", label: "Attached files as well", type: "switch", default: true }, { id: "notes", label: "Names and dates in comments", type: "switch", default: true }],
  async run(file, { files, notes }) {
    const { PDFDict, PDFName, PDFRawStream, PDFStream } = await import("@cantoo/pdf-lib"), N = (s) => PDFName.of(s), doc = await openPdf(file), { context: c, catalog } = doc;
    const gone = Object.keys(await infoOf(doc)).map((k) => (FACTS.find(([f]) => f === k)?.[1] ?? k).toLowerCase());
    let xmp = 0, photos = 0, names = 0;
    c.trailerInfo.Info = undefined; c.trailerInfo.ID = undefined;
    for (const [ref, o] of c.enumerateIndirectObjects()) {
      const d = o instanceof PDFStream ? o.dict : o instanceof PDFDict ? o : null;
      if (!d) continue;
      if (d.has(N("Metadata"))) { d.delete(N("Metadata")); xmp += 1; }
      for (const k of ["PieceInfo", "LastModified", "Thumb"]) if (d.has(N(k))) d.delete(N(k));
      if (o instanceof PDFRawStream && d.lookup(N("Filter")) === N("DCTDecode")) { const b = cleanJpeg(o.contents); if (b) { d.set(N("Length"), c.obj(b.length)); c.assign(ref, PDFRawStream.of(d, b)); photos += 1; } }
      if (notes && d.has(N("Rect")) && d.has(N("Subtype")) && d.lookup(N("Subtype")) !== N("Widget")) for (const k of ["T", "M", "CreationDate", "NM"]) if (d.has(N(k))) { d.delete(N(k)); if (k === "T") names += 1; }
    }
    let parts = 0;
    if (files) { const tree = catalog.lookup(N("Names")); try { parts = doc.getAttachments().length; } catch { parts = 0; } if (tree instanceof PDFDict) tree.delete(N("EmbeddedFiles")); catalog.delete(N("AF")); }
    await sweep(doc);
    const list = [...gone, ...(xmp ? ["the hidden description"] : []), ...(photos ? [`what the camera wrote into ${photos} ${photos === 1 ? "photo" : "photos"}`] : []), ...(names ? [`${names} ${names === 1 ? "name" : "names"} in comments`] : []), ...(parts ? [`${parts} attached ${parts === 1 ? "file" : "files"}`] : [])];
    if (!list.length) problem("has nothing of that kind in it, it can stay as it is.");
    return { blob: await savePdf(doc), name: `${baseName(file.name)}-clean.pdf`, note: `Removed: ${list.join(", ")}. What is written on the pages stays` };
  },
};
