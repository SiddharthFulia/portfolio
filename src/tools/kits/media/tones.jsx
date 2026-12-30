// Tones that can be set exactly: the tone generator and the hearing range test.
// Loud tones start quietly: every change of volume takes a moment.
import { useCallback, useEffect, useRef, useState } from "react";
import { Download, Ear, Play, RotateCcw, Square, Volume2 } from "lucide-react";
import { Button, Slider } from "../../../components/ui";
import { saveBlob } from "../../parts/actions";
import Fields from "../../parts/Fields";
import Note from "../../parts/Note";
import { num } from "../../parts/numbers.js";
import { useAudio } from "./devices.js";
import { noteOf } from "./hear.js";
import { pretty } from "./harmony.js";
import { wavOf } from "./wave.js";
import "./md.css";

const LOW = 20, HIGH = 20000, toBar = (hz) => (1000 * Math.log(hz / LOW)) / Math.log(HIGH / LOW), fromBar = (v) => { const hz = LOW * (HIGH / LOW) ** (v / 1000); return hz < 200 ? Math.round(hz * 10) / 10 : Math.round(hz); };
export const sayHz = (hz) => `${hz.toLocaleString("en-US", { maximumFractionDigits: hz < 1000 ? 2 : 1 })} Hz`;
const WAVES = { sine: ["Sine", 1], triangle: ["Triangle", 1], square: ["Square", 0.4], sawtooth: ["Saw", 0.45] };
/** One wave from 0 to 1 turn, for the drawing and the file. */
export const waveAt = (kind, t) => { const p = t - Math.floor(t); return { sine: Math.sin(2 * Math.PI * p), triangle: p < 0.25 ? 4 * p : p < 0.75 ? 2 - 4 * p : 4 * p - 4, square: p < 0.5 ? 1 : -1, sawtooth: p < 0.5 ? 2 * p : 2 * p - 2 }[kind]; };
const strength = (v, wave) => (v / 100) ** 2 * 0.5 * WAVES[wave][1];
/** A tone as samples. Square and saw are put together from their overtones, so nothing is mirrored down. */
export function toneSamples({ hz, hz2, wave, volume, seconds, sweep }, rate = 44100) {
  const n = Math.round(rate * seconds), out = new Float32Array(n), k = strength(volume, wave), soft = Math.min(rate * 0.02, n / 4);
  let p = 0;
  for (let i = 0; i < n; i++) {
    const f = sweep ? hz * (hz2 / hz) ** (i / n) : hz;
    let v = 0;
    if (wave === "sine") v = Math.sin(2 * Math.PI * p);
    else for (let h = 1; h * f < rate / 2 && h < 400; h += wave === "sawtooth" ? 1 : 2) { const a = 2 * Math.PI * ((h * p) % 1); v += wave === "square" ? (4 / Math.PI) * Math.sin(a) / h : wave === "sawtooth" ? ((h % 2 ? 1 : -1) * (2 / Math.PI) * Math.sin(a)) / h : ((8 / Math.PI ** 2) * (((h - 1) / 2) % 2 ? -1 : 1) * Math.sin(a)) / (h * h); }
    out[i] = v * k * Math.min(1, i / soft, (n - i) / soft); p += f / rate;
  }
  return out;
}

/** One oscillator that runs or not: { on, start(hz, volume, wave, ear), change(…), stop }. */
function useTone() {
  const audio = useAudio(), now = useRef(null), [on, setOn] = useState(false);
  const stop = useCallback((quick) => { const t = now.current; if (!t) return; now.current = null; const at = t.ctx.currentTime; t.gain.gain.cancelScheduledValues(at); t.gain.gain.setTargetAtTime(0, at, quick ? 0.008 : 0.04); t.osc.stop(at + 0.4); setOn(false); }, []);
  useEffect(() => () => stop(true), [stop]);
  const change = useCallback(({ hz, loud, wave, ear }) => { const t = now.current; if (!t) return; const at = t.ctx.currentTime; if (hz) t.osc.frequency.setTargetAtTime(hz, at, 0.012); if (loud !== undefined) t.gain.gain.setTargetAtTime(loud, at, 0.08); if (wave && t.osc.type !== wave) t.osc.type = wave; if (ear !== undefined) t.side.pan.setTargetAtTime(ear, at, 0.03); }, []);
  const start = useCallback(async ({ hz, loud, wave = "sine", ear = 0 }) => {
    stop(true);
    const { ctx } = await audio(), osc = ctx.createOscillator(), gain = ctx.createGain(), side = ctx.createStereoPanner(), at = ctx.currentTime;
    osc.type = wave; osc.frequency.value = hz; side.pan.value = ear; gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(loud, at + 0.7);
    osc.connect(gain).connect(side).connect(ctx.destination); osc.start();
    now.current = { ctx, osc, gain, side }; setOn(true);
    return now.current;
  }, [audio, stop]);
  return { on, start, change, stop, now };
}

const fields = [
  { id: "wave", label: "Shape", type: "choice", options: Object.entries(WAVES).map(([k, [n]]) => [k, n]), wide: true }, { id: "ear", label: "Side", type: "choice", options: [["-1", "Left"], ["0", "Both"], ["1", "Right"]], default: "0", wide: true },
  { id: "sweep", label: "Slide to another frequency", type: "switch" }, { id: "to", label: "Up or down to", type: "number", unit: "Hz", default: "2000", when: (v) => v.sweep }, { id: "seconds", label: "Seconds", hint: "For the file and for one slide", type: "slider", min: 1, max: 60, default: 10 },
];
function Drawing({ hz, wave }) {
  const ms = hz >= 400 ? 5 : hz >= 80 ? 20 : 100, n = 700, turns = (hz * ms) / 1000, packed = turns > 45;
  const d = Array.from({ length: n + 1 }, (_, i) => `${i ? "L" : "M"}${i} ${(60 - 46 * waveAt(wave, (turns * i) / n)).toFixed(1)}`).join("");
  return <figure className="md-tone"><svg viewBox="0 0 700 120" preserveAspectRatio="none" aria-hidden>{packed ? <rect x="0" y="14" width="700" height="92" fill="var(--accent)" opacity="0.8" /> : <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />}</svg><figcaption className="tl-hint">{ms} thousandths of a second: {turns < 10 ? turns.toLocaleString("en-US", { maximumFractionDigits: 1 }) : Math.round(turns)} waves</figcaption></figure>;
}
const readHz = (v) => { const n = num(v); return n >= 1 && n <= 22000 ? n : null; };

export const toneGenerator = {
  kind: "page", start: { hz: "440", volume: 25 }, fields, titleOf: (s) => `Tone at ${s.hz} Hz`,
  Page({ work }) {
    const { state, set } = work, { values, volume } = state, tone = useTone(), hz = readHz(state.hz), to = readHz(values.to), sweep = values.sweep, note = hz && noteOf(hz), slide = useRef(0);
    const loud = strength(volume, values.wave), bad = !hz || (sweep && !to), timer = useRef(0);
    useEffect(() => { if (hz && !sweep) tone.change({ hz, loud, wave: values.wave, ear: Number(values.ear) }); else tone.change({ loud, wave: values.wave, ear: Number(values.ear) }); }, [hz, loud, values.wave, values.ear, sweep]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => { clearTimeout(timer.current); tone.stop(); }, [sweep]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => () => clearTimeout(timer.current), []);
    const go = async () => {
      clearTimeout(timer.current);
      if (tone.on) { tone.stop(); return; }
      const t = await tone.start({ hz, loud, wave: values.wave, ear: Number(values.ear) });
      if (sweep) { const at = t.ctx.currentTime; t.osc.frequency.setValueAtTime(hz, at); t.osc.frequency.exponentialRampToValueAtTime(to, at + values.seconds); slide.current = at; timer.current = setTimeout(() => tone.stop(), values.seconds * 1000); }
    };
    const save = () => saveBlob(new Blob([wavOf([toneSamples({ hz, hz2: to, wave: values.wave, volume: Math.max(volume, 60), seconds: values.seconds, sweep })], 44100)], { type: "audio/wav" }), `tone-${Math.round(hz)}${sweep ? `-to-${Math.round(to)}` : ""}hz.wav`);
    const step = (k) => set({ hz: String(Math.round(Math.min(HIGH, Math.max(LOW, hz * k)) * 100) / 100) });
    return (
      <div className="md-page">
        <div className="tl-panel">
          <div className="md-hz"><input inputMode="decimal" aria-label="Frequency in Hz" value={state.hz} onChange={(e) => set({ hz: e.target.value })} style={{ "--len": String(state.hz).length }} /><span>Hz</span>{note && <p>{pretty(note.name)}{note.octave}{Math.abs(note.cents) >= 0.5 ? ` ${note.cents > 0 ? "+" : "−"}${Math.abs(note.cents).toFixed(0)} cents` : ""}</p>}</div>
          <Slider min={0} max={1000} step={1} value={hz ? Math.max(0, Math.min(1000, toBar(hz))) : 0} onChange={(v) => set({ hz: String(fromBar(v)) })} aria-label="Frequency" tooltip={{ formatter: (v) => sayHz(fromBar(v)) }} />
          {hz ? <Drawing hz={hz} wave={values.wave} /> : <Note kind="error">Write a frequency from 1 to 22,000 Hz.</Note>}
          {sweep && !to && <Note kind="error">Write where the slide ends, from 1 to 22,000 Hz.</Note>}
          <div className="md-bar md-center">
            <Button variant="secondary" disabled={!hz} onClick={() => step(0.5)}>Octave down</Button>
            <Button variant="primary" className="order-first basis-full sm:order-none sm:basis-auto !min-h-[56px] !px-8" disabled={bad} onClick={go} icon={tone.on ? <Square size={17} aria-hidden /> : <Play size={17} aria-hidden />}>{tone.on ? "Stop" : "Play"}</Button>
            <Button variant="secondary" disabled={!hz} onClick={() => step(2)}>Octave up</Button>
          </div>
          <div className="tl-field"><p className="tl-label"><span className="inline-flex items-center gap-2"><Volume2 size={16} aria-hidden />Volume</span><b>{volume}%</b></p><Slider min={0} max={100} value={volume} onChange={(v) => set({ volume: v })} aria-label="Volume" /></div>
          {hz > 2000 && volume > 60 && <Note>High tones can hurt without sounding loud. Keep the volume low, most of all with headphones.</Note>}
        </div>
        <div className="tl-panel">
          <Fields fields={fields} values={values} onChange={(v) => set({ values: v })} />
          <div className="tl-actions"><Button variant="secondary" disabled={bad} onClick={save} icon={<Download size={16} aria-hidden />}>Save {values.seconds} seconds as WAV</Button></div>
          <p className="tl-hint">Small speakers of phones and laptops can hardly play anything under 150 Hz.</p>
        </div>
      </div>
    );
  },
};

// ── Hearing range ─────────────────────────────────────────────
const SECONDS = 26, UP = [8000, 20000], DOWN = [80, 15]; // slides through the ends of what people hear
const slideAt = ([a, b], t) => a * (b / a) ** Math.min(1, t / SECONDS);
const STEPS = [
  { id: "set", title: "First the volume", text: "Put headphones on. Press play and turn the volume of your device until this tone is easy to hear but quiet. Then leave it like that.", hz: 1000 },
  { id: "high", title: "How high", text: "The tone climbs. Press the moment you no longer hear it.", slide: UP, stop: "I can't hear it any more" },
  { id: "low", title: "How low", text: "Now it goes down. A deep tone turns into single beats, then it is gone. Press then.", slide: DOWN, stop: "I can't hear it any more" },
];
export const hearingTest = {
  kind: "page", start: { step: 0, high: null, low: null }, titleOf: (s) => (s.high ? `Hearing: up to ${sayHz(s.high)}` : "Hearing range"),
  Page({ work }) {
    const { state, set } = work, tone = useTone(), [hz, setHz] = useState(null), t0 = useRef(0), raf = useRef(0), step = STEPS[state.step], done = state.step >= STEPS.length;
    const off = useCallback(() => { cancelAnimationFrame(raf.current); tone.stop(true); setHz(null); }, [tone.stop]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => () => cancelAnimationFrame(raf.current), []);
    const start = async () => {
      const slide = step.slide, t = await tone.start({ hz: slide ? slide[0] : step.hz, loud: slide === DOWN ? 0.14 : 0.05 });
      if (!slide) return;
      const at = t.ctx.currentTime + 0.8; t0.current = at;
      t.osc.frequency.setValueAtTime(slide[0], at); t.osc.frequency.exponentialRampToValueAtTime(slide[1], at + SECONDS);
      const tick = () => { const s = t.ctx.currentTime - at; if (s >= SECONDS) { next(slide[1]); return; } setHz(slideAt(slide, Math.max(0, s))); raf.current = requestAnimationFrame(tick); };
      tick();
    };
    const next = (value) => { off(); set((s) => ({ ...s, step: s.step + 1, ...(value ? { [STEPS[s.step].id]: Math.round(value) } : {}) })); };
    const X = (f) => (100 * Math.log(f / 15)) / Math.log(22000 / 15);
    return (
      <div className="md-page">
        {!done ? (
          <div className="tl-panel md-hear">
            <p className="tl-hint">Step {state.step + 1} of {STEPS.length}</p>
            <h2>{step.title}</h2>
            <p>{step.text}</p>
            <p className="md-hear-hz" role="timer" aria-live="off">{hz ? sayHz(Math.round(hz)) : step.slide ? sayHz(step.slide[0]) : "1,000 Hz"}</p>
            <div className="md-bar md-center">
              {!tone.on ? <Button variant="primary" className="!min-h-[56px] !px-8" onClick={start} icon={<Play size={17} aria-hidden />}>Play</Button> : step.slide ? <Button variant="primary" className="!min-h-[64px] !px-8" onClick={() => next(slideAt(step.slide, Math.max(0, tone.now.current.ctx.currentTime - t0.current)))} icon={<Ear size={18} aria-hidden />}>{step.stop}</Button> : <Button variant="primary" className="!min-h-[56px] !px-8" onClick={() => next()}>It is quiet and clear, go on</Button>}
              {tone.on && <Button variant="ghost" onClick={off} icon={<Square size={15} aria-hidden />}>Stop</Button>}
            </div>
            {step.slide && !tone.on && <p className="tl-hint">It starts quietly and never gets louder.</p>}
          </div>
        ) : (
          <div className="tl-panel">
            <div className="tl-big"><p className="tl-label">You hear about</p><p className="tl-big-value" style={{ "--len": 20 }}>{sayHz(state.low)} to {sayHz(state.high)}</p></div>
            <div className="md-range" role="img" aria-label={`Your range from ${sayHz(state.low)} to ${sayHz(state.high)} on a scale from 20 to 20,000 Hz`}>
              <i className="md-range-all" style={{ left: `${X(20)}%`, right: `${100 - X(20000)}%` }} /><i className="md-range-mine" style={{ left: `${X(state.low)}%`, right: `${100 - X(state.high)}%` }} />
              {[20, 100, 1000, 10000].map((f) => <span key={f} style={{ left: `${X(f)}%` }}>{f >= 1000 ? `${f / 1000} kHz` : f}</span>)}
            </div>
            <p>{state.high >= 17000 ? "That is as high as most young people hear." : state.high >= 14000 ? "That is usual for a grown-up." : state.high >= 11000 ? "The highest tones go first over the years, so that is usual from middle age on." : "Many small speakers and wireless headphones stop near here. Try once more with other headphones."}</p>
            <Note>This shows what you and your headphones do together. It is not a hearing test by a doctor. If you understand people badly or one ear is worse, let somebody measure it.</Note>
            <div className="tl-actions"><Button variant="primary" onClick={() => set({ step: 0, high: null, low: null })} icon={<RotateCcw size={16} aria-hidden />}>Once more</Button></div>
          </div>
        )}
      </div>
    );
  },
};
