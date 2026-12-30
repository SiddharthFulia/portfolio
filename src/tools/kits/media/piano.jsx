// A piano for the browser: play, record, listen again, save.
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Circle, Download, Music4, Play, Square, Trash2 } from "lucide-react";
import { Button } from "../../../components/ui";
import { notice } from "../../../lib/notice";
import { saveBlob } from "../../parts/actions";
import Fields from "../../parts/Fields";
import { saying } from "../../parts/Note";
import Keys, { useKeyCount } from "./Keys";
import { clockOf } from "./clock.js";
import { useAudio } from "./devices.js";
import { nameChord, chordName, pretty } from "./harmony.js";
import { saveSound } from "./sound.js";
import { INSTRUMENT_NAMES, bufferFor, render, startNote } from "./voices.js";
import { pianoNote } from "./synth.js";
import "./md.css";

const fields = [
  { id: "sound", label: "Sound", type: "choice", options: Object.entries(INSTRUMENT_NAMES), wide: true },
  { id: "hold", label: "Pedal", hint: "Notes ring on after the key is let go.", type: "switch" }, { id: "names", label: "Names on the keys", type: "switch", default: true },
];
// "Ode to Joy", Beethoven, 1824: [half tones over C, beats]
const TUNE = [[4, 1], [4, 1], [5, 1], [7, 1], [7, 1], [5, 1], [4, 1], [2, 1], [0, 1], [0, 1], [2, 1], [4, 1], [4, 1.5], [2, 0.5], [2, 2], [4, 1], [4, 1], [5, 1], [7, 1], [7, 1], [5, 1], [4, 1], [2, 1], [0, 1], [0, 1], [2, 1], [4, 1], [2, 1.5], [0, 0.5], [0, 2]];
const ode = () => { let t = 0; const out = []; for (const [h, b] of TUNE) { out.push({ at: t, midi: 60 + h, long: b * 0.4 }); t += b * 0.43; } for (let k = 0; k < 8; k++) out.push({ at: k * 4 * 0.43, midi: 48 + [0, 7, 0, 7, 0, 7, 0, 0][k] - (k % 2 && k < 7 ? 12 : 0), long: 1.6 }); return out.sort((a, b) => a.at - b.at); };
export const lengthOf = (notes) => Math.max(0, ...notes.map((n) => n.at + n.long));

export const onlinePiano = {
  kind: "page", start: { notes: [], base: 48 }, fields, titleOf: (s) => (s.notes.length ? `Piano, ${s.notes.length} notes` : "Piano"),
  Page({ work }) {
    const { state, set } = work, { values, notes, base } = state, audio = useAudio(), count = useKeyCount(), [on, setOn] = useState(new Set()), [mode, setMode] = useState("idle"), [time, setTime] = useState(0), [busy, setBusy] = useState(false), live = useRef(new Map()), rec = useRef(null), ringing = useRef([]), timers = useRef([]), now = useRef({});
    now.current = { values, mode };
    const light = (m, yes) => setOn((s) => { const n = new Set(s); if (yes) n.add(m); else n.delete(m); return n; });
    const down = useCallback(async (m) => {
      if (live.current.has(m)) return;
      const mine = { off: null, up: false, at: performance.now() };
      live.current.set(m, mine); light(m, true);
      const { ctx, out } = await audio(), off = startNote(ctx, out, now.current.values.sound, m);
      mine.off = off;
      if (rec.current) { rec.current.start ??= mine.at; mine.note = { at: (mine.at - rec.current.start) / 1000, midi: m, long: 0 }; rec.current.notes.push(mine.note); }
      if (mine.up) off();
    }, [audio]);
    const up = useCallback((m) => {
      const x = live.current.get(m);
      if (!x) return;
      live.current.delete(m); light(m, false); x.up = true;
      const hold = now.current.values.hold;
      if (x.note) x.note.long = Math.round(performance.now() - x.at) / 1000 + (hold ? 1.5 : 0);
      if (hold) ringing.current.push(setTimeout(() => x.off?.(), 1500)); else x.off?.();
    }, []);
    const stop = useCallback(() => {
      timers.current.forEach((t) => (typeof t === "function" ? t() : clearTimeout(t))); timers.current = [];
      if (rec.current) { const got = rec.current.notes.map((n) => ({ ...n, at: Math.round(n.at * 1000) / 1000, long: Math.max(0.05, n.long || 0.5) })); rec.current = null; if (got.length) set({ notes: got.slice(0, 5000) }); }
      setOn(new Set()); setMode("idle"); setTime(0);
    }, [set]);
    useEffect(() => () => { timers.current.forEach((t) => (typeof t === "function" ? t() : clearTimeout(t))); ringing.current.forEach(clearTimeout); }, []);
    useEffect(() => { if (mode === "idle") return undefined; const t0 = performance.now(), id = setInterval(() => setTime(mode === "record" ? (rec.current?.start ? (performance.now() - rec.current.start) / 1000 : 0) : (performance.now() - t0) / 1000), 100); return () => clearInterval(id); }, [mode]);
    // the low strings take a moment to work out, so the ones in reach are made while nothing is played
    useEffect(() => { if (!on.size) return undefined; let k = 0; const id = setInterval(async () => { if (k >= count || now.current.values.sound !== "piano") { clearInterval(id); return; } const m = base + k++; const { ctx } = await audio(); bufferFor(ctx, `p${m}`, () => pianoNote(m, ctx.sampleRate)); }, 60); return () => clearInterval(id); }, [base, count, on.size > 0]); // eslint-disable-line react-hooks/exhaustive-deps
    const play = async (list) => {
      stop(); setMode("play");
      const { ctx, out } = await audio(), t0 = ctx.currentTime + 0.1;
      list.forEach((n) => { timers.current.push(setTimeout(() => { const off = startNote(ctx, out, now.current.values.sound, n.midi, t0 + n.at); off(t0 + n.at + n.long); light(n.midi, true); timers.current.push(off, setTimeout(() => light(n.midi, false), n.long * 1000)); }, Math.max(0, n.at * 1000))); });
      timers.current.push(setTimeout(stop, (lengthOf(list) + 0.8) * 1000));
    };
    const save = async () => { setBusy(true); try { const f = await saveSound(await render(notes, values.sound), "wav", "piano"); saveBlob(f.blob, f.name); } catch (e) { notice.error(saying(e)); } setBusy(false); };
    const names = on.size > 1 ? nameChord([...on]) : [], move = (d) => set({ base: Math.max(24, Math.min(84, base + d)) });
    return (
      <div className="md-page">
        <div className="tl-panel">
          <div className="md-bar">
            <Button variant="ghost" onClick={() => move(-12)} disabled={base <= 24} icon={<ChevronLeft size={18} aria-hidden />} aria-label="One octave lower" />
            <Button variant="ghost" onClick={() => move(12)} disabled={base >= 84} icon={<ChevronRight size={18} aria-hidden />} aria-label="One octave higher" />
            <p className="md-now" role="status">{names.length ? names.slice(0, 2).map((c) => chordName(c.root, c.type) + (c.bass ? `/${pretty(c.bass)}` : "")).join(" or ") : ""}</p>
            <span className="md-bar-gap" />
            {mode === "idle" ? <>
              <Button variant="secondary" onClick={() => { stop(); rec.current = { notes: [], start: null }; setMode("record"); }} icon={<Circle size={14} fill="#e11d48" stroke="#e11d48" aria-hidden />}>Record</Button>
              {notes.length ? <Button variant="secondary" onClick={() => play(notes)} icon={<Play size={16} aria-hidden />}>Play it</Button> : <Button variant="secondary" onClick={() => play(ode())} icon={<Music4 size={16} aria-hidden />}>Play an example</Button>}
            </> : <Button variant="danger" onClick={stop} icon={<Square size={14} fill="currentColor" aria-hidden />}>Stop, {clockOf(time, 0)}</Button>}
          </div>
          <Keys from={base} count={count} on={on} onDown={down} onUp={up} names={values.names} letters={values.names && count > 13} />
          {notes.length > 0 && mode === "idle" && (
            <div className="md-bar"><p className="tl-hint flex-1">Recorded: {notes.length} notes, {clockOf(lengthOf(notes), 0)}</p><Button variant="primary" loading={busy} onClick={save} icon={<Download size={16} aria-hidden />}>Save as WAV</Button><Button variant="subtle" onClick={() => set({ notes: [] })} icon={<Trash2 size={16} aria-hidden />} aria-label="Delete the recording" /></div>
          )}
        </div>
        <div className="tl-panel"><Fields fields={fields} values={values} onChange={(v) => set({ values: v })} /><p className="tl-hint">With a keyboard, the letters in the middle row are the white keys and the row above has the black ones.</p></div>
      </div>
    );
  },
};
