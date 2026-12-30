// One-time codes: HOTP (RFC 4226) and TOTP (RFC 6238), checked with the
// examples of both. The key goes into Web Crypto and nowhere else.
import { problem } from "../../problem.js";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
/** The bytes of a Base32 key. Spaces, dashes and small letters are fine, as people copy them. */
export function fromBase32(text) {
  const s = text.replace(/[\s-]+/g, "").replace(/=+$/, "").toUpperCase(), out = [];
  if (!s) problem("Type the key first.");
  let bits = 0, have = 0;
  for (const c of s) {
    const v = LETTERS.indexOf(c);
    if (v < 0) problem(`A key has only the letters A to Z and the numbers 2 to 7. "${c}" is not one of them.${{ 0: " It is probably the letter O.", 1: " It is probably I or L.", 8: " It is probably B." }[c] ?? ""}`);
    bits = ((bits << 5) | v) & 0xfff; have += 5;
    if (have >= 8) { have -= 8; out.push((bits >> have) & 255); }
  }
  if (out.length < 5) problem("This key is too short. Copy all of it.");
  return Uint8Array.from(out);
}
export function toBase32(bytes) { let s = "", bits = 0, have = 0; for (const b of bytes) { bits = ((bits << 8) | b) & 0xffff; have += 8; while (have >= 5) { have -= 5; s += LETTERS[(bits >> have) & 31]; } } return have ? s + LETTERS[(bits << (5 - have)) & 31] : s; }

export async function hotp(key, counter, digits = 6, hash = "SHA-1") {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash }, false, ["sign"]), c = new DataView(new ArrayBuffer(8));
  c.setUint32(0, Math.floor(counter / 2 ** 32)); c.setUint32(4, counter >>> 0);
  const m = new Uint8Array(await crypto.subtle.sign("HMAC", k, c.buffer)), at = m[m.length - 1] & 15;
  return String((new DataView(m.buffer).getUint32(at) & 0x7fffffff) % 10 ** digits).padStart(digits, "0");
}
export const totp = (key, seconds, { digits = 6, period = 30, hash = "SHA-1" } = {}) => hotp(key, Math.floor(seconds / period), digits, hash);

/** What stands in an address otpauth://totp/Shop:me?secret=…&issuer=… or in a bare key. */
export function readKey(text) {
  const s = text.trim(), plain = { name: "", issuer: "", digits: 6, period: 30, hash: "SHA-1" };
  if (/^otpauth-migration:/i.test(s)) problem("This is a code for moving a whole app. Open the account in the app it came from and show its own key.");
  if (!/^otpauth:/i.test(s)) return { ...plain, secret: s.replace(/[\s-]+/g, "").toUpperCase(), key: fromBase32(s) };
  let url; try { url = new URL(s); } catch { problem("The address is not complete. It begins with otpauth://totp/ and has a part secret=."); }
  if (/^otpauth:\/\/hotp/i.test(s)) problem("This key counts how often it was used instead of the time. Such codes don't work here.");
  const get = (k) => url.searchParams.get(k) ?? "", secret = get("secret");
  if (!secret) problem("There is no key in this address: the part secret= is missing.");
  let label = url.pathname.replace(/^\/+(totp\/)?/i, ""); try { label = decodeURIComponent(label); } catch { /* as it is */ }
  const [who, name] = label.includes(":") ? [label.slice(0, label.indexOf(":")), label.slice(label.indexOf(":") + 1).trim()] : ["", label];
  const hash = { SHA1: "SHA-1", SHA256: "SHA-256", SHA512: "SHA-512" }[(get("algorithm") || "SHA1").toUpperCase().replace("-", "")];
  if (!hash) problem(`Codes with ${get("algorithm")} don't work here.`);
  const digits = Number(get("digits") || 6), period = Number(get("period") || 30);
  if (![6, 7, 8].includes(digits) || !(period >= 1 && period <= 3600)) problem("The address asks for a kind of code that doesn't exist: digits are 6 to 8.");
  return { name, issuer: get("issuer") || who, digits, period, hash, secret: secret.replace(/[\s-]+/g, "").toUpperCase(), key: fromBase32(secret) };
}
