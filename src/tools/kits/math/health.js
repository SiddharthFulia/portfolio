// Weight, energy and body fat. All of them are estimates and say so.
import { path, picture, rect, text } from "./draw.js";
import { usesLakh } from "./coins.js";
import { fixed, inches, need, problem } from "./say.js";

const LB = 0.45359237;
export const HOW = { id: "how", label: "Measured in", type: "choice", options: [["m", "kg and cm"], ["i", "lb, ft and in"]] };
const m = (v) => v.how !== "i", i = (v) => v.how === "i";
export const WEIGHT = [{ id: "kg", label: "Weight", type: "number", default: "70", unit: "kg", when: m }, { id: "lb", label: "Weight", type: "number", default: "154", unit: "lb", when: i }];
export const HEIGHT = [{ id: "cm", label: "Height", type: "number", default: "172", unit: "cm", when: m }, { id: "ft", label: "Feet", type: "number", default: "5", unit: "ft", hint: "Or all of it here: 5'8", when: i }, { id: "inch", label: "Inches", type: "number", default: "8", unit: "in", when: i }];
export const AGE = { id: "age", label: "Age", type: "number", default: "30" }, SEX = { id: "sex", label: "Formula for", type: "choice", options: [["f", "Women"], ["m", "Men"]] };
export const weightOf = (v) => (v.how === "i" ? need(v.lb, "Write the weight in pounds, for example 154.", { min: 44, max: 1400 }) * LB : need(v.kg, "Write the weight in kilograms, for example 70.", { min: 20, max: 650 }));
export const heightOf = (v) => { const h = v.how === "i" ? inches(v.ft, v.inch, { max: 110 }) * 2.54 : need(v.cm, "Write the height in centimetres, for example 172.", { min: 50, max: 280 }); if (h < 50 || h > 280) problem("Write the height of a person, for example 5 ft 8 in."); return h; };
export const kgs = (kg, how) => (how === "i" ? `${fixed(kg / LB, 1)} lb` : `${fixed(kg, 1)} kg`);
export const ESTIMATE = "This is an estimate and no diagnosis.";

/** A scale with zones and a needle: zones [[from, to, name, hue]] */
export function scale(label, zones, at, say) {
  const lo = zones[0][0], hi = zones.at(-1)[1];
  return picture(label, 112, (w) => {
    const X = (v) => 4 + ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (w - 8), x = X(at);
    return [
      zones.map(([a, b, name, hue], k) => { const here = at >= a && at < b || (k === 0 && at < lo) || (k === zones.length - 1 && at >= hi); return [rect(X(a) + 1, 40, X(b) - X(a) - 2, 26, "fill", { rx: 7, style: { fill: hue, opacity: here ? 1 : 0.32 } }), X(b) - X(a) > name.length * 7.4 && text((X(a) + X(b)) / 2, 100, name, { cls: here ? "t" : "t2" })]; }),
      zones.slice(1).map(([a]) => text(X(a), 80, fixed(a, 1), { cls: "t2" })), path(`M${x} 38l-7 -11h14z`, "ink", { style: { fill: "var(--text-1)" } }), text(Math.max(26, Math.min(w - 26, x)), 13, say),
    ];
  });
}

const LIMITS = { world: [18.5, 25, 30], asia: [18.5, 23, 25] }, BMI_WORDS = ["Underweight", "Healthy", "Overweight", "Obesity"], BMI_HUES = ["var(--cat-eng)", "var(--cat-game)", "var(--accent)", "var(--rose)"];
export const bmiCalculator = {
  kind: "form",
  fields: [HOW, ...WEIGHT, ...HEIGHT, { id: "by", label: "Limits", type: "choice", options: [["world", "World"], ["asia", "India and South Asia"]], default: usesLakh() ? "asia" : "world", hint: "In South Asia health risks begin at a lower weight, so doctors there use 23 and 25" }],
  compute(v) {
    const kg = weightOf(v), h = heightOf(v) / 100, exact = kg / (h * h), bmi = Math.round(exact * 10 + 1e-9) / 10, words = bmi.toFixed(1), lim = LIMITS[v.by], at = lim.findIndex((l) => bmi < l), k = at < 0 ? 3 : at, low = lim[0] * h * h, high = lim[1] * h * h;
    return {
      big: { label: "Body mass index", value: words, note: BMI_WORDS[k].toLowerCase() },
      picture: scale(`A BMI of ${words} on a scale: ${BMI_WORDS[k]}`, [14, ...lim, 40].slice(0, -1).map((a, n) => [a, [14, ...lim, 40][n + 1], BMI_WORDS[n], BMI_HUES[n]]), bmi, words),
      rows: [["Healthy weight at this height", `${kgs(low, v.how)} to ${kgs(high, v.how)}`], k === 1 ? ["You are", "inside of it"] : ["To get there", `${kgs(Math.abs(kg - (k === 0 ? low : high)), v.how)} ${k === 0 ? "more" : "less"}`]],
      note: "For adults. It can't tell muscle from fat, and it is not made for children, pregnancy or athletes. This is an estimate and no diagnosis.",
    };
  },
};

const MOVE = [["1.2", "Hardly any, sitting work"], ["1.375", "Light, 1 to 3 days a week"], ["1.55", "Medium, 3 to 5 days a week"], ["1.725", "A lot, 6 to 7 days a week"], ["1.9", "Hard work or training twice a day"]];
export const calorieCalculator = {
  kind: "form",
  fields: [SEX, AGE, HOW, ...WEIGHT, ...HEIGHT, { id: "move", label: "Exercise", type: "choice", options: MOVE, list: true, default: "1.375", wide: true }, { id: "goal", label: "You want to", type: "choice", wide: true, options: [["lose", "Lose"], ["keep", "Keep it"], ["gain", "Gain"]], default: "keep" }],
  compute(v) {
    const kg = weightOf(v), cm = heightOf(v), age = need(v.age, "Write the age in years, from 18 to 100.", { min: 18, max: 100 }), rest = 10 * kg + 6.25 * cm - 5 * age + (v.sex === "m" ? 5 : -161), all = rest * Number(v.move), eat = all + { lose: -500, keep: 0, gain: 300 }[v.goal], least = v.sex === "m" ? 1500 : 1200;
    if (rest < 300) problem("These numbers don't belong to one person. Check weight, height and age.");
    const protein = 1.6 * kg, fat = (eat * 0.3) / 9, carbs = Math.max(0, (eat - protein * 4 - fat * 9) / 4), kcal = (x) => `${fixed(Math.round(x / 10) * 10, 0)} kcal`;
    return {
      big: { label: { lose: "To lose about half a kilo a week", keep: "To keep your weight", gain: "To gain slowly" }[v.goal], value: kcal(eat), note: "a day" },
      chart: { kind: "parts", data: [["Protein", protein * 4], ["Fat", fat * 9], ["Carbohydrates", carbs * 4]], format: (x) => `${fixed(x, 0)} kcal` },
      rows: [["At complete rest", kcal(rest), "basal metabolic rate, by Mifflin and St Jeor"], ["With your days", kcal(all)], ["In kilojoules", `${fixed(Math.round((eat * 4.184) / 10) * 10, 0)} kJ`], ["Protein", `${fixed(protein, 0)} g`, "1.6 g for each kilo"], ["Fat", `${fixed(fat, 0)} g`, "30% of the energy"], ["Carbohydrates", `${fixed(carbs, 0)} g`, "the rest"]],
      note: v.goal === "lose" && kg / (cm / 100) ** 2 < 18.5 ? `At this height the weight is low already, so please don't try to lose more without a doctor. ${ESTIMATE}` : eat < least ? `That is less than ${least.toLocaleString("en-US")} kcal. Don't eat so little without a doctor. ${ESTIMATE}` : `Two people with the same numbers can differ by 200 kcal. Watch your weight for a few weeks and adjust. Not for pregnancy, breastfeeding or an illness: ask your doctor then. ${ESTIMATE}`,
    };
  },
};

const FAT = { m: [[2, 6, "Essential"], [6, 14, "Athlete"], [14, 18, "Fit"], [18, 25, "Average"], [25, 45, "High"]], f: [[10, 14, "Essential"], [14, 21, "Athlete"], [21, 25, "Fit"], [25, 32, "Average"], [32, 50, "High"]] }, FAT_HUES = ["var(--cat-eng)", "var(--cat-game)", "var(--cat-game)", "var(--accent)", "var(--rose)"];
const girth = (id, label, cm, inch, more = {}) => [{ id: `${id}c`, label, type: "number", default: cm, unit: "cm", ...more, when: (v) => m(v) && (more.when?.(v) ?? true) }, { id: `${id}i`, label, type: "number", default: inch, unit: "in", ...more, when: (v) => i(v) && (more.when?.(v) ?? true) }];
export const bodyFatCalculator = {
  kind: "form",
  fields: [SEX, HOW, ...HEIGHT, ...WEIGHT, ...girth("neck", "Neck, below the larynx", "34", "13.4"), ...girth("waist", "Waist", "78", "30.7", { hint: "Women at the narrowest place, men at the navel" }), ...girth("hip", "Hip, at the widest place", "98", "38.6", { when: (v) => v.sex !== "m" })],
  compute(v) {
    const cm = heightOf(v), kg = weightOf(v), at = (id, name) => need(v[id + (v.how === "i" ? "i" : "c")], `Write the size of the ${name}, measured with a tape.`, { above: 0, max: 400 }) / (v.how === "i" ? 1 : 2.54), neck = at("neck", "neck"), waist = at("waist", "waist"), H = cm / 2.54, man = v.sex === "m", hip = man ? 0 : at("hip", "hip"), x = waist + hip - neck;
    if (x <= 1) problem("The neck can't be wider than the waist. Check the numbers.");
    const f = man ? 86.01 * Math.log10(x) - 70.041 * Math.log10(H) + 36.76 : 163.205 * Math.log10(x) - 97.684 * Math.log10(H) - 78.387;
    if (f < 1 || f > 75) problem("These sizes give no sensible result. Measure again, and check cm and inches.");
    const zones = FAT[man ? "m" : "f"].map((z, k) => [...z, FAT_HUES[k]]), name = (zones.find((z) => f < z[1]) ?? zones.at(-1))[2];
    return {
      big: { label: "Body fat", value: `${fixed(f, 1)}%`, note: name.toLowerCase() },
      picture: scale(`${fixed(f, 1)}% body fat on a scale: ${name}`, zones, f, `${fixed(f, 1)}%`),
      rows: [["Fat", kgs((kg * f) / 100, v.how)], ["Everything else", kgs(kg * (1 - f / 100), v.how), "muscles, bones and water"]],
      note: `By the tape method of the US Navy, usually right to 3 or 4 points. For adults, and not in pregnancy. The names of the ranges are a custom of trainers, not of medicine. ${ESTIMATE}`,
    };
  },
};
