// Design tokens: JSON (the format of the W3C group, of Style Dictionary, or plain) to CSS
// variables and the like, and CSS variables back to JSON.
import { problem } from "../../problem.js";
import { readColor, write } from "./color.js";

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

const SIGN = { scss: "$", less: "@" }; // how a variable starts there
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
  "ease": { "soft": { "$type": "cubicBezier", "$value": [0.16, 1, 0.3, 1] } }
}`;
export const designTokens = {
  kind: "text",
  input: { label: "Tokens as JSON, or CSS with variables", sample: SAMPLE, mono: true, placeholder: "{ \"color\": { \"ink\": \"#1b1a22\" } }\n\nor\n\n:root { --color-ink: #1b1a22; }", accept: ".json,.css,.scss,text/*" },
  fields: [
    { id: "to", label: "JSON becomes", type: "choice", options: [["css", "CSS variables"], ["scss", "SCSS"], ["less", "Less"], ["tailwind", "Tailwind 4 theme"], ["js", "JavaScript"], ["json", "Flat JSON"]] },
    { id: "prefix", label: "Before every name", type: "text", placeholder: "none", default: "" },
    { id: "keep", label: "Links between tokens stay links", type: "switch", default: true },
    { id: "nest", label: "CSS becomes JSON", type: "choice", options: [["all", "Each word a level"], ["first", "By the first word"], ["flat", "One flat list"]] },
    { id: "plain", label: "Plain JSON without types", type: "switch" },
  ],
  output: { label: "Result", file: "tokens.txt", mono: true },
  run(text, { to = "css", prefix = "", keep = true, nest = "all", plain = false }) {
    const t = text.trim();
    if (!/^[[{]/.test(t)) {
      const sets = variablesIn(t), n = sets.reduce((a, [, l]) => a + l.length, 0);
      if (!n) problem("This is neither JSON nor CSS with variables. A variable looks like --color-ink: #1b1a22;");
      return { text: JSON.stringify(toJson(sets, { nest, plain }), null, 2), stats: [["Tokens", String(n)], ["Groups in the CSS", String(sets.length)]] };
    }
    let json;
    try { json = JSON.parse(t); } catch (e) { const at = /position (\d+)/.exec(e.message)?.[1], line = at ? t.slice(0, Number(at)).split("\n").length : /line (\d+)/.exec(e.message)?.[1]; problem(`This JSON has a mistake${line ? ` in line ${line}` : ""}: look for a missing comma, quote or bracket.`); }
    if (!isObject(json)) problem("The tokens have to be inside { }, with a name for each.");
    const tokens = flatten(json), { names, find, settle, typeOf } = named(tokens, prefix), links = tokens.filter((x) => JSON.stringify(x.value).includes("{")).length;
    const value = (i) => { const ref = (name) => { const k = find(name, tokens[i].path.join(".")); settle(k, [i]); return SIGN[to] ? `${SIGN[to]}${names[k]}` : `var(--${names[k]})`; }; return keep && to !== "js" && to !== "json" ? css(tokens[i].value, typeOf(i), ref) : settle(i); };
    const lines = tokens.map((x, i) => [names[i], value(i), x.note.replace(/\s+/g, " ").replace(/\*\//g, "")]);
    const flat = () => JSON.stringify(Object.fromEntries(lines.map(([n, v]) => [n, v])), null, 2);
    const out = SIGN[to] ? lines.map(([n, v, c]) => `${SIGN[to]}${n}: ${v};${c ? ` // ${c}` : ""}`).join("\n") : to === "json" ? flat() : to === "js" ? `export const tokens = ${flat()};` : `${to === "tailwind" ? "@theme" : ":root"} {\n${lines.map(([n, v, c]) => `  --${n}: ${v};${c ? ` /* ${c} */` : ""}`).join("\n")}\n}`;
    const colors = tokens.map((_, i) => settle(i)).filter((v) => readColor(v));
    return { text: out, stats: [["Tokens", String(tokens.length)], ["Colours", String(colors.length)], ["Links", String(links)]], ...(colors.length ? { colors: [...new Set(colors)].slice(0, 24) } : {}) };
  },
};
