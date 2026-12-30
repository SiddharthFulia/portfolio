// Money without the small errors of floating point numbers: every amount is a
// whole number of cents (BigInt), every division is rounded once, half a cent up.
import { num } from "../../parts/numbers.js";

/** A number as people write it, as a fraction n / 10^s. Null when it is none. */
export function dec(v) {
  const x = num(v);
  if (!Number.isFinite(x)) return null;
  const [m, e = "0"] = String(x).split("e"), [whole, part = ""] = m.split(".");
  let n = BigInt(whole + part), s = part.length - Number(e);
  if (s < 0) { n *= 10n ** BigInt(-s); s = 0; }
  return { n: x < 0 && n > 0n ? -n : n, s };
}
/** With points between the thousands, "1.234" is more than a thousand and not one and a bit. */
export const typed = (v, style) => { const s = String(v ?? "").trim(); return style === "de" && /^[-+]?\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, "") : s; };
/** A quantity may have its unit: "3 h" -> ["3", "h"]. */
export const unitOf = (v) => { const s = String(v ?? "").trim(), m = /^([-+]?[\d.,\s'’]*\d)\s*([^\d\s.,%][^\d]{0,11})$/.exec(s); return m ? [m[1], m[2].trim()] : [s, ""]; };
const ten = (s) => 10n ** BigInt(s);
/** a / b, rounded to a whole number, half away from zero. */
export function divide(a, b) {
  if (b < 0n) { a = -a; b = -b; }
  return a < 0n ? -((-a * 2n + b) / (b * 2n)) : (a * 2n + b) / (b * 2n);
}
const ZERO = { n: 0n, s: 0 }, ONE = { n: 1n, s: 0 };
const cents = (d, places) => divide(d.n * ten(places), ten(d.s));

/** An amount shared out in proportion, so that the parts add up to it exactly (largest remainder). */
export function share(total, parts) {
  const all = parts.reduce((n, p) => n + p, 0n);
  if (!all) return parts.map((_, i) => (i ? 0n : total));
  const up = all < 0n ? -1n : 1n, raw = parts.map((p) => { const x = total * p * up, k = all * up, q = x / k - (x % k < 0n ? 1n : 0n); return { q, r: x - q * k }; }); // rounded down, so what is left is never negative
  let left = total - raw.reduce((n, x) => n + x.q, 0n);
  for (const x of [...raw].sort((a, b) => (a.r === b.r ? 0 : a.r < b.r ? 1 : -1))) { if (!left) break; x.q += 1n; left -= 1n; }
  return raw.map((x) => x.q);
}

/**
 * The sums of an invoice.
 *   items  [{ qty, price, off, tax }]  as typed; without a price a line is only text; a quantity may have a unit
 *   style  how numbers are written, one of NUMBER_STYLES
 *   mode   "add": tax comes on top, "in": the prices include it, "none"
 *   split  each rate as two equal halves (CGST and SGST), each rounded by itself
 *   off    { value, kind: "percent" | "amount" }  a discount on everything, shared out over the tax rates
 * The tax is worked out once for each rate, on the sum of its lines.
 */
export function sumUp({ items, mode = "none", split = false, off, paid, whole = false, places = 2, style }) {
  const lines = items.map((i) => {
    const price = dec(typed(i.price, style));
    if (!price) return { amount: null, rate: 0 };
    const qty = String(i.qty ?? "").trim() === "" ? ONE : dec(typed(unitOf(i.qty)[0], style)) ?? ZERO, less = dec(i.off) ?? ZERO;
    // qty x price x (100 - off) / 100, rounded once
    const amount = divide(qty.n * price.n * (100n * ten(less.s) - less.n) * ten(places), ten(qty.s + price.s + less.s) * 100n);
    return { amount, rate: mode === "none" ? 0 : Math.max(0, num(i.tax) || 0) };
  });
  const subtotal = lines.reduce((n, l) => n + (l.amount ?? 0n), 0n);
  const d = dec(typed(off?.value, style)) ?? ZERO;
  const discount = off?.kind === "amount" ? cents(d, places) : divide(subtotal * d.n, 100n * ten(d.s));
  const rates = [...new Set(lines.filter((l) => l.amount != null).map((l) => l.rate))].sort((a, b) => a - b);
  const sums = rates.map((r) => lines.reduce((n, l) => n + (l.amount != null && l.rate === r ? l.amount : 0n), 0n));
  const less = share(discount, sums);
  const taxes = rates.map((rate, i) => {
    const base = sums[i] - less[i], r = dec(rate), of = mode === "in" ? 100n * ten(r.s) + r.n : 100n * ten(r.s);
    const half = split ? divide(base * r.n, of * 2n) : null;
    const tax = split ? half * 2n : divide(base * r.n, of);
    return { rate, base: mode === "in" ? base - tax : base, tax, half };
  });
  const tax = taxes.reduce((n, t) => n + t.tax, 0n);
  const exact = subtotal - discount + (mode === "add" ? tax : 0n);
  const total = whole ? divide(exact, ten(places)) * ten(places) : exact;
  const had = cents(dec(typed(paid, style)) ?? ZERO, places);
  return { lines, subtotal, discount, taxes: taxes.filter((t) => t.rate > 0), tax, net: exact - tax, rounding: total - exact, total, paid: had, due: total - had };
}

// ── Currencies ────────────────────────────────────────────────
// code: [sign, places, one, many, small one, small many]; the sign comes after the number where `after` says so
export const CURRENCIES = {
  "": ["", 2], USD: ["$", 2, "dollar", "dollars", "cent", "cents"], EUR: ["€", 2, "euro", "euros", "cent", "cents"], GBP: ["£", 2, "pound", "pounds", "penny", "pence"], INR: ["₹", 2, "rupee", "rupees", "paisa", "paise"],
  AED: ["AED", 2, "dirham", "dirhams", "fils", "fils"], AUD: ["A$", 2, "dollar", "dollars", "cent", "cents"], BDT: ["৳", 2, "taka", "taka", "poisha", "poisha"], BHD: ["BHD", 3], BRL: ["R$", 2, "real", "reais", "centavo", "centavos"],
  CAD: ["C$", 2, "dollar", "dollars", "cent", "cents"], CHF: ["CHF", 2, "franc", "francs", "centime", "centimes"], CLP: ["CLP", 0, "peso", "pesos"], CNY: ["CN¥", 2, "yuan", "yuan"], CZK: ["Kč", 2], DKK: ["kr", 2, "krone", "kroner", "øre", "øre"], EGP: ["E£", 2, "pound", "pounds", "piastre", "piastres"],
  HKD: ["HK$", 2, "dollar", "dollars", "cent", "cents"], HUF: ["Ft", 2], IDR: ["Rp", 2, "rupiah", "rupiah"], ILS: ["₪", 2, "shekel", "shekels", "agora", "agorot"], JPY: ["¥", 0, "yen", "yen"], KES: ["KSh", 2, "shilling", "shillings", "cent", "cents"], KRW: ["₩", 0, "won", "won"], KWD: ["KWD", 3, "dinar", "dinars", "fils", "fils"],
  LKR: ["Rs", 2, "rupee", "rupees", "cent", "cents"], MXN: ["MX$", 2, "peso", "pesos", "centavo", "centavos"], MYR: ["RM", 2, "ringgit", "ringgit", "sen", "sen"], NGN: ["₦", 2, "naira", "naira", "kobo", "kobo"], NOK: ["kr", 2, "krone", "kroner", "øre", "øre"], NPR: ["Rs", 2, "rupee", "rupees", "paisa", "paisa"], NZD: ["NZ$", 2, "dollar", "dollars", "cent", "cents"],
  OMR: ["OMR", 3], PHP: ["₱", 2, "peso", "pesos", "centavo", "centavos"], PKR: ["Rs", 2, "rupee", "rupees", "paisa", "paisa"], PLN: ["zł", 2], QAR: ["QAR", 2, "riyal", "riyals", "dirham", "dirhams"], RON: ["lei", 2], SAR: ["SAR", 2, "riyal", "riyals", "halala", "halalas"], SEK: ["kr", 2, "krona", "kronor", "öre", "öre"],
  SGD: ["S$", 2, "dollar", "dollars", "cent", "cents"], THB: ["฿", 2, "baht", "baht", "satang", "satang"], TRY: ["₺", 2, "lira", "lira", "kurus", "kurus"], VND: ["₫", 0, "dong", "dong"], ZAR: ["R", 2, "rand", "rand", "cent", "cents"],
};
const AFTER = new Set(["SEK", "NOK", "DKK", "PLN", "CZK", "HUF", "RON", "VND"]);
export const placesOf = (code) => (CURRENCIES[code] ?? CURRENCIES[""])[1];
export const CURRENCY_OPTIONS = Object.entries(CURRENCIES).map(([code, [sign]]) => [code, code ? (sign === code ? code : `${code} (${sign})`) : "No sign"]);

export const NUMBER_STYLES = [["en", "1,234,567.50"], ["de", "1.234.567,50"], ["fr", "1 234 567,50"], ["ch", "1'234'567.50"], ["si", "1 234 567.50"], ["in", "12,34,567.50"]];
const SIGNS = { en: [",", "."], de: [".", ","], fr: ["\u00a0", ","], ch: ["'", "."], si: ["\u00a0", "."], in: [",", "."] };

/** 123456n cents -> "1,234.56" */
export function plainAmount(n, places = 2, style = "en") {
  const [gap, point] = SIGNS[style] ?? SIGNS.en;
  const s = String(n < 0n ? -n : n).padStart(places + 1, "0"), whole = places ? s.slice(0, -places) : s, part = places ? point + s.slice(-places) : "";
  const last = whole.slice(-3), first = whole.slice(0, -3);
  const grouped = first ? `${first.replace(style === "in" ? /\B(?=(\d{2})+$)/g : /\B(?=(\d{3})+$)/g, gap)}${gap}${last}` : last;
  return `${n < 0n ? "-" : ""}${grouped}${part}`;
}
export function amount(n, code = "", style = "en") {
  const [sign, places] = CURRENCIES[code] ?? CURRENCIES[""], s = plainAmount(n < 0n ? -n : n, places, style), minus = n < 0n ? "-" : "";
  if (!sign) return minus + s;
  if (AFTER.has(code) || (code === "EUR" && ["de", "fr"].includes(style))) return `${minus}${s}\u00a0${sign}`;
  return `${minus}${sign}${/[A-Za-z]$/.test(sign) ? "\u00a0" : ""}${s}`;
}

// ── Amounts in words ──────────────────────────────────────────
const SMALL = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "  twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const below1000 = (n) => [n >= 100 ? `${SMALL[Math.floor(n / 100)]} hundred` : "", n % 100 < 20 ? (n % 100 ? SMALL[n % 100] : "") : TENS[Math.floor((n % 100) / 10)] + (n % 10 ? `-${SMALL[n % 10]}` : "")].filter(Boolean).join(" ");
/** 1234567n -> "one million two hundred thirty-four thousand five hundred sixty-seven", or with lakh and crore. */
export function inWords(n, indian = false) {
  if (n < 0n) return `minus ${inWords(-n, indian)}`;
  if (n === 0n) return "zero";
  if (indian) {
    const crore = n / 10000000n, rest = Number(n % 10000000n);
    return [crore ? `${inWords(crore, true)} crore` : "", ...[[100000, "lakh"], [1000, "thousand"]].map(([k, name], i) => { const v = Math.floor((i ? rest % 100000 : rest) / k); return v ? `${below1000(v)} ${name}` : ""; }), below1000(rest % 1000)].filter(Boolean).join(" ");
  }
  const out = [];
  for (const name of ["", " thousand", " million", " billion", " trillion", " quadrillion"]) { const v = Number(n % 1000n); if (v) out.unshift(below1000(v) + name); n /= 1000n; }
  return out.join(" ");
}
/** A whole amount: "One hundred five dollars and fifty cents". */
export function amountInWords(n, code = "", indian = false) {
  const [, places, one, many, small, smalls] = CURRENCIES[code] ?? CURRENCIES[""];
  const minus = n < 0n, all = minus ? -n : n, k = ten(places), whole = all / k, part = all % k;
  const big = `${inWords(whole, indian)}${one ? ` ${whole === 1n ? one : many}` : ""}`;
  const rest = !part ? "" : small ? ` and ${inWords(part, indian)} ${part === 1n ? small : smalls}` : ` and ${String(part).padStart(places, "0")}/${k}`;
  const s = `${minus ? "minus " : ""}${big}${rest}${one || !code ? "" : ` ${code}`}`;
  return s[0].toUpperCase() + s.slice(1);
}
