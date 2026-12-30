// Voice, screen and camera recorder.
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, CameraOff, Circle, Mic, MonitorUp, Pause, Play, Square } from "lucide-react";
import { Button } from "../../../components/ui";
import Fields from "../../parts/Fields";
import Note from "../../parts/Note";
import { clockOf } from "./clock.js";
import { listen, useAwake, useStream, whyNot } from "./devices.js";
import { FILM_TYPES, Recordings, SOUND_TYPES, keepAnyway, stamp, useRecorder } from "./recording";
import { canSaveSmall, openSound, saveSound } from "./sound.js";
import "./md.css";

/** Draws how loud it is, bar after bar, and says how loud it was in the last seconds. */
function Level({ stream, paused, onLevel }) {
  const ref = useRef(null), still = useRef(paused);
  still.current = paused;
  useEffect(() => {
    if (!stream?.getAudioTracks().length) return undefined;
    const ctx = new AudioContext(), a = ctx.createAnalyser(), bars = [], data = new Float32Array(2048);
    a.fftSize = 2048; ctx.createMediaStreamSource(stream).connect(a);
    let n = 0;
    const id = setInterval(() => {
      const c = ref.current;
      if (!c) return;
      a.getFloatTimeDomainData(data);
      let top = 0; for (const v of data) top = Math.max(top, Math.abs(v));
      if (!still.current) bars.push(top);
      if (++n % 10 === 0) onLevel?.(Math.max(...bars.slice(-60), 0), bars.length);
      const k = Math.min(3, window.devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, x = c.getContext("2d"), step = 6;
      if (c.width !== Math.round(w * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
      x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, w, h);
      const s = getComputedStyle(c); x.fillStyle = still.current ? s.getPropertyValue("--text-2") : s.getPropertyValue("--accent");
      const all = Math.ceil(w / step), from = Math.max(0, bars.length - all);
      if (bars.length > 2000) bars.splice(0, 1000);
      for (let i = from; i < bars.length; i++) { const bh = Math.max(3, Math.sqrt(bars[i]) * h * 0.95); x.beginPath(); x.roundRect(w - (bars.length - i) * step, (h - bh) / 2, 3.5, bh, 2); x.fill(); }
    }, 50);
    return () => { clearInterval(id); ctx.close(); };
  }, [stream]); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} className="md-level" aria-hidden />;
}

function Buttons({ rec, onStop, words = "Stop" }) {
  return (
    <div className="md-rec-buttons">
      <Button variant="secondary" onClick={rec.pause} icon={rec.state === "paused" ? <Play size={17} aria-hidden /> : <Pause size={17} aria-hidden />}>{rec.state === "paused" ? "Go on" : "Pause"}</Button>
      <Button variant="danger" className="!min-h-[52px] !px-6" onClick={onStop} icon={<Square size={16} fill="currentColor" aria-hidden />}>{words}</Button>
    </div>
  );
}
const Time = ({ rec }) => <p className="md-rec-time" data-on={rec.state === "running" || undefined} role="timer">{clockOf(rec.seconds, 0)}</p>;

// ── Voice ─────────────────────────────────────────────────────
const voiceFields = [{ id: "clean", label: "Reduce noise and echo", hint: "Good for speech. Off for music.", type: "switch", default: true }];
export const voiceRecorder = {
  kind: "page", fields: voiceFields, titleOf: (s, files) => files.at(-1)?.name,
  Page({ work }) {
    const [stream, open, close] = useStream(), [error, setError] = useState(null), [busy, setBusy] = useState(false), [level, setLevel] = useState(null), latest = useRef(work);
    latest.current = work;
    const done = async (blob, seconds, ending, left) => {
      close(); setBusy(true);
      let file = new File([blob], `${stamp("Voice")}.${ending}`, { type: blob.type });
      // written once more, so that a player knows its length and can jump in it
      try { if (seconds < 1800 && await canSaveSmall()) { const s = await openSound(file), f = await saveSound(s, "m4a", file.name.replace(/\.\w+$/, "")); file = new File([f.blob], f.name, { type: f.blob.type }); } } catch { /* the recording as it came is still fine */ }
      if (left) { keepAnyway("voice-recorder", "voice recorder", latest.current, file); return; }
      latest.current.setFiles([...latest.current.files, file]); setBusy(false);
    };
    const rec = useRecorder(done);
    useAwake(rec.state === "running");
    const start = async () => { setError(null); setLevel(null); try { const s = await open(() => listen(work.state.values.clean)); s.getAudioTracks()[0].addEventListener("ended", rec.stop); rec.start(s, SOUND_TYPES); } catch (e) { close(); setError(whyNot(e, "mic")); } };
    const on = rec.state !== "idle", quiet = on && level && level[1] > 60 && level[0] < 0.02, loud = on && level && level[0] > 0.98;
    return (
      <div className="tl-bench" data-form>
        <div className="tl-panel md-rec" data-on={on || undefined}>
          {on ? <Level stream={stream} paused={rec.state === "paused"} onLevel={(v, n) => setLevel([v, n])} /> : <div className="md-level md-level-off" aria-hidden />}
          <Time rec={rec} />
          {on ? <Buttons rec={rec} onStop={rec.stop} /> : <Button variant="bare" className="md-round" onClick={start} disabled={busy} aria-label="Record"><Mic size={34} aria-hidden /></Button>}
          <p className="tl-hint" role="status">{busy ? "Getting it ready" : !on ? "Press the button and speak. The browser asks for the microphone first." : quiet ? "Almost nothing arrives. Come closer or check which microphone is chosen." : loud ? "It is too loud. Move away a little." : rec.state === "paused" ? "Paused" : "Recording"}</p>
          {!on && <Fields fields={voiceFields} values={work.state.values} onChange={(v) => work.set({ values: v })} />}
          {error && <Note kind="error">{error}</Note>}
        </div>
        <Recordings work={work} empty="Your recordings appear here. They stay on this device." />
      </div>
    );
  },
};

// ── Screen ────────────────────────────────────────────────────
const screenFields = [{ id: "mic", label: "Record my voice as well", type: "switch" }, { id: "sound", label: "Record the sound of the computer", hint: "The browser offers it for a tab or the whole screen. Tick it in its window.", type: "switch", default: true }];
const Preview = ({ stream, mirror, className }) => { const ref = useCallback((v) => { if (v && v.srcObject !== stream) v.srcObject = stream; }, [stream]); return <video ref={ref} muted autoPlay playsInline className={className} data-mirror={mirror || undefined} aria-label="What is being recorded" />; };
export const screenRecorder = {
  kind: "page", fields: screenFields, titleOf: (s, files) => files.at(-1)?.name,
  Page({ work }) {
    const [stream, open, close] = useStream(), [, openMic, closeMic] = useStream(), [error, setError] = useState(null), mix = useRef(null), latest = useRef(work);
    latest.current = work;
    const off = () => { close(); closeMic(); mix.current?.close(); mix.current = null; };
    const rec = useRecorder((blob, _, ending, left) => { off(); const file = new File([blob], `${stamp("Screen")}.${ending}`, { type: blob.type }); if (left) keepAnyway("screen-recorder", "screen recorder", latest.current, file); else latest.current.setFiles([...latest.current.files, file]); });
    useEffect(() => () => mix.current?.close(), []);
    const can = !!navigator.mediaDevices?.getDisplayMedia, { values } = work.state;
    const start = async () => {
      setError(null);
      let what = "screen";
      try {
        const s = await open(() => navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: values.sound })), tracks = [s.getVideoTracks()[0]], sounds = s.getAudioTracks().length ? [s] : [];
        if (values.mic) { what = "mic"; sounds.push(await openMic(() => listen(true))); }
        if (sounds.length === 1 && !values.mic) tracks.push(s.getAudioTracks()[0]);
        else if (sounds.length) { const c = mix.current = new AudioContext(), to = c.createMediaStreamDestination(); sounds.forEach((x) => c.createMediaStreamSource(x).connect(to)); tracks.push(to.stream.getAudioTracks()[0]); }
        tracks[0].addEventListener("ended", rec.stop); // the browser has its own button for stopping
        rec.start(new MediaStream(tracks), FILM_TYPES, 6e6);
      } catch (e) { off(); setError(whyNot(e, what)); }
    };
    const on = rec.state !== "idle";
    return (
      <div className="tl-bench" data-form>
        <div className="tl-panel md-rec" data-on={on || undefined}>
          {on ? <Preview stream={stream} className="md-film" /> : <div className="md-screen-off" aria-hidden><MonitorUp size={44} strokeWidth={1.4} /></div>}
          {on && <Time rec={rec} />}
          {on ? <Buttons rec={rec} onStop={rec.stop} /> : <Button variant="primary" className="!min-h-[52px] !px-6" disabled={!can} onClick={start} icon={<Circle size={15} fill="currentColor" aria-hidden />}>Choose what to record</Button>}
          {!can && <Note>This browser can't record the screen. On a phone use the recorder it has built in: swipe down and look for screen recording.</Note>}
          {!on && can && <Fields fields={screenFields} values={values} onChange={(v) => work.set({ values: v })} />}
          {error && <Note kind="error">{error}</Note>}
          {on && <p className="tl-hint">You can go to another window now. Come back here to stop.</p>}
        </div>
        <Recordings work={work} empty="Your films appear here. Nothing is uploaded." />
      </div>
    );
  },
};

// ── Camera ────────────────────────────────────────────────────
const cameraFields = [
  { id: "side", label: "Camera", type: "choice", options: [["user", "Front"], ["environment", "Back"]] }, { id: "size", label: "Picture", type: "choice", options: [["720", "720p"], ["1080", "1080p"]] },
  { id: "sound", label: "With sound", type: "switch", default: true }, { id: "wait", label: "Count down from three", type: "switch", default: true },
];
export const cameraOf = (v, sound) => navigator.mediaDevices.getUserMedia({ video: { facingMode: v.side, width: { ideal: v.size === "1080" ? 1920 : 1280 }, height: { ideal: Number(v.size ?? 720) } }, audio: sound });
/** 3, 2, 1, then go. Stops when the tool is left. */
export function useCountdown() {
  const [left, setLeft] = useState(0), id = useRef(0);
  useEffect(() => () => clearTimeout(id.current), []);
  const run = (n, go) => { clearTimeout(id.current); setLeft(n); if (!n) go(); else id.current = setTimeout(() => run(n - 1, go), 1000); };
  const cancel = () => { clearTimeout(id.current); setLeft(0); };
  return [left, run, cancel];
}
export const cameraRecorder = {
  kind: "page", fields: cameraFields, titleOf: (s, files) => files.at(-1)?.name,
  Page({ work }) {
    const [stream, open, close] = useStream(), [error, setError] = useState(null), [left, count, cancel] = useCountdown(), latest = useRef(work), { values } = work.state;
    latest.current = work;
    const rec = useRecorder((blob, _, ending, gone) => { const file = new File([blob], `${stamp("Camera")}.${ending}`, { type: blob.type }); if (gone) keepAnyway("camera-recorder", "camera recorder", latest.current, file); else latest.current.setFiles([...latest.current.files, file]); });
    useAwake(!!stream);
    const show = async (v = values) => { setError(null); try { await open(() => cameraOf(v, v.sound)); } catch (e) { setError(whyNot(e, v.sound ? "both" : "camera")); } };
    const change = (v) => { work.set({ values: v }); if (stream && (v.side !== values.side || v.size !== values.size || v.sound !== values.sound)) show(v); };
    const on = rec.state !== "idle";
    return (
      <div className="tl-bench" data-form>
        <div className="tl-panel md-rec" data-on={on || undefined}>
          <div className="md-camera">
            {stream ? <Preview stream={stream} mirror={values.side === "user"} className="md-film" /> : <div className="md-screen-off" aria-hidden><Camera size={44} strokeWidth={1.4} /></div>}
            {left > 0 && <b className="md-count" role="status">{left}</b>}
          </div>
          {on && <Time rec={rec} />}
          {on ? <Buttons rec={rec} onStop={rec.stop} /> : !stream ? <Button variant="primary" className="!min-h-[52px] !px-6" onClick={() => show()} icon={<Camera size={17} aria-hidden />}>Switch the camera on</Button> : (
            <div className="md-rec-buttons">
              {left ? <Button variant="secondary" onClick={cancel}>Not yet</Button> : <Button variant="danger" className="!min-h-[52px] !px-6" onClick={() => count(values.wait ? 3 : 0, () => rec.start(stream, FILM_TYPES, values.size === "1080" ? 8e6 : 4e6))} icon={<Circle size={15} fill="currentColor" aria-hidden />}>Record</Button>}
              <Button variant="ghost" onClick={() => { cancel(); close(); }} icon={<CameraOff size={17} aria-hidden />}>Switch it off</Button>
            </div>
          )}
          {!on && !left && <Fields fields={cameraFields} values={values} onChange={change} />}
          {error && <Note kind="error">{error}</Note>}
        </div>
        <Recordings work={work} empty="Your films appear here. Nothing is uploaded." />
      </div>
    );
  },
};
