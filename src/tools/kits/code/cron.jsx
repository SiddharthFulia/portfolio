// A cron line, read and built: in words, on a week, and the next times.
import { useEffect, useMemo, useState } from "react";
import { Button } from "../../../components/ui";
import { CopyButton } from "../../parts/actions";
import { TextOut } from "../../parts/Answer";
import Fields from "../../parts/Fields";
import Note, { saying } from "../../parts/Note";
import { moment, known, placeOf, places, wall } from "../math/zones.js";
import { DAYS, MONTHS, PARTS, crontabLine, nextTimes, onClock, readCron, sayCron, two, weekOf } from "./cron-read.js";
import { fromNow } from "./when.js";
import "./code.css";

const PRESETS = [["Every 5 minutes", "*/5 * * * *"], ["Every hour", "0 * * * *"], ["Every day at 3", "0 3 * * *"], ["Weekdays at 9", "0 9 * * 1-5"], ["Mondays", "0 8 * * 1"], ["First of the month", "0 0 1 * *"], ["Every quarter", "0 6 1 1,4,7,10 *"], ["Twice a day", "0 6,18 * * *"]];
const HINTS = { minute: "0 to 59", hour: "0 to 23", day: "1 to 31", month: "1 to 12, jan", weekday: "0 to 7, mon" };
const ODD = { gone: "The clocks go forward over this time. Most crons run it right after the change, some skip it.", twice: "The clocks go back, so this time comes twice. Most crons run it once, some twice." };

function Cron({ work }) {
  const { line, zone, place, command, log } = work.state;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(t); }, []);
  const here = Intl.DateTimeFormat().resolvedOptions().timeZone.replace(/Calcutta$/, "Kolkata"); // browsers still say it the old way
  const where = zone === "utc" ? "UTC" : zone === "other" && known(place) ? place : here;
  const all = useMemo(() => (zone === "other" ? places().map(([name, z]) => [`${name}|${z}`, name]) : []), [zone]);
  const got = useMemo(() => {
    try {
      const c = readCron(line), w = wall(where, now), from = [w.y, w.m, w.d, w.h, w.min];
      return { c, say: sayCron(c), next: nextTimes(c, from, 8).map((t) => ({ ...t, ...onClock(t, where, moment, wall) })), week: weekOf(c, from) };
    } catch (e) { return { error: saying(e) }; }
  }, [line, where, now]);
  const odd = got.next?.find((t) => t.odd)?.odd;
  const words = got.c?.words ?? line.trim().split(/\s+/);
  const put = (i, v) => { const w = Array.from({ length: 5 }, (_, k) => words[k] ?? "*"); w[i] = v.replace(/\s+/g, "") || "*"; work.set({ line: w.join(" ") }); };
  const mine = (t) => { const w = wall(here, t.ms); return `${two(w.h)}:${two(w.min)} for you`; };
  const most = Math.max(1, ...(got.week ?? []).flatMap((d) => d.hours));
  return (
    <div className="grid gap-4">
      <div className="tl-panel">
        <label htmlFor="cr-line" className="tl-label">Cron line</label>
        <input id="cr-line" className="tl-input cd-cron-line" value={line} spellCheck={false} autoComplete="off" autoCapitalize="off" onChange={(e) => work.set({ line: e.target.value })} />
        {got.error ? <Note kind="error" className="mt-4">{got.error}</Note> : <p className="cd-cron-say" aria-live="polite">{got.say}</p>}
        <div className="cd-cron-parts">
          {PARTS.map((p, i) => <div key={p.id}><label htmlFor={`cr-${p.id}`}>{p.label}</label><input id={`cr-${p.id}`} className="tl-input" value={words[i] ?? ""} spellCheck={false} autoComplete="off" autoCapitalize="off" onChange={(e) => put(i, e.target.value)} /><small>{HINTS[p.id]}</small></div>)}
        </div>
        <ul className="cd-presets" aria-label="Common ones">{PRESETS.map(([name, v]) => <li key={v}><Button variant="ghost" aria-pressed={line.trim() === v} onClick={() => work.set({ line: v })}>{name}</Button></li>)}</ul>
      </div>
      <div className="tl-bench" data-form>
        <div className="tl-panel">
          <Fields fields={[{ id: "zone", label: "Time of", type: "choice", options: [["here", here.split("/").at(-1).replaceAll("_", " ") || "This device"], ["utc", "UTC"], ["other", "Another place"]], hint: "Cron uses the time zone of the machine it runs on. Many servers run on UTC." }]} values={work.state} onChange={(v) => work.set(v)} />
          {zone === "other" && <Fields className="mt-4" fields={[{ id: "at", label: "Place", type: "choice", options: all, wide: true }]} values={{ at: all.find(([k]) => k.endsWith(`|${where}`) && k.startsWith(work.state.city ?? ""))?.[0] ?? all.find(([k]) => k.endsWith(`|${where}`))?.[0] }} onChange={({ at }) => { const [city, z] = at.split("|"); work.set({ city, place: z }); }} />}
          <h2 className="tl-label mt-6">The next times{where !== here && ` in ${where === "UTC" ? "UTC" : work.state.city || placeOf(where)}`}</h2>
          {got.next?.length > 0 && <ol className="cd-next">{got.next.map((t, i) => <li key={i}><b>{two(t.h)}:{two(t.min)}</b><span>{DAYS[t.dow]}, {t.d} {MONTHS[t.m - 1]} {t.y}</span><small>{fromNow(t.ms / 1000, now / 1000)}{where !== here && `, ${mine(t)}`}</small></li>)}</ol>}
          {odd && <Note className="mt-3">{ODD[odd]}</Note>}
          {got.next && !got.next.length && <Note kind="error" className="mt-3">This never runs in the next nine years. Is there a month without that day in it, such as 30 February?</Note>}
        </div>
        <div className="tl-panel">
          <h2 className="tl-label">The next seven days, hour by hour</h2>
          {got.week && (
            <div className="cd-week" role="img" aria-label={`It runs ${got.week.reduce((a, d) => a + d.hours.reduce((x, y) => x + y, 0), 0)} times in the next seven days`}>
              {got.week.map((d) => <div key={d.d}><span>{DAYS[d.dow].slice(0, 3)} {d.d}</span>{d.hours.map((n, h) => <i key={h} title={n ? `${DAYS[d.dow]} ${two(h)}:00, ${n} ${n === 1 ? "time" : "times"}` : undefined} style={n ? { "--n": 0.35 + (0.65 * n) / most } : undefined} data-on={n > 0 || undefined} />)}</div>)}
              <div aria-hidden><span />{Array.from({ length: 24 }, (_, h) => <small key={h}>{h % 6 ? "" : h}</small>)}</div>
            </div>
          )}
          <h2 className="tl-label mt-6">For your crontab</h2>
          <Fields className="mt-3" fields={[{ id: "command", label: "Command", type: "text", wide: true }, { id: "log", label: "Write what it says to", type: "text", wide: true, placeholder: "/home/ada/tidy.log" }]} values={{ command, log }} onChange={(v) => work.set(v)} />
          {got.c && command.trim() ? <div className="mt-4"><TextOut text={`${crontabLine(got.c.words, command, log)}\n`} label="The whole line" file="crontab.txt" lang="shell" /></div> : got.c && <div className="tl-actions mt-4"><CopyButton text={got.c.words.join(" ")} variant="primary" /></div>}
          <p className="tl-hint mt-3">Open your crontab with crontab -e. In the night when the clocks change, a job between 1 and 3 can be skipped or run twice. A server on UTC has no such night.</p>
        </div>
      </div>
    </div>
  );
}
export const cronTimes = { kind: "page", start: { line: "30 9 * * 1-5", zone: "here", place: "Europe/London", city: "London", command: "/home/ada/bin/tidy.sh", log: "" }, titleOf: (s) => s.line, Page: Cron };
