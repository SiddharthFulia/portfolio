// A recipe for more or fewer people. Cups and spoons stay fractions, grams do not.
import { circle, line, picture, text } from "./draw.js";
import { fixed, need, problem, show } from "./say.js";

const FRACTIONS = { "½": 1 / 2, "⅓": 1 / 3, "⅔": 2 / 3, "¼": 1 / 4, "¾": 3 / 4, "⅕": 1 / 5, "⅖": 2 / 5, "⅗": 3 / 5, "⅘": 4 / 5, "⅙": 1 / 6, "⅚": 5 / 6, "⅛": 1 / 8, "⅜": 3 / 8, "⅝": 5 / 8, "⅞": 7 / 8 }, GLYPH = Object.keys(FRACTIONS).join("");
const ONE = `(?:\\d+(?:[.,]\\d+)?\\s*[${GLYPH}]|\\d+\\s+\\d+\\s*/\\s*\\d+|\\d+\\s*/\\s*\\d+|\\d{1,3}(?:,\\d{3})+|\\d+(?:[.,]\\d+)?|[${GLYPH}])`, LEAD = new RegExp(`^(\\s*(?:[-*•]\\s+)?(?:about |ca\\.? )?)(${ONE})(?:(\\s*(?:-|–|to)\\s*)(${ONE}))?(?=[\\s\\p{L}]|$)`, "iu");
/** "1 1/2", "1½", "0,5", "3/4" -> number */
export function amount(s) {
  const t = s.trim(); let m;
  if ((m = t.match(new RegExp(`^(\\d+(?:[.,]\\d+)?)?\\s*([${GLYPH}])$`)))) return Number((m[1] ?? "0").replace(",", ".")) + FRACTIONS[m[2]];
  if ((m = t.match(/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/))) return Number(m[3]) ? Number(m[1] ?? 0) + Number(m[2]) / Number(m[3]) : NaN;
  if (/^\d{1,3}(,\d{3})+$/.test(t)) return Number(t.replaceAll(",", ""));
  return Number(t.replace(",", "."));
}
const EXACT = /^\s*(?:g|gr|gram|grams|gm|kg|mg|ml|cl|dl|l|litre|litres|liter|liters|oz|lb|lbs)\b/i;
const NICE = [[0, ""], [1 / 8, "1/8"], [1 / 4, "1/4"], [1 / 3, "1/3"], [3 / 8, "3/8"], [1 / 2, "1/2"], [5 / 8, "5/8"], [2 / 3, "2/3"], [3 / 4, "3/4"], [7 / 8, "7/8"], [1, ""]];
export function spell(v, rest) {
  if (EXACT.test(rest)) return v >= 100 ? show(Math.round(v), 9).replaceAll(",", "") : v >= 10 ? fixed(v, 0) : fixed(v, v < 1 ? 2 : 1);
  if (v >= 20) return fixed(v, 0);
  const whole = Math.floor(v + 1e-9), part = v - whole, [at, name] = NICE.reduce((a, b) => (Math.abs(b[0] - part) < Math.abs(a[0] - part) ? b : a)), n = whole + (at === 1 ? 1 : 0);
  return !n && !name ? "a pinch of" : [n || "", name].filter(Boolean).join(" ");
}
export function scaled(text, f) {
  let hits = 0;
  const lines = String(text).split("\n").map((l) => { const m = l.match(LEAD); if (!m) return l; const a = amount(m[2]), b = m[4] ? amount(m[4]) : null, rest = l.slice(m[0].length); if (!Number.isFinite(a) || (b != null && !Number.isFinite(b))) return l; hits++; const lo = spell(a * f, rest), hi = b == null ? "" : spell(b * f, rest); return `${m[1]}${lo}${hi && hi !== lo ? `${/[ /]/.test(lo + hi) ? " to " : m[3]}${hi}` : ""}${rest}`; });
  return { text: lines.join("\n"), hits };
}

export const recipeScaler = {
  kind: "form", output: { label: "The new amounts", file: "recipe.txt" },
  fields: [
    { id: "by", label: "Change it by", type: "choice", options: [["people", "People"], ["tin", "Baking tin"]] },
    { id: "from", label: "The recipe is for", type: "number", default: "4", unit: "people", when: (v) => v.by !== "tin" }, { id: "to", label: "You cook for", type: "number", default: "6", unit: "people", when: (v) => v.by !== "tin" },
    { id: "a", label: "Tin in the recipe", type: "number", default: "26", unit: "cm", when: (v) => v.by === "tin", hint: "Round, from edge to edge" }, { id: "b", label: "Your tin", type: "number", default: "20", unit: "cm", when: (v) => v.by === "tin" },
    { id: "list", label: "Ingredients, one in each line", type: "area", rows: 9, wide: true, default: "500 g flour\n1 1/2 cups milk\n3 eggs\n2-3 tbsp sugar\n1 tsp salt\n100 g butter\nblack pepper" },
  ],
  compute({ by, from, to, a, b, list }) {
    const tin = by === "tin", x = tin ? need(a, "Write how wide the tin in the recipe is, for example 26.", { above: 0, max: 200 }) : need(from, "Write how many people the recipe is for.", { above: 0, max: 10_000 }), y = tin ? need(b, "Write how wide your tin is, for example 20.", { above: 0, max: 200 }) : need(to, "Write how many people you cook for.", { above: 0, max: 10_000 }), f = tin ? (y / x) ** 2 : y / x;
    if (!String(list).trim()) problem("Write the ingredients, one in each line, such as: 500 g flour.");
    if (String(list).length > 50_000) problem("This is longer than 50,000 signs. Paste one recipe at a time.");
    const { text: out, hits } = scaled(list, f);
    if (!hits) problem("No line begins with an amount. Write them like this: 500 g flour.");
    return {
      big: { label: "Everything times", value: show(f, 4), note: tin ? `the tin has ${fixed(f * 100, 0)}% of the area` : `for ${fixed(y, 2)} instead of ${fixed(x, 2)}` },
      picture: tin ? picture(`Two tins, ${x} cm and ${y} cm wide`, 150, (w) => { const k = 62 / Math.max(x, y); return [[w / 2 - 78, x, "in the recipe"], [w / 2 + 78, y, "yours"]].map(([c, d, name], i) => [circle(c, 68, d * k, i ? "shape" : "soft"), line(c - d * k, 68, c + d * k, 68, "ink"), text(c, 56, `${fixed(d, 1)} cm`), text(c, 142, name, { cls: "t2" })]); }) : undefined,
      text: out,
      note: tin ? "For the same height of the cake. A smaller tin is done sooner, so look at it earlier." : f > 2.5 || f < 0.4 ? "Salt, spices and baking powder need less than that when you cook far more. Taste as you go." : "Cooking times change less than the amounts. Taste before you add all of the salt and spices.",
    };
  },
};
