// Text to fill a layout with, before the real one is there.
import { words } from "./units.js";
import { many } from "./units.js";
import { num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";

const LATIN = "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum".split(" ");
const FIRST = "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";
export const PLAIN = [
  "The harbour wakes before the town does.", "Somebody has painted the ferry blue again.", "On Mondays the bakery opens at five and sells out by seven.", "The old crane has not moved since spring, and nobody minds.", "Children count the boats, and they never agree.", "In the market hall a radio plays songs that everyone half remembers.", "The postman knows every dog by name and most of the owners too.", "Rain comes in from the west, stays for an hour and leaves the streets shining.", "A sign in the window says back in ten minutes, and it has said so all week.", "The library lends out umbrellas along with the books.", "From the hill you can see both bridges and, on a clear day, the lighthouse.", "The clock on the station is four minutes fast, which suits everybody.",
  "Two gardeners argue about roses and agree about tea.", "Every shop has a chair by the door for people who would rather talk.", "The last tram is always full of musicians.", "In summer the square turns into a dining room.", "Someone left a chess game on the bench, and strangers finish it move by move.", "The river is slow here and in no hurry to reach the sea.", "At noon the smell of fresh bread wins against the smell of the tide.", "The map shows a street that was never built.", "Letters arrive for people who moved away years ago.", "The cinema shows one film a week and the whole town discusses it.", "A cat sleeps on the warm stones in front of the town hall.", "When the wind turns, all the flags change their minds at once.",
  "The mayor rides a bicycle that is older than she is.", "Lanterns are lit by hand on the first evening of autumn.", "The best view belongs to the laundry on the fourth floor.", "Nobody remembers who planted the lemon tree, but everybody waters it.", "The swimming pool closes when the keeper goes fishing.", "Fishing boats leave in the dark and come back with stories.", "A tailor mends sails in winter and wedding dresses in May.", "The stairs to the castle have ninety-nine steps, or a hundred, depending on who counts.", "Travellers ask for the way and end up staying for dinner.", "The school bell sounds like a spoon on a glass.", "By ten the streets are quiet enough to hear the sea think.", "Tomorrow it all begins again, a little later than planned.",
];
const mulberry = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export const placeholderText = {
  kind: "form", again: "Another one",
  fields: [
    { id: "kind", label: "Kind", type: "choice", options: [["plain", "Plain English"], ["latin", "Lorem ipsum"]], hint: "Plain sentences show better how a real text will look." },
    { id: "unit", label: "How much", type: "choice", options: [["p", "Paragraphs"], ["s", "Sentences"], ["w", "Words"]] },
    { id: "n", label: "How many", type: "number", default: "3" },
    { id: "first", label: "Start with Lorem ipsum dolor sit amet", type: "switch", default: true, when: (v) => v.kind === "latin" },
    { id: "html", label: "With <p> around each paragraph", type: "switch" },
  ],
  output: { label: "Your text", file: "placeholder.txt" },
  compute({ kind, unit, n, first, html }, turn) {
    const count = num(n), most = { p: 200, s: 1000, w: 20000 }[unit];
    if (!(Number.isInteger(count) && count > 0 && count <= most)) problem(`Write a whole number from 1 to ${many(most)}.`);
    const rnd = mulberry(turn * 7919 + 11);
    let bag = [], last = "";
    const plain = () => { if (!bag.length) { bag = [...PLAIN]; for (let i = bag.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [bag[i], bag[k]] = [bag[k], bag[i]]; } if (bag.at(-1) === last) bag.reverse(); } return (last = bag.pop()); };
    const latin = () => {
      const k = 6 + Math.floor(rnd() * 10), w = [];
      while (w.length < k) { const x = LATIN[Math.floor(rnd() * LATIN.length)]; if (x !== w.at(-1)) w.push(x); }
      const comma = k > 9 ? 3 + Math.floor(rnd() * (k - 6)) : -1;
      return `${cap(w.map((x, i) => (i === comma ? `${x},` : x)).join(" "))}.`;
    };
    let begun = false;
    const next = () => { if (kind === "latin" && first && !begun) { begun = true; return FIRST; } return kind === "latin" ? latin() : plain(); };
    let out;
    if (unit === "p") out = Array.from({ length: count }, () => Array.from({ length: 4 + Math.floor(rnd() * 3) }, next).join(" "));
    else if (unit === "s") { out = []; for (let left = count; left > 0;) { const k = Math.min(left, 5); out.push(Array.from({ length: k }, next).join(" ")); left -= k; } }
    else { let all = []; while (all.length < count) all.push(...next().split(" ")); all = all.slice(0, count); all[count - 1] = all[count - 1].replace(/[.,]?$/, "."); out = [all.join(" ")]; }
    return { text: out.map((p) => (html ? `<p>${p}</p>` : p)).join(html ? "\n" : "\n\n"), stats: [["Paragraphs", many(out.length)], ["Words", many(words(out.join(" ")).length)], ["Characters", many(out.join("\n\n").length)]] };
  },
};
