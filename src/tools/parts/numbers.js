/** Does this visitor write 1,00,000 for a hundred thousand? */
export const LAKH = typeof window !== "undefined" && (navigator.languages ?? [navigator.language]).some((l) => /-IN$|^(hi|mr|gu|kn|ml|ta|te|pa)\b/i.test(l));
/** Does this visitor write 1,5 for one and a half? */
const COMMA = typeof window !== "undefined" && (1.5).toLocaleString(navigator.language).includes(",");

/** The digits of Hindi, Bengali, Tamil, Arabic and others as 0 to 9, the real minus sign as a hyphen, the points of Arabic as ours. */
export const latin = (text) => String(text ?? "")
  .replace(/[\u0660-\u0669\u06f0-\u06f9\uff10-\uff19]/g, (c) => String(c.charCodeAt(0) & 15))
  .replace(/[\u0966-\u096f\u09e6-\u09ef\u0a66-\u0a6f\u0ae6-\u0aef\u0b66-\u0b6f\u0be6-\u0bef\u0c66-\u0c6f\u0ce6-\u0cef\u0d66-\u0d6f]/g, (c) => String((c.charCodeAt(0) & 127) - 0x66))
  .replace(/[\u2212\u2013\ufe63\uff0d]/g, "-").replace(/\u066b/g, ".").replace(/[\u066c\u060c]/g, ",").replace(/\u066a/g, "%");

// Without spaces, currency and percent. A space or an apostrophe between two digits stays, and spoils the number,
// unless it stands between thousands: 12 500 and 1'000 are numbers, 5'9 and 1 1 are not.
const bare = (v) => latin(v).trim()
  .replace(/(?<=\d)(?:\s+|['\u2019_])(?=(?:\d{2}(?:\s+|['\u2019_]))*\d{3}(?!\d))/g, "").replace(/(?<!\d)\s+|\s+(?!\d)/g, "")
  .replace(/^([-+]?)(?:rs\.?|inr|usd|eur|gbp|[$€£₹¥%])([-+]?)(?=[\d.,])/i, "$1$2").replace(/\/-$/, "").replace(/(?<=[\d.])(?:rs\.?|inr|usd|eur|gbp|[$€£₹¥%])$/i, "");

const COMMAS = /^[-+]?[1-9]\d{0,2}(,\d{2,3})*,\d{3}$/, POINTS = /^[-+]?[1-9]\d{0,2}(\.\d{3})+$/;

/** A number somebody typed, as a computer writes it: "1.234,50" -> "1234.50". Every digit is kept. "" when it is none. */
export function plainNumber(v) {
  const [, typed, power = ""] = bare(v).match(/^([^e]*)(e[-+]?\d+)?$/i) ?? ["", ""];
  const comma = typed.lastIndexOf(","), point = typed.lastIndexOf(".");
  let s = typed;
  if (comma > -1 && point > -1) {
    // the later one is the decimal sign, the other stands between thousands
    const at = Math.max(comma, point), whole = typed.slice(0, at);
    if (!(comma > point ? POINTS : COMMAS).test(whole)) return "";
    s = `${whole.replace(/[.,]/g, "")}.${typed.slice(at + 1)}`;
  } else if (COMMAS.test(typed)) s = typed.replaceAll(",", "");
  else if (comma > -1) s = typed.replace(",", "."); // 12,5 and also 0,125
  else if (POINTS.test(typed) && typed.indexOf(".") !== point) s = typed.replaceAll(".", "");
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(s) ? s + power : "";
}

/** A number somebody typed: "1,234.5", "1.234,50", "1,20,000", "₹500/-", "12,5" and "50%" all work, and so do the digits of Hindi and Arabic. NaN when it is none, or too large to be meant. */
export function num(v) {
  if (typeof v === "number") return v;
  const s = plainNumber(v), n = s ? Number(s) : NaN;
  return Math.abs(n) <= 1e15 ? n : NaN;
}

/** "1,234" is a thousand to one reader and a little more than one to the next. Says which it was here, or "". */
export function readAs(v, comma = COMMA) {
  const s = bare(v), other = s.replace(",", ".");
  if (/^[-+]?[1-9]\d{0,2},\d{3}$/.test(s)) return `Read as ${s.replace(",", "")}, not ${other}`;
  return comma && /^[-+]?[1-9]\d{0,2}\.\d{3}$/.test(s) ? `Read as ${s}, not ${s.replace(".", "")}` : "";
}

/** A list of numbers, cut where one ends: at lines, spaces and semicolons, and at commas when these do not belong to a number. 100,200,300 are three. */
export function splitNumbers(text) {
  const s = latin(text).trim(), apart = /[\s;]/.test(s);
  return s.split(/[\s;]+/).flatMap((t) => { const c = t.replace(/^,+|,+$/g, ""); return apart && plainNumber(c) ? [c] : c.split(","); }).filter(Boolean);
}
