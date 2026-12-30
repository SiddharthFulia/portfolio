// What stands above the settings of the film tools: the film with handles for a
// part of it, a frame to crop, or turned the way it will come out.
import { useEffect, useRef } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "../../../components/ui";
import Note from "../../parts/Note";
import { clockOf, lasting, secondsIn } from "./clock.js";
import { RATIOS, TURNS, frameIn, pulled } from "./frames.js";
import Strip, { usePlayer } from "./strip";
import "./md.css";

const shows = (file) => /^(video|audio)\//.test(file.type);
const Blind = () => <Note className="mb-4">This browser can't show the file, but our server can still open it. Write the numbers below.</Note>;

/** A film or a sound with a part marked. `most`: the longest part, `first`: how long the part is at the start. */
export const partStage = ({ most = Infinity, first = Infinity } = {}) => function PartStage({ file, url, values, onChange }) {
  const player = useRef(null), [m, on] = usePlayer(player), film = file.type.startsWith("video/");
  const a = secondsIn(values.from) || 0, b = secondsIn(values.to), from = Math.min(a, Math.max(0, m.seconds - 0.05)), to = Math.min(m.seconds, Number.isFinite(b) && b > from && String(values.to).trim() ? b : m.seconds);
  useEffect(() => { if (m.seconds && !String(values.to).trim() && m.seconds > first) onChange({ to: clockOf(Math.min(m.seconds, from + first), 1) }); }, [m.seconds]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (m.playing && m.at >= to - 0.02) { player.current.pause(); player.current.currentTime = from; } }, [m.at, m.playing, from, to]);
  if (m.broken || !shows(file)) return <Blind />;
  if (!url) return null;
  const range = ([x, y], which) => {
    if (y - x > most) { if (which === "from") y = x + most; else x = y - most; }
    onChange({ from: clockOf(x, 2), to: y >= m.seconds - 0.005 ? "" : clockOf(y, 2) });
    player.current.pause(); player.current.currentTime = which === "from" ? x : y;
  };
  const Player = film ? "video" : "audio";
  const play = () => { const p = player.current; if (m.playing) { p.pause(); return; } if (p.currentTime < from || p.currentTime >= to - 0.05) p.currentTime = from; p.play().catch(() => {}); };
  return (
    <div className="md-stage">
      <Player ref={player} src={url} playsInline preload="auto" className={film ? "md-film" : undefined} onClick={play} aria-label={file.name} {...on} />
      {m.seconds > 0 && (
        <>
          <Strip url={url} film={film} seconds={m.seconds} from={from} to={to} at={m.at} onRange={range} onSeek={(t) => { player.current.currentTime = t; }}>{<i className="md-strip-plain" />}</Strip>
          <div className="md-stage-line">
            <Button variant="secondary" onClick={play} icon={m.playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}>{m.playing ? "Pause" : "Play the part"}</Button>
            <p className="tl-hint"><b>{lasting(to - from)}</b> of {lasting(m.seconds)}</p>
          </div>
        </>
      )}
    </div>
  );
};

// ── Crop ──────────────────────────────────────────────────────
export function CropStage({ file, url, values, onChange }) {
  const player = useRef(null), box = useRef(null), [m, on] = usePlayer(player), ratio = RATIOS[values.ratio] ?? 0;
  const own = ["x", "y", "w", "h"].map((k) => Number(values[k])), given = own.every(Number.isFinite) && own[2] > 0;
  const f = m.w ? frameIn(given ? { x: own[0], y: own[1], w: own[2], h: own[3] } : { x: m.w * 0.1, y: m.h * 0.1, w: m.w * 0.8, h: m.h * 0.8 }, m.w, m.h, given ? 0 : ratio) : null;
  const say = (n) => onChange({ x: String(n.x), y: String(n.y), w: String(n.w), h: String(n.h) });
  useEffect(() => { if (m.w) say(given ? f : frameIn({ x: 0, y: 0, ...f }, m.w, m.h, ratio)); }, [m.w, m.h]); // eslint-disable-line react-hooks/exhaustive-deps
  const was = useRef(ratio);
  useEffect(() => { // another shape: as large as it can be, around the same middle
    if (!m.w || was.current === ratio) return;
    was.current = ratio;
    if (ratio) { const w = Math.min(m.w, m.h * ratio), h = w / ratio, cx = f.x + f.w / 2, cy = f.y + f.h / 2; say(frameIn({ x: cx - w / 2, y: cy - h / 2, w, h }, m.w, m.h, ratio)); }
  }, [ratio, m.w]); // eslint-disable-line react-hooks/exhaustive-deps
  if (m.broken || !shows(file)) return <Blind />;
  if (!url) return null;
  const start = (side) => (e) => {
    e.preventDefault(); e.stopPropagation();
    const el = e.currentTarget, k = m.w / box.current.getBoundingClientRect().width, from = [e.clientX, e.clientY];
    el.setPointerCapture(e.pointerId);
    const move = (q) => say(pulled(f, side, (q.clientX - from[0]) * k, (q.clientY - from[1]) * k, m.w, m.h, ratio));
    const end = () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", end); el.removeEventListener("pointercancel", end); };
    el.addEventListener("pointermove", move); el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
  };
  const key = (side) => (e) => { const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); const q = e.shiftKey ? 10 : 1; say(pulled(f, side, d[0] * q, d[1] * q, m.w, m.h, ratio)); } };
  const p = (n, of) => `${(100 * n) / of}%`;
  return (
    <div className="md-stage">
      <div ref={box} className="md-crop" style={m.w ? { aspectRatio: `${m.w} / ${m.h}`, "--r": m.w / m.h } : undefined}>
        <video ref={player} src={url} muted loop playsInline preload="auto" aria-label={file.name} {...on} />
        {f && (
          <div className="md-frame" role="group" tabIndex={0} aria-label="The part that stays. Move it with the arrow keys." onPointerDown={start("all")} onKeyDown={key("all")} style={{ left: p(f.x, m.w), top: p(f.y, m.h), width: p(f.w, m.w), height: p(f.h, m.h) }}>
            {["nw", "ne", "sw", "se"].map((s) => <Button variant="bare" key={s} className="md-corner" data-side={s} aria-label={`${{ n: "Upper", s: "Lower" }[s[0]]} ${{ w: "left", e: "right" }[s[1]]} corner`} onPointerDown={start(s)} onKeyDown={key(s)} />)}
          </div>
        )}
      </div>
      <div className="md-stage-line">
        <Button variant="secondary" onClick={() => (m.playing ? player.current.pause() : player.current.play().catch(() => {}))} icon={m.playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}>{m.playing ? "Pause" : "Play"}</Button>
        {f && <p className="tl-hint"><b>{f.w} x {f.h}</b> of {m.w} x {m.h} pixels</p>}
      </div>
    </div>
  );
}

// ── Turn, speed ───────────────────────────────────────────────
export function TurnStage({ file, url, values }) {
  const player = useRef(null), [m, on] = usePlayer(player), t = TURNS[values.how] ?? TURNS.right, side = t.turn % 180 !== 0;
  if (m.broken || !shows(file)) return <Blind />;
  if (!url) return null;
  const W = side ? m.h : m.w, H = side ? m.w : m.h;
  return (
    <div className="md-stage">
      <div className="md-turn" style={m.w ? { aspectRatio: `${W} / ${H}`, "--r": W / H } : undefined}>
        <video ref={player} src={url} muted loop autoPlay playsInline preload="auto" aria-label={`${file.name} as it will be`} {...on} style={{ width: side ? `${(100 * H) / W}%` : "100%", height: side ? `${(100 * W) / H}%` : "100%", transform: `translate(-50%, -50%) rotate(${t.turn}deg) scale(${t.flip === "h" ? -1 : 1}, ${t.flip === "v" ? -1 : 1})` }} />
      </div>
      <p className="tl-hint">{m.w ? `This is how it will look: ${W} x ${H} pixels.` : ""}</p>
    </div>
  );
}
export function SpeedStage({ file, url, values }) {
  const player = useRef(null), [m, on] = usePlayer(player);
  useEffect(() => { const p = player.current; if (p) { p.playbackRate = Number(values.speed); p.preservesPitch = !!values.keepPitch; } }, [values.speed, values.keepPitch, m.seconds]);
  if (m.broken || !shows(file)) return <Blind />;
  if (!url) return null;
  return (
    <div className="md-stage">
      <video ref={player} src={url} controls playsInline preload="metadata" className="md-film" aria-label={file.name} {...on} />
      <p className="tl-hint">{m.seconds > 0 && <>Play it to see and hear the new speed. It takes <b>{lasting(m.seconds / values.speed)}</b> instead of {lasting(m.seconds)}.</>}</p>
    </div>
  );
}
