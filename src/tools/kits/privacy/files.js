// Tools for files of any kind.
import { Zip, ZipDeflate, ZipPassThrough, gzipSync, Gzip } from "fflate";
import { baseName, extOf, sizeOf } from "../../parts/files.js";
import { num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";
import { gunzip, openArchive } from "./archive.js";
import { lock, unlock, toBase64 } from "./crypt.js";
import { HASHES, hashFile, hex } from "./hashes.js";
import { count, onFiles, show } from "./slow.js";
import { measure } from "./strength.js";
import { guessRows, wordFor } from "./passwords.js";
import { lookAtFile } from "./types.js";

const STEP = 4 << 20;
/** The same name twice in a ZIP would lose a file. */
export const different = (names) => { const seen = new Set(); return names.map((n) => { let name = n, i = 2; while (seen.has(name.toLowerCase())) name = n.replace(/(\.[^./]+)?$/, ` (${i++})$1`); seen.add(name.toLowerCase()); return name; }); };
const PACKED = /^(jpe?g|png|webp|gif|avif|heic|mp[34]|m4[av]|mov|mkv|webm|ogg|opus|flac|zip|gz|7z|rar|xz|bz2|docx|xlsx|pptx|epub|apk|jar|woff2?|locked)$/;

/** One ZIP from [{ name, file, date }], written in slices so that big files don't fill the memory. */
export async function makeZip(list, level = 6, progress = () => {}) {
  const all = list.reduce((n, f) => n + f.file.size, 0);
  if (all > 3.9e9) problem("Together these files are more than 3.9 GB, too much for one ZIP made in a web page.");
  const parts = []; let bad = null, done = 0, kept = [];
  const flush = () => { if (kept.length) parts.push(new Blob(kept)); kept = []; };
  const zip = new Zip((e, chunk) => { if (e) bad = e; else kept.push(chunk); });
  for (const { name, file, date } of list) {
    const day = new Date(date ?? file.lastModified ?? Date.now()), mtime = day.getFullYear() < 1980 || day.getFullYear() > 2099 ? new Date(1980, 0, 1) : day;
    const entry = level && !PACKED.test(extOf(name)) ? new ZipDeflate(name, { level }) : new ZipPassThrough(name);
    entry.mtime = mtime; zip.add(entry);
    if (!file.size) entry.push(new Uint8Array(0), true);
    for (let at = 0; at < file.size; at += STEP) { entry.push(new Uint8Array(await file.slice(at, at + STEP).arrayBuffer()), at + STEP >= file.size); done += Math.min(STEP, file.size - at); progress(done / (all || 1)); flush(); }
    if (bad) throw bad;
  }
  zip.end(); flush();
  return new Blob(parts, { type: "application/zip" });
}

export const zipFiles = {
  kind: "files", many: true, verb: "Make the ZIP",
  fields: [
    { id: "name", label: "Name of the ZIP", type: "text", default: "files" },
    { id: "level", label: "Make it smaller", type: "choice", options: [["6", "Normal"], ["9", "Most"], ["0", "No, only pack"]] },
  ],
  title: "Drop the files for the ZIP", note: "Any kind, as many as you like.",
  nothing: "The ZIP appears here. Photos, films and music are packed as they are, they can't get smaller.",
  run: onFiles("zipFiles", async (files, { name, level }, progress) => {
    const names = different(files.map((f) => f.name)), blob = await makeZip(files.map((file, i) => ({ name: names[i], file })), Number(level), progress), before = files.reduce((n, f) => n + f.size, 0);
    return { blob, name: `${(name || "files").replace(/\.zip$/i, "").replace(/[\\/:*?"<>|]+/g, "-").trim() || "files"}.zip`, note: `${count(files.length, "file")}, ${sizeOf(before)} before` };
  }),
};

export const gzipFiles = {
  kind: "files", many: true, each: true, verb: "Go",
  fields: (files) => [
    { id: "level", label: "Make it smaller", type: "choice", options: [["6", "Normal"], ["9", "Most"], ["1", "Fast"]], when: () => !files.length || files.some((f) => extOf(f.name) !== "gz") },
  ],
  title: "Drop files to pack, or .gz files to unpack", note: "A file that ends with .gz is unpacked, every other one is packed.",
  run: onFiles("gzipFiles", async (file, { level = "6" }, progress) => {
    const top = new Uint8Array(await file.slice(0, 2).arrayBuffer());
    if (extOf(file.name) === "gz" || extOf(file.name) === "tgz") {
      if (top[0] !== 0x1f || top[1] !== 0x8b) problem("It ends with .gz, but it is not packed with gzip.");
      return { blob: await gunzip(file, progress), name: extOf(file.name) === "tgz" ? `${baseName(file.name)}.tar` : baseName(file.name), note: `unpacked, ${sizeOf(file.size)} before` };
    }
    const parts = [], date = Math.floor((file.lastModified || 0) / 1000);
    if (!file.size) return { blob: new Blob([gzipSync(new Uint8Array(0), { mtime: date * 1000 })], { type: "application/gzip" }), name: `${file.name}.gz` };
    const g = new Gzip({ level: Number(level), filename: /^[\x20-\x7e]+$/.test(file.name) ? file.name : undefined, mtime: date > 0 ? date * 1000 : 0 }, (chunk) => parts.push(new Blob([chunk])));
    for (let at = 0; at < file.size; at += STEP) { g.push(new Uint8Array(await file.slice(at, at + STEP).arrayBuffer()), at + STEP >= file.size); progress(Math.min(1, (at + STEP) / file.size)); }
    return { blob: new Blob(parts, { type: "application/gzip" }), name: `${file.name}.gz` };
  }),
};

// ── Checksums ──────────────────────────────────────────────────
const LONG = { 8: "crc32", 32: "md5", 40: "sha1", 56: "sha224", 64: "sha256", 96: "sha384", 128: "sha512" };
/** Known checksums: one alone, or a list as sha256sum writes it. */
export function readSums(text) {
  const list = [];
  for (const line of text.split(/\r?\n/)) {
    const tag = /^\s*(MD5|SHA3?-?\d*(?:-\d+)?)\s*\((.+)\)\s*=\s*([0-9a-f]+)\s*$/i.exec(line), m = tag ? [null, tag[3], tag[2]] : /(?:^|[\s:=])([0-9a-f]{128}|[0-9a-f]{96}|[0-9a-f]{64}|[0-9a-f]{56}|[0-9a-f]{40}|[0-9a-f]{32}|[0-9a-f]{8})(?:\s+[ *]?(\S.*?))?\s*$/i.exec(line);
    if (m && LONG[m[1].length]) list.push({ sum: m[1].toLowerCase(), name: (m[2] ?? "").replace(/^\.\//, "").replace(/^.*[\\/]/, ""), ids: tag && /^sha3/i.test(tag[1]) ? [`sha3_${m[1].length * 4}`] : [LONG[m[1].length], ...(m[1].length === 64 ? ["sha3_256"] : m[1].length === 128 ? ["sha3_512"] : [])] });
  }
  return list;
}
export const fileChecksum = {
  kind: "files", many: true, auto: true,
  fields: [
    { id: "kind", label: "Checksum", type: "choice", options: [["sha256", "SHA-256"], ["sha512", "SHA-512"], ["sha1", "SHA-1"], ["md5", "MD5"], ["sha384", "SHA-384"], ["sha224", "SHA-224"], ["sha3_256", "SHA3-256"], ["sha3_512", "SHA3-512"], ["crc32", "CRC32"]] },
    { id: "known", label: "The checksum it should have", type: "area", rows: 3, placeholder: "From the page you got the file from. A whole list SHA256SUMS works too.", mono: true },
  ],
  title: "Drop files here", note: "Of any size. They are read in small pieces.",
  run: onFiles("fileChecksum", async (files, { kind, known = "" }, progress) => {
    const sums = readSums(known), rows = [], all = files.reduce((n, f) => n + f.size, 0) || 1; let done = 0, good = 0, bad = 0;
    if (known.trim() && !sums.length) problem("There is no checksum in this field. It is a long row of the digits 0 to 9 and the letters a to f.");
    for (const f of files) {
      const mine = sums.filter((s) => !s.name || s.name === f.name || (sums.length === 1 && files.length === 1)), ids = [...new Set([kind, ...mine.flatMap((s) => s.ids)])];
      const got = await hashFile(f, ids, (n) => progress?.((done + n * f.size) / all)); done += f.size;
      const hit = mine.find((s) => s.ids.some((id) => hex(got[id]) === s.sum)), used = hit ? hit.ids.find((id) => hex(got[id]) === hit.sum) : mine[0]?.ids[0] ?? kind;
      if (hit) good += 1; else if (mine.length) bad += 1;
      rows.push({ name: f.name, value: hex(got[used]), note: `${HASHES[used][0]}, ${sums.length ? (hit ? "the same" : mine.length ? "NOT the same" : "not in the list") : sizeOf(f.size)}`, ...(mine.length && { good: !!hit }) });
    }
    return {
      ...(sums.length && { big: { value: bad ? "Not the same" : good ? "The same" : "Nothing to compare", note: bad ? "The file was changed or not downloaded completely. Get it again, and from the right page." : good ? `${good === 1 ? "The file is" : `All ${good} files are`} exactly what the checksum was made from.` : "The list has other names than your files.", copy: false } }),
      list: rows, text: rows.map((r) => `${r.value}  ${r.name}`).join("\n"), label: "As sha256sum writes it", mono: true, file: `${kind.toUpperCase()}SUMS`,
    };
  }, async (r) => ({ ...r, picture: await show("Sums", { list: r.list }) })),
};

export const findEqualFiles = {
  kind: "files", many: true, least: 2, auto: true,
  fields: [{ id: "zip", label: "A ZIP without the copies", type: "switch", default: false, hint: "With one of each, the originals stay where they are." }],
  title: "Drop all files you want to compare", note: "Open a folder, select everything in it and drop it here.", short: "Add one more file to compare.",
  run: onFiles("findEqualFiles", async (files, { zip }, progress) => {
    const bySize = new Map(), groups = new Map(); files.forEach((f, i) => bySize.set(f.size, [...(bySize.get(f.size) ?? []), i]));
    const look = [...bySize.values()].filter((l) => l.length > 1).flat(), all = look.reduce((n, i) => n + files[i].size, 0) || 1; let done = 0;
    for (const i of look) { const f = files[i], sum = `${f.size} ${hex((await hashFile(f, ["sha256"], (n) => progress?.(((done + n * f.size) / all) * (zip ? 0.5 : 1)))).sha256)}`; groups.set(sum, [...(groups.get(sum) ?? []), i]); done += f.size; }
    const twice = [...groups.values()].filter((g) => g.length > 1).sort((a, b) => files[b[0]].size * (b.length - 1) - files[a[0]].size * (a.length - 1)), copies = twice.flatMap((g) => g.slice(1)), room = copies.reduce((n, i) => n + files[i].size, 0);
    const answer = {
      big: { value: copies.length ? count(copies.length, "copy", "copies") : "All different", note: copies.length ? `They take ${sizeOf(room)}. What counts is what is inside, not the name.` : `${count(files.length, "file")} looked at, no two are the same inside.`, copy: false },
      ...(copies.length && { table: { head: ["Group", "File", "Size", "Changed"], rows: twice.flatMap((g, k) => g.map((i) => [k + 1, files[i].name, sizeOf(files[i].size), files[i].lastModified ? new Date(files[i].lastModified).toISOString().slice(0, 10) : ""])), file: "equal-files.csv" }, note: "A web page can't delete files. Use the list to do it in your folder." }),
    };
    if (!zip) return answer;
    const keep = files.filter((_, i) => !copies.includes(i)), names = different(keep.map((f) => f.name));
    return [answer, { blob: await makeZip(keep.map((file, i) => ({ name: names[i], file })), 6, (n) => progress?.(0.5 + n / 2)), name: "without-copies.zip", note: count(keep.length, "file") }];
  }),
};

// ── Cut and join ───────────────────────────────────────────────
const UNIT = { KB: 1e3, MB: 1e6, GB: 1e9 };
// "film.mp4.*" would take a film.mp4 in the same folder as one of the parts, so the commands name the numbers
const inShell = (name) => `'${name.replaceAll("'", "'\\''")}'`;
export const splitFile = {
  kind: "files", each: true, verb: "Cut it",
  fields: [
    { id: "how", label: "Cut into", type: "choice", options: [["size", "Parts of a size"], ["parts", "A number of parts"]] },
    { id: "size", label: "Size of a part", type: "number", default: "20", min: 0.001, unit: (v) => v.unit, when: (v) => v.how === "size" },
    { id: "unit", label: "Unit", type: "choice", options: [["KB", "KB"], ["MB", "MB"], ["GB", "GB"]], default: "MB", when: (v) => v.how === "size" },
    { id: "parts", label: "Parts", type: "number", default: "4", min: 2, max: 999, when: (v) => v.how === "parts" },
  ],
  title: "Drop a large file", note: "It is cut into parts that fit into an email or on a stick.",
  nothing: "The parts appear here. Put them together again with Join files, or without any page: see the note under the parts.",
  async run(one, { how, size, unit, parts }) {
    if (!one.size) problem("This file is empty.");
    const each = how === "size" ? Math.round(num(size) * UNIT[unit]) : Math.ceil(one.size / num(parts));
    if (!(each >= 1)) problem("Type how large a part should be.");
    if (how === "parts" && !(Number.isInteger(num(parts)) && num(parts) >= 2)) problem("Type a whole number of parts, 2 or more.");
    const n = Math.ceil(one.size / each);
    if (n < 2) problem(`The file has ${sizeOf(one.size)} and fits into one part already. Choose a smaller size.`);
    if (n > 999) problem(`That would be ${n.toLocaleString("en-US")} parts. Choose a larger size, 999 parts are the most.`);
    const names = Array.from({ length: n }, (_, i) => `${one.name}.${String(i + 1).padStart(3, "0")}`);
    return [...names.map((name, i) => ({ blob: one.slice(i * each, (i + 1) * each, "application/octet-stream"), name })), { rows: [["Join on Windows", `copy /b ${Array.from({ length: Math.floor(n / 100) + 1 }, (_, i) => `"${one.name}.${i}*"`).join("+")} "${one.name}"`, "in the folder of the parts"], ["Join on Mac and Linux", `cat ${inShell(one.name)}.[0-9][0-9][0-9] > ${inShell(one.name)}`]] }];
  },
};
const partOf = (name) => /^(.*?)(?:\.part|\.z|part|[._ -])(\d{1,4})$/i.exec(name) ?? /^(.*?)[ ._-]*\(?(?:part\s*)?(\d{1,4})\)?(\.[^.]+)$/i.exec(name);
export const joinFiles = {
  kind: "files", many: true, order: true, least: 2, auto: true,
  fields: [
    { id: "sort", label: "Order by the number in the name", type: "switch", default: true },
    { id: "name", label: "Name of the whole file", type: "text", default: "", placeholder: "Taken from the parts" },
  ],
  title: "Drop all parts at once", note: "Such as film.mp4.001, film.mp4.002 and so on.", short: "Add the other parts.",
  async run(files, { sort, name }) {
    const list = files.map((f) => ({ f, m: partOf(f.name) })), numbered = list.every((x) => x.m);
    if (sort && numbered) list.sort((a, b) => a.m[2] - b.m[2]);
    const nums = numbered ? list.map((x) => Number(x.m[2])) : [], one = numbered && new Set(list.map((x) => x.m[1])).size === 1;
    if (sort && one) {
      const twice = nums.find((n, i) => nums.indexOf(n) !== i), gap = nums.find((n, i) => i && n > nums[i - 1] + 1);
      if (twice !== undefined) problem(`Part ${twice} is here twice. Remove one of them.`);
      if (gap !== undefined) problem(`Part ${nums[nums.indexOf(gap) - 1] + 1} is missing.`);
      if (nums[0] > 1 && nums[0] < 100) problem(`The parts begin with ${nums[0]}. Part ${nums[0] - 1} is missing.`);
    }
    const made = name?.trim() || (one ? list[0].m[1] + (list[0].m[3] ?? "") : `joined${extOf(files[0].name) ? `.${extOf(files[0].name)}` : ""}`), sizes = list.map((x) => x.f.size), odd = sort && one && sizes.slice(0, -1).some((s) => s !== sizes[0]);
    return { blob: new Blob(list.map((x) => x.f), { type: "application/octet-stream" }), name: made, note: `${count(files.length, "part")} in this order: ${list.slice(0, 4).map((x) => x.f.name).join(", ")}${files.length > 4 ? " …" : ""}${odd ? ". The parts are not equally large, so one of them may be incomplete" : ""}` };
  },
};

// ── What is it ─────────────────────────────────────────────────
export const fileType = {
  kind: "files", many: true, auto: true,
  title: "Drop files of any kind", note: "Also ones without an ending or with a wrong one.",
  async run(files) {
    const rows = await Promise.all(files.map(async (f) => {
      const d = new Uint8Array(await f.slice(0, 33000).arrayBuffer()); let inside, mime;
      if (d[0] === 0x50 && d[1] === 0x4b) try { const z = await openArchive(f); inside = z.files.map((x) => x.name); const m = z.files.find((x) => x.name === "mimetype"); if (m) mime = new TextDecoder().decode(await m.read()).trim(); } catch { /* a damaged ZIP is still a ZIP */ }
      const r = lookAtFile(d, { size: f.size, inside, mime }), ext = f.name.includes(".") ? extOf(f.name) : "";
      const fits = !r.what || r.endings === null ? null : r.endings.includes(ext);
      return { f, ...r, ext, fits, say: !r.what ? "I don't know this kind" : r.endings === null ? "no ending is wrong for a text" : !r.endings.length ? "nothing in it" : fits ? `.${ext} fits` : `${ext ? `.${ext} is wrong, ` : ""}should end with .${r.endings[0]}`, first: hex(d.subarray(0, 8)).replace(/..(?=.)/g, "$& ") };
    }));
    if (rows.length > 1) return { table: { head: ["File", "What it is", "Ending", "First bytes"], rows: rows.map((r) => [r.f.name, r.what || "unknown", r.say, r.first]), file: "file-types.csv" }, note: rows.some((r) => r.program && r.fits === false) ? "One of these is a program that hides behind another ending. Don't open it." : undefined };
    const [r] = rows;
    return { big: { value: r.what || "Unknown", note: r.program && r.fits === false ? "This is a program that hides behind another ending. Don't open it." : r.say[0].toUpperCase() + r.say.slice(1), copy: false }, rows: [["Name", r.f.name], ["Size", sizeOf(r.f.size), `${r.f.size.toLocaleString("en-US")} bytes`], ["The browser thinks", r.f.type || "nothing", "it only looks at the ending"], ["First bytes", r.first]] };
  },
};

export const fileToDataUrl = {
  kind: "files", each: true, auto: true, title: "Drop a small file", note: "Up to 5 MB: a font, an icon, a sound.",
  fields: [{ id: "as", label: "Written as", type: "choice", options: [["url", "Data URL"], ["css", "CSS"], ["html", "HTML"], ["base64", "Base64 only"]] }],
  async run(f, { as }) {
    if (f.size > 5e6) problem(`This file has ${sizeOf(f.size)}. Above 5 MB a data URL slows every page down: link to the file instead.`);
    const data = toBase64(new Uint8Array(await f.arrayBuffer())), type = f.type || ({ woff2: "font/woff2", woff: "font/woff", ttf: "font/ttf", otf: "font/otf" }[extOf(f.name)] ?? "application/octet-stream"), url = `data:${type};base64,${data}`, name = baseName(f.name).replace(/[^\w-]+/g, "-"), esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    const text = as === "base64" ? data : as === "url" ? url : as === "css" ? (type.startsWith("font/") ? `@font-face {\n  font-family: "${name}";\n  src: url("${url}");\n}` : `.${/^\d/.test(name) ? "file-" : ""}${name} { background-image: url("${url}"); }`)
      : type.startsWith("image/") ? `<img src="${url}" alt="">` : type.startsWith("audio/") ? `<audio controls src="${url}"></audio>` : type.startsWith("video/") ? `<video controls src="${url}"></video>` : `<a download="${esc(f.name)}" href="${url}">${esc(f.name)}</a>`;
    return { text, label: { url: "Data URL", css: "CSS", html: "HTML", base64: "Base64" }[as], mono: true, file: `${name}.txt`, stats: [["File", sizeOf(f.size)], ["As text", sizeOf(text.length)], ["Type", type]], ...(f.size > 50e3 && { note: "It is a third larger than the file, and the browser can't keep it for the next page. Worth it only for small files." }) };
  },
};

// ── Locked files ───────────────────────────────────────────────
export const LOST = "A lost password means a lost file: nobody can open it again, not even me. Try it once with Decrypt a file before you delete the original.";
export const encryptFile = {
  kind: "files", many: true, each: true, verb: "Lock it",
  fields: [
    { id: "password", label: "Password", type: "password", default: "" },
    { id: "again", label: "The same password again", type: "password", default: "" },
  ],
  title: "Drop the files to lock", note: "They stay on your device. The locked copy is a new file.", nothing: LOST,
  async run(file, { password, again }, { progress, signal } = {}) {
    if (!password) problem("Type a password first. Long is what counts: six random words are very good.");
    if (password !== again) problem("The two passwords are not the same. Type the second one once more.");
    const { bits } = measure(password), blob = await lock(file, { name: file.name, type: file.type }, password, progress, signal);
    return [{ blob, name: `${file.name}.locked`, note: `The password is ${wordFor(bits).toLowerCase()}. To guess it takes ${guessRows(bits + 4)[1][1]}` }, { note: `${LOST} Locked with AES-256-GCM, the key made with 600,000 rounds of PBKDF2. The name of the file is locked too; its size is not hidden.` }];
  },
};
export const decryptFile = {
  kind: "files", many: true, each: true, accept: "", verb: "Open it",
  fields: [{ id: "password", label: "Password", type: "password", default: "", wide: true }],
  title: "Drop a locked file", note: "It ends with .locked and was made with Encrypt a file.",
  async run(file, { password }, { progress, signal } = {}) {
    const r = await unlock(file, password, progress, signal);
    return { blob: r.blob, name: r.name || file.name.replace(/\.locked$/, "") || "file", note: "Opened. Nothing in it was changed." };
  },
};
