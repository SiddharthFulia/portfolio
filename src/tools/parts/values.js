// The settings a tool starts with: its defaults, the preset of its entry in the
// catalog, and what the address says: /tools/compress-image?how=size&kb=1000
//
// A default can be a function. With now: true the field is about today, and it goes
// on with the calendar until somebody chooses a value:
//
//   { id: "from", label: "From", type: "date", now: true, default: () => iso(today()) }
const first = (f) => (typeof f.default === "function" ? f.default() : f.default) ?? (f.type === "choice" ? f.options[0][0] : f.type === "switch" ? false : f.type === "slider" ? f.min : "");
export const startValues = (fields = [], preset) => Object.fromEntries(fields.map((f) => [f.id, preset?.[f.id] ?? first(f)]));

const ofNow = (fields) => (fields ?? []).filter((f) => f.now).map((f) => f.id);
/** What a tool starts with has to say which fields about today somebody chose: none. */
export const startState = (fields, preset, given) => ({ values: { ...startValues(fields, preset), ...given }, ...(ofNow(fields).length && { chosen: ofNow(fields).filter((id) => id in (given ?? {})) }) });
/** After a change: a field about today that has another value now was chosen by hand. */
export function withChosen(fields, before, after) {
  const now = ofNow(fields);
  if (!now.length || after.chosen !== before.chosen) return after;
  const fresh = now.filter((id) => after.values?.[id] !== before.values?.[id] && !before.chosen?.includes(id));
  return fresh.length ? { ...after, chosen: [...(before.chosen ?? []), ...fresh] } : after;
}
/** Saved work, taken up again. Fields that are newer than it get their default, and what nobody chose is about today again.
    Work from before `chosen` was written down can't tell, so there everything stays as it was. */
export function takeUp(fields, start, kept) {
  if (!fields?.length || !kept.values) return { ...start, ...kept };
  const chosen = kept.chosen ?? ofNow(fields), values = { ...start.values, ...kept.values };
  for (const id of ofNow(fields)) if (!chosen.includes(id)) values[id] = start.values[id];
  return { ...start, ...kept, values, ...(ofNow(fields).length && { chosen }) };
}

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
