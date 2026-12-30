// What a meeting costs while it runs.
import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "../../../components/ui";
import Fields from "../../parts/Fields";
import Note, { saying } from "../../parts/Note";
import { ask, cash, whole } from "./ask.js";
import "./bz.css";

const fields = [
  { id: "people", label: "People", type: "slider", min: 1, max: 60, default: 7 },
  { id: "by", label: "I know", type: "choice", options: [["year", "Pay in a year"], ["hour", "Cost of an hour"]] },
  { id: "pay", label: "Average pay in a year", type: "number", default: "52000", when: (v) => v.by === "year" }, { id: "hour", label: "One person costs, for an hour", type: "number", default: "45", when: (v) => v.by === "hour" },
  { id: "more", label: "Employer's costs on top", type: "slider", min: 0, max: 100, step: 5, default: 25, unit: "%", when: (v) => v.by === "year" },
  { id: "plan", label: "Planned", type: "slider", min: 5, max: 240, step: 5, default: 45, unit: " min" }, { id: "often", label: "Meetings like this in a year", type: "slider", min: 1, max: 260, default: 46 },
];
/** What one second costs. 1,760 hours are 220 days of 8 hours. */
export function perSecond(v) {
  const hour = v.by === "hour" ? ask(v.hour, "Write what one person costs for an hour, for example 45.", { least: 0 }) : (ask(v.pay, "Write the average pay in a year, for example 52000.", { least: 0 }) * (1 + v.more / 100)) / 1760;
  return (hour * v.people) / 3600;
}
const clock = (s) => `${Math.floor(s / 3600) ? `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}` : Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const DAY = 86400;

export const meetingCost = {
  kind: "page", fields, start: { from: 0, before: 0 }, titleOf: (s) => `${s.values?.people} people`,
  Page({ work }) {
    const { state: s, set } = work, [now, setNow] = useState(Date.now());
    const runs = s.from > 0;
    useEffect(() => { if (!runs) return undefined; setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 200); return () => clearInterval(t); }, [runs]);
    const gone = Math.min(DAY, s.before + (runs ? Math.max(0, now - s.from) / 1000 : 0)), planned = s.values.plan * 60, over = gone > planned;
    let each = 0, error = null;
    try { each = perSecond(s.values); } catch (e) { error = saying(e); }
    const flip = () => (runs ? set((x) => ({ ...x, before: gone, from: 0 })) : set((x) => ({ ...x, from: Date.now() })));
    return (
      <div className="tl-bench bz-maker" data-form>
        <div className="tl-panel"><Fields fields={fields} values={s.values} onChange={(v) => set((x) => ({ ...x, values: v }))} /></div>
        <div className="tl-panel">
          {error ? <Note kind="error">{error}</Note> : (
            <>
              <div className="bz-meter" data-over={over || undefined} data-runs={runs || undefined}>
                <p className="tl-label">{gone ? "This meeting has cost" : "Press start when it begins"}</p>
                <p className="bz-meter-sum">{cash(each * gone)}</p>
                <p className="bz-meter-time">{clock(gone)}{over ? `, ${clock(gone - planned)} longer than planned` : ` of ${clock(planned)}`}</p>
                <div className="bz-meter-bar" role="progressbar" aria-label="Part of the planned time" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round((100 * gone) / planned))}><i style={{ transform: `scaleX(${Math.min(1, gone / planned)})` }} /></div>
              </div>
              <div className="tl-actions">
                <Button variant="primary" className="!min-h-[48px] !px-5" onClick={flip} icon={runs ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />}>{runs ? "Pause" : gone ? "Go on" : "Start"}</Button>
                {gone > 0 && <Button variant="secondary" onClick={() => set((x) => ({ ...x, from: 0, before: 0 }))} icon={<RotateCcw size={16} aria-hidden />}>Back to zero</Button>}
              </div>
              <dl className="tl-stats">
                {[["Each minute", cash(each * 60)], ["As planned", cash(each * planned)], ["In a year", cash(each * planned * s.values.often)], ["Work hours a year", whole((s.values.people * planned * s.values.often) / 3600)]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
              </dl>
              <p className="tl-hint">{s.values.by === "year" ? "A year counts as 1,760 hours: 220 days of 8 hours. " : ""}{s.values.people > 1 ? `One person less would save ${cash((each * planned * s.values.often) / s.values.people)} in a year.` : ""}</p>
            </>
          )}
        </div>
      </div>
    );
  },
};
