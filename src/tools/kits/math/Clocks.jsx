// Stopwatch and countdown: both read the clock, neither counts.
import { useMemo } from "react";
import { Flag, Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton } from "../../parts/actions";
import Fields from "../../parts/Fields";
import Note from "../../parts/Note";
import { usePageKeys } from "../../parts/pageKeys";
import { startValues } from "../../parts/values";
import { spell } from "./dates.js";
import { between, day, dayNumber, daysAndRest, fromNumber, iso, say, today } from "./days.js";
import { count } from "./say.js";
import { useNow, useTab } from "./Timers";
import "./look.css";
import "./timers.css";

/** 83.456 -> ["1:23", ".45"] */
const exact = (s) => { const t = Math.floor(s * 100 + 1e-6), h = Math.floor(t / 360000), m = Math.floor(t / 6000) % 60, sec = Math.floor(t / 100) % 60; return [`${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(sec).padStart(2, "0")}`, `.${String(t % 100).padStart(2, "0")}`]; };
const round = (share, r) => { const a = share * 2 * Math.PI; return [100 + r * Math.sin(a), 100 - r * Math.cos(a)].map((v) => v.toFixed(2)); };
/** The face of a stopwatch: sixty seconds around the edge, the minutes of an hour on the thin ring, and a mark for each lap. */
function Dial({ gone, laps, children }) {
  const at = (gone % 60) / 60, [tx, ty] = round(at, 97), [bx, by] = round(at, 84.5), min = (gone % 3600) / 3600, all = 2 * Math.PI * 66;
  return (
    <div className="ma-dial">
      <svg viewBox="0 0 200 200" aria-hidden>
        <circle className="ma-dial-face" cx="100" cy="100" r="97" />
        {Array.from({ length: 60 }, (_, i) => { const [x1, y1] = round(i / 60, 93), [x2, y2] = round(i / 60, i % 5 ? 89 : 85); return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} data-five={i % 5 ? undefined : true} />; })}
        {Array.from({ length: 12 }, (_, i) => { const [x, y] = round(i / 12, 78); return <text key={i} x={x} y={y} textAnchor="middle" dominantBaseline="central">{i * 5 || 60}</text>; })}
        <circle className="ma-dial-ring" cx="100" cy="100" r="66" /><circle className="ma-dial-min" cx="100" cy="100" r="66" transform="rotate(-90 100 100)" style={{ strokeDasharray: all, strokeDashoffset: all * (1 - min) }} />
        {laps.slice(-60).map((l) => { const [x1, y1] = round((l.at % 60) / 60, 97), [x2, y2] = round((l.at % 60) / 60, 86); return <line key={l.n} className="ma-dial-lap" data-is={l.is} x1={x1} y1={y1} x2={x2} y2={y2} />; })}
        <line className="ma-dial-hand" x1={bx} y1={by} x2={tx} y2={ty} />
      </svg>
      <div>{children}</div>
    </div>
  );
}
export const stopwatch = {
  kind: "page", start: { from: 0, before: 0, laps: [] }, titleOf: (s) => `${s.laps.length} laps`,
  Page({ work }) {
    const { state: s, set } = work, runs = s.from > 0, now = useNow(runs, 40), gone = s.before + (runs ? Math.max(0, now - s.from) / 1000 : 0);
    const change = (more) => set((x) => ({ ...x, ...more })), real = () => s.before + (runs ? (Date.now() - s.from) / 1000 : 0), [big, small] = exact(gone);
    useTab(runs ? big : "");
    const laps = s.laps.map((t, i) => ({ n: i + 1, at: t, long: t - (s.laps[i - 1] ?? 0) })), sorted = [...laps].sort((a, b) => a.long - b.long), far = Math.max(...laps.map((l) => l.long), 0.01);
    if (laps.length > 1) { sorted[0].is = "best"; sorted.at(-1).is = "worst"; }
    const flip = () => change(runs ? { from: 0, before: real() } : { from: Date.now() }), lap = () => s.laps.length < 999 && change({ laps: [...s.laps, real()] });
    usePageKeys({ space: flip, enter: runs ? lap : undefined });
    return (
      <div className="tl-panel ma-timer">
        <div className="ma-runner">
          <Dial gone={gone} laps={laps}>
            <p className="ma-watch" role="timer" aria-label="Time so far" style={{ "--len": big.length }}>{big}<small>{small}</small></p>
            <p className="ma-then">{laps.length ? `lap ${laps.length + 1}: ${exact(Math.max(0, gone - laps.at(-1).at)).join("")}` : runs ? "running" : s.before ? "stopped" : "ready"}</p>
          </Dial>
          <div className="tl-actions ma-keys">
            <Button variant="primary" className="!min-h-[52px] !px-7" onClick={flip} icon={runs ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}>{runs ? "Stop" : s.before ? "Go on" : "Start"}</Button>
            {runs && <Button variant="secondary" className="!min-h-[52px]" disabled={s.laps.length > 998} onClick={lap} icon={<Flag size={17} aria-hidden />}>Lap</Button>}
            {!runs && s.before > 0 && <Button variant="secondary" className="!min-h-[52px]" onClick={() => change({ before: 0, laps: [] })} icon={<RotateCcw size={17} aria-hidden />}>Reset</Button>}
          </div>
          <p className="tl-hint ma-keyhint">The space bar starts and stops, Enter takes a lap.</p>
          {laps.length > 0 && (
            <>
              <ol className="ma-laps" reversed aria-label="Laps">{[...laps].reverse().slice(0, 200).map((l) => <li key={l.n} data-is={l.is} style={{ "--long": l.long / far }}><small>Lap {l.n}</small><b>{exact(l.long).join("")}</b><span>{exact(l.at).join("")}</span><small>{l.is === "best" ? "fastest" : l.is === "worst" ? "slowest" : ""}</small></li>)}</ol>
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
