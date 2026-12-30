// Text into other alphabets and back.
import { problem } from "../../problem.js";
import { asText, count, fromB64, hexOf, lines, notText, quoted, show, toB64, utf8, wayField } from "./common.js";
import { ALIASES, NAMED, NAME_OF } from "./entities.js";
import { imitates, sentAs, shownAs } from "./punycode.js";

const sizes = (a, b) => [["Before", `${count(a)} bytes`], ["After", `${count(b)} bytes`], ["Change", a ? `${b >= a ? "+" : ""}${Math.round((100 * b) / a - 100)}%` : "0%"]];
const mono = { mono: true };
const bytesOut = (bytes, file = "decoded.txt") => { const text = asText(bytes); return text == null ? notText(bytes) : { text, file, label: "Text" }; };

// ── Base64, RFC 4648 ───────────────────────────────────────────
export const base64 = {
  kind: "text", input: { demo: true, label: "Text or Base64", sample: "Hello, wörld! 👋", mono: true },
  fields: [
    wayField(),
    { id: "safe", label: "Safe for addresses: - and _ instead of + and /", type: "switch", when: (v) => v.way === "encode" },
    { id: "wrap", label: "New line after 76 characters, as in mail", type: "switch", when: (v) => v.way === "encode" },
  ],
  output: { label: "Base64", file: "base64.txt", ...mono },
  run(text, { way, safe, wrap }) {
    if (way === "decode") return bytesOut(fromB64(text.replace(/^\s*data:[^,]*;base64,/i, "")));
    const bytes = utf8(text);
    let out = toB64(bytes);
    if (safe) out = out.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    if (wrap) out = out.replace(/.{76}(?=.)/g, "$&\n");
    return { text: out, stats: sizes(bytes.length, out.length) };
  },
};

// ── Base32, RFC 4648 and Crockford ─────────────────────────────
const B32 = { std: "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567", hex: "0123456789ABCDEFGHIJKLMNOPQRSTUV", crock: "0123456789ABCDEFGHJKMNPQRSTVWXYZ" };
export function toB32(bytes, kind = "std") {
  let bits = 0, n = 0, out = "";
  for (const b of bytes) { n = ((n << 8) | b) & 0xfff; bits += 8; while (bits >= 5) { bits -= 5; out += B32[kind][(n >> bits) & 31]; } }
  if (bits) out += B32[kind][(n << (5 - bits)) & 31];
  return kind === "crock" ? out : out.padEnd(Math.ceil(out.length / 8) * 8, "=");
}
export function fromB32(text, kind = "std") {
  let s = text.toUpperCase().replace(/\s+/g, "").replace(/=+$/, "");
  if (kind === "crock") s = s.replace(/-/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  const out = new Uint8Array(Math.floor((s.length * 5) / 8));
  let bits = 0, n = 0, at = 0;
  for (let i = 0; i < s.length; i++) {
    const v = B32[kind].indexOf(s[i]);
    if (v < 0) problem(`${quoted(s[i])} is not a character of this alphabet. It is number ${i + 1}.`);
    n = ((n << 5) | v) & 0xfff; bits += 5;
    if (bits >= 8) { bits -= 8; out[at++] = (n >> bits) & 255; }
  }
  if ([1, 3, 6].includes(s.length % 8)) problem("This Base32 is cut off: a character is missing at the end.");
  return out;
}
export const base32 = {
  kind: "text", input: { demo: true, label: "Text or Base32", sample: "foobar", mono: true },
  fields: [wayField(), { id: "kind", label: "Alphabet", type: "choice", options: [["std", "Standard"], ["hex", "Hex"], ["crock", "Crockford"]] }],
  output: { label: "Base32", file: "base32.txt", ...mono },
  run(text, { way, kind }) {
    if (way === "decode") return bytesOut(fromB32(text, kind));
    const bytes = utf8(text), out = toB32(bytes, kind);
    return { text: out, stats: sizes(bytes.length, out.length), note: { std: "A to Z and 2 to 7. The secrets of sign-in apps are written like this.", hex: "0 to 9 and A to V. Sorting the text sorts the bytes too.", crock: "No I, L, O and U, so it can be read aloud. Small letters and mixed up ones are understood." }[kind] };
  },
};

// ── Base58, the alphabet of Bitcoin ────────────────────────────
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const digits = (from, base, to) => { const out = []; for (let d of from) { for (let i = 0; i < out.length; i++) { d += out[i] * base; out[i] = d % to; d = Math.floor(d / to); } while (d) { out.push(d % to); d = Math.floor(d / to); } } return out.reverse(); };
const leading = (list, v) => { let n = 0; while (n < list.length && list[n] === v) n++; return n; };
export const base58 = {
  kind: "text", input: { demo: true, label: "Text or Base58", sample: "Hello World!", mono: true },
  fields: [wayField(), { id: "as", label: "The bytes are", type: "choice", options: [["text", "Text"], ["hex", "Hex"]] }],
  output: { label: "Base58", file: "base58.txt", ...mono },
  run(text, { way, as }) {
    const s = way === "decode" || as === "hex" ? text.replace(/\s+/g, "") : text;
    if (s.length > 4000) problem("Base58 is made for short things such as keys and addresses. This is longer than 4,000 characters.");
    if (way === "decode") {
      const at = [...s].findIndex((c) => !B58.includes(c));
      if (at >= 0) problem(`Base58 has no ${quoted([...s][at])}. The letters 0, O, I and l are left out because they look alike.`);
      const list = [...s].map((c) => B58.indexOf(c));
      const bytes = Uint8Array.from([...Array(leading(list, 0)).fill(0), ...digits(list, 58, 256)]);
      return as === "hex" ? { text: hexOf(bytes), label: "Hex", stats: [["Bytes", count(bytes.length)]] } : bytesOut(bytes);
    }
    const bytes = as === "hex" ? bytesOf(s, 16) : utf8(s);
    return { text: "1".repeat(leading(bytes, 0)) + digits(bytes, 256, 58).map((d) => B58[d]).join(""), stats: [["Bytes", count(bytes.length)]] };
  },
};

// ── Bytes as numbers ───────────────────────────────────────────
const BASES = { hex: [16, 2, "hex"], bin: [2, 8, "binary"], oct: [8, 3, "octal"], dec: [10, 1, "decimal"] };
const DIGITS = { 16: "0-9a-f", 8: "0-7", 2: "01", 10: "0-9" };
function bytesOf(text, base) {
  const wide = { 16: 2, 2: 8 }[base];
  const s = text.trim().replace(/\\x|\b0x|\b0b|\b0o/gi, " ").replace(/[,;:\s]+/g, " ").trim();
  const bad = new RegExp(`[^${DIGITS[base]} ]`, "i").exec(s);
  if (bad) problem(`${quoted(bad[0])} is not a digit of a ${{ 16: "hex", 2: "binary", 8: "octal", 10: "decimal" }[base]} number.`);
  const parts = wide ? s.split(" ").flatMap((p) => { if (p.length % wide && p.length > wide) problem(`${quoted(p)} can't be cut into bytes of ${wide} digits.`); return p.match(new RegExp(`.{1,${wide}}`, "g")) ?? []; }) : s.split(" ");
  return Uint8Array.from(parts.filter(Boolean), (p) => { const n = parseInt(p, base); if (n > 255) problem(`${quoted(p)} is larger than a byte. A byte goes up to ${(255).toString(base)}.`); return n; });
}
export const hexEncode = {
  kind: "text", input: { demo: true, label: "Text or bytes", sample: "Hi ✓", mono: true },
  fields: [
    wayField("Text to bytes", "Bytes to text"),
    { id: "base", label: "Bytes as", type: "choice", options: [["hex", "Hex"], ["bin", "Binary"], ["dec", "Decimal"], ["oct", "Octal"]] },
    { id: "between", label: "Written", type: "choice", options: [["space", "48 69"], ["none", "4869"], ["comma", "0x48, 0x69"], ["slash", "\\x48\\x69"]], when: (v) => v.way === "encode" && v.base === "hex" },
  ],
  output: { label: "Bytes", file: "bytes.txt", ...mono },
  run(text, { way, base, between }) {
    const [n, width] = BASES[base];
    if (way === "decode") { const bytes = bytesOf(text, n); if (!bytes.length) problem("There are no bytes in this text."); return bytesOut(bytes); }
    const bytes = utf8(text), list = Array.from(bytes, (b) => b.toString(n).padStart(width, "0"));
    const out = base !== "hex" || between === "space" ? list.join(" ") : between === "none" ? list.join("") : between === "comma" ? list.map((b) => `0x${b}`).join(", ") : list.map((b) => `\\x${b}`).join("");
    return { text: out, stats: [["Characters", count([...text].length)], ["Bytes in UTF-8", count(bytes.length)]], node: [...text].length <= 24 ? show("Bytes", { list: [...text].map((c) => [c, Array.from(utf8(c), (b) => b.toString(n).padStart(width, "0"))]) }) : undefined };
  },
};

// ── Addresses, RFC 3986 ────────────────────────────────────────
const strict = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
export const urlEncode = {
  kind: "text", input: { demo: true, label: "Text or address", sample: "coffee & cake for 2 / 50% off, Zürich", mono: true },
  fields: [
    wayField(),
    { id: "what", label: "It is", type: "choice", options: [["part", "One value"], ["form", "A form field"], ["all", "A whole address"]], when: (v) => v.way === "encode" },
    { id: "plus", label: "Read + as a space", type: "switch", when: (v) => v.way === "decode" },
  ],
  output: { label: "Result", file: "url.txt", ...mono },
  run(text, { way, what, plus }) {
    if (way === "encode") {
      const s = text.toWellFormed();
      const out = what === "all" ? encodeURI(s).replace(/%25(?=[0-9a-f]{2})/gi, "%") : what === "form" ? strict(s).replace(/%20/g, "+").replace(/%2A/g, "*").replace(/~/g, "%7E") : strict(s);
      return { text: out, note: what === "all" ? "Signs that build an address, such as / ? & and #, stay. What was encoded already stays too." : what === "form" ? "A space becomes +, as browsers send forms." : undefined };
    }
    const broken = /%(?![0-9a-f]{2})/i.exec(text);
    if (broken) problem(`The % at character ${broken.index + 1} has no two hex digits after it. A percent sign itself is written %25.`);
    const s = plus ? text.replace(/\+/g, " ") : text;
    let odd = 0;
    const out = s.replace(/(?:%[0-9a-f]{2})+/gi, (run) => {
      try { return decodeURIComponent(run); } catch { odd += 1; return new TextDecoder("windows-1252").decode(Uint8Array.from(run.match(/[0-9a-f]{2}/gi), (h) => parseInt(h, 16))); }
    });
    const twice = /%[0-9a-f]{2}/i.test(out);
    return { text: out, note: odd ? "Some of it is not UTF-8. It was read in the old Western alphabet (Windows-1252), which is a guess." : twice ? "There is still something encoded in it. If it was encoded twice, decode the result once more." : undefined };
  },
};

// ── HTML entities ──────────────────────────────────────────────
const OLD = { 128: 8364, 130: 8218, 131: 402, 132: 8222, 133: 8230, 134: 8224, 135: 8225, 136: 710, 137: 8240, 138: 352, 139: 8249, 140: 338, 142: 381, 145: 8216, 146: 8217, 147: 8220, 148: 8221, 149: 8226, 150: 8211, 151: 8212, 152: 732, 153: 8482, 154: 353, 155: 8250, 156: 339, 158: 382, 159: 376 };
const rare = (name) => (typeof DOMParser === "undefined" ? null : new DOMParser().parseFromString(`<!doctype html><title>&${name};</title>`, "text/html").title);
// These are read without their semicolon too, as in &copy 2024. Followed by a letter, a digit
// or = they are more likely a part of an address, as in ?a=1&region=2, and stay.
const LOOSE = new Set([..."amp lt gt quot AMP LT GT QUOT COPY REG".split(" "), ...Object.keys(NAMED).filter((k) => NAMED[k] > 0x9f && NAMED[k] < 0x100 && !ALIASES.has(k))]);
export function decodeEntities(text, unknown = () => {}) {
  return text.replace(/&(?:#(\d{1,9});?|#x([\da-f]{1,8});?|([a-z][a-z\d]*)(;|(?![a-z\d=])))/gi, (all, dec, hex, name, end) => {
    if (name) {
      if (!end && !LOOSE.has(name)) return all;
      if (Object.hasOwn(NAMED, name)) return String.fromCodePoint(NAMED[name]);
      const got = rare(name);
      if (got && got !== all) return got;
      unknown(all);
      return all;
    }
    const n = dec ? Number(dec) : parseInt(hex, 16);
    return !n || n > 0x10ffff || (n >= 0xd800 && n < 0xe000) ? "\ufffd" : String.fromCodePoint(OLD[n] ?? n);
  });
}
const MUST = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const htmlEntities = {
  kind: "text", input: { demo: true, label: "Text or HTML", sample: '<a href="/café">Fish & chips, 5 €</a>', mono: true },
  fields: [wayField("Escape", "Read"), { id: "scope", label: "Escape", type: "choice", options: [["must", "What HTML needs"], ["names", "Signs by name"], ["numbers", "All but ASCII"]], when: (v) => v.way === "encode" }],
  output: { label: "Result", file: "entities.txt", ...mono },
  run(text, { way, scope }) {
    if (way === "decode") {
      const odd = new Set();
      const out = decodeEntities(text, (e) => odd.add(e));
      return { text: out, note: odd.size ? `Not known, so left as it is: ${[...odd].slice(0, 5).join(" ")}` : undefined };
    }
    let out = text.replace(/[&<>"']/g, (c) => MUST[c]);
    if (scope !== "must") out = out.replace(/[^\0-\x7f]/gu, (c) => (scope === "names" ? NAME_OF[c] && `&${NAME_OF[c]};` : null) ?? (scope === "names" ? c : `&#${c.codePointAt(0)};`));
    return { text: out, note: scope === "must" ? "With UTF-8, nothing else has to be escaped." : undefined };
  },
};

// ── Unicode escapes ────────────────────────────────────────────
const h4 = (n) => n.toString(16).padStart(4, "0");
const units = (c) => Array.from({ length: c.length }, (_, i) => `\\u${h4(c.charCodeAt(i))}`).join("");
const ESCAPES = {
  js: units,
  es6: (c) => `\\u{${c.codePointAt(0).toString(16)}}`,
  python: (c) => { const n = c.codePointAt(0); return n > 0xffff ? `\\U${n.toString(16).padStart(8, "0")}` : `\\u${h4(n)}`; },
  css: (c) => `\\${c.codePointAt(0).toString(16).padStart(6, "0")}`,
  html: (c) => `&#x${c.codePointAt(0).toString(16).toUpperCase()};`,
  code: (c) => `U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")} `,
};
const point = (n, all) => (n <= 0x10ffff ? String.fromCodePoint(n) : all);
export const unicodeEscape = {
  kind: "text", input: { demo: true, label: "Text or escapes", sample: "naïve ☕ 🚀", mono: true },
  fields: [
    wayField("Escape", "Read"),
    { id: "style", label: "Written as", type: "choice", options: [["js", "\\u2615 (JSON, Java, C#)"], ["es6", "\\u{2615} (JavaScript, Rust)"], ["python", "\\U0001f680 (Python, C, Go)"], ["css", "\\002615 (CSS)"], ["html", "&#x2615; (HTML)"], ["code", "U+2615"]], when: (v) => v.way === "encode" },
    { id: "all", label: "Plain letters too", type: "switch", when: (v) => v.way === "encode" },
  ],
  output: { label: "Result", file: "escaped.txt", ...mono },
  run(text, { way, style, all }) {
    if (way === "encode") {
      const which = all ? /[^\n]/gu : /[^\0-\x7f]/gu;
      if (style === "code") return text.replace(which, ESCAPES.code).replace(/ $/, (end) => (text.endsWith(end) && !all ? end : ""));
      // CSS takes one space after an escape for its end: a space of the text needs a second one
      if (style === "css") return text.replace(which, (c, i) => ESCAPES.css(c) + (/^\s/.test(text.slice(i + c.length, i + c.length + 1)) ? " " : ""));
      return text.replace(which, ESCAPES[style]);
    }
    const out = text
      .replace(/\\u\{([\da-f]{1,6})\}/gi, (m, h) => point(parseInt(h, 16), m)).replace(/\\U([\da-fA-F]{8})/g, (m, h) => point(parseInt(h, 16), m))
      .replace(/\\u([\da-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/\\x([\da-f]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
      .replace(/\\([\da-f]{4,6}) ?/gi, (m, h) => point(parseInt(h, 16), m)).replace(/\bU\+([\da-f]{4,6})\b ?/gi, (m, h) => point(parseInt(h, 16), m));
    return { text: out.replace(/&#(?:x[\da-f]{1,8}|\d{1,9});?/gi, (e) => decodeEntities(e)).toWellFormed(), note: out === text && !/&#/.test(text) ? "There is no escape in this text, so nothing changed." : undefined };
  },
};

// ── Quoted-printable, RFC 2045, and the subject lines of RFC 2047 ──
const qByte = (b) => `=${b.toString(16).toUpperCase().padStart(2, "0")}`;
function quoteLine(line) {
  const bytes = utf8(line), out = [];
  bytes.forEach((b, i) => out.push((b >= 33 && b <= 126 && b !== 61) || ((b === 32 || b === 9) && i < bytes.length - 1) ? String.fromCharCode(b) : qByte(b)));
  let row = "", text = "";
  for (const [i, p] of out.entries()) { if (row.length + p.length > (i === out.length - 1 ? 76 : 75)) { text += `${row}=\n`; row = ""; } row += p; }
  return text + row;
}
const charset = (bytes, name = "utf-8") => { if (/^utf-?8$/i.test(name)) return asText(bytes); try { return new TextDecoder(name).decode(bytes); } catch { return null; } };
const unquote = (s) => { const out = []; for (let i = 0; i < s.length; i++) { if (s[i] === "=" && /^[\da-f]{2}$/i.test(s.slice(i + 1, i + 3))) { out.push(parseInt(s.slice(i + 1, i + 3), 16)); i += 2; } else out.push(...(s.charCodeAt(i) < 128 ? [s.charCodeAt(i)] : utf8(s[i]))); } return Uint8Array.from(out); };
export const quotedPrintable = {
  kind: "text", input: { demo: true, label: "Text or mail source", sample: "Grüße aus Köln = greetings from Cologne", mono: true },
  fields: [wayField()],
  output: { label: "Result", file: "mail.txt", ...mono },
  run(text, { way }) {
    if (way === "encode") return { text: lines(text).map(quoteLine).join("\n"), note: "No line is longer than 76 characters. A = at the end of a line means that it goes on." };
    let note;
    const subject = text.replace(/(=\?[^?\s]+\?[qb]\?[^?]*\?=)\s+(?==\?)/gi, "$1").replace(/=\?([^?\s*]+)(?:\*[^?]*)?\?([qb])\?([^?]*)\?=/gi, (m, set, kind, data) => {
      const got = charset(/b/i.test(kind) ? fromB64(data) : unquote(data.replace(/_/g, " ")), set);
      return got ?? m;
    });
    if (subject !== text) return { text: subject, note: "These were encoded words, the way mail writes subjects and names." };
    const bytes = unquote(text.replace(/[ \t]+$/gm, "").replace(/=\r?\n/g, ""));
    let out = asText(bytes);
    if (out == null) { out = new TextDecoder("windows-1252").decode(bytes); note = "This is not UTF-8. It was read in the old Western alphabet (Windows-1252)."; }
    return { text: out, note };
  },
};

// ── Domain names, RFC 3492 and IDNA ────────────────────────────
const SCRIPTS = ["Latin", "Cyrillic", "Greek", "Han", "Hiragana", "Katakana", "Hangul", "Arabic", "Hebrew", "Devanagari", "Thai", "Armenian", "Georgian", "Bengali", "Tamil", "Telugu"].map((s) => [s, new RegExp(`\\p{Script=${s}}`, "u")]);
const scriptsOf = (s) => SCRIPTS.filter(([, re]) => re.test(s)).map(([n]) => n);
const EAST = new Set(["Han", "Hiragana", "Katakana", "Hangul", "Latin"]);
export const punycode = {
  kind: "text", input: { demo: true, label: "Domain names, one per line", sample: "münchen.de\n例え.テスト\nxn--bcher-kva.example", mono: true },
  output: { label: "The other form", file: "domains.txt", ...mono },
  run(text) {
    const rows = [], warn = [];
    const out = lines(text).map((line) => line.replace(/^(\s*(?:[a-z][\w+.-]*:\/\/)?(?:[^\s/@]*@)?)([^\s/:?#]+)/i, (_, before, host) => {
      const labels = host.split(/[.。．｡]/), back = labels.some((l) => /^xn--/i.test(l));
      const sent = labels.map((l) => sentAs(l, warn)).join("."), seen = sent.split(".").map((l) => shownAs(l)).join(".");
      if (!back && seen !== host.toLowerCase().normalize("NFC").replace(/[。．｡]/g, ".")) warn.push(`${quoted(host)} becomes ${seen}. Browsers swap such signs for plain ones.`);
      for (const l of seen.split(".")) {
        const s = scriptsOf(l), like = imitates(l);
        if (like) warn.unshift(`${quoted(l)} looks like ${quoted(like)}, but its letters are ${s.join(" and ")}. Names that imitate others look like this.`);
        else if (s.length > 1 && s.some((x) => !EAST.has(x))) warn.unshift(`${quoted(l)} mixes ${s.join(" and ")} letters. Names that imitate others look like this.`);
      }
      for (const l of sent.split(".")) if (l.length > 63) warn.push(`A part of ${quoted(seen)} has ${l.length} characters when it is sent. 63 is the most.`);
      if (rows.length < 200) rows.push([seen, sent, [...new Set(seen.split(".").flatMap(scriptsOf))].join(", ")]);
      return before + (back ? seen : sent);
    }));
    return { text: out.join("\n"), table: rows.length ? { head: ["What people see", "What is sent", "Letters"], rows, file: "domains.csv" } : undefined, note: warn[0] };
  },
};
