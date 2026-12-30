// The subtitle editor: a film, the lines on it, a track to pull them along.
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Combine, Download, FileText, Film, Pause, Play, Plus, SkipBack, SkipForward, Split, Trash2, TriangleAlert, Undo2 } from "lucide-react";
import { Button } from "../../../components/ui";
import { notice } from "../../../lib/notice";
import { saveBlob } from "../../parts/actions";
import DropZone from "../../parts/DropZone";
import { baseName } from "../../parts/files.js";
import Note, { saying } from "../../parts/Note";
import useUrl from "../../parts/useUrl";
import { clockOf, secondsIn } from "./clock.js";
import { FILMS } from "./film.js";
import { usePlayer } from "./strip";
import { checkSubs, plain, readSubs, writeSubs } from "./subs.js";
import "./md.css";

const SUBS = ".srt,.vtt,.sbv,.ass", round = (t) => Math.max(0, Math.round(t * 1000) / 1000), SPAN = 12;
const EXAMPLE = [{ from: 0.2, to: 1.6, text: "Good evening." }, { from: 1.8, to: 4.4, text: "Tonight we go up the mountain,\nand nobody knows the way." }, { from: 4.8, to: 6.2, text: "<i>[wind]</i>" }, { from: 6.4, to: 8.8, text: "Then we ask somebody who does." }].map((c) => ({ ...c, more: "" }));
/** Only <i>, <b> and <u> are shown, everything else is taken away. */
export function styled(text) {
  const out = []; let tag = null, k = 0;
  for (const part of text.split(/(<\/?[a-z][^>]*>|\n)/gi)) { if (part === "\n") out.push(<br key={k++} />); else if (/^<\/?[a-z]/i.test(part)) { const m = /^<(\/?)([ibu])\b/i.exec(part); if (m) tag = m[1] ? null : m[2].toLowerCase(); } else if (part) { const Tag = tag ?? "span"; out.push(<Tag key={k++}>{plain(part)}</Tag>); } }
  return out;
}

const Row = memo(function Row({ cue, i, on, now, bad, pick }) {
  return <li><Button variant="bare" className="md-cue" data-on={on || undefined} data-now={now || undefined} aria-current={on || undefined} onClick={() => pick(i)}><span>{clockOf(cue.from, 1, true)}</span><b>{plain(cue.text).replace(/\n/g, " / ") || <em>No words yet</em>}</b>{bad && <TriangleAlert size={16} aria-label={bad} />}</Button></li>;
});
function Time({ label, value, onChange, here }) {
  const [t, setT] = useState(null), done = () => { if (t !== null) { const s = secondsIn(t); if (Number.isFinite(s)) onChange(round(s)); else notice.info("Write a time like 1:02.5 or 62.5."); } setT(null); };
  return <div className="md-cue-time"><label><span className="tl-label">{label}</span><input className="tl-input" inputMode="decimal" value={t ?? clockOf(value, 3, true)} onFocus={(e) => e.target.select()} onChange={(e) => setT(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} /></label><Button variant="secondary" onClick={here}>Now</Button></div>;
}

function Track({ cues, at, long, on, pick, change, seek }) {
  const box = useRef(null), drag = useRef(null), from = Math.max(0, at - SPAN * 0.35), X = (t) => (100 * (t - from)) / SPAN, near = cues.map((c, i) => [c, i]).filter(([c]) => c.to > from && c.from < from + SPAN);
  const down = (i, what) => (e) => { if (e.button) return; e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); const c = cues[i]; pick(i, false); drag.current = { i, what, x: e.clientX, from: c.from, to: c.to, moved: false }; };
  const move = (e) => { const d = drag.current; if (!d || !e.currentTarget.hasPointerCapture(e.pointerId)) return; const by = ((e.clientX - d.x) / box.current.clientWidth) * SPAN; if (Math.abs(e.clientX - d.x) < 3 && !d.moved) return; const first = !d.moved; d.moved = true; const len = d.to - d.from; change(d.i, d.what === "all" ? { from: round(d.from + by), to: round(Math.max(0, d.from + by) + len) } : d.what === "from" ? { from: round(Math.min(d.from + by, d.to - 0.1)) } : { to: round(Math.max(d.to + by, d.from + 0.1)) }, !first); };
  const up = () => { drag.current = null; };
  return (
    <div ref={box} className="md-track" onPointerDown={(e) => { const r = box.current.getBoundingClientRect(); seek(Math.min(long, from + ((e.clientX - r.left) / r.width) * SPAN)); }}>
      {Array.from({ length: SPAN + 1 }, (_, k) => Math.ceil(from) + k).filter((s) => s <= from + SPAN).map((s) => <span key={s} className="md-track-s" style={{ left: `${X(s)}%` }}>{s % 2 ? "" : clockOf(s, 0)}</span>)}
      {near.map(([c, i]) => <div key={i} className="md-block" data-on={i === on || undefined} style={{ left: `${X(c.from)}%`, width: `${Math.max(0.6, X(c.to) - X(c.from))}%` }} onPointerDown={down(i, "all")} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><i data-end="from" onPointerDown={down(i, "from")} onPointerMove={move} onPointerUp={up} /><span>{plain(c.text).replace(/\n/g, " ")}</span><i data-end="to" onPointerDown={down(i, "to")} onPointerMove={move} onPointerUp={up} /></div>)}
      <i className="md-track-at" style={{ left: `${X(at)}%` }} />
    </div>
  );
}

export const subtitleEditor = {
  kind: "page", start: { cues: [], name: "", head: "", format: "srt" }, titleOf: (s, files) => s.name || files[0]?.name || plain(s.cues[0]?.text ?? ""),
  Page({ work }) {
    const { state: { cues, name, head, format }, set, files } = work, film = files[0], url = useUrl(film), ref = useRef(null), [p, on] = usePlayer(ref), [at, setAt] = useState(0), [pick, setPick] = useState(0), past = useRef([]), [, again] = useState(0), list = useRef(null), area = useRef(null);
    const time = film && !p.broken ? p.at : at, long = Math.max(p.seconds, cues.at(-1)?.to ?? 0) + (film ? 0 : 5), cur = cues[Math.min(pick, cues.length - 1)], k = Math.min(pick, cues.length - 1);
    const found = useMemo(() => { const m = new Map(); checkSubs(cues).forEach((f) => m.set(f.i, m.has(f.i) ? `${m.get(f.i)}, ${f.say}` : f.say)); return m; }, [cues]);
    const seek = useCallback((t) => { const v = ref.current; if (v?.readyState) v.currentTime = Math.max(0, t); setAt(Math.max(0, t)); }, []);
    const put = useCallback((next, quiet) => { set((s) => { if (!quiet) past.current = [...past.current, s.cues].slice(-100); return { ...s, cues: next(s.cues) }; }); again((n) => n + 1); }, [set]);
    const change = useCallback((i, more, quiet) => put((l) => l.map((c, j) => (j === i ? { ...c, ...more } : c)), quiet), [put]);
    const choose = useCallback((i, go = true) => { setPick(i); if (go) seek((cues[i]?.from ?? 0) + 0.001); }, [cues, seek]);
    // the lines stay in the order of their times; the chosen one stays chosen
    const order = () => { const c = cues[k]; if (cues.every((x, i) => !i || cues[i - 1].from <= x.from)) return; const l = [...cues].sort((a, b) => a.from - b.from); put(() => l, true); setPick(l.indexOf(c)); };
    const undo = () => { const l = past.current.pop(); if (l) { set((s) => ({ ...s, cues: l })); again((n) => n + 1); } };
    const add = (t = time) => { const i = cues.findIndex((c) => c.from > t), to = i < 0 ? cues.length : i, end = Math.min(t + 2, cues[to]?.from ?? Infinity); put((l) => [...l.slice(0, to), { from: round(t), to: round(Math.max(end, t + 0.5)), text: "", more: "" }, ...l.slice(to)]); setPick(to); setTimeout(() => area.current?.focus(), 60); };
    const split = () => { const words = cur.text.split(/\s+/), cut = area.current && area.current.selectionStart > 0 && area.current.selectionStart < cur.text.length ? area.current.selectionStart : words.slice(0, Math.ceil(words.length / 2)).join(" ").length, a = cur.text.slice(0, cut).trim(), b = cur.text.slice(cut).trim(), t = round(time > cur.from + 0.1 && time < cur.to - 0.1 ? time : cur.from + ((cur.to - cur.from) * Math.max(1, a.length)) / Math.max(2, a.length + b.length)); put((l) => [...l.slice(0, k), { ...cur, to: t, text: a }, { ...cur, from: t, text: b }, ...l.slice(k + 1)]); };
    const join = () => put((l) => [...l.slice(0, k), { ...cur, to: Math.max(cur.to, l[k + 1].to), text: `${cur.text}\n${l[k + 1].text}`.trim() }, ...l.slice(k + 2)]);
    const remove = () => { put((l) => l.filter((_, i) => i !== k)); setPick(Math.max(0, k - 1)); };
    const open = async (l) => {
      const isSub = (f) => /\.(srt|vtt|sbv|ass|ssa|txt)$/i.test(f.name), s = l.find(isSub), v = l.find((f) => !isSub(f));
      if (v) work.setFiles([v]);
      if (s) try { const r = readSubs(await s.text()); past.current = [...past.current, cues]; set({ cues: r.cues, head: r.head, format: r.format === "vtt" ? "vtt" : "srt", name: s.name }); setPick(0); } catch (e) { notice.error(saying(e)); }
    };
    const play = () => { const v = ref.current; if (!v) return; if (v.paused) v.play().catch(() => {}); else v.pause(); };
    const save = (f) => saveBlob(new Blob([writeSubs([...cues].sort((a, b) => a.from - b.from), f, head)], { type: "text/plain;charset=utf-8" }), `${baseName(name || film?.name || "subtitles")}.${f}`);
    const shown = cues.filter((c) => time >= c.from && time < c.to), step = (d) => { const i = Math.max(0, Math.min(cues.length - 1, k + d)); choose(i); };
    useEffect(() => { const el = list.current?.children[k]; if (el && list.current.scrollHeight > list.current.clientHeight) { const b = list.current; const y = el.offsetTop - b.clientHeight / 2; b.scrollTo({ top: y }); } }, [k, cues.length]);
    useEffect(() => { if (!p.playing) return; const i = cues.findIndex((c) => time >= c.from && time < c.to); if (i >= 0 && i !== k) setPick(i); }, [time, p.playing]); // eslint-disable-line react-hooks/exhaustive-deps
    const key = (e) => { if (e.target.closest("input, textarea")) return; if ((e.ctrlKey || e.metaKey) && e.key === "z") { e.preventDefault(); undo(); } else if (e.key === " " && !e.target.closest("button")) { e.preventDefault(); play(); } };
    if (!cues.length && !film) return (
      <div className="tl-panel mt-4">
        <DropZone many accept={`${SUBS},${FILMS}`} open={open} title="Drop a film, subtitles, or both" note="SRT, VTT, SBV or ASS, and MP4, MOV or WebM" />
        <div className="tl-actions mt-4 justify-center"><Button variant="secondary" onClick={() => set({ cues: EXAMPLE, name: "example.srt" })} icon={<FileText size={17} aria-hidden />}>Try it with an example</Button></div>
      </div>
    );
    return (
      <div className="md-page" onKeyDown={key}>
        <div className="md-subs">
          <div className="tl-panel">
            <div className="md-screen" data-theme="dark" data-film={(film && !p.broken) || undefined}>
              {film && !p.broken
                /* eslint-disable-next-line jsx-a11y/media-has-caption */
                ? <video ref={ref} src={url} playsInline preload="auto" onClick={play} {...on} aria-label="Your film" />
                : <Button variant="bare" onClick={() => document.querySelector(".md-subs-files .tl-drop")?.click()}><Film size={30} strokeWidth={1.5} aria-hidden /><span>{p.broken ? "This browser can't show that film. MP4 and WebM work." : work.lostFiles ? "The film was too large to keep. Open it once more." : "Open the film to see the lines on it"}</span></Button>}
              <div className="md-say-line" aria-live="off">{shown.map((c, i) => <p key={i}><span>{styled(c.text)}</span></p>)}</div>
            </div>
            <Track cues={cues} at={time} long={long} on={k} pick={choose} change={(i, more, quiet) => change(i, more, quiet)} seek={seek} />
            <div className="md-bar md-center">
              <Button variant="ghost" onClick={() => step(-1)} disabled={k <= 0} icon={<SkipBack size={17} aria-hidden />} aria-label="Line before" />
              <Button variant="primary" className="!min-h-[48px] !px-5" onClick={play} disabled={!film || p.broken} icon={p.playing ? <Pause size={17} aria-hidden /> : <Play size={17} aria-hidden />}>{p.playing ? "Pause" : "Play"}</Button>
              <Button variant="ghost" onClick={() => step(1)} disabled={k >= cues.length - 1} icon={<SkipForward size={17} aria-hidden />} aria-label="Next line" />
              <span className="md-now" role="timer">{clockOf(time, 1, true)}</span>
              <Button variant="secondary" onClick={() => add()} icon={<Plus size={17} aria-hidden />}>New line here</Button>
              <Button variant="ghost" onClick={undo} disabled={!past.current.length} icon={<Undo2 size={17} aria-hidden />} aria-label="Undo" />
            </div>
            {cur && (
              <div className="md-cue-edit" onBlur={order}>
                <div className="md-cue-times"><Time label="Start" value={cur.from} onChange={(t) => change(k, { from: t, to: Math.max(cur.to, t + 0.1) })} here={() => change(k, { from: round(time), to: Math.max(cur.to, round(time + 0.1)) })} /><Time label="End" value={cur.to} onChange={(t) => change(k, { to: Math.max(t, cur.from + 0.1) })} here={() => change(k, { to: Math.max(round(time), cur.from + 0.1) })} /></div>
                <label className="tl-label" htmlFor="md-cue-text">Line {k + 1}<b>{(plain(cur.text).replace(/\s+/g, " ").trim().length / Math.max(0.1, cur.to - cur.from)).toFixed(0)} letters a second</b></label>
                <textarea id="md-cue-text" ref={area} className="tl-input tl-area" rows={2} value={cur.text} onChange={(e) => change(k, { text: e.target.value }, true)} />
                {found.has(k) && <Note>{`This line ${found.get(k)}.`}</Note>}
                <div className="md-bar"><Button variant="secondary" onClick={split} disabled={!/\S\s+\S/.test(cur.text)} icon={<Split size={16} aria-hidden />}>Split</Button><Button variant="secondary" onClick={join} disabled={k >= cues.length - 1} icon={<Combine size={16} aria-hidden />}>Join with the next</Button><Button variant="ghost" onClick={remove} icon={<Trash2 size={16} aria-hidden />}>Delete</Button></div>
              </div>
            )}
          </div>
          <div className="tl-panel md-cues-panel">
            <p className="tl-label">{cues.length.toLocaleString("en-US")} {cues.length === 1 ? "line" : "lines"}<b>{found.size ? `${found.size} to look at` : cues.length ? "All good" : ""}</b></p>
            {cues.length ? <ol ref={list} className="md-cues">{cues.map((c, i) => <Row key={i} cue={c} i={i} on={i === k} now={time >= c.from && time < c.to} bad={found.get(i)} pick={choose} />)}</ol> : <p className="tl-nothing">Play the film and press “New line here” when somebody speaks.</p>}
            <div className="tl-actions"><Button variant="primary" disabled={!cues.length} onClick={() => save(format)} icon={<Download size={16} aria-hidden />}>{format.toUpperCase()}</Button><Button variant="secondary" disabled={!cues.length} onClick={() => save(format === "srt" ? "vtt" : "srt")}>{format === "srt" ? "VTT" : "SRT"}</Button></div>
          </div>
        </div>
        <div className="md-subs-files"><DropZone small many accept={`${SUBS},${FILMS}`} open={open} title={film ? "Open subtitles or another film" : "Open a film or other subtitles"} note="" /></div>
      </div>
    );
  },
};
