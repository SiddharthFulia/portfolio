// One picture out of a film: find the moment, step frame by frame, save it.
import { useEffect, useRef, useState } from "react";
import { Camera, Pause, Play, StepBack, StepForward } from "lucide-react";
import { Button, Slider } from "../../../components/ui";
import { SaveButton } from "../../parts/actions";
import DropZone from "../../parts/DropZone";
import { baseName, sizeOf } from "../../parts/files.js";
import Note from "../../parts/Note";
import { canvas, toBlob } from "../../parts/pictures.js";
import useUrl from "../../parts/useUrl";
import { clockOf, secondsIn } from "./clock.js";
import { FILMS, fpsOf, readFilm } from "./film.js";
import { usePlayer } from "./strip";
import "./md.css";

function Shot({ shot }) { const url = useUrl(shot.blob); return <li className="tl-result"><img src={url} alt={`The film at ${shot.at}`} className="tl-result-pic" /><div className="tl-result-line"><span className="min-w-0 flex-1"><span className="tl-file-name">{shot.name}</span><span className="tl-hint">{shot.w} x {shot.h}, {sizeOf(shot.blob.size)}</span></span><SaveButton blob={shot.blob} name={shot.name} variant="secondary" /></div></li>; }
export const videoSnapshot = {
  kind: "page", start: { at: 0 }, titleOf: (s, files) => files[0]?.name,
  Page({ work }) {
    const file = work.files[0], url = useUrl(file), ref = useRef(null), [p, on] = usePlayer(ref), [fps, setFps] = useState(null), [shots, setShots] = useState([]), [error, setError] = useState(null), step = 1 / (fps ?? 30);
    useEffect(() => { setShots([]); setFps(null); setError(null); if (file) readFilm(file).then((i) => setFps(fpsOf(i))); }, [file]);
    const go = (t) => { const v = ref.current; if (!v) return; v.pause(); v.currentTime = Math.max(0, Math.min(p.seconds - step / 2, t)); };
    // to the middle of a frame, so that rounding can't show the one next to it
    const move = (n) => go((Math.floor(ref.current.currentTime / step + 1e-6) + n + 0.5) * step);
    const shoot = async () => {
      const v = ref.current;
      try { const c = canvas(v.videoWidth, v.videoHeight); c.getContext("2d").drawImage(v, 0, 0); const at = clockOf(v.currentTime, 2, true); const blob = await toBlob(c); setShots((l) => [{ blob, at, w: c.width, h: c.height, name: `${baseName(file.name)}-at-${at.replaceAll(":", "-")}.png`, id: Date.now() }, ...l].slice(0, 40)); setError(null); } catch { setError("That picture could not be taken. Try a moment earlier or later."); }
    };
    const key = (e) => { if (e.target.closest("input, [role=slider]")) return; const f = { ArrowLeft: () => move(-1), ArrowRight: () => move(1), s: shoot }[e.key]; if (f) { e.preventDefault(); f(); } };
    if (!file) return <div className="tl-panel mt-4"><DropZone accept={FILMS} open={(l) => work.setFiles(l)} title="Drop a video here" note="MP4, MOV or WebM" /></div>;
    return (
      <div className="md-page" onKeyDown={key}>
        <div className="tl-panel">
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <video ref={ref} src={url} className="md-film" playsInline preload="auto" {...on} aria-label="Your film" />
          {p.broken ? <Note kind="error">{`This browser can't show "${file.name}". Turn it into MP4 with "Convert a video" first.`}</Note> : <>
            <Slider min={0} max={p.seconds || 1} step={step} value={Math.min(p.at, p.seconds || 1)} onChange={go} tooltip={{ formatter: (v) => clockOf(v, 2) }} aria-label="Moment in the film" />
            <div className="md-bar md-center">
              <Button variant="secondary" onClick={() => move(-1)} icon={<StepBack size={17} aria-hidden />}>One back</Button>
              <Button variant="secondary" onClick={() => (ref.current.paused ? ref.current.play() : ref.current.pause())} icon={p.playing ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />} aria-label={p.playing ? "Pause" : "Play"} />
              <Button variant="secondary" onClick={() => move(1)} icon={<StepForward size={17} aria-hidden />}>One on</Button>
              <At value={p.at} go={go} />
              <Button variant="primary" className="!min-h-[48px] !px-5" disabled={!p.w} onClick={shoot} icon={<Camera size={17} aria-hidden />}>Take the picture</Button>
            </div>
            <p className="tl-hint text-center">{p.w ? `${p.w} x ${p.h} pixels` : ""}{fps ? `, ${fps.toLocaleString("en-US", { maximumFractionDigits: 2 })} pictures a second` : ""}. The arrow keys go one picture back and on, S takes it.</p>
          </>}
          {error && <Note kind="error">{error}</Note>}
        </div>
        {shots.length > 0 && <div className="tl-panel"><ul className="tl-results">{shots.map((s) => <Shot key={s.id} shot={s} />)}</ul></div>}
        <DropZone small accept={FILMS} open={(l) => work.setFiles(l)} title="Another video" note="" />
      </div>
    );
  },
};
function At({ value, go }) {
  const [t, setT] = useState(null), done = () => { const s = secondsIn(t ?? ""); if (Number.isFinite(s)) go(s + 1e-4); setT(null); };
  return <label className="md-time"><span className="sr-only">Time</span><input className="tl-input" inputMode="decimal" value={t ?? clockOf(value, 2, true)} onFocus={(e) => e.target.select()} onChange={(e) => setT(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} /></label>;
}
