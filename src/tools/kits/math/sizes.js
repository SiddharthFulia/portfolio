// Kitchen measures, shoes and clothes.
import { line, path, picture, rect, text } from "./draw.js";
import { fixed, need, problem, show } from "./say.js";

// ── Cups and grams. Grams in a US cup of 236.6 ml, rounded from the charts of bakers and food tables
const FOOD = {
  water: ["Water", 236.6], flour: ["Flour, plain", 120], whole: ["Flour, whole wheat", 115], sugar: ["Sugar", 200], brown: ["Brown sugar, pressed", 215], icing: ["Icing sugar", 115], butter: ["Butter", 227], milk: ["Milk", 244], cream: ["Cream", 238], yogurt: ["Yogurt", 245], oil: ["Oil", 217],
  honey: ["Honey", 340], maple: ["Maple syrup", 315], cocoa: ["Cocoa", 85], starch: ["Corn starch", 120], rice: ["Rice, raw", 185], oats: ["Rolled oats", 95], salt: ["Table salt", 290], almond: ["Ground almonds", 96], walnut: ["Walnuts, chopped", 115], raisins: ["Raisins", 148], chips: ["Chocolate chips", 170], peanut: ["Peanut butter", 260], crumbs: ["Breadcrumbs, dry", 110], parmesan: ["Parmesan, grated", 100], powder: ["Baking powder", 200], soda: ["Baking soda", 230], yeast: ["Dry yeast", 150],
};
const CUP = 236.5882365, ML = { cup: CUP, mcup: 250, tbsp: CUP / 16, tsp: CUP / 48, floz: CUP / 8, ml: 1, dl: 100, l: 1000 }, GR = { g: 1, kg: 1000, oz: 28.349523125, lb: 453.59237 };
const MEASURE = [["cup", "cups (US)"], ["mcup", "cups (250 ml)"], ["tbsp", "tablespoons"], ["tsp", "teaspoons"], ["ml", "ml"], ["dl", "dl"], ["l", "litres"], ["floz", "fluid ounces"], ["g", "grams"], ["kg", "kilograms"], ["oz", "ounces"], ["lb", "pounds"]];
/** 1.33 -> "1 1/3", when a kitchen measure is near enough */
export function spoon(v) {
  const FR = [[0, ""], [1 / 8, "1/8"], [1 / 4, "1/4"], [1 / 3, "1/3"], [1 / 2, "1/2"], [2 / 3, "2/3"], [3 / 4, "3/4"], [1, ""]], w = Math.floor(v + 1e-9), rest = v - w, [f, words] = FR.reduce((a, b) => (Math.abs(b[0] - rest) < Math.abs(a[0] - rest) ? b : a));
  if (Math.abs(f - rest) > Math.max(0.045, v * 0.02)) return fixed(v, 2);
  const n = f === 1 ? w + 1 : w;
  return words ? `${n ? `${n} ` : ""}${words}` : n ? String(n) : fixed(v, 2);
}
export const cupsToGrams = {
  kind: "form",
  fields: [
    { id: "food", label: "What is it?", type: "choice", wide: true, options: Object.entries(FOOD).map(([k, v]) => [k, v[0]]), default: "flour" },
    { id: "x", label: "How much", type: "text", default: "2" }, { id: "unit", label: "Measured in", type: "choice", options: MEASURE },
  ],
  compute({ food, x, unit }) {
    const v = need(x, "Write how much, for example 2, 1/2 or 250.", { above: 0, max: 1e6 }), [name, grams] = FOOD[food], dense = grams / CUP, ml = unit in ML ? v * ML[unit] : (v * GR[unit]) / dense, g = ml * dense, wet = unit in ML;
    return {
      big: wet ? { label: name, value: g >= 50 ? `${fixed(g, 0)} g` : `${fixed(g, 1)} g`, note: `${show(ml, 3)} ml` } : { label: name, value: ml > CUP / 5 ? `${spoon(ml / CUP)} ${ml / CUP > 1.05 ? "cups" : "cup"}` : ml >= ML.tbsp * 0.95 ? `${spoon(ml / ML.tbsp)} tbsp` : `${spoon(ml / ML.tsp)} tsp`, note: `to the nearest spoon or part of a cup, ${show(ml, 3)} ml exactly` },
      picture: jug(ml, g),
      rows: [["Grams", `${fixed(g, 1)} g`], ["Ounces", `${fixed(g / GR.oz, 2)} oz`], ["Cups (US)", spoon(ml / CUP)], ["Cups (250 ml)", spoon(ml / 250)], ["Tablespoons", spoon(ml / ML.tbsp)], ["Teaspoons", spoon(ml / ML.tsp)], ["Millilitres", `${fixed(ml, 0)} ml`]],
      note: food === "water" ? undefined : "How a cup is filled changes its weight by a tenth or more. Flour is meant spooned in and levelled.",
    };
  },
};
/** A measuring jug filled to the line. */
function jug(ml, g) {
  const full = [15, 30, 60, 125, 250, 500, 1000, 2000, 5000, 10000, 50000, 100000, 1e6, 1e7, 1e12].find((m) => m >= ml * 1.05), step = full / 5;
  return picture(`A jug filled to ${show(ml, 3)} ml, that is ${show(g, 3)} g`, 220, (w) => {
    const x = w / 2 - 80, top = 24, base = 206, Y = (v) => base - 6 - (v / full) * (base - top - 22), y = Y(ml), wide = (yy) => 10 * (1 - (yy - top) / (base - top));
    return [
      path(`M${x - wide(y)} ${y}L${x} ${base - 8}q0 8 8 8h124q8 0 8 -8L${x + 140 + wide(y)} ${y}z`, "tint", { style: { fill: "rgb(var(--accent-c) / 0.45)" } }), line(x - wide(y), y, x + 140 + wide(y), y, "ink"),
      path(`M${x - 24} ${top - 6}L${x - 10} ${top + 6}L${x} ${base - 8}q0 8 8 8h124q8 0 8 -8L${x + 150} ${top}H${x - 6}`, "thin", { strokeWidth: 2 }), path(`M${x + 148} ${top + 26}c44 -4 46 96 -4 98`, "thin", { strokeWidth: 2 }),
      [1, 2, 3, 4, 5].map((i) => [line(x + 6, Y(i * step), x + 26, Y(i * step), "thin"), text(x + 32, Y(i * step), `${show(i * step, 4)}${i === 5 ? " ml" : ""}`, { cls: "t2", anchor: "start" })]), text(x + 104, Math.min(base - 18, y + 20), `${show(g, 3)} g`),
    ];
  });
}

// ── Shoes, from the length of the foot (ISO/TS 19407)
const halves = (v) => Math.round(v * 2) / 2, SHOE = { cm: [(f) => f, (s) => s], eu: [(f) => 1.5 * f + 2, (s) => (s - 2) / 1.5], uk: [(f) => (3 * f) / 2.54 - 23, (s) => ((s + 23) * 2.54) / 3], usm: [(f) => (3 * f) / 2.54 - 22, (s) => ((s + 22) * 2.54) / 3], usw: [(f) => (3 * f) / 2.54 - 21, (s) => ((s + 21) * 2.54) / 3] };
export const shoeSizes = {
  kind: "form",
  fields: [
    { id: "know", label: "You know", type: "choice", options: [["eu", "EU size"], ["uk", "UK size"], ["usm", "US size, men"], ["usw", "US size, women"], ["cm", "Length of the foot in cm"], ["inch", "Length of the foot in inches"]] },
    { id: "x", label: "Size or length", type: "number", default: "42", hint: "Heel to the longest toe, standing, and the longer foot counts." },
  ],
  compute({ know, x }) {
    const v = need(x, "Write your size, for example 42.", { above: 0, max: 100 }), cm = know === "inch" ? v * 2.54 : SHOE[know][1](v);
    if (cm < 20 || cm > 36) problem("This page is for adult feet between 20 and 36 cm. Check whether the size fits the country you chose.");
    const say = (f) => ({ eu: fixed(halves(SHOE.eu[0](f)), 1), uk: fixed(halves(SHOE.uk[0](f)), 1), usm: fixed(halves(SHOE.usm[0](f)), 1), usw: fixed(halves(SHOE.usw[0](f)), 1) }), s = say(cm), [label, value] = { eu: ["UK, US men or US women", `UK ${s.uk}, US ${s.usm} or ${s.usw}`], uk: ["EU, US men or US women", `EU ${s.eu}, US ${s.usm} or ${s.usw}`], usm: ["EU, UK and US women", `EU ${s.eu}, UK ${s.uk}, US ${s.usw}`], usw: ["EU, UK and US men", `EU ${s.eu}, UK ${s.uk}, US ${s.usm}`] }[know] ?? ["EU, UK, US men or US women", `EU ${s.eu}, UK ${s.uk}, US ${s.usm} or ${s.usw}`];
    return {
      big: { label, value, note: `for a foot of ${fixed(cm, 1)} cm` },
      picture: picture(`The sole of a foot ${fixed(cm, 1)} cm long`, 170, (w) => { const k = Math.min(9, (w - 40) / 31), L = cm * k, x0 = (w - L) / 2, y = 66, p = (a, b) => `${x0 + a * L} ${y + b * L}`; return [path(`M${p(0, 0.02)}C${p(0, -0.16)} ${p(0.16, -0.15)} ${p(0.3, -0.12)}S${p(0.55, -0.12)} ${p(0.7, -0.18)}S${p(0.98, -0.18)} ${p(1, -0.05)}S${p(0.86, 0.19)} ${p(0.68, 0.19)}S${p(0.42, 0.11)} ${p(0.3, 0.13)}S${p(0, 0.17)} ${p(0, 0.02)}Z`, "shape"), line(x0, 124, x0 + L, 124, "ink"), line(x0, 116, x0, 132, "ink"), line(x0 + L, 116, x0 + L, 132, "ink"), Array.from({ length: Math.floor(cm) }, (_, i) => line(x0 + (i + 1) * k, 124, x0 + (i + 1) * k, (i + 1) % 5 ? 120 : 116, "thin")), text(w / 2, 150, `${fixed(cm, 1)} cm, ${fixed(cm / 2.54, 1)} inches`)]; }),
      rows: [["EU", s.eu], ["UK", s.uk], ["US, men", s.usm], ["US, women", s.usw], ["Japan, or Mondopoint", `${fixed(halves(cm), 1)} cm, ${Math.round(halves(cm) * 10)}`]],
      table: { head: ["Foot in cm", "EU", "UK", "US men", "US women"], rows: Array.from({ length: 19 }, (_, i) => 22 + i / 2).map((f) => { const r = say(f); return [`${f.toFixed(1)}${Math.abs(f - cm) < 0.25 || (f - cm === 0.25) ? " (yours)" : ""}`, r.eu, r.uk, r.usm, r.usw]; }), file: "shoe-sizes.csv" },
      note: "Worked out from the length of the foot, as the international standard does. Brands differ by up to a size, so trust the centimetres on the box most.",
    };
  },
};

// ── Clothes: German sizes follow the body (EN 13402), the others go along in steps of two
const WOMEN = Array.from({ length: 12 }, (_, i) => { const de = 32 + 2 * i, bust = de <= 46 ? 2 * de + 12 : 104 + 3 * (de - 46), hip = de <= 46 ? bust + 8 : [117, 122, 127, 132][(de - 48) / 2]; return { us: 2 + 2 * i, uk: 6 + 2 * i, de, fr: de + 2, it: de + 6, bust, waist: bust - 16, hip }; });
const MEN = Array.from({ length: 11 }, (_, i) => { const eu = 44 + 2 * i, chest = eu <= 60 ? eu * 2 : [126, 132][(eu - 62) / 2]; return { eu, uk: eu - 10, us: eu - 10, chest, waist: chest - 12 }; });
const NECK = [[36, "14"], [37, "14 1/2"], [38, "15"], [39, "15 1/2"], [40, "15 3/4"], [41, "16"], [42, "16 1/2"], [43, "17"], [44, "17 1/2"], [45, "18"], [46, "18 1/2"]];
const letters = (chest, edges) => ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"][edges.findIndex((e) => chest < e)] ?? "5XL";
const SETS = {
  women: { list: WOMEN, head: [["us", "US"], ["uk", "UK"], ["de", "Germany"], ["fr", "France"], ["it", "Italy"], ["bust", "Bust, cm"], ["waist", "Waist, cm"], ["hip", "Hip, cm"]], letter: (r) => letters(r.bust, [82, 90, 98, 107, 119, 131]) },
  men: { list: MEN, head: [["eu", "EU"], ["uk", "UK"], ["us", "US"], ["chest", "Chest, cm"], ["waist", "Waist, cm"]], letter: (r) => letters(r.chest, [86, 94, 102, 110, 118, 129]) },
};
const SHORT = { Germany: "DE", France: "FR", Italy: "IT" };
const pickFrom = (set) => SETS[set].head.map(([k, l]) => [k, /cm/.test(l) ? l : `${{ Germany: "German", France: "French", Italy: "Italian" }[l] ?? l} size`]);
export const clothesSizes = {
  kind: "form",
  fields: [
    { id: "what", label: "What for?", type: "choice", wide: true, options: [["women", "Women's clothes"], ["men", "Men's jackets"], ["shirt", "Shirts by collar"]] },
    { id: "w", label: "You know the", type: "choice", options: pickFrom("women"), default: "de", when: (v) => v.what === "women" }, { id: "m", label: "You know the", type: "choice", options: [...pickFrom("men"), ["inch", "Chest, inches"]], when: (v) => v.what === "men" }, { id: "s", label: "You know the", type: "choice", options: [["cm", "Neck in cm"], ["in", "Neck in inches"]], when: (v) => v.what === "shirt" },
    { id: "x", label: "Size or measure", type: "number", default: "38" },
  ],
  compute({ what, w, m, s, x }) {
    const v = need(x, "Write the size or the measure, for example 38.", { min: 0, max: 400 });
    if (what === "shirt") {
      const cm = s === "in" ? v * 2.54 : v;
      if (cm < 35 || cm > 47.5) problem("Collars go from 36 to 46 cm, or 14 to 18 1/2 inches. Check which of the two you wrote.");
      const row = NECK.reduce((a, r) => (Math.abs(r[0] - cm) < Math.abs(a[0] - cm) ? r : a));
      return { big: { label: "Collar", value: `${row[0]} or ${row[1]} inches`, note: "in centimetres in Europe, in inches in the UK and the US" }, table: { head: ["Europe, cm", "UK and US, inches"], rows: NECK.map((r) => [String(r[0]), r[1]]), file: "collars.csv" }, note: "Measured around the neck where the collar sits, with room for a finger." };
    }
    const set = SETS[what], know = what === "women" ? w : m, key = know === "inch" ? "chest" : know, t = know === "inch" ? v * 2.54 : v, body = ["bust", "waist", "hip", "chest"].includes(key), low = set.list[0][key], high = set.list.at(-1)[key];
    if (t < low - (body ? 6 : 0) || t > high + (body ? 6 : 0)) problem(`This table goes from ${low} to ${high} there. Check whether the number fits what you chose.`);
    const r = set.list.reduce((a, q) => (Math.abs(q[key] - t) < Math.abs(a[key] - t) ? q : a)), sizes = set.head.filter(([, l]) => !/cm/.test(l)), measures = set.head.filter(([, l]) => /cm/.test(l));
    return {
      big: { label: "The same size", value: sizes.slice(0, 3).map(([k, l]) => `${l === "Germany" ? "DE" : l} ${r[k]}`).join(", "), note: `mostly sold as ${set.letter(r)}` },
      picture: picture(`Bars for ${measures.map(([k, l]) => `${l} ${r[k]}`).join(", ")}`, measures.length * 44 + 4, (W) => measures.map(([k, l], i) => { const long = 90 + (r[k] / 160) * (W - 190); return [text(0, i * 44 + 20, l.replace(", cm", ""), { anchor: "start" }), rect(76, i * 44 + 5, long - 76, 30, "fill", { rx: 9 }), text(long + 10, i * 44 + 20, `${r[k]} cm, ${fixed(r[k] / 2.54, 1)} in`, { anchor: "start", cls: "t2" })]; })),
      table: { head: set.head.map(([, l]) => SHORT[l] ?? l.replace(", cm", "")), rows: set.list.map((q) => set.head.map(([k]) => (q === r && k === set.head[0][0] ? `${q[k]} (yours)` : String(q[k])))), file: "clothes-sizes.csv" },
      note: "Body measures of the European standard, in centimetres in the table. Brands cut one or two sizes larger or smaller, so trust the measures more than the number.",
    };
  },
};
