// Runs the pattern of a visitor away from the page, so that a slow one can be
// stopped. Asked with { pattern, flags, text, put }, answers once.
const MOST = 2000;
self.onmessage = ({ data: { pattern, flags, text, put } }) => {
  try {
    const all = flags.includes("g") || flags.includes("y");
    const re = new RegExp(pattern, `${flags.replace(/[gd]/g, "")}d${flags.includes("g") ? "g" : ""}`);
    const list = [];
    let count = 0;
    const add = (m) => {
      count += 1;
      if (list.length >= MOST) return;
      const names = m.groups ? Object.entries(m.indices.groups) : [];
      list.push({ from: m.index, to: m.index + m[0].length, groups: m.slice(1).map((g, k) => { const at = m.indices[k + 1]; return { name: names.find(([, x]) => x && at && x[0] === at[0] && x[1] === at[1])?.[0], text: g ?? null, from: at?.[0] }; }) });
    };
    if (all && flags.includes("g")) for (const m of text.matchAll(re)) add(m); else { const m = re.exec(text); if (m) add(m); }
    self.postMessage({ list, count, replaced: put == null ? null : text.replace(re, put) });
  } catch (e) { self.postMessage({ error: String(e.message) }); }
};
