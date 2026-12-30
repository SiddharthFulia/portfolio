// A teleprompter: text that moves up the screen while somebody reads it aloud.
import { useCallback, useEffect, useRef, useState } from "react";
import { Expand, Pause, Play, RotateCcw, Shrink } from "lucide-react";
import { Button, Slider } from "../../../components/ui";
import Fields from "../../parts/Fields";
import { useFreeKeys } from "../../parts/pageKeys";
import { clockOf } from "./clock.js";
import { useAwake } from "./devices.js";
import { useCountdown } from "./recorders";
import "./md.css";

const SAMPLE = "Good morning, and thank you for coming.\n\nToday I want to tell you about a small idea that changed how we work.\n\nIt began on a Monday, with a question nobody could answer: why does this take us three days?\n\nWe wrote down every step. There were nineteen of them. Eleven were waiting.\n\nSo we asked the next question: what would happen if we stopped waiting?\n\n(Pause)\n\nWe tried it for one week. What took three days now took one morning.\n\nI will show you how, and I will show you what went wrong on the way.";
const fields = [
  { id: "speed", label: "Speed", type: "slider", min: 40, max: 260, step: 5, unit: " words a minute", default: 130 }, { id: "size", label: "Size of the letters", type: "slider", min: 24, max: 110, step: 2, unit: " px", default: 52 },
  { id: "margin", label: "Margin", type: "slider", min: 0, max: 35, unit: "%", default: 8 }, { id: "mirror", label: "Mirror it", hint: "For a glass in front of the camera", type: "switch" }, { id: "wait", label: "Count down from three", type: "switch", default: true },
];
export const countWords = (s) => (s.trim().match(/\S+/g) ?? []).length;

export const teleprompter = {
  kind: "page", start: { text: SAMPLE }, fields, titleOf: (s) => s.text.trim().split(/\s+/).slice(0, 8).join(" ") || "Teleprompter",
  Page({ work }) {
    const { state: { text, values }, set } = work, stage = useRef(null), roll = useRef(null), y = useRef(0), [run, setRun] = useState(false), [big, setBig] = useState(false), [left, count, cancel] = useCountdown(), [done, setDone] = useState(0), words = countWords(text), now = useRef({});
    useAwake(run);
    const most = () => roll.current?.offsetHeight ?? 1;
    const place = useCallback(() => { const m = most(); y.current = Math.max(0, Math.min(m, y.current)); if (roll.current) roll.current.style.transform = `translateY(${-y.current}px)`; setDone(y.current / m); }, []);
    const start = () => { if (run || left) { cancel(); setRun(false); return; } if (y.current >= most() - 2) y.current = 0; count(values.wait ? 3 : 0, () => setRun(true)); };
    now.current = { start, values, words };
    useEffect(() => {
      if (!run) return undefined;
      let last = performance.now(), raf = 0;
      const tick = (t) => { const { values: v, words: w } = now.current; y.current += (Math.min(200, t - last) / 1000) * (most() / Math.max(1, w)) * (v.speed / 60); last = t; place(); if (y.current >= most()) setRun(false); else raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(raf);
    }, [run, place]);
    useEffect(place, [text, values.size, values.margin, big, place]);
    useEffect(() => { const f = () => setBig(document.fullscreenElement === stage.current); document.addEventListener("fullscreenchange", f); return () => document.removeEventListener("fullscreenchange", f); }, []);
    const free = useFreeKeys();
    useEffect(() => {
      const key = (e) => {
        if (e.target.closest("input, textarea, select, [role=slider]") || (e.target.closest("button") && (e.key === "Enter" || (e.key === " " && !free(e.target)))) || e.ctrlKey || e.metaKey) return;
        const v = now.current.values;
        if (e.key === " ") now.current.start(); else if (e.key === "ArrowUp" || e.key === "ArrowDown") set((s) => ({ ...s, values: { ...s.values, speed: Math.max(40, Math.min(260, v.speed + (e.key === "ArrowUp" ? 5 : -5))) } })); else if (e.key === "ArrowLeft" || e.key === "ArrowRight") { y.current += e.key === "ArrowLeft" ? -v.size * 1.4 : v.size * 1.4; place(); } else return;
        e.preventDefault();
      };
      window.addEventListener("keydown", key); return () => window.removeEventListener("keydown", key);
    }, [set, place, free]);
    const full = () => { if (document.fullscreenElement) document.exitFullscreen(); else stage.current.requestFullscreen?.().catch(() => {}); };
    const drag = useRef(null), secs = (words / values.speed) * 60;
    return (
      <div className="md-page">
        <div ref={stage} className="md-prompt" data-theme="dark" data-big={big || undefined}>
          <div className="md-prompt-view" onPointerDown={(e) => { if (e.button) return; drag.current = [e.clientY, y.current, false]; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={(e) => { const d = drag.current; if (!d) return; if (Math.abs(e.clientY - d[0]) > 5) d[2] = true; if (d[2]) { y.current = d[1] - (e.clientY - d[0]); place(); } }} onPointerUp={() => { const d = drag.current; drag.current = null; if (d && !d[2]) start(); }} onPointerCancel={() => { drag.current = null; }}>
            <i className="md-prompt-line" aria-hidden />
            <div className="md-prompt-box" style={{ transform: values.mirror ? "scaleX(-1)" : undefined }}><div ref={roll} data-preview style={{ fontSize: big ? `${values.size}px` : `min(${values.size}px, 12vw)`, paddingInline: `${values.margin}%` }}>{text.trim() || "Write your text below."}</div></div>
            {left > 0 && <b className="md-count" role="status">{left}</b>}
          </div>
          <div className="md-prompt-bar">
            <Button variant="primary" className="!min-h-[48px] !px-5" disabled={!words} onClick={start} icon={run || left ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />}>{run || left ? "Pause" : "Start"}</Button>
            <Button variant="ghost" onClick={() => { cancel(); setRun(false); y.current = 0; place(); }} icon={<RotateCcw size={17} aria-hidden />} aria-label="Back to the beginning" />
            <span className="md-prompt-left" role="timer">{clockOf(secs * (1 - done), 0)} left</span>
            <div className="md-prompt-speed"><Slider min={40} max={260} step={5} value={values.speed} onChange={(v) => set({ values: { ...values, speed: v } })} aria-label="Speed in words a minute" /></div>
            <Button variant="ghost" onClick={full} icon={big ? <Shrink size={17} aria-hidden /> : <Expand size={17} aria-hidden />}>{big ? "Smaller" : "Full screen"}</Button>
          </div>
        </div>
        <div className="tl-bench md-prompt-edit" data-two>
          <div className="tl-panel"><label className="tl-label" htmlFor="md-script">Your text</label><textarea id="md-script" className="tl-input tl-area" rows={11} value={text} onChange={(e) => set({ text: e.target.value })} /><p className="tl-hint">{words.toLocaleString("en-US")} words, {clockOf(secs, 0)} at this speed. Space starts and pauses, the arrows up and down change the speed, left and right jump by a line.</p></div>
          <div className="tl-panel"><Fields fields={fields} values={values} onChange={(v) => set({ values: v })} /></div>
        </div>
      </div>
    );
  },
};
