/** A number somebody typed: "1,234.5", "1.234,50", "12,5" and "50%" all work. NaN when it is none, or too large to be meant. */
export function num(v) {
  if (typeof v === "number") return v;
  let s = String(v ?? "").trim().replace(/[\s%$€£₹¥_']/g, "");
  const comma = s.lastIndexOf(","), dot = s.lastIndexOf(".");
  // the later of the two is the decimal sign; a comma alone is one unless three digits follow it
  if (comma > -1 && (dot > -1 ? comma > dot : !/^-?\d{1,3}(,\d{3})+$/.test(s))) s = s.replace(/\./g, "").replace(",", ".");
  else s = s.replace(/,/g, "");
  const n = /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s) ? Number(s) : NaN;
  return Math.abs(n) <= 1e15 ? n : NaN;
}
