// Text files that were not saved as UTF-8, and text that was read the wrong way.
import { baseName, extOf } from "../../parts/files.js";
import { problem } from "../../problem.js";
import { count, slow, slowFiles } from "./slow.js";

/** The bytes of windows-1252: where they differ from Latin-1. */
const W1252 = { 0x20ac: 0x80, 0x201a: 0x82, 0x0192: 0x83, 0x201e: 0x84, 0x2026: 0x85, 0x2020: 0x86, 0x2021: 0x87, 0x02c6: 0x88, 0x2030: 0x89, 0x0160: 0x8a, 0x2039: 0x8b, 0x0152: 0x8c, 0x017d: 0x8e, 0x2018: 0x91, 0x2019: 0x92, 0x201c: 0x93, 0x201d: 0x94, 0x2022: 0x95, 0x2013: 0x96, 0x2014: 0x97, 0x02dc: 0x98, 0x2122: 0x99, 0x0161: 0x9a, 0x203a: 0x9b, 0x0153: 0x9c, 0x017e: 0x9e, 0x0178: 0x9f };

export const ENCODINGS = [["auto", "Find out"], ["utf-8", "UTF-8"], ["windows-1252", "Western Europe (Windows-1252)"], ["iso-8859-15", "Western Europe (ISO 8859-15)"], ["windows-1250", "Central Europe (Windows-1250)"], ["iso-8859-2", "Central Europe (ISO 8859-2)"], ["windows-1251", "Cyrillic (Windows-1251)"], ["koi8-r", "Cyrillic (KOI8-R)"], ["windows-1253", "Greek (Windows-1253)"], ["windows-1254", "Turkish (Windows-1254)"], ["windows-1255", "Hebrew (Windows-1255)"], ["windows-1256", "Arabic (Windows-1256)"], ["shift_jis", "Japanese (Shift JIS)"], ["euc-jp", "Japanese (EUC-JP)"], ["gb18030", "Chinese (GB 18030)"], ["big5", "Chinese (Big5)"], ["euc-kr", "Korean (EUC-KR)"], ["utf-16le", "UTF-16"], ["utf-16be", "UTF-16, big end first"], ["macintosh", "Old Mac"]];

function guess(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return "utf-16le";
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return "utf-16be";
  // plain letters in UTF-16 have a zero in every second place
  const part = bytes.subarray(0, 4000), zero = [0, 0];
  part.forEach((b, i) => { if (!b) zero[i % 2]++; });
  if (zero[0] + zero[1] > part.length / 20) return zero[1] > zero[0] * 8 ? "utf-16le" : zero[0] > zero[1] * 8 ? "utf-16be" : null;
  try { new TextDecoder("utf-8", { fatal: true }).decode(bytes); return "utf-8"; } catch { return "windows-1252"; }
}
/** The text in some bytes and how it was written: { text, from }. */
export function readText(bytes, from = "auto", name = "This file") {
  const how = from === "auto" ? guess(bytes) : from;
  if (!how) problem(`${name} is not a text file.`);
  return { text: new TextDecoder(how).decode(bytes), from: how };
}
const nameOf = (id) => ENCODINGS.find(([k]) => k === id)?.[1] ?? id.toUpperCase();

export const convertEncoding = {
  kind: "files", accept: ".csv,.tsv,.txt,.srt,.sub,.html,.htm,.xml,.json,.sql,.log,.md,.ini,.vcf,.ics,text/*", many: true, auto: true, title: "Drop a text file here",
  fields: [
    { id: "from", label: "It was written as", type: "choice", options: ENCODINGS },
    { id: "bom", label: "Add a mark for Excel", type: "switch", hint: "Excel then knows that the file is UTF-8." },
    { id: "end", label: "Line ends", type: "choice", options: [["keep", "As they are"], ["n", "Unix"], ["rn", "Windows"]] },
  ],
  run: slowFiles("convertEncoding", (files, { from, bom, end }) => {
    let preview = null;
    const out = files.map(({ name, bytes }) => {
      const { text, from: was } = readText(bytes, from, name);
      const lost = (text.match(/\ufffd/g) ?? []).length;
      const t = end === "keep" ? text : text.replace(/\r\n?|\n/g, end === "rn" ? "\r\n" : "\n");
      preview ??= { text: t.slice(0, 3000), was, lost };
      return { name: `${baseName(name)}-utf8.${extOf(name) || "txt"}`, blob: new Blob([bom ? "\ufeff" : "", t.replace(/^\ufeff/, "")], { type: "text/plain" }), note: `Was ${nameOf(was)}${lost ? `, ${count(lost, "sign")} can't be read` : ""}` };
    });
    return [...out, { text: preview.text, label: "The beginning of the first one", file: "beginning.txt", note: preview.lost ? "Signs like \ufffd mean that this was not the right choice. Try another one above." : "Is every letter right? If not, choose how it was written." }];
  }),
};

// ── Ã¼ instead of ü ────────────────────────────────────────────
/** Undoes one wrong reading: text that was UTF-8 and was read as Windows-1252. null when it wasn't. */
function once(s) {
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i), b = c < 256 ? c : W1252[c]; if (b === undefined) return null; bytes[i] = b; }
  try { return new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { return null; }
}
const SPOILT = /[\u00c2-\u00f4\u0192][\u0080-\u00bf\u20ac\u201a\u0192\u201e\u2026\u2020\u2021\u02c6\u2030\u0160\u2039\u0152\u017d\u2018\u2019\u201c\u201d\u2022\u2013\u2014\u02dc\u2122\u0161\u203a\u0153\u017e\u0178]{1,3}/g;
export function unspoil(text) {
  let fixed = 0, now = text;
  for (let pass = 0; pass < 4; pass++) {
    let any = 0;
    now = now.replace(SPOILT, (m) => {
      const good = once(m);
      if (good !== null) { any++; return good; }
      // only the first part of the run belongs together
      for (let n = m.length - 1; n > 1; n--) { const g = once(m.slice(0, n)); if (g !== null) { any++; return g + m.slice(n); } }
      return m;
    });
    fixed += any;
    if (!any) break;
  }
  return { text: now, fixed };
}
export const repairGarbledText = {
  kind: "text",
  input: { label: "The garbled text", sample: "Itâ€™s a cafÃ© in ZÃ¼rich â€“ â‚¬4.50 for a crÃ¨me brÃ»lÃ©e.\nJosÃ©, BjÃ¶rk and FranÃ§ois paid with â€œplasticâ€\u009d.", placeholder: "Paste text with signs like Ã¼ or â€™." },
  output: { label: "Repaired", file: "repaired.txt" },
  run: slow("repairGarbledText", (text) => {
    const { text: out, fixed } = unspoil(text), lost = (text.match(/\ufffd/g) ?? []).length;
    if (!fixed && !lost) return { text: out, note: "Nothing in this text looks as if it was read the wrong way." };
    return { text: out, stats: [["Repaired places", count(fixed)]], note: lost ? `${count(lost, "sign")} became \ufffd before you copied the text. What they were is gone; open the file itself with the tool that changes the encoding.` : null };
  }),
};
