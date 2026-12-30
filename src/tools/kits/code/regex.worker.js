// Runs the pattern of a visitor away from the page, so that a slow one can be
// stopped. Asked with { pattern, flags, text, put }, answers once.
import { groupNames } from "./regex-read.js";

const MOST = 2000;
self.onmessage = ({ data: { pattern, flags, text, put } }) => {
  try {
    const all = flags.includes("g") || flags.includes("y");
    const re = new RegExp(pattern, `${flags.replace(/[gd]/g, "")}d${flags.includes("g") ? "g" : ""}`);
    const list = [], names = groupNames(pattern, flags);
    let count = 0;
    const add = (m) => {
      count += 1;
      if (list.length >= MOST) return;
      list.push({ from: m.index, to: m.index + m[0].length, groups: m.slice(1).map((g, k) => { return { name: names[k] ?? undefined, text: g ?? null, from: m.indices[k + 1]?.[0] }; }) });
    };
    if (all && flags.includes("g")) for (const m of text.matchAll(re)) add(m); else { const m = re.exec(text); if (m) add(m); }
    self.postMessage({ list, count, replaced: put == null ? null : text.replace(re, put) });
  } catch (e) { self.postMessage({ error: String(e.message) }); }
};
