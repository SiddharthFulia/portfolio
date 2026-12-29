// Punycode as in RFC 3492, for one label of a domain name.
import { problem } from "../../problem.js";
const adapt = (delta, n, first) => { let d = first ? Math.floor(delta / 700) : delta >> 1, k = 0; d += Math.floor(d / n); while (d > 455) { d = Math.floor(d / 35); k += 36; } return k + Math.floor((36 * d) / (d + 38)); };
const limit = (k, bias) => (k <= bias ? 1 : k >= bias + 26 ? 26 : k - bias);
const sign = (d) => String.fromCharCode(d < 26 ? d + 97 : d + 22);

export function encodeLabel(label) {
  const points = Array.from(label, (c) => c.codePointAt(0));
  if (points.length > 1000) problem("A part of a domain name has at most 63 characters. This one is far longer.");
  const basic = points.filter((c) => c < 128);
  let out = String.fromCharCode(...basic) + (basic.length ? "-" : ""), n = 128, delta = 0, bias = 72, done = basic.length;
  while (done < points.length) {
    const next = Math.min(...points.filter((c) => c >= n));
    delta += (next - n) * (done + 1);
    n = next;
    for (const c of points) {
      if (c < n) delta += 1;
      if (c !== n) continue;
      let q = delta;
      for (let k = 36; ; k += 36) { const t = limit(k, bias); if (q < t) break; out += sign(t + ((q - t) % (36 - t))); q = Math.floor((q - t) / (36 - t)); }
      out += sign(q);
      bias = adapt(delta, done + 1, done === basic.length);
      delta = 0;
      done += 1;
    }
    delta += 1;
    n += 1;
  }
  return out;
}

export function decodeLabel(code) {
  const cut = code.lastIndexOf("-"), out = cut > 0 ? Array.from(code.slice(0, cut), (c) => c.charCodeAt(0)) : [];
  const wrong = () => problem(`“xn--${code.slice(0, 40)}” is not a name written this way. Is a character missing?`);
  if (code.length > 1000 || out.some((c) => c > 127)) wrong();
  let n = 128, i = 0, bias = 72;
  for (let at = cut > 0 ? cut + 1 : 0; at < code.length;) {
    const from = i;
    for (let w = 1, k = 36; ; k += 36) {
      const c = code.charCodeAt(at++), d = c >= 97 && c < 123 ? c - 97 : c >= 48 && c < 58 ? c - 22 : -1;
      if (d < 0 || i > 1e12) wrong();
      i += d * w;
      const t = limit(k, bias);
      if (d < t) break;
      w *= 36 - t;
    }
    bias = adapt(i - from, out.length + 1, from === 0);
    n += Math.floor(i / (out.length + 1));
    i %= out.length + 1;
    if (n > 0x10ffff || (n >= 0xd800 && n < 0xe000)) wrong();
    out.splice(i++, 0, n);
  }
  return String.fromCodePoint(...out);
}
