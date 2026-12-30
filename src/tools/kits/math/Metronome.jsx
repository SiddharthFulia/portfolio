// A metronome. A timer that wakes up often plans the next beats on the clock
// of the sound card: they stay even when the page is busy.
import { useEffect, useRef, useState } from "react";
import { Minus, Pause, Play, Plus } from "lucide-react";
import { Button, Slider } from "../../../components/ui";
import { beat, sounds } from "./sound.js";
import "./look.css";
import "./timers.css";

const NAMES = [[40, "Grave"], [60, "Largo"], [66, "Larghetto"], [76, "Adagio"], [108, "Andante"], [120, "Moderato"], [156, "Allegro"], [176, "Vivace"], [200, "Presto"], [999, "Prestissimo"]];
export const tempoName = (bpm) => NAMES.find(([top]) => bpm < top)[1];
const BARS = [1, 2, 3, 4, 5, 6, 7, 8], PARTS = [[1, "Quarters"], [2, "Eighths"], [3, "Triplets"], [4, "Sixteenths"]];

export const metronome = {
  kind: "page", start: { bpm: 100, bar: 4, part: 1, first: true }, titleOf: (s) => `${s.bpm} beats, ${s.bar} in a bar`,
  Page({ work }) {
    const { state: s, set } = work, [runs, setRuns] = useState(false), [at, setAt] = useState(-1), now = useRef(s);
    now.current = s;
    const change = (more) => set((x) => ({ ...x, ...more })), tempo = (n) => change({ bpm: Math.max(20, Math.min(300, Math.round(n))) });
    useEffect(() => {
      if (!runs) { setAt(-1); return undefined; }
      const c = sounds(), planned = []; let n = 0, next = 0, frame, here = true;
      if (!c) { setRuns(false); return undefined; }
      const plan = () => {
        if (c.state !== "running") return;
        if (!next || next < c.currentTime - 0.5) next = c.currentTime + 0.08;
        // far ahead while the tab is hidden, because it then wakes up only once a second
        while (next < c.currentTime + (document.hidden ? 1.6 : 0.15)) {
          const { bpm, bar, part, first } = now.current, k = n % (bar * part), full = k % part === 0;
          beat(next, first && k === 0, full ? 1 : 0.4); if (full) planned.push([next, k / part]);
          next += 60 / bpm / part; n++;
        }
      };
      const look = () => { while (planned.length > 1 && planned[1][0] <= c.currentTime) planned.shift(); if (planned[0]?.[0] <= c.currentTime) setAt(planned[0][1]); if (here) frame = requestAnimationFrame(look); };
      const t = setInterval(plan, 25);
      c.resume().then(() => { if (here) { plan(); look(); } }, () => {}); document.addEventListener("visibilitychange", plan);
      return () => { here = false; clearInterval(t); cancelAnimationFrame(frame); document.removeEventListener("visibilitychange", plan); };
    }, [runs]);
    const keys = (e) => { if (e.target.closest("button, input, select, [role=slider]")) return; if (e.key === " ") { e.preventDefault(); setRuns((r) => !r); } };
    return (
      <div className="tl-panel ma-timer" onKeyDown={keys}>
        <div className="ma-runner">
          <ol className="ma-beats" aria-hidden>{Array.from({ length: s.bar }, (_, i) => <li key={i} data-first={(s.first && i === 0) || undefined} data-on={i === at || undefined} />)}</ol>
          <div className="ma-bpm">
            <Button variant="secondary" className="!min-h-[52px] !min-w-[52px] !px-0" aria-label="One beat slower" onClick={() => tempo(s.bpm - 1)} icon={<Minus size={20} aria-hidden />} />
            <p><b role="status">{s.bpm}</b><span>beats a minute, {tempoName(s.bpm).toLowerCase()}</span></p>
            <Button variant="secondary" className="!min-h-[52px] !min-w-[52px] !px-0" aria-label="One beat faster" onClick={() => tempo(s.bpm + 1)} icon={<Plus size={20} aria-hidden />} />
          </div>
          <div className="ma-set"><Slider min={20} max={300} value={s.bpm} onChange={tempo} aria-label="Beats a minute" /></div>
          <Button variant="primary" className="!min-h-[56px] !px-9" onClick={() => { sounds(); setRuns((r) => !r); }} icon={runs ? <Pause size={19} aria-hidden /> : <Play size={19} aria-hidden />}>{runs ? "Stop" : "Start"}</Button>
          <div className="ma-beat-set">
            <div role="group" aria-label="Beats in a bar"><p className="tl-label">Beats in a bar</p><div className="ma-chips">{BARS.map((n) => <button key={n} type="button" aria-pressed={s.bar === n} onClick={() => change({ bar: n })}>{n}</button>)}</div></div>
            <div role="group" aria-label="Each beat in"><p className="tl-label">Each beat in</p><div className="ma-chips">{PARTS.map(([n, name]) => <button key={n} type="button" aria-pressed={s.part === n} onClick={() => change({ part: n })}>{name}</button>)}</div></div>
          </div>
          <div className="ma-chips"><button type="button" aria-pressed={s.first} onClick={() => change({ first: !s.first })}>Stress the first beat</button></div>
        </div>
      </div>
    );
  },
};
