// What a name may look like on each network. Only the rules: whether a name is
// still free is something only the network knows.
import { problem } from "../../problem.js";
import { sound } from "../text/cases.js";
import { fromHindi } from "../text/hindi.js";
import { letters, lines, plainDigits, plural } from "../text/units.js";
import { Rules, h } from "./view.js";

const L = "letters a to z", D = "digits";
/** [name, least, most, one allowed sign, what is allowed in words, more: [[bad pattern, why]]] */
export const RULES = [
  ["Instagram, Threads", 1, 30, /[a-z0-9._]/i, `${L}, ${D}, . and _`, [[/^\.|\.$/, "no dot at the start or the end"], [/\.\./, "no two dots in a row"]]],
  ["X", 5, 15, /[a-z0-9_]/i, `${L}, ${D} and _`, []],
  ["TikTok", 2, 24, /[a-z0-9._]/i, `${L}, ${D}, . and _`, [[/\.$/, "no dot at the end"]]],
  ["YouTube", 3, 30, /[\p{L}\p{M}\p{N}._\u00b7-]/iu, `letters, ${D}, . _ and -`, [[/^[._\u00b7-]|[._\u00b7-]$/, "no sign at the start or the end"]]],
  ["Facebook page", 5, 50, /[a-z0-9.]/i, `${L}, ${D} and .`, []],
  ["LinkedIn", 3, 100, /[a-z0-9-]/i, `${L}, ${D} and -`, []],
  ["Bluesky", 3, 18, /[a-z0-9-]/i, `${L}, ${D} and -`, [[/^-|-$/, "no hyphen at the start or the end"]]],
  ["Mastodon", 1, 30, /[a-z0-9_]/i, `${L}, ${D} and _`, []],
  ["Pinterest", 3, 30, /[a-z0-9_]/i, `${L}, ${D} and _`, []],
  ["Reddit", 3, 20, /[a-z0-9_-]/i, `${L}, ${D}, _ and -`, []],
  ["Telegram", 5, 32, /[a-z0-9_]/i, `${L}, ${D} and _`, [[/^\d/, "no digit at the start"]]],
  ["Discord", 2, 32, /[a-z0-9._]/, `small ${L}, ${D}, . and _`, [[/\.\./, "no two dots in a row"]]],
  ["Twitch", 4, 25, /[a-z0-9_]/i, `${L}, ${D} and _`, [[/^_/, "no _ at the start"]]],
  ["Snapchat", 3, 15, /[a-z0-9._-]/i, `${L}, ${D}, . _ and -`, [[/^[^a-z]/i, "a letter at the start"], [/[._-]$/, "no sign at the end"]]],
  ["GitHub", 1, 39, /[a-z0-9-]/i, `${L}, ${D} and -`, [[/^-|-$|--/, "single hyphens, and none at the ends"]]],
];
const SIGNS = { " ": "spaces", ".": "dots", "-": "hyphens", _: "underscores" };
/** Why a name is not allowed, or null. */
export function wrongWith(name, [, least, most, one, , more]) {
  const n = letters(name).length, odd = [...new Set(letters(name).filter((c) => ![...c].every((x) => one.test(x))))];
  if (n > most) return `${n - most} too long, ${most} at most`;
  if (n < least) return `too short, ${least} at least`;
  if (odd.length) return `no ${odd.slice(0, 3).map((c) => SIGNS[c] ?? (/\p{Lu}/u.test(c) && !one.test("A") && one.test("a") ? "capitals" : c)).filter((c, i, l) => l.indexOf(c) === i).join(", ")}`;
  return more.find(([re]) => re.test(name))?.[1] ?? null;
}
const plain = (s) => plainDigits(sound(fromHindi(s.toLowerCase()))).normalize("NFD").replace(/\p{M}/gu, "").replace(/\u00df/g, "ss").replace(/\u00f8/gi, "o").replace(/\u0142/gi, "l").replace(/\u00e6/gi, "ae").toLowerCase().replace(/[^a-z0-9]/g, "");
/** Names close to the one that was written that every network takes. */
export function ideasFor(name) {
  const words = name.trim().split(/[\s._-]+/).map(plain).filter(Boolean), all = words.join(""), out = [];
  if (!/[a-z]/.test(all)) return [];
  const add = (s) => { const t = s.slice(0, 15); if (RULES.every((r) => !wrongWith(t, r)) && !out.includes(t)) out.push(t); };
  add(all); if (words.length > 1) { add(words[0][0] + words.slice(1).join("")); add(words[0] + words.at(-1)); add(words.map((w) => w.slice(0, 5)).join("")); }
  ["hello", "its", "the"].forEach((p) => add(p + all)); ["hq", "online", "daily"].forEach((p) => add(all.slice(0, 15 - p.length) + p));
  return out.filter((x) => x !== name).slice(0, 6);
}
export const usernameCheck = {
  kind: "text",
  input: { label: "Names you think of, one on each line", demo: true, sample: "ada.bakes\nAda-Bakes-Bread-2027\nadabakes" },
  run(text) {
    const names = [...new Set(lines(text).map((l) => l.trim().replace(/^@/, "")).filter(Boolean))].slice(0, 6);
    if (!names.length) problem("Write a name first.");
    const table = names.map((n) => RULES.map((r) => wrongWith(n, r))), good = table.map((t) => t.filter((x) => !x).length), best = good.indexOf(Math.max(...good)), ideas = ideasFor(names[best]);
    return {
      big: { label: "Fits best", value: names[best], note: good[best] === RULES.length ? "Its form is fine on every one of these networks." : `Allowed on ${good[best]} of ${RULES.length} networks.` },
      picture: h(Rules, { names, nets: RULES.map((r) => r[0]), table }),
      chips: ideas.map((x) => [x, x]),
      note: `The rules for how a name may look, as widely reported in December 2026. Whether it is still free you see when you register.${ideas.length ? ` ${good[best] === RULES.length ? "Similar names" : `${plural(ideas.length, "name")} close to it`} that fit everywhere ${ideas.length === 1 ? "is" : "are"} above.` : ""}`,
    };
  },
};
