// A wheel with names. The winner is drawn first; the wheel only shows it.
import { useEffect, useRef, useState } from "react";
import { RotateCw, Trophy, Undo2 } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton } from "../../parts/actions";
import Fields from "../../parts/Fields";
import { below, namesIn, shuffle } from "./chance";
import { letters, plural } from "./units";
import "./text.css";

const COLORS = ["#4f7cff", "#f5a524", "#2fae72", "#e0567f", "#8b5cf6", "#16a3b8", "#ef6f3c"];
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const short = (s, n) => { const l = letters(s); return l.length > n ? `${l.slice(0, n - 1).join("")}…` : s; };

function draw(canvas, names, turn) {
  const size = canvas.clientWidth, dpr = Math.min(2, devicePixelRatio || 1);
  if (!size) return;
  if (canvas.width !== Math.round(size * dpr)) canvas.width = canvas.height = Math.round(size * dpr);
  const x = canvas.getContext("2d"), n = names.length, r = size / 2, step = (2 * Math.PI) / Math.max(1, n);
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, size, size); x.translate(r, r);
  const css = getComputedStyle(canvas), font = css.fontFamily;
  for (let i = 0; i < n; i++) {
    const a = turn + i * step;
    x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r - 6, a, a + step); x.closePath();
    x.fillStyle = COLORS[i === n - 1 && n % COLORS.length === 1 && n > 1 ? 3 : i % COLORS.length]; x.fill();
    if (n <= 90) { x.strokeStyle = "rgb(255 255 255 / 0.35)"; x.lineWidth = 1.5; x.stroke(); }
    const px = Math.min(r * 0.13, 26, r * 0.72 * step);
    if (px >= 7) {
      x.save(); x.rotate(a + step / 2); x.textAlign = "right"; x.textBaseline = "middle"; x.fillStyle = "#fff"; x.font = `650 ${px}px ${font}`;
      x.shadowColor = "rgb(0 0 0 / 0.45)"; x.shadowBlur = 3;
      let t = short(names[i], 26); while (x.measureText(t).width > r * 0.62 && letters(t).length > 2) t = short(t.replace(/…$/, ""), letters(t).length - (t.endsWith("…") ? 1 : 0) - 1 || 1);
      x.fillText(t, r - 32, 0); x.restore();
    }
  }
  x.beginPath(); x.arc(0, 0, r - 6, 0, 7); x.lineWidth = 5; x.strokeStyle = css.getPropertyValue("--text-1"); x.stroke();
  x.beginPath(); x.arc(0, 0, r * 0.13, 0, 7); x.fillStyle = css.getPropertyValue("--surface-1"); x.fill(); x.lineWidth = 4; x.stroke();
}

function Page({ def, work }) {
  const { text, values } = work.state, all = namesIn(text).slice(0, 1000), gone = work.state.gone ?? [];
  const names = values.out ? all.filter((n) => !gone.includes(n)) : all;
  const canvas = useRef(null), turn = useRef(-0.3), frame = useRef(0);
  const [won, setWon] = useState(null), [busy, setBusy] = useState(false);
  const latest = useRef(names); latest.current = names;
  const shown = names.join("\n");
  useEffect(() => {
    const paint = () => canvas.current && draw(canvas.current, latest.current, turn.current);
    paint(); document.fonts?.ready.then(paint);
    const o = new ResizeObserver(paint); o.observe(canvas.current);
    const m = new MutationObserver(paint); m.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => { o.disconnect(); m.disconnect(); };
  }, [shown]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const spin = () => {
    const list = latest.current, n = list.length;
    if (n < 2 || busy) return;
    const i = below(n), step = (2 * Math.PI) / n, inside = 0.12 + (below(1000) / 1000) * 0.76; // never right on a line
    // the pointer stands at the top; full turns are added until it looks like a spin
    let to = -Math.PI / 2 - (i + inside) * step; while (to < turn.current + 9 * Math.PI) to += 2 * Math.PI;
    const from = turn.current, t0 = performance.now(), long = calm() ? 0 : 4600;
    setWon(null); setBusy(true);
    const go = (now) => {
      const p = long ? Math.min(1, (now - t0) / long) : 1;
      turn.current = from + (to - from) * (1 - (1 - p) ** 3.6);
      if (canvas.current) draw(canvas.current, list, turn.current);
      if (p < 1) { frame.current = requestAnimationFrame(go); return; }
      turn.current %= 2 * Math.PI; setBusy(false); setWon(list[i]);
      work.set((s) => ({ ...s, log: [list[i], ...(s.log ?? [])].slice(0, 200) }));
    };
    frame.current = requestAnimationFrame(go);
  };
  const log = work.state.log ?? [];
  return (
    <div className="tl-bench tx-wheelpage" data-two>
      <div className="tl-panel">
        <div className="tx-spin">
          <canvas ref={canvas} role="img" aria-label={`A wheel with ${plural(names.length, "name")}`} onClick={spin} />
          <i aria-hidden className="tx-pointer" />
        </div>
        <div className="tx-won" role="status" data-on={won !== null || undefined}>{won !== null ? <><Trophy size={26} aria-hidden /><b>{won}</b></> : busy ? "Turning" : names.length < 2 ? "Write at least two names." : "Who will it be?"}</div>
        <div className="tl-actions justify-center">
          <Button variant="primary" size="large" disabled={busy || names.length < 2} onClick={spin} icon={<RotateCw size={17} aria-hidden />}>Turn the wheel</Button>
          {won !== null && !values.out && all.length > 2 && <Button variant="secondary" size="large" onClick={() => { work.set((s) => { const l = namesIn(s.text), i = l.indexOf(won); return { ...s, text: l.filter((_, k) => k !== i).join("\n") }; }); setWon(null); }}>Take the name out</Button>}
        </div>
      </div>
      <div className="tl-panel">
        <div>
          <div className="tl-panel-head"><label htmlFor="tx-names" className="tl-label">Names, one on each line</label><span className="tl-tools"><Button variant="subtle" onClick={() => { work.set({ text: shuffle(namesIn(text)).join("\n") }); setWon(null); }}>Shuffle</Button>{text && <Button variant="subtle" onClick={() => { work.set({ text: "", gone: [] }); setWon(null); }}>Clear</Button>}</span></div>
          <textarea id="tx-names" className="tl-input tl-area" rows={9} value={text} spellCheck={false} disabled={busy} onChange={(e) => { work.set({ text: e.target.value.slice(0, 60_000) }); setWon(null); }} />
          <p className="tl-hint mt-2">{plural(names.length, "name")} on the wheel{values.out && gone.length ? `, ${gone.length} already drawn` : ""}{namesIn(text).length > 1000 ? ". Only the first 1,000 take part" : ""}. Each has the same chance.</p>
        </div>
        <Fields fields={def.fields} values={values} onChange={(v) => work.set({ values: v, gone: [] })} />
        {values.out && <Out won={won} work={work} gone={gone} />}
        {log.length > 0 && (
          <div>
            <div className="tl-panel-head"><p className="tl-label">Drawn so far</p><span className="tl-tools"><CopyButton variant="subtle" text={[...log].reverse().join("\n")} /><Button variant="subtle" onClick={() => work.set({ log: [], gone: [] })}>Forget</Button></span></div>
            <ol className="tx-log">{log.slice(0, 12).map((n, i) => <li key={log.length - i}><b>{log.length - i}</b>{n}</li>)}</ol>
          </div>
        )}
      </div>
    </div>
  );
}
/** Who has won leaves the wheel when the next turn begins, not at once. */
function Out({ won, work, gone }) {
  const last = useRef(null);
  useEffect(() => { if (won === null && last.current !== null) { const n = last.current; last.current = null; work.set((s) => ({ ...s, gone: [...(s.gone ?? []), n] })); } else if (won !== null) last.current = won; }, [won, work]);
  return gone.length > 0 && <div><Button variant="subtle" icon={<Undo2 size={15} aria-hidden />} onClick={() => work.set({ gone: [] })}>Put everybody back</Button></div>;
}

export const nameWheel = {
  kind: "page", Page,
  start: { text: "Anna\nBen\nChloe\nDavid\nElif\nFelix\nGrace\nHugo", values: { out: false }, gone: [], log: [] },
  fields: [{ id: "out", label: "Each name only once", type: "switch", hint: "Whoever was drawn sits out the next turns." }],
  titleOf: (s) => s.text.split("\n").filter(Boolean).slice(0, 4).join(", "),
};
