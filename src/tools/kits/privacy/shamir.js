// Sharing a secret after Shamir: any `need` of the parts give it back, fewer say
// nothing at all about it. Every byte is a point on its own random curve over
// GF(256), with the field of AES (0x11b) and 3 as the generator.
//
// A part is written as  need-number-set-data  such as 3-1-a1b2c3d4-9f…:
//   need    how many parts are needed (2 to 20)
//   number  which part this is, the x of its point (1 to 50)
//   set     4 random bytes, the same in all parts of one secret
//   data    the y of every byte, in hexadecimal. What was shared is the first
//           4 bytes of the SHA-256 of the secret, then the secret in UTF-8, so
//           wrong or mixed parts are noticed instead of giving nonsense.
import { problem } from "../../problem.js";
import { hashOf, hex } from "./hashes.js";

const EXP = new Uint8Array(510), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x ^= x << 1; if (x > 255) x ^= 0x11b; }
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0), div = (a, b) => (a ? EXP[LOG[a] + 255 - LOG[b]] : 0);
const unhex = (s) => Uint8Array.from(s.match(/../g), (b) => parseInt(b, 16));

export function share(secret, need, all) {
  const text = new TextEncoder().encode(secret), data = new Uint8Array(4 + text.length);
  data.set(hashOf("sha256", text).subarray(0, 4)); data.set(text, 4);
  const parts = Array.from({ length: all }, () => new Uint8Array(data.length)), c = new Uint8Array(need);
  data.forEach((byte, i) => {
    crypto.getRandomValues(c); c[0] = byte;
    parts.forEach((p, k) => { let y = 0; for (let j = need - 1; j >= 0; j--) y = mul(y, k + 1) ^ c[j]; p[i] = y; });
  });
  const set = hex(crypto.getRandomValues(new Uint8Array(4)));
  return parts.map((p, k) => `${need}-${k + 1}-${set}-${hex(p)}`);
}

export function join(text) {
  const found = new Map(), lines = text.split(/\s+/).filter(Boolean);
  let need = 0, set = "", long = 0;
  for (const line of lines) {
    const m = /^(\d+)-(\d+)-([0-9a-f]{8})-((?:[0-9a-f]{2})+)$/i.exec(line);
    if (!m) { if (/^\d+-\d+-/.test(line)) problem(`Part ${line.split("-")[1]} is not complete. Copy all of it.`); continue; }
    if (set && m[3].toLowerCase() !== set) problem("These parts belong to different secrets. Use only parts with the same letters in the middle.");
    if (long && m[4].length !== long) problem(`Part ${m[2]} has another length than the others. Copy all of it.`);
    if (+m[2] < 1 || +m[2] > 255) problem(`There is no part number ${m[2]}.`);
    need = +m[1]; set = m[3].toLowerCase(); long = m[4].length; found.set(+m[2], unhex(m[4]));
  }
  if (!found.size) problem("There is no part in here. A part looks like 3-1-a1b2c3d4-9f0c…");
  if (found.size < need) problem(`${need} different parts are needed, here ${found.size === 1 ? "is 1" : `are ${found.size}`}.`);
  const some = [...found].slice(0, need), out = new Uint8Array(long / 2);
  for (const [x, y] of some) {
    let f = 1; for (const [other] of some) if (other !== x) f = mul(f, div(other, other ^ x));
    for (let i = 0; i < out.length; i++) out[i] ^= mul(y[i], f);
  }
  const secret = out.subarray(4);
  if (hex(hashOf("sha256", secret).subarray(0, 4)) !== hex(out.subarray(0, 4))) problem("These parts don't fit together. One of them has a mistake in it.");
  return new TextDecoder().decode(secret);
}
