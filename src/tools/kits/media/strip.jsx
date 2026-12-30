// The strip under a film or a sound: pictures of it, two handles and a line
// where it plays. Handles move with the mouse, a finger or the arrow keys.
import { useEffect, useRef, useState } from "react";
import { Button } from "../../../components/ui";
import { clockOf } from "./clock.js";
import { seekTo } from "./film.js";

/** Small pictures of a film side by side in one canvas. */
function usePictures(url, seconds, on) {
  const canvas = useRef(null);
  useEffect(() => {
    if (!url || !on || !seconds) return undefined;
    let here = true;
    const v = document.createElement("video");
    Object.assign(v, { muted: true, playsInline: true, preload: "auto", src: url });
    const next = (name) => new Promise((ok, no) => { v.addEventListener(name, ok, { once: true }); v.addEventListener("error", no, { once: true }); });
    (async () => {
      await next("loadeddata");
      const c = canvas.current;
      if (!here || !c) return;
      const h = 56, w = Math.max(30, Math.round((h * v.videoWidth) / v.videoHeight)), n = Math.max(3, Math.min(16, Math.ceil(c.clientWidth / w))), x = c.getContext("2d");
      c.width = w * n; c.height = h;
      for (let i = 0; i < n && here; i++) { await seekTo(v, Math.min(seconds - 0.05, ((i + 0.5) * seconds) / n)); if (here) x.drawImage(v, i * w, 0, w, h); }
    })().catch(() => {});
    return () => { here = false; v.removeAttribute("src"); v.load(); };
  }, [url, seconds, on]);
  return canvas;
}

export default function Strip({ seconds, from, to, at, onRange, onSeek, url, film, children, least = 0.05 }) {
  const box = useRef(null), canvas = usePictures(url, seconds, film);
  const time = (e) => { const r = box.current.getBoundingClientRect(); return Math.max(0, Math.min(seconds, ((e.clientX - r.left) / r.width) * seconds)); };
  const set = (which, t) => onRange(which === "from" ? [Math.max(0, Math.min(t, to - least)), to] : [from, Math.min(seconds, Math.max(t, from + least))], which);
  const drag = (which) => (e) => { e.preventDefault(); e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); };
  const move = (which) => (e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) set(which, time(e)); };
  const key = (which, now) => (e) => { const step = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1, PageDown: -50, PageUp: 50 }[e.key]; if (step) { e.preventDefault(); set(which, now + step * (e.shiftKey ? 1 : 0.1)); } else if (e.key === "Home" || e.key === "End") { e.preventDefault(); set(which, e.key === "Home" ? 0 : seconds); } };
  const p = (t) => `${(100 * t) / (seconds || 1)}%`;
  return (
    <div ref={box} className="md-strip" onPointerDown={(e) => { if (!onSeek) return; e.currentTarget.setPointerCapture(e.pointerId); onSeek(time(e)); }} onPointerMove={(e) => { if (onSeek && e.buttons && e.currentTarget.hasPointerCapture(e.pointerId)) onSeek(time(e)); }}>
      {film ? <canvas ref={canvas} aria-hidden /> : children}
      <i className="md-strip-off" style={{ left: 0, width: p(from) }} /><i className="md-strip-off" style={{ left: p(to), right: 0 }} />
      <i className="md-strip-on" style={{ left: p(from), width: p(to - from) }} />
      {at != null && <i className="md-strip-at" style={{ left: p(at) }} />}
      {[["from", from, "Start of the part"], ["to", to, "End of the part"]].map(([which, t, name]) => (
        <Button variant="bare" key={which} role="slider" className="md-handle" data-which={which} style={{ left: p(t) }} aria-label={name} aria-valuemin={0} aria-valuemax={Math.round(seconds * 10) / 10} aria-valuenow={Math.round(t * 10) / 10} aria-valuetext={clockOf(t, 1)}
          onPointerDown={drag(which)} onPointerMove={move(which)} onKeyDown={key(which, t)}><b /></Button>
      ))}
    </div>
  );
}

/** Follows a player: its length, where it is, and whether it can be played here at all. */
export function usePlayer(ref) {
  const [s, setS] = useState({ seconds: 0, at: 0, w: 0, h: 0, playing: false, broken: false });
  const on = {
    onLoadedMetadata: (e) => { const m = e.currentTarget, done = () => setS((x) => ({ ...x, seconds: m.duration, w: m.videoWidth ?? 0, h: m.videoHeight ?? 0, broken: false })); if (Number.isFinite(m.duration)) done(); else { m.currentTime = 1e7; m.addEventListener("timeupdate", () => { m.currentTime = 0; done(); }, { once: true }); } },
    onTimeUpdate: (e) => { const at = e.currentTarget.currentTime; setS((x) => ({ ...x, at })); }, onPlay: () => setS((x) => ({ ...x, playing: true })), onPause: () => setS((x) => ({ ...x, playing: false })), onError: () => setS((x) => ({ ...x, broken: true })),
  };
  useEffect(() => { // smoother than timeupdate while it plays
    if (!s.playing) return undefined;
    let id = 0;
    const go = () => { const m = ref.current; if (m) setS((x) => (x.at === m.currentTime ? x : { ...x, at: m.currentTime })); id = requestAnimationFrame(go); };
    id = requestAnimationFrame(go);
    return () => cancelAnimationFrame(id);
  }, [s.playing, ref]);
  return [s, on];
}
