// SVG files: made smaller, looked at, given other colours.
import { useEffect, useMemo, useState } from "react";
import { FolderOpen } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton } from "../../parts/actions";
import DropZone from "../../parts/DropZone";
import Fields from "../../parts/Fields";
import Note, { saying } from "../../parts/Note";
import { baseName, sizeOf } from "../../parts/files";
import useUrl from "../../parts/useUrl";
import { problem } from "../../problem";
import { drawSvg, readSvg } from "./convert";
import { asNumber, fileOf, kinds } from "./lib";
import { Desk, Save } from "./parts";
import { colorsIn, num, recolor, row, scaleOf, shortColor, shortPath, shortTransform } from "./svgtext";

const SVG = "http://www.w3.org/2000/svg", TOOLS = /inkscape|sodipodi|sketch|adobe|figma|serif|corel|creativecommons|purl\.org|w3\.org\/1999\/02|boxy|vectornator|illustrator/i, WORDS = new Set(["text", "tspan", "textPath", "title", "desc", "style", "script", "foreignObject", "a"]);
const PLACES = new Set(["x", "y", "width", "height", "cx", "cy", "r", "rx", "ry", "x1", "y1", "x2", "y2", "fx", "fy", "dx", "dy", "stroke-width", "font-size", "stroke-dashoffset"]), COLORS = new Set(["fill", "stroke", "stop-color", "flood-color", "lighting-color", "color"]);
const boxSize = (el) => { const b = (el.getAttribute("viewBox") ?? "").trim().split(/[\s,]+/).map(Number); return b.length === 4 && b[2] > 0 && b[3] > 0 ? Math.max(b[2], b[3]) : 0; };
/** Shorter text for the same drawing. */
export function optimise(text, { digits, title, size, ids }) {
  const { doc, root } = readSvg(text), css = [...root.querySelectorAll("style")].map((s) => s.textContent).join("\n"), script = !!root.querySelector("script"), moves = !!root.querySelector("animate, animateTransform, animateMotion, set");
  const all = (n) => [...n.getElementsByTagName("*")], drop = (n) => n.remove();
  for (const n of [...doc.childNodes]) if (n !== root) drop(n);
  const walk = doc.createTreeWalker(root, NodeFilter.SHOW_COMMENT | NodeFilter.SHOW_PROCESSING_INSTRUCTION), gone = []; while (walk.nextNode()) gone.push(walk.currentNode); gone.forEach(drop);
  for (const el of all(root)) { if (!el.isConnected) continue; if (el.localName === "metadata" || (el.namespaceURI !== SVG && TOOLS.test(el.namespaceURI ?? "")) || (!title && (el.localName === "title" || el.localName === "desc"))) drop(el); }
  for (const el of [root, ...all(root)]) for (const a of [...el.attributes]) if ((a.namespaceURI && TOOLS.test(a.namespaceURI)) || (a.name.startsWith("xmlns:") && TOOLS.test(a.value)) || (a.name.startsWith("data-") && !css && !script) || a.name === "xml:space" || (el === root && /^(version|baseProfile|enable-background)$/.test(a.name))) if (a.name !== "xml:space" || !root.querySelector("text")) el.removeAttributeNode(a);
  // names nobody asks for
  if (ids && !script) { const rest = new XMLSerializer().serializeToString(root), used = new Set([...rest.matchAll(/(?:url\(\s*["']?|href=["'])#([^"')\s]+)/g)].map((m) => m[1])); for (const el of [root, ...all(root)]) { const id = el.getAttribute("id"); if (id && !used.has(id) && !css.includes(`#${id}`) && !moves && ![...rest.matchAll(/aria-(?:labelledby|describedby)="([^"]*)"/g)].some((m) => m[1].split(/\s+/).includes(id))) el.removeAttribute("id"); } }
  // numbers, as fine as they can be seen
  const fine = (el) => { let k = 1, big = 0; for (let e = el; e?.getAttribute; e = e.parentNode) { k *= scaleOf(e.getAttribute("transform") ?? ""); if (!big) big = boxSize(e); } return Math.max(0, Math.min(8, digits + Math.max(0, Math.ceil(Math.log10(100 / (big || 100)))) + Math.max(0, Math.ceil(Math.log10(k) - 1e-9)))); };
  for (const el of [root, ...all(root)]) {
    if (el.namespaceURI !== SVG) continue; const n = fine(el), share = /Gradient$|^(filter|mask|pattern|clipPath|marker|image)$|^fe/.test(el.localName);
    for (const a of [...el.attributes]) {
      const v = a.value, list = () => v.trim().split(/[\s,]+/).map(Number);
      if (a.name === "d") { try { const d = shortPath(v, n); if (d.length < v.length) a.value = d; } catch { /* a path with a mistake stays as it is */ } } else if (a.name === "points") { const l = list(); if (l.every(Number.isFinite)) a.value = row(l, n); }
      else if (a.name === "viewBox") { const l = list(); if (l.length === 4 && l.every(Number.isFinite)) a.value = l.map((q) => num(q, Math.max(n, 3))).join(" "); } else if (/transform$/i.test(a.name)) a.value = shortTransform(v, n);
      else if (PLACES.has(a.name) && /^\s*-?[\d.]+(e-?\d+)?(px)?\s*$/i.test(v)) a.value = num(parseFloat(v), share ? Math.max(n, 4) : n); else if (COLORS.has(a.name)) a.value = shortColor(v); else if (/opacity$|^offset$/.test(a.name) && /^\s*-?[\d.]+\s*$/.test(v)) a.value = num(Number(v), 3);
      else if (a.name === "style") a.value = v.split(";").map((s) => s.trim()).filter((s) => s && !/^-inkscape|^-sodipodi/.test(s)).map((s) => { const i = s.indexOf(":"), k = s.slice(0, i).trim(), w = s.slice(i + 1).trim(); return `${k}:${COLORS.has(k) ? shortColor(w) : w}`; }).join(";"); if (a.name === "style" && !a.value) el.removeAttribute("style"); if (a.name === "class" && !a.value.trim()) el.removeAttribute("class");
    }
  }
  // empty things, groups that say nothing, and the spaces between
  for (let more = true; more; ) { more = false; for (const el of all(root)) { if (!el.isConnected || el.namespaceURI !== SVG) continue; if (/^(g|defs)$/.test(el.localName) && !el.children.length && !el.id && !script) { drop(el); more = true; } else if (el.localName === "g" && !el.attributes.length && !css && !script && !/^(title|desc|animate.*|set)$/.test(el.firstElementChild?.localName ?? "") && el.parentNode.localName !== "switch") { el.replaceWith(...el.childNodes); more = true; } } }
  const spaces = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT), empty = []; while (spaces.nextNode()) { const t = spaces.currentNode; if (!t.data.trim() && !WORDS.has(t.parentNode.localName)) empty.push(t); } empty.forEach(drop);
  if (size) { root.removeAttribute("width"); root.removeAttribute("height"); }
  const s = new XMLSerializer().serializeToString(root), extra = [...s.matchAll(/ xmlns:([\w-]+)="[^"]*"/g)].filter(([, p]) => !new RegExp(`[<\\s/]${p}:`).test(s.replace(/ xmlns:[\w-]+="[^"]*"/g, ""))); return extra.reduce((t, [w]) => t.replace(w, ""), s);
}
/** How many of the pixels look different, from 0 to 1. */
async function changed(a, b) { const { width: w, height: h } = readSvg(a), k = 700 / Math.max(w, h), W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k)), [p, q] = await Promise.all([a, b].map(async (t) => (await drawSvg(t, W, H)).getContext("2d").getImageData(0, 0, W, H).data)); let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.max(Math.abs(p[i] * p[i + 3] - q[i] * q[i + 3]) / 255, Math.abs(p[i + 1] * p[i + 3] - q[i + 1] * q[i + 3]) / 255, Math.abs(p[i + 2] * p[i + 3] - q[i + 2] * q[i + 3]) / 255, Math.abs(p[i + 3] - q[i + 3])) > 24) n++; return n / (W * H); }
const percent = (n) => (n < 0.00005 ? "Looks the same" : `${(n * 100).toFixed(2)}% of it looks different`);
export const optimizeSvg = {
  kind: "files", accept: ".svg,image/svg+xml", many: true, each: true, auto: true, compare: true, title: "Open your SVG",
  fields: [
    { id: "digits", label: "Numbers after the point", type: "slider", min: 0, max: 5, default: 2, hint: "For a drawing 100 wide. Small and enlarged ones get more on their own." }, { id: "size", label: "Let it take any size", type: "switch", hint: "Leaves out width and height, so the page decides." },
    { id: "title", label: "Keep titles and descriptions", type: "switch", default: true, hint: "Screen readers read them out." }, { id: "ids", label: "Remove names nobody uses", type: "switch", default: true, hint: "Switch it off when CSS or a program elsewhere needs them." },
  ],
  async run(file, v) {
    const text = await file.text(), short = optimise(text, v), blob = new Blob([short], { type: "image/svg+xml" }); if (blob.size >= file.size) return { blob: file, name: file.name, note: "It was as small as it gets, so it stays as it was" };
    const off = await changed(text, short).catch(() => null); return { blob, name: `${baseName(file.name)}-small.svg`, note: off === null ? null : percent(off) };
  },
};

// ── Looking at one ──
const SAMPLE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180">
  <title>A boat at sunset</title>
  <rect width="240" height="180" rx="18" fill="#2a1f4f"/>
  <circle cx="120" cy="92" r="44" fill="#f6b23c"/>
  <path d="M0 112h240v50a18 18 0 0 1-18 18H18a18 18 0 0 1-18-18z" fill="#e0446f"/>
  <path d="M84 118h76l-14 20H98z" fill="#fff4e0"/>
  <path d="M118 52v58H88z" fill="#fff4e0"/>
  <path d="M124 60v50h28z" fill="#ffd9a8"/>
  <path d="M36 146h40M96 156h52M164 146h44" stroke="#fff4e0" stroke-width="5" stroke-linecap="round" opacity=".55"/>
</svg>`;
const toHex = (c) => { const x = document.createElement("canvas").getContext("2d"); x.fillStyle = "#000"; x.fillStyle = c; return /^#/.test(x.fillStyle) ? x.fillStyle : "#000000"; };
const GROUNDS = [["check", "Checked"], ["#ffffff", "White"], ["#14131a", "Dark"]];
function ViewerPage({ def, work }) {
  const { state } = work, v = state.values, set = (values) => work.set({ values }), text = state.text, [zoom, setZoom] = useState(100), [ground, setGround] = useState("check"), [error, setError] = useState(null);
  const take = async ([f]) => { setError(null); if (f.size > 8e6) { setError(new Error("large")); return; } work.set({ text: await f.text(), name: baseName(f.name) }); };
  // a file sent over from another tool
  const sent = work.files[0], { setFiles } = work; useEffect(() => { if (sent) { take([sent]); setFiles([]); } }, [sent]); // eslint-disable-line react-hooks/exhaustive-deps
  const seen = useMemo(() => { try { if (!text.trim()) return {}; const { doc, root, width, height } = readSvg(text), all = [...root.getElementsByTagName("*")]; return { width, height, box: root.getAttribute("viewBox"), count: all.length, colors: colorsIn(text), outside: [...new XMLSerializer().serializeToString(doc).matchAll(/(?:href|src)=["'](https?:[^"']+)|url\(\s*["']?(https?:[^"')]+)/g)].length, script: !!root.querySelector("script"), own: new XMLSerializer().serializeToString(doc) }; } catch (e) { return { error: e }; } }, [text]);
  const blob = useMemo(() => (seen.own ? new Blob([seen.own], { type: "image/svg+xml" }) : null), [seen.own]), url = useUrl(blob), swap = (c, to) => work.set((s) => ({ ...s, text: recolor(s.text, { [c]: to }) }));
  const make = async () => { const name = state.name || "drawing"; if (v.to === "svg") return { blob: new Blob([text], { type: "image/svg+xml" }), name: `${name}.svg`, width: Math.round(seen.width), height: Math.round(seen.height) }; const W = Math.round(asNumber(v.width)); if (!(W >= 1 && W <= 12000)) problem("Write a width from 1 to 12000."); const H = Math.max(1, Math.round((W * seen.height) / seen.width)); return { blob: await fileOf(await drawSvg(text, W, H), v.to, { back: v.to === "jpeg" ? "#ffffff" : undefined }), name: `${name}-${W}.${v.to === "jpeg" ? "jpg" : v.to}`, width: W, height: H }; };
  return (
    <Desk side={<>
      <div className="tl-panel im-open"><DropZone small accept=".svg,image/svg+xml" open={take} title="Open an SVG" note="" />
        <label className="tl-field mt-3"><span className="tl-label">Or its text</span><textarea className="tl-input tl-area im-code" data-mono spellCheck={false} value={text} onChange={(e) => work.set({ text: e.target.value })} placeholder="<svg …>" /></label>
        <div className="tl-actions"><CopyButton text={text} /><Button variant="subtle" onClick={() => work.set({ text: SAMPLE, name: "" })} icon={<FolderOpen size={16} aria-hidden />}>Example</Button></div></div>
      {seen.colors?.length > 0 && <div className="tl-panel im-set"><p className="tl-label">Its colours</p><div className="im-inks">{seen.colors.slice(0, 24).map((c, i) => <label key={i} title={c}><input type="color" aria-label={`Another colour for ${c}`} value={toHex(c)} onChange={(e) => swap(c, e.target.value)} /></label>)}</div>{seen.colors.length > 24 && <p className="tl-hint">{`The 24 it uses most, of ${seen.colors.length}.`}</p>}</div>}
    </>}>
      <div className="tl-panel im-stage">
        {(error || seen.error) && <Note kind="error">{error ? "That file is larger than 8 MB, too long to work with as text." : saying(seen.error)}</Note>}
        <div className="im-look" data-ground={ground === "check" ? "check" : undefined} style={ground === "check" ? undefined : { background: ground }} tabIndex={0} role="region" aria-label="The drawing">{url && <img src={url} alt="Your drawing" style={{ width: `${zoom}%` }} />}{!text.trim() && <p>Open an SVG or paste its text.</p>}</div>
        <div className="im-row im-look-tools"><div className="im-row" role="group" aria-label="Behind it">{GROUNDS.map(([id, name]) => <Button variant="bare" key={id} className="im-chip" aria-pressed={ground === id} onClick={() => setGround(id)}>{name}</Button>)}</div><Fields fields={[{ id: "zoom", label: "Zoom", type: "slider", min: 10, max: 800, step: 10, default: 100, unit: "%" }]} values={{ zoom }} onChange={(q) => setZoom(q.zoom)} /></div>
        {blob && <dl className="tl-stats">{[["Size", `${num(seen.width, 2)} × ${num(seen.height, 2)}`], ["Shapes and groups", seen.count], ["Colours", seen.colors.length], ["File", sizeOf(new Blob([text]).size)]].map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}</dl>}
        {seen.script && <Note>There is a program in this file. It doesn’t run here.</Note>}{seen.outside > 0 && <Note>{`It asks for ${seen.outside} ${seen.outside === 1 ? "thing" : "things"} from other websites. They are not loaded here.`}</Note>}
      </div>
      <Save ready={!!blob} make={make} deps={[text, v]} fields={def.fields} v={v} set={set} copy={v.to === "png"} waiting="Open an SVG to save it in another form." />
    </Desk>
  );
}
export const svgViewer = { kind: "page", start: { text: SAMPLE, name: "" }, titleOf: (s) => s.name || "", Page: ViewerPage, fields: [{ id: "to", label: "Save as", type: "choice", options: kinds(["svg", "SVG"], ["png", "PNG"], ["jpeg", "JPG"], ["webp", "WebP"]) }, { id: "width", label: "Width", type: "number", default: "1024", unit: "px", when: (v) => v.to !== "svg" }] };
