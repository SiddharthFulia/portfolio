// Text with steps in front of its lines, as a tree; and where its boxes go.
import { problem } from "../../problem.js";

/** "Ada\n  Ben" -> [{ text, kids: [...] }]. Two spaces, a tab or a dash make a step. */
export function treeOf(text, most = 300) {
  const roots = [], path = [];
  for (const raw of text.replace(/\t/g, "  ").split("\n")) {
    if (!raw.trim()) continue;
    const deep = /^[ ]*/.exec(raw)[0].length, node = { text: raw.trim().replace(/^[-*]\s+/, ""), deep, kids: [] };
    while (path.length && path.at(-1).deep >= deep) path.pop();
    (path.length ? path.at(-1).kids : roots).push(node);
    path.push(node);
  }
  if (!roots.length) problem("Write one name on the first line, and the ones below it with two spaces in front.");
  let n = 0;
  const count = (l) => l.forEach((x) => { n += 1; count(x.kids); });
  count(roots);
  if (n > most) problem(`This has ${n} lines. ${most} are the most that still fit into one drawing.`);
  return roots;
}

/** Places boxes from top to bottom. Every node gets x, y (its top left corner); size(node) -> [w, h]. A row of `stand` people or more without anybody below them stands in a column. */
export function placeDown(root, size, gapX, gapY, stand = 5) {
  const measure = (n) => {
    [n.w, n.h] = size(n);
    n.kids.forEach(measure);
    n.stack = n.kids.length >= stand && n.kids.every((k) => !k.kids.length);
    n.span = !n.kids.length ? n.w : n.stack ? Math.max(n.w, Math.max(...n.kids.map((k) => k.w)) + gapX * 1.5) : Math.max(n.w, n.kids.reduce((s, k) => s + k.span, 0) + gapX * (n.kids.length - 1));
  };
  const put = (n, x, y) => {
    n.x = x + (n.span - n.w) / 2; n.y = y;
    if (n.stack) { let at = y + n.h + gapY * 0.75; for (const k of n.kids) { k.x = n.x + gapX * 1.5; k.y = at; at += k.h + gapY * 0.35; } return; }
    const wide = n.kids.reduce((s, k) => s + k.span, 0) + gapX * (n.kids.length - 1);
    let at = x + (n.span - wide) / 2;
    for (const k of n.kids) { put(k, at, y + n.h + gapY); at += k.span + gapX; }
    if (n.kids.length) n.x = (n.kids[0].x + n.kids.at(-1).x + n.kids.at(-1).w) / 2 - n.w / 2;
  };
  measure(root); put(root, 0, 0);
  return box(root);
}
/** Places boxes to the side of a point: dir 1 to the right, -1 to the left. */
export function placeSide(kids, size, gapX, gapY, dir) {
  const measure = (n) => { [n.w, n.h] = size(n); n.kids.forEach(measure); n.span = Math.max(n.h, n.kids.reduce((s, k) => s + k.span, 0) + gapY * Math.max(0, n.kids.length - 1)); };
  const put = (n, x, y) => { n.x = dir > 0 ? x : x - n.w; n.y = y + (n.span - n.h) / 2; let at = y + (n.span - n.kids.reduce((s, k) => s + k.span, 0) - gapY * Math.max(0, n.kids.length - 1)) / 2; for (const k of n.kids) { put(k, dir > 0 ? n.x + n.w + gapX : n.x - gapX, at); at += k.span + gapY; } };
  kids.forEach(measure);
  const high = kids.reduce((s, k) => s + k.span, 0) + gapY * 1.8 * Math.max(0, kids.length - 1);
  let at = -high / 2;
  for (const k of kids) { put(k, dir * gapX * 1.3, at); at += k.span + gapY * 1.8; }
}
export function box(...roots) {
  const b = [Infinity, Infinity, -Infinity, -Infinity];
  const go = (n) => { b[0] = Math.min(b[0], n.x); b[1] = Math.min(b[1], n.y); b[2] = Math.max(b[2], n.x + n.w); b[3] = Math.max(b[3], n.y + n.h); n.kids.forEach(go); };
  roots.forEach(go);
  return b;
}
