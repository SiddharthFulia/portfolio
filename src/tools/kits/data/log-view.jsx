// A log file to look through: by level, by word, by time.
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton, SaveButton } from "../../parts/actions";
import Note, { saying } from "../../parts/Note";
import Source from "./Source";
import { LEVELS, barsFor, linesFor, openLog } from "./logs.js";
import { filterLog } from "./jobs.js";
import { count } from "./slow.js";
import useJob from "./useJob";

const SAMPLE = `2024-05-27 09:58:02.114 INFO  [main] Server listens on port 4001
2024-05-27 09:58:02.390 INFO  [db] Connected to postgres in 212 ms
2024-05-27 09:59:41.007 DEBUG [cache] miss key=user:812
2024-05-27 10:00:03.551 INFO  [http] GET /api/orders 200 41 ms
2024-05-27 10:00:09.902 WARN  [http] GET /api/reports took 4210 ms
2024-05-27 10:01:17.268 ERROR [orders] Could not save order 48213
Error: connection terminated unexpectedly
    at Client.query (/app/node_modules/pg/client.js:132:17)
    at saveOrder (/app/src/orders.js:88:22)
2024-05-27 10:01:17.301 INFO  [db] Trying again in 500 ms (1 of 5)
2024-05-27 10:01:17.830 INFO  [db] Connected to postgres in 26 ms
2024-05-27 10:01:18.044 INFO  [orders] Order 48213 saved
2024-05-27 10:03:55.612 WARN  [auth] 3 wrong passwords for user 1077
2024-05-27 10:04:40.190 DEBUG [cache] hit key=user:812
2024-05-27 10:05:12.733 ERROR [mail] Mail server answered 421, message stays in the queue
2024-05-27 10:06:30.006 INFO  [http] POST /api/orders 201 73 ms
{"level":30,"time":1716804450120,"msg":"worker started","pid":4711}
{"level":50,"time":1716804462977,"msg":"job failed","job":"thumbnails","tries":3}`;

const NAMES = { error: "Errors", warn: "Warnings", info: "Info", debug: "Debug", none: "Others" };
const ROW = 28;
const time = (t, days) => new Date(t).toLocaleString("en-GB", { timeZone: "UTC", ...(days ? { day: "numeric", month: "short" } : {}), hour: "2-digit", minute: "2-digit", ...(days ? {} : { second: "2-digit" }) });

function Lines({ log, list, word, picked, onPick, jump }) {
  const box = useRef(null), [view, setView] = useState({ top: 0, tall: 500 });
  const see = () => box.current && setView({ top: box.current.scrollTop, tall: box.current.clientHeight });
  useLayoutEffect(() => { see(); const w = new ResizeObserver(see); w.observe(box.current); return () => w.disconnect(); }, []);
  useEffect(() => { box.current.scrollTop = 0; }, [list]);
  useEffect(() => { if (jump) { const i = list.findIndex((k) => log.first[k] === k && log.time[k] >= jump.t); if (i >= 0) box.current.scrollTop = i * ROW; } }, [jump]); // eslint-disable-line react-hooks/exhaustive-deps
  const from = Math.max(0, Math.floor(view.top / ROW) - 10), to = Math.min(list.length, Math.ceil((view.top + view.tall) / ROW) + 10), w = word.toLowerCase();
  const mark = (s) => { const at = w ? s.toLowerCase().indexOf(w) : -1; return at < 0 ? s : <>{s.slice(0, at)}<mark>{s.slice(at, at + w.length)}</mark>{s.slice(at + w.length)}</>; };
  const keys = (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const at = list.indexOf(picked), i = Math.min(list.length - 1, Math.max(0, at < 0 ? 0 : at + d)); onPick(list[i]); if (i * ROW < box.current.scrollTop || (i + 2) * ROW > box.current.scrollTop + box.current.clientHeight) box.current.scrollTop = i * ROW - view.tall / 3; };
  return (
    <div ref={box} className="dt-log" tabIndex={0} role="listbox" aria-label="Lines of the log" onKeyDown={keys} onScroll={see} style={{ "--digits": String(log.lines.length).length }}>
      <div style={{ height: list.length * ROW }}><div style={{ transform: `translateY(${from * ROW}px)` }}>
        {list.slice(from, to).map((i) => <div key={i} role="option" aria-selected={i === picked} data-level={LEVELS[log.level[i]]} onClick={() => onPick(i === picked ? null : i)}><i>{i + 1}</i><span>{mark(log.lines[i].slice(0, 600)) || " "}</span></div>)}
      </div></div>
    </div>
  );
}

export const logViewer = {
  kind: "page", start: { input: SAMPLE, name: "", word: "", not: "", regex: false, levels: LEVELS }, titleOf: (s) => s.name || s.input.split("\n")[0],
  Page: function Log({ tool, work }) {
    const { state } = work, { answer: log, error } = useJob(openLog, state.input);
    const [picked, setPicked] = useState(null), [jump, setJump] = useState(null), [far, setFar] = useState({});
    const word = useDeferredValue(state.word), not = useDeferredValue(state.not), aside = state.regex && !!word;
    const near = useMemo(() => (log && !aside ? linesFor(log, { levels: state.levels, word, not }) : null), [log, aside, state.levels, word, not]);
    // a pattern of the visitor may run for ever, so it runs where it can be stopped
    useEffect(() => {
      if (!log || !aside) { setFar({}); return undefined; }
      let here = true;
      const id = setTimeout(() => filterLog.run(state.input, { levels: state.levels, word, not, regex: true }).then((list) => here && setFar({ list }), (e) => here && setFar({ error: e })), 250);
      return () => { here = false; clearTimeout(id); };
    }, [log, aside, state.input, state.levels, word, not]);
    const list = near ?? far.list ?? EMPTY;
    const counts = useMemo(() => { const n = LEVELS.map(() => 0); if (log) log.first.forEach((f, i) => { if (f === i) n[log.level[i]]++; }); return n; }, [log]);
    const bars = useMemo(() => (log ? barsFor(log, list) : null), [log, list]), most = bars ? Math.max(1, ...bars.bars.map(([a, b, c]) => a + b + c)) : 1, days = bars && bars.to - bars.from > 86400000;
    const set = (next) => { setPicked(null); work.set(next); };
    const toggle = (l) => set({ levels: state.levels.includes(l) ? state.levels.filter((x) => x !== l) : [...state.levels, l] });
    const whole = () => list.map((i) => log.lines[i]).join("\n");
    const block = useMemo(() => { if (picked === null || !log) return ""; const f = log.first[picked]; let e = f + 1; while (e < log.lines.length && log.first[e] === f) e++; const s = log.lines.slice(f, Math.min(e, f + 200)).join("\n"); try { return /^\s*\{/.test(s) ? JSON.stringify(JSON.parse(s), null, 2) : s; } catch { return s; } }, [log, picked]);
    return (
      <div className="tl-bench">
        <Source tool={tool} work={work} sample={SAMPLE} title="Open a log file" accept=".log,.txt,.out,.err,.json,.jsonl,.ndjson,text/*" input={{ label: "The log as text", mono: true }} error={error} facts={log && count(log.lines.length, "line")} empty="There are no lines yet. Open a log or paste one." onNew={() => setPicked(null)} />
        {log && (
          <section className="tl-panel" aria-label="Lines">
            <div className="dt-viewbar">
              <label className="dt-search"><Search size={18} aria-hidden /><input className="tl-input" type="search" value={state.word} placeholder={state.regex ? "Regular expression" : "Lines with"} aria-label="Lines with" onChange={(e) => set({ word: e.target.value })} /></label>
              <input className="tl-input dt-not" type="search" value={state.not} placeholder="But without" aria-label="But without" onChange={(e) => set({ not: e.target.value })} />
              <label className="tl-switch !w-auto"><input type="checkbox" role="switch" checked={state.regex} onChange={(e) => set({ regex: e.target.checked })} /><i aria-hidden /><span>Regular expression</span></label>
            </div>
            <div className="dt-pick" role="group" aria-label="Levels">{LEVELS.map((l, i) => counts[i] > 0 && <Button variant="bare" key={l} aria-pressed={state.levels.includes(l)} data-level={l} onClick={() => toggle(l)}><i aria-hidden />{NAMES[l]}<b>{count(counts[i])}</b></Button>)}</div>
            {bars && (
              <div className="dt-times">
                <svg viewBox={`0 0 ${bars.bars.length * 10} 64`} preserveAspectRatio="none" role="img" aria-label="How many lines at which time">
                  {bars.bars.map(([a, b, c], i) => { const h = (n) => (n / most) * 62; return <g key={i} onClick={() => setJump({ t: bars.from + ((bars.to - bars.from) * i) / bars.bars.length })}><rect x={i * 10} width="10" height="64" className="dt-hit" /><rect x={i * 10 + 1} width="8" y={64 - h(c)} height={h(c)} data-level="info" /><rect x={i * 10 + 1} width="8" y={64 - h(c) - h(b)} height={h(b)} data-level="warn" /><rect x={i * 10 + 1} width="8" y={64 - h(c) - h(b) - h(a)} height={h(a)} data-level="error" /></g>; })}
                </svg>
                <p className="dt-ends"><span>{time(bars.from, days)}</span><span>Press a time to go there</span><span>{time(bars.to, days)}</span></p>
              </div>
            )}
            {far.error ? <Note kind="error">{saying(far.error)}</Note> : (
              <>
                <p className="tl-hint" role="status">{aside && !far.list ? "Searching…" : list.length === log.lines.length ? `All ${count(list.length, "line")}` : `${count(list.length)} of ${count(log.lines.length, "line")}`}</p>
                {list.length > 0 ? <Lines log={log} list={list} word={state.regex ? "" : word} picked={picked} onPick={setPicked} jump={jump} /> : !aside && <p className="tl-nothing mx-auto py-8">No line fits. Switch on another level or change the words.</p>}
              </>
            )}
            {picked !== null && <div className="dt-record"><div className="tl-panel-head"><h2 className="tl-label">Line {count(log.first[picked] + 1)}</h2><span className="tl-tools"><CopyButton variant="subtle" text={block} /><Button variant="subtle" onClick={() => setPicked(null)} aria-label="Close" icon={<X size={18} aria-hidden />} /></span></div><pre className="dt-pre">{block}</pre></div>}
            <div className="tl-actions"><SaveButton blob={list.length ? () => new Blob([whole()], { type: "text/plain" }) : null} name="filtered.log" label="Download these lines" /><CopyButton text={list.length ? whole : ""} label="Copy them" /></div>
          </section>
        )}
      </div>
    );
  },
};
const EMPTY = [];
