// JSON in other shapes: flat, one entry per line, and two of them compared.
import { problem } from "../../problem.js";
import { checkJson, readTree, writeTree } from "./json-text.js";
import { count, show, slow, tooLong } from "./slow.js";

const file = { mono: true, type: "application/json" };
const accept = ".json,.jsonl,.ndjson,.txt,application/json,text/*";
const read = (text) => { tooLong(text); checkJson(text); return readTree(text); };
const isPlain = (n) => typeof n === "string";
const size = (n) => (n.o ?? n.a).length;

// ── Flat and nested ────────────────────────────────────────────
const NOTE = {
  dots: { add: (path, key, index) => (index ? `${path}[${key}]` : /^[^.[\]"\\]+$/.test(key) ? (path ? `${path}.${key}` : key) : `${path}[${JSON.stringify(key)}]`) },
  slash: { add: (path, key) => `${path}/${String(key).replaceAll("~", "~0").replaceAll("/", "~1")}` },
};
export function flatten(root, style) {
  const out = [];
  const walk = (n, path) => {
    if (isPlain(n) || !size(n)) { out.push([path, n]); return; }
    if (n.o) for (const [k, v] of n.o) walk(v, NOTE[style].add(path, JSON.parse(k), false));
    else n.a.forEach((v, i) => walk(v, NOTE[style].add(path, i, true)));
  };
  walk(root, "");
  return out;
}

function stepsOf(path, style) {
  if (style === "slash") {
    if (path === "") return [];
    if (path[0] !== "/") problem(`The name ${JSON.stringify(path)} does not begin with /. Is it written with dots?`);
    return path.slice(1).split("/").map((s) => { const key = s.replaceAll("~1", "/").replaceAll("~0", "~"); return { key, index: false }; });
  }
  const steps = [], part = /\[(\d{1,7})\]|\[("(?:[^"\\]|\\.)*")\]|\.?([^.[\]]+)/y;
  part.lastIndex = 0;
  while (part.lastIndex < path.length) {
    const from = part.lastIndex, m = part.exec(path);
    if (!m) problem(`I can't read the name ${JSON.stringify(path)} from sign ${from + 1} on. Write it like address.city or tags[0].`);
    steps.push(m[1] !== undefined ? { key: m[1], index: true } : { key: m[2] ? JSON.parse(m[2]) : m[3], index: false });
  }
  return steps;
}
export function nest(root, style) {
  if (!root.o) problem('To nest it, the JSON has to be one object with paths as names, for example {"address.city": "London"}.');
  const make = (index) => (index ? { a: [] } : { o: [], at: new Map() });
  let top = null;
  for (const [k, v] of root.o) {
    const name = JSON.parse(k), steps = stepsOf(name, style);
    if (!steps.length) { top = v; continue; }
    if (top === null) top = make(steps[0].index);
    let n = top;
    steps.forEach(({ key, index }, i) => {
      const last = i === steps.length - 1;
      if (isPlain(n) || !(n.a || n.at)) problem(`${JSON.stringify(name)} does not fit: a part of it already has a value of its own.`);
      if (n.a && !index) problem(`${JSON.stringify(name)} does not fit: that place is a list, and ${JSON.stringify(key)} is not a number.`);
      let next = n.a ? n.a[Number(key)] : n.at.get(key)?.[1];
      if (next === undefined || last) {
        if (next !== undefined && !isPlain(next) && last) problem(`${JSON.stringify(name)} does not fit: that place already has something inside.`);
        next = last ? v : make(steps[i + 1].index);
        if (n.a) { if (Number(key) > 100_000 && Number(key) > n.a.length + 1000) problem(`The list would get ${key} empty places. That can't be meant.`); n.a[Number(key)] = next; }
        else if (n.at.has(key)) n.at.get(key)[1] = next;
        else { const pair = [JSON.stringify(key), next]; n.at.set(key, pair); n.o.push(pair); }
      }
      n = next;
    });
  }
  // "/tags/0" does not say whether 0 is a place or a name: names 0, 1, 2 … without a gap are a list
  const todo = [top];
  while (style === "slash" && todo.length) {
    const n = todo.pop();
    if (!n || isPlain(n)) continue;
    const list = n.at?.size && Array.from({ length: n.at.size }, (_, i) => n.at.get(String(i))?.[1]);
    if (list && !list.includes(undefined)) { delete n.o; delete n.at; n.a = list; }
    (n.a ?? n.o.map((e) => e[1])).forEach((e) => todo.push(e));
  }
  // places of a list that nobody named
  todo.push(top);
  while (todo.length) { const n = todo.pop(); if (!n || isPlain(n)) continue; if (n.a) { for (let i = 0; i < n.a.length; i++) { n.a[i] ??= "null"; todo.push(n.a[i]); } } else n.o.forEach((e) => todo.push(e[1])); }
  return top ?? { o: [] };
}

export const jsonFlatten = {
  kind: "text",
  input: { label: "Your JSON", mono: true, accept, sample: '{\n  "name": "Ada",\n  "address": { "city": "London", "geo": [51.5, -0.12] },\n  "tags": ["maths", "poetry"]\n}', placeholder: "Paste JSON here, or drop a file." },
  fields: [
    { id: "way", label: "Do", type: "choice", options: [["flat", "Make it flat"], ["nest", "Nest it again"]] },
    { id: "style", label: "Paths like", type: "choice", options: [["dots", "tags[0]"], ["slash", "/tags/0"]] },
  ],
  output: { label: "Result", file: "shaped.json", ...file },
  run: slow("jsonFlatten", (text, { way, style }) => {
    const root = read(text);
    if (way === "nest") { const tree = nest(root, style); return { text: writeTree(tree, "  ", true) }; }
    if (isPlain(root)) problem("This JSON is a single value, there is nothing to flatten.");
    const flat = flatten(root, style);
    return { text: writeTree({ o: flat.map(([k, v]) => [JSON.stringify(k), v]) }, "  ", true), stats: [["Values", count(flat.length)], ["Deepest path", count(Math.max(...flat.map(([p]) => stepsOf(p, style).length)), "step")]] };
  }),
};

// ── One entry per line ─────────────────────────────────────────
export const jsonLines = {
  kind: "text",
  input: { label: "JSON or JSON Lines", mono: true, accept, sample: '{"id": 1, "name": "Ada"}\n{"id": 2, "name": "Alan"}\n{"id": 3, "name": "Grace"}', placeholder: "A JSON list, or one JSON on every line." },
  fields: [
    { id: "to", label: "Make", type: "choice", options: [["auto", "The other one"], ["list", "A JSON list"], ["lines", "JSON Lines"]] },
    { id: "skip", label: "Leave out lines with a mistake", type: "switch" },
  ],
  run: slow("jsonLines", (text, { to, skip }) => {
    tooLong(text);
    let list = null;
    const wrong = [];
    try { checkJson(text); const root = readTree(text); list = root.a ?? [root]; if (!root.a && to === "auto") to = "list"; else if (to === "auto") to = "lines"; } catch (whole) {
      const rows = text.replace(/^\ufeff/, "").split("\n");
      if (/^\s*\[\s*$/.test(rows.find((r) => r.trim()) ?? "")) throw whole;
      list = [];
      let at = 0;
      rows.forEach((row, i) => {
        if (row.trim()) {
          try { checkJson(row); list.push(readTree(row)); } catch (e) {
            if (!skip) problem(e.message.replace(/^Line 1,/, `Line ${i + 1},`), e.at?.map((n) => n + at));
            wrong.push(i + 1);
          }
        }
        at += row.length + 1;
      });
      if (!list.length) problem("None of the lines is correct JSON.");
      if (to === "auto") to = "list";
    }
    return {
      text: to === "list" ? writeTree({ a: list }, "  ", true) : list.map((n) => writeTree(n, "")).join("\n"),
      label: to === "list" ? "As a JSON list" : "As JSON Lines", file: to === "list" ? "list.json" : "lines.jsonl", mono: true,
      stats: [["Entries", count(list.length)], ...(wrong.length ? [["Lines left out", count(wrong.length)]] : [])],
      note: wrong.length ? `Left out: line ${wrong.slice(0, 20).join(", ")}${wrong.length > 20 ? " and more" : ""}.` : null,
    };
  }),
};

// ── Two of them ────────────────────────────────────────────────
const NUMBER = /^-?\d/;
const samePlain = (a, b) => a === b || (NUMBER.test(a) && NUMBER.test(b) ? a.replace(/\D/g, "").length < 16 && b.replace(/\D/g, "").length < 16 && Number(a) === Number(b) : a[0] === '"' && b[0] === '"' && JSON.parse(a) === JSON.parse(b));
/** The same text for the same content, whatever the order of the names. */
function key(n, loose) {
  if (isPlain(n)) return NUMBER.test(n) && n.length < 16 ? String(Number(n)) : n[0] === '"' && n.includes("\\") ? JSON.stringify(JSON.parse(n)) : n;
  if (n.a) { const l = n.a.map((e) => key(e, loose)); return `[${(loose ? l.sort() : l).join()}]`; }
  return `{${n.o.map(([k, v]) => `${JSON.stringify(JSON.parse(k))}:${key(v, loose)}`).sort().join()}}`;
}
const idOf = (list) => {
  if (list.length < 1 || !list.every((e) => e.o)) return null;
  for (const name of ['"id"', '"_id"', '"uuid"', '"key"', '"slug"', '"name"', '"code"']) {
    const all = list.map((e) => e.o.find(([k]) => k === name)?.[1]);
    if (all.every((v) => v !== undefined && isPlain(v)) && new Set(all).size === list.length) return name;
  }
  return null;
};
/** Which entries of two lists belong together: [[i, k], …] in order, -1 where one is missing. */
function pair(a, b, loose) {
  const id = idOf(a) && idOf(a) === idOf(b) ? idOf(a) : null;
  const name = (e) => (id ? e.o.find(([k]) => k === id)[1] : key(e, loose));
  const x = a.map(name), y = b.map(name);
  let from = 0, back = 0;
  while (from < x.length && from < y.length && x[from] === y[from]) from++;
  while (back < x.length - from && back < y.length - from && x[x.length - 1 - back] === y[y.length - 1 - back]) back++;
  const m = x.length - from - back, n = y.length - from - back, mid = [];
  if (m * n > 4e6) { for (let i = 0; i < Math.max(m, n); i++) mid.push([i < m ? i : -1, i < n ? i : -1]); }
  else {
    const L = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
    for (let i = m - 1; i >= 0; i--) for (let k = n - 1; k >= 0; k--) L[i][k] = x[from + i] === y[from + k] ? L[i + 1][k + 1] + 1 : Math.max(L[i + 1][k], L[i][k + 1]);
    let i = 0, k = 0, goneRun = [], newRun = [];
    // entries that were replaced stand opposite each other
    const flush = () => { for (let j = 0; j < Math.max(goneRun.length, newRun.length); j++) { if (!id && j < goneRun.length && j < newRun.length) mid.push([goneRun[j], newRun[j]]); else { if (j < goneRun.length) mid.push([goneRun[j], -1]); if (j < newRun.length) mid.push([-1, newRun[j]]); } } goneRun = []; newRun = []; };
    while (i < m || k < n) {
      if (i < m && k < n && x[from + i] === y[from + k]) { flush(); mid.push([i++, k++]); }
      else if (k >= n || (i < m && L[i + 1][k] >= L[i][k + 1])) goneRun.push(i++);
      else newRun.push(k++);
    }
    flush();
  }
  return [...Array.from({ length: from }, (_, i) => [i, i]), ...mid.map(([i, k]) => [i < 0 ? -1 : i + from, k < 0 ? -1 : k + from]), ...Array.from({ length: back }, (_, i) => [x.length - back + i, y.length - back + i])];
}

/** All differences: { kind: "new" | "gone" | "changed", path, before, after } and the same as JSON Patch. */
export function differences(a, b, loose) {
  const list = [], patch = [];
  let same = 0;
  const say = (kind, path, at, before, after) => {
    list.push({ kind, path: path || "everything", before: before && writeTree(before, ""), after: after && writeTree(after, "") });
    patch.push(kind === "gone" ? { op: "remove", path: at } : { op: kind === "new" ? "add" : "replace", path: at, value: after });
  };
  const walk = (x, y, path, at) => {
    if (isPlain(x) && isPlain(y)) { if (samePlain(x, y)) same++; else say("changed", path, at, x, y); return; }
    if (isPlain(x) || isPlain(y) || !!x.o !== !!y.o) { say("changed", path, at, x, y); return; }
    if (x.o) {
      const [p, q] = [new Map(x.o.map(([k, v]) => [JSON.parse(k), v])), new Map(y.o.map(([k, v]) => [JSON.parse(k), v]))];
      for (const [k, v] of p) { const [w, t] = [NOTE.dots.add(path, k, false), NOTE.slash.add(at, k)]; if (q.has(k)) walk(v, q.get(k), w, t); else say("gone", w, t, v, null); }
      for (const [k, v] of q) if (!p.has(k)) say("new", NOTE.dots.add(path, k, false), NOTE.slash.add(at, k), null, v);
      return;
    }
    if (loose) {
      const left = new Map(), rest = [];
      x.a.forEach((v, i) => { const k = key(v, true); if (!left.has(k)) left.set(k, []); left.get(k).push(i); });
      y.a.forEach((v, i) => { const l = left.get(key(v, true)); if (l?.length) { l.shift(); same++; } else rest.push(i); });
      const goneOnes = [...left.values()].flat().sort((i, k) => i - k);
      const id = idOf(x.a) && idOf(x.a) === idOf(y.a) ? idOf(x.a) : null;
      const named = (e) => e.o.find(([k]) => k === id)[1];
      const over = id ? goneOnes.filter((i) => { const k = rest.findIndex((r) => named(y.a[r]) === named(x.a[i])); if (k < 0) return true; const r = rest.splice(k, 1)[0]; walk(x.a[i], y.a[r], `${path}[${i}]`, `${at}/${i}`); return false; }) : goneOnes;
      over.reverse().forEach((i) => say("gone", `${path}[${i}]`, `${at}/${i}`, x.a[i], null));
      rest.forEach((i) => say("new", `${path}[${i}]`, `${at}/-`, null, y.a[i]));
      return;
    }
    let now = 0; // where the list is while the patch is carried out
    for (const [i, k] of pair(x.a, y.a, false)) {
      if (k < 0) say("gone", `${path}[${i}]`, `${at}/${now}`, x.a[i], null);
      else if (i < 0) say("new", `${path}[${k}]`, `${at}/${now++}`, null, y.a[k]);
      else walk(x.a[i], y.a[k], `${path}[${k}]`, `${at}/${now++}`);
    }
  };
  walk(a, b, "", "");
  return { list, patch, same };
}

export const jsonCompare = {
  kind: "text",
  input: { label: "Before", mono: true, accept, sample: '{\n  "name": "Ada",\n  "age": 36,\n  "tags": ["maths", "poetry"],\n  "city": "London"\n}' },
  second: { label: "After", mono: true, accept, sample: '{\n  "age": 37,\n  "name": "Ada",\n  "tags": ["maths", "music", "poetry"],\n  "email": null\n}' },
  fields: [{ id: "loose", label: "The order of lists does not matter", type: "switch" }],
  output: { label: "The changes as JSON Patch", file: "changes.json", ...file },
  nothing: "Put both JSONs in, and the differences appear here.",
  run: slow("jsonCompare", (text, { loose }, second) => {
    const a = read(text);
    let b;
    try { b = read(second); } catch (e) { problem(`In the second JSON: ${e.message[0].toLowerCase()}${e.message.slice(1)}`); }
    const { list, patch, same } = differences(a, b, loose);
    const n = (kind) => list.filter((d) => d.kind === kind).length;
    if (!list.length) return { big: { value: "The same", note: "Both hold the same names and values. The order of names and the spaces don't count." } };
    return {
      list: list.slice(0, 500), stats: [["Changed", count(n("changed"))], ["New", count(n("new"))], ["Gone", count(n("gone"))], ["Same", count(same)]],
      text: writeTree({ a: patch.map((p) => ({ o: Object.entries(p).map(([k, v]) => [`"${k}"`, k === "value" ? v : JSON.stringify(v)]) })) }, "  ", true),
      note: list.length > 500 ? `The first 500 of ${count(list.length)} differences are drawn. The patch has all of them.` : null,
    };
  }, async ({ list, stats, ...answer }) => (list && typeof document !== "undefined" ? { ...answer, picture: await show("Changes", { list, stats }) } : { ...answer, stats })),
};
