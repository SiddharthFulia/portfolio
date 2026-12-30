// Names and sizes of files.
export const sizeOf = (n) => (n < 1000 ? `${n} B` : n < 1e6 ? `${(n / 1e3).toFixed(n < 1e4 ? 1 : 0)} KB` : n < 1e9 ? `${(n / 1e6).toFixed(n < 1e7 ? 2 : 1)} MB` : `${(n / 1e9).toFixed(2)} GB`);
export const baseName = (name) => name.replace(/\.[^.]+$/, "") || "file";
export const NO_TEXT = (name) => `${name} holds no plain text. ${/\.xls[xmb]?$/i.test(name) ? "Excel to CSV opens it." : "Save it as .txt first, or copy the words out of it."}`;
export const extOf = (name) => /\.([^.]+)$/.exec(name)?.[1].toLowerCase() ?? "";
/** { text, old } of a file that was saved in any of the usual ways; old means Windows text, a guess. null when it is no text at all. */
export async function textFrom(file) {
  const b = new Uint8Array(await file.arrayBuffer()), wide = b[0] === 0xff && b[1] === 0xfe ? "utf-16le" : b[0] === 0xfe && b[1] === 0xff ? "utf-16be" : "";
  if (wide) return { text: new TextDecoder(wide).decode(b) };
  if (/^(%PDF-|PK\x03\x04|\{\\rtf)/.test(String.fromCharCode(...b.subarray(0, 5))) || b.subarray(0, 4000).includes(0)) return null;
  try { return { text: new TextDecoder("utf-8", { fatal: true }).decode(b) }; } catch { return { text: new TextDecoder("windows-1252").decode(b), old: true }; }
}
