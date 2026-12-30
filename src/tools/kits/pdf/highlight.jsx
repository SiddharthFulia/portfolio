// Marking text: the marks are real notes in the file, so every reader shows them
// and they can be taken away again.
import { useRef } from "react";
import { Highlighter, Strikethrough, Underline } from "lucide-react";
import { Button } from "../../../components/ui";
import { baseName } from "../../parts/files";
import { openPdf, savePdf } from "../../parts/pdf";
import Board, { itemsFor, newId, useItems } from "./Board";
import { wordBoxes } from "./find";
import { count, small } from "./marks";
import { frameOf, point, rgbOf } from "./paint";
import { Finder, freshOnly, useFinder, wordAt } from "./redact";

const KINDS = { Highlight: ["Marker", Highlighter], Underline: ["Underline", Underline], StrikeOut: ["Strike out", Strikethrough] };
const COLORS = [["#ffe14d", "Yellow"], ["#8df08a", "Green"], ["#8ed3ff", "Blue"], ["#ffaccf", "Pink"], ["#ff4d3d", "Red"]];

/** The words under a drag, joined to one box on each line. */
function linesIn(words, d) {
  const out = [];
  for (const w of words.filter((o) => o.x < d.x + d.w && o.x + o.w > d.x && o.y + o.h * 0.35 < d.y + d.h && o.y + o.h * 0.65 > d.y).sort((a, b) => a.base - b.base || a.x - b.x)) {
    const l = w.flat && out.find((o) => o.flat && Math.abs(o.base - w.base) < 0.4 * w.size);
    if (l) { const r = Math.max(l.x + l.w, w.x + w.w), low = Math.max(l.y + l.h, w.y + w.h); l.x = Math.min(l.x, w.x); l.y = Math.min(l.y, w.y); l.w = r - l.x; l.h = low - l.y; } else out.push({ x: w.x, y: w.y, w: w.w, h: w.h, base: w.base, flat: w.flat });
  }
  return out;
}

function Stage({ files: [file], values, set }) {
  const it = useItems([file], values, set), now = useRef(null), how = values.how ?? "Highlight", color = values.color ?? COLORS[how === "Highlight" ? 0 : 4][0];
  const finder = useFinder(file, (found) => { const fresh = freshOnly(it.items, found); if (fresh.length) it.change((l) => [...l, ...fresh.map((b, i) => ({ ...b, id: `${b.group}-${i}`, kind: how, color, grips: ["w", "e"] }))]); return fresh.length; });
  const make = async ({ page, x, y, w, h, tap, from }) => {
    const p = await finder.page(now.current.pdf, page), one = tap && wordAt(p, from), lines = tap ? (one ? [one] : []) : linesIn(wordBoxes(p), { x, y, w, h }), group = newId();
    if (tap && !one) finder.say({ text: "There is no text here that can be read, as in a scan. Drag over the place instead." });
    if (!lines.length) return tap || w < 4 || h < 4 ? null : { page, x, y, w, h, kind: how, color, group };
    return lines.map((l) => ({ page, x: l.x - 0.8, y: l.y, w: l.w + 1.6, h: l.h, kind: how, color, group, grips: ["w", "e"] }));
  };
  return (
    <Board file={file} it={it} copy={false} stay draw="box" make={make} onPage={(p) => { now.current = p; }} nameOf={(i) => KINDS[i.kind][0]} hint="Drag over the text, or tap a word."
      render={(i) => <i className="pf-mark" data-kind={i.kind} style={{ "--c": i.color }} />}
      tools={(
        <>
          {Object.entries(KINDS).map(([id, [label, Icon]]) => <Button key={id} variant="secondary" aria-pressed={how === id} data-on={how === id || undefined} onClick={() => set({ how: id })} icon={<Icon size={17} aria-hidden />}>{label}</Button>)}
          <span className="pf-inks" role="group" aria-label="Colour">{COLORS.map(([c, label]) => <Button variant="bare" key={c} aria-label={label} aria-pressed={color === c} style={{ "--c": c }} onClick={() => { set({ color: c }); if (it.chosen) it.put(it.chosen.id, { color: c }); }} />)}</span>
          <Finder finder={finder} label="Words to mark" verb="Mark all" />
        </>
      )} />
  );
}

export const highlightPdf = {
  kind: "files", saving: false, large: true, auto: small, accept: ".pdf,application/pdf", title: "Drop a PDF here", verb: "Save the PDF", Stage,
  nothing: "Mark something on the page, the new file appears here.",
  async run([file], v) {
    const items = itemsFor(file, v);
    if (!items.length) return null;
    const { PDFString } = await import("@cantoo/pdf-lib"), doc = await openPdf(file), pages = doc.getPages(), c = doc.context, groups = new Map();
    for (const i of items) { const key = `${i.page}|${i.group ?? i.id}|${i.kind}|${i.color}`; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i); }
    for (const list of groups.values()) {
      const [{ page: p, kind, color }] = list, page = pages[p];
      if (!page) continue;
      const f = frameOf(page), at = (x, y) => point(f.toPage, x, f.H - y), rgb = rgbOf(color), n = (x) => x.toFixed(3), quads = [], ops = [];
      for (const { x, y, w, h } of list) {
        const [tl, tr, bl, br] = [at(x, y), at(x + w, y), at(x, y + h), at(x + w, y + h)];
        quads.push(...tl, ...tr, ...bl, ...br);
        if (kind === "Highlight") ops.push(`${[tl, tr, br, bl].map((q, k) => `${q.map(n).join(" ")} ${k ? "l" : "m"}`).join(" ")} h f`);
        else { const low = kind === "Underline" ? 0.9 : 0.56, a = at(x, y + h * low), b = at(x + w, y + h * low); ops.push(`${n(Math.max(0.6, h * 0.06))} w ${a.map(n).join(" ")} m ${b.map(n).join(" ")} l S`); }
      }
      const xs = quads.filter((_, k) => k % 2 === 0), ys = quads.filter((_, k) => k % 2), rect = [Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) + 1, Math.max(...ys) + 1];
      const look = c.register(c.flateStream(`/G gs ${rgb.map(n).join(" ")} ${kind === "Highlight" ? "rg" : "RG"} ${ops.join(" ")}`, { Type: "XObject", Subtype: "Form", BBox: rect, Resources: { ExtGState: { G: { Type: "ExtGState", BM: kind === "Highlight" ? "Multiply" : "Normal" } } }, Group: { S: "Transparency" } }));
      page.node.addAnnot(c.register(c.obj({ Type: "Annot", Subtype: kind, Rect: rect, QuadPoints: quads, C: rgb, F: 4, M: PDFString.fromDate(new Date()), AP: { N: look } })));
    }
    return { blob: await savePdf(doc), name: `${baseName(file.name)}-marked.pdf`, note: `${groups.size} ${groups.size === 1 ? "mark" : "marks"} on ${count(new Set(items.map((i) => i.page)).size)}. They can be taken away again in any PDF program` };
  },
};
