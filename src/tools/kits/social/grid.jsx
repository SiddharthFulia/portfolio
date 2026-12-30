// The nine or more pictures of a profile next to each other, before they are posted.
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, FolderArchive, X } from "lucide-react";
import { Button } from "../../../components/ui";
import { notice } from "../../../lib/notice";
import DropZone from "../../parts/DropZone";
import Fields from "../../parts/Fields";
import Note, { saying } from "../../parts/Note";
import { canvas, decode } from "../../parts/pictures";
import { SavePicture, packZip } from "./board";
import { LOOKS, cover, example, paintBack } from "./paint";
import "./social.css";

const RATIO = { tall: [1080, 1440], square: [1080, 1080] };
const fields = [
  { id: "shape", label: "Shape in the grid", type: "choice", options: [["tall", "3:4, as on Instagram"], ["square", "Square"]], wide: true },
  { id: "gaps", label: "Thin lines between them", type: "switch", default: true },
];
/** What fills the grid until there are pictures: pieces of one scene and a few plain colours. */
function samples() {
  const s = example(), looks = ["dusk", "paper", "sea", "sun", "blush"];
  return Array.from({ length: 9 }, (_, i) => { const c = canvas(480, 640), x = c.getContext("2d"); if (i % 2) paintBack(x, 480, 640, LOOKS[looks[(i - 1) / 2]][1], i); else cover(x, s, 0, 0, 480, 640, { x: [0.05, 0, 0.55, 0, 0.9][i / 2], y: [0.5, 0, 0.62, 0, 0.75][i / 2] || 0.55, zoom: [2.4, 1, 3, 1.5, 1.9][i / 2] }); return c; });
}
const thumbs = new WeakMap();
async function thumb(file) {
  if (!thumbs.has(file)) thumbs.set(file, decode(file).then((p) => { const k = Math.min(1, 1500 / Math.min(p.width, p.height)), c = canvas(p.width * k, p.height * k); c.getContext("2d").drawImage(p, 0, 0, c.width, c.height); p.close?.(); return c; }));
  return thumbs.get(file);
}

function Tile({ pic, shape }) {
  const at = useRef(null);
  useEffect(() => { const c = at.current, [W, H] = RATIO[shape]; c.width = W / 2.25; c.height = H / 2.25; if (pic) cover(c.getContext("2d"), pic, 0, 0, c.width, c.height); }, [pic, shape]);
  return <canvas ref={at} aria-hidden />;
}

function Page({ work }) {
  const { files, state } = work, { shape, gaps } = state.values, own = files.length > 0;
  const [pics, setPics] = useState([]), [error, setError] = useState(null), [held, setHeld] = useState(null), [on, setOn] = useState(null), [busy, setBusy] = useState(false), grid = useRef(null);
  useEffect(() => {
    let here = true;
    if (!own) { setPics(samples()); return undefined; }
    Promise.allSettled(files.map(thumb)).then((l) => { if (!here) return; setPics(l.map((r) => (r.status === "fulfilled" ? r.value : null))); setError(l.find((r) => r.status === "rejected")?.reason ?? null); });
    return () => { here = false; };
  }, [files, own]);
  const move = (a, b) => { if (b < 0 || b >= files.length || a === b) return; const l = [...files], [f] = l.splice(a, 1); l.splice(b, 0, f); setPics((p) => { const q = [...p], [g] = q.splice(a, 1); q.splice(b, 0, g); return q; }); work.setFiles(l); setOn(b); };
  const under = (e) => { const n = document.elementsFromPoint(e.clientX, e.clientY).map((q) => q.closest?.("[data-tile]")).find(Boolean); return n && grid.current.contains(n) ? Number(n.dataset.tile) : null; };
  const [W, H] = RATIO[shape], total = own ? files.length : 9;
  const [whole, setWhole] = useState(null);
  useEffect(() => {
    if (!pics.length) return undefined;
    const id = setTimeout(() => { const w = 540, h = Math.round((w * H) / W), g = gaps ? 6 : 0, rows = Math.ceil(pics.length / 3), c = canvas(w * 3 + g * 2, h * rows + g * (rows - 1)), x = c.getContext("2d"); x.fillStyle = "#ffffff"; x.fillRect(0, 0, c.width, c.height); pics.forEach((p, i) => p && cover(x, p, (i % 3) * (w + g), Math.floor(i / 3) * (h + g), w, h)); setWhole(c); }, 200);
    return () => clearTimeout(id);
  }, [pics, W, H, gaps]);
  const zip = async () => { setBusy(true); try { const n = pics.length; await packZip(pics.map((p, i) => { const c = canvas(1080, 1350); if (p) cover(c.getContext("2d"), p, 0, 0, 1080, 1350); return [`${String(n - i).padStart(2, "0")}-post.png`, c]; }), "posts-in-order"); } catch (e) { notice.error(saying(e)); } setBusy(false); };
  return (
    <div className="tl-bench tx-maker" data-form>
      <div className="tl-panel">
        <DropZone small many accept="image/*" title={own ? "Add more" : "Your next pictures"} note={own ? "New ones go to the top, as on a profile." : "Drop several at once. Until then you see an example."} open={(f) => { work.setFiles([...f, ...files].slice(0, 60)); setOn(null); }} />
        {error && <Note kind="error">{saying(error)}</Note>}
        <Fields fields={fields} values={state.values} onChange={(values) => work.set({ values })} />
        <p className="tl-hint">The numbers say in which order to post: number 1 first, so that the last one ends up at the top left.</p>
        {own && <div className="tl-actions"><Button variant="secondary" loading={busy} disabled={busy} onClick={zip} icon={<FolderArchive size={16} aria-hidden />}>All as 4:5, in this order</Button><Button variant="subtle" onClick={() => { work.setFiles([]); setOn(null); }}>Remove all</Button></div>}
      </div>
      <div className="tl-panel tx-stage">
        <div className="tx-profile" aria-hidden><i /><span><b /><b /><b /></span></div>
        <ul ref={grid} className="tx-feed" data-gaps={gaps || undefined} style={{ "--shape": `${W} / ${H}` }}>
          {pics.map((p, i) => (
            <li key={i} data-tile={i} data-held={held === i || undefined}>
              <Button variant="bare" disabled={!own} aria-label={`Post ${total - i}${own ? `, ${files[i]?.name}. Arrow keys move it.` : ", an example"}`} aria-pressed={on === i}
                onClick={() => setOn(on === i ? null : i)}
                onKeyDown={(e) => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[e.key]; if (d) { e.preventDefault(); const to = i + d; if (to >= 0 && to < files.length) { move(i, to); requestAnimationFrame(() => grid.current.querySelector(`[data-tile="${to}"] button`)?.focus()); } } }}
                onPointerDown={(e) => { if (!own || e.button) return; e.currentTarget.setPointerCapture(e.pointerId); setHeld(i); }}
                onPointerMove={(e) => { if (held === null) return; const to = under(e); if (to !== null && to !== held) { move(held, to); setHeld(to); } }}
                onPointerUp={() => setHeld(null)} onPointerCancel={() => setHeld(null)}>
                <Tile pic={p} shape={shape} /><b>{total - i}</b>
              </Button>
            </li>
          ))}
        </ul>
        {own && on !== null && files[on] && (
          <div className="tx-pages"><Button variant="secondary" aria-label="One place to the front" disabled={!on} onClick={() => move(on, on - 1)} icon={<ArrowLeft size={18} aria-hidden />} /><span>{files[on].name}</span><Button variant="secondary" aria-label="One place back" disabled={on === files.length - 1} onClick={() => move(on, on + 1)} icon={<ArrowRight size={18} aria-hidden />} /><Button variant="ghost" onClick={() => { work.setFiles(files.filter((_, i) => i !== on)); setOn(null); }} icon={<X size={16} aria-hidden />}>Remove</Button></div>
        )}
        <p className="tl-hint tx-center-text">{own ? "Drag a picture to another place, or choose it and use the arrows." : "An example, until you add your own pictures."}</p>
        <div className="tl-actions tx-center"><SavePicture of={whole} name="grid" jpgFirst /></div>
      </div>
    </div>
  );
}
export const gridPlanner = { kind: "page", many: true, start: { values: { shape: "tall", gaps: true } }, Page, titleOf: (_, f) => (f.length ? `${f.length} pictures` : "") };
