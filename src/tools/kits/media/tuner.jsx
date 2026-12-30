// A tuner that listens, and that can sound every string.
import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, MicOff, Volume2 } from "lucide-react";
import { Button } from "../../../components/ui";
import Fields from "../../parts/Fields";
import Note from "../../parts/Note";
import { num } from "../../parts/numbers.js";
import { listen, useAudio, useAwake, useStream, whyNot } from "./devices.js";
import { hzOf, noteOf, pitchOf } from "./hear.js";
import { pretty } from "./harmony.js";
import { startNote } from "./voices.js";
import "./md.css";

const SETS = {
  any: ["Any note", []], guitar: ["Guitar", [40, 45, 50, 55, 59, 64]], dropd: ["Guitar, drop D", [38, 45, 50, 55, 59, 64]], bass: ["Bass", [28, 33, 38, 43]], ukulele: ["Ukulele", [67, 60, 64, 69]],
  violin: ["Violin", [55, 62, 69, 76]], viola: ["Viola", [48, 55, 62, 69]], cello: ["Cello", [36, 43, 50, 57]], mandolin: ["Mandolin", [55, 62, 69, 76]], banjo: ["Banjo, open G", [67, 50, 55, 59, 62]],
};
const fields = [{ id: "set", label: "Instrument", type: "choice", options: Object.entries(SETS).map(([k, [n]]) => [k, n]), default: "guitar" }, { id: "a4", label: "A4 is tuned to", type: "number", unit: "Hz", default: "440", hint: "440 almost everywhere, 442 or 443 in many orchestras" }];
/** The string or note that is meant, and how far off it is: { midi, cents }. */
export function aim(hz, set, a4) {
  const strings = SETS[set][1], n = noteOf(hz, a4);
  if (!strings.length) return { midi: n.midi, cents: n.cents };
  const at = 69 + 12 * Math.log2(hz / a4), midi = strings.reduce((a, b) => (Math.abs(b - at) < Math.abs(a - at) ? b : a));
  return { midi, cents: (at - midi) * 100 };
}

export const instrumentTuner = {
  kind: "page", fields, titleOf: (s) => `Tuner, ${SETS[s.values.set][0]}`,
  Page({ work }) {
    const { values } = work.state, audio = useAudio(), [stream, open, close] = useStream(), [error, setError] = useState(null), [heard, setHeard] = useState(null), [ringing, setRinging] = useState(null), off = useRef(null), want = useRef({}), a4 = num(values.a4), fine = a4 >= 390 && a4 <= 470, tuning = fine ? a4 : 440;
    want.current = { set: values.set, a4: tuning };
    useAwake(!!stream);
    const start = async () => { setError(null); off.current?.(); setRinging(null); try { await open(() => listen(false)); } catch (e) { setError(whyNot(e, "mic")); } };
    useEffect(() => {
      if (!stream) { setHeard(null); return undefined; }
      const ctx = new AudioContext(), a = ctx.createAnalyser(), low = ctx.createBiquadFilter(), x = new Float32Array(8192);
      a.fftSize = 8192; low.type = "lowpass"; low.frequency.value = 2500; ctx.createMediaStreamSource(stream).connect(low).connect(a);
      let last = [], gone = 0;
      const id = setInterval(() => {
        a.getFloatTimeDomainData(x);
        const p = pitchOf(x.subarray(x.length - 6144), ctx.sampleRate, { low: 25, high: 2000 });
        if (!p || p.sure < 0.8) { gone += 1; if (gone > 12) { last = []; setHeard(null); } return; }
        gone = 0;
        if (last.length && Math.abs(Math.log2(p.hz / last.at(-1))) > 0.05) last = []; // another note
        last.push(p.hz); if (last.length > 5) last.shift();
        const hz = [...last].sort((m, n) => m - n)[last.length >> 1];
        setHeard({ hz, ...aim(hz, want.current.set, want.current.a4) });
      }, 60);
      stream.getAudioTracks()[0].addEventListener("ended", close);
      return () => { clearInterval(id); ctx.close(); };
    }, [stream, close]);
    // not the piano: its strings sound up to 12 cents higher than their name
    const sound = useCallback(async (midi) => { off.current?.(); const { ctx, out } = await audio(), b = ctx.createGain(); b.gain.value = 1; b.connect(out); const stop = startNote(ctx, b, "organ", midi + 12 * Math.log2(want.current.a4 / 440)); off.current = stop; stop(ctx.currentTime + 2.5); setRinging(midi); setTimeout(() => setRinging((m) => (m === midi ? null : m)), 2500); }, [audio]);
    useEffect(() => () => off.current?.(), []);
    const strings = SETS[values.set][1], cents = heard ? Math.max(-50, Math.min(50, heard.cents)) : 0, good = heard && Math.abs(heard.cents) < 4, note = heard && noteOf(hzOf(heard.midi));
    return (
      <div className="tl-bench" data-form>
        <div className="tl-panel">
          <Fields fields={fields} values={values} onChange={(v) => work.set({ values: v })} />
          {!fine && <Note kind="error">Write a number from 390 to 470 Hz.</Note>}
          {strings.length > 0 && <div className="tl-field"><p className="tl-label">Hear a string</p><div className="md-strings">{strings.map((m, i) => { const n = noteOf(hzOf(m)); return <Button variant="bare" key={i} data-on={heard?.midi === m || ringing === m || undefined} disabled={!!stream} onClick={() => sound(m)} aria-label={`String ${n.name}${n.octave}`}><b>{pretty(n.name)}<sub>{n.octave}</sub></b><small>{(hzOf(m, tuning)).toFixed(1)}</small></Button>; })}</div>{stream && <p className="tl-hint mt-2">Switched off while I listen, or I would hear myself.</p>}</div>}
        </div>
        <div className="tl-panel md-tuner" data-good={good || undefined}>
          <div className="md-needle" aria-hidden><svg viewBox="0 0 300 165">{Array.from({ length: 21 }, (_, i) => { const a = ((i - 10) * 6 * Math.PI) / 180, r = i % 5 ? 128 : 118; return <line key={i} x1={150 + 138 * Math.sin(a)} y1={150 - 138 * Math.cos(a)} x2={150 + r * Math.sin(a)} y2={150 - r * Math.cos(a)} stroke={i === 10 ? "var(--accent)" : "var(--line-strong)"} strokeWidth={i % 5 ? 2 : 4} strokeLinecap="round" />; })}<g style={{ transform: `rotate(${cents * 1.2}deg)`, transformOrigin: "150px 150px", transition: "transform 0.12s linear", opacity: heard ? 1 : 0.25 }}><line x1="150" y1="150" x2="150" y2="26" stroke="currentColor" strokeWidth="4" strokeLinecap="round" /><circle cx="150" cy="150" r="9" fill="currentColor" /></g></svg></div>
          <p className="md-note" aria-live="off">{note ? <>{pretty(note.name)}<sub>{note.octave}</sub></> : "\u00a0"}</p>
          <p className="md-say" role="status">{!stream ? "Press the button and play one note." : !heard ? "Listening" : good ? "In tune" : heard.cents < 0 ? "Too low, tighten it" : "Too high, loosen it"}</p>
          <p className="tl-hint">{heard ? `${heard.hz.toFixed(1)} Hz, ${heard.cents > 0 ? "+" : heard.cents < 0 ? "−" : ""}${Math.abs(heard.cents).toFixed(0)} cents` : "One hundred cents are half a tone."}</p>
          {stream ? <Button variant="secondary" className="!min-h-[48px]" onClick={close} icon={<MicOff size={17} aria-hidden />}>Stop listening</Button> : <Button variant="primary" className="!min-h-[52px] !px-6" onClick={start} icon={<Mic size={17} aria-hidden />}>Start listening</Button>}
          {error && <Note kind="error">{error}</Note>}
          {!stream && <p className="tl-hint flex items-center gap-2"><Volume2 size={15} aria-hidden />Nothing is recorded or sent anywhere.</p>}
        </div>
      </div>
    );
  },
};
