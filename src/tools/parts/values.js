// The settings a tool starts with: its defaults, the preset of its entry in the
// catalog, and what the address says: /tools/compress-image?how=size&kb=1000
export const startValues = (fields = [], preset) =>
  Object.fromEntries(fields.map((f) => [f.id, preset?.[f.id] ?? f.default ?? (f.type === "choice" ? f.options[0][0] : f.type === "switch" ? false : f.type === "slider" ? f.min : "")]));

/** The settings named in the address. A value the field can't have is left out. */
export function valuesIn(search, fields = []) {
  const asked = new URLSearchParams(search), out = {};
  for (const f of fields) {
    const v = asked.get(f.id);
    if (v == null) continue;
    if (f.type === "switch") out[f.id] = !["", "0", "false", "no"].includes(v);
    else if (f.type === "slider") { const n = Number(v); if (Number.isFinite(n) && v !== "") out[f.id] = Math.min(f.max, Math.max(f.min, n)); }
    else if (f.type === "choice") { const o = f.options.find(([key]) => String(key) === v); if (o) out[f.id] = o[0]; }
    else out[f.id] = v.slice(0, 5000);
  }
  return out;
}
