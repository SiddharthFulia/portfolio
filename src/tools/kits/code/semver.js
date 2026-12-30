// Version numbers after semver.org 2.0.0, and the ranges of npm's package.json.
import { problem } from "../../problem.js";
import { count, onlyFirst, plural, quoted, show } from "./common.js";

const FULL = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;
export function readVersion(text) {
  const m = FULL.exec(text.trim().replace(/^[=v]+\s*/, ""));
  if (!m || m.slice(1, 4).some((n) => Number(n) > Number.MAX_SAFE_INTEGER)) return null;
  return { n: m.slice(1, 4).map(Number), pre: m[4] ? m[4].split(".").map((x) => (/^\d+$/.test(x) ? Number(x) : x)) : [], build: m[5] ?? "" };
}
export function compareVersions(a, b) {
  for (let i = 0; i < 3; i++) if (a.n[i] !== b.n[i]) return a.n[i] < b.n[i] ? -1 : 1;
  if (!a.pre.length || !b.pre.length) return a.pre.length === b.pre.length ? 0 : a.pre.length ? -1 : 1;
  for (let i = 0; i < Math.max(a.pre.length, b.pre.length); i++) {
    const x = a.pre[i], y = b.pre[i];
    if (x === undefined || y === undefined) return x === y ? 0 : x === undefined ? -1 : 1;
    if (x === y) continue;
    if (typeof x !== typeof y) return typeof x === "number" ? -1 : 1;
    return x < y ? -1 : 1;
  }
  return 0;
}
const say = (v) => `${v.n.join(".")}${v.pre.length ? `-${v.pre.join(".")}` : ""}`;

const LOOSE = /^[v=\s]*(\d+|[xX*])(?:\.(\d+|[xX*])(?:\.(\d+|[xX*])(?:-?((?:[0-9A-Za-z-]+)(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z.-]+)?)?)?$/;
const part = (s) => (s == null || /[xX*]/.test(s) ? null : Number(s));
const v = (a, b, c, pre = []) => ({ n: [a, b, c], pre });
const ZERO = [0];

/** Each piece as [">=", version]; an empty list takes everything. */
function comparators(word, early) {
  const m = /^(\^|~>?|>=|<=|>|<|=)?\s*(.*)$/.exec(word), op = m[1]?.[0] === "~" ? "~" : m[1] ?? "", text = m[2];
  if (op && text === "") problem(`After ${op} comes a version, for example ${op}1.4.0.`);
  if (text === "" || text === "*") return op === "<" || op === ">" ? [["<", v(0, 0, 0, ZERO)]] : [];
  const p = LOOSE.exec(text);
  if (!p) problem(`${quoted(word)} is no version. Write three numbers, for example ^1.4.0, or ranges with x, such as 1.4.x.`);
  const A = part(p[1]), B = A == null ? null : part(p[2]), C = B == null ? null : part(p[3]), pre = C != null && p[4] ? p[4].split(".").map((x) => (/^\d+$/.test(x) ? Number(x) : x)) : [];
  if (A == null) return op === "<" || op === ">" ? [["<", v(0, 0, 0, ZERO)]] : [];
  const low = v(A, B ?? 0, C ?? 0, C == null && early ? ZERO : pre);
  if (op === "^") return [[">=", low], ["<", A > 0 || B == null ? v(A + 1, 0, 0, ZERO) : B > 0 || C == null ? v(0, B + 1, 0, ZERO) : v(0, 0, C + 1, ZERO)]];
  if (op === "~") return [[">=", low], ["<", B == null ? v(A + 1, 0, 0, ZERO) : v(A, B + 1, 0, ZERO)]];
  if (C != null) return [[op || "=", low]];
  const next = B == null ? v(A + 1, 0, 0) : v(A, B + 1, 0);
  if (op === ">") return [[">=", early ? { ...next, pre: ZERO } : next]];
  if (op === "<=") return [["<", { ...next, pre: ZERO }]];
  if (op === "<") return [["<", { ...low, pre: ZERO }]];
  return op === ">=" ? [[">=", low]] : [[">=", low], ["<", { ...next, pre: ZERO }]];
}
/** `early`: a range such as 2.x then starts at the first early version of it. */
export function readRange(text, early = false) {
  const all = text.split("||").map((side) => {
    const s = side.trim().replace(/(\^|~>?|>=|<=|>|<|=)\s+/g, "$1");
    const h = /^(\S+)\s+-\s+(\S+)$/.exec(s);
    if (h) {
      const from = comparators(`>=${h[1]}`, early), p = LOOSE.exec(h[2]);
      if (!p) problem(`${quoted(h[2])} is no version. Write a range like 1.2.0 - 2.4.0.`);
      const to = comparators(`<=${h[2]}`, early), end = to[0]?.[1];
      if (early && from[0] && !from[0][1].pre.length) from[0] = [">=", { ...from[0][1], pre: ZERO }];
      return [...from, ...(early && to[0]?.[0] === "<=" && !end.pre.length ? [["<", v(end.n[0], end.n[1], end.n[2] + 1, ZERO)]] : to)];
    }
    return s.split(/\s+/).flatMap((w) => comparators(w, early));
  });
  return all.some((c) => !c.length) ? [[]] : all; // one side takes everything, as npm does it
}
const OPS = { "=": (c) => c === 0, "<": (c) => c < 0, "<=": (c) => c <= 0, ">": (c) => c > 0, ">=": (c) => c >= 0 };
export function inRange(version, range, early = false) {
  return range.some((all) => all.every(([op, w]) => OPS[op](compareVersions(version, w))) && (early || !version.pre.length || all.some(([, w]) => w.pre.length && w.n.every((x, i) => x === version.n[i]))));
}
const WORDS = { "=": "exactly", "<": "below", "<=": "up to", ">": "above", ">=": "from" };
export const sayRange = (range) => range.map((all) => (all.length ? all.map(([op, w]) => `${WORDS[op]} ${say({ ...w, pre: w.pre.join() === "0" && op === "<" ? [] : w.pre })}`).join(" and ") : "every version")).join(", or ");

export const semverChecker = {
  kind: "form",
  fields: [
    { id: "range", label: "Range in your package.json", type: "text", default: "^1.4.0", hint: "^1.4.0, ~1.4.0, 1.x, >=1.2 <2, 1.2 - 1.6, or two of them with ||" },
    { id: "list", label: "Versions, one in a line", type: "area", mono: true, rows: 9, default: "1.3.9\n1.4.0\n1.4.7\n1.10.2\n2.0.0-beta.1\n2.0.0" },
    { id: "early", label: "Also take versions like 2.0.0-beta.1", type: "switch" },
  ],
  about: "The rules are those of npm. A version with a dash, such as 2.0.0-beta.1, is an early one and only fits when the range names it.",
  compute({ range, list, early }) {
    if (range.length > 500) problem("This range is longer than 500 characters. Try a shorter one.");
    const r = readRange(range), taken = readRange(range, early);
    const every = [...new Set(list.split(/[\s,"]+/).filter(Boolean))], all = every.slice(0, 2000).map((t) => ({ t, v: readVersion(t) }));
    if (!all.length) problem("Write some versions, one in a line.");
    const good = all.filter((x) => x.v && inRange(x.v, taken, early)), known = all.filter((x) => x.v).sort((a, b) => compareVersions(b.v, a.v)), best = known.find((x) => good.includes(x));
    return {
      big: best ? { label: "npm would take", value: say(best.v) } : { label: "npm would take", value: "None", note: "No version of the list is in this range." },
      rows: [["The range", sayRange(r)], ["As comparisons", r.map((c) => c.map(([op, w]) => `${op === "=" ? "" : op}${say(w)}`).join(" ") || "*").join(" || ")]],
      node: show("Fits", { title: `${count(good.length)} of ${plural(all.length, "version")} fit, newest first`, all: all.length, list: [...known.map((x) => [good.includes(x) ? "yes" : "no", x.t, x === best ? "the newest that fits" : !good.includes(x) && x.v.pre.length && inRange(x.v, r, true) ? "an early version" : null]), ...all.filter((x) => !x.v).map((x) => ["no", x.t, "not a whole version number"])].slice(0, 300) }),
      note: onlyFirst(every.length, 2000, "versions") || undefined,
    };
  },
};
