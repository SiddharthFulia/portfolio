// An SVG as something CSS can use: a background, or a mask in any colour.
import { createElement } from "react";
import { problem } from "../../problem.js";
import { readColor } from "./color.js";
import { cssUrl } from "./tiles.js";

const attr = (tag, name) => new RegExp(`\\s${name}\\s*=\\s*(["'])(.*?)\\1`, "i").exec(tag)?.[2];
const length = (v) => (/^\s*\d*\.?\d+(px)?\s*$/.test(v ?? "") ? parseFloat(v) : null);

export function svgIn(text) {
  const m = /<svg\b[\s\S]*<\/svg\s*>|<svg\b[^>]*\/>/i.exec(text);
  if (!m) problem(/<\w/.test(text) ? "There is no complete SVG in this. It starts with <svg and ends with </svg>." : "Paste the code of an SVG. It starts with <svg.");
  let svg = m[0].replace(/<!--[\s\S]*?-->/g, "").replace(/>\s+</g, "><").trim();
  const open = /^<svg\b[^>]*>/i.exec(svg)[0];
  if (!/\sxmlns\s*=/i.test(open)) svg = svg.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  if (/\sxlink:href/i.test(svg) && !/xmlns:xlink/i.test(open)) svg = svg.replace(/^<svg/i, '<svg xmlns:xlink="http://www.w3.org/1999/xlink"');
  const box = (attr(open, "viewBox") ?? "").trim().split(/[\s,]+/).map(Number), w = length(attr(open, "width")) ?? (box.length === 4 && box[2] > 0 ? box[2] : null), h = length(attr(open, "height")) ?? (box.length === 4 && box[3] > 0 ? box[3] : null);
  return { svg, w, h, scripts: /<script|\son\w+\s*=/i.test(svg), outside: /(?:href|url\()\s*=?\s*["'(]*https?:/i.test(svg.replace(/xmlns(:\w+)?\s*=\s*["'][^"']*["']/g, "")) };
}

const SAMPLE = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#e11d48" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">\n  <path d="M12 21C7 17 3 13.5 3 9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 4.5-4 8-9 12Z"/>\n</svg>';
// These styles travel with the picture: this kit has no stage, so ds.css is not on the page.
const LOOK = `.ds-asicon { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }
.ds-asicon figure { display: grid; gap: 0.5rem; margin: 0; min-width: 0; } .ds-asicon figcaption { font-size: 0.875rem; color: var(--text-2); }
.ds-asicon figure > div { display: flex; align-items: center; justify-content: center; gap: 1.4rem; height: 184px; overflow: hidden; border-radius: 18px; border: 1px solid var(--line-strong); background-color: #ffffff; } .ds-asicon [data-page="dark"] > div { background-color: #14131b; } .ds-asicon i { display: block; flex: none; }
@media (max-width: 519px) { .ds-asicon figure > div { height: 148px; flex-direction: column; gap: 0.7rem; } }`;
/** The CSS at work: in its real size and large, on a light and on a dark page, or repeated over the whole of it. */
function view({ url, as, color, w, h, tile }) {
  const back = as === "mask" ? { background: color, WebkitMask: `${url} center / contain no-repeat`, mask: `${url} center / contain no-repeat` } : { background: `${url} center / contain no-repeat` };
  const k = Math.min(1, 130 / w, 130 / h), big = Math.min(84 / w, 84 / h), one = (z, key) => createElement("i", { key, style: { width: w * z, height: h * z, ...back } });
  const page = (kind, words) => createElement("figure", { key: kind, "data-page": kind }, createElement("div", tile ? { style: { backgroundImage: url } } : null, tile ? null : [one(k, "own"), big > 1.2 * k ? one(big, "big") : null]), createElement("figcaption", null, words));
  return createElement("div", { className: "ds-asicon", role: "img", "aria-label": "How it looks" }, createElement("style", null, LOOK), page("light", tile ? "Repeated on a light page" : `${Math.round(w)} by ${Math.round(h)} px${k < 1 ? ", shown smaller" : big > 1.2 * k ? " and large" : ""}`), page("dark", "On a dark page"));
}
export const svgToCss = {
  kind: "text",
  input: { label: "Your SVG", sample: SAMPLE, mono: true, demo: true, accept: ".svg,image/svg+xml,text/*" },
  fields: [
    { id: "as", label: "Use it as", type: "choice", options: [["back", "In its colours"], ["mask", "In one colour"], ["url", "Only the address"]] },
    { id: "color", label: "Colour", type: "color", default: "#e11d48", when: (v) => v.as === "mask" },
    { id: "own", label: "currentColor becomes", type: "color", default: "#111827", when: (v) => v.as !== "mask", hint: "A background does not know the colour of the text around it." },
    { id: "tile", label: "Repeat it", type: "switch", when: (v) => v.as === "back" },
  ],
  output: { label: "CSS", file: "icon.css", mono: true },
  run(text, { as, color, own, tile }) {
    const { svg, w, h, scripts, outside } = svgIn(text);
    const paint = (as === "mask" ? color : own)?.trim() ?? "";
    if (!paint) problem("Choose a colour first.");
    if (!readColor(paint)) problem(`“${paint.slice(0, 40)}” is not a colour I know. Write it like #e11d48, rgb(225 29 72) or teal.`);
    const ready = as === "mask" ? svg.replace(/currentColor/gi, "#000") : svg.replace(/currentColor/gi, own.trim()), url = cssUrl(ready), size = `  width: ${w ?? 24}px;\n  height: ${h ?? 24}px;\n`;
    const css = as === "url" ? url : as === "mask" ? `.icon {\n${size}  background: ${color.trim()};\n  -webkit-mask: ${url} center / contain no-repeat;\n  mask: ${url} center / contain no-repeat;\n}` : `.icon {\n${tile ? "" : size}  background: ${url}${tile ? "" : " center / contain no-repeat"};\n}`;
    const note = scripts ? "Scripts in an SVG do not run in CSS." : outside ? "This SVG loads something from another address. In CSS that part stays empty." : w ? null : "The SVG has no size of its own, so 24 px was written. Change it as you like.";
    return { text: css, stats: [["SVG", `${text.length.toLocaleString("en-US")} letters`], ["As CSS address", `${url.length.toLocaleString("en-US")} letters`]], picture: view({ url, as, color: paint, w: w ?? 24, h: h ?? 24, tile: as === "back" && tile }), ...(note ? { note } : {}) };
  },
};
