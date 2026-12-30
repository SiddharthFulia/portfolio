/** Does this visitor write 1,00,000 for a hundred thousand? */
export const LAKH = typeof window !== "undefined" && (navigator.languages ?? [navigator.language]).some((l) => /-IN$|^(hi|mr|gu|kn|ml|ta|te|pa)\b/i.test(l));

/** A number somebody typed: "1,234.5", "1.234,50", "1,20,000", "₹500/-", "12,5" and "50%" all work, and so do the digits of Hindi and Arabic. NaN when it is none, or too large to be meant. */
export function num(v) {
  if (typeof v === "number") return v;
  let s = String(v ?? "").trim().replace(/[\s%$€£₹¥_'’]/g, "").replace(/^([-+]?)(?:rs\.?|inr)(?=[\d.])/i, "$1").replace(/\/-$/, "")
    .replace(/[\u0660-\u0669\u06f0-\u06f9\u0966-\u096f]/g, (c) => String(c < "\u0966" ? c.charCodeAt(0) & 15 : c.charCodeAt(0) - 0x966));
  const comma = s.lastIndexOf(","), dot = s.lastIndexOf(".");
  // the later of the two is the decimal sign; a comma alone is one unless three digits follow it, as in 1,234 or 1,20,000
  if (comma > -1 && (dot > -1 ? comma > dot : !/^[-+]?\d{1,3}(,\d{2,3})*,\d{3}$/.test(s))) s = s.replace(/\./g, "").replace(",", ".");
  else s = s.replace(/,/g, "");
  const n = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s) ? Number(s) : NaN;
  return Math.abs(n) <= 1e15 ? n : NaN;
}
