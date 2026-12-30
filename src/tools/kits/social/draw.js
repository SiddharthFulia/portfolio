// Drawing the winners of a giveaway so that everybody can check how it was done.
import { num } from "../../parts/numbers.js";
import { problem } from "../../problem.js";
import { shuffle } from "../text/chance.js";
import { lines, many, plural } from "../text/units.js";
import { Winners, h } from "./view.js";

/** Who takes part: a line is a name, or a name with a comment behind it. */
export function entriesOf(v) {
  const need = v.must.toLowerCase().split(/[,\s]+/).filter(Boolean), out = new Set(v.not.toLowerCase().split(/[,\n]+/).map((s) => s.trim().replace(/^@/, "")).filter(Boolean)), seen = new Set(), list = [];
  const told = { all: 0, double: 0, missing: 0, barred: 0, tags: 0 };
  for (const raw of lines(v.list)) {
    const l = raw.trim();
    if (!l) continue;
    told.all += 1;
    const m = /^(@[^\s:\uff1a,;\t]+)[\s:\uff1a,;]*(.*)$/s.exec(l) ?? /^([^:\uff1a\t]+?)\s*[:\uff1a\t]\s*(.*)$/s.exec(l) ?? [l, l, ""], name = m[1].trim(), key = name.toLowerCase().replace(/^@/, ""), said = m[2].toLowerCase();
    if (out.has(key)) { told.barred += 1; continue; }
    if (need.some((w) => !said.includes(w))) { told.missing += 1; continue; }
    if (v.friend && !(said.match(/@[\p{L}\p{N}._-]+/gu) ?? []).some((t) => t.slice(1) !== key)) { told.tags += 1; continue; }
    if (v.once && seen.has(key)) { told.double += 1; continue; }
    seen.add(key); list.push(name);
  }
  return { list, told };
}
const same = (name) => name.toLowerCase().replace(/^@/, "");
let last = { turn: 0, key: "", out: null };
export const giveawayWinner = {
  kind: "form",
  fields: [
    { id: "list", label: "Who takes part, one on each line", type: "area", rows: 9, default: "@ada_moreira: Lisbon please! @ben\n@ben: me too @cleo\n@cleo.k: my dog wants to win\n@ada_moreira: and again @dan\n@finn: @ada_moreira look\n@gwen: fingers crossed @hugo\n@hugo: yes! @gwen", hint: "A name, or a name with a comment behind it." },
    { id: "once", label: "Each person counts once", type: "switch", default: true },
    { id: "friend", label: "Only comments that name somebody else", type: "switch" },
    { id: "must", label: "Only with these words", type: "text", placeholder: "for example #summer" }, { id: "not", label: "Without", type: "text", placeholder: "your own name, the last winner" },
    { id: "n", label: "Winners", type: "number", default: "1" }, { id: "more", label: "Reserves", type: "number", default: "2", hint: "In case somebody does not answer." },
  ],
  again: "Draw",
  compute(v, turn) {
    const { list, told } = entriesOf(v), n = num(v.n), more = v.more.trim() ? num(v.more) : 0, key = JSON.stringify(v);
    if (!told.all) problem("Paste the names first, one on each line.");
    if (!(Number.isInteger(n) && n >= 1 && n <= 500)) problem("Write how many winners there are, 1 or more.");
    if (!(Number.isInteger(more) && more >= 0 && more <= 500)) problem("Write the reserves as a whole number, 0 for none.");
    if (!list.length) problem("Nobody is left with these rules. Loosen one of them.");
    const all = new Set(list.map(same)).size;
    if (n > all) problem(`Only ${plural(all, "person takes", "people take")} part, so there can't be ${many(n)} winners.`);
    const out = [["Lines", many(told.all)], ["Take part", many(list.length)], ["Chance of each", `${((100 * n) / all).toFixed(all > 200 ? 2 : 1)}%`]];
    const gone = [told.double && `${many(told.double)} double`, told.missing && `${many(told.missing)} without the words`, told.tags && `${many(told.tags)} without a friend`, told.barred && `${many(told.barred)} not allowed`].filter(Boolean);
    const base = { stats: v.once ? out : out.slice(0, 2), note: gone.length ? `Left out: ${gone.join(", ")}.` : null };
    if (!turn || (turn === last.turn && key !== last.key)) { if (turn) last = { ...last, key: "" }; return { ...base, picture: h(Winners, { waiting: list.length }) }; }
    if (turn !== last.turn || !last.out) {
      // each name once in the order of chance, so that nobody wins twice
      const order = [], had = new Set();
      for (const name of shuffle(list)) { const k = same(name); if (!had.has(k)) { had.add(k); order.push(name); } if (order.length >= n + more) break; }
      last = { turn, key, out: { win: order.slice(0, n), rest: order.slice(n), at: new Date() } };
    }
    const { win, rest, at } = last.out;
    return { ...base, picture: h(Winners, { win, rest, turn }), text: [`Drawn on ${at.toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" })}`, `${plural(told.all, "line")}, ${plural(list.length, "entry", "entries")} took part${gone.length ? ` (left out: ${gone.join(", ")})` : ""}`, "", ...win.map((w, i) => `${win.length > 1 ? `Winner ${i + 1}` : "Winner"}: ${w}`), ...rest.map((w, i) => `Reserve ${i + 1}: ${w}`)].join("\n"), label: "The record, to publish", file: "giveaway.txt" };
  },
};
