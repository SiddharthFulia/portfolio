// What the calculator says to a line: the value, and the exact one when there is one.
import { names, parse, polynomial, run } from "./expr.js";
import { toNumber } from "./rational.js";
import { problem, show } from "./say.js";

const group = (n) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
/** Brackets that are still open at the end close themselves: √(2 becomes √(2) */
export const closed = (line) => line + ")".repeat(Math.max(0, Math.min(20, [...line].reduce((n, c) => n + (c === "(" ? 1 : c === ")" ? -1 : 0), 0))));
/** { value, text, raw, exact }: exact is a fraction such as 7/12 */
export function solve(line, { deg = true, ans } = {}) {
  const tree = parse(line);
  const other = names(tree).find((n) => n !== "ans");
  if (other) problem(`What is “${other}”? Write a number instead. For curves with x use the function plotter.`);
  const value = run(tree, ans == null ? {} : { ans }, deg);
  if (Number.isNaN(value)) problem("This has no answer. Look for a division by zero, the root of something negative, or a logarithm of zero.");
  const c = polynomial(tree)?.c, q = c?.length === 1 ? c[0] : null;
  if (q && q.d === 1n && q.n.toString().length <= 40) return { value: toNumber(q), text: group(q.n), raw: q.n.toString() };
  if (!Number.isFinite(value)) problem("The result is too large for this calculator. It ends at about 1.8 × 10³⁰⁸.");
  const v = q ? toNumber(q) : Math.abs(value) < 1e-15 && Math.abs(value) > 0 && /sin|cos|tan/.test(line) ? 0 : value, a = Math.abs(v), text = v !== 0 && (a >= 1e15 || a < 1e-7) ? v.toExponential(11).replace(/\.?0+e/, "e").replace("e+", "e") : show(v, 13);
  return { value: v, text, raw: text.replaceAll(",", ""), exact: q && q.d < 100_000n && /[/⁄:÷]/.test(line) ? `${group(q.n)}/${group(q.d)}` : undefined };
}
