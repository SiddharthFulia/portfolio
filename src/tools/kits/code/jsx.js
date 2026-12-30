// HTML and SVG as JSX. The words and the look stay the same; what React writes
// in another way is renamed, and what it can't take is said.
import { problem } from "../../problem.js";
import { count, show } from "./common.js";
import { decodeEntities } from "./encode.js";
import { blank, isText, parseMarkup, squeeze, standsAlone } from "./markup.js";

const camel = (s) => s.replace(/[-:](\w)/g, (_, c) => c.toUpperCase());
// lower case -> as React writes it: HTML attributes, then those of SVG
const PROPS = Object.fromEntries(`className=class htmlFor=for acceptCharset=accept-charset httpEquiv=http-equiv accessKey allowFullScreen autoCapitalize autoComplete autoCorrect autoFocus autoPlay cellPadding cellSpacing charSet colSpan contentEditable contextMenu controlsList crossOrigin dateTime
  disablePictureInPicture disableRemotePlayback encType enterKeyHint fetchPriority formAction formEncType formMethod formNoValidate formTarget frameBorder hrefLang imageSizes imageSrcSet inputMode itemID itemProp itemRef itemScope itemType keyParams keyType marginHeight marginWidth maxLength minLength noModule noValidate
  playsInline popoverTarget popoverTargetAction readOnly referrerPolicy rowSpan spellCheck srcDoc srcLang srcSet tabIndex useMap attributeName attributeType baseFrequency baseProfile calcMode clipPathUnits diffuseConstant edgeMode filterUnits glyphRef gradientTransform gradientUnits kernelMatrix kernelUnitLength keyPoints keySplines keyTimes
  lengthAdjust limitingConeAngle markerHeight markerUnits markerWidth maskContentUnits maskUnits numOctaves pathLength patternContentUnits patternTransform patternUnits pointsAtX pointsAtY pointsAtZ preserveAlpha preserveAspectRatio primitiveUnits refX refY repeatCount repeatDur requiredExtensions requiredFeatures specularConstant specularExponent
  spreadMethod startOffset stdDeviation stitchTiles surfaceScale systemLanguage tableValues targetX targetY textLength viewBox xChannelSelector yChannelSelector zoomAndPan`.split(/\s+/).map((p) => { const [react, html] = p.split("="); return [html ?? react.toLowerCase(), react]; }));
const SVG_TAGS = Object.fromEntries("animateMotion animateTransform clipPath feBlend feColorMatrix feComponentTransfer feComposite feConvolveMatrix feDiffuseLighting feDisplacementMap feDistantLight feDropShadow feFlood feFuncA feFuncB feFuncG feFuncR feGaussianBlur feImage feMerge feMergeNode feMorphology feOffset fePointLight feSpecularLighting feSpotLight feTile feTurbulence foreignObject linearGradient radialGradient textPath".split(" ").map((t) => [t.toLowerCase(), t]));
const NUMBERS = new Set("tabIndex colSpan rowSpan maxLength minLength rows cols size span start".split(" "));
const ON = new Set("allowfullscreen async autofocus autoplay checked controls default defer disabled formnovalidate hidden inert ismap itemscope loop multiple muted nomodule novalidate open playsinline readonly required reversed selected".split(" "));

const GAP = "\0"; // a space of the page: several in a row are one. Those inside of quotes are text and stay.
const one = (s) => s.replace(/\0{2,}/g, GAP).replace(/^\0+|\0+$/g, ""), plain = (s) => s.replaceAll(GAP, " ");
const js = (s) => JSON.stringify(s);
const words = (s) => s.replace(/[&<>{}\u00a0]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "{": "&#123;", "}": "&#125;", "\u00a0": "&nbsp;" })[c]);
export function styleObject(text) {
  const rules = text.match(/(?:"[^"]*"|'[^']*'|\((?:"[^"]*"|'[^']*'|[^)"'])*\)|[^;"'(])+/g) ?? [];
  return rules.map((r) => { const k = r.indexOf(":"); if (k < 1) return null; const name = r.slice(0, k).trim(), value = r.slice(k + 1).trim(); if (!name || !value || name.startsWith("-inkscape-")) return null; return `${name.startsWith("--") ? js(name) : camel(name.toLowerCase().replace(/^-ms-/, "ms-"))}: ${js(value)}`; }).filter(Boolean).join(", ");
}

/** Without what closes nothing. The text before and after it is one text. */
function whole(n) {
  const kids = [];
  for (const c of n.children ?? []) {
    if (c.tag === "#stray" || c.tag === "#doctype") continue;
    const last = kids.at(-1);
    if (isText(c) && !c.raw && last && isText(last) && !last.raw) kids[kids.length - 1] = { ...last, text: last.text + c.text, to: c.to };
    else kids.push(c.children ? whole(c) : c);
  }
  return n.children ? { ...n, children: kids } : n;
}

/** Every space in it counts. */
const asIs = (n) => n.tag === "pre" || (n.svg && n.tag !== "svg" && n.attrs.some((a) => a[0] === "xml:space" && a[1] === "preserve"));

const PLAIN = /^\s*(none|currentcolor|inherit|initial|unset|transparent|context-(fill|stroke)|var\(.*|url\(.*)\s*$/i;
/** Gives every fill and stroke the colour of the text and says how many colours there were. */
function oneColour(svg) {
  const were = new Set();
  let black = false; // a shape without any fill, and nothing around it that has one
  const swap = (v) => { if (PLAIN.test(v)) return v; were.add(v.trim().toLowerCase()); return "currentColor"; };
  const see = (n, filled) => {
    filled ||= (n.attrs ?? []).some(([k, v]) => k.toLowerCase() === "fill" || (k.toLowerCase() === "style" && /(^|;)\s*fill\s*:/i.test(v ?? "")));
    if (!filled && ["path", "rect", "circle", "ellipse", "polygon", "polyline", "text", "use"].includes(n.tag)) black = true;
    if (n.children?.[0]?.tag === "#raw" && n.tag === "style") { n.children[0].text = n.children[0].text.replace(/((?:^|[;{\s])(?:fill|stroke|stop-color)\s*:\s*)([^;}!]+)/gi, (_, a, v) => a + swap(v)); return; }
    for (const a of n.attrs ?? []) {
      const low = a[0].toLowerCase();
      if (["fill", "stroke", "stop-color"].includes(low) && a[1] && !/^(animate|set)/i.test(n.tag)) a[1] = swap(a[1]);
      if (low === "style" && a[1]) a[1] = a[1].replace(/((?:^|;)\s*(?:fill|stroke|stop-color)\s*:\s*)([^;!]+)/gi, (_, x, v) => x + swap(v));
    }
    (n.children ?? []).forEach((c) => see(c, filled));
  };
  see(svg, false);
  if (black) svg.attrs.push(["fill", "currentColor", ""]);
  return were.size;
}

function converter(notes, { size } = {}) {
  const say = (s) => { if (notes.length < 6 && !notes.includes(s)) notes.push(s); };
  const attrs = (n, parent, extra = []) => {
    const out = [];
    for (const [raw, value] of n.attrs) {
      const low = raw.toLowerCase();
      let key = n.tag.includes("-") && !n.svg ? low : low.startsWith("data-") || low.startsWith("aria-") ? low : PROPS[low] ?? (n.svg || low.includes(":") ? camel(n.svg && !/[-:]/.test(raw) ? raw : low) : low);
      if (/^on[a-z]+$/.test(low)) { say(`${raw} on <${n.name}> was left out. In React it takes a function: ${camel(`on-${low.slice(2)}`)}={() => { … }}.`); continue; }
      if (!/^[a-zA-Z_$][\w$-]*$/.test(key)) { say(`The attribute ${raw} can't be written in JSX and was left out.`); continue; }
      let v = value == null ? null : decodeEntities(value);
      if (n.tag === "input" && low === "checked") key = "defaultChecked";
      if ((n.tag === "input" && low === "value" && !/^(submit|button|reset|hidden|checkbox|radio|image)$/i.test(n.attrs.find((a) => a[0].toLowerCase() === "type")?.[1] ?? "")) || (n.tag === "textarea" && low === "value")) key = "defaultValue";
      if (n.tag === "option" && low === "selected") continue;
      if (low === "style") { const o = styleObject(v ?? ""); if (o) out.push(`style={{ ${o} }}`); continue; }
      if (n.tag === "svg" && size === "em" && (low === "width" || low === "height")) continue;
      if (v == null || (ON.has(low) && (v === "" || v.toLowerCase() === low))) { out.push(ON.has(low) && !n.tag.includes("-") ? key : `${key}=""`); continue; }
      if (NUMBERS.has(key) && /^\d+$/.test(v)) out.push(`${key}={${v}}`);
      else out.push(/["&\n\\{]/.test(v) ? `${key}={${js(v)}}` : `${key}="${v}"`);
    }
    return [...out, ...extra];
  };
  const tagOf = (n) => (n.svg ? SVG_TAGS[n.tag] ?? n.name : n.tag);
  const open = (n, list, end) => `<${tagOf(n)}${list.map((a) => ` ${a}`).join("")}${end}`;
  const long = (n, list, end, before) => { const one = before + open(n, list, end); return one.length <= 100 || list.length < 2 ? one : `${before}<${tagOf(n)}\n${list.map((a) => `${before}  ${a}\n`).join("")}${before}${end.trim()}`; };
  const template = (s) => `\`${s.replace(/[\\`]/g, "\\$&").replace(/\$\{/g, "\\${")}\``;

  /** An element with everything in it on one line; spaces at both ends are kept. */
  const inline = (n, parent, pre) => {
    if (isText(n)) { const t = n.raw ? n.text.slice(9, -3) : decodeEntities(n.text); return pre ? (t ? `{${js(t)}}` : "") : words(squeeze(t).replaceAll(" ", GAP)); }
    if (n.tag === "#comment") return `{/* ${n.text.slice(4, -3).trim().replaceAll("*/", "* /")} */}`;
    if (n.tag === "#doctype" || n.tag === "#stray") return "";
    const { list, inside } = parts(n, parent);
    if (inside == null) { const all = pre || asIs(n), s = n.children.map((c, i) => inline(n.tag === "pre" && !i && isText(c) ? { ...c, text: c.text.replace(/^\r?\n/, "") } : c, n, all)).join(""); return n.void || !s ? open(n, list, " />") : `${open(n, list, ">")}${s}</${tagOf(n)}>`; }
    return `${open(n, list, inside ? ">" : " />")}${inside}${inside ? `</${tagOf(n)}>` : ""}`;
  };
  const parts = (n, parent) => {
    const extra = [];
    const raw = n.children[0]?.tag === "#raw" ? (n.svg ? n.children[0].text.replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, "") : n.children[0].text) : null;
    if (n.tag === "script" || n.tag === "style") { if (raw && !blank(raw)) extra.push(`dangerouslySetInnerHTML={{ __html: ${template(raw)} }}`); if (n.tag === "script") say("React writes a <script> into the page but does not run it. Put its code into the component."); return { list: attrs(n, parent, extra), inside: "" }; }
    if (n.tag === "textarea") { const t = decodeEntities((raw ?? "").replace(/^\n/, "")); if (t) extra.push(`defaultValue={${js(t)}}`); return { list: attrs(n, parent, extra), inside: "" }; }
    if (raw != null) return { list: attrs(n, parent, extra), inside: words(decodeEntities(raw)) };
    if (n.tag === "select") {
      const all = []; const see = (x) => x.children.forEach((c) => { if (c.tag === "option" && c.attrs.some((a) => a[0].toLowerCase() === "selected")) all.push(decodeEntities(c.attrs.find((a) => a[0].toLowerCase() === "value")?.[1] ?? squeeze(c.children.map((t) => t.text ?? "").join("")).trim())); if (c.children) see(c); });
      see(n);
      if (all.length) extra.push(n.attrs.some((a) => a[0].toLowerCase() === "multiple") ? `defaultValue={${js(all)}}` : `defaultValue={${js(all.at(-1))}}`);
    }
    return { list: attrs(n, parent, extra), inside: null };
  };
  const fill = (text, before) => { const rows = [""]; for (const w of text.split(GAP)) { if (rows.at(-1) && before.length + rows.at(-1).length + w.length + 1 > 100) rows.push(w); else rows[rows.length - 1] += (rows.at(-1) ? " " : "") + w; } return rows.map((r) => before + r).join("\n"); };
  /** Things in a line, one below the other. JSX drops line ends, so a space that counts is written {" "}. */
  const spread = (kids, parent, before, keepStart, keepEnd) => {
    const rows = [];
    let space = false;
    const gap = () => { if (space) { if (rows.length) rows[rows.length - 1] += '{" "}'; else rows.push(`${before}{" "}`); } space = false; };
    kids.forEach((c, i) => {
      const s = inline(c, parent), core = s.replace(/^\0+|\0+$/g, "");
      if (isText(c) && !c.raw) { if (s.startsWith(GAP) && (rows.length || keepStart)) space = true; if (core) { gap(); rows.push(fill(core, before)); space = s.endsWith(GAP); } return; }
      if (!s) return;
      gap();
      const { list, inside } = c.tag.startsWith("#") ? {} : parts(c, parent);
      if (before.length + s.length <= 100 || !list || inside != null || asIs(c) || !c.children.length) { rows.push(list && !c.children.length ? long(c, list, " />", before) : before + s); return; }
      const box = ["button", "select"].includes(c.tag), more = kids.slice(i + 1).some((k) => !(isText(k) && blank(k.text)));
      rows.push(`${long(c, list, ">", before)}\n${spread(c.children, c, `${before}  `, !box && (rows.length > 0 || keepStart), !box && (more || keepEnd)).join("\n")}\n${before}</${tagOf(c)}>`);
    });
    if (space && keepEnd) gap();
    return rows;
  };
  const lines = (n, before) => {
    const rows = [];
    let run = [];
    const end = () => {
      const s = one(run.map((c) => inline(c, n)).join(""));
      if (s) rows.push(...(before.length + s.length <= 100 ? [before + s] : spread(run, n, before, false, false)));
      run = [];
    };
    for (const c of n.children) {
      if (!standsAlone(c, n) && !(c.tag === "#comment" && run.every((r) => isText(r) && blank(r.text)))) { run.push(c); continue; }
      end();
      if (c.tag.startsWith("#")) { const s = inline(c, n); if (s) rows.push(before + s); } else rows.push(block(c, n, before));
    }
    end();
    return rows;
  };
  const block = (n, parent, before) => {
    const { list, inside } = parts(n, parent);
    if (n.void || inside != null) return `${long(n, list, inside ? ">" : " />", before)}${inside ? `${inside}</${tagOf(n)}>` : ""}`;
    if (asIs(n)) return before + inline(n, parent);
    if (!n.children.some((c) => standsAlone(c, n))) { const s = one(n.children.map((c) => inline(c, n)).join("")), all = `${before}${open(n, list, s ? ">" : " />")}${s}${s ? `</${tagOf(n)}>` : ""}`; if (all.length <= 100) return all; }
    const rows = lines(n, `${before}  `);
    return rows.length ? `${long(n, list, ">", before)}\n${rows.join("\n")}\n${before}</${tagOf(n)}>` : long(n, list, " />", before);
  };
  return { lines: (n, before) => lines(whole(n), before).map(plain), block: (n, parent, before) => plain(block(whole(n), parent, before)) };
}

/** arrow-left.svg is called ArrowLeft. */
const named = (s) => s.trim().replace(/\.(svg|html?|jsx|tsx)$/i, "").split(/[^\p{L}\p{N}_$]+/u).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join("");
const wrap = (rows, many, { component, name: asked, props }) => {
  const body = many ? ["<>", ...rows.map((r) => r.replace(/^/gm, "  ")), "</>"].join("\n") : rows.join("\n");
  if (!component) return `${body}\n`;
  const name = named(asked);
  if (!/^\p{Lu}[\p{L}\p{N}_$]*$/u.test(name)) problem("The name of a component starts with a letter, for example TeaCard.");
  return `export default function ${name}(${props ? "props" : ""}) {\n  return (\n${body.replace(/^(?=.)/gm, "    ")}\n  );\n}\n`;
};
const COMPONENT = [{ id: "component", label: "As a component", type: "switch" }, { id: "name", label: "Its name", type: "text", default: "Card", when: (v) => v.component }];
const real = (n) => !(isText(n) && blank(n.text)) && n.tag !== "#doctype";

export const htmlToJsx = {
  kind: "text",
  input: { demo: true, label: "HTML", mono: true, sample: '<!-- one cup -->\n<label class="cup" for="tea" style="color: #f6b23c; --steam: 2">\n  Tea &amp; {biscuits}\n  <input id="tea" type="checkbox" checked tabindex="0" onclick="pour()">\n  <br><svg viewBox="0 0 24 24" stroke-width="2"><path d="M4 8h12v6a6 6 0 0 1-12 0z"/></svg>\n</label>' },
  fields: COMPONENT,
  output: { label: "JSX", file: "Card.jsx", lang: "jsx" },
  run(text, { component, name }) {
    const { root, notes } = parseMarkup(text);
    let kids = root.children.filter(real);
    if (!kids.length) problem("There is no HTML in this text yet.");
    const html = kids.find((n) => n.tag === "html"), body = (html ?? root).children.find((n) => n.tag === "body");
    let from = root;
    if (body) { from = body; kids = body.children.filter(real); notes.push("Only what is inside of <body> was taken. Head and body are not part of a component."); }
    const write = converter(notes);
    const rows = write.lines({ ...from, children: from.children }, "");
    const single = kids.length === 1 && !kids[0].tag.startsWith("#");
    return { text: wrap(rows, !single, { component, name }), note: notes.join(" ") || undefined, stats: [["Lines", count(rows.join("\n").split("\n").length)]] };
  },
};

/** The cleaned drawing as a file again, for an <img>. */
const xmlText = (s) => decodeEntities(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const fileOf = (n, more = "") => {
  if (isText(n)) return n.raw ? n.text : xmlText(n.text);
  if (n.tag.startsWith("#")) return "";
  const seen = new Set(), name = SVG_TAGS[n.tag] ?? n.name;
  return `<${name}${more}${n.attrs.filter(([k]) => !/^xmlns/i.test(k) && !seen.has(k) && seen.add(k)).map(([k, v]) => ` ${k}="${xmlText(v ?? "")}"`).join("")}>${n.children.map((c) => fileOf(c)).join("")}</${name}>`;
};
const pictureOf = (svg) => { const s = fileOf(svg, "\0"); return s.length > 400_000 ? undefined : show("Icon", { svg: (color) => s.replace("\0", ` xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" color="${color}"`) }); };

export const svgToJsx = {
  kind: "text",
  input: { demo: true, label: "SVG", mono: true, accept: ".svg,image/svg+xml", sample: '<?xml version="1.0" encoding="UTF-8"?>\n<!-- Made with a drawing program -->\n<svg width="24px" height="24px" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">\n  <g fill="none" stroke="#1c1b22" stroke-width="2" stroke-linecap="round">\n    <path d="M4 8h12v6a6 6 0 0 1-12 0z"/>\n    <path d="M16 9h2a2.5 2.5 0 0 1 0 5h-2"/>\n  </g>\n</svg>' },
  fields: [
    { id: "name", label: "Name", type: "text", default: "TeaIcon" },
    { id: "size", label: "Size", type: "choice", options: [["em", "As high as the text"], ["keep", "As it is"]] },
    { id: "colors", label: "Take the colour of the text", type: "switch", default: true, hint: "Every fill and stroke becomes currentColor. Switch it off for a picture in several colours." },
  ],
  output: { label: "Component", file: "Icon.jsx", lang: "jsx" },
  run(text, { name, size, colors }) {
    const { root, notes } = parseMarkup(text);
    const at = root.children.findIndex((n) => n.tag === "svg");
    if (at < 0) problem("There is no <svg> in this text. Open the SVG file in an editor, or drop it here.");
    const svg = root.children[at];
    if (root.children.filter((n) => n.tag === "svg").length > 1) notes.push("There are several drawings in this text. The first one was taken.");
    const bad = [];
    const clean = (n) => { n.children = n.children.filter((c) => !(isText(c) && blank(c.text) && !["text", "tspan", "textpath"].includes(n.tag)) && c.tag !== "#comment" && !["metadata", "sodipodi:namedview"].includes(c.tag) && (!/:/.test(c.tag) || (bad.push(c.name), false))); n.attrs = n.attrs.filter(([k]) => !/^(?!xlink:|xml:|xmlns)[^:]+:/i.test(k)); n.children.forEach((c) => c.children && clean(c)); };
    clean(svg);
    const spaces = /<text[\s>]/i.test(text); // xml:space only says something about text
    svg.attrs = svg.attrs.filter(([k]) => !/^(xmlns:|version$|enable-background$)/i.test(k) && (spaces || !/^xml:space$/i.test(k)));
    if (/xlink:href/i.test(text)) notes.push("xlink:href became xlinkHref. New browsers also take plain href.");
    const PX = { "": 1, px: 1, pt: 4 / 3, pc: 16, mm: 96 / 25.4, cm: 96 / 2.54, in: 96 };
    const [w, h] = ["width", "height"].map((k) => { const m = /^\s*([\d.]+)\s*([a-z%]*)\s*$/i.exec(svg.attrs.find((a) => a[0].toLowerCase() === k)?.[1] ?? ""); return m && PX[m[2].toLowerCase()] ? +(m[1] * PX[m[2].toLowerCase()]).toFixed(3) : 0; });
    if (!svg.attrs.some((a) => a[0].toLowerCase() === "viewbox")) { if (w > 0 && h > 0) svg.attrs.push(["viewBox", `0 0 ${w} ${h}`, ""]); else notes.push("The drawing has no viewBox, so it can't be scaled. Add one, for example viewBox=\"0 0 24 24\"."); }
    if (size === "em") svg.attrs = [...svg.attrs.filter((a) => !["width", "height"].includes(a[0].toLowerCase()))];
    if (colors) { const were = oneColour(svg); if (were > 1) notes.push(`It had ${were} colours, now everything has the colour of the text. Switch that off for a picture in several colours.`); }
    const picture = pictureOf(svg), write = converter(notes, { size });
    let out = write.block(svg, root, "");
    const more = size === "em" ? ' width="1em" height="1em" {...props}' : " {...props}";
    out = out.replace(/^<svg((?:[^>"{]|"[^"]*"|\{(?:[^{}"]|"(?:\\.|[^"\\])*"|\{[^{}]*\})*\})*?)(\s*\/?)>/, (_, list, end) => (list.includes("\n") ? `<svg${list.trimEnd()}\n ${more}\n>`.replace(/\n>$/, end.trim() ? "\n/>" : "\n>") : `<svg${list}${more}${end.trim() ? " />" : ">"}`));
    if (bad.length) notes.push(`Left out, since only drawing programs need it: ${[...new Set(bad)].slice(0, 3).join(", ")}.`);
    return { picture, text: wrap([out], false, { component: true, name: name.trim(), props: true }), note: notes.slice(0, 3).join(" ") || undefined, file: `${named(name) || "Icon"}.jsx` };
  },
};
