// The day in several places under one another. One line goes through all of
// them: move it and every clock says what it shows at that moment.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Clock, Plus, X } from "lucide-react";
import { Button, Slider } from "../../../components/ui";
import { CopyButton } from "../../parts/actions";
import { day, dayNumber, fromNumber, iso, say, today } from "./days.js";
import { list } from "./say.js";
import { clock, dayLong, here, moment, offset, placeOf, places, sign, together, turn, usesHalf, wall } from "./zones.js";
import "./look.css";
import "./zones.css";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], MOST = 10;
const first = () => { const mine = here(); return [{ name: placeOf(mine), zone: mine }, ...[["London", "Europe/London"], ["New York", "America/New_York"], ["Tokyo", "Asia/Tokyo"], ["Delhi", "Asia/Kolkata"]].filter(([, z]) => z !== mine).slice(0, 3).map(([name, zone]) => ({ name, zone }))]; };

/** A field that finds a city or a zone, as buttons under it. */
export function PlaceField({ onPick, have, label = "Add a place" }) {
  const id = useId(), all = useMemo(places, []), [word, setWord] = useState("");
  const w = word.trim().toLowerCase(), plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const hits = w ? all.filter(([n, z]) => !have.some((p) => p.name === n) && (plain(n).includes(plain(w)) || z.toLowerCase().includes(w.replaceAll(" ", "_")))).sort((a, b) => plain(b[0]).startsWith(plain(w)) - plain(a[0]).startsWith(plain(w))).slice(0, 6) : [];
  const take = ([name, zone]) => { onPick({ name, zone }); setWord(""); };
  return (
    <div className="ma-place">
      <label className="tl-label" htmlFor={id}>{label}</label>
      <input id={id} className="tl-input" value={word} autoComplete="off" placeholder="Mumbai, Berlin, Sydney" onChange={(e) => setWord(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && hits[0]) { e.preventDefault(); take(hits[0]); } }} />
      {w && <div className="ma-hits">{hits.length ? hits.map((p) => <Button variant="bare" key={p.join()} onClick={() => take(p)}><Plus size={15} aria-hidden /><span>{p[0]}</span><small>{p[1].split("/")[0].replaceAll("_", " ")}</small></Button>) : <p className="tl-hint">No place with that name. Try the largest city in the same time zone.</p>}</div>}
    </div>
  );
}

// no date is today, also when this is opened again tomorrow; `again` is the second time an hour comes in autumn
const START = { places: first(), date: null, at: 14 * 60, again: 0, from: 9, to: 18, half: usesHalf() };
const minutesOf = (w) => w.h * 60 + w.min, hours = (min) => (min === 60 ? "an hour" : min % 60 ? `${min} minutes` : `${min / 60} hours`);

function Strip({ base, long, zone, half, from, to }) {
  // each hour of the clock there, cut where the date changes
  const parts = [], start = base;
  for (let t = 0; t < long;) { const w = wall(zone, start + t * 60000), left = 60 - w.min, end = Math.min(long, t + left); parts.push([t, end, w.h]); t = end; }
  return (
    <div className="ma-day" aria-hidden>
      {parts.map(([a, b, h]) => <i key={a} data-at={h >= from && h < to ? "work" : h >= 7 && h < 22 ? "day" : "night"} data-new={h === 0 || undefined} data-says={h % 3 === 0 || undefined} style={{ left: `${(a / long) * 100}%`, width: `${((b - a) / long) * 100}%` }}>{h % 3 === 0 && b - a > 29 && <span data-six={h % 6 === 0 || undefined}>{half ? h % 12 || 12 : h}</span>}</i>)}
    </div>
  );
}

export const timeZoneConverter = {
  kind: "page", start: START, titleOf: (s) => s.places?.map((p) => p.name).join(", "),
  Page({ work }) {
    const { state: s, set } = work, change = (more) => set((x) => ({ ...x, ...more })), rows = useRef(null), id = useId();
    let n; try { n = day(s.date); } catch { n = today(); }
    const { y, m, d } = fromNumber(n), one = s.places[0], base = moment(one.zone, y, m, d, 0), long = dayLong(one.zone, y, m, d), now = moment(one.zone, y, m, d, s.at) + (s.again ?? 0) * 60000, gone = Math.round((now - base) / 60000), mine = offset(one.zone, now);
    // so many minutes after midnight: 2:30 is not always the 150th of them
    const go = (t) => { const w = wall(one.zone, base + t * 60000), at = minutesOf(w); change({ at, again: t - Math.round((moment(one.zone, y, m, d, at) - base) / 60000) }); };
    const nowThere = () => { const w = wall(one.zone, Date.now()), at = minutesOf(w); change({ date: iso(dayNumber(w.y, w.m, w.d)), at, again: 0 }); };
    const turns = useMemo(() => { const found = []; for (const p of s.places) { const t = turn(p.zone, base - 60000, base + (long - 1) * 60000); if (!t) continue; const key = `${t.by} ${minutesOf(wall(p.zone, t.at))}`, same = found.find((f) => f.key === key); if (same) same.names.push(p.name); else found.push({ key, by: t.by, at: minutesOf(wall(p.zone, t.at - 60000)) + 1, names: [p.name] }); } return found; }, [s.places, base, long]);
    const good = useMemo(() => together(s.places, y, m, d, s.from, s.to), [s.places, y, m, d, s.from, s.to]);
    const told = (p) => { const w = wall(p.zone, now); return `${DAYS[w.week]} ${w.d} ${new Date(Date.UTC(2020, w.m - 1, 1)).toLocaleString("en-US", { month: "short", timeZone: "UTC" })}`; };
    const time = (p) => { const w = wall(p.zone, now); return clock(w.h, w.min, s.half); };
    const text = `${say(n)}\n${s.places.map((p) => `${p.name}: ${time(p)}, ${told(p)}`).join("\n")}`;
    const drag = (e) => { if (e.type === "pointermove" && !e.buttons) return; const b = rows.current.querySelector(".ma-day").getBoundingClientRect(); go(Math.max(0, Math.min(long - 15, Math.round((((e.clientX - b.left) / b.width) * long) / 15) * 15))); };
    const mark = (t) => clock(Math.floor(t / 60) % 24, t % 60, s.half);
    return (
      <div className="tl-panel ma-zones">
        <div className="ma-zones-top">
          <div><label className="tl-label" htmlFor={`${id}d`}>Day in {one.name}</label><input id={`${id}d`} type="date" className="tl-input" value={s.date ?? iso(n)} onChange={(e) => change({ date: e.target.value, again: 0 })} /></div>
          <div><label className="tl-label" htmlFor={`${id}t`}>Time in {one.name}</label><input id={`${id}t`} type="time" className="tl-input" value={`${String(Math.floor(s.at / 60)).padStart(2, "0")}:${String(s.at % 60).padStart(2, "0")}`} onChange={(e) => { const [h, mi] = e.target.value.split(":").map(Number); if (e.target.value) change({ at: h * 60 + mi, again: 0 }); }} /></div>
          <div><label className="tl-label" htmlFor={`${id}f`}>Work starts</label><select id={`${id}f`} className="tl-input tl-select" value={s.from} onChange={(e) => change({ from: Number(e.target.value), to: Math.max(s.to, Number(e.target.value) + 1) })}>{Array.from({ length: 23 }, (_, h) => <option key={h} value={h}>{clock(h, 0, s.half)}</option>)}</select></div>
          <div><label className="tl-label" htmlFor={`${id}e`}>and ends</label><select id={`${id}e`} className="tl-input tl-select" value={s.to} onChange={(e) => change({ to: Number(e.target.value), from: Math.min(s.from, Number(e.target.value) - 1) })}>{Array.from({ length: 24 }, (_, h) => <option key={h} value={h + 1}>{h === 23 ? "midnight" : clock(h + 1, 0, s.half)}</option>)}</select></div>
        </div>
        <div className="ma-slide"><Slider min={0} max={long - 15} step={15} value={gone} onChange={go} tooltip={{ formatter: null }} aria-label={`Move the time in ${one.name}`} /></div>
        <ul className="ma-rows" ref={rows} style={{ "--at": gone / long }}>
          {s.places.map((p, i) => { const off = offset(p.zone, now) - mine, w = wall(p.zone, now), late = (Date.UTC(w.y, w.m - 1, w.d) - Date.UTC(y, m - 1, d)) / 864e5, x = w.h + w.min / 60; return (
            <li key={p.name + p.zone}>
              <div className="ma-who"><b>{p.name}</b><small>{i ? (off ? `${sign(off)} h` : "same time") : `UTC${sign(mine)}`}</small></div>
              <div className="ma-now" data-at={x >= s.from && x < s.to ? "work" : x >= 7 && x < 22 ? "day" : "night"}><b>{time(p)}</b><small>{told(p)}{late ? <em>{late > 0 ? " next day" : " day before"}</em> : null}</small></div>
              <Button variant="bare" className="ma-x" aria-label={i ? `Take ${p.name} away` : `${p.name} is the first place`} disabled={s.places.length < 2} onClick={() => change({ places: s.places.filter((q) => q !== p) })}><X size={17} aria-hidden /></Button>
              <div className="ma-touch" onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); drag(e); }} onPointerMove={drag}><Strip base={base} long={long} zone={p.zone} half={s.half} from={s.from} to={s.to} /><u aria-hidden /></div>
            </li>
          ); })}
        </ul>
        <p className="ma-good" role="status">{s.places.length < 2 ? "Add a second place to compare." : good.length ? <>Everybody is at work {list(good.map(([a, b]) => `from ${mark(a)} to ${mark(b)}`))}, {one.name} time. <Button variant="bare" onClick={() => change({ at: good[0][0], again: 0 })}>Go there</Button></> : "There is no moment on this day at which everybody is at work. Somebody has to start early or stay late."}</p>
        {turns.map((t) => <p key={t.key} className="ma-turn">{`The clocks in ${list(t.names)} go ${t.by > 0 ? "forward" : "back"} ${hours(Math.abs(t.by))} at ${mark(t.at)} on this day.${long !== 1440 && t.names.includes(one.name) ? ` It has ${long / 60} hours.` : ""}`}</p>)}
        <div className="ma-key" aria-hidden><span><i data-at="work" />work</span><span><i data-at="day" />awake</span><span><i data-at="night" />night</span></div>
        <div className="ma-zones-end">
          {s.places.length < MOST ? <PlaceField have={s.places} onPick={(p) => change({ places: [...s.places, p] })} /> : <p className="tl-hint">Ten places are the most.</p>}
          <div className="tl-actions"><CopyButton text={text} label="Copy these times" variant="primary" /><Button variant="secondary" onClick={nowThere} icon={<Clock size={16} aria-hidden />}>Now</Button><Button variant="ghost" onClick={() => change({ half: !s.half })}>{s.half ? "Show 24 hours" : "Show am and pm"}</Button></div>
        </div>
      </div>
    );
  },
};

function Face({ w }) {
  const h = (w.h % 12) + w.min / 60, night = w.h < 6 || w.h >= 20, hand = (turn, long, wide) => <line x1="50" y1="50" x2={50 + long * Math.sin(turn * 2 * Math.PI)} y2={50 - long * Math.cos(turn * 2 * Math.PI)} strokeWidth={wide} />;
  return (
    <svg viewBox="0 0 100 100" className="ma-face" data-night={night || undefined} aria-hidden>
      <circle cx="50" cy="50" r="47" />{Array.from({ length: 12 }, (_, i) => <path key={i} d={`M50 ${i % 3 ? 8.5 : 7}V${i % 3 ? 12 : 15}`} transform={`rotate(${i * 30} 50 50)`} strokeWidth={i % 3 ? 1.2 : 2.6} />)}
      {hand(h / 12, 24, 4)}{hand((w.min + w.s / 60) / 60, 35, 2.8)}<g className="ma-second">{hand(w.s / 60, 38, 1.2)}</g><circle className="ma-pin" cx="50" cy="50" r="3" />
    </svg>
  );
}
export const worldClock = {
  kind: "page", start: { places: first(), half: usesHalf() }, titleOf: (s) => s.places?.map((p) => p.name).join(", "),
  Page({ work }) {
    const { state: s, set } = work, change = (more) => set((x) => ({ ...x, ...more })), [now, setNow] = useState(Date.now);
    useEffect(() => { let t; const tick = () => { setNow(Date.now()); t = setTimeout(tick, 1000 - (Date.now() % 1000) + 5); }; tick(); document.addEventListener("visibilitychange", tick); return () => { clearTimeout(t); document.removeEventListener("visibilitychange", tick); }; }, []);
    const mine = offset(s.places[0]?.zone ?? here(), now);
    return (
      <div className="tl-panel">
        <ul className="ma-clocks">
          {s.places.map((p, i) => { const w = wall(p.zone, now), off = offset(p.zone, now) - mine, [time, noon] = clock(w.h, w.min, s.half).split(" "); return (
            <li key={p.name + p.zone}>
              <Face w={w} />
              <p className="ma-clock-time" role="timer" aria-label={`Time in ${p.name}`}>{time}<small>{`:${String(w.s).padStart(2, "0")}${noon ? ` ${noon}` : ""}`}</small></p>
              <h2>{p.name}</h2>
              <p className="tl-hint">{`${DAYS[w.week]} ${w.d}, ${i ? (off ? `${sign(off)} h` : "same time") : `UTC${sign(mine)}`}`}</p>
              <Button variant="bare" className="ma-x" aria-label={`Take ${p.name} away`} onClick={() => change({ places: s.places.filter((q) => q !== p) })}><X size={17} aria-hidden /></Button>
            </li>
          ); })}
        </ul>
        {!s.places.length && <p className="tl-hint">No clocks yet. Add a city below.</p>}
        <div className="ma-zones-end">
          {s.places.length < 24 ? <PlaceField label="Add a city" have={s.places} onPick={(p) => change({ places: [...s.places, p] })} /> : <p className="tl-hint">Twenty-four clocks are the most.</p>}
          <div className="tl-actions"><Button variant="ghost" onClick={() => change({ half: !s.half })}>{s.half ? "Show 24 hours" : "Show am and pm"}</Button></div>
        </div>
      </div>
    );
  },
};
