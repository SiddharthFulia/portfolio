// The rows of a JSON tree, the search in it, and the ways to write a path.
export const isBox = (n) => typeof n !== "string";
export const sizeOfNode = (n) => (n.o ?? n.a).length;
/** [name as a string or number, node] of the n-th entry. */
export const childAt = (node, i) => (node.o ? [JSON.parse(node.o[i][0]), node.o[i][1]] : [i, node.a[i]]);

/** What can be seen: [{ node, key, depth, path, more }] for the open boxes (a Set of nodes). */
export function rowsOf(root, open) {
  const out = [{ node: root, key: null, depth: 0, up: null }];
  if (!isBox(root) || !open.has(root)) return out;
  // a list of our own instead of recursion: some files are nested thousands deep
  const stack = [{ node: root, i: 0, row: out[0] }];
  while (stack.length) {
    const top = stack[stack.length - 1];
    if (top.i >= sizeOfNode(top.node)) { stack.pop(); continue; }
    const [key, node] = childAt(top.node, top.i++), row = { node, key, depth: stack.length, up: top.row };
    out.push(row);
    if (isBox(node) && open.has(node)) stack.push({ node, i: 0, row });
  }
  return out;
}
export const pathOf = (row) => { const p = []; for (let r = row; r.up; r = r.up) p.unshift(r.key); return p; };

const WORD = /^[A-Za-z_$][\w$]*$/, q = (k) => JSON.stringify(k);
const dotted = (root, path) => root + path.map((k) => (typeof k === "number" ? `[${k}]` : WORD.test(k) ? `.${k}` : `[${q(k)}]`)).join("");
export const PATHS = [
  ["js", "JavaScript", (p) => dotted("data", p)],
  ["jsonpath", "JSONPath", (p) => "$" + p.map((k) => (typeof k === "number" ? `[${k}]` : WORD.test(k) ? `.${k}` : `['${k.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}']`)).join("")],
  ["pointer", "JSON Pointer", (p) => p.map((k) => `/${String(k).replaceAll("~", "~0").replaceAll("/", "~1")}`).join("")],
  ["python", "Python", (p) => `data${p.map((k) => `[${typeof k === "number" ? k : q(k)}]`).join("")}`],
  ["jq", "jq", (p) => (p.length ? p.map((k, i) => (typeof k === "number" ? `${i ? "" : "."}[${k}]` : /^[A-Za-z_]\w*$/.test(k) ? `.${k}` : `${i ? "" : "."}[${q(k)}]`)).join("") : ".")],
];

/** The places where a word is, as lists of boxes to open and the entry in the last one. */
export function findIn(root, word, most = 2000) {
  const w = word.toLowerCase(), found = [];
  if (!w) return found;
  const text = (raw) => (raw[0] === '"' ? (raw.includes("\\") ? JSON.parse(raw) : raw.slice(1, -1)) : raw).toLowerCase();
  if (!isBox(root)) return text(root).includes(w) ? [{ up: null, i: 0 }] : found;
  const stack = [{ node: root, i: 0, up: null }];
  while (stack.length && found.length < most) {
    const top = stack[stack.length - 1], list = top.node.o ?? top.node.a;
    if (top.i >= list.length) { stack.pop(); continue; }
    const i = top.i++, node = top.node.o ? list[i][1] : list[i];
    if ((top.node.o && text(list[i][0]).includes(w)) || (!isBox(node) && text(node).includes(w))) found.push({ up: top.link ??= { node: top.node, i: top.at, up: top.up }, i });
    if (isBox(node)) stack.push({ node, i: 0, at: i, up: top.link ??= { node: top.node, i: top.at, up: top.up } });
  }
  return found;
}

/** Opens box after box, the outer ones first, until so many rows can be seen. */
export function openSome(root, most = 60) {
  const open = new Set();
  if (!isBox(root)) return open;
  let level = [root], rows = 1;
  open.add(root); rows += sizeOfNode(root);
  while (level.length && rows < most) {
    const next = level.flatMap((n) => (sizeOfNode(n) > 500 ? [] : (n.o ? n.o.map((e) => e[1]) : n.a).filter((c) => isBox(c) && sizeOfNode(c))));
    for (const n of next) { if (rows + sizeOfNode(n) > most) return open; open.add(n); rows += sizeOfNode(n); }
    level = next;
  }
  return open;
}
/** Every box, unless there are too many rows for one list. */
export function openAll(root, most = 400_000) {
  const open = new Set(), todo = isBox(root) ? [root] : [];
  let rows = 1;
  while (todo.length) { const n = todo.pop(); rows += sizeOfNode(n); if (rows > most) return null; open.add(n); for (const c of n.o ? n.o.map((e) => e[1]) : n.a) if (isBox(c) && sizeOfNode(c)) todo.push(c); }
  return open;
}
export const countIn = (root) => { const c = { objects: 0, lists: 0, texts: 0, numbers: 0, others: 0, deep: 0 }; const todo = [[root, 1]]; while (todo.length) { const [n, d] = todo.pop(); if (d > c.deep) c.deep = d; if (n.o) { c.objects++; for (const e of n.o) todo.push([e[1], d + 1]); } else if (n.a) { c.lists++; for (const e of n.a) todo.push([e, d + 1]); } else if (n[0] === '"') c.texts++; else if (/[-\d]/.test(n[0])) c.numbers++; else c.others++; } return c; };
