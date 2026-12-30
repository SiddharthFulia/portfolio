// Locks a file or a text with a password. Only Web Crypto is used, nothing of my own.
//
// ── The format, version 1 ──────────────────────────────────────
// So that a file can be opened in many years, also without this page.
// Numbers are written with the highest byte first.
//
//   byte  0   6 bytes   the letters LOCKED (4c 4f 43 4b 45 44)
//   byte  6   1 byte    version of this format: 1
//   byte  7   1 byte    0, kept free
//   byte  8   4 bytes   rounds of PBKDF2 (600,000 today)
//   byte 12   16 bytes  salt, random
//   byte 28   7 bytes   start of every nonce, random
//   byte 35   4 bytes   size of a slice before locking (1,048,576 today)
//   byte 39   …         the slices, one after the other
//
// The key: PBKDF2 with HMAC-SHA-256 over the password (Unicode NFC, UTF-8),
// the salt and the rounds, 32 bytes long.
//
// What is locked: 4 bytes with the length of a JSON text, that JSON in UTF-8
// ({"name": "…", "type": "…"}, so the name of the file is hidden too), then
// the file. All of it is cut into slices of the given size; only the last one
// may be shorter.
//
// Each slice: AES-256-GCM, its tag of 16 bytes behind it. The nonce of 12 bytes
// is the 7 random bytes, the number of the slice (4 bytes, from 0) and one byte
// that is 1 for the last slice and 0 for all others. The first 39 bytes of the
// file are the additional data of every slice. So nothing can be changed, put
// in another order or cut off without being noticed (the STREAM construction).
//
// A locked text is the same thing in Base64, between two lines with dashes.
// scripts/tool-cases/privacy.mjs has a file locked by python to open.
// ───────────────────────────────────────────────────────────────
import { problem } from "../../problem.js";

export const ROUNDS = 600_000;
const LETTERS = [0x4c, 0x4f, 0x43, 0x4b, 0x45, 0x44], HEAD = 39, SLICE = 1 << 20, TAG = 16;
const utf8 = (s) => new TextEncoder().encode(s);
const random = (n) => crypto.getRandomValues(new Uint8Array(n));

async function keyOf(password, salt, iterations, use) {
  const base = await crypto.subtle.importKey("raw", utf8(password.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, base, { name: "AES-GCM", length: 256 }, false, [use]);
}
const wayOf = (head, n, last) => { const iv = new Uint8Array(12); iv.set(head.subarray(28, 35)); new DataView(iv.buffer).setUint32(7, n); iv[11] = last ? 1 : 0; return { name: "AES-GCM", iv, additionalData: head, tagLength: 128 }; };

/** A Blob with the locked file. `file` is a Blob or bytes. */
export async function lock(file, { name = "", type = "" }, password, progress = () => {}, signal) {
  if (!password) problem("Type a password first.");
  const head = new Uint8Array(HEAD), view = new DataView(head.buffer);
  head.set(LETTERS); head[6] = 1; view.setUint32(8, ROUNDS); head.set(random(16), 12); head.set(random(7), 28); view.setUint32(35, SLICE);
  const key = await keyOf(password, head.slice(12, 28), ROUNDS, "encrypt");
  const about = utf8(JSON.stringify({ name, type })), length = new Uint8Array(4);
  new DataView(length.buffer).setUint32(0, about.length);
  const plain = new Blob([length, about, file]), out = [head];
  for (let at = 0, n = 0; at < plain.size; at += SLICE, n++) {
    signal?.throwIfAborted();
    const slice = await plain.slice(at, at + SLICE).arrayBuffer();
    out.push(new Blob([await crypto.subtle.encrypt(wayOf(head, n, at + SLICE >= plain.size), key, slice)]));
    progress(Math.min(1, (at + SLICE) / plain.size));
  }
  return new Blob(out, { type: "application/octet-stream" });
}

/** { name, type, blob } of a locked file. */
export async function unlock(file, password, progress = () => {}, signal) {
  const head = new Uint8Array(await file.slice(0, HEAD).arrayBuffer());
  if (!LETTERS.every((c, i) => head[i] === c)) problem("This was not locked with this tool, so it can't be opened here.");
  if (file.size < HEAD + TAG + 4) problem("The end is missing: only the beginning of a locked file is here.");
  const view = new DataView(head.buffer), rounds = view.getUint32(8), size = view.getUint32(35);
  if (head[6] !== 1) problem(`This was locked with version ${head[6]} of the format. This page knows version 1.`);
  if (!rounds || rounds > 20_000_000 || size < 1024 || size > 1 << 28) problem("The beginning of this file is damaged.");
  if (!password) problem("Type the password it was locked with.");
  const key = await keyOf(password, head.slice(12, 28), rounds, "decrypt"), out = [];
  for (let at = HEAD, n = 0; at < file.size; at += size + TAG, n++) {
    signal?.throwIfAborted();
    const slice = await file.slice(at, at + size + TAG).arrayBuffer();
    try { out.push(new Blob([await crypto.subtle.decrypt(wayOf(head, n, at + size + TAG >= file.size), key, slice)])); }
    catch { problem(n ? "The password is right, but a part of the file is missing or was changed. It can't be opened." : "This password does not open it. Check capital letters and spaces. If the password is right, the file was changed on its way."); }
    progress(Math.min(1, (at + size + TAG) / file.size));
  }
  const plain = new Blob(out), long = new DataView(await plain.slice(0, 4).arrayBuffer()).getUint32(0);
  const { name = "", type = "" } = JSON.parse(await plain.slice(4, 4 + long).text());
  return { name, type, blob: plain.slice(4 + long, plain.size, type) };
}

// ── As text ────────────────────────────────────────────────────
export const toBase64 = (bytes) => { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };
export const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
const BEGIN = "-----BEGIN LOCKED TEXT-----", END = "-----END LOCKED TEXT-----";

export async function lockText(text, password) {
  const bytes = new Uint8Array(await (await lock(utf8(text), { type: "text/plain" }, password)).arrayBuffer());
  return `${BEGIN}\n${toBase64(bytes).replace(/.{1,64}/g, "$&\n")}${END}`;
}
export async function unlockText(locked, password) {
  const inside = locked.replace(/^[^]*?-{3,}\s*BEGIN LOCKED TEXT\s*-{3,}/, "").replace(/-{3,}\s*END LOCKED TEXT[^]*$/, "").replace(/[\s>]+/g, "");
  let bytes;
  try { bytes = fromBase64(inside); } catch { problem("This is not a locked text, or some of its signs were changed. Copy all of it, with the lines BEGIN and END."); }
  const { blob } = await unlock(new Blob([bytes]), password);
  return blob.text();
}
