// Covering what nobody should see: faces, names, numbers.
import { useRef, useState } from "react";
import { Trash2, Undo2 } from "lucide-react";
import { Button } from "../../../components/ui";
import Fields from "../../parts/Fields";
import { canvas } from "../../parts/pictures";
import Item from "./Item";
import { drawn, pixels } from "./lib";
import { boxOf, letGo, placeIn } from "./parts";
import { studio } from "./Studio";

const id = () => Math.random().toString(36).slice(2, 8);
const patch = (work, one, next) => work.set((s) => ({ ...s, areas: s.areas.map((a) => (a.id === one ? { ...a, ...next } : a)) }));
const drop = (work, one) => work.set((s) => ({ ...s, areas: s.areas.filter((a) => a.id !== one), on: null }));

function Areas({ state, work, v }) {
  const [now, setNow] = useState(null), start = useRef(null);
  const rect = ([x, y], [a, b]) => ({ x: Math.min(x, a), y: Math.min(y, b), w: Math.abs(a - x), h: Math.abs(b - y) });
  const down = (e) => { if (e.button > 0) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); start.current = placeIn(e, boxOf(e)); setNow({ ...rect(start.current, start.current) }); };
  const move = (e) => { if (!start.current) return; if (letGo(e)) up(e); else setNow(rect(start.current, placeIn(e, boxOf(e)))); };
  const up = (e) => {
    if (!start.current) return; const r = rect(start.current, placeIn(e, boxOf(e))), p = start.current; start.current = null; setNow(null);
    // a short press on nothing lets go of the chosen area, or puts one there when none is chosen
    const tap = r.w < 0.012 && r.h < 0.012; if (tap && state.on) { work.set({ on: null }); return; }
    const a = { id: id(), how: v.how, round: v.round, ...(tap ? { x: Math.min(0.84, Math.max(0, p[0] - 0.08)), y: Math.min(0.88, Math.max(0, p[1] - 0.06)), w: 0.16, h: 0.12 } : r) }; work.set((s) => ({ ...s, areas: [...s.areas, a], on: a.id }));
    const box = boxOf(e); setTimeout(() => box?.querySelector(".im-item:last-of-type .im-item-hold")?.focus({ preventScroll: true }), 40); // so that the arrow keys and Delete work at once
  };
  return (
    <>
      <div className="im-pad im-draw" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { start.current = null; setNow(null); }} />
      {now && <i aria-hidden className="im-new" data-round={v.round || undefined} style={{ left: `${now.x * 100}%`, top: `${now.y * 100}%`, width: `${now.w * 100}%`, height: `${now.h * 100}%` }} />}
      {state.areas.map((a, i) => <Item key={a.id} on={a.id === state.on} round={a.round} x={a.x + a.w / 2} y={a.y + a.h / 2} w={a.w} h={a.h} label={`Covered place ${i + 1}`} onPick={() => state.on !== a.id && work.set({ on: a.id })} onMove={(x, y) => patch(work, a.id, { x: Math.min(1 - a.w, Math.max(0, x - a.w / 2)), y: Math.min(1 - a.h, Math.max(0, y - a.h / 2)) })} onStretch={(w, h, x, y) => patch(work, a.id, { w, h, x, y })} onDelete={() => drop(work, a.id)} />)}
    </>
  );
}
const HOW = [["blur", "Blur"], ["pixels", "Pixels"], ["bar", "Solid"]];
function Set({ state, work, v, set }) {
  const one = state.areas.find((a) => a.id === state.on), all = (next) => { set({ ...v, ...next }); if (one) patch(work, one.id, next); };
  const add = () => { const n = state.areas.length, a = { id: id(), how: v.how, round: v.round, x: 0.4 + ((n * 0.05) % 0.3), y: 0.42 + ((n * 0.05) % 0.3), w: 0.2, h: 0.14 }; work.set((s) => ({ ...s, areas: [...s.areas, a], on: a.id })); };
  return (
    <>
      <Fields values={{ how: one?.how ?? v.how, round: one?.round ?? v.round }} onChange={all} fields={[{ id: "how", label: one ? "This place" : "Cover with", type: "choice", options: HOW, wide: true }, { id: "round", label: "Oval, for faces", type: "switch" }]} />
      <p className="tl-hint">{(one?.how ?? v.how) === "bar" ? "Nothing of what was there stays in the file." : "Good for faces and backgrounds. Large blurred letters or numbers can sometimes be guessed, so use Solid for passwords, card numbers and addresses."}</p>
      <div className="im-row">
        <Button variant="tonal" onClick={add}>Add a place</Button>
        {one && <Button variant="subtle" onClick={() => drop(work, one.id)} icon={<Trash2 size={16} aria-hidden />}>Remove</Button>}
        {!one && state.areas.length > 0 && <Button variant="subtle" onClick={() => work.set((s) => ({ ...s, areas: s.areas.slice(0, -1) }))} icon={<Undo2 size={16} aria-hidden />}>Take back</Button>}
      </div>
    </>
  );
}
export const blurAreas = studio({
  sample: "page", tag: "covered", many: false, Over: Areas, Controls: Set, state: (s) => s.areas,
  start: { on: null, areas: [{ id: "a", how: "blur", round: false, x: 0.33, y: 0.292, w: 0.2, h: 0.052 }, { id: "b", how: "bar", round: false, x: 0.3, y: 0.452, w: 0.25, h: 0.034 }] },
  onOpen: { on: null, areas: [] },
  said: () => "Draw a box over what should be covered.",
  fields: [{ id: "how", label: "Cover with", type: "choice", options: HOW, hidden: true }, { id: "round", label: "Oval", type: "switch", hidden: true }, { id: "size", label: "Strength of blur and pixels", type: "slider", min: 1, max: 100, default: 45 }, { id: "color", label: "Solid colour", type: "color", default: "#101014" }],
  async draw(pic, { size, color }, { state, full, signal }) {
    const W = pic.width, H = pic.height, c = canvas(W, H), x = c.getContext("2d"), long = Math.max(W, H); x.drawImage(pic, 0, 0);
    for (const a of state.areas) {
      const X = Math.floor(a.x * W), Y = Math.floor(a.y * H), w = Math.max(1, Math.ceil(a.w * W)), h = Math.max(1, Math.ceil(a.h * H)); x.save(); x.beginPath(); if (a.round) x.ellipse(X + w / 2, Y + h / 2, w / 2, h / 2, 0, 0, 7); else x.rect(X, Y, w, h); x.clip();
      if (a.how === "bar") { x.fillStyle = color; x.fillRect(X, Y, w, h); } else {
        // only what is inside is used, so nothing from outside is dragged in and all detail is really gone
        const cut = canvas(w, h), sigma = (0.004 + (size / 100) * 0.03) * long; cut.getContext("2d").drawImage(c, X, Y, w, h, 0, 0, w, h);
        if (a.how === "pixels") { const cell = Math.max(2, sigma * 1.6), nx = Math.max(1, Math.round(w / cell)), ny = Math.max(1, Math.round(h / cell)); x.imageSmoothingEnabled = false; x.drawImage(drawn(cut, nx, ny), X, Y, w, h); } else x.drawImage(await pixels(cut, [["blur", { size: (200 * sigma) / Math.max(w, h) }]], { full, signal }), X, Y);
      }
      x.restore();
    }
    return c;
  },
});
