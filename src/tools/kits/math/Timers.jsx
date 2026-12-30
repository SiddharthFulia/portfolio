// Timers that follow the clock and count nothing themselves: what is left is
// worked out from the time of the start, so a sleeping tab, a reload or a slow
// computer make no difference. The sounds are planned ahead for the same reason,
// and planned again when the clock of the sound card has stood still.
//
// A timer is a plan, a list of parts: [{ name, secs, tone, hue }]
import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX } from "lucide-react";
import { Button } from "../../../components/ui";
import Fields from "../../parts/Fields";
import { startValues } from "../../parts/values";
import { num } from "./say.js";
import { ring, soundClock, sounds } from "./sound.js";
import "./look.css";
import "./timers.css";

/** 754 -> "12:34", 4000 -> "1:06:40" */
export const hms = (s) => { const t = Math.max(0, Math.ceil(s - 1e-6)), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60; return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(t % 60).padStart(2, "0")}`; };

export function useNow(runs, every = 200) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!runs) return undefined;
    const tick = () => setNow(Date.now()), t = setInterval(tick, every);
    tick(); document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", tick); };
  }, [runs, every]);
  return runs ? now : 0;
}
/** The name of the tab tells the time as well, and a phone stays awake. */
export function useTab(words) {
  const old = useRef(null);
  useEffect(() => { old.current ??= document.title; document.title = words ? `${words} | Timer` : old.current; }, [words]);
  useEffect(() => () => { if (old.current) document.title = old.current; }, []);
  useAwake(!!words);
}
export function useAwake(on) {
  useEffect(() => {
    if (!on || !navigator.wakeLock) return undefined;
    let lock, here = true;
    const ask = () => { if (!document.hidden) navigator.wakeLock.request("screen").then((l) => { if (here) lock = l; else l.release(); }, () => {}); };
    ask(); document.addEventListener("visibilitychange", ask);
    return () => { here = false; document.removeEventListener("visibilitychange", ask); lock?.release().catch(() => {}); };
  }, [on]);
}

export function Ring({ share, hue = "var(--accent)", children }) {
  const all = 2 * Math.PI * 46;
  return (
    <div className="ma-ring">
      <svg viewBox="0 0 100 100" aria-hidden><circle cx="50" cy="50" r="46" /><circle cx="50" cy="50" r="46" style={{ stroke: hue, strokeDasharray: all, strokeDashoffset: all * (1 - Math.max(0, Math.min(1, share))) }} /></svg>
      <div>{children}</div>
    </div>
  );
}

/** The space bar starts and stops, wherever nothing else wants it. */
export function useKeys(act) {
  const now = useRef(act); now.current = act;
  useEffect(() => {
    const press = (e) => { const k = e.key === " " ? "space" : e.key === "Enter" ? "enter" : ""; if (!k || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("button, a, input, select, textarea, summary, [role=slider], [role=dialog], [contenteditable=true]")) return; if (now.current[k]) { e.preventDefault(); now.current[k](); } };
    document.addEventListener("keydown", press);
    return () => document.removeEventListener("keydown", press);
  }, []);
}
export const clockAt = (ms) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/** What a plan sounds like: [seconds after the start, tune]. Three ticks before each new part, and the last bell five times. */
export function tunes(plan, ticks) {
  const out = []; let end = 0;
  plan.forEach((p, i) => { end += p.secs; if (ticks && p.secs >= 8) out.push([end - 3, "tick"], [end - 2, "tick"], [end - 1, "tick"]); if (i < plan.length - 1) out.push([end, plan[i + 1].tone ?? "go"]); else for (let k = 0; k < 5; k++) out.push([end + k * 4, "bell"]); });
  return out;
}
const AHEAD = 900; // so many seconds of sounds are planned at a time

const QUIET = { from: 0, before: 0, more: 0, loud: true };
function Runner({ plan, state: s, change, done = "Time is up", ticks, children }) {
  const runs = s.from > 0, now = useNow(runs), all = plan.reduce((n, p) => n + p.secs, 0);
  const gone = Math.min(all, s.before + (runs ? Math.max(0, now - s.from) / 1000 : 0)), over = all > 0 && gone >= all;
  let at = 0, sum = 0; while (at < plan.length - 1 && sum + plan[at].secs <= gone) sum += plan[at++].secs;
  const part = plan[at] ?? { name: "", secs: 1 }, left = Math.max(0, sum + part.secs - gone), key = JSON.stringify(plan.map((p) => p.secs));
  useTab(runs && !over ? `${hms(left)} ${plan.length > 1 ? part.name : ""}`.trim() : over && runs ? done : "");
  const [mute, setMute] = useState(false), endAt = s.from + (all - s.before) * 1000;
  useEffect(() => {
    setMute(false);
    if (!runs || !s.loud || !all) return undefined;
    const list = tunes(plan, ticks), passed = () => s.before + (Date.now() - s.from) / 1000;
    let stops = [], upTo = -1, start = null;
    const clear = () => { stops.forEach((f) => f()); stops = []; upTo = -1; };
    const add = () => { const p = passed(), to = p + AHEAD; list.forEach(([t, tune]) => { if (t > Math.max(p, upTo) && t <= to) stops.push(ring(tune, t - p)); }); upTo = to; };
    const look = () => {
      const c = soundClock();
      if (!c.runs) { if (sounds() && passed() < all) setMute(true); return; }
      setMute(false);
      // both clocks have to go on together; after a sleep the one of the sound card is behind
      const slept = start && (Date.now() - start.ms) / 1000 - (c.at - start.at) > 1;
      if (!start || slept) { clear(); if (slept && passed() >= all && start.passed < all) stops.push(ring("bell")); start = { ms: Date.now(), at: c.at, passed: passed() }; add(); }
      else if (upTo - passed() < AHEAD / 2 && upTo < list.at(-1)[0]) add();
    };
    sounds()?.resume().then(look, () => {});
    const first = setTimeout(look, 400), t = setInterval(look, 1000), tap = () => { sounds()?.resume().then(look, () => {}); };
    ["visibilitychange", "pointerdown", "keydown"].forEach((e) => document.addEventListener(e, tap));
    return () => { clearTimeout(first); clearInterval(t); ["visibilitychange", "pointerdown", "keydown"].forEach((e) => document.removeEventListener(e, tap)); clear(); };
  }, [runs, s.from, s.before, s.loud, key]); // eslint-disable-line react-hooks/exhaustive-deps
  const flip = () => { if (!all) return; sounds(); if (over) change({ from: Date.now(), before: 0, more: 0 }); else change(runs ? { from: 0, before: s.before + (Date.now() - s.from) / 1000 } : { from: Date.now() }); };
  useKeys({ space: flip });
  return (
    <div className="ma-runner" data-over={over || undefined} data-open={(!runs && !gone) || undefined}>
      <Ring share={over ? 1 : part.secs ? left / part.secs : 0} hue={over ? "var(--rose)" : part.hue}>
        <p className="ma-part">{over ? done : part.name}</p>
        <p className="ma-left" role="timer" aria-label="Time left" style={{ "--len": hms(left).length }}>{over ? "0:00" : hms(left)}</p>
        <p className="ma-then">{over ? (runs ? `at ${clockAt(endAt)}` : "") : plan[at + 1] ? `then ${plan[at + 1].name.toLowerCase()}` : plan.length > 1 ? "last part" : runs ? `until ${clockAt(endAt)}` : ""}</p>
      </Ring>
      {mute && <p className="ma-mute"><VolumeX size={17} aria-hidden />Tap anywhere, or it can't ring. The browser asks for that after a reload.</p>}
      <p className="sr-only" role="status">{over ? done : runs && plan.length > 1 ? part.name : ""}</p>
      <div className="tl-actions ma-keys">
        <Button variant="primary" className="!min-h-[52px] !px-7" disabled={!all} onClick={flip} icon={runs && !over ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}>{over ? "Again" : runs ? "Pause" : gone ? "Go on" : "Start"}</Button>
        {plan.length > 1 && !over && <Button variant="secondary" className="!min-h-[52px]" onClick={() => change({ before: sum + part.secs, ...(runs ? { from: Date.now() } : {}) })} icon={<SkipForward size={17} aria-hidden />}>Next</Button>}
        {gone > 0 && <Button variant="secondary" className="!min-h-[52px]" onClick={() => change({ from: 0, before: 0, more: 0 })} icon={<RotateCcw size={17} aria-hidden />}>Reset</Button>}
        <Button variant="ghost" className="!min-h-[52px]" onClick={() => { if (!s.loud) ring("go"); change({ loud: !s.loud }); }} aria-pressed={s.loud} icon={s.loud ? <Volume2 size={18} aria-hidden /> : <VolumeX size={18} aria-hidden />}>{s.loud ? "Sound on" : "Sound off"}</Button>
      </div>
      {children?.({ at, gone, over, runs, all, flip })}
    </div>
  );
}
const RINGS = "It rings on time in a background tab too, while the computer is awake. On a phone leave this page open: the screen stays on.";
const useParts = (work) => [work.state, (more) => work.set((x) => ({ ...x, ...more }))];
const whole = (v, most) => { const n = num(v); return Number.isFinite(n) ? Math.max(0, Math.min(most, Math.round(n))) : 0; };

// ── One time ───────────────────────────────────────────────────
const QUICK = [1, 3, 5, 10, 15, 30, 45, 60];
/** 1.5 minutes are 90 seconds. What can't be read counts as nothing. */
export const secondsOf = (v) => { const n = [v.h, v.m, v.s].map((x) => { const k = num(x); return Number.isFinite(k) ? Math.max(0, k) : 0; }); return Math.min(359999, Math.round(n[0] * 3600 + n[1] * 60 + n[2])); };
const TIME = [{ id: "h", label: "Hours", type: "number", default: "0" }, { id: "m", label: "Minutes", type: "number", default: "5" }, { id: "s", label: "Seconds", type: "number", default: "0" }];
export const onlineTimer = {
  kind: "page", start: { values: startValues(TIME), ...QUIET }, titleOf: (s) => hms(secondsOf(s.values)),
  Page({ work }) {
    const [s, change] = useParts(work), secs = secondsOf(s.values), more = s.more ?? 0, open = !s.from && !s.before;
    const put = (n) => change({ values: { h: String(Math.floor(n / 3600)), m: String(Math.floor(n / 60) % 60), s: String(n % 60) } });
    return (
      <div className="tl-panel ma-timer">
        <Runner plan={[{ name: more ? `Timer, ${Math.round(more / 60)} min longer` : "Timer", secs: secs + more, hue: "var(--accent)" }]} state={s} change={change}>
          {({ over, flip }) => (
            <>
              {open && <div className="ma-chips">{QUICK.map((n) => <Button variant="bare" key={n} aria-pressed={secs === n * 60} onClick={() => put(n * 60)}>{n} min</Button>)}</div>}
              {open && <div className="ma-set" onKeyDown={(e) => { if (e.key === "Enter" && secs && e.target.tagName === "INPUT") { e.preventDefault(); e.target.blur(); flip(); } }}><Fields fields={TIME} values={s.values} onChange={(values) => change({ values })} /></div>}
              {!open && !over && <div className="ma-chips">{[1, 5].map((n) => <Button variant="bare" key={n} onClick={() => change({ more: Math.min(359999 - secs, more + n * 60) })}>+{n} min</Button>)}</div>}
              {open && !secs && <p className="tl-hint">Set how long, or press one of the times.</p>}
            </>
          )}
        </Runner>
        <p className="tl-hint ma-foot">{RINGS}<span className="ma-keyhint"> The space bar starts and stops.</span></p>
      </div>
    );
  },
};

// ── Work and breaks ────────────────────────────────────────────
const POMO = [
  { id: "work", label: "Work", type: "slider", min: 5, max: 90, step: 1, default: 25, unit: " min" }, { id: "rest", label: "Short break", type: "slider", min: 1, max: 30, default: 5, unit: " min" },
  { id: "long", label: "Long break", type: "slider", min: 5, max: 60, default: 15, unit: " min" }, { id: "rounds", label: "Rounds before it", type: "slider", min: 1, max: 8, default: 4 },
];
export const pomodoroPlan = (v) => Array.from({ length: v.rounds }, (_, i) => [{ name: "Work", secs: v.work * 60, tone: "go", hue: "var(--accent)" }, i + 1 < v.rounds ? { name: "Short break", secs: v.rest * 60, tone: "rest", hue: "var(--cat-eng)" } : { name: "Long break", secs: v.long * 60, tone: "rest", hue: "var(--cat-sim)" }]).flat();
export const pomodoroTimer = {
  kind: "page", start: { values: startValues(POMO), task: "", ...QUIET }, titleOf: (s) => s.task || `${s.values.work} and ${s.values.rest} minutes`,
  Page({ work }) {
    const [s, change] = useParts(work), plan = pomodoroPlan(s.values), open = !s.from && !s.before;
    return (
      <div className="tl-bench ma-bench">
        <div className="tl-panel">
          <Runner plan={plan} state={s} change={change} done="All rounds done">
            {({ at, over }) => <>
              <ol className="ma-dots" aria-label={`Round ${Math.min(s.values.rounds, Math.floor(at / 2) + 1)} of ${s.values.rounds}`}>{Array.from({ length: s.values.rounds }, (_, i) => <li key={i} data-is={over || i * 2 < at ? "done" : i * 2 === at ? "now" : undefined}>{i + 1}</li>)}</ol>
              {s.task && <p className="ma-task">{s.task}</p>}
            </>}
          </Runner>
        </div>
        <div className="tl-panel">
          <div className="tl-field"><label className="tl-label" htmlFor="ma-task">What are you working on?</label><input id="ma-task" className="tl-input" value={s.task} placeholder="Chapter two" onChange={(e) => change({ task: e.target.value })} /></div>
          {open ? <Fields fields={POMO} values={s.values} onChange={(values) => change({ values })} /> : <p className="tl-hint">Reset to change the lengths.</p>}
          <p className="tl-hint">{RINGS}</p>
        </div>
      </div>
    );
  },
};

// ── Intervals ──────────────────────────────────────────────────
const SETS = [["Tabata", 10, 20, 10, 8], ["40 and 20", 10, 40, 20, 8], ["30 and 30", 10, 30, 30, 10], ["Every minute", 10, 60, 0, 10], ["Boxing", 10, 180, 60, 6]];
const INTER = [
  { id: "ready", label: "Get ready", type: "number", default: "10", unit: "s" }, { id: "rounds", label: "Rounds", type: "number", default: "8" },
  { id: "work", label: "Work", type: "number", default: "40", unit: "s" }, { id: "rest", label: "Rest", type: "number", default: "20", unit: "s" },
];
export function intervalPlan(v) {
  const ready = whole(v.ready, 600), work = whole(v.work, 3600), rest = whole(v.rest, 3600), rounds = whole(v.rounds, 99);
  if (!work || !rounds) return [];
  return [ready && { name: "Get ready", secs: ready, hue: "var(--cat-sim)" }, ...Array.from({ length: rounds }, (_, i) => [{ name: `Work, round ${i + 1}`, secs: work, tone: "go", hue: "var(--accent)" }, rest && i + 1 < rounds && { name: "Rest", secs: rest, tone: "rest", hue: "var(--cat-eng)" }]).flat()].filter(Boolean);
}
export const intervalTimer = {
  kind: "page", start: { values: startValues(INTER), ...QUIET }, titleOf: (s) => `${s.values.work} and ${s.values.rest} seconds, ${s.values.rounds} rounds`,
  Page({ work }) {
    const [s, change] = useParts(work), plan = intervalPlan(s.values), all = plan.reduce((n, p) => n + p.secs, 0), open = !s.from && !s.before;
    return (
      <div className="tl-bench ma-bench">
        <div className="tl-panel">
          <Runner plan={plan} state={s} change={change} done="Well done" ticks>
            {({ gone }) => plan.length > 0 && <div className="ma-track" role="img" aria-label={`${Math.round((100 * gone) / all)}% done`}>{plan.map((p, i) => <i key={i} style={{ flexGrow: p.secs, background: p.hue }} />)}<u style={{ left: `${(100 * gone) / all}%` }} /></div>}
          </Runner>
          <p className="tl-hint ma-foot">{plan.length ? `${hms(all)} altogether.` : "Write the seconds of work and the number of rounds."}</p>
        </div>
        <div className="tl-panel">
          {open ? <>
            <div className="ma-chips" data-left>{SETS.map(([name, ready, w, rest, rounds]) => <Button variant="bare" key={name} aria-pressed={whole(s.values.work, 3600) === w && whole(s.values.rest, 3600) === rest && whole(s.values.rounds, 99) === rounds} onClick={() => change({ values: { ready: String(ready), work: String(w), rest: String(rest), rounds: String(rounds) } })}>{name}</Button>)}</div>
            <Fields fields={INTER} values={s.values} onChange={(values) => change({ values })} />
          </> : <p className="tl-hint">Reset to change the rounds.</p>}
          <p className="tl-hint">Three ticks come before each change. {RINGS}</p>
        </div>
      </div>
    );
  },
};
