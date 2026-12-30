// Teams by lot, and who gives to whom.
import { num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";
import { namesIn, shuffle } from "./chance.js";
import { many, plural } from "./units.js";
import { Santa, Teams, h } from "./view.js";

const same = (a, b) => a.localeCompare(b, undefined, { sensitivity: "accent" }) === 0;
/** Lines such as "Anna, Ben": people who may not end up together. */
function pairsIn(text, names) {
  const pairs = [];
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    const who = line.split(/[,;+&]| and /).map((s) => s.trim()).filter(Boolean), at = who.map((w) => names.findIndex((n) => same(n, w)));
    if (at.includes(-1)) problem(`${who[at.indexOf(-1)].slice(0, 40)} is not among the names above. Write it the same way in both places.`);
    if (at.length < 2) problem(`Write two or more names on one line, with a comma between them, for example \u201c${names[0]}, ${names[1] ?? "Ben"}\u201d.`);
    at.forEach((a, i) => at.slice(i + 1).forEach((b) => { if (a !== b) pairs.push([a, b]); }));
  }
  return pairs;
}

export const makeTeams = {
  kind: "form", again: "Draw again",
  fields: [
    { id: "names", label: "Names, one on each line", type: "area", rows: 10, default: "Anna\nBen\nChloe\nDavid\nElif\nFelix\nGrace\nHugo\nIda\nJonas" },
    { id: "by", label: "Make", type: "choice", options: [["teams", "A number of teams"], ["size", "Teams of a size"]] },
    { id: "n", label: "Teams", type: "number", default: "3", when: (v) => v.by === "teams" },
    { id: "size", label: "People in each team", type: "number", default: "2", when: (v) => v.by === "size" },
    { id: "apart", label: "Not in the same team", type: "area", rows: 2, placeholder: "Anna, Ben", hint: "One group on each line." },
  ],
  compute({ names, by, n, size, apart }) {
    const list = namesIn(names);
    if (list.length < 2) problem("Write at least two names, one on each line.");
    if (list.length > 2000) problem("Up to 2,000 names can be drawn.");
    const want = num(by === "teams" ? n : size);
    if (!(Number.isInteger(want) && want > 0)) problem(by === "teams" ? "Write how many teams you need, for example 3." : "Write how many people make a team, for example 4.");
    const teams = by === "teams" ? want : Math.max(1, Math.round(list.length / want));
    if (teams > list.length) problem(`${plural(list.length, "name")} cannot fill ${plural(teams, "team")}.`);
    if (teams > 200) problem("Up to 200 teams can be drawn at once.");
    const foes = list.map(() => new Set());
    for (const [a, b] of pairsIn(apart, list)) { foes[a].add(b); foes[b].add(a); }
    let made = null;
    for (let tries = 0; tries < 400 && !made; tries++) {
      // whoever has the most to avoid is placed first, always into one of the smallest teams that works
      const order = shuffle(list.map((_, i) => i)).sort((a, b) => foes[b].size - foes[a].size), room = shuffle(Array.from({ length: teams }, (_, t) => Math.floor(list.length / teams) + (t < list.length % teams ? 1 : 0))), out = Array.from({ length: teams }, () => []);
      let good = true;
      for (const i of order) {
        const fit = shuffle(out.map((_, t) => t)).filter((t) => out[t].length < room[t] && !out[t].some((k) => foes[i].has(k)));
        if (!fit.length) { good = false; break; }
        out[fit.reduce((a, b) => (out[b].length / room[b] < out[a].length / room[a] ? b : a))].push(i);
      }
      if (good) made = out.map((t) => shuffle(t).map((i) => list[i])).sort((a, b) => b.length - a.length);
      if (!foes.some((f) => f.size)) break;
    }
    if (!made) problem("With these wishes no teams were found. Take one of them away, or make more teams.");
    const sizes = [...new Set(made.map((t) => t.length))];
    return { teams: made, text: made.map((t, i) => `Team ${i + 1}: ${t.join(", ")}`).join("\n"), label: "To copy", file: "teams.txt", picture: h(Teams, { teams: made }), stats: [["People", many(list.length)], ["Teams", many(teams)], ["In each", sizes.length > 1 ? `${Math.min(...sizes)} or ${Math.max(...sizes)}` : String(sizes[0])]] };
  },
};

export const secretSanta = {
  kind: "form", again: "Draw again",
  fields: [
    { id: "names", label: "Who takes part, one on each line", type: "area", rows: 8, default: "Anna\nBen\nChloe\nDavid\nElif\nFelix" },
    { id: "apart", label: "Should not give to each other", type: "area", rows: 3, placeholder: "Anna, Ben", hint: "Couples, for example. One pair on each line." },
    { id: "open", label: "Show the whole list", type: "switch", hint: "For somebody who does not take part and passes it on." },
  ],
  about: "Everybody gives once and gets once. Draw, then hand the device around.",
  compute({ names, apart, open }) {
    const list = namesIn(names), n = list.length;
    if (n < 3) problem("Write at least three names, one on each line. With two it would be no secret.");
    if (n > 500) problem("Up to 500 people can be drawn.");
    const twice = list.find((x, i) => list.findIndex((y) => same(x, y)) !== i);
    if (twice) problem(`${twice.slice(0, 40)} is there twice. Add the first letter of the last name, so that everybody knows who is meant.`);
    const no = list.map((_, i) => new Set([i]));
    for (const [a, b] of pairsIn(apart, list)) { no[a].add(b); no[b].add(a); }
    // everybody looks for a free person; who finds none asks the others to move on (a matching)
    const order = shuffle(list.map((_, i) => i)).sort((a, b) => no[b].size - no[a].size), giver = Array(n).fill(-1);
    const find = (a, seen) => { for (const b of shuffle(list.map((_, i) => i))) { if (no[a].has(b) || seen.has(b)) continue; seen.add(b); if (giver[b] < 0 || find(giver[b], seen)) { giver[b] = a; return true; } } return false; };
    for (const a of order) if (!find(a, new Set())) problem("With these pairs apart there is no way for everybody to give and to get. Take one pair away.");
    const to = Array(n); giver.forEach((a, b) => { to[a] = b; });
    const pairs = list.map((x, i) => [x, list[to[i]]]);
    return { pairs, picture: h(Santa, { pairs, key: pairs.join() }), text: open ? pairs.map(([a, b]) => `${a} gives to ${b}`).join("\n") : null, label: "The whole list", file: "secret-santa.txt" };
  },
};
