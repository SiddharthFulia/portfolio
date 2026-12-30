// Noise and weather to sleep or work with: eight sounds that can be mixed.
import { useEffect, useRef, useState } from "react";
import { Bug, CloudRain, Download, Flame, Play, Square, Sun, Timer, Waves as Sea, Wind, AudioLines, Mountain } from "lucide-react";
import { Button, Slider } from "../../../components/ui";
import { saveBlob } from "../../parts/actions";
import { useAudio } from "./devices.js";
import { clockOf } from "./clock.js";
import { NOISES, noise } from "./synth.js";
import { wavOf } from "./wave.js";
import "./md.css";

const ICONS = { white: AudioLines, pink: Sun, brown: Mountain, rain: CloudRain, sea: Sea, wind: Wind, fire: Flame, crickets: Bug }, TIMES = [0, 15, 30, 60, 120], kinds = Object.keys(NOISES), power = (v) => (v / 100) ** 2 * 1.6;
/** The mix as one loop. Its length fits none of the parts exactly, so each part is made for it. */
export function mixOf(mix, seconds = 30, rate = 44100) {
  const out = new Float32Array(Math.round(rate * seconds));
  for (const [k, v] of Object.entries(mix)) { if (!v) continue; const x = noise(k, rate, seconds, 23), g = power(v); for (let i = 0; i < out.length; i++) out[i] += x[i] * g; }
  let top = 0; for (const v of out) top = Math.max(top, Math.abs(v));
  if (top > 0.95) for (let i = 0; i < out.length; i++) out[i] *= 0.95 / top;
  return out;
}

export const noisePlayer = {
  kind: "page", start: { mix: { rain: 45 }, minutes: 0 }, titleOf: (s) => kinds.filter((k) => s.mix[k]).map((k) => NOISES[k].name).join(", ") || "Noise",
  Page({ work }) {
    const { state: { mix, minutes }, set } = work, audio = useAudio(), [on, setOn] = useState(false), [left, setLeft] = useState(0), [busy, setBusy] = useState(false), run = useRef(null), some = kinds.some((k) => mix[k]);
    const voice = (r, k) => {
      if (r.parts[k]) return;
      const { ctx } = r, b = ctx.createBuffer(2, Math.round(ctx.sampleRate * NOISES[k].seconds), ctx.sampleRate), one = noise(k, ctx.sampleRate), src = ctx.createBufferSource(), g = ctx.createGain();
      // the other ear gets the same noise a few seconds later, which sounds wide
      const other = new Float32Array(one.length), off = Math.floor(one.length * 0.37); other.set(one.subarray(off)); other.set(one.subarray(0, off), one.length - off);
      b.copyToChannel(one.subarray(0, b.length), 0); b.copyToChannel(other.subarray(0, b.length), 1);
      g.gain.value = 0; src.buffer = b; src.loop = true; src.connect(g).connect(r.all); src.start(0, Math.random() * NOISES[k].seconds); r.parts[k] = { src, g };
    };
    const apply = (r) => kinds.forEach((k) => { if (mix[k]) voice(r, k); r.parts[k]?.g.gain.setTargetAtTime(power(mix[k] ?? 0), r.ctx.currentTime, 0.25); });
    const stop = (slow = 0.15) => { const r = run.current; if (!r) return; run.current = null; r.all.gain.setTargetAtTime(0, r.ctx.currentTime, slow); setTimeout(() => { Object.values(r.parts).forEach((p) => { try { p.src.stop(); } catch { /* the page is gone */ } }); }, slow * 6000); setOn(false); };
    useEffect(() => { if (run.current) apply(run.current); }, [mix]); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => () => { run.current = null; }, []);
    useEffect(() => {
      if (!on || !minutes) return undefined;
      const end = Date.now() + minutes * 60000, id = setInterval(() => { const s = Math.ceil((end - Date.now()) / 1000); setLeft(Math.max(0, s)); if (s <= 0) stop(3); }, 500);
      setLeft(minutes * 60);
      return () => clearInterval(id);
    }, [on, minutes]);
    const go = async () => { if (on) { stop(); return; } const { ctx, out } = await audio(), all = ctx.createGain(); all.gain.setValueAtTime(0, ctx.currentTime); all.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.5); all.connect(out); run.current = { ctx, all, parts: {} }; apply(run.current); setOn(true); };
    const save = () => { setBusy(true); setTimeout(() => { saveBlob(new Blob([wavOf([mixOf(mix)], 44100)], { type: "audio/wav" }), `${kinds.filter((k) => mix[k]).join("-")}.wav`); setBusy(false); }, 30); };
    return (
      <div className="md-page">
        <div className="tl-panel">
          <div className="md-noises">
            {kinds.map((k) => { const Icon = ICONS[k], v = mix[k] ?? 0; return (
              <div key={k} className="md-noise" data-on={v > 0 || undefined}>
                <Button variant="bare" aria-pressed={v > 0} onClick={() => set({ mix: { ...mix, [k]: v ? 0 : 45 } })}><Icon size={24} strokeWidth={1.7} aria-hidden /><span><b>{NOISES[k].name}</b><small>{NOISES[k].about}</small></span></Button>
                <Slider min={0} max={100} value={v} onChange={(x) => set({ mix: { ...mix, [k]: x } })} aria-label={`Volume of ${NOISES[k].name}`} />
              </div>); })}
          </div>
        </div>
        <div className="tl-panel">
          <div className="md-bar">
            <Button variant="primary" className="!min-h-[56px] !px-8" disabled={!some && !on} onClick={go} icon={on ? <Square size={17} aria-hidden /> : <Play size={17} aria-hidden />}>{on ? "Stop" : "Play"}</Button>
            <label className="md-time"><Timer size={18} aria-hidden /><span className="sr-only">Stop after</span><select className="tl-input tl-select md-pick" value={minutes} onChange={(e) => set({ minutes: Number(e.target.value) })}>{TIMES.map((m) => <option key={m} value={m}>{m ? `Stop after ${m < 60 ? `${m} minutes` : m === 60 ? "one hour" : "two hours"}` : "Play until I stop it"}</option>)}</select></label>
            {on && minutes > 0 && <span className="md-now" role="timer">{clockOf(left, 0)}</span>}
            <span className="md-bar-gap" />
            <Button variant="secondary" disabled={!some} loading={busy} onClick={save} icon={<Download size={16} aria-hidden />}>Save 30 seconds</Button>
          </div>
          <p className="tl-hint">{some ? "Every sound is made here in your browser. It goes on while you use other tabs, and the file repeats without a gap." : "Press a sound to add it."}</p>
        </div>
      </div>
    );
  },
};
