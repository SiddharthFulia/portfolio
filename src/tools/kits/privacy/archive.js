// Looks into archives without unpacking them: ZIP (also the big ones, ZIP64),
// TAR, and both of them packed with gzip. Only the list is read at first; a file
// is unpacked when somebody wants it.
import { Gunzip, inflateSync } from "fflate";
import { problem } from "../../problem.js";
import { hashOf } from "./hashes.js";

// How ZIP programs wrote names before UTF-8 (code page 437)
const OLD = "ÇüéâäàåçêëèïîìÄÅÉæÆôöòûùÿÖÜ¢£¥₧ƒáíóúñÑªº¿⌐¬½¼¡«»░▒▓│┤╡╢╖╕╣║╗╝╜╛┐└┴┬├─┼╞╟╚╔╩╦╠═╬╧╨╤╥╙╘╒╓╫╪┘┌█▄▌▐▀αßΓπΣσµτΦΘΩδ∞φε∩≡±≥≤⌠⌡÷≈°∙·√ⁿ²■ ";
const nameOf = (bytes, utf8) => { try { return new TextDecoder("utf-8", { fatal: !utf8 }).decode(bytes); } catch { return Array.from(bytes, (b) => (b < 128 ? String.fromCharCode(b) : OLD[b - 128])).join(""); } };
const bytesAt = async (blob, from, to) => new Uint8Array(await blob.slice(from, to).arrayBuffer());
const view = (b) => new DataView(b.buffer, b.byteOffset, b.byteLength);
const WAYS = { 1: "shrink", 6: "implode", 9: "Deflate64", 12: "bzip2", 14: "LZMA", 93: "Zstandard", 95: "XZ", 98: "PPMd", 99: "AES" };

async function readZip(blob) {
  const back = Math.min(blob.size, 65557 + 20), tail = await bytesAt(blob, blob.size - back, blob.size), t = view(tail);
  let end = -1;
  // the same four bytes can stand in the comment behind it, so the one whose comment ends with the file counts first
  for (let i = tail.length - 22; i >= 0; i--) if (t.getUint32(i, true) === 0x06054b50) { if (i + 22 + t.getUint16(i + 20, true) === tail.length) { end = i; break; } if (end < 0) end = i; }
  if (end < 0) problem("The end of this ZIP is missing, and with it the list of files. It was probably not downloaded completely.");
  let many = t.getUint16(end + 10, true), size = t.getUint32(end + 12, true), from = t.getUint32(end + 16, true), endAt = blob.size - back + end;
  if (t.getUint16(end + 4, true) !== 0 && t.getUint16(end + 4, true) !== 0xffff) problem("This ZIP was cut into several files. Put them together first.");
  if ((many === 0xffff || size === 0xffffffff || from === 0xffffffff) && end >= 20 && t.getUint32(end - 20, true) === 0x07064b50) {
    const at = Number(t.getBigUint64(end - 12, true)), b = view(await bytesAt(blob, at, at + 56));
    if (b.byteLength >= 56 && b.getUint32(0, true) === 0x06064b50) { many = Number(b.getBigUint64(32, true)); size = Number(b.getBigUint64(40, true)); from = Number(b.getBigUint64(48, true)); endAt = at; }
  }
  // something can stand in front of a ZIP, such as the program of a file that unpacks itself
  const shift = endAt - size - from; if (shift < 0) problem("The list of files in this ZIP is damaged.");
  const list = await bytesAt(blob, from + shift, from + shift + size), l = view(list), out = [];
  for (let i = 0; i + 46 <= list.length && l.getUint32(i, true) === 0x02014b50;) {
    const sum = l.getUint32(i + 16, true), flags = l.getUint16(i + 8, true), how = l.getUint16(i + 10, true), time = l.getUint32(i + 12, true), n = l.getUint16(i + 28, true), x = l.getUint16(i + 30, true), c = l.getUint16(i + 32, true);
    let packed = l.getUint32(i + 20, true), full = l.getUint32(i + 24, true), at = l.getUint32(i + 42, true), name = nameOf(list.subarray(i + 46, i + 46 + n), !!(flags & 0x800));
    for (let e = i + 46 + n; e + 4 <= i + 46 + n + x;) {
      const id = l.getUint16(e, true), long = l.getUint16(e + 2, true); let p = e + 4;
      if (id === 1) { if (full === 0xffffffff) { full = Number(l.getBigUint64(p, true)); p += 8; } if (packed === 0xffffffff) { packed = Number(l.getBigUint64(p, true)); p += 8; } if (at === 0xffffffff) at = Number(l.getBigUint64(p, true)); }
      else if (id === 0x7075 && long > 5) name = nameOf(list.subarray(e + 9, e + 4 + long), true);
      e += 4 + long;
    }
    name = name.replace(/\\/g, "/");
    const day = time >>> 16, date = day ? new Date(1980 + (day >> 9), ((day >> 5) & 15) - 1, day & 31, (time >> 11) & 31, (time >> 5) & 63, (time & 31) * 2) : null;
    out.push({ name, size: full, packed, date, folder: name.endsWith("/"), locked: !!(flags & 1), read: async () => {
      if (flags & 1) problem(`${name} is locked with a password. This page can't open locked ZIPs, the program that made it can.`);
      if (how !== 0 && how !== 8) problem(`${name} is packed with ${WAYS[how] ?? `method ${how}`}, which this page can't unpack. 7-Zip can.`);
      const head = view(await bytesAt(blob, at + shift, at + shift + 30));
      if (head.byteLength < 30 || head.getUint32(0, true) !== 0x04034b50) problem(`${name} is not where the list says. The ZIP is damaged.`);
      const start = at + shift + 30 + head.getUint16(26, true) + head.getUint16(28, true), raw = await bytesAt(blob, start, start + packed);
      let data; try { data = how ? inflateSync(raw, { out: new Uint8Array(full) }) : raw; } catch { problem(`${name} is damaged and can't be unpacked.`); }
      if (data.length !== full || view(hashOf("crc32", data)).getUint32(0) !== sum) problem(`${name} is damaged: its checksum is wrong.`);
      return data;
    } });
    i += 46 + n + x + c;
  }
  if (out.length !== many && many < 0xffff) problem(`The list names ${many} files, and I can read ${out.length}. The ZIP is damaged.`);
  return out;
}

async function readTar(blob) {
  const out = []; let at = 0, long = "", over = {};
  const text = (b) => { const e = b.indexOf(0); return nameOf(e < 0 ? b : b.subarray(0, e), false); };
  const number = (b) => (b[0] & 0x80 ? b.subarray(1).reduce((n, x) => n * 256 + x, b[0] & 0x7f) : parseInt(text(b).trim() || "0", 8));
  while (at + 512 <= blob.size) {
    const h = await bytesAt(blob, at, at + 512);
    if (h.every((x) => !x)) break;
    const sum = h.reduce((n, x, i) => n + (i >= 148 && i < 156 ? 32 : x), 0);
    if (sum !== number(h.subarray(148, 156))) problem(out.length ? `This archive is damaged after ${out[out.length - 1].name}.` : "This is not a TAR archive.");
    const kind = String.fromCharCode(h[156]), size = over.size !== undefined && !"xg".includes(kind) ? Number(over.size) : number(h.subarray(124, 136)), start = at + 512, more = text(h.subarray(257, 262)) === "ustar" && h[263] === 48 ? text(h.subarray(345, 500)) : "";
    at = start + Math.ceil(size / 512) * 512;
    if (kind === "L") { long = text(await bytesAt(blob, start, start + size)); continue; }
    if (kind === "x") { over = {}; const b = await bytesAt(blob, start, start + size); for (let i = 0; i < b.length;) { const sp = b.indexOf(32, i), n = parseInt(nameOf(b.subarray(i, sp), false), 10); if (!n) break; const [, k, v] = /^([^=]+)=([^]*?)\n?$/.exec(nameOf(b.subarray(sp + 1, i + n), true)) ?? []; if (k) over[k] = v; i += n; } continue; }
    if (kind === "g" || kind === "K") continue;
    const name = over.path || long || (more ? `${more}/` : "") + text(h.subarray(0, 100)), folder = kind === "5" || name.endsWith("/");
    if (folder || "07\0".includes(kind)) out.push({ name: folder && !name.endsWith("/") ? `${name}/` : name, size: folder ? 0 : size, packed: size, date: new Date(number(h.subarray(136, 148)) * 1000), folder, read: async () => { if (start + size > blob.size) problem(`The end of ${name} is missing.`); return bytesAt(blob, start, start + size); } });
    long = ""; over = {};
  }
  return out;
}

/** Unpacks a gzip file in slices. */
export async function gunzip(blob, progress = () => {}, most = 2e9) {
  const parts = []; let size = 0, done = false;
  const g = new Gunzip((chunk, last) => { parts.push(chunk.slice()); size += chunk.length; if (last) done = true; });
  try { for (let at = 0; at < blob.size; at += 1 << 20) { g.push(await bytesAt(blob, at, at + (1 << 20)), at + (1 << 20) >= blob.size); progress(Math.min(1, (at + (1 << 20)) / blob.size)); if (size > most) problem("Unpacked, this is more than 2 GB. That is too much for a web page."); } }
  catch (e) { if (e.name === "Problem") throw e; problem("This gzip file is damaged or its end is missing."); }
  if (!done && !size && blob.size > 20) problem("This gzip file is damaged or its end is missing.");
  return new Blob(parts);
}

/** { kind, files: [{ name, size, packed, date, folder, locked, read() }] } */
export async function openArchive(file, progress) {
  const top = await bytesAt(file, 0, 512), is = (...b) => b.every((x, i) => top[i] === x);
  if (is(0x50, 0x4b, 3, 4) || is(0x50, 0x4b, 5, 6)) return { kind: "ZIP", files: await readZip(file) };
  if (is(0x1f, 0x8b)) {
    const inside = await gunzip(file, progress), h = await bytesAt(inside, 0, 512), tar = nameOf(h.subarray(257, 262), false) === "ustar" || /\.(tgz|tar\.gz)$/i.test(file.name);
    if (tar) return { kind: "TAR packed with gzip", files: await readTar(inside) };
    const named = top[3] & 8 ? nameOf(top.subarray(10, top.indexOf(0, 10)), false) : "";
    return { kind: "gzip", files: [{ name: named || file.name.replace(/\.gz$/i, "") || "file", size: inside.size, packed: file.size, date: null, folder: false, read: async () => new Uint8Array(await inside.arrayBuffer()) }] };
  }
  if (nameOf(top.subarray(257, 262), false) === "ustar" || /\.tar$/i.test(file.name)) return { kind: "TAR", files: await readTar(file) };
  if (is(0x4d, 0x5a)) { try { return { kind: "ZIP inside a program", files: await readZip(file) }; } catch { problem("This is a program. There is no ZIP inside it."); } }
  if (is(0x52, 0x61, 0x72, 0x21)) problem("This is a RAR archive. Web pages can't open those: 7-Zip can, and it is free.");
  if (is(0x37, 0x7a, 0xbc, 0xaf)) problem("This is a 7z archive. This page can't open those, the program 7-Zip can.");
  if (is(0xfd, 0x37, 0x7a, 0x58) || is(0x42, 0x5a, 0x68) || is(0x28, 0xb5, 0x2f, 0xfd)) problem("This is packed in a way that this page can't open. 7-Zip can.");
  const end = await bytesAt(file, Math.max(0, file.size - 22), file.size);
  if (view(end).byteLength === 22 && view(end).getUint32(0, true) === 0x06054b50) return { kind: "ZIP", files: await readZip(file) };
  return problem("This is not a ZIP, TAR or gzip file.");
}
