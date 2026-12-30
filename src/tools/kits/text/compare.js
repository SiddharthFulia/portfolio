// Two texts or two lists beside each other.
import { lines, many, share } from "./units.js";
import { Diff, Venn, h } from "./view.js";

// ── What changed ───────────────────────────────────────────────
// Myers' algorithm between two lists of strings. Answers in runs [kind, items]
// with kind 0 the same, -1 only in the first, 1 only in the second.
const MOST_STEPS = 1500;
function myers(a, b) {
  const n = a.length, m = b.length, most = Math.min(n + m, MOST_STEPS), v = new Int32Array(2 * most + 3), mid = most + 1, trace = [];
  for (let d = 0; d <= most; d++) {
    trace.push(v.slice(mid - d - 1, mid + d + 2));
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[mid + k - 1] < v[mid + k + 1]) ? v[mid + k + 1] : v[mid + k - 1] + 1;
      while (x < n && x - k < m && a[x] === b[x - k]) x += 1;
      v[mid + k] = x;
      if (x >= n && x - k >= m) {
        const out = [];
        let i = n, j = m;
        for (let e = d; e > 0; e--) {
          const w = trace[e], at = (q) => w[q + e + 1], q = i - j;
          const from = q === -e || (q !== e && at(q - 1) < at(q + 1)) ? q + 1 : q - 1, px = at(from), py = px - from;
          while (i > px && j > py) { out.push([0, a[--i]]); j -= 1; }
          if (i > px) out.push([-1, a[--i]]); else out.push([1, b[--j]]);
        }
        while (i > 0) out.push([0, a[--i]]);
        return out.reverse();
      }
    }
  }
  return null; // too different to be worth the time
}

function parts(a, b) {
  let s = 0, e = 0;
  while (s < a.length && s < b.length && a[s] === b[s]) s += 1;
  while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e += 1;
  const A = a.slice(s, a.length - e), B = b.slice(s, b.length - e);
  const same = (l) => l.map((x) => [0, x]);
  let mid;
  if (!A.length || !B.length) mid = [...A.map((x) => [-1, x]), ...B.map((x) => [1, x])];
  else mid = myers(A, B) ?? anchored(A, B);
  return [...same(a.slice(0, s)), ...mid, ...same(a.slice(a.length - e))];
}

// Long and very different: things that are there exactly once on both sides hold the rest in place
function anchored(a, b) {
  const once = (l) => { const n = new Map(); l.forEach((x, i) => n.set(x, n.has(x) ? -1 : i)); return n; };
  const A = once(a), B = once(b), tails = [], prev = new Map();
  for (const [x, i] of A) {
    const j = B.get(x);
    if (i < 0 || j === undefined || j < 0) continue;
    let lo = 0, hi = tails.length;
    while (lo < hi) { const q = (lo + hi) >> 1; if (tails[q][1] < j) lo = q + 1; else hi = q; }
    const node = [i, j];
    prev.set(node, tails[lo - 1]);
    tails[lo] = node;
  }
  const all = [...a.map((x) => [-1, x]), ...b.map((x) => [1, x])];
  if (!tails.length) return all;
  const chain = [];
  for (let p = tails.at(-1); p; p = prev.get(p)) chain.push(p);
  const out = [];
  let i = 0, j = 0;
  for (const [x, y] of chain.reverse()) { for (const p of parts(a.slice(i, x), b.slice(j, y))) out.push(p); out.push([0, a[x]]); i = x + 1; j = y + 1; }
  for (const p of parts(a.slice(i), b.slice(j))) out.push(p);
  return out;
}

/** The difference of two lists as runs, compared by `key`; both sides keep their own spelling. */
export function difference(a, b, key = (x) => x) {
  const raw = parts(a.map(key), b.map(key)), out = [];
  let i = 0, j = 0;
  for (const [k] of raw) {
    const mine = k === 1 ? null : a[i++], theirs = k === -1 ? null : b[j++];
    const last = out.at(-1);
    if (last?.kind === k) { if (mine != null) last.a.push(mine); if (theirs != null) last.b.push(theirs); } else out.push({ kind: k, a: mine == null ? [] : [mine], b: theirs == null ? [] : [theirs] });
  }
  return out;
}

const pieces = (t) => t.match(/[\p{L}\p{M}\p{N}]+(?:['\u2019-][\p{L}\p{M}\p{N}]+)*|\s+|[^\s\p{L}\p{M}\p{N}]/gu) ?? [];
/** One line against its new version, word by word. */
function within(a, b, key) {
  const A = pieces(a), B = pieces(b);
  if (A.length + B.length > 6000) return null;
  const runs = difference(A, B, key);
  // a line with hardly anything in common reads better as a whole
  const kept = runs.filter((r) => !r.kind).reduce((n, r) => n + r.a.join("").trim().length, 0);
  if (kept < 0.25 * Math.max(a.trim().length, b.trim().length)) return null;
  return { a: runs.filter((r) => r.kind < 1).map((r) => [r.a.join(""), !!r.kind]), b: runs.filter((r) => r.kind > -1).map((r) => [r.b.join(""), !!r.kind]) };
}

export function compareLines(first, second, key = (x) => x) {
  const rows = [], A = lines(first), B = lines(second);
  let i = 1, j = 1, cells = 0;
  for (const run of difference(A, B, key)) {
    if (!run.kind) { run.a.forEach((t, k) => rows.push({ kind: "same", a: t, b: run.b[k], i: i++, j: j++ })); continue; }
    const last = rows.at(-1);
    if (run.kind === 1 && last?.kind === "gone") { // changed lines: beside each other
      let from = rows.length; while (from > 0 && rows[from - 1].kind === "gone") from -= 1;
      const gone = rows.splice(from);
      for (let k = 0; k < Math.max(gone.length, run.b.length); k++) {
        const g = gone[k], n = run.b[k];
        if (!g) rows.push({ kind: "new", b: n, j: j++ });
        else if (n === undefined) rows.push(g);
        else { const w = cells < 300_000 ? within(g.a, n, key) : null; cells += g.a.length + n.length; rows.push({ kind: "changed", a: g.a, b: n, i: g.i, j: j++, words: w }); }
      }
      continue;
    }
    if (run.kind === -1) run.a.forEach((t) => rows.push({ kind: "gone", a: t, i: i++ })); else run.b.forEach((t) => rows.push({ kind: "new", b: t, j: j++ }));
  }
  return rows;
}

export const compareTexts = {
  kind: "text", wide: true,
  input: { label: "Before", demo: true, sample: "The meeting is on Tuesday at 10.\nPlease bring the printed plan.\nCoffee is in the kitchen.\nThe report is due on Friday." },
  second: { label: "After", sample: "The meeting is on Thursday at 10.30.\nPlease bring the plan.\nThe report is due on Friday.\nParking is behind the house." },
  fields: [
    { id: "view", label: "Show", type: "choice", options: [["two", "Side by side"], ["one", "In one column"]] },
    { id: "caps", label: "Ignore capitals", type: "switch" },
    { id: "space", label: "Ignore spaces", type: "switch" },
  ],
  run(text, { view, caps, space }, second) {
    const key = (s) => { let k = (space ? s.replace(/\s+/g, s.trim() ? "" : " ") : s).normalize("NFC"); if (caps) k = k.toLowerCase(); return k; };
    const rows = compareLines(text, second, key), n = (k) => rows.filter((r) => r.kind === k).length;
    let same = 0, all = 0;
    for (const r of rows) {
      const la = (r.a ?? "").length, lb = (r.b ?? "").length; all += la + lb;
      if (r.kind === "same") same += la + lb;
      else if (r.words) same += [...r.words.a, ...r.words.b].reduce((s, [t, d]) => s + (d ? 0 : t.length), 0);
    }
    const alike = rows.every((r) => r.kind === "same");
    return {
      big: { value: alike ? "The same" : share(same, all), label: alike ? undefined : "Alike", note: alike ? (text === second ? "Not a single character differs." : text.normalize("NFC") === second.normalize("NFC") ? "They look the same, but letters such as \u00e9 are stored in another way, so a program may not find them equal." : "Apart from what you chose to ignore, or how lines end.") : null },
      stats: [["Lines changed", many(n("changed"))], ["Added", many(n("new"))], ["Removed", many(n("gone"))], ["The same", many(n("same"))]],
      picture: h(Diff, { rows, view }),
    };
  },
};

// ── Lists ──────────────────────────────────────────────────────
const items = (t) => lines(t).map((l) => l.trim()).filter(Boolean);
const listIn = { label: "First list, one item on each line", sample: "Ada\nBen\nCleo\nDan\nEva", demo: true };
const listTwo = { label: "Second list", sample: "Cleo\nEva\nFinn\nada" };

export const compareLists = {
  kind: "text",
  input: listIn, second: listTwo,
  fields: [
    { id: "want", label: "Show what is", type: "choice", wide: true, options: [["both", "In both"], ["first", "Only in the first"], ["second", "Only in the second"], ["apart", "In just one"], ["all", "In any"]] },
    { id: "caps", label: "Treat capitals as different", type: "switch" },
  ],
  output: { label: "The list", file: "list.txt" },
  run(text, { want, caps }, second) {
    const key = (s) => (caps ? s : s.toLowerCase()).normalize("NFC");
    const uniq = (l) => { const m = new Map(); for (const x of l) if (!m.has(key(x))) m.set(key(x), x); return [...m]; };
    const A = uniq(items(text)), B = uniq(items(second)), inA = new Set(A.map((x) => x[0])), inB = new Set(B.map((x) => x[0]));
    const both = A.filter(([k]) => inB.has(k)), first = A.filter(([k]) => !inB.has(k)), last = B.filter(([k]) => !inA.has(k));
    const out = { both, first, second: last, apart: [...first, ...last], all: [...A, ...last] }[want].map((x) => x[1]);
    return { text: out.join("\n"), picture: h(Venn, { first: first.length, both: both.length, second: last.length, want }) };
  },
};

export const mergeLists = {
  kind: "text",
  input: { ...listIn, sample: "Red\nGreen\nBlue" }, second: { ...listTwo, sample: "Rose\nLeaf\nSky\nSun" },
  fields: [
    { id: "how", label: "Put them", type: "choice", options: [["after", "One after the other"], ["turns", "Taking turns"], ["beside", "Side by side"]] },
    { id: "glue", label: "Between the two", type: "text", default: ", ", when: (v) => v.how === "beside" },
    { id: "once", label: "Keep each line once", type: "switch", when: (v) => v.how !== "beside" },
  ],
  output: { label: "One list", file: "list.txt" },
  run(text, { how, glue, once }, second) {
    const A = items(text), B = items(second), longer = Math.max(A.length, B.length);
    let out = how === "after" ? [...A, ...B] : [];
    if (how === "turns") for (let i = 0; i < longer; i++) { if (i < A.length) out.push(A[i]); if (i < B.length) out.push(B[i]); }
    if (how === "beside") for (let i = 0; i < longer; i++) out.push(`${A[i] ?? ""}${glue}${B[i] ?? ""}`);
    if (once && how !== "beside") { const seen = new Set(); out = out.filter((x) => { const k = x.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }); }
    return { text: out.join("\n"), stats: [["First", many(A.length)], ["Second", many(B.length)], ["Together", many(out.length)]], note: how === "beside" && A.length !== B.length ? `One list is ${many(Math.abs(A.length - B.length))} longer, so ${Math.abs(A.length - B.length) === 1 ? "one line has" : "some lines have"} an empty side.` : null };
  },
};
