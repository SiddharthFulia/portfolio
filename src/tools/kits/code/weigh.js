// Which CSS selector wins, and what is missing in a .env file.
import { problem } from "../../problem.js";
import { count, lineAt, plural, quoted, show } from "./common.js";

// ── Specificity, Selectors 4, 17 ───────────────────────────────
const add = (a, b) => a.map((n, i) => n + b[i]), more = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
const IDENT = /^(?:--|-?(?:[A-Za-z_\u0080-\uffff]|\\[\s\S]))(?:[\w\u0080-\uffff-]|\\[\s\S])*/, OLD = new Set(["before", "after", "first-line", "first-letter"]);
/** Cuts at commas that are not inside of brackets or quotes, and at line ends as well when asked. */
export function splitList(s, rows = false) {
  const out = []; let from = 0, deep = 0, quote = "";
  for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === "\\") { i += 1; continue; } if (quote) { if (c === quote) quote = ""; continue; } if (c === '"' || c === "'") quote = c; else if (c === "(" || c === "[") deep += 1; else if (c === ")" || c === "]") { deep -= 1; if (deep < 0) problem(`There is a ${c} too many in ${quoted(s.trim())}.`); } else if ((c === "," || (rows && c === "\n")) && !deep) { out.push(s.slice(from, i)); from = i + 1; } }
  if (quote || deep) problem(`Something is not closed in ${quoted(s.trim())}.`);
  return [...out, s.slice(from)].map((x) => x.trim());
}
/** [ids, classes, elements] of one selector, and its parts for the picture. */
export function weigh(selector) {
  let s = selector, sum = [0, 0, 0], nested = false; const parts = [], put = (text, name, w) => { parts.push([text, name, w]); sum = add(sum, w); };
  const word = () => { const m = IDENT.exec(s); if (!m) problem(`${quoted(selector.trim())} can't be read at ${quoted(s.slice(0, 12) || "its end")}.`); s = s.slice(m[0].length); return m[0]; };
  const most = (text) => splitList(text).map((x) => { if (!x) problem(`There is an empty place in ${quoted(selector.trim())}.`); const r = weigh(x); nested ||= r.nested; return r.sum; }).sort(more).at(-1) ?? [0, 0, 0];
  while (s) {
    const gap = /^\s*(?:>|\+|~|\|\|)\s*|^\s+/.exec(s); if (gap) { parts.push([gap[0].trim() ? gap[0] : " ", "", null]); s = s.slice(gap[0].length); continue; }
    const c = s[0];
    if (c === "#") { s = s.slice(1); const m = /^(?:[\w\u0080-\uffff-]|\\[\s\S])+/.exec(s); if (!m) problem(`After # a name is missing in ${quoted(selector.trim())}.`); s = s.slice(m[0].length); put(`#${m[0]}`, "id", [1, 0, 0]); continue; }
    if (c === ".") { s = s.slice(1); put(`.${word()}`, "class", [0, 1, 0]); continue; }
    if (c === "&") { s = s.slice(1); nested = true; parts.push(["&", "the rule around it", [0, 0, 0]]); continue; }
    if (c === "[") { let i = 1, quote = ""; for (; i < s.length && (quote || s[i] !== "]"); i++) { if (s[i] === "\\") i += 1; else if (quote) { if (s[i] === quote) quote = ""; } else if (/["']/.test(s[i])) quote = s[i]; } put(s.slice(0, i + 1), "attribute", [0, 1, 0]); s = s.slice(i + 1); continue; }
    if (c === ":") {
      const two = s[1] === ":"; s = s.slice(two ? 2 : 1); const name = word(), low = name.toLowerCase(), colon = two ? "::" : ":"; let arg = null;
      if (s[0] === "(") { let deep = 0, i = 0, quote = ""; for (; i < s.length; i++) { const k = s[i]; if (k === "\\") { i += 1; continue; } if (quote) { if (k === quote) quote = ""; continue; } if (/["']/.test(k)) quote = k; else if (k === "(") deep += 1; else if (k === ")") { deep -= 1; if (!deep) break; } } arg = s.slice(1, i); s = s.slice(i + 1); }
      const text = `${colon}${name}${arg == null ? "" : `(${arg})`}`;
      if (two && low.startsWith("view-transition-") && /^\s*\*\s*$/.test(arg ?? "")) put(text, "counts nothing", [0, 0, 0]);
      else if (two || OLD.has(low)) put(text, "pseudo-element", low === "slotted" && arg ? add([0, 0, 1], most(arg)) : [0, 0, 1]);
      else if (low === "where") put(text, "counts nothing", [0, 0, 0]);
      else if (["is", "not", "has", "matches", "-webkit-any", "-moz-any"].includes(low) && arg != null) put(text, "its strongest part", most(arg.replace(/^\s*[>+~]\s*/, "").replace(/,\s*[>+~]\s*/g, ",")));
      else if (["nth-child", "nth-last-child"].includes(low) && /\sof\s/i.test(arg ?? "")) put(text, "pseudo-class and its part", add([0, 1, 0], most(arg.replace(/^[\s\S]*?\sof\s+/i, ""))));
      else if ((low === "host" || low === "host-context") && arg) put(text, "pseudo-class and its part", add([0, 1, 0], most(arg)));
      else put(text, "pseudo-class", [0, 1, 0]);
      continue;
    }
    const space = /^(?:\*|(?:[\w-]+))?\|(?!\|)/.exec(s); if (space) s = s.slice(space[0].length);
    if (s[0] === "*") { s = s.slice(1); parts.push([`${space?.[0] ?? ""}*`, "counts nothing", [0, 0, 0]]); continue; }
    put(`${space?.[0] ?? ""}${word()}`, "element", [0, 0, 1]);
  }
  return { sum, parts, nested };
}
export const cssSpecificity = {
  kind: "text",
  input: { label: "Selectors, one in a line", demo: true, mono: true, sample: "nav ul li a:hover\n.menu > .item.is-open\n#menu a\n:where(#menu) .item a\n:is(h1, .title, #top) span\na[href^=\"https\"]::after" },
  run(text) {
    const css = text.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\{[^{}]*\}/g, "\n"); if (/[{}]/.test(css)) problem("Paste the selectors only, or simple rules without @media and nesting.");
    const list = splitList(css, true).map((x) => x.replace(/\s+/g, " ")).filter(Boolean);
    if (!list.length) problem("Write a selector, for example .menu a:hover."); if (list.length > 500) problem("That are more than 500 selectors. Take fewer.");
    const all = list.map((s, i) => ({ s, i, ...weigh(s) })), order = [...all].sort((a, b) => more(b.sum, a.sum) || b.i - a.i), best = order[0], even = order.filter((x) => !more(x.sum, best.sum)).length;
    return {
      lead: show("Weights", { list: order.map((x) => ({ text: x.s, sum: x.sum, parts: x.parts.map(([t, name, w]) => [t, name, w && w.join("-")]) })) }),
      table: { head: ["Selector", "Ids", "Classes", "Elements"], rows: all.map((x) => [x.s, ...x.sum.map(String)]), file: "specificity.csv" },
      note: all.some((x) => x.nested) ? "& counts as much as the strongest selector of the rule around it. Here it is counted as nothing." : even > 1 ? `${count(even)} of them are equally strong at the top. Then the one that comes last in the CSS wins, here the first one shown.` : list.length > 1 ? "More ids beat any number of classes, and more classes beat any number of elements. Styles in the tag and !important come before all of them." : "Write more of them, one in a line, and see which one wins.",
    };
  },
};

// ── .env ───────────────────────────────────────────────────────
/** Reads as node and dotenv do: export, quotes, # and values over several lines. [{ key, value, line, quote }] */
export function readEnv(text) {
  const t = text.replace(/\r\n?/g, "\n"), out = [], odd = []; let i = 0;
  while (i < t.length) {
    const end = t.indexOf("\n", i) < 0 ? t.length : t.indexOf("\n", i), row = t.slice(i, end), line = lineAt(t, i), m = /^\s*(?:export\s+)?([\w.-]+)\s*=[ \t]*/.exec(row);
    if (!m) { if (row.trim() && !/^\s*#/.test(row)) odd.push([line, row.trim()]); i = end + 1; continue; }
    const from = i + m[0].length, q = /["'`]/.test(t[from] ?? "") ? t[from] : "";
    if (q) { const close = t.indexOf(q, from + 1); if (close > 0) { let value = t.slice(from + 1, close); if (q === '"') value = value.replace(/\\n/g, "\n"); out.push({ key: m[1], value, line, quote: q }); const rest = t.indexOf("\n", close); i = rest < 0 ? t.length : rest + 1; continue; } odd.push([line, `${m[1]}: a ${q} is never closed`]); }
    out.push({ key: m[1], value: t.slice(from, end).replace(/#.*$/, "").trim(), line, quote: "", tail: /^#|\S#/.test(t.slice(from, end)) }); i = end + 1;
  }
  return { list: out, odd };
}
const LOOKS = [[/^sk-ant-|^sk-[\w-]{20}|^gsk_\w{20}|^AIza[\w-]{30}|^gh[pousr]_\w{30}|^github_pat_\w{20}|^glpat-[\w-]{16}|^npm_\w{30}|^hf_\w{30}|^SG\.[\w-]{16}|^whsec_\w{20}|^eyJ[\w-]{10,}\.[\w-]{10,}\.|^https:\/\/hooks\.slack\.com\/services\/T|^[a-z][\w+.-]*:\/\/[^\s:/@]*:(?!(?:pass(?:word)?|secret|changeme|change-me|user|root|admin|test|example|postgres|x+|\*+|\.+|<[^>]*>|\$\{?\w+\}?|your[\w-]*)@)[^\s/@]{6,}@(?!localhost\b|127\.0\.0\.1\b)|^xox[abprs]-|^AKIA[A-Z\d]{16}$|^sk_live_|^rk_live_|^-----BEGIN [A-Z ]*PRIVATE KEY/, "looks like a real key"], [/^(changeme|change-me|secret|password|123456|admin|test|todo|xxx+|your[-_ ].*)$/i, "is still a filler"]];
export const envCheck = {
  kind: "text",
  input: { label: ".env", demo: true, mono: true, sample: "PORT=3000\nDATABASE_URL=postgres://app:tea@localhost:5432/app\nMAIL_FROM=\nPORT=4000\nSESSION_SECRET=changeme\nCOLOR=#ff0000" },
  second: { label: ".env.example, if there is one", mono: true, sample: "PORT=\nDATABASE_URL=\nMAIL_FROM=\nSESSION_SECRET=\nSTRIPE_KEY=" },
  fields: [{ id: "out", label: "Write", type: "choice", options: [["example", "An example without values"], ["tidy", "Tidied up"], ["json", "JSON"], ["docker", "For docker run"]] }],
  output: { label: "Result" },
  run(text, { out }, second) {
    const { list, odd } = readEnv(text); if (!list.length) problem("There is no line like NAME=value in it.");
    const find = [], last = new Map(list.map((e) => [e.key, e])), other = second?.trim() ? new Map(readEnv(second).list.map((e) => [e.key, e])) : null, say = (l) => l.slice(0, 12).join(", ") + (l.length > 12 ? ` and ${l.length - 12} more` : "");
    if (other) { const gone = [...other.keys()].filter((k) => !last.has(k)), extra = [...last.keys()].filter((k) => !other.has(k)); if (gone.length) find.push(["bad", `${plural(gone.length, "name is", "names are")} missing in .env`, say(gone)]); if (extra.length) find.push(["warn", `${plural(extra.length, "name is", "names are")} not in the example`, say(extra)]); if (!gone.length && !extra.length) find.push(["ok", "Both have the same names", ""]); const real = [...other.values()].filter((e) => LOOKS[0][0].test(e.value)).map((e) => e.key); if (real.length) find.push(["bad", "The example has a real key in it", `${say(real)}. That file is in git, so the key has to be changed.`]); }
    for (const [k, e] of last) { const all = list.filter((x) => x.key === k); if (all.length > 1) find.push(["warn", `${k} is there ${all.length === 2 ? "twice" : `${all.length} times`}`, `Lines ${all.map((x) => x.line).join(" and ")}. The last one counts, line ${e.line}.`]); }
    const none = [...last.values()].filter((e) => !e.value).map((e) => e.key); if (none.length) find.push(["info", `${plural(none.length, "value is", "values are")} empty`, say(none)]);
    const filler = [...last.values()].filter((e) => LOOKS[1][0].test(e.value)).map((e) => e.key); if (filler.length) find.push(["warn", `${filler.length === 1 ? "A value is" : "Values are"} still a filler`, say(filler)]);
    const cut = list.filter((e) => e.tail && !e.quote).map((e) => e.key); if (cut.length) find.push(["bad", "A # cuts the value off", `${say(cut)}. Put quotes around it, or everything from the # on is a comment.`]);
    if (odd.length) find.push(["bad", `${plural(odd.length, "line", "lines")} can't be read`, `Line ${odd.map(([n]) => n).slice(0, 8).join(", ")}.`]);
    if (!find.length) find.push(["ok", "Nothing wrong with it", ""]);
    const write = (v) => (/^[\w./:@%+,=?&-]*$/.test(v) ? v : !v.includes("'") ? `'${v}'` : !/["\\\n]/.test(v) ? `"${v}"` : !v.includes("`") ? `\`${v}\`` : `"${v.replace(/\n/g, "\\n")}"`), all = [...last.values()];
    const made = out === "example" ? `${all.map((e) => `${e.key}=`).join("\n")}\n` : out === "tidy" ? `${[...all].sort((a, b) => (a.key < b.key ? -1 : 1)).map((e) => `${e.key}=${write(e.value)}`).join("\n")}\n` : out === "json" ? `${JSON.stringify(Object.fromEntries(all.map((e) => [e.key, e.value])), null, 2)}\n` : `docker run \\\n${all.map((e) => `  -e ${/^[\w./:@%+,=-]*$/.test(e.value) ? `${e.key}=${e.value}` : `'${e.key}=${e.value.replace(/'/g, "'\\''")}'`} \\\n`).join("")}  my-app\n`;
    return { lead: show("Checks", { list: find }), text: made, label: { example: ".env.example", tidy: ".env, sorted and without doubles", json: "JSON", docker: "Command" }[out], lang: { example: "conf", tidy: "conf", json: "json", docker: "shell" }[out], file: { example: "env.example.txt", tidy: "env.txt", json: "env.json", docker: "run.sh" }[out], stats: [["Names", count(last.size)], ["With a value", count(last.size - none.length)]], note: out === "example" ? "Only the names are in it, so this one may go into git. .env itself may not." : undefined };
  },
};
