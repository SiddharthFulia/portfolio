// Small forms: sharing a secret, keys, how long a file takes.
import { sizeOf } from "../../parts/files.js";
import { num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";
import { toBase64 } from "./crypt.js";
import { hashOf } from "./hashes.js";
import { join, share } from "./shamir.js";
import { show } from "./slow.js";

export const secretSharing = {
  kind: "form", again: "Cut it anew",
  fields: [
    { id: "how", label: "What do you want to do", type: "choice", options: [["cut", "Cut a secret"], ["join", "Put it together"]], wide: true },
    { id: "secret", label: "The secret", type: "area", rows: 3, default: "The safe opens with 31-14-52.", when: (v) => v.how === "cut" },
    { id: "all", label: "Parts to hand out", type: "slider", min: 2, max: 20, default: 5, when: (v) => v.how === "cut" },
    { id: "need", label: "Parts needed to open it", type: "slider", min: 2, max: 20, default: 3, when: (v) => v.how === "cut" },
    { id: "parts", label: "The parts, one on each line", type: "area", rows: 7, default: "", placeholder: "3-1-a1b2c3d4-9f0c…", when: (v) => v.how === "join" },
  ],
  async compute({ how, secret, all, need, parts }) {
    if (how === "join") { if (!parts.trim()) problem("Paste the parts you collected, each on its own line."); return { text: join(parts), label: "The secret" }; }
    if (!secret) problem("Type the secret first.");
    if (secret.length > 20_000) problem("This is too long to hand out in parts. Lock it as a file with a password and share the password instead.");
    if (need > all) problem(`${need} parts are needed, but only ${all} are handed out. Choose more parts or need fewer.`);
    const list = share(secret, need, all);
    return { big: { value: `Any ${need} of ${all}`, note: `${need - 1 === 1 ? "One part alone says" : `${need - 1} parts say`} nothing about the secret, not even to the fastest computer.`, copy: false }, picture: await show("Sums", { list: list.map((value, i) => ({ name: `Part ${i + 1}`, value })) }), parts: list, note: "Give each part to another person or put it in another place. The way it is cut is known since 1979 (Shamir), and is written down in the code of this page." };
  },
};

// ── Keys ───────────────────────────────────────────────────────
const u32 = (n) => Uint8Array.of(n >>> 24, n >>> 16, n >>> 8, n), utf8 = (s) => new TextEncoder().encode(s);
const glue = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };
const field = (b) => glue(u32(b.length), b), number = (b) => { let i = 0; while (i < b.length - 1 && !b[i]) i++; const s = b.subarray(i); return field(s[0] & 0x80 ? glue(Uint8Array.of(0), s) : s); };
const url64 = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const pem = (name, bytes, width = 64) => `-----BEGIN ${name}-----\n${toBase64(bytes).replace(new RegExp(`.{1,${width}}`, "g"), "$&\n")}-----END ${name}-----\n`;
const CURVES = { "P-256": "nistp256", "P-384": "nistp384", "P-521": "nistp521" };
/** The public key as a line for ~/.ssh/authorized_keys, from its JWK. */
export function sshLine(jwk) {
  const [name, body] = jwk.kty === "RSA" ? ["ssh-rsa", glue(number(url64(jwk.e)), number(url64(jwk.n)))] : jwk.kty === "EC" ? [`ecdsa-sha2-${CURVES[jwk.crv]}`, glue(field(utf8(CURVES[jwk.crv])), field(glue(Uint8Array.of(4), url64(jwk.x), url64(jwk.y))))] : ["ssh-ed25519", field(url64(jwk.x))];
  return { name, blob: glue(field(utf8(name)), body) };
}
/** Ed25519 needs OpenSSH's own form, its programs don't read PKCS #8 for it. */
function sshPrivate(jwk, blob) {
  const check = crypto.getRandomValues(new Uint8Array(4)), pub = url64(jwk.x);
  let inside = glue(check, check, field(utf8("ssh-ed25519")), field(pub), field(glue(url64(jwk.d), pub)), field(utf8("")));
  inside = glue(inside, Uint8Array.from({ length: (8 - (inside.length % 8)) % 8 }, (_, i) => i + 1));
  return pem("OPENSSH PRIVATE KEY", glue(utf8("openssh-key-v1\0"), field(utf8("none")), field(utf8("none")), field(new Uint8Array(0)), u32(1), field(blob), field(inside)), 70);
}
export const keyPairGenerator = {
  kind: "form", again: "Another pair",
  fields: [
    { id: "kind", label: "Kind", type: "choice", options: [["ed25519", "Ed25519"], ["ec", "ECDSA"], ["rsa", "RSA"]] },
    { id: "curve", label: "Curve", type: "choice", options: Object.keys(CURVES).map((c) => [c, c]), when: (v) => v.kind === "ec" },
    { id: "bits", label: "Length", type: "choice", options: [["3072", "3072 bits"], ["2048", "2048 bits"], ["4096", "4096 bits"]], when: (v) => v.kind === "rsa" },
    { id: "form", label: "Written as", type: "choice", options: [["pem", "PEM"], ["ssh", "SSH"], ["jwk", "JWK"]] },
  ],
  about: "Ed25519 is short, fast and the best choice for SSH. RSA is for old systems that know nothing else.",
  async compute({ kind, curve, bits, form }) {
    const how = kind === "rsa" ? { name: "RSASSA-PKCS1-v1_5", modulusLength: Number(bits), publicExponent: Uint8Array.of(1, 0, 1), hash: "SHA-256" } : kind === "ec" ? { name: "ECDSA", namedCurve: curve } : { name: "Ed25519" };
    let pair;
    try { pair = await crypto.subtle.generateKey(how, true, ["sign", "verify"]); } catch { problem("This browser can't make Ed25519 keys yet. Take ECDSA, or update the browser."); }
    const out = (f, k) => crypto.subtle.exportKey(f, k), [pub, priv] = await Promise.all([out("jwk", pair.publicKey), out("jwk", pair.privateKey)]), { name, blob } = sshLine(pub);
    const pkcs8 = pem("PRIVATE KEY", new Uint8Array(await out("pkcs8", pair.privateKey))), spki = pem("PUBLIC KEY", new Uint8Array(await out("spki", pair.publicKey)));
    const clean = (k) => { const { key_ops: _ops, ext: _ext, ...rest } = k; return JSON.stringify(rest, null, 2); };
    const [secret, open] = form === "jwk" ? [clean(priv), clean(pub)] : form === "ssh" ? [kind === "ed25519" ? sshPrivate(priv, blob) : pkcs8, `${name} ${toBase64(blob)}\n`] : [pkcs8, spki], file = { ed25519: "id_ed25519", ec: "id_ecdsa", rsa: "id_rsa" }[kind];
    const names = form === "ssh" ? [file, `${file}.pub`] : form === "jwk" ? ["private.jwk", "public.jwk"] : ["private.pem", "public.pem"];
    return { pair: { secret, open, names }, big: { label: "Fingerprint, to compare", value: `SHA256:${toBase64(hashOf("sha256", blob)).replace(/=+$/, "")}` }, text: `${secret}${secret.endsWith("\n") ? "" : "\n"}\n${open}`, label: "Private key, then public key", mono: true, file: `${file}-pair.txt`, note: "The first part is the private key: whoever has it can sign and log in as you. Only the second part is for others. It has no password, so keep the file in a safe place." };
  },
};

// ── How long does it take ──────────────────────────────────────
const SIZES = { KB: 1e3, MB: 1e6, GB: 1e9, TB: 1e12, KiB: 1024, MiB: 1024 ** 2, GiB: 1024 ** 3 };
const LINES = [["Mobile, 3G", 3e6], ["DSL", 16e6], ["Mobile, 4G", 40e6], ["DSL, fast", 100e6], ["Mobile, 5G", 200e6], ["Cable", 250e6], ["Fibre", 1e9], ["Network cable at home", 1e9], ["USB 2 stick", 240e6], ["USB 3 stick", 1.6e9]];
export const spellTime = (s) => { if (s < 1) return "less than a second"; if (s < 60) return `${s < 10 ? Number(s.toFixed(1)) : Math.round(s)} s`; const m = Math.round(s / 60); if (s < 3600) { const r = Math.round(s); return `${Math.floor(r / 60)} min${r % 60 ? ` ${r % 60} s` : ""}`; } if (m < 2880) return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`; const h = Math.round(s / 3600); return h < 24 * 60 ? `${Math.floor(h / 24)} days${h % 24 ? ` ${h % 24} h` : ""}` : `${Math.round(h / 24).toLocaleString("en-US")} days`; };
const fast = (r) => (r >= 1e9 ? `${Number((r / 1e9).toPrecision(3))} Gbit/s` : r >= 1e6 ? `${Number((r / 1e6).toPrecision(3))} Mbit/s` : `${Number((r / 1e3).toPrecision(3))} kbit/s`);
/** The visitor's line among the common ones, the slowest first. */
export function compared(bytes, rate, loss) {
  const list = [...LINES.map(([name, r]) => ({ name, r, real: r * (1 - loss / 100) })), { name: "Your line", r: rate / (1 - loss / 100), real: rate, mine: true }].sort((a, b) => a.real - b.real);
  return list.map(({ name, r, real, mine }) => ({ name, note: fast(r), value: spellTime((bytes * 8) / real), share: list[0].real / real, mine }));
}
export const downloadTime = {
  kind: "form",
  fields: [
    { id: "size", label: "Size of the file", type: "number", default: "4.7", min: 0 }, { id: "unit", label: "Unit", type: "choice", options: Object.keys(SIZES).map((k) => [k, k]), default: "GB" },
    { id: "speed", label: "Speed of the line", type: "number", default: "50", min: 0 }, { id: "per", label: "Unit of the speed", type: "choice", options: [["1e6", "Mbit/s"], ["1e9", "Gbit/s"], ["1e3", "kbit/s"], ["8e6", "MB/s"]] },
    { id: "loss", label: "Lost on the way", type: "slider", min: 0, max: 50, default: 10, unit: "%", hint: "Every line loses a part of its speed, Wi-Fi often a third." },
  ],
  about: "Eight bits are one byte: a line of 50 Mbit/s brings 6.25 MB in a second at best.",
  async compute({ size, unit, speed, per, loss }) {
    const bytes = num(size) * SIZES[unit], rate = num(speed) * Number(per) * (1 - loss / 100);
    if (!(bytes > 0)) problem("Type the size of the file."); if (!(rate > 0)) problem("Type how fast the line is.");
    if (bytes > 1e21 || rate > 1e18) problem("Nothing is that large or that fast yet. Look at the units again.");
    return { big: { value: spellTime((bytes * 8) / rate), note: `${sizeOf(Math.round(bytes))} at ${sizeOf(Math.round(rate / 8))} a second`, copy: false }, picture: await show("Times", { list: compared(bytes, rate, loss) }) };
  },
};
