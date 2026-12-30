// Text in and out: checksums, HMAC, locked texts, the reuse check, redacting, email headers, links.
import { problem } from "../../problem.js";
import { lockText, unlockText } from "./crypt.js";
import { HASHES, hashOf, hex } from "./hashes.js";
import { readHeaders } from "./mail.js";
import { measure } from "./strength.js";
import { guessRows, wordFor } from "./passwords.js";
import { count, show, slow } from "./slow.js";
import { splitLinks } from "./links.js";
import { readTable } from "../data/table.js";

const utf8 = (s) => new TextEncoder().encode(s);
const b64 = (b) => btoa(String.fromCharCode(...b));
export const cleanSum = (s) => s.trim().replace(/^(sha-?\d+|md5|crc32)[:=\s]+/i, "").replace(/[\s:]+/g, "");
const same = (bytes, known) => !!known && (known.toLowerCase() === hex(bytes) || known === b64(bytes));

export const hashText = {
  kind: "text",
  input: { label: "Your text", sample: "The quick brown fox jumps over the lazy dog" },
  fields: [
    { id: "form", label: "Written as", type: "choice", options: [["hex", "Hexadecimal"], ["base64", "Base64"]] },
    { id: "known", label: "Compare with", type: "text", placeholder: "A checksum you know", mono: true },
  ],
  empty: true,
  run: slow("hashText", (text, { form, known = "" }) => {
    const bytes = utf8(text), want = cleanSum(known), sums = Object.keys(HASHES).map((id) => [HASHES[id][0], hashOf(id, bytes)]), hit = sums.find(([, b]) => same(b, want));
    return {
      ...(want && { big: { value: hit ? "The same" : "Not the same", note: hit ? `It is the ${hit[0]} of this text.` : "None of the checksums below is the one you know. An extra space or line at the end is enough for that.", copy: false } }),
      list: sums.map(([name, b]) => ({ name, value: form === "base64" ? b64(b) : hex(b), ...(hit?.[0] === name && { note: "the one you know", good: true }) })),
      note: `${count(bytes.length, "byte")} in UTF-8. MD5 and SHA-1 can be forged, so use them only to find mistakes. No checksum is a safe way to store a password.`,
    };
  }, async (r) => ({ ...r, picture: await show("Sums", { list: r.list }) })),
};

const KEYS = { text: utf8, hex: (s) => { const t = s.replace(/^0x|[\s:]/gi, ""); if (/[^0-9a-f]/i.test(t) || t.length % 2) problem("The key is not hexadecimal: pairs of 0 to 9 and a to f."); return Uint8Array.from(t.match(/../g) ?? [], (x) => parseInt(x, 16)); }, base64: (s) => { try { return Uint8Array.from(atob(s.trim().replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)); } catch { problem("The key is not Base64."); } } };
export const hmacGenerator = {
  kind: "text",
  input: { label: "Message", sample: '{"order":48213,"paid":true}', mono: true },
  fields: [
    { id: "key", label: "Key", type: "password", default: "a-made-up-key" },
    { id: "hash", label: "SHA, how many bits", type: "choice", options: [["SHA-256", "256"], ["SHA-384", "384"], ["SHA-512", "512"], ["SHA-1", "SHA-1"]] },
    { id: "as", label: "The key is", type: "choice", options: [["text", "Text"], ["hex", "Hex"], ["base64", "Base64"]] },
    { id: "known", label: "Compare with", type: "text", placeholder: "A signature you got" },
  ],
  empty: true,
  async run(text, { key, hash, as, known = "" }) {
    if (!key) problem("Type the key that both sides know.");
    const raw = KEYS[as](key);
    if (!raw.length) problem("Type the key that both sides know.");
    const k = await crypto.subtle.importKey("raw", raw, { name: "HMAC", hash }, false, ["sign"]), mac = new Uint8Array(await crypto.subtle.sign("HMAC", k, utf8(text))), want = cleanSum(known);
    const list = [["Hexadecimal", hex(mac)], ["Base64", b64(mac)], ["Base64 for addresses", b64(mac).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")]].map(([name, value]) => ({ name, value }));
    return { ...(want && { big: { value: same(mac, want) ? "The same" : "Not the same", note: same(mac, want) ? "The message was signed with this key and not changed." : "Another key, another checksum, or a message that is not the same to the last space.", copy: false } }), list, picture: await show("Sums", { list }) };
  },
};

// Every key takes a moment to work out, so it waits until the typing has stopped.
const pauses = () => { let last = 0; return async (ms = 350) => { const me = ++last; await new Promise((r) => setTimeout(r, ms)); return me === last; }; };
const lost = "Keep the password well: without it nobody can open this again, not even me.";
const quietLock = pauses(), quietOpen = pauses();
export const encryptText = {
  kind: "text",
  input: { label: "Your text", sample: "The key is under the third flower pot.", spell: false },
  fields: [{ id: "password", label: "Password", type: "password", default: "", wide: true, hint: "Tell it to the other person another way, not next to the text." }],
  output: { label: "Locked text", file: "locked.txt", mono: true },
  nothing: "Type a text and a password. The locked text appears here.",
  async run(text, { password }) {
    if (!password) return { note: `Now a password. ${lost}` };
    if (!(await quietLock())) return {};
    const { bits } = measure(password);
    return { text: await lockText(text, password), stats: [["Password", wordFor(bits)], ["Guessing it takes", guessRows(bits + 4)[1][1]]], note: `${lost} Locked with AES-256-GCM, the key made from the password with 600,000 rounds of PBKDF2.` };
  },
};
export const decryptText = {
  kind: "text",
  input: { label: "Locked text", placeholder: "-----BEGIN LOCKED TEXT-----", mono: true },
  fields: [{ id: "password", label: "Password", type: "password", default: "", wide: true }],
  output: { label: "Your text", file: "text.txt" },
  nothing: "Paste a locked text and type its password.",
  async run(text, { password }) {
    if (!password) return { note: "Now the password it was locked with." };
    if (!(await quietOpen())) return {};
    return { text: await unlockText(text, password) };
  },
};

// ── The same password twice ────────────────────────────────────
const hide = (p) => { const s = [...p]; return s.length < 6 ? "•".repeat(s.length) : `${s[0]}${"•".repeat(Math.min(10, s.length - 2))}${s[s.length - 1]}`; };
const core = (p) => p.toLowerCase().replace(/[0-9!?.*#$%&@+_-]+$/, "").replace(/^[0-9!?.*#$%&@+_-]+/, "");
export const passwordReuseCheck = {
  kind: "text",
  input: { label: "Your accounts", mono: true, accept: ".csv,.tsv,.txt,text/*", placeholder: "Open the CSV file your browser or password manager exports, or write lines like: shop.com, password", sample: "name,url,username,password\nShop,https://shop.example,mina,Sunflower12\nMail,https://mail.example,mina@example.com,Sunflower12\nForum,https://forum.example,mina,Sunflower13!\nBank,https://bank.example,mina,vT8#qLw2Zr!9mK\nSchool,https://school.example,mina,school123" },
  run: slow("passwordReuseCheck", (text) => {
    const t = readTable(text), find = (r) => t.head.findIndex((h) => r.test(h.trim()));
    let rows = t.rows, bare = 0, pass = find(/^(login_)?(password|passwort|pass|pwd|kennwort|contraseña|mot de passe)$/i), site = find(/^(name|title|account|site|service)$/i);
    // Lines written by hand: the page, a comma, semicolon or tab, and the rest is the password, whatever is in it
    if (pass < 0) {
      const lines = text.split(/\r?\n/).filter((l) => l.trim()), two = lines.map((l) => /^\s*([^,;\t]*?)\s*[,;\t]\s*(.*?)\s*$/.exec(l)).filter(Boolean);
      const parts = lines.map((l) => l.split(/[,;\t]/).length);
      if (!two.length || (parts[0] > 2 && parts.every((n) => n === parts[0])) || two.length < lines.length / 2) problem("I can't find the column with the passwords. Give it the name password in the first line, or write lines like: shop.com, password.");
      rows = two.map((m) => [m[1], /^"(?:[^"]|"")*"$/.test(m[2]) ? m[2].slice(1, -1).replace(/""/g, '"') : m[2]]); pass = 1; site = 0; bare = lines.length - two.length;
    }
    if (site < 0) site = find(/url|website|address|web/i); if (site < 0) site = pass ? 0 : 1;
    const all = rows.map((r) => ({ site: (r[site] || "without a name").replace(/^https?:\/\/(www\.)?|\/.*$/g, ""), p: r[pass] ?? "" })).filter((a) => a.p);
    if (!all.length) problem("There is no password in this table.");
    bare += rows.length - all.length;
    const by = new Map(), near = new Map();
    for (const a of all) { by.set(a.p, [...(by.get(a.p) ?? []), a]); const c = core(a.p); if (c.length >= 5) near.set(c, [...(near.get(c) ?? []), a]); }
    const out = []; let twice = 0, alike = 0, weak = 0;
    for (const [p, list] of by) {
      const like = (near.get(core(p)) ?? []).filter((a) => a.p !== p), { bits } = measure(p);
      if (list.length > 1) { twice += list.length; out.push([0, `Used ${list.length} times`, list.map((a) => a.site).join(", "), hide(p)]); }
      else if (like.length) { alike += 1; out.push([1, "Almost the same as another", `${list[0].site}, like ${[...new Set(like.map((a) => a.site))].join(", ")}`, hide(p)]); }
      if (bits < 45) { weak += list.length; if (list.length < 2 && !like.length) out.push([2, wordFor(bits), list[0].site, hide(p)]); }
    }
    out.sort((a, b) => a[0] - b[0]);
    const good = !out.length;
    return {
      big: { value: good ? "All different" : `${out.length} to change`, note: good ? "No password is used twice, and none is easy to guess." : "Begin with the ones you use on several pages: when one page is robbed, the others are open too.", copy: false },
      stats: [["Accounts", count(all.length, "")], ["Used twice", count(twice, "")], ["Almost the same", count(alike, "")], ["Weak", count(weak, "")]],
      ...(out.length && { table: { head: ["What is wrong", "Where", "Password"], rows: out.map((r) => r.slice(1)), file: "passwords-to-change.csv" } }),
      note: `${bare ? `${count(bare, "line")} without a password ${bare === 1 ? "is" : "are"} not counted. ` : ""}Nothing of this list is saved or sent. Delete the exported file afterwards, it has all your passwords in it.`,
    };
  }),
};

// ── Black bars ─────────────────────────────────────────────────
const FIND = [
  ["links", "Link", /\b(?:https?:\/\/|www\.)[^\s<>"')\]]*[^\s<>"')\].,;:!?]/gi],
  ["emails", "Email", /[\p{L}\d._%+-]+@[\p{L}\d-]+(?:\.[\p{L}\d-]+)+/gu],
  ["accounts", "Account", /\b[A-Z]{2}\d{2}(?: ?[A-Z\d]{4}){2,7}(?: ?[A-Z\d]{1,3})?\b|\b(?:\d[ -]?){12,18}\d\b|\b\d{4}([ -]?)\d{4}\1\d{4}\b|\b\d{3}-\d{2}-\d{4}\b|\b[A-Z]{5}\d{4}[A-Z]\b/g],
  ["ips", "Address", /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b|\b(?:[\da-f]{1,4}:){4,7}[\da-f]{1,4}\b|(?<![\w:])(?=[a-f:]*\d)(?:[\da-f]{1,4}(?::[\da-f]{1,4}){0,6})?::(?:[\da-f]{1,4}(?::[\da-f]{1,4}){0,6})?(?:(?:\.\d{1,3}){3})?(?![\w:])/gi],
  ["dates", "Date", /\b\d{4}-\d{2}-\d{2}\b|(?<![\d./-])\d{1,2}[./-]\d{1,2}[./-](?:\d{4}|\d{2})(?![./-]?\d)|\b\d{1,2}(?:st|nd|rd|th|\.)? (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.?,? \d{4}\b|\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? \d{1,2}(?:st|nd|rd|th)?,? \d{4}\b/g],
  ["phones", "Phone", /(?<![\w.])(?:\+|00)\d[\d ()/.-]{6,18}\d(?!\w)|(?<![\w.])\(?0\d[\d ()/.-]{6,16}\d(?!\w)|(?<![\w.])(?:\(\d{3}\) ?|\d{3}[-. ])\d{3}[-. ]\d{4}(?!\w)|(?<![\w.])\d{5} ?\d{5}(?!\w)/g],
  ["numbers", "Number", /\d+(?:[.,]\d+)*/g],
];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// A name as it can stand in a text: é in one piece or in two, any apostrophe, any hyphen.
// Chinese, Japanese, Thai and their neighbours write no spaces, so a name counts there inside a longer row of letters too.
const JOINED = "\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Thai}\\p{Script=Lao}\\p{Script=Khmer}\\p{Script=Myanmar}";
const nameIn = (n) => {
  const ways = [...new Set([n.normalize("NFC"), n.normalize("NFD")])].map((w) => esc(w).replace(/\s+/g, "\\s+").replace(/['’ʼ`]/g, "['’ʼ`]").replace(/[-‐‑–]/g, "[-‐‑–]"));
  const from = new RegExp(`^[${JOINED}]`, "u").test(n) ? "" : "(?<![\\p{L}\\p{N}])", to = new RegExp(`[${JOINED}]\\p{M}*$`, "u").test(n) ? "" : "(?![\\p{L}\\p{N}\\p{M}])";
  return new RegExp(`${from}(?:${ways.join("|")})${to}`, "giu");
};
export function redact(text, v) {
  const spots = [], free = (a, b) => spots.every((s) => b <= s.a || a >= s.b);
  const names = (v.names ?? "").split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean).sort((a, b) => b.length - a.length);
  const jobs = [...names.map((n) => ["names", "Name", nameIn(n)]), ...FIND.filter(([id]) => v[id])];
  for (const [id, label, r] of jobs) for (const m of text.matchAll(r)) if (free(m.index, m.index + m[0].length)) spots.push({ a: m.index, b: m.index + m[0].length, id, label, word: m[0] });
  spots.sort((a, b) => a.a - b.a);
  const numbers = new Map(), counts = new Map(); let out = "", at = 0;
  for (const s of spots) {
    const key = `${s.label}|${s.word.normalize("NFC").toLowerCase().replace(/\s+/g, " ").replace(/[’ʼ`]/g, "'").replace(/[‐‑–]/g, "-")}`; counts.set(s.label, (counts.get(s.label) ?? 0) + 1);
    if (!numbers.has(key)) numbers.set(key, [...numbers.keys()].filter((k) => k.startsWith(`${s.label}|`)).length + 1);
    out += text.slice(at, s.a) + (v.style === "bars" ? "█████" : v.style === "words" ? `[${s.label.toLowerCase()}]` : `[${s.label} ${numbers.get(key)}]`); at = s.b;
  }
  return { text: out + text.slice(at), counts, found: spots.length };
}
export const redactText = {
  kind: "text",
  input: { label: "Your text", sample: "Hello, this is Mina Okafor. Please call me on +44 20 7946 0958 or write to mina.okafor@example.com.\nMy account is GB33 BUKB 2020 1555 5555 55, and I was in your shop on 27 May 2024.\nMina Okafor" },
  fields: [
    { id: "names", label: "Names and words to hide", type: "area", rows: 2, default: "Mina Okafor", hint: "One on each line, or with commas. Names can't be found by themselves, and only whole words are hidden." },
    { id: "style", label: "Put in their place", type: "choice", wide: true, options: [["numbers", "Name 1, Name 2"], ["words", "What it was"], ["bars", "Black bars"]] },
    { id: "emails", label: "Email addresses", type: "switch", default: true }, { id: "phones", label: "Phone numbers", type: "switch", default: true },
    { id: "accounts", label: "Cards, bank accounts, ID numbers", type: "switch", default: true }, { id: "links", label: "Links", type: "switch", default: true },
    { id: "dates", label: "Dates", type: "switch", default: false }, { id: "ips", label: "Network addresses", type: "switch", default: true }, { id: "numbers", label: "All other numbers", type: "switch", default: false },
  ],
  output: { label: "Without the private parts", file: "redacted.txt" },
  run: slow("redactText", (text, v) => { const { text: out, counts, found } = redact(text, v); return { text: out, stats: found ? [...counts].map(([k, n]) => [k, count(n, "")]) : [["Found", "nothing"]], note: "Read it once more before you send it. What is private only by what it says, such as a job or a street, stays in." }; }, undefined, { always: true, limit: 8000 }),
};

export const linkCleaner = {
  kind: "text",
  input: { label: "Links, or a text with links", sample: "https://www.example.com/shoes?color=red&utm_source=newsletter&utm_campaign=may&fbclid=IwAR0abc\nhttps://www.google.com/url?q=https%3A%2F%2Fexample.org%2Fnews%3Fid%3D7&sa=D&ust=171680" },
  output: { label: "Clean", file: "links.txt" },
  run: slow("linkCleaner", (text) => {
    const { text: out, links } = splitLinks(text), gone = links.flatMap((l) => l.gone);
    if (!links.length) problem("There is no link in this text. A link begins with http:// or https://.");
    return {
      text: out, stats: [["Links", count(links.length, "")], ["Parts taken out", count(gone.length, "")], ["Shorter by", count(text.length - out.length, "sign")]],
      ...(gone.length && { table: { head: ["Taken out", "What it is for"], rows: [...new Map(gone.map((g) => [g[0], g])).values()] } }),
      note: gone.length ? "The page behind the link stays the same. Only what tells who clicked it, and where, is gone." : "Nothing in these links follows you.",
    };
  }),
};

export const emailHeaders = {
  kind: "text",
  input: { label: "Headers of the email", mono: true, placeholder: "In your mail program: show original, show source or view headers. Copy all of it.", accept: ".eml,.txt,text/*", sample: `Received: from mx.example.org (mx.example.org [203.0.113.9]) by inbox.example.org with ESMTPS id a1; Mon, 27 May 2024 09:41:12 +0000
Received: from out.shop.example (out.shop.example [198.51.100.7]) by mx.example.org with ESMTPS; Mon, 27 May 2024 09:41:08 +0000
Received: from web-3 (10.0.0.3) by out.shop.example; Mon, 27 May 2024 11:38:55 +0200
Authentication-Results: mx.example.org; spf=pass smtp.mailfrom=shop.example; dkim=pass header.d=shop.example; dmarc=pass header.from=shop.example
From: "Tea shop" <orders@shop.example>
Reply-To: help@shop.example
To: mina@example.org
Subject: =?UTF-8?Q?Your_order_=2824_=E2=82=AC=29_is_on_its_way?=
Date: Mon, 27 May 2024 11:38:54 +0200
Message-ID: <48213@shop.example>` },
  run: async (text) => { const r = readHeaders(text); return { ...r, node: await show("Way", { hops: r.hops }) }; },
};
