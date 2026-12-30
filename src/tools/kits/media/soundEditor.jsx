// The sound editor: open, mark a part, change it, listen, save.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AudioLines, ChevronsLeftRight, Copy, Crop, Download, Maximize2, Play, Redo2, Repeat, Rewind, Scissors, Square, Undo2, Volume2, VolumeOff, ZoomIn, ZoomOut } from "lucide-react";
import { Button, Slider } from "../../../components/ui";
import { notice } from "../../../lib/notice";
import { saveBlob } from "../../parts/actions";
import DropZone from "../../parts/DropZone";
import Fields from "../../parts/Fields";
import { baseName } from "../../parts/files.js";
import Note, { saying } from "../../parts/Note";
import { clockOf, lasting, secondsIn } from "./clock.js";
import { SAVE_AS, SOUND, bufferOf, canSaveSmall, openSound, saveSound } from "./sound.js";
import { STEPS, doStep, pyramid, sampleSound } from "./soundEdit.js";
import Waves from "./Waves";
import { peakOf, toDb, wavOf } from "./wave.js";
import "./md.css";

const START = { steps: [], undone: [], db: 3, loop: false, values: { as: "wav" }, file: "" };
const idOf = (f) => (f ? `${f.name}|${f.size}` : "");

/** Plays a part, once or round and round, and moves a line over the waves. */
function useSpeaker(sound, view, head, setView) {
  const long = sound.chs[0].length / sound.rate, now = useRef({}), looking = useRef(view), [playing, setPlaying] = useState(false);
  looking.current = view;
  const stop = useCallback(() => { const s = now.current; cancelAnimationFrame(s.raf); if (s.src) { s.src.onended = null; try { s.src.stop(); } catch { /* it has not started */ } } now.current = { ctx: s.ctx }; if (head.current) head.current.hidden = true; setPlaying(false); }, [head]);
  useEffect(() => () => { stop(); now.current.ctx?.close(); now.current = {}; }, [stop]);
  useEffect(() => stop, [sound, stop]);
  const play = async (a, b, loop) => {
    stop();
    const s = now.current;
    s.ctx ??= new AudioContext();
    await s.ctx.resume();
    const src = s.ctx.createBufferSource();
    src.buffer = bufferOf(s.ctx, sound, Math.round(a * sound.rate), Math.round(b * sound.rate)); src.loop = loop; src.connect(s.ctx.destination);
    const t0 = s.ctx.currentTime + 0.02;
    src.start(t0); src.onended = stop; s.src = src; setPlaying(true);
    let last = null; // the waves go along with the line, unless somebody looks elsewhere
    const tick = () => { let t = Math.max(0, s.ctx.currentTime - t0); if (loop) t %= b - a; const at = a + Math.min(t, b - a), [v0, v1] = looking.current, el = head.current, sees = at >= v0 && at <= v1;
      if (!sees && (last === null || (last >= v0 && last <= v1))) { const span = v1 - v0, from = Math.max(0, Math.min(long - span, at - span * 0.04)); looking.current = [from, from + span]; setView([from, from + span]); }
      last = at;
      if (el) { el.hidden = at < v0 || at > v1; el.style.left = `${(100 * (at - v0)) / (v1 - v0)}%`; } s.raf = requestAnimationFrame(tick); };
    tick();
  };
  return [playing, play, stop];
}

function Bench({ first, work, file }) {
  const { state, set } = work, { steps } = state;
  const cache = useRef([]), head = useRef(null);
  // each step is worked out once; undoing goes back to a sound that is still there
  const sound = useMemo(() => {
    const c = cache.current;
    let k = 0;
    while (k < c.length && k < steps.length && c[k].step === steps[k]) k += 1;
    c.length = k;
    while (k > 0 && !c[k - 1].sound) k -= 1;
    let s = k ? c[k - 1].sound : first;
    for (; k < steps.length; k++) { s = doStep(s, steps[k]); c[k] = { step: steps[k], sound: s }; }
    const most = Math.max(2, Math.floor(4e7 / s.chs[0].length)); // of long sounds only the last ones are kept
    c.forEach((x, i) => { if (i < c.length - most) x.sound = null; });
    return s;
  }, [first, steps]);
  const pyr = useMemo(() => pyramid(sound.chs), [sound]), long = sound.chs[0].length / sound.rate, peak = useMemo(() => peakOf(sound.chs), [sound]);
  const [view, setView] = useState([0, long]), [mark, setMark] = useState([0, long]), [cursor, setCursor] = useState(0), [small, setSmall] = useState(false), [busy, setBusy] = useState(null);
  const all = mark[0] <= 0.0005 && mark[1] >= long - 0.0005, none = mark[1] - mark[0] < 0.0005;
  const [playing, play, stop] = useSpeaker(sound, view, head, setView);
  useEffect(() => { canSaveSmall().then(setSmall); }, []);
  const before = useRef(long);
  useEffect(() => { // after a step that made it shorter or longer
    const was = before.current;
    before.current = long;
    if (was === long) return;
    setMark([0, long]); setCursor((c) => Math.min(c, long));
    setView(([a, b]) => { if (b - a >= was * 0.999) return [0, long]; const span = Math.min(b - a, long), from = Math.max(0, Math.min(a, long - span)); return [from, from + span]; });
  }, [long]);

  const step = (what, more = {}) => {
    const s = { do: what, a: mark[0], b: mark[1], ...more };
    if (what === "in" && all) s.b = Math.min(2, long / 3);
    if (what === "out" && all) s.a = long - Math.min(2, long / 3);
    if (what === "cut") setCursor(mark[0]);
    set((x) => ({ ...x, steps: [...x.steps, s].slice(-200), undone: [] }));
  };
  const undo = () => set((x) => (x.steps.length ? { ...x, steps: x.steps.slice(0, -1), undone: [x.steps.at(-1), ...x.undone] } : x));
  const redo = () => set((x) => (x.undone.length ? { ...x, steps: [...x.steps, x.undone[0]], undone: x.undone.slice(1) } : x));
  const listen = () => { if (playing) { stop(); return; } if (!all && !none) play(mark[0], mark[1], state.loop); else { const a = cursor > long - 0.05 ? 0 : cursor; play(a, long, state.loop); } };
  const key = (e) => {
    if (e.target.closest("input, textarea")) return;
    const k = e.key.toLowerCase();
    if (k === " " && !e.target.closest("button:not([role=slider])")) { e.preventDefault(); listen(); } else if ((k === "delete" || k === "backspace") && !all && !none) { e.preventDefault(); step("cut"); } else if ((e.ctrlKey || e.metaKey) && k === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); } else if ((e.ctrlKey || e.metaKey) && k === "y") { e.preventDefault(); redo(); } else if ((e.ctrlKey || e.metaKey) && k === "a") { e.preventDefault(); setMark([0, long]); }
  };
  const save = async (part) => {
    setBusy(part ? "part" : "all");
    try { const s = part ? doStep(sound, { do: "keep", a: mark[0], b: mark[1] }) : sound, f = await saveSound(s, small ? state.values.as : "wav", `${baseName(file.name)}-${part ? "part" : "edited"}`); saveBlob(f.blob, f.name); } catch (e) { if (e?.name !== "Problem") console.error(e); notice.error(saying(e)); }
    setBusy(null);
  };
  const zoom = (k) => { const span = Math.max(Math.min(0.01, long), Math.min(long, (view[1] - view[0]) * k)), mid = !all && !none && k < 1 ? (mark[0] + mark[1]) / 2 : (view[0] + view[1]) / 2, a = Math.max(0, Math.min(long - span, mid - span / 2)); setView([a, a + span]); };
  const tools = [["keep", Crop, "Keep only this", all || none], ["cut", Scissors, "Cut out", all || none], ["quiet", VolumeOff, "Silence", none], ["in", AudioLines, "Fade in", none], ["out", AudioLines, "Fade out", none], ["back", Rewind, "Reverse", none], ["twice", Copy, "Repeat", none]];
  return (
    <div className="md-editor" onKeyDown={key}>
      <div className="tl-panel md-editor-top">
        <div className="md-bar">
          <Button variant="primary" className="!min-h-[48px] !px-5" onClick={listen} icon={playing ? <Square size={16} aria-hidden /> : <Play size={16} aria-hidden />}>{playing ? "Stop" : all || none ? "Play" : "Play the part"}</Button>
          <Button variant={state.loop ? "accent" : "secondary"} aria-pressed={state.loop} onClick={() => { set((x) => ({ ...x, loop: !x.loop })); stop(); }} icon={<Repeat size={16} aria-hidden />}>Loop</Button>
          <span className="md-bar-gap" />
          <Button variant="ghost" onClick={undo} disabled={!steps.length} icon={<Undo2 size={17} aria-hidden />} aria-label={steps.length ? `Undo: ${STEPS[steps.at(-1).do]}` : "Undo"} />
          <Button variant="ghost" onClick={redo} disabled={!state.undone.length} icon={<Redo2 size={17} aria-hidden />} aria-label="Redo" />
          <Button variant="ghost" onClick={() => zoom(0.5)} icon={<ZoomIn size={17} aria-hidden />} aria-label="Zoom in" />
          <Button variant="ghost" onClick={() => zoom(2)} disabled={view[1] - view[0] >= long * 0.999} icon={<ZoomOut size={17} aria-hidden />} aria-label="Zoom out" />
          <Button variant="ghost" onClick={() => setView(all || none || view[1] - view[0] < (mark[1] - mark[0]) * 1.2 ? [0, long] : [mark[0], mark[1]])} icon={<Maximize2 size={16} aria-hidden />} aria-label={all || none ? "Show everything" : "Zoom to the part"} />
        </div>
        <Waves sound={sound} pyr={pyr} view={view} setView={setView} mark={mark} setMark={setMark} cursor={cursor} setCursor={(t) => { setCursor(t); setMark([0, long]); if (playing) play(t, long, state.loop); }} head={head} />
        <div className="md-bar md-times">
          <TimeField label="Start" value={mark[0]} most={long} onChange={(t) => setMark([Math.min(t, mark[1]), mark[1]])} />
          <TimeField label="End" value={mark[1]} most={long} onChange={(t) => setMark([mark[0], Math.max(t, mark[0])])} />
          <p className="tl-hint" role="status">{all ? <>All of it is marked: <b>{lasting(long)}</b>. Drag over the waves to mark a part.</> : <><b>{lasting(mark[1] - mark[0])}</b> marked of {lasting(long)}</>}</p>
          {!all && <Button variant="subtle" onClick={() => setMark([0, long])} icon={<ChevronsLeftRight size={16} aria-hidden />}>Mark all</Button>}
        </div>
      </div>
      <div className="tl-panel md-steps">
        <div className="md-bar">{tools.map(([what, Icon, label, off]) => <Button key={what} variant="secondary" disabled={off} onClick={() => step(what)} icon={<Icon size={16} aria-hidden style={what === "in" ? { transform: "scaleX(-1)" } : undefined} />}>{label}</Button>)}{sound.chs.length > 1 && <Button variant="secondary" onClick={() => step("mono")}>Mono</Button>}</div>
        <div className="md-gain">
          <div className="tl-field"><p className="tl-label">Volume of the part<b>{state.db > 0 ? "+" : ""}{state.db} dB</b></p><Slider min={-24} max={24} step={0.5} value={state.db} onChange={(v) => set((x) => ({ ...x, db: v }))} aria-label="Volume of the part" /></div>
          <Button variant="secondary" disabled={!state.db || none} onClick={() => step("gain", { db: state.db })} icon={<Volume2 size={16} aria-hidden />}>Apply</Button>
          <Button variant="secondary" onClick={() => step("full", { a: 0, b: long })}>As loud as it goes</Button>
        </div>
        {peak > 1 && <Note>{`At its loudest it is ${toDb(peak).toFixed(1)} dB over the top and would crackle. Press "As loud as it goes" to bring it back.`}</Note>}
      </div>
      <div className="tl-panel md-save">
        {small && <Fields fields={[SAVE_AS]} values={state.values} onChange={(v) => set((x) => ({ ...x, values: v }))} />}
        <div className="tl-actions">
          <Button variant="primary" className="!min-h-[48px] !px-5" loading={busy === "all"} onClick={() => save(false)} icon={<Download size={17} aria-hidden />}>Save the sound</Button>
          {!all && !none && <Button variant="secondary" loading={busy === "part"} onClick={() => save(true)} icon={<Download size={17} aria-hidden />}>Save only the part</Button>}
        </div>
        <p className="tl-hint">{file.name}, {sound.rate.toLocaleString("en-US")} Hz, {sound.chs.length === 1 ? "mono" : "stereo"}. On a keyboard: space plays, Delete cuts the part out, Ctrl and Z goes back. Hold Ctrl and turn the wheel to zoom.</p>
      </div>
    </div>
  );
}

function TimeField({ label, value, most, onChange }) {
  const [text, setText] = useState(null);
  const done = () => { if (text === null) return; const t = secondsIn(text); if (Number.isFinite(t)) onChange(Math.max(0, Math.min(most, t))); else notice.info("Write a time like 1:30 or 90."); setText(null); };
  return <label className="md-time"><span>{label}</span><input className="tl-input" inputMode="decimal" value={text ?? clockOf(value, 2, true)} onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") setText(null); }} /></label>;
}

export const soundEditor = {
  kind: "page", start: START, titleOf: (s, files) => files[0]?.name,
  Page({ work }) {
    const file = work.files[0], [got, setGot] = useState({});
    useEffect(() => {
      if (!file) { setGot({}); return undefined; }
      let here = true;
      setGot({ file, loading: true });
      openSound(file).then((s) => here && setGot({ file, sound: { rate: s.rate, chs: s.chs.slice(0, 2) } }), (e) => here && setGot({ file, error: e }));
      return () => { here = false; };
    }, [file]);
    const { set, state } = work;
    // the steps belong to one file: another one starts without them
    const own = !file || state.file === idOf(file);
    useEffect(() => { if (!own) set((x) => ({ ...START, values: x.values, file: idOf(file) })); }, [own, file, set]);
    const example = () => { const s = sampleSound(); work.setFiles([new File([wavOf(s.chs, s.rate)], "example.wav", { type: "audio/wav" })]); };
    if (!file) return (
      <div className="tl-panel mt-4">
        <DropZone accept={SOUND} open={(l) => work.setFiles(l)} title="Drop a sound here" note="MP3, WAV, M4A, OGG, FLAC, or a film with sound" />
        {work.lostFiles && <Note className="mt-4">The file was too large to keep, so open it once more.</Note>}
        <div className="tl-actions mt-4 justify-center"><Button variant="secondary" onClick={example} icon={<AudioLines size={17} aria-hidden />}>Try it with an example</Button></div>
      </div>
    );
    return (
      <div className="md-page">
        {got.error && <div className="tl-panel"><Note kind="error">{saying(got.error)}</Note></div>}
        {got.loading && <div className="tl-panel md-opening" role="status">Opening the sound</div>}
        {got.sound && own && got.file === file && <Bench key={idOf(file)} first={got.sound} work={work} file={file} />}
        <DropZone small accept={SOUND} open={(l) => work.setFiles(l)} title="Another file" note="" />
      </div>
    );
  },
};
