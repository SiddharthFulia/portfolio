// JSON as it was written. JSON.parse turns 12345678901234567890 into another number.
/** JSON whose numbers keep every digit when they are written again: 12345678901234567890 and 1.0 stay. */
export const exactJson = (text) => JSON.parse(text, (_, v, at) => (typeof v === "number" && at?.source && at.source !== String(v) && JSON.rawJSON ? JSON.rawJSON(at.source) : v));
/** { … }, and neither a list nor a number that keeps its digits. */
export const isMap = (v) => !!v && typeof v === "object" && !Array.isArray(v) && !JSON.isRawJSON?.(v);
/** What to say where the browser is too old for that. */
export const digitsLost = (text) => (!JSON.rawJSON && /\d{17}/.test(text) ? "Your browser rounds numbers with more than 16 digits, so the last ones may be wrong here." : undefined);
/** The number behind what exactJson gives. */
export const numberOf = (v) => (typeof v === "number" ? v : v && typeof v === "object" && JSON.isRawJSON?.(v) ? Number(v.rawJSON) : null);
