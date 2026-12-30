// Taking addresses, links and numbers out of a text.
import { problem } from "../../problem.js";
import { many, plainDigits, share } from "./units.js";
import { Marked, h } from "./view.js";

const LOOK = [
  { id: "once", label: "Keep each one once", type: "switch", default: true },
  { id: "sort", label: "Sort them", type: "switch" },
  { id: "line", label: "Write them", type: "choice", options: [["\n", "One per line"], [", ", "With commas"]] },
];
/** found: [[at, length, clean], …] */
function answer(text, found, { once, sort, line }, none, more = {}) {
  if (!found.length) return { text: "", note: none };
  const seen = new Set(), all = [];
  for (const [, , v] of found) { const k = v.toLowerCase(); if (once && seen.has(k)) continue; seen.add(k); all.push(v); }
  if (sort) all.sort(new Intl.Collator("en", { numeric: true }).compare);
  return {
    text: all.join(line), stats: [["Found", many(found.length)], ["Different", many(new Set(found.map((f) => f[2].toLowerCase())).size)], ...(more.stats ?? [])],
    node: h(Marked, { text: text.slice(0, 30_000), marks: found.slice(0, 2000).map(([at, n]) => [at, at + n, "hit"]), title: "Where they are" }), ...more.rest,
  };
}
const input = (sample) => ({ label: "Your text", demo: true, sample });
const tldLike = /\.(?:[\p{L}\p{M}]{2,24}|xn--[a-z0-9-]{2,59})$/iu;

export const extractEmails = {
  kind: "text",
  input: input("Write to hello@example.com or Support@Example.com.\nPress: \"Ana Lima\" <ana.lima+press@news.example.org>, billing (at) example.net\nNot one: @ana, me@localhost, v2@3x.png"),
  fields: [...LOOK, { id: "lower", label: "All in small letters", type: "switch", default: true }, { id: "hidden", label: "Read hidden ones like name (at) site.com", type: "switch", default: true }],
  output: { label: "Email addresses", file: "emails.txt" },
  run(text, v) {
    const found = [];
    const re = /(?<![\p{L}\p{M}\p{N}.!#$%&'*+/=?^_`{|}~-])[\p{L}\p{M}\p{N}.!#$%&'*+/=?^_`{|}~-]{1,80}(@|\s?[([{]\s?(?:at|@)\s?[)\]}]\s?)((?:[\p{L}\p{N}](?:[\p{L}\p{M}\p{N}-]*[\p{L}\p{M}\p{N}])?(?:\.|\s?[([{]\s?(?:dot|\.)\s?[)\]}]\s?))+[\p{L}][\p{L}\p{M}\p{N}-]*[\p{L}\p{M}\p{N}])/giu;
    for (const m of text.matchAll(re)) {
      if (m[1] !== "@" && !v.hidden) continue;
      const host = m[2].replace(/\s?[([{]\s?(?:dot|\.)\s?[)\]}]\s?/gi, "."), whole = m[0].slice(0, m[0].indexOf(m[1]));
      const user = whole.replace(/^[^\p{L}\p{N}_]+/u, "").replace(/^mailto:/i, ""), skip = whole.length - user.length;
      if (!user || user.endsWith(".") || user.includes("..") || user.length > 64 || !tldLike.test(`.${host.split(".").pop()}`) || /\.(png|jpe?g|gif|webp|svg|css|js)$/i.test(host)) continue;
      const clean = `${user}@${host}`;
      found.push([m.index + skip, m[0].length - skip, v.lower ? clean.toLowerCase() : clean]);
    }
    return answer(text, found, v, "There is no email address in this text.");
  },
};

export const extractLinks = {
  kind: "text",
  input: input("Read https://example.com/guide?page=2 first, then www.example.org/help.\nThe plan (see https://en.wikipedia.org/wiki/Plan_(drawing)) is here: <a href=\"https://example.com/plan.pdf\">plan</a>"),
  fields: [...LOOK, { id: "bare", label: "Also without http, like example.com/page", type: "switch", default: true }, { id: "site", label: "Only the names of the sites", type: "switch" }],
  output: { label: "Links", file: "links.txt" },
  run(text, v) {
    const found = [];
    const re = /\b(?:https?|ftp):\/\/[^\s<>"\u201c\u201d]+|(?<![@\p{L}\p{M}\p{N}./-])(?:[\p{L}\p{N}](?:[\p{L}\p{M}\p{N}-]{0,61}[\p{L}\p{M}\p{N}])?\.)+([\p{L}\p{M}]{2,24})(?::\d{2,5})?(?:[/?#][^\s<>"\u201c\u201d]*)?/giu;
    for (const m of text.matchAll(re)) {
      let s = m[0].replace(/&amp;/g, "&");
      const full = /^(https?|ftp):/i.test(s);
      if (!full && (!v.bare || !/^(?:com|org|net|edu|gov|io|co|app|dev|ai|info|biz|me|tv|in|de|uk|fr|es|it|nl|pt|br|ca|au|jp|cn|ru|pl|se|no|fi|dk|ch|at|be|ie|nz|za|us|eu|mx|ar|cl|kr|sg|hk|tw|gr|cz|tr|ua|il|ae|xyz|online|shop|site|store|blog|tech|cloud|page|link|news|media|design|studio|agency|club|live|world|gg|gl|gle|ly|to|fm|sh|cc|one|life|today|guru|army|bharat|भारत|рф|中国|网址|بھارت|ভারত|இந்தியா)$/i.test(m[1]))) continue;
      // a sign at the end belongs to the sentence; so does a bracket that was never opened
      for (;;) { const c = s.at(-1); if (/[.,;:!?'*_\]}\u2019\u2026\u0964\u0965\u3002\uff0c\uff01\uff1f\uff09\u060c\u061f]/.test(c) || (c === ")" && (s.match(/\)/g).length > (s.match(/\(/g) ?? []).length))) s = s.slice(0, -1); else break; }
      let clean = full ? s : `https://${s}`;
      try { const u = new URL(clean); if (v.site) clean = u.hostname.replace(/^www\./, ""); } catch { continue; }
      found.push([m.index, s.length, clean]);
    }
    return answer(text, found, v, "There is no link in this text.");
  },
};

export const extractNumbers = {
  kind: "text",
  input: input("Rent 1,250.00, power 86.40 and water 31.95.\nA refund of -20 came on day 3, that is 12.5% less."),
  fields: [
    { id: "marks", label: "1,250.50 is written", type: "choice", options: [["en", "with a dot: 1,250.50"], ["eu", "with a comma: 1.250,50"]] },
    { id: "minus", label: "A minus belongs to the number", type: "switch", default: true },
    { id: "words", label: "Also in words like B12", type: "switch" },
    { id: "line", label: "Write them", type: "choice", options: [["\n", "One per line"], [", ", "With commas"]] },
  ],
  output: { label: "Numbers", file: "numbers.txt" },
  run(text, { marks, minus, words, line }) {
    const [t, d] = marks === "en" ? [",", "\\."] : ["\\.", ","];
    const re = new RegExp(`${words ? "" : "(?<![\\p{L}\\p{N}_])"}(?:(?<![\\p{L}\\p{N}])[-\\u2212])?\\d(?:\\d{0,2}(?:(?:${t}|[ \\u00a0\\u202f'](?=\\d{3}(?!\\d)))\\d{3})+(?!\\d)|\\d{0,2}(?:${t}\\d{2})+${t}\\d{3}(?!\\d)|\\d*)(?:${d}\\d+)?${words ? "" : "(?![\\p{L}_])"}`, "gu");
    const found = [];
    for (const m of plainDigits(text).matchAll(re)) {
      const s = minus ? m[0] : m[0].replace(/^[-\u2212]/, "");
      const n = Number(s.replace("\u2212", "-").replace(marks === "en" ? /[, \u00a0\u202f']/g : /[. \u00a0\u202f']/g, "").replace(",", "."));
      if (Number.isFinite(n) && Math.abs(n) < 1e15) found.push([m.index + m[0].length - s.length, s.length, String(n), n]);
    }
    if (!found.length) return { text: "", note: "There is no number in this text." };
    const all = found.map((f) => f[3]), sum = all.reduce((a, b) => a + b, 0), show = (n) => n.toLocaleString("en-US", { maximumFractionDigits: 6 });
    const out = answer(text, found, { once: false, line });
    return { ...out, stats: [["Numbers", many(all.length)], ["Sum", show(Math.round(sum * 1e6) / 1e6)], ["Average", show(sum / all.length)], ["Smallest", show(all.reduce((a, b) => Math.min(a, b)))], ["Largest", show(all.reduce((a, b) => Math.max(a, b)))]] };
  },
};

export const extractPhoneNumbers = {
  kind: "text",
  input: input("Office: +44 20 7946 0958, mobile 07700 900123\nUS line (555) 010-0199 ext. 12\nOrder 20270105, total 1.299,00, on 2027-01-05"),
  fields: [...LOOK, { id: "code", label: "Country code for numbers without one", type: "text", placeholder: "for example 91", hint: "Then 098765 43210 becomes +919876543210." }],
  output: { label: "Phone numbers", file: "phones.txt" },
  run(text, v) {
    const code = v.code.replace(/[^\d]/g, "").replace(/^0+/, "");
    if (v.code.trim() && !/^[1-9]\d{0,2}$/.test(code)) problem("Write the country code as one to three digits, for example 91.");
    const found = [];
    // a day with or without a time is no phone number, so it is blanked out first; the places stay
    const plain = plainDigits(text).replace(/(?<![\p{L}\p{N}.,/_+-])(?:\d{4}([-./])\d{1,2}\1\d{1,2}|\d{1,2}([-./])\d{1,2}\2(?:\d{4}|\d{2}(?![-./ ]?\d)))(?:[ T,]{1,2}\d{1,2}[:.]\d{2}(?:[:.]\d{2})?)?(?![\p{L}\p{N}_/-])/gu, (s) => "x".repeat(s.length));
    const re = /(?<![\p{L}\p{N}.,/_-])(?:\+|00)?(?:\(\d{1,5}\)|\d)(?:[ \u00a0\u202f./\u2013\u2010\u2011-]{0,2}(?:\(\d{1,5}\)|\d)){6,16}(?![\p{L}\p{N}_])/gu;
    for (const m of plain.matchAll(re)) {
      const s = m[0], digits = s.replace(/\D/g, ""), plus = /^(\+|00)/.test(s), has = code && !digits.startsWith("0") && digits.startsWith(code) && digits.length - code.length >= 9;
      if (digits.length < 7 || digits.length > 15 + (s.startsWith("00") ? 2 : 0)) continue;
      if (!plus && /^\d+$/.test(s) && !(s.startsWith("0") && s.length >= 9) && s.length !== 10 && !has) continue; // some other number
      if (/^\d{1,3}(?:[.,]\d{3})+$|^\d{1,3}(?:,\d{2})+,\d{3}$/.test(s) || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(s)) continue;
      const clean = plus ? `+${digits.replace(/^00/, "")}`.replace(/^\+(\d+)$/, (_, d) => `+${/^(\+|00)\d{1,3}\s?\(0\)/.test(s) ? d.replace(/^(\d{1,3}?)0/, "$1") : d}`) : has ? `+${digits}` : code ? `+${code}${digits.replace(/^0/, "")}` : s.trim();
      found.push([m.index, s.length, clean]);
    }
    return answer(text, found, v, "There is no phone number in this text.");
  },
};

export const extractHashtags = {
  kind: "text",
  input: input("Sunset over Lisbon #sunset #lisboa with @ana.lima and @ben_k! #Sunset again, issue #42 #日本 #été2027"),
  fields: [{ id: "what", label: "Take out", type: "choice", options: [["#", "Hashtags"], ["@", "Names with @"], ["both", "Both"]] }, ...LOOK, { id: "bare", label: "Without the sign in front", type: "switch" }],
  output: { label: "Found", file: "tags.txt" },
  run(text, v) {
    const found = [];
    // a hashtag has at least one letter: #42 is none
    for (const m of text.matchAll(/(?<![\p{L}\p{N}_&/])(?:[#\uff03](?=[\p{N}_]*[\p{L}\p{M}])[\p{L}\p{M}\p{N}_\u200c\u200d]+|@[a-z0-9_](?:[a-z0-9_.-]*[a-z0-9_])?)/giu)) {
      const tag = !m[0].startsWith("@");
      if ((v.what === "#" && !tag) || (v.what === "@" && tag)) continue;
      found.push([m.index, m[0].length, v.bare ? m[0].slice(1) : m[0]]);
    }
    const n = new Map(); for (const f of found) { const k = f[2].toLowerCase(); n.set(k, [n.get(k)?.[0] ?? f[2], (n.get(k)?.[1] ?? 0) + 1]); }
    const top = [...n.values()].sort((a, b) => b[1] - a[1]);
    return answer(text, found, { ...v, line: v.line === "\n" ? "\n" : v.what === "#" && !v.bare ? " " : ", " }, `There is ${v.what === "@" ? "no name with @" : "no hashtag"} in this text.`, { rest: top[0]?.[1] > 1 ? { chart: { kind: "bars", data: top.slice(0, 8), format: (x) => `${many(x)}, ${share(x, found.length)}` } } : {} });
  },
};
