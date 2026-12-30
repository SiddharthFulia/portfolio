// A sound board: own sounds and nine that are built in.
import { useCallback, useEffect, useRef, useState } from "react";
import { Repeat, Square, Trash2, Volume2 } from "lucide-react";
import { Button, Slider } from "../../../components/ui";
import DropZone from "../../parts/DropZone";
import { baseName } from "../../parts/files.js";
import Note, { saying } from "../../parts/Note";
import { useAudio } from "./devices.js";
import { SOUND, openSound } from "./sound.js";
import { EFFECT_NAMES, effect } from "./synth.js";
import { bufferFor } from "./voices.js";
import "./md.css";

const CODES = "1234567890".split(""), HUES = ["--cat-ai", "--cat-game", "--cat-tool", "--cat-sim", "--rose", "--cat-eng"], idOf = (f) => `${f.name}|${f.size}`;
export const soundBoard = {
  kind: "page", start: { volume: 80, loops: {}, names: {}, hidden: {}, cut: false }, titleOf: (s, files) => (files.length ? `Sound board, ${files.length} of my own` : "Sound board"),
  Page({ work }) {
    const { state, set, files, setFiles } = work, audio = useAudio(), playing = useRef(new Map()), [on, setOn] = useState({}), [error, setError] = useState(null), [edit, setEdit] = useState(false), opened = useRef(new Map()), hits = useRef(0), master = useRef(null);
    const pads = [...files.map((f) => ({ id: idOf(f), name: state.names[idOf(f)] ?? baseName(f.name), file: f })), ...Object.entries(EFFECT_NAMES).filter(([k]) => !state.hidden[k]).map(([k, name]) => ({ id: k, name }))];
    const halt = useCallback((id) => { const p = playing.current.get(id); if (!p) return; playing.current.delete(id); p.src.onended = null; p.gain.gain.setTargetAtTime(0, p.ctx.currentTime, 0.015); try { p.src.stop(p.ctx.currentTime + 0.1); } catch { /* it has ended */ } setOn((o) => ({ ...o, [id]: null })); }, []);
    const all = useCallback(() => [...playing.current.keys()].forEach(halt), [halt]);
    useEffect(() => all, [all]);
    useEffect(() => { master.current?.gain.setTargetAtTime((state.volume / 100) ** 2, master.current.context.currentTime, 0.03); }, [state.volume]);
    const hit = async (pad) => {
      if (playing.current.has(pad.id) && state.loops[pad.id]) { halt(pad.id); return; }
      if (state.cut) all(); else halt(pad.id);
      try {
        const { ctx, out } = await audio();
        if (!master.current) { master.current = ctx.createGain(); master.current.gain.value = (state.volume / 100) ** 2; master.current.connect(out); }
        let buffer;
        if (pad.file) { if (!opened.current.has(pad.id)) opened.current.set(pad.id, openSound(pad.file)); const s = await opened.current.get(pad.id); const key = `f${pad.id}`; buffer = opened.current.get(key); if (!buffer) { buffer = ctx.createBuffer(s.chs.length, s.chs[0].length, s.rate); s.chs.forEach((c, i) => buffer.copyToChannel(c, i)); opened.current.set(key, buffer); } } else buffer = bufferFor(ctx, `e${pad.id}`, () => effect(pad.id, ctx.sampleRate));
        const src = ctx.createBufferSource(), gain = ctx.createGain(); src.buffer = buffer; src.loop = !!state.loops[pad.id]; src.connect(gain).connect(master.current); src.start(); src.onended = () => { if (playing.current.get(pad.id)?.src === src) { playing.current.delete(pad.id); setOn((o) => ({ ...o, [pad.id]: null })); } };
        playing.current.set(pad.id, { ctx, src, gain }); setOn((o) => ({ ...o, [pad.id]: { long: src.loop ? 0 : buffer.duration, n: ++hits.current } })); setError(null);
      } catch (e) { opened.current.delete(pad.id); setError(saying(e)); }
    };
    const now = useRef(); now.current = { pads, hit };
    useEffect(() => { const key = (e) => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest("input:not([type=range]), textarea, select")) return; if (e.key === "Escape") { all(); return; } const p = now.current.pads[CODES.indexOf(e.key)]; if (p) { e.preventDefault(); now.current.hit(p); } }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }, [all]);
    const add = (l) => { const have = new Set(files.map(idOf)); setFiles([...files, ...l.filter((f) => !have.has(idOf(f)))].slice(0, 60)); };
    return (
      <div className="md-page">
        <div className="tl-panel">
          <div className="md-board">
            {pads.map((p, i) => (
              <div key={p.id} className="md-pad" data-on={on[p.id] ? "" : undefined} style={{ "--pad": `var(${HUES[i % HUES.length]})` }}>
                <Button variant="bare" className="md-pad-hit" onClick={() => hit(p)}><b>{p.name}</b>{CODES[i] && <kbd>{CODES[i]}</kbd>}{on[p.id]?.long > 0 && <i key={on[p.id].n} style={{ animationDuration: `${on[p.id].long}s` }} aria-hidden />}</Button>
                {edit && <div className="md-pad-edit"><Button variant={state.loops[p.id] ? "accent" : "ghost"} aria-pressed={!!state.loops[p.id]} aria-label={`Repeat ${p.name}`} onClick={() => { halt(p.id); set({ loops: { ...state.loops, [p.id]: !state.loops[p.id] } }); }} icon={<Repeat size={16} aria-hidden />} /><Button variant="ghost" aria-label={`Remove ${p.name}`} onClick={() => { halt(p.id); if (p.file) setFiles(files.filter((f) => f !== p.file)); else set({ hidden: { ...state.hidden, [p.id]: true } }); }} icon={<Trash2 size={16} aria-hidden />} />{p.file && <input className="tl-input" aria-label={`Name of ${p.name}`} value={p.name} onChange={(e) => set({ names: { ...state.names, [p.id]: e.target.value } })} />}</div>}
              </div>
            ))}
          </div>
          {error && <Note kind="error">{error}</Note>}
          <div className="md-bar">
            <Button variant="danger" onClick={all} disabled={!Object.values(on).some(Boolean)} icon={<Square size={14} fill="currentColor" aria-hidden />}>Stop all</Button>
            <Button variant={edit ? "accent" : "secondary"} aria-pressed={edit} onClick={() => setEdit((e) => !e)}>{edit ? "Done" : "Change the board"}</Button>
            <Button variant={state.cut ? "accent" : "ghost"} aria-pressed={state.cut} onClick={() => set({ cut: !state.cut })}>Only one at a time</Button>
            {edit && Object.values(state.hidden).some(Boolean) && <Button variant="ghost" onClick={() => set({ hidden: {} })}>Bring the built-in ones back</Button>}
            <div className="md-volume"><Volume2 size={17} aria-hidden /><Slider min={0} max={100} value={state.volume} onChange={(v) => set({ volume: v })} aria-label="Volume" /></div>
          </div>
          <p className="tl-hint">The keys 1 to 9 and 0 play the first ten, Escape stops everything.</p>
        </div>
        <DropZone many small={files.length > 0} accept={SOUND} open={add} title="Drop your own sounds here" note="They stay in this browser and get the first keys." />
        {work.tooBig && <Note>Together your sounds are too large to be kept. They work now, but have to be opened again next time.</Note>}
      </div>
    );
  },
};
