// Stopwatch and countdown: both read the clock, neither counts.
import { useMemo } from "react";
import { Flag, Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton } from "../../parts/actions";
import Fields from "../../parts/Fields";
import Note from "../../parts/Note";
import { startValues } from "../../parts/values";
import { spell } from "./dates.js";
import { between, day, dayNumber, daysAndRest, fromNumber, iso, say, today } from "./days.js";
import { count } from "./say.js";
import { useNow, useTab } from "./Timers";
import "./look.css";
import "./timers.css";

/** 83.456 -> ["1:23", ".45"] */
const exact = (s) => { const t = Math.floor(s * 100 + 1e-6), h = Math.floor(t / 360000), m = Math.floor(t / 6000) % 60, sec = Math.floor(t / 100) % 60; return [`${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(sec).padStart(2, "0")}`, `.${String(t % 100).padStart(2, "0")}`]; };
export const stopwatch = {
  kind: "page", start: { from: 0, before: 0, laps: [] }, titleOf: (s) => `${s.laps.length} laps`,
  Page({ work }) {
    const { state: s, set } = work, runs = s.from > 0, now = useNow(runs, 40), gone = s.before + (runs ? Math.max(0, now - s.from) / 1000 : 0);
    const change = (more) => set((x) => ({ ...x, ...more })), real = () => s.before + (runs ? (Date.now() - s.from) / 1000 : 0), [big, small] = exact(gone);
    useTab(runs ? big : "");
    const laps = s.laps.map((t, i) => ({ n: i + 1, at: t, long: t - (s.laps[i - 1] ?? 0) })), sorted = [...laps].sort((a, b) => a.long - b.long), best = laps.length > 1 && sorted[0].n, worst = laps.length > 1 && sorted.at(-1).n;
    return (
      <div className="tl-panel ma-timer">
        <div className="ma-runner">
          <p className="ma-watch" role="timer" aria-label="Time so far">{big}<small>{small}</small></p>
          <div className="tl-actions ma-keys">
            <Button variant="primary" className="!min-h-[52px] !px-7" onClick={() => change(runs ? { from: 0, before: real() } : { from: Date.now() })} icon={runs ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}>{runs ? "Stop" : s.before ? "Go on" : "Start"}</Button>
            {runs && <Button variant="secondary" className="!min-h-[52px]" disabled={s.laps.length > 998} onClick={() => change({ laps: [...s.laps, real()] })} icon={<Flag size={17} aria-hidden />}>Lap</Button>}
            {!runs && s.before > 0 && <Button variant="secondary" className="!min-h-[52px]" onClick={() => change({ before: 0, laps: [] })} icon={<RotateCcw size={17} aria-hidden />}>Reset</Button>}
          </div>
          {laps.length > 0 && (
            <>
              <ol className="ma-laps" reversed aria-label="Laps">{[...laps].reverse().slice(0, 200).map((l) => <li key={l.n} data-is={l.n === best ? "best" : l.n === worst ? "worst" : undefined}><small>Lap {l.n}</small><b>{exact(l.long).join("")}</b><span>{exact(l.at).join("")}</span><small>{l.n === best ? "fastest" : l.n === worst ? "slowest" : ""}</small></li>)}</ol>
              <CopyButton label="Copy laps" text={["Lap,Time,Total", ...laps.map((l) => `${l.n},${exact(l.long).join("")},${exact(l.at).join("")}`)].join("\n")} />
            </>
          )}
        </div>
      </div>
    );
  },
};

const FIELDS = [
  { id: "name", label: "What for?", type: "text", default: "New Year", wide: true },
  { id: "date", label: "Date", type: "date", default: iso(dayNumber(fromNumber(today()).y + 1, 1, 1)) }, { id: "time", label: "Time", type: "time", default: "00:00" },
];
export const countdownToDate = {
  kind: "page", start: { values: startValues(FIELDS) }, titleOf: (s) => s.values.name,
  Page({ work }) {
    const { values: v } = work.state, now = useNow(true, 250);
    const got = useMemo(() => { try { const n = day(v.date), { y, m, d } = fromNumber(n), [h, mi] = (v.time || "00:00").split(":").map(Number); const at = new Date(2000, m - 1, d, h, mi); at.setFullYear(y, m - 1, d); return { n, at: at.getTime() }; } catch (e) { return { error: e.message }; } }, [v.date, v.time]);
    const second = Math.floor((now || Date.now()) / 1000) * 1000, past = got.at < second, { days, rest } = got.error ? { days: 0, rest: 0 } : daysAndRest(Math.min(got.at, second), Math.max(got.at, second)), s = Math.round(rest / 1000), parts = [[days, "days"], [Math.floor(s / 3600), "hours"], [Math.floor(s / 60) % 60, "minutes"], [s % 60, "seconds"]], n = got.n - today();
    return (
      <div className="tl-bench" data-form>
        <div className="tl-panel"><Fields fields={FIELDS} values={v} onChange={(values) => work.set((x) => ({ ...x, values }))} /></div>
        <div className="tl-panel">
          {got.error ? <Note kind="error">{got.error}</Note> : (
            <>
              <p className="tl-label">{past ? `Since ${v.name || "then"}` : `Until ${v.name || "then"}`}</p>
              <div className="ma-until mt-3" role="timer" aria-label={past ? "Time since then" : "Time left"}>{parts.map(([k, name]) => <div key={name}><b>{k.toLocaleString("en-US")}</b><span>{k === 1 ? name.slice(0, -1) : name}</span></div>)}</div>
              <ul className="tl-rows mt-5">
                <li><span>The day</span><b>{say(got.n)}</b></li>
                {n !== 0 && <li><span>By the calendar</span><b>{`${spell(between(Math.min(got.n, today()), Math.max(got.n, today())))}${past ? " ago" : ""}`}</b></li>}
                {Math.abs(n) > 6 && <li><span>In weeks</span><b>{`${count(Math.floor(Math.abs(n) / 7), "week")}${n % 7 ? ` and ${count(Math.abs(n) % 7, "day")}` : ""}`}</b></li>}
                {n > 0 && <li><span>Nights to sleep</span><b>{n.toLocaleString("en-US")}</b></li>}
              </ul>
            </>
          )}
        </div>
      </div>
    );
  },
};
