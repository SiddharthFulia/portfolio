// A metronome. A timer that wakes up often plans the next beats on the clock
// of the sound card: they stay even when the page is busy.
import { useEffect, useRef, useState } from "react";
import { Minus, Pause, Play, Plus } from "lucide-react";
import { Button, Slider } from "../../../components/ui";
import { usePageKeys } from "../../parts/pageKeys";
import { beat, sounds } from "./sound.js";
import { useAwake } from "./Timers";
import "./look.css";
import "./timers.css";

const NAMES = [[40, "Grave"], [60, "Largo"], [66, "Larghetto"], [76, "Adagio"], [108, "Andante"], [120, "Moderato"], [156, "Allegro"], [176, "Vivace"], [200, "Presto"], [999, "Prestissimo"]];
/** The tempo of taps, from their moments in milliseconds: the last eight, and a pause of two seconds begins again. */
export function tapTempo(taps) {
  let from = taps.length - 1; while (from > 0 && taps.length - from < 9 && taps[from] - taps[from - 1] < 2000) from--;
  const some = taps.slice(from); return some.length < 2 ? null : Math.max(20, Math.min(300, Math.round((60000 * (some.length - 1)) / (some.at(-1) - some[0]))));
}
export const tempoName = (bpm) => NAMES.find(([top]) => bpm < top)[1];
const BARS = [1, 2, 3, 4, 5, 6, 7, 8], PARTS = [[1, "Quarters"], [2, "Eighths"], [3, "Triplets"], [4, "Sixteenths"]];

export const metronome = {
  kind: "page", start: { bpm: 100, bar: 4, part: 1, first: true }, titleOf: (s) => `${s.bpm} beats, ${s.bar} in a bar`,
  Page({ work }) {
    const { state: s, set } = work, [runs, setRuns] = useState(false), [at, setAt] = useState(-1), now = useRef(s), arm = useRef(null), taps = useRef([]), [tapped, setTapped] = useState(0), [silent, setSilent] = useState(false);
    now.current = s;
    const change = (more) => set((x) => ({ ...x, ...more })), tempo = (n) => change({ bpm: Math.max(20, Math.min(300, Math.round(n))) });
    const flip = () => { sounds(); setRuns((r) => !r); };
    const tap = () => { const t = performance.now(), last = taps.current.at(-1); taps.current = [...(last && t - last < 2000 ? taps.current : []), t].slice(-9); setTapped(taps.current.length); const n = tapTempo(taps.current); if (n) tempo(n); };
    useAwake(runs); usePageKeys({ space: flip });
    useEffect(() => {
      if (!runs) { setAt(-1); return undefined; }
      const c = sounds(), planned = [], calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches, rod = arm.current; let n = 0, next = 0, side = 1, frame, here = true;
      if (!c) { setRuns(false); setSilent(true); return undefined; }
      const plan = () => {
        if (c.state !== "running") return;
        if (!next || next < c.currentTime - 0.5) next = c.currentTime + 0.08;
        // far ahead while the tab is hidden, because it then wakes up only once a second
        while (next < c.currentTime + (document.hidden ? 1.6 : 0.15)) {
          const { bpm, bar, part, first } = now.current, k = n % (bar * part), full = k % part === 0;
          beat(next, first && k === 0, full ? 1 : 0.4); if (full) { planned.push([next, k / part, side]); side = -side; }
          next += 60 / bpm / part; n++;
        }
      };
      const look = () => { while (planned.length > 1 && planned[1][0] <= c.currentTime) planned.shift(); if (planned[0]?.[0] <= c.currentTime) { setAt(planned[0][1]); if (!calm) rod.setAttribute("transform", `rotate(${(planned[0][2] * 24 * Math.sin(Math.min(1, ((c.currentTime - planned[0][0]) * now.current.bpm) / 60) * Math.PI)).toFixed(2)} 60 104)`); } if (here) frame = requestAnimationFrame(look); };
      const t = setInterval(plan, 25);
      c.resume().then(() => { if (here) { plan(); look(); } }, () => {}); document.addEventListener("visibilitychange", plan);
      return () => { here = false; rod.setAttribute("transform", "rotate(0 60 104)"); clearInterval(t); cancelAnimationFrame(frame); document.removeEventListener("visibilitychange", plan); };
    }, [runs]);
    // as on a real one, the weight sits high for a slow tempo and low for a fast one
    const high = 26 + ((s.bpm - 20) / 280) * 50;
    return (
      <div className="tl-panel ma-timer">
        <div className="ma-runner">
          <svg viewBox="0 0 120 122" className="ma-swing" aria-hidden>
            <path d="M42 8h36l22 104a5 5 0 0 1-5 6H25a5 5 0 0 1-5-6z" />{Array.from({ length: 9 }, (_, i) => <line key={i} className="ma-swing-scale" x1={i % 2 ? 56 : 53} x2={i % 2 ? 64 : 67} y1={24 + i * 7.5} y2={24 + i * 7.5} />)}
            <g ref={arm}><line x1="60" y1="104" x2="60" y2="14" /><path d={`M52 ${high}h16l-3 13h-10z`} /></g><circle cx="60" cy="104" r="4.5" />
          </svg>
          <ol className="ma-beats" aria-hidden>{Array.from({ length: s.bar }, (_, i) => <li key={i} data-first={(s.first && i === 0) || undefined} data-on={i === at || undefined} />)}</ol>
          <div className="ma-bpm">
            <Button variant="secondary" className="!min-h-[52px] !min-w-[52px] !px-0" aria-label="One beat slower" onClick={() => tempo(s.bpm - 1)} icon={<Minus size={20} aria-hidden />} />
            <p><b role="status">{s.bpm}</b><span>beats a minute, {tempoName(s.bpm).toLowerCase()}</span></p>
            <Button variant="secondary" className="!min-h-[52px] !min-w-[52px] !px-0" aria-label="One beat faster" onClick={() => tempo(s.bpm + 1)} icon={<Plus size={20} aria-hidden />} />
          </div>
          <div className="ma-set"><Slider min={20} max={300} value={s.bpm} onChange={tempo} aria-label="Beats a minute" /></div>
          <div className="tl-actions ma-keys">
            <Button variant="primary" className="!min-h-[64px] !px-9" onClick={flip} icon={runs ? <Pause size={19} aria-hidden /> : <Play size={19} aria-hidden />}>{runs ? "Stop" : "Start"}</Button>
            <Button variant="bare" className="ma-tap" onPointerDown={tap} onClick={(e) => { if (!e.detail) tap(); }}>Tap the tempo{" "}<small>{tapped > 1 ? `${tapped} taps` : tapped ? "once more" : "in time with a song"}</small></Button>
          </div>
          {silent && <p className="tl-hint" role="status">This browser can't play sounds, so there is nothing to hear.</p>}
          <div className="ma-beat-set">
            <div role="group" aria-label="Beats in a bar"><p className="tl-label">Beats in a bar</p><div className="ma-chips">{BARS.map((n) => <Button variant="bare" key={n} aria-pressed={s.bar === n} onClick={() => change({ bar: n })}>{n}</Button>)}</div></div>
            <div role="group" aria-label="Each beat in"><p className="tl-label">Each beat in</p><div className="ma-chips">{PARTS.map(([n, name]) => <Button variant="bare" key={n} aria-pressed={s.part === n} onClick={() => change({ part: n })}>{name}</Button>)}</div></div>
          </div>
          <div className="ma-chips"><Button variant="bare" aria-pressed={s.first} onClick={() => change({ first: !s.first })}>Stress the first beat</Button></div>
          <p className="tl-hint">The names of the tempos are a custom, every book draws the lines a little differently.<span className="ma-keyhint"> The space bar starts and stops.</span></p>
        </div>
      </div>
    );
  },
};
