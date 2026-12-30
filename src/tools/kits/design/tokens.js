// Design tokens: JSON (the format of the W3C group, of Style Dictionary, or plain) to CSS
// variables and the like, and CSS variables back to JSON.
import { createElement as el } from "react";
import { problem } from "../../problem.js";
import { hex, inkOn, over, readColor, write } from "./color.js";

const kebab = (t) => String(t).replace(/([a-z\d])([A-Z])/g, "$1-$2").replace(/[^\p{L}\p{N}_-]+/gu, "-").replace(/^-+|-+$/g, "").toLowerCase();
const isObject = (v) => v && typeof v === "object" && !Array.isArray(v);
const ALIAS = /\{([^{}]+)\}/g;

/** { path, value, type, note } for each token, in the order of the file. */
export function flatten(json) {
  const out = [];
  const go = (node, path, type) => {
    if (path.length > 24) problem("These tokens are nested more than 24 deep.");
    if (!isObject(node)) { if (node == null || node === "") return; out.push({ path, value: node, type, note: "" }); return; }
    const own = typeof node.$type === "string" ? node.$type : type, key = "$value" in node ? "$value" : "value" in node && !isObject(node.value) ? "value" : null;
    if (key) { out.push({ path, value: node[key], type: own ?? (typeof node.type === "string" ? node.type : undefined), note: String(node.$description ?? node.comment ?? "") }); return; }
    for (const [k, v] of Object.entries(node)) if (!k.startsWith("$") || k === "$root") go(v, k === "$root" ? path : [...path, k], own);
  };
  go(json, [], undefined);
  if (!out.length) problem("There are no values in this JSON. A token looks like { \"color\": { \"ink\": \"#14121a\" } }.");
  return out.filter((t) => t.path.length);
}

const unit = (v) => (isObject(v) && "value" in v && "unit" in v ? `${v.value}${v.unit}` : v);
/** One value as CSS. `ref` turns the name of another token into what is written for it. */
function css(value, type, ref) {
  if (typeof value === "string") return value.replace(ALIAS, (_, name) => ref(name.trim()));
  if (typeof value === "number") return type === "dimension" && value ? `${value}px` : type === "duration" ? `${value}ms` : String(value);
  if (typeof value === "boolean") return String(value);
  const one = (v, t) => css(v, t, ref);
  if (Array.isArray(value)) {
    if (type === "cubicBezier" || (value.length === 4 && value.every((v) => typeof v === "number"))) return `cubic-bezier(${value.join(", ")})`;
    if (type === "fontFamily") return value.map((f) => (/^[\w-]+$/.test(f) || /^\{/.test(f) ? one(f) : `"${f}"`)).join(", ");
    if (type === "gradient") return `linear-gradient(${value.map((g) => `${one(g.color, "color")} ${Math.round((Number(g.position) || 0) * 1e4) / 100}%`).join(", ")})`;
    return value.map((v) => one(v, type)).join(", ");
  }
  if ("unit" in value && "value" in value) return `${value.value}${value.unit}`;
  if (value.colorSpace && Array.isArray(value.components)) { const a = value.alpha ?? 1, list = value.components.map((c) => (c === "none" ? "none" : c)).join(" "), tail = a < 1 ? ` / ${a}` : "", sp = value.colorSpace; if (sp === "srgb" && value.components.every((c) => typeof c === "number")) return write({ r: value.components[0], g: value.components[1], b: value.components[2], a }, "hex"); return ["oklch", "oklab", "lab", "lch"].includes(sp) ? `${sp}(${list}${tail})` : ["hsl", "hwb"].includes(sp) ? `${sp}(${value.components[0]} ${value.components[1]}% ${value.components[2]}%${tail})` : `color(${sp} ${list}${tail})`; }
  const has = (...k) => k.some((x) => x in value), px = (v) => one(unit(v ?? 0), "dimension");
  if (type === "shadow" || has("offsetX", "blur")) return `${value.inset ? "inset " : ""}${px(value.offsetX ?? value.x)} ${px(value.offsetY ?? value.y)} ${px(value.blur)}${has("spread") ? ` ${px(value.spread)}` : ""} ${one(value.color ?? "#000", "color")}`;
  if (type === "typography" || has("fontFamily", "fontSize")) return `${value.fontStyle ? `${value.fontStyle} ` : ""}${value.fontWeight != null ? `${one(value.fontWeight)} ` : ""}${px(value.fontSize ?? 16)}${value.lineHeight != null ? `/${one(unit(value.lineHeight))}` : ""} ${one(value.fontFamily ?? "inherit", "fontFamily")}`;
  if (type === "border" || (has("width") && has("color"))) return `${px(value.width)} ${typeof value.style === "string" ? value.style : "solid"} ${one(value.color, "color")}`;
  if (type === "transition" || has("duration")) return `${one(unit(value.duration ?? "0ms"), "duration")} ${one(value.timingFunction ?? "ease", "cubicBezier")}${value.delay ? ` ${one(unit(value.delay), "duration")}` : ""}`;
  return problem("One of the tokens holds a value this tool does not know. Colours, sizes, times, shadows, borders and type are fine.");
}

function named(tokens, prefix) {
  const names = tokens.map((t) => [prefix, ...t.path].map(kebab).filter(Boolean).join("-")), at = new Map();
  tokens.forEach((t, i) => { at.set(t.path.join("."), i); });
  const twice = names.find((n, i) => names.indexOf(n) !== i);
  if (twice) problem(`Two tokens would both be called --${twice}. Rename one of them.`);
  const find = (name, from) => { const i = at.get(name) ?? at.get(name.replace(/\.value$/, "")); if (i == null) problem(`“${from}” points to {${name}}, and there is no such token.`); return i; };
  const settle = (i, trail = []) => { if (trail.includes(i)) problem(`“${tokens[i].path.join(".")}” points to itself in a circle.`); const t = tokens[i]; return css(t.value, typeOf(i), (name) => settle(find(name, t.path.join(".")), [...trail, i])); };
  // an alias has the type of what it points to
  const typeOf = (i, deep = 0) => { const t = tokens[i], m = !t.type && typeof t.value === "string" && /^\{([^{}]+)\}$/.exec(t.value); return m && deep < 30 ? typeOf(find(m[1].trim(), t.path.join(".")), deep + 1) : t.type; };
  return { names, find, settle, typeOf };
}

/** Rules with variables → [[selector, [[name, value]]]] */
export function variablesIn(text) {
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, ""), sets = new Map(), put = (sel, k, v) => { if (!sets.has(sel)) sets.set(sel, []); sets.get(sel).push([k, v]); };
  const stack = []; let part = "", quote = "", depth = 0;
  const end = () => { const m = /^\s*--([\w\u0080-\uffff-]+)\s*:\s*([\s\S]*?)\s*$/.exec(part); if (m && m[2]) put(stack.join(" ") || ":root", m[1], m[2].replace(/\s+/g, " ").replace(/\s*!important$/, "")); part = ""; };
  for (const c of clean) {
    if (quote) { part += c; if (c === quote) quote = ""; continue; }
    if (c === '"' || c === "'") { quote = c; part += c; } else if (c === "(") { depth++; part += c; } else if (c === ")") { depth--; part += c; } else if (depth > 0) part += c;
    else if (c === "{") { stack.push(part.trim().replace(/\s+/g, " ")); part = ""; } else if (c === "}") { end(); stack.pop(); } else if (c === ";") end(); else part += c;
  }
  end();
  return [...sets];
}
const guess = (v) => (readColor(v) ? "color" : /^-?\d*\.?\d+(px|rem)$/.test(v) ? "dimension" : /^-?\d*\.?\d+m?s$/.test(v) ? "duration" : /^-?\d*\.?\d+$/.test(v) ? "number" : /^cubic-bezier\(/.test(v) ? "cubicBezier" : null);
const valueOf = (v, type) => { if (type === "number") return Number(v); if (type === "cubicBezier") { const n = v.match(/-?\d*\.?\d+/g).map(Number); return n.length === 4 ? n : v; } if (type === "dimension" || type === "duration") { const [, n, u] = /^(-?\d*\.?\d+)(\w+)$/.exec(v); return { value: Number(n), unit: u }; } return v; };
function toJson(sets, { nest, plain }) {
  const build = (list) => {
    const names = list.map(([k]) => k), set = new Set(names), out = {}, pathOf = (k) => { if (nest === "flat") return [k]; const parts = k.split("-").filter(Boolean); let at = [], i = 0; const most = nest === "first" ? 2 : Infinity; while (i < parts.length) { if (at.length === most - 1) { at.push(parts.slice(i).join("-")); break; } let word = parts[i++]; while (i < parts.length && set.has([...at, word].join("-"))) word += `-${parts[i++]}`; at.push(word); } return at; };
    for (const [k, raw] of list) {
      const path = pathOf(k), type = guess(raw), alias = /^var\(\s*--([\w-]+)\s*\)$/.exec(raw), value = alias && set.has(alias[1]) ? `{${pathOf(alias[1]).join(".")}}` : raw;
      let node = out; for (const p of path.slice(0, -1)) node = node[p] ??= {};
      node[path.at(-1)] = plain ? value : { ...(type && !alias ? { $type: type } : {}), $value: alias ? value : valueOf(raw, type) };
    }
    return out;
  };
  return sets.length === 1 ? build(sets[0][1]) : Object.fromEntries(sets.map(([sel, list]) => [sel.replace(/^:root$/, "root"), build(list)]));
}

// ── To look at ─────────────────────────────────────────────────
// These styles travel with the picture: this kit has no stage, so ds.css is not on the page.
const LOOK = `.ds-tokens { display: grid; gap: 1.1rem; } .ds-tokens section { display: grid; gap: 0.55rem; min-width: 0; } .ds-tokens ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 0.75rem; }
.ds-tokens li { display: grid; align-content: start; gap: 0.45rem; min-width: 0; font-size: 0.875rem; line-height: 1.3; } .ds-tokens li b { display: block; font-weight: 600; overflow-wrap: anywhere; color: var(--text-1); } .ds-tokens li small { display: block; font-size: 0.8125rem; overflow-wrap: anywhere; color: var(--text-2); } .ds-tokens i { font-style: normal; }
.ds-tokens [data-kind="color"] i { display: grid; align-items: end; justify-items: start; height: 64px; padding: 0.4rem 0.6rem; border-radius: 14px; box-shadow: inset 0 0 0 1px rgb(var(--ink-1-c) / 0.14); } .ds-tokens em { font-style: normal; font-size: 0.8125rem; font-weight: 600; }
.ds-tokens [data-kind="size"] ul { grid-template-columns: minmax(0, 1fr); gap: 0.4rem; } .ds-tokens [data-kind="size"] li { grid-template-columns: minmax(0, 14rem) minmax(0, 1fr); align-items: center; gap: 1rem; } .ds-tokens [data-kind="size"] i { order: 2; height: 18px; min-width: 1px; border-radius: 5px; background: var(--accent); } .ds-tokens [data-kind="size"] li span { display: flex; justify-content: space-between; gap: 0.75rem; }
.ds-tokens [data-kind="font"] ul, .ds-tokens [data-kind="shadow"] ul, .ds-tokens [data-kind="curve"] ul { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); } .ds-tokens [data-kind="font"] i { font-size: 1.5rem; line-height: 1.25; } .ds-tokens [data-kind="shadow"] li { gap: 0.9rem; padding: 1rem; border-radius: 16px; background: #f4f3f7; } .ds-tokens [data-kind="shadow"] li b { color: #1b1a22; } .ds-tokens [data-kind="shadow"] li small { color: #57555f; } .ds-tokens [data-kind="shadow"] i { height: 56px; border-radius: 12px; background: #ffffff; }
.ds-tokens [data-kind="curve"] svg { width: 84px; height: 96px; color: var(--accent); }`;
const WHITE = readColor("#ffffff"), MOST = 24;
const pixels = (v) => { const m = /^(-?\d*\.?\d+)(px|rem|em)$/.exec(v); return m ? Number(m[1]) * (m[2] === "px" ? 1 : 16) : null; };
/** What the tokens are, as things: swatches, lengths, letters, shadows, curves. `list` is [[name, value, type, points to?]]. */
function shown(list) {
  const kind = (k, title, draw) => {
    const mine = list.filter((t) => sortOf(t) === k);
    return mine.length ? [el("section", { key: k, "data-kind": k }, el("h3", { className: "tl-label" }, title), el("ul", null, mine.slice(0, MOST).map((t, i) => el("li", { key: `${t[0]}${i}` }, ...draw(t)))), mine.length > MOST ? el("p", { className: "tl-hint" }, `And ${mine.length - MOST} more, all of them in the result.`) : null)] : [];
  };
  const text = (name, value) => el("span", { key: "t" }, el("b", null, name), el("small", null, value)), longest = Math.max(1, ...list.map(([, v]) => pixels(v) ?? 0));
  const all = [
    ...kind("color", "Colours", ([name, v, , to]) => { const c = readColor(v); return [el("i", { key: "i", style: { background: `linear-gradient(${hex(c)}, ${hex(c)}), repeating-conic-gradient(#d9d9de 0 25%, #ffffff 0 50%) 0 0 / 12px 12px`, color: inkOn(over(c, WHITE)) } }, to ? el("em", null, "link") : null), text(name, to ? `is ${to}` : v)]; }),
    ...kind("size", "Sizes", ([name, v]) => { const n = pixels(v); return [el("i", { key: "i", style: { width: longest <= 220 ? Math.max(1, n) : `${Math.max(1, (100 * n) / longest)}%` } }), text(name, v)]; }),
    ...kind("font", "Letters", ([name, v]) => [el("i", { key: "i", style: { fontFamily: v } }, "Harbour 1928"), text(name, v)]),
    ...kind("shadow", "Shadows", ([name, v]) => [el("i", { key: "i", style: { boxShadow: v } }), text(name, v)]),
    ...kind("curve", "Motion", ([name, v]) => { const [x1, y1, x2, y2] = v.match(/-?\d*\.?\d+/g).map((n) => Number(n) * 100), d = `M0 100C${x1} ${100 - y1} ${x2} ${100 - y2} 100 0`; return [el("i", { key: "i" }, el("svg", { viewBox: "-6 -46 112 192", "aria-hidden": true }, el("path", { d, fill: "none", stroke: "currentColor", strokeWidth: 5, strokeLinecap: "round" }))), text(name, v)]; }),
  ];
  return all.length ? el("div", { className: "ds-tokens" }, el("style", { key: "look" }, LOOK), all) : null;
}
function sortOf([, v, type]) {
  if (readColor(v)) return "color";
  if (pixels(v) != null && pixels(v) >= 0) return "size";
  if (type === "fontFamily" || /(^|,)\s*(sans-serif|serif|monospace|system-ui)$/.test(v)) return "font";
  if (/^cubic-bezier\(([-\d.]+,\s*){3}[-\d.]+\)$/.test(v)) return "curve";
  if (type === "shadow" || /^(inset )?(-?[\d.]+(px|rem)?\s+){2,4}(#|rgb|hsl|oklch|color)/.test(v)) return "shadow";
  return null;
}

const SIGN = { scss: "$", less: "@" }; // how a variable starts there
const fromCss = (text) => /\S/.test(text) && !/^\s*[[{]/.test(text);
const SAMPLE = `{
  "color": {
    "$type": "color",
    "ink": { "$value": "#1b1a22" },
    "paper": { "$value": "#fffaf2" },
    "accent": { "$value": "#e2662f", "$description": "Buttons and links" },
    "button": { "$value": "{color.accent}" }
  },
  "space": {
    "$type": "dimension",
    "small": { "$value": { "value": 8, "unit": "px" } },
    "large": { "$value": { "value": 24, "unit": "px" } }
  },
  "font": {
    "title": { "$type": "fontFamily", "$value": ["Work Sans", "sans-serif"] }
  },
  "shadow": { "card": { "$type": "shadow", "$value": { "offsetX": 0, "offsetY": 12, "blur": 28, "spread": -8, "color": "#1b1a2266" } } },
  "ease": { "soft": { "$type": "cubicBezier", "$value": [0.16, 1, 0.3, 1] } }
}`;
export const designTokens = {
  kind: "text",
  input: { label: "Tokens as JSON, or CSS with variables", sample: SAMPLE, mono: true, demo: true, accept: ".json,.css,.scss,text/*" },
  // only what counts for this side: JSON becomes something, or CSS becomes JSON
  fields: (text) => [
    { id: "to", label: "JSON becomes", type: "choice", options: [["css", "CSS variables"], ["scss", "SCSS"], ["less", "Less"], ["tailwind", "Tailwind 4 theme"], ["js", "JavaScript"], ["json", "Flat JSON"]], when: () => !fromCss(text) },
    { id: "prefix", label: "Before every name", type: "text", placeholder: "none", default: "", when: () => !fromCss(text) },
    { id: "keep", label: "Links between tokens stay links", type: "switch", default: true, when: (v) => !fromCss(text) && v.to !== "js" && v.to !== "json" },
    { id: "nest", label: "CSS becomes JSON", type: "choice", options: [["all", "Each word a level"], ["first", "By the first word"], ["flat", "One flat list"]], when: () => fromCss(text) },
    { id: "plain", label: "Plain JSON without types", type: "switch", when: () => fromCss(text) },
  ],
  output: { label: "Result", file: "tokens.txt", mono: true },
  run(text, { to = "css", prefix = "", keep = true, nest = "all", plain = false }) {
    const t = text.trim();
    if (!/^[[{]/.test(t)) {
      const sets = variablesIn(t), n = sets.reduce((a, [, l]) => a + l.length, 0);
      if (!n) problem("This is neither JSON nor CSS with variables. A variable looks like --color-ink: #1b1a22;");
      const all = new Map(sets.flatMap(([, l]) => l)), end = (v, deep = 0) => { const m = /^var\(\s*--([\w-]+)\s*\)$/.exec(v); return m && all.has(m[1]) && deep < 20 ? end(all.get(m[1]), deep + 1) : v; };
      return { node: shown(sets.flatMap(([, l]) => l.map(([k, v]) => [k, end(v), undefined, end(v) !== v ? /--([\w-]+)/.exec(v)[1] : null]))), text: JSON.stringify(toJson(sets, { nest, plain }), null, 2), stats: [["Tokens", String(n)], ["Groups in the CSS", String(sets.length)]] };
    }
    let json;
    try { json = JSON.parse(t); } catch (e) { const at = /position (\d+)/.exec(e.message)?.[1], line = at ? t.slice(0, Number(at)).split("\n").length : /line (\d+)/.exec(e.message)?.[1]; problem(`This JSON has a mistake${line ? ` in line ${line}` : ""}: look for a missing comma, quote or bracket.`); }
    if (!isObject(json)) problem("The tokens have to be inside { }, with a name for each.");
    const tokens = flatten(json), { names, find, settle, typeOf } = named(tokens, prefix), links = tokens.filter((x) => /\{[^{}":,]+\}/.test(JSON.stringify(x.value))).length;
    const value = (i) => { const ref = (name) => { const k = find(name, tokens[i].path.join(".")); settle(k, [i]); return SIGN[to] ? `${SIGN[to]}${names[k]}` : `var(--${names[k]})`; }; return keep && to !== "js" && to !== "json" ? css(tokens[i].value, typeOf(i), ref) : settle(i); };
    const lines = tokens.map((x, i) => [names[i], value(i), x.note.replace(/\s+/g, " ").replace(/\*\//g, "")]);
    const flat = () => JSON.stringify(Object.fromEntries(lines.map(([n, v]) => [n, v])), null, 2);
    const out = SIGN[to] ? lines.map(([n, v, c]) => `${SIGN[to]}${n}: ${v};${c ? ` // ${c}` : ""}`).join("\n") : to === "json" ? flat() : to === "js" ? `export const tokens = ${flat()};` : `${to === "tailwind" ? "@theme" : ":root"} {\n${lines.map(([n, v, c]) => `  --${n}: ${v};${c ? ` /* ${c} */` : ""}`).join("\n")}\n}`;
    const real = tokens.map((_, i) => settle(i)), colors = real.filter((v) => readColor(v));
    const goal = (x) => (typeof x.value === "string" ? /^\{([^{}]+)\}$/.exec(x.value)?.[1].trim().replace(/\.value$/, "") : null);
    return { node: shown(tokens.map((x, i) => [names[i], real[i], typeOf(i), goal(x) && names[find(goal(x), "")]])), text: out, stats: [["Tokens", String(tokens.length)], ["Colours", String(colors.length)], ["Links", String(links)]] };
  },
};
