// A month of posts: what goes where on which day.
import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarPlus, Check, ChevronLeft, ChevronRight, Copy, Plus, Repeat, Trash2 } from "lucide-react";
import { Button } from "../../../components/ui";
import { notice } from "../../../lib/notice";
import Note, { saying } from "../../parts/Note";
import { saveBlob } from "../../parts/actions";
import { many } from "../text/units";
import { LIMITS } from "./networks";
import { DAYS, csvOf, dayName, icsOf, inOrder, monthDays, monthName, nextMonth, plus, series, today, weekday } from "./planwork";
import "./social.css";

const NETS = ["Instagram", "TikTok", "YouTube", "X", "LinkedIn", "Facebook", "Threads", "Bluesky", "Mastodon", "Pinterest", "Newsletter", "Blog"];
const COLOR = Object.fromEntries(NETS.map((n, i) => [n, i % 5]));
const newId = () => Math.random().toString(36).slice(2, 11);
/** What the calendar shows until there is a post of one's own. */
function example() {
  const m = `${today().slice(0, 7)}-01`, at = (d, time, net, text) => ({ id: `e${d}${net}`, date: plus(m, d), time, net, text });
  return [at(1, "09:00", "Instagram", "The harbour before six"), at(4, "12:30", "Newsletter", "Five boats and what they carry"), at(8, "18:00", "TikTok", "How to tie a bowline in one breath"), at(8, "19:00", "X", "Poll: tea or coffee on board?"), at(11, "09:00", "Instagram", "Bread, day 3"), at(15, "10:00", "YouTube", "I rowed to the lighthouse"), at(18, "12:30", "LinkedIn", "What a storm taught me about planning"), at(22, "09:00", "Instagram", "The crew, one by one"), at(25, "18:00", "TikTok", "Knots people get wrong")];
}
const limit = (net) => Object.values(LIMITS).flat().find((l) => l[1] === net && l[4] && !/title|bio/.test(l[0]));

function Page({ work }) {
  const own = work.state.posts, posts = useMemo(() => own ?? example(), [own]), [ym, setYm] = useState(today().slice(0, 7)), [day, setDay] = useState(own ? today() : null), [edit, setEdit] = useState(null), [many2, setMany] = useState(null), [error, setError] = useState(null);
  const put = (next) => work.set((s) => ({ ...s, posts: typeof next === "function" ? next(s.posts ?? []) : next }));
  const days = useMemo(() => monthDays(ym), [ym]), by = useMemo(() => { const m = new Map(); for (const p of inOrder(posts)) m.set(p.date, [...(m.get(p.date) ?? []), p]); return m; }, [posts]);
  const list = day ? by.get(day) ?? [] : inOrder(posts).filter((p) => p.date.startsWith(ym)), now = today();
  // One stop for Tab in the whole month; the arrows go from day to day, and on into the next month
  const [stop, setStop] = useState(null), grid = useRef(null), go = useRef(null), first = days.includes(stop) ? stop : day ?? (now.startsWith(ym) ? now : `${ym}-01`);
  useEffect(() => { if (go.current) { grid.current.querySelector(`[data-d="${go.current}"]`)?.focus(); go.current = null; } }, [stop, ym]);
  const walk = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key], from = e.target.closest("[data-d]")?.dataset.d;
    if (!step || !from) return;
    e.preventDefault();
    const next = plus(from, step); go.current = next; setStop(next);
    if (!next.startsWith(ym)) { setYm(next.slice(0, 7)); setDay(null); }
  };
  const open = (d) => { setStop(d); setDay(d === day ? null : d); setEdit(null); setMany(null); };
  const fresh = () => { setMany(null); setEdit({ id: null, date: day ?? (ym === now.slice(0, 7) ? now : `${ym}-01`), time: "09:00", net: own?.at(-1)?.net ?? "Instagram", text: "" }); };
  const save = (e) => { e.preventDefault(); if (!/^\d{4}-\d\d-\d\d$/.test(edit.date)) { setError(Object.assign(new Error("Choose a day first."), { shown: true })); return; } setError(null); put((l) => (edit.id ? l.map((p) => (p.id === edit.id ? edit : p)) : [...l, { ...edit, id: newId() }])); setYm(edit.date.slice(0, 7)); setDay(edit.date); setEdit(null); };
  const row = (e) => { e.preventDefault(); try { const add = series(many2).map((p) => ({ ...p, id: newId() })); put((l) => [...l, ...add]); setYm(add[0].date.slice(0, 7)); setDay(null); setMany(null); setError(null); } catch (x) { setError(x); } };
  const on = (k) => (e) => setEdit({ ...edit, [k]: e.target.value }), l = edit && limit(edit.net), size = l ? l[4](edit.text) : 0;
  return (
    <div className="tl-bench tx-plan" data-form>
      <div className="tl-panel">
        <div className="tl-panel-head"><Button variant="subtle" aria-label="Month before" onClick={() => { setYm(nextMonth(ym, -1)); setDay(null); }} icon={<ChevronLeft size={20} aria-hidden />} /><h2 aria-live="polite">{monthName(ym)}</h2><Button variant="subtle" aria-label="Month after" onClick={() => { setYm(nextMonth(ym, 1)); setDay(null); }} icon={<ChevronRight size={20} aria-hidden />} /></div>
        <div ref={grid} className="tx-month" role="group" aria-label="Days" onKeyDown={walk}>
          {DAYS.map((d) => <b key={d} aria-hidden>{d}</b>)}
          {days.map((d) => { const l2 = by.get(d) ?? []; return <Button variant="bare" key={d} data-d={d} tabIndex={d === first ? 0 : -1} data-out={d.slice(0, 7) !== ym || undefined} data-now={d === now || undefined} aria-pressed={d === day} aria-label={`${dayName(d)}, ${l2.length ? `${l2.length} ${l2.length === 1 ? "post" : "posts"}` : "nothing"}`} onClick={() => open(d)}><span>{Number(d.slice(8))}</span>{l2.slice(0, 3).map((p) => <i key={p.id} data-n={COLOR[p.net] ?? 0} data-done={p.done || undefined}><u>{p.text || p.net}</u></i>)}{l2.length > 3 && <small>{l2.length - 3} more</small>}</Button>; })}
        </div>
        <div className="tl-actions"><Button variant="secondary" disabled={!posts.length} onClick={() => saveBlob(new Blob([icsOf(posts)], { type: "text/calendar" }), "posting-plan.ics")} icon={<CalendarPlus size={16} aria-hidden />}>For your calendar</Button><Button variant="secondary" disabled={!posts.length} onClick={() => saveBlob(new Blob([`\ufeff${csvOf(posts)}`], { type: "text/csv" }), "posting-plan.csv")}>As a table</Button></div>
        {!own && <p className="tl-hint">An example. It goes away with your first post.</p>}
      </div>
      <div className="tl-panel">
        <div className="tl-panel-head"><h2>{day ? dayName(day) : monthName(ym)}</h2><div className="tl-actions"><Button variant="primary" onClick={fresh} icon={<Plus size={16} aria-hidden />}>Post</Button><Button variant="ghost" onClick={() => { setEdit(null); setMany({ from: day ?? now, weeks: "4", days: [1, 3], time: "09:00", net: "Instagram", ideas: "" }); }} icon={<Repeat size={16} aria-hidden />}>Series</Button></div></div>
        {error && <Note kind="error">{saying(error)}</Note>}
        {edit && (
          <form className="tx-edit" onSubmit={save}>
            <div className="tl-fields"><div className="tl-field"><label className="tl-label mb-2" htmlFor="tx-d">Day</label><input id="tx-d" type="date" className="tl-input" value={edit.date} onChange={on("date")} /></div><div className="tl-field"><label className="tl-label mb-2" htmlFor="tx-t">Time</label><input id="tx-t" type="time" className="tl-input" value={edit.time} onChange={on("time")} /></div><div className="tl-field"><label className="tl-label mb-2" htmlFor="tx-n">Where</label><select id="tx-n" className="tl-input tl-select" value={edit.net} onChange={on("net")}>{NETS.map((n) => <option key={n}>{n}</option>)}</select></div></div>
            <div><label className="tl-label mb-2" htmlFor="tx-w">What {l && <b data-over={size > l[3] || undefined}>{many(size)} of {many(l[3])}</b>}</label><textarea id="tx-w" className="tl-input tl-area" rows={4} value={edit.text} onChange={on("text")} placeholder="An idea, or the finished words" /></div>
            <div className="tl-actions"><Button variant="primary" htmlType="submit">{edit.id ? "Save" : "Add"}</Button><Button variant="subtle" onClick={() => setEdit(null)}>Cancel</Button>{edit.id && <Button variant="ghost" onClick={() => { put((p) => p.filter((x) => x.id !== edit.id)); setEdit(null); }} icon={<Trash2 size={16} aria-hidden />}>Remove</Button>}</div>
          </form>
        )}
        {many2 && (
          <form className="tx-edit" onSubmit={row}>
            <div><p className="tl-label mb-2">On these days</p><div className="tx-days" role="group" aria-label="On these days">{DAYS.map((d, i) => <Button variant="bare" key={d} aria-pressed={many2.days.includes(i)} onClick={() => setMany({ ...many2, days: many2.days.includes(i) ? many2.days.filter((x) => x !== i) : [...many2.days, i] })}>{d}</Button>)}</div></div>
            <div className="tl-fields">{[["from", "From", "date"], ["weeks", "Weeks", "text"], ["time", "Time", "time"]].map(([k, name, type]) => <div key={k} className="tl-field"><label className="tl-label mb-2" htmlFor={`tx-s${k}`}>{name}</label><input id={`tx-s${k}`} type={type} inputMode={k === "weeks" ? "numeric" : undefined} className="tl-input" value={many2[k]} onChange={(e) => setMany({ ...many2, [k]: e.target.value })} /></div>)}<div className="tl-field"><label className="tl-label mb-2" htmlFor="tx-sn">Where</label><select id="tx-sn" className="tl-input tl-select" value={many2.net} onChange={(e) => setMany({ ...many2, net: e.target.value })}>{NETS.map((n) => <option key={n}>{n}</option>)}</select></div></div>
            <div><label className="tl-label mb-2" htmlFor="tx-si">Ideas in turn, one on each line</label><textarea id="tx-si" className="tl-input tl-area" rows={3} value={many2.ideas} placeholder={"A tip\nBehind the scenes\nA question"} onChange={(e) => setMany({ ...many2, ideas: e.target.value })} /></div>
            <div className="tl-actions"><Button variant="primary" htmlType="submit">Add the series</Button><Button variant="subtle" onClick={() => setMany(null)}>Cancel</Button></div>
          </form>
        )}
        {list.length > 0 ? (
          <ul className="tx-posts">{list.map((p) => (
            <li key={p.id} data-n={COLOR[p.net] ?? 0} data-done={p.done || undefined}>
              <Button variant="bare" className="tx-tick" role="checkbox" aria-checked={!!p.done} aria-label={`Posted: ${p.text || p.net}`} disabled={!own} onClick={() => put((a) => a.map((x) => (x.id === p.id ? { ...x, done: !x.done } : x)))}><Check size={15} aria-hidden /></Button>
              <Button variant="bare" className="tx-open" disabled={!own} onClick={() => { setMany(null); setEdit(p); }}><small>{day ? "" : `${DAYS[weekday(p.date)]} ${Number(p.date.slice(8))}, `}{p.time}, {p.net}</small><span>{p.text || "Nothing written yet"}</span></Button>
              {own && <Button variant="subtle" aria-label={`Copy the words of ${p.text || p.net}`} disabled={!p.text} onClick={() => navigator.clipboard.writeText(p.text).then(() => notice.success("Copied."), () => notice.error("The browser did not allow copying."))} icon={<Copy size={16} aria-hidden />} />}
            </li>
          ))}</ul>
        ) : !edit && !many2 && <p className="tl-nothing">Nothing planned {day ? "for this day" : "this month"} yet.</p>}
      </div>
    </div>
  );
}
export const postingPlan = { kind: "page", start: { posts: null }, Page, titleOf: (s) => (s.posts?.length ? `${s.posts.length} posts from ${inOrder(s.posts)[0].date}` : "") };
