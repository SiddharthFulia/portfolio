// One word at a time, always at the same place, so that the eyes can rest.
import { useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { Button, Slider } from "../../../components/ui";
import Fields from "../../parts/Fields";
import { duration, letters, many, sentences } from "./units";
import "./text.css";

const SAMPLE = "When you read, your eyes jump from word to word and rest for a moment on each of them. Here the words come to you instead. Keep looking at the coloured letter, and do not say the words in your head. Start slowly. When it feels easy, go a little faster. For a novel you will want your own pace again, but for a long message this is quick work.";
const fields = [{ id: "size", label: "Letters", type: "choice", options: [["m", "Medium"], ["l", "Large"], ["xl", "Very large"]], default: "l" }];
/** The letter the eye should rest on: a little left of the middle. */
const pivot = (n) => (n <= 1 ? 0 : n <= 5 ? 1 : n <= 9 ? 2 : n <= 13 ? 3 : 4);

/** Words with what belongs to them, very long ones in pieces, and how long each one stays (1 is usual). */
function piecesOf(text) {
  const out = [];
  sentences(text).forEach((s, k) => {
    const list = s.text.split(/\s+/).filter(Boolean).flatMap((w) => { if (/[\u3040-\u30ff\p{Script=Han}\p{Script=Thai}]/u.test(w) && letters(w).length > 4) return [...new Intl.Segmenter(undefined, { granularity: "word" }).segment(w)].map((x) => x.segment).reduce((l, x) => { if (l.length && !/[\p{L}\p{N}]/u.test(x)) l[l.length - 1] += x; else l.push(x); return l; }, []); const l = letters(w); if (l.length <= 18) return [w]; const p = []; for (let i = 0; i < l.length; i += 14) p.push(l.slice(i, i + 14).join("") + (i + 14 < l.length ? "-" : "")); return p; });
    list.forEach((w, i) => { const n = letters(w).length; out.push({ w, s: k, stay: (n > 10 ? 1.35 : n > 7 ? 1.15 : 1) * (i === list.length - 1 ? 2.1 : /[,;:)\u2013\u2014]$/.test(w) ? 1.6 : 1) }); });
  });
  return out;
}

function Page({ def, tool, work }) {
  const { text = "", speed = 300, values, at = 0 } = work.state, shown = text.trim() ? text : SAMPLE;
  const list = useMemo(() => piecesOf(shown), [shown]), [on, setOn] = useState(false), [now, setNow] = useState(Math.min(at, Math.max(0, list.length - 1)));
  const i = Math.min(now, list.length - 1), stage = useRef(null);
  useEffect(() => {
    if (!on) return undefined;
    if (i >= list.length - 1) { const id = setTimeout(() => setOn(false), 700); return () => clearTimeout(id); }
    const id = setTimeout(() => setNow(i + 1), (60_000 / speed) * list[i].stay);
    return () => clearTimeout(id);
  }, [on, i, list, speed]);
  useEffect(() => { if (!on && at !== i) work.set({ at: i }); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [on]);
  const jump = (by) => { if (!list.length) return; const s = list[i].s; if (by < 0) { const first = list.findIndex((x) => x.s === s); setNow(first < i - 2 || !s ? first : list.findIndex((x) => x.s === s - 1)); } else { const next = list.findIndex((x) => x.s > s); setNow(next < 0 ? list.length - 1 : next); } };
  const play = () => { if (!on && i >= list.length - 1) setNow(0); setOn(!on); };
  const keys = (e) => { const k = { " ": play, ArrowLeft: () => jump(-1), ArrowRight: () => jump(1), ArrowUp: () => work.set({ speed: Math.min(1000, speed + 20) }), ArrowDown: () => work.set({ speed: Math.max(100, speed - 20) }) }[e.key]; if (k) { e.preventDefault(); k(); } };
  const l = letters(list[i]?.w ?? ""), lead = l.findIndex((c) => /[\p{L}\p{N}]/u.test(c)), core = l.filter((c) => /[\p{L}\p{M}\p{N}]/u.test(c)).length, p = Math.min(l.length - 1, Math.max(0, lead) + pivot(core));
  const left = list.slice(i).reduce((n, x) => n + x.stay, 0) * (60 / speed);
  return (
    <div className="tl-bench">
      <div className="tl-panel">
        <div ref={stage} className="tx-flash" data-size={values.size} data-long={l.length > 12 || undefined} tabIndex={0} role="button" aria-label={on ? "Pause" : "Start reading"} onClick={play} onKeyDown={keys}>
          <p aria-hidden dir="auto"><span>{l.slice(0, p).join("")}</span><b>{l[p]}</b><span>{l.slice(p + 1).join("")}</span></p>
        </div>
        <Slider min={0} max={Math.max(1, list.length - 1)} value={i} onChange={(v) => { setNow(v); }} aria-label="Place in the text" tooltip={{ formatter: null }} />
        <div className="tx-player">
          <Button variant="secondary" size="large" aria-label="Sentence back" onClick={() => jump(-1)} icon={<SkipBack size={18} aria-hidden />} />
          <Button variant="primary" size="large" onClick={play} icon={on ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}>{on ? "Pause" : i && i < list.length - 1 ? "Go on" : "Start"}</Button>
          <Button variant="secondary" size="large" aria-label="Next sentence" onClick={() => jump(1)} icon={<SkipForward size={18} aria-hidden />} />
          <p className="tl-hint">{list.length ? `Word ${many(i + 1)} of ${many(list.length)}, ${duration(left)} left` : "There is no word in your text yet."}</p>
        </div>
      </div>
      <div className="tl-bench !mt-0" data-two>
        <div className="tl-panel">
          <div className="tl-field"><p className="tl-label">Speed<b>{speed} words a minute</b></p><Slider min={100} max={1000} step={10} value={speed} onChange={(v) => work.set({ speed: v })} aria-label="Words a minute" /><p className="tl-hint">Most people read about 240 on their own. Above 500 you will miss details.</p></div>
          <Fields fields={def.fields} values={values} onChange={(v) => work.set({ values: v })} />
          <p className="tl-hint">With the keyboard: space starts and stops, left and right change the sentence, up and down the speed.</p>
        </div>
        <div className="tl-panel">
          <div className="tl-in">
            <div className="tl-panel-head"><label htmlFor={`${tool.slug}-in`} className="tl-label">Your text</label>{text && <Button variant="subtle" onClick={() => { work.set({ text: "", at: 0 }); setNow(0); setOn(false); }}>Clear</Button>}</div>
            <textarea id={`${tool.slug}-in`} className="tl-input tl-area" rows={8} value={text} placeholder={SAMPLE} onChange={(e) => { work.set({ text: e.target.value.slice(0, 1_000_000), at: 0 }); setNow(0); setOn(false); }} />
          </div>
        </div>
      </div>
    </div>
  );
}
export const speedReader = { kind: "page", Page, fields, start: { text: "", speed: 300, at: 0, values: { size: "l" } }, titleOf: (s) => s.text.trim().split("\n")[0] };
