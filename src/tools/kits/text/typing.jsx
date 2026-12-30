// How fast do you type? Letter by letter, against the clock.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "../../../components/ui";
import Chart from "../../parts/Charts";
import Fields from "../../parts/Fields";
import { shuffle } from "./chance";
import { PLAIN } from "./placeholder";
import { letters, many } from "./units";
import "./text.css";

const COMMON = "time year people way day man thing woman life child world school state family student group country problem hand part place case week company system program question work number night point home water room mother area money story fact month lot right study book eye job word business issue side kind head house friend father power hour game line end member law car city name team minute idea body back parent face other level office door health person art war history party result change morning reason research girl guy moment air teacher force education ask seem feel try leave call good new first last long great little own old big high small large next early young few public bad same able".split(" ");
const HARD = ["On 14 March 2026, 3 of 27 ships (about 11%) were late.", "Call me at 7:45, or write to Mr. O'Neil & Sons!", "\"Two coffees, please\", she said; \"one with milk.\"", "The bill is $86.40 + 10% = $95.04, isn't it?", "Rooms 12-19 are free; rooms 20/21 aren't.", "Her score: 9.5, 8.75 and 10 (a record)!", "Is it #4 or #5? Ask Jo, Kim, or P. J. Hall.", "Mix 250 g flour, 125 g butter & 60 g sugar."];
const plainQuotes = (t) => t.normalize("NFC").replace(/[\u2018\u2019\u201a]/g, "'").replace(/[\u201c\u201d\u201e]/g, '"').replace(/[\u2013\u2014]/g, "-").replace(/\u2026/g, "...").replace(/\s+/g, " ").trim();
const fields = [
  { id: "secs", label: "Time", type: "choice", options: [["15", "15 s"], ["30", "30 s"], ["60", "1 min"], ["120", "2 min"]], default: "30" },
  { id: "what", label: "What to type", type: "choice", options: [["plain", "Sentences"], ["words", "Words"], ["hard", "Signs"], ["own", "Your text"]] },
  { id: "own", label: "Your text", type: "area", rows: 3, placeholder: "Paste what you want to practise.", when: (v) => v.what === "own" },
];
const textFor = ({ what, own, secs }) => {
  if (what === "own" && own.trim()) { const t = plainQuotes(own); return Array(Math.min(40, Math.ceil((Number(secs) * 16) / t.length))).fill(t).join(" ").slice(0, 12_000); }
  if (what === "words") return Array.from({ length: 5 }, () => shuffle(COMMON)).flat().join(" ");
  if (what === "hard") return Array.from({ length: 6 }, () => shuffle(HARD)).flat().join(" ");
  return Array.from({ length: 2 }, () => shuffle(PLAIN)).flat().join(" ");
};
const speed = (n, secs) => (secs > 0 ? (n / 5 / secs) * 60 : 0);

function Page({ def, work }) {
  const { values, log = [] } = work.state, secs = Number(values.secs);
  const [round, setRound] = useState(0);
  const target = useMemo(() => letters(textFor(values)), [values, round]); // eslint-disable-line react-hooks/exhaustive-deps
  const [typed, setTyped] = useState([]), [left, setLeft] = useState(secs), [done, setDone] = useState(null), [here, setHere] = useState(false);
  const run = useRef(null), field = useRef(null), box = useRef(null);
  const reset = useCallback(() => { clearInterval(run.current?.timer); run.current = null; setTyped([]); setDone(null); setLeft(secs); if (field.current) field.current.value = ""; if (box.current) box.current.scrollTop = 0; }, [secs]);
  useEffect(() => { reset(); return () => clearInterval(run.current?.timer); }, [target, reset]);

  const good = typed.reduce((n, c, i) => n + (c === target[i]), 0);
  const latest = useRef(0); latest.current = good;
  const finish = (r, time) => {
    clearInterval(r.timer); run.current = null;
    const wpm = speed(latest.current, time), all = r.right + r.wrong, exact = all ? (100 * r.right) / all : 0;
    const out = { wpm: Math.round(wpm), exact: Math.round(exact), raw: Math.round(speed(all, time)), marks: r.marks, missed: [...r.missed].sort((a, b) => b[1] - a[1]).slice(0, 6), letters: latest.current, best: Math.max(0, ...log.filter((l) => l.secs === secs).map((l) => l.wpm)) };
    setDone(out); setLeft(0); field.current?.blur();
    if (all > 5) work.set((s) => ({ ...s, log: [...(s.log ?? []), { wpm: out.wpm, exact: out.exact, secs, at: Date.now() }].slice(-60) }));
  };
  const begin = () => {
    const r = { from: performance.now(), right: 0, wrong: 0, seen: 0, missed: new Map(), marks: [] };
    r.timer = setInterval(() => {
      const t = (performance.now() - r.from) / 1000, whole = Math.floor(t);
      if (whole > r.marks.length && whole <= secs) r.marks.push(Math.round(speed(latest.current, whole)));
      if (t >= secs) finish(r, secs); else setLeft(Math.ceil(secs - t));
    }, 100);
    run.current = r;
    return r;
  };
  const type = (e) => {
    if (done) return;
    const now = letters(e.target.value.normalize("NFC").replace(/\n/g, " ")).map((c) => plainQuotes(c) || " ").slice(0, target.length);
    if (!now.length && !run.current) return;
    const r = run.current ?? begin();
    // a letter counts once, when it is finished: \u0915 may still become \u0915\u093f, and \u00b4 an \u00e9
    r.seen = Math.min(r.seen, now.length);
    for (; r.seen < now.length; r.seen++) {
      const i = r.seen, c = now[i], want = target[i];
      if (c === want) { r.right += 1; continue; }
      if (i === now.length - 1 && (e.nativeEvent.isComposing || want.normalize("NFD").startsWith(c.normalize("NFD")))) break;
      const k = want === " " ? "Space" : want; r.wrong += 1; r.missed.set(k, (r.missed.get(k) ?? 0) + 1);
    }
    setTyped(now);
    const g = now.reduce((n, c, i) => n + (c === target[i]), 0); latest.current = g;
    if (now.length === target.length) finish(r, (performance.now() - r.from) / 1000);
  };
  // the line that is being typed stays in the middle of the three that are shown
  useEffect(() => { const c = box.current?.querySelector("[data-now]"); if (c) box.current.scrollTop = Math.max(0, c.offsetTop - c.offsetHeight * 1.2); }, [typed.length]);
  const again = () => { setRound((n) => n + 1); setTimeout(() => field.current?.focus(), 30); };
  const from = Math.max(0, typed.length - 700), passed = secs - left;
  return (
    <div className="tl-bench">
      <div className="tl-panel"><Fields fields={def.fields} values={values} onChange={(v) => work.set({ values: v })} /></div>
      <div className="tl-panel">
        <div className="tx-clock" aria-hidden={!!done}><b role="timer">{left}</b><span>{run.current && passed >= 2 ? `${Math.round(speed(good, passed))} words a minute` : "seconds"}</span></div>
        {!done && (
          <div className="tx-typing" data-here={here || undefined}>
            <p ref={box} aria-hidden>{target.slice(from, from + 1500).map((c, k) => { const i = from + k; return <span key={i} data-now={i === typed.length || undefined} data-is={i < typed.length ? (typed[i] === c ? "good" : "bad") : undefined}>{c}</span>; })}</p>
            <textarea ref={field} aria-label={`Type this: ${target.slice(0, 300).join("")}`} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} onFocus={() => setHere(true)} onBlur={() => setHere(false)} onChange={type} onPaste={(e) => e.preventDefault()} onSelect={(e) => { const n = e.target.value.length; if (e.target.selectionStart !== n) e.target.setSelectionRange(n, n); }} />
            {!here && !typed.length && <span className="tx-start">Click here and start typing. The clock starts with the first letter.</span>}
          </div>
        )}
        {done && (
          <div className="tl-answer" role="status">
            <div className="tl-big"><p className="tl-label">Your speed</p><p className="tl-big-value" style={{ "--len": 8 }}>{done.wpm} words a minute</p><p className="tl-big-note">{done.wpm > done.best && done.best ? `Your best over ${secs} seconds. It was ${done.best} before.` : done.exact < 90 && done.letters ? "Slow down a little: fewer mistakes make you faster in the end." : `${many(done.letters)} letters right. A word counts as five letters, as it is usual for typing.`}</p></div>
            <dl className="tl-stats"><div><dt>Exact</dt><dd>{done.exact}%</dd></div><div><dt>With mistakes</dt><dd>{done.raw} a minute</dd></div>{done.missed.length > 0 && <div><dt>Missed most</dt><dd>{done.missed.map(([k]) => k).join("  ")}</dd></div>}</dl>
            {done.marks.length > 5 && <Chart kind="line" series={[{ label: "Words a minute", data: done.marks.map((v, i) => [i + 1, v]).slice(2) }]} xLabel="s" />}
          </div>
        )}
        <div className="tl-actions"><Button variant={done ? "primary" : "secondary"} onClick={again} icon={<RotateCcw size={16} aria-hidden />}>{done ? "Once more" : "Another text"}</Button></div>
      </div>
      {log.length > 1 && <div className="tl-panel"><p className="tl-label">Your last {Math.min(20, log.length)} rounds</p><ol className="tx-rounds">{log.slice(-20).map((l) => <li key={l.at} title={`${l.wpm} words a minute, ${l.exact}% exact, ${l.secs} seconds`}><b>{l.wpm}</b><i style={{ height: `${(100 * l.wpm) / Math.max(...log.slice(-20).map((x) => x.wpm), 1)}%` }} /></li>)}</ol></div>}
    </div>
  );
}
export const typingTest = { kind: "page", Page, fields, start: { values: { secs: "30", what: "plain", own: "" }, log: [] }, titleOf: (s) => { const l = s.log?.at(-1); return l ? `${l.wpm} words a minute` : ""; } };
