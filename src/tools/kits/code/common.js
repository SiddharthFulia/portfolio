// What several kits of this shelf use. Loads in node: the pictures are fetched
// when a page shows them.
import { Suspense, createElement, lazy } from "react";
import { problem } from "../../problem.js";

const Views = lazy(() => import("./views.jsx"));
/** One of the pictures in views.jsx, for the `node` of an answer. */
export const show = (what, props) => createElement(Suspense, { fallback: null }, createElement(Views, { what, ...props }));

/** Commands to copy one by one, and a file that belongs to them. */
export const commands = (list, box) => show("Commands", { list, box });

export const lines = (t) => t.replace(/\r\n?/g, "\n").split("\n");
/** 18 as ¹⁸, for a power. */
export const raised = (n) => String(n).replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);
export const count = (n) => n.toLocaleString("en-US");
export const plural = (n, one, many = `${one}s`) => `${count(n)} ${n === 1 ? one : many}`;
export const utf8 = (s) => new TextEncoder().encode(s);
/** The text in some bytes, or null when they are not UTF-8. */
export const asText = (bytes) => { try { return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes); } catch { return null; } };
export const hexOf = (bytes, between = "") => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(between);
export const quoted = (s, most = 40) => `“${s.length > most ? `${s.slice(0, most)}…` : s}”`;
export const lineAt = (text, i) => text.slice(0, i).split("\n").length;

/** JSON whose numbers keep every digit when they are written again: 12345678901234567890 and 1.0 stay. */
export const exactJson = (text) => JSON.parse(text, (_, v, at) => (typeof v === "number" && at?.source && at.source !== String(v) && JSON.rawJSON ? JSON.rawJSON(at.source) : v));
/** { … }, and neither a list nor a number that keeps its digits. */
export const isMap = (v) => !!v && typeof v === "object" && !Array.isArray(v) && !JSON.isRawJSON?.(v);
/** What to say where the browser is too old for that. */
export const digitsLost = (text) => (!JSON.rawJSON && /\d{17}/.test(text) ? "Your browser rounds numbers with more than 16 digits, so the last ones may be wrong here." : undefined);
/** The number behind what exactJson gives. */
export const numberOf = (v) => (typeof v === "number" ? v : v && typeof v === "object" && JSON.isRawJSON?.(v) ? Number(v.rawJSON) : null);

export function toB64(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 32768));
  return btoa(s);
}
/** Bytes of Base64 in either alphabet, with or without line breaks and = at the end. */
export function fromB64(text) {
  const s = text.replace(/\s+/g, "").replace(/=+$/, "");
  const bad = /[^A-Za-z0-9+/_-]/.exec(s);
  if (bad) problem(`Base64 has no ${quoted(bad[0])}. It is the character number ${bad.index + 1}.`);
  if (s.length % 4 === 1) problem("This Base64 is cut off: one character is missing or one too many.");
  return Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
}

const KINDS = [["89504e47", "a PNG picture", "png", "image/png"], ["ffd8ff", "a JPG picture", "jpg", "image/jpeg"], ["47494638", "a GIF picture", "gif", "image/gif"], ["25504446", "a PDF", "pdf", "application/pdf"], ["504b0304", "a ZIP archive or an Office file", "zip", "application/zip"], ["1f8b", "a gzip file", "gz", "application/gzip"],
  ["4944", "an MP3", "mp3", "audio/mpeg"], ["774f4632", "a WOFF2 font", "woff2", "font/woff2"], ["774f4646", "a WOFF font", "woff", "font/woff"], ["00000100", "an icon", "ico", "image/x-icon"], ["424d", "a BMP picture", "bmp", "image/bmp"], ["4f676753", "an OGG sound", "ogg", "audio/ogg"], ["7f454c46", "a Linux program", "bin", "application/octet-stream"], ["0061736d", "WebAssembly", "wasm", "application/wasm"]];
/** What some bytes look like: [name, ending, type], or null. */
export function kindOfBytes(bytes) {
  const head = hexOf(bytes.subarray(0, 12));
  if (head.startsWith("52494646")) return head.endsWith("57454250") ? ["a WebP picture", "webp", "image/webp"] : head.endsWith("57415645") ? ["a WAV sound", "wav", "audio/wav"] : null;
  if (head.slice(8, 16) === "66747970") return ["an MP4 film or a HEIC or AVIF picture", "mp4", "video/mp4"];
  return KINDS.find(([start]) => head.startsWith(start))?.slice(1) ?? null;
}
/** Bytes that are no text, as an answer. */
export const notText = (bytes) => {
  const kind = kindOfBytes(bytes);
  const cut = bytes.length > 20_000 ? ` Here are the first 20,000 of ${count(bytes.length)} bytes.` : "";
  return { text: hexOf(bytes.subarray(0, 20_000), " "), label: "Bytes in hex", mono: true, note: `${kind ? `This is not text. It starts like ${kind[0]}. "Base64 to a file" can save it.` : "These bytes are not text in UTF-8, so you see them in hex."}${cut}` };
};
const both = ["encode", "decode"];
export const wayField = (a = "Encode", b = "Decode") => ({ id: "way", label: "Direction", type: "choice", options: [[both[0], a], [both[1], b]] });
