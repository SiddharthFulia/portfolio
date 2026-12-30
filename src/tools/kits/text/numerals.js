// Numbers in words, and the way the Romans wrote them.
import { problem } from "../../problem.js";
import { many, plainDigits } from "./units.js";
import { Cheque, Numerals, h } from "./view.js";

const ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "zero ten twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const SCALE = ["", "thousand", "million", "billion", "trillion", "quadrillion", "quintillion", "sextillion", "septillion", "octillion", "nonillion", "decillion"];
const under100 = (n) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : ""));
const under1000 = (n, and) => [n >= 100 ? `${ONES[Math.floor(n / 100)]} hundred` : "", n % 100 ? under100(n % 100) : ""].filter(Boolean).join(and ? " and " : " ");
/** A whole number, given as a string of digits, in words. */
export function inWords(digits, { and = false, indian = false } = {}) {
  let s = digits.replace(/^0+(?=\d)/, "");
  if (s === "0") return "zero";
  const out = [];
  if (indian) {
    // thousand, lakh, crore; what is above a crore is counted in crores again
    const crores = s.length > 7 ? s.slice(0, -7) : "", rest = Number(s.slice(-7));
    if (crores) out.push(`${inWords(crores, { and, indian })} crore`);
    const lakh = Math.floor(rest / 1e5), th = Math.floor(rest / 1e3) % 100, last = rest % 1000;
    if (lakh) out.push(`${under100(lakh)} lakh`);
    if (th) out.push(`${under100(th)} thousand`);
    if (last) out.push((and && last < 100 && out.length ? "and " : "") + under1000(last, and));
    return out.join(" ");
  }
  const groups = [];
  for (; s; s = s.slice(0, -3)) groups.push(Number(s.slice(-3)));
  for (let i = groups.length - 1; i >= 0; i--) if (groups[i]) out.push(`${and && i === 0 && groups[0] < 100 && out.length ? "and " : ""}${under1000(groups[i], and)}${i ? ` ${SCALE[i]}` : ""}`);
  return out.join(" ");
}
const FIRST = { one: "first", two: "second", three: "third", five: "fifth", eight: "eighth", nine: "ninth", twelve: "twelfth" };
const ordinal = (w) => w.replace(/[a-z]+$/, (x) => FIRST[x] ?? (x.endsWith("y") ? `${x.slice(0, -1)}ieth` : `${x}th`));
const ending = (d) => { const n = Number(d.slice(-2)); return n > 10 && n < 14 ? "th" : { 1: "st", 2: "nd", 3: "rd" }[n % 10] ?? "th"; };
const year = (n) => (n < 1000 || n > 9999 || n % 1000 < 10 ? inWords(String(n)) : `${under100(Math.floor(n / 100))} ${n % 100 === 0 ? "hundred" : n % 100 < 10 ? `oh ${ONES[n % 100]}` : under100(n % 100)}`);
const grouped = (d, indian) => (indian ? d.replace(/(\d)(?=(\d\d)+\d$)/g, "$1,") : d.replace(/\B(?=(\d{3})+$)/g, ","));

// How an amount is written out on paper: words, whole amount, hundredths, those in words
const only = (coin, coins) => (n, small) => (small ? ` and ${small} ${n === 1 ? coin : coins}` : "");
const MONEY = {
  INR: { name: "Rupees", sign: "\u20b9", say: (w, b, c, small) => `rupees ${w}${only("paisa", "paise")(c, small)} only` },
  USD: { name: "Dollars", sign: "$", say: (w, b, c) => `${w} and ${String(c).padStart(2, "0")}/100 dollars` },
  GBP: { name: "Pounds", sign: "\u00a3", say: (w, b, c, small) => `${w} ${b === "1" ? "pound" : "pounds"}${only("penny", "pence")(c, small)} only` },
  EUR: { name: "Euros", sign: "\u20ac", say: (w, b, c, small) => `${w} ${b === "1" ? "euro" : "euros"}${only("cent", "cents")(c, small)}` },
  own: { name: "Another", sign: "", say: (w, b, c, small, unit) => `${w}${unit ? ` ${unit}` : ""} and ${String(c).padStart(2, "0")}/100` },
};
export const numbersToWords = {
  kind: "form",
  fields: [
    { id: "n", label: "Number", type: "number", default: "1234567.89", placeholder: "for example 1234.50", wide: true },
    { id: "cur", label: "The cheque is in", type: "choice", options: Object.entries(MONEY).map(([k, m]) => [k, m.name]), wide: true },
    { id: "unit", label: "Your currency", type: "text", default: "francs", when: (v) => v.cur === "own" },
    { id: "and", label: "With \u201cand\u201d, as in British English", type: "switch" },
    { id: "indian", label: "In lakh and crore", type: "switch", hint: "A cheque in rupees always is." },
    { id: "big", label: "Start with a capital letter", type: "switch", default: true },
  ],
  compute({ n, cur, and, indian, big, unit }) {
    let s = plainDigits(String(n)).trim().replace(/[\s_'\u2019$€£₹¥]/g, "").replace(/^([-+]?)(?:rs\.?|inr)(?=[\d.])/i, "$1").replace(/\/-$/, "");
    if (/^-?\d{1,3}(\.\d{3}){2,}$/.test(s)) s = s.replace(/\./g, ""); // 1.234.567
    if (/^-?\d{1,3}(\.\d{3})+,\d+$/.test(s) || /^-?\d+,\d{1,2}$/.test(s) || /^-?\d+,\d{4,}$/.test(s)) s = s.replace(/\./g, "").replace(",", "."); // 1.234,50
    s = s.replace(/,/g, "").replace(/^\+/, "").replace("\u2212", "-");
    const m = /^(-?)(\d*)(?:\.(\d*))?$/.exec(s);
    if (!m || (!m[2] && !m[3])) problem("Write a number in digits, for example 1234.50.");
    const whole = (m[2] || "0").replace(/^0+(?=\d)/, ""), part = m[3] ?? "";
    if (whole.length > 36) problem("Numbers with up to 36 digits have a name here. This one is longer.");
    if (part.length > 30) problem("Up to 30 digits behind the point can be read out.");
    const words = inWords(whole, { and, indian }), minus = m[1] && /[1-9]/.test(whole + part) ? "minus " : "";
    const up = (t) => (big ? t[0].toUpperCase() + t.slice(1) : t), full = minus + words + (part ? ` point ${[...part].map((d) => ONES[Number(d)]).join(" ")}` : "");
    // a cheque has two digits behind the point; the third one rounds
    let cents = Number(`${part}00`.slice(0, 2)) + (Number(part[2] ?? 0) >= 5 ? 1 : 0), bills = whole;
    if (cents === 100) { cents = 0; bills = String(BigInt(whole) + 1n); }
    const money = MONEY[cur] ?? MONEY.USD, lakh = cur === "INR" || (cur === "own" && indian), written = up(money.say(inWords(bills, { and: and || cur === "GBP", indian: lakh }), bills, cents, cents ? under100(cents) : "", unit.trim().slice(0, 40)));
    const rows = m[1] ? [] : [["On a cheque", written]], cut = /[1-9]/.test(part.slice(2));
    if (!/[1-9]/.test(part) && !m[1]) { rows.push(["In a row", up(ordinal(words)), `${grouped(whole, indian)}${ending(whole)}`]); if (whole.length === 4) rows.push(["As a year", up(year(Number(whole)))]); }
    const sum = `${money.sign}${grouped(bills, lakh)}.${String(cents).padStart(2, "0")}`;
    return {
      big: { value: up(full), label: `${m[1] ? "-" : ""}${grouped(whole, indian)}${part ? `.${part}` : ""}` },
      picture: !m[1] && bills.length <= 13 && /[1-9]/.test(bills + cents) ? h(Cheque, { sum, words: written }) : null, rows,
      note: [cut && "The cheque is rounded to two digits behind the point.", /^-?\d{1,3}\.\d{3}$/.test(s) && `The dot was read as a decimal point. For ${grouped(s.replace(/[-.]/g, ""), false)}, write it without the dot.`].filter(Boolean).join(" ") || null,
    };
  },
};

const ROMAN = [[1000, "M"], [900, "CM"], [500, "D"], [400, "CD"], [100, "C"], [90, "XC"], [50, "L"], [40, "XL"], [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]];
const steps = (n) => { const out = []; for (const [v, r] of ROMAN) while (n >= v) { const l = out.at(-1); if (l?.[2] === r) { l[0] += r; l[1] += v; } else out.push([r, v, r]); n -= v; } return out.map(([r, v]) => [r, v]); };
const roman = (n) => steps(n).map((s) => s[0]).join("");
const LINE = "\u0305";
const bar = (s) => Array.from(s, (c) => c + LINE).join("");
export const romanNumerals = {
  kind: "form",
  fields: [{ id: "n", label: "A number, a date or Roman numerals", type: "text", default: "2027", placeholder: "for example 2027, 30/12/2026 or MMXXVII" }],
  compute({ n }) {
    const s = plainDigits(String(n)).normalize("NFKC").trim().replace(/[\s.,_]/g, "").toUpperCase();
    if (!s) problem("Write a number such as 2027, or Roman numerals such as MMXXVII.");
    const date = /^(?:(\d{1,2})([/.-])(\d{1,2})\2(\d{4}|\d{2})|(\d{4})-(\d{1,2})-(\d{1,2}))$/.exec(plainDigits(String(n)).trim());
    if (date) {
      const list = (date[1] ? [date[1], date[3], date[4]] : [date[7], date[6], date[5]]).map(Number);
      if (list.some((v) => !v)) problem("The Romans had no sign for zero, so there is no day, month or year 0.");
      if (list[0] > 31 || list[1] > 31 || (list[0] > 12 && list[1] > 12)) problem("That is no date. Write it as day, month and year, for example 30/12/2026.");
      return { big: { label: list.join("/"), value: list.map(roman).join(" \u00b7 ") }, picture: h(Numerals, { parts: list.map((v) => [roman(v), v]), apart: true }), note: "In the order you wrote it, with a dot between the parts." };
    }
    if (/^\d+$/.test(s)) {
      const v = Number(s);
      if (!v) problem("The Romans had no sign for zero.");
      if (s.length > 7 || v > 3_999_999) problem("Roman numerals go up to 3,999,999, with a line above for thousands.");
      const high = v > 3999 ? Math.floor(v / 1000) : 0, low = v - high * 1000, parts = [...(high ? steps(high).map(([r, x]) => [bar(r), x * 1000]) : []), ...steps(low)];
      return { big: { label: many(v), value: (high ? bar(roman(high)) : "") + roman(low) }, picture: h(Numerals, { parts }), note: high ? "The line above a letter makes it a thousand times larger." : null };
    }
    const plain = s.replaceAll(LINE, "");
    if (!/^[IVXLCDM]+$/.test(plain)) problem(`Roman numerals only use I, V, X, L, C, D and M${/[A-Z]/.test(plain) ? `, so ${[...plain].find((c) => !"IVXLCDM".includes(c))} does not fit` : ""}.`);
    if (plain.length > 40) problem("That is longer than any number the Romans wrote.");
    const val = Object.fromEntries(ROMAN.map(([v, r]) => [r, v])), list = [...s.matchAll(/([IVXLCDM])(\u0305?)/g)].map((m) => val[m[1]] * (m[2] ? 1000 : 1));
    const twice = list.findIndex((v, i) => i > 1 && list[i - 1] < v && list[i - 2] < v);
    if (twice > 0) problem(`${s} can be read in two ways, so it is no Roman number. Only one smaller letter stands in front of a larger one, as in IX.`);
    const sum = list.reduce((t, v, i) => t + (v < (list[i + 1] ?? 0) ? -v : v), 0);
    const high = sum > 3999 ? Math.floor(sum / 1000) : 0, right = (high ? bar(roman(high)) : "") + roman(sum - high * 1000);
    if (sum > 3_999_999 || sum < 1) problem("These letters do not make a number the usual way.");
    const parts = [...(high ? steps(high).map(([r, x]) => [bar(r), x * 1000]) : []), ...steps(sum - high * 1000)];
    return { big: { label: s, value: many(sum), copy: sum }, picture: h(Numerals, { parts }), note: right === s ? null : `The usual way to write ${many(sum)} is ${right}.` };
  },
};
