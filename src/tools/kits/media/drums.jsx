// A drum machine with sixteen steps.
import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Eraser, Play, Square, Volume2, VolumeX } from "lucide-react";
import { Button } from "../../../components/ui";
import { saveBlob } from "../../parts/actions";
import Fields from "../../parts/Fields";
import { playDrum } from "./voices.js";
import { useAudio } from "./devices.js";
import { DRUMS, beat } from "./synth.js";
import { wavOf } from "./wave.js";
import "./md.css";

const NONE = "................", kinds = Object.keys(DRUMS);
// X is a loud hit, x a soft one
export const BEATS = {
  rock: ["Rock", 112, 0, { kick: "X.......X.X.....", snare: "....X.......X...", hat: "X.x.X.x.X.x.X.x." }], house: ["House", 124, 0, { kick: "X...X...X...X...", clap: "....X.......X...", open: "..x...x...x...x.", hat: "x.x.x.x.x.x.x.x." }],
  hiphop: ["Hip-hop", 88, 34, { kick: "X..x..x...X.....", snare: "....X.......X...", hat: "X.x.X.x.X.x.X.xx" }], funk: ["Funk", 102, 12, { kick: "X.x...x...X..x..", snare: "....X..x.x..X..x", hat: "XxxxXxxxXxxxXx..", open: "..............X." }],
  bossa: ["Bossa nova", 126, 0, { kick: "X..xX..xX..xX..x", bell: "X..X..X...X..X..", shaker: "XxxxXxxxXxxxXxxx" }], trap: ["Trap", 140, 0, { kick: "X.....x...X.....", clap: "........X.......", hat: "X.X.X.XxX.X.XxXx", tom: "..............x." }],
};
const rowsOf = (r) => Object.fromEntries(kinds.map((k) => [k, r[k] ?? NONE])), START = { name: "rock", swing: 0, rows: rowsOf(BEATS.rock[3]), quiet: {} };
const fields = [{ id: "bpm", label: "Tempo", type: "slider", min: 50, max: 200, unit: " BPM", default: 112 }, { id: "swing", label: "Swing", type: "slider", min: 0, max: 60, unit: "%", default: 0 }, { id: "bars", label: "Bars in the file", type: "choice", options: [["1", "1"], ["4", "4"], ["16", "16"]], default: "4" }];
export const audible = (state) => ({ bpm: state.values.bpm, swing: state.values.swing, rows: Object.fromEntries(Object.entries(state.rows).filter(([k]) => !state.quiet[k])) });

export const drumMachine = {
  kind: "page", start: START, fields, titleOf: (s) => `${BEATS[s.name]?.[0] ?? "My beat"}, ${s.values?.bpm ?? 112} BPM`,
  Page({ work }) {
    const { state, set } = work, audio = useAudio(), [at, setAt] = useState(-1), [playing, setPlaying] = useState(false), [page, setPage] = useState(0), box = useRef(null), now = useRef(state), clock = useRef(null);
    now.current = state;
    const stop = useCallback(() => { clearInterval(clock.current?.id); cancelAnimationFrame(clock.current?.raf); clock.current?.src.forEach((s) => { try { s.stop(); } catch { /* not started */ } }); clock.current = null; setPlaying(false); setAt(-1); }, []);
    useEffect(() => stop, [stop]);
    const go = async () => { // a short look ahead keeps the time exact, whatever the page does
      const { ctx, out } = await audio(), c = clock.current = { step: 0, next: ctx.currentTime + 0.08, seen: [], src: new Set(), id: 0, raf: 0 };
      const fill = () => {
        while (c.next < ctx.currentTime + 0.14) {
          const s = now.current, len = 60 / s.values.bpm / 4, t = c.next + (c.step % 2 ? (s.values.swing / 100) * len : 0);
          for (const k of kinds) { const hit = s.rows[k][c.step]; if (hit !== "." && !s.quiet[k]) { const x = playDrum(ctx, out, k, t, hit === "X" ? 0.8 : 0.5); c.src.add(x); x.onended = () => c.src.delete(x); } }
          c.seen.push([t, c.step]); c.step = (c.step + 1) % 16; c.next += len;
        }
      };
      const look = () => { let k = -1; while (c.seen.length && c.seen[0][0] <= ctx.currentTime) k = c.seen.shift()[1]; if (k >= 0) { setAt(k); setPage(k < 8 ? 0 : 1); } c.raf = requestAnimationFrame(look); };
      setPlaying(true); fill(); c.id = setInterval(fill, 40); look();
    };
    const toggle = async (k, i) => { const line = state.rows[k], next = { ".": "X", X: "x", x: "." }[line[i]]; set((s) => ({ ...s, name: "", rows: { ...s.rows, [k]: s.rows[k].slice(0, i) + next + s.rows[k].slice(i + 1) } })); if (next !== "." && !playing) { const { ctx, out } = await audio(); playDrum(ctx, out, k, 0, next === "X" ? 0.8 : 0.5); } };
    const mute = async (k) => { const off = !state.quiet[k]; set((s) => ({ ...s, quiet: { ...s.quiet, [k]: off } })); if (!off && !playing) { const { ctx, out } = await audio(); playDrum(ctx, out, k, 0, 0.8); } };
    const load = (name) => { const [, bpm, swing, rows] = BEATS[name]; set((s) => ({ ...s, name, rows: rowsOf(rows), quiet: {}, values: { ...s.values, bpm, swing } })); };
    const save = () => saveBlob(new Blob([wavOf([beat(audible(state), Number(state.values.bars))], 44100)], { type: "audio/wav" }), `beat-${state.values.bpm}bpm.wav`);
    const walk = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -16, ArrowDown: 16 }[e.key]; if (!d) return; const l = [...box.current.querySelectorAll(".md-step")], to = l[l.indexOf(document.activeElement) + d]; if (to) { e.preventDefault(); if (to.offsetParent === null) setPage((p) => 1 - p); requestAnimationFrame(() => to.focus()); } };
    useEffect(() => { const key = (e) => { if (e.code !== "Space" || e.target.closest("input, textarea, button, a, select")) return; e.preventDefault(); if (clock.current) stop(); else go(); }; window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key); }); // eslint-disable-line react-hooks/exhaustive-deps
    return (
      <div className="md-page">
        <div className="tl-panel">
          <div className="md-bar">
            <Button variant="primary" className="!min-h-[48px] !px-5" onClick={playing ? stop : go} icon={playing ? <Square size={16} aria-hidden /> : <Play size={16} aria-hidden />}>{playing ? "Stop" : "Play"}</Button>
            <select className="tl-input tl-select md-pick" aria-label="Start from a beat" value={state.name} onChange={(e) => load(e.target.value)}><option value="" disabled>My beat</option>{Object.entries(BEATS).map(([k, b]) => <option key={k} value={k}>{b[0]}</option>)}</select>
            <span className="md-bar-gap" />
            <Button variant="ghost" onClick={() => set({ rows: rowsOf({}), name: "" })} icon={<Eraser size={16} aria-hidden />}>Clear</Button>
          </div>
          <div className="md-pages" role="radiogroup" aria-label="Steps shown">{["Steps 1 to 8", "Steps 9 to 16"].map((l, i) => <Button variant="bare" key={l} role="radio" aria-checked={page === i} data-on={(at >= 0 && (at >> 3) === i) || undefined} onClick={() => setPage(i)}>{l}</Button>)}</div>
          <div ref={box} className="md-drums" data-page={page} onKeyDown={walk}>
            {kinds.map((k, row) => (
              <div key={k} className="md-row" data-quiet={state.quiet[k] || undefined} role="group" aria-label={DRUMS[k]}>
                <Button variant="bare" className="md-drum" aria-pressed={!state.quiet[k]} onClick={() => mute(k)}>{state.quiet[k] ? <VolumeX size={14} aria-hidden /> : <Volume2 size={14} aria-hidden />}{DRUMS[k]}</Button>
                {[...state.rows[k]].map((c, i) => <Button variant="bare" key={i} className="md-step" data-hit={c === "." ? undefined : c === "X" ? "2" : "1"} data-now={i === at || undefined} data-beat={i % 4 === 0 || undefined} data-half={i >> 3} tabIndex={row === 0 && i === 0 ? 0 : -1} aria-label={`${DRUMS[k]}, step ${i + 1}: ${c === "." ? "off" : c === "X" ? "loud" : "soft"}`} onClick={() => toggle(k, i)} />)}
              </div>
            ))}
          </div>
          <p className="tl-hint">Press a step once for a loud hit, twice for a soft one, three times for none. The name of a drum switches it off and on.</p>
        </div>
        <div className="tl-panel">
          <Fields fields={fields} values={state.values} onChange={(v) => set({ values: v })} />
          <div className="tl-actions"><Button variant="primary" onClick={save} icon={<Download size={16} aria-hidden />}>Save as WAV</Button><span className="tl-hint">The file loops without a gap.</span></div>
        </div>
      </div>
    );
  },
};
