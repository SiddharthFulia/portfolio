// Patterns for file names: the ones of build tools and shells, and those of a
// .gitignore. Both are matched folder by folder, as the originals do.
import { problem } from "../../problem.js";
import { count, lines, onlyFirst, plural, show } from "./common.js";

const quote = (c) => c.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const NAMED = { alpha: "a-zA-Z", digit: "0-9", alnum: "a-zA-Z0-9", upper: "A-Z", lower: "a-z", space: "\\s", xdigit: "0-9a-fA-F", punct: "!-\\/:-@\\[-`{-~", blank: " \\t" };

/** One part between two / as a regular expression, or null when it can only be itself. */
function partRegex(p, { dot, ext, flags }) {
  let out = "", magic = false, stars = false;
  const from = (i, end) => {
    for (; i < p.length; i++) {
      const c = p[i];
      if (end && (c === ")" || c === "|")) return i;
      if (c === "\\" && i + 1 < p.length) { i += 1; out += quote(p[i]); continue; }
      if (ext && /[@?+*]/.test(c) && p[i + 1] === "(") {
        const close = shut(p, i + 1);
        if (close > 0) { magic = true; out += "(?:"; i += 2; for (;;) { i = from(i, true); if (p[i] !== "|") break; out += "|"; i += 1; } out += `)${c === "@" ? "" : c}`; continue; }
      }
      if (ext && c === "!" && p[i + 1] === "(" && shut(p, i + 1) > 0) problem("!( … ) means something else in every program, so it is not read here. Write what should fit, or use a second pattern.");
      if (c === "*") { magic = true; stars = true; while (p[i + 1] === "*") i += 1; out += "[^/]*?"; continue; }
      if (c === "?") { magic = true; out += "[^/]"; continue; }
      if (c === "[") {
        let k = i + 1, set = "";
        const not = p[k] === "!" || p[k] === "^";
        if (not) k += 1;
        const start = k;
        for (; k < p.length && (p[k] !== "]" || k === start); k++) {
          const m = /^\[:(\w+):\]/.exec(p.slice(k));
          if (m && NAMED[m[1]]) { set += NAMED[m[1]]; k += m[0].length - 1; continue; }
          if (p[k] === "\\" && k + 1 < p.length) { k += 1; set += quote(p[k]).replace(/^-$/, "\\-"); continue; }
          set += /[\]\\^[]/.test(p[k]) ? `\\${p[k]}` : p[k] === "&" || p[k] === "-" ? p[k] : p[k];
        }
        if (k < p.length) { magic = true; try { new RegExp(`[${set}]`); out += `[${not ? "^/" : ""}${set}]`; } catch { out += "(?!)"; } i = k; continue; }
      }
      out += quote(c);
    }
    return i;
  };
  from(0, false);
  if (!magic) return { plain: p.replace(/\\(.)/g, "$1") };
  const hides = !dot && !p.startsWith(".") && !p.startsWith("\\.") ? "(?!\\.)" : "";
  return { re: new RegExp(`^${hides}${stars && out === "[^/]*?" ? "(?=.)" : ""}${out}$`, flags), source: `${hides}${out}` };
}
function shut(p, i) { let deep = 0; for (; i < p.length; i++) { if (p[i] === "\\") i += 1; else if (p[i] === "(") deep += 1; else if (p[i] === ")" && --deep === 0) return i; } return -1; }

/** {a,b} and {1..4}, written out. */
export function braces(p) {
  let deep = 0, from = -1;
  const cuts = [];
  for (let i = 0; i < p.length; i++) {
    if (p[i] === "\\") { i += 1; continue; }
    if (p[i] === "{") { if (!deep) { from = i; cuts.length = 0; } deep += 1; } else if (p[i] === "," && deep === 1) cuts.push(i);
    else if (p[i] === "}" && deep && --deep === 0) {
      const head = p.slice(0, from), tail = p.slice(i + 1), inside = p.slice(from + 1, i);
      const run = /^(-?\d+)\.\.(-?\d+)$/.exec(inside);
      let all = null;
      if (cuts.length) { all = []; let a = from + 1; for (const c of [...cuts, i]) { all.push(p.slice(a, c)); a = c + 1; } } else if (run && Math.abs(run[2] - run[1]) <= 500) { const [a, b] = [Number(run[1]), Number(run[2])]; all = Array.from({ length: Math.abs(b - a) + 1 }, (_, k) => String(a + (b < a ? -k : k))); }
      if (!all) { const rest = braces(tail); return rest.map((r) => `${p.slice(0, i + 1)}${r}`); }
      const out = [];
      for (const x of all) for (const y of braces(head + x + tail)) { out.push(y); if (out.length > 1000) problem("This pattern stands for more than 1,000 patterns. Use fewer { }."); }
      return out;
    }
  }
  return [p];
}

function compile(pattern, how) {
  return pattern.split("/").map((p) => (p === "**" || (how.git && /^\*{2,}$/.test(p)) ? "**" : partRegex(p, how)));
}
const partFits = (part, name, nocase) => (part.re ? part.re.test(name) : nocase ? part.plain.toLowerCase() === name.toLowerCase() : part.plain === name);
function fits(parts, names, how) {
  const known = new Map();
  const go = (i, k) => {
    const key = i * 4096 + k;
    if (known.has(key)) return known.get(key);
    let r;
    if (i === parts.length) r = k === names.length;
    else if (parts[i] === "**") {
      if (i === parts.length - 1) r = k < names.length && names.slice(k).every((n) => how.dot || !n.startsWith(".")) && names.slice(k).every((n) => n !== "." && n !== "..");
      else r = go(i + 1, k) || (k < names.length && (how.dot || !names[k].startsWith(".")) && names[k] !== "." && names[k] !== ".." && go(i, k + 1));
    } else r = k < names.length && partFits(parts[i], names[k], how.nocase) && go(i + 1, k + 1);
    known.set(key, r);
    return r;
  };
  return go(0, 0);
}
export function globFits(pattern, path, how = {}) {
  const w = { dot: false, ext: true, flags: how.nocase ? "i" : "", ...how };
  return braces(pattern).some((p) => fits(compile(p, w), path.split("/"), w));
}

const PATHS = "index.html\nsrc/app.js\nsrc/app.test.js\nsrc/ui/button.jsx\nsrc/ui/old/slider.jsx\nsrc/.env\ndocs/tea.md\npackage.json";
export const globTester = {
  kind: "text", fieldsAt: "first",
  input: { label: "Files, one in a line", demo: true, mono: true, sample: PATHS },
  fields: [
    { id: "pattern", label: "Pattern", type: "text", default: "src/**/*.{js,jsx}", wide: true, hint: "* is anything but a slash, ** any number of folders, ? one character, {a,b} one of these, [0-9] a range. A ! in front takes away." },
    { id: "dot", label: "Also names that start with a dot", type: "switch" },
    { id: "nocase", label: "Capital and small letters are the same", type: "switch" },
  ],
  run(text, { pattern, dot, nocase }) {
    const all = pattern.trim().split(/\s+/).filter(Boolean);
    if (!all.length) problem("Write a pattern, for example src/**/*.js.");
    if (pattern.length > 1000) problem("This pattern is longer than 1,000 characters. Try a shorter one.");
    const w = { dot, nocase, ext: true, flags: nocase ? "i" : "" };
    const ready = all.map((p) => { const not = p.startsWith("!") && !p.startsWith("!("); return { p, not, list: braces(not ? p.slice(1) : p).map((x) => compile(x.replace(/^\.\//, ""), w)) }; });
    const every = lines(text).map((l) => l.trim()).filter(Boolean), files = every.slice(0, 20_000);
    const good = [], list = [];
    for (const f of files) {
      const names = f.replace(/\\/g, "/").replace(/^\.\//, "").split("/");
      let by = null;
      if (names.length < 200) for (const r of ready) if (r.list.some((c) => fits(c, names, w))) by = r;
      const on = !!by && !by.not;
      if (on) good.push(f);
      list.push([on ? "yes" : "no", f, by && all.length > 1 ? by.p : null]);
    }
    if (!files.length) problem("Write some file names, one in a line.");
    const slash = all.every((p) => !p.includes("/")) && files.some((f) => f.includes("/"));
    return { lead: show("Fits", { list: list.slice(0, 400), all: list.length, title: `${count(good.length)} of ${count(files.length)} fit` }), text: good.join("\n"), label: "What fits", file: "files.txt", mono: true, note: onlyFirst(every.length, 20_000) || (slash ? "A pattern without a slash only fits names in the top folder here. Put **/ in front for every folder. Some tools do that on their own." : ready.length === 1 && ready[0].list.length > 1 ? `The braces stand for ${plural(ready[0].list.length, "pattern")}.` : undefined) };
  },
};

// ── .gitignore ─────────────────────────────────────────────────
export function readIgnore(text) {
  const rules = [];
  lines(text.replace(/^\ufeff/, "")).forEach((raw, i) => {
    let p = raw;
    while (/ $/.test(p) && !/\\ $/.test(p)) p = p.slice(0, -1);
    if (!p || p.startsWith("#")) return;
    const not = p.startsWith("!");
    if (not) p = p.slice(1);
    const folder = p.endsWith("/");
    if (folder) p = p.slice(0, -1);
    if (!p) return;
    const fixed = p.includes("/");
    p = p.replace(/^\//, "");
    rules.push({ line: i + 1, raw: raw.trim(), not, folder, parts: compile(fixed ? p : `**/${p}`, { dot: true, ext: false, git: true, flags: "" }) });
  });
  return rules;
}
/** { ignored, rule, by } for a path; one that ends with / is a folder. */
export function ignoredBy(rules, path) {
  const isFolder = path.endsWith("/"), names = path.replace(/^\.?\//, "").replace(/\/$/, "").split("/");
  let rule = null;
  for (let n = 1; n <= names.length; n++) {
    const part = names.slice(0, n), folder = n < names.length || isFolder;
    let last = null;
    for (const r of rules) if ((!r.folder || folder) && fits(r.parts, part, { dot: true, git: true })) last = r;
    if (last) rule = { ...last, at: part.join("/"), above: n < names.length };
    if (last && !last.not && n < names.length) return { ignored: true, rule };
  }
  return { ignored: !!rule && !rule.not && !rule.above, rule: rule?.above ? null : rule };
}
export const gitignoreTester = {
  kind: "text",
  input: { label: "Your .gitignore", demo: true, mono: true, accept: "*", sample: "# what we build\nnode_modules/\n/dist\n*.log\n!keep.log\n.env*\n!.env.example\ndocs/**/*.pdf" },
  second: { label: "Files and folders, one in a line", mono: true, sample: "src/index.js\nnode_modules/react/index.js\ndist/app.js\nsrc/dist/app.js\nerror.log\nlogs/keep.log\n.env.local\n.env.example\ndocs/guide/tea.pdf\nREADME.md" },
  run(text, _, second) {
    const rules = readIgnore(text), every = lines(second).map((l) => l.trim()).filter(Boolean), paths = every.slice(0, 5000);
    if (!paths.length) problem("Write some files on the other side, one in a line. A folder ends with a slash.");
    const list = paths.map((p) => { const { ignored, rule } = ignoredBy(rules, p.replace(/\\/g, "/")); return [ignored ? "no" : "yes", p, rule ? `${ignored ? "ignored" : "kept"} by line ${rule.line}: ${rule.raw}${rule.above ? ` (the folder ${rule.at})` : ""}` : null]; });
    const out = list.filter((l) => l[0] === "no"), unused = rules.filter((r) => !paths.some((p) => { const x = ignoredBy([r], p); return x.rule; }));
    const lost = list.find(([s, p]) => { if (s !== "no") return false; const { rule } = ignoredBy(rules, p); return rule.above && rules.some((r) => r.not && ignoredBy([{ ...r, not: false }], p).ignored); });
    return { lead: show("Fits", { list: list.slice(0, 400), all: list.length, title: `${count(out.length)} of ${count(paths.length)} ignored`, words: ["In git", "Ignored"] }), note: onlyFirst(every.length, 5000, "paths") || (lost ? `${lost[1]} can't be taken back with !, because the folder above it is ignored. Ignore what is in the folder instead, for example ${"folder/*"}.` : unused.length && rules.length > 1 ? `${unused.length === 1 ? `Line ${unused[0].line} does` : `The lines ${unused.slice(0, 5).map((r) => r.line).join(", ")} do`} not touch any of these files.` : "What git already tracks stays tracked, whatever this file says. Take it out with git rm --cached.") };
  },
};
