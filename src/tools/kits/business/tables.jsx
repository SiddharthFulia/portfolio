// A decision table with weights, and a time sheet.
import { useMemo } from "react";
import { FileSpreadsheet, Plus, RotateCcw, X } from "lucide-react";
import { Button, Slider } from "../../../components/ui";
import { problem } from "../../problem.js";
import { saveBlob } from "../../parts/actions";
import Chart from "../../parts/Charts";
import Note from "../../parts/Note";
import { cash, todayIso } from "./ask.js";
import { PAPER, Page, mix } from "./paper.js";
import { SavePages } from "./parts";
import { decide, hm, hoursOf } from "./tallies.js";
import "./bz.css";

const csv = (rows, name) => saveBlob(new Blob([`\ufeff${rows.map((r) => r.map((c) => (/[",\n;]/.test(c) ? `"${String(c).replace(/"/g, '""')}"` : c)).join(",")).join("\r\n")}`], { type: "text/csv" }), name);
const Cell = ({ label, ...rest }) => <input className="tl-input" aria-label={label} autoComplete="off" {...rest} />;

// ── Decision ──────────────────────────────────────────────────
const START = {
  title: "Which van do we buy?", options: ["Small, used", "Large, used", "Electric, new"],
  criteria: [{ name: "Price", weight: 8 }, { name: "Room for boards", weight: 9 }, { name: "Costs to run", weight: 5 }, { name: "Allowed in the city", weight: 6 }],
  marks: [[9, 6, 2], [3, 9, 7], [7, 4, 9], [5, 4, 10]],
};
function drawDecision(s, d) {
  const [b, a] = PAPER.a4, p = new Page(a, b), left = 190, w = (a - 72 - left) / s.options.length, h = Math.min(34, (b - 190) / (s.criteria.length + 1)), top = 96;
  p.fit(s.title, 36, 48, a - 72, { size: 20, bold: true });
  s.options.forEach((o, i) => { if (d.first.includes(i)) p.rect(36 + left + i * w, top - 26, w, 26 + h * s.criteria.length + 34, { fill: mix("#15803d", "#ffffff", 0.12), r: 6 }); p.fit(o, 36 + left + i * w + w / 2, top - 9, w - 10, { size: 11, bold: true, align: "center" }); });
  s.criteria.forEach((c, k) => {
    const y = top + k * h;
    p.line(36, y, a - 36, y, { stroke: "#dddbe4", lw: 0.6 }).fit(c.name, 40, y + h / 2 + 4, left - 60, { size: 11 }).text(`x ${c.weight}`, 36 + left - 8, y + h / 2 + 4, { size: 9, align: "right", color: "#5d5b68" });
    s.options.forEach((_, i) => p.text(String(s.marks[k]?.[i] ?? 0), 36 + left + i * w + w / 2, y + h / 2 + 4, { size: 11, align: "center" }));
  });
  const y = top + s.criteria.length * h;
  p.line(36, y, a - 36, y, { stroke: "#16151c", lw: 1 }).text("Points of 100", 40, y + 21, { size: 11, bold: true });
  s.options.forEach((_, i) => p.text(d.points[i].toFixed(1), 36 + left + i * w + w / 2, y + 21, { size: 13, bold: true, align: "center" }));
  return p;
}
export const decisionMatrix = {
  kind: "page", start: START, titleOf: (s) => s.title,
  Page({ work }) {
    const { state: s, set } = work, d = useMemo(() => decide(s.options, s.criteria, s.marks), [s]), said = d.first.map((i) => s.options[i] || `Option ${i + 1}`);
    const put = (f) => set((x) => ({ ...x, ...f(x) })), at = (l, i, v) => l.map((x, k) => (k === i ? v : x)), out = (l, i) => l.filter((_, k) => k !== i);
    return (
      <div className="bz-board">
        <div className="bz-top"><Cell label="Title" value={s.title} onChange={(e) => put(() => ({ title: e.target.value }))} className="tl-input bz-title" />{s !== START && <Button variant="subtle" onClick={() => set(START)} icon={<RotateCcw size={15} aria-hidden />}>Example</Button>}</div>
        <div className="tl-bench" data-two style={{ marginTop: 0 }}>
          <div className="tl-panel">
            <h2 className="bz-h">What can you choose?</h2>
            <ul className="bz-options">{s.options.map((o, i) => (
              <li key={i}><Cell label={`Option ${i + 1}`} value={o} onChange={(e) => put((x) => ({ options: at(x.options, i, e.target.value) }))} />{s.options.length > 2 && <Button variant="ghost" aria-label={`Remove ${o}`} icon={<X size={16} aria-hidden />} onClick={() => put((x) => ({ options: out(x.options, i), marks: x.marks.map((m) => out(m, i)) }))} />}</li>
            ))}</ul>
            {s.options.length < 6 && <Button variant="secondary" className="self-start" icon={<Plus size={17} aria-hidden />} onClick={() => put((x) => ({ options: [...x.options, `Option ${x.options.length + 1}`], marks: x.marks.map((m) => [...m, 5]) }))}>Option</Button>}
          </div>
          <div className="tl-panel" aria-live="polite">
            <p className="tl-label">{d.sum ? (said.length > 1 ? "Level" : "Best") : "No weight yet"}</p>
            <p className="tl-big-value" style={{ "--len": Math.max(12, said.join(" and ").length) }}>{d.sum ? said.join(" and ") : "Nothing counts so far"}</p>
            <Chart kind="bars" data={s.options.map((o, i) => [o || `Option ${i + 1}`, d.points[i]])} format={(x) => `${x.toFixed(1)} of 100`} />
            {d.sum > 0 && said.length === 1 && <Note>{d.turns.length ? `Without "${d.turns[0][0]}" the winner would be ${d.turns[0][1]}. Think about how much that really counts.` : "It stays the winner even if any one of the points below did not count."}</Note>}
          </div>
        </div>
        <ul className="bz-criteria">{s.criteria.map((c, k) => (
          <li key={k} className="tl-panel">
            <div className="bz-criterion"><Cell label={`Point ${k + 1}`} value={c.name} onChange={(e) => put((x) => ({ criteria: at(x.criteria, k, { ...c, name: e.target.value }) }))} />{s.criteria.length > 1 && <Button variant="ghost" aria-label={`Remove ${c.name}`} icon={<X size={16} aria-hidden />} onClick={() => put((x) => ({ criteria: out(x.criteria, k), marks: out(x.marks, k) }))} />}</div>
            <p className="tl-label">How much it counts<b>{c.weight}</b></p>
            <Slider min={0} max={10} value={c.weight} accent="violet" aria-label={`How much ${c.name} counts`} onChange={(v) => put((x) => ({ criteria: at(x.criteria, k, { ...x.criteria[k], weight: v }) }))} />
            {s.options.map((o, i) => (
              <div key={i} className="bz-mark"><span>{o || `Option ${i + 1}`}</span><Slider min={0} max={10} value={s.marks[k]?.[i] ?? 0} aria-label={`${o}: ${c.name}`} onChange={(v) => put((x) => ({ marks: at(x.marks, k, at(x.options.map((_, z) => x.marks[k]?.[z] ?? 0), i, v)) }))} /><b>{s.marks[k]?.[i] ?? 0}</b></div>
            ))}
          </li>
        ))}</ul>
        <div className="bz-top">{s.criteria.length < 15 && <Button variant="secondary" icon={<Plus size={17} aria-hidden />} onClick={() => put((x) => ({ criteria: [...x.criteria, { name: `Point ${x.criteria.length + 1}`, weight: 5 }], marks: [...x.marks, x.options.map(() => 5)] }))}>What else counts</Button>}</div>
        <SavePages name={s.title || "Decision"} svg make={() => { if (!d.sum) problem("At least one point has to count more than 0."); return [drawDecision(s, d)]; }}>
          <Button variant="secondary" icon={<FileSpreadsheet size={17} aria-hidden />} onClick={() => csv([["", "Weight", ...s.options], ...s.criteria.map((c, k) => [c.name, String(c.weight), ...s.options.map((_, i) => String(s.marks[k]?.[i] ?? 0))]), ["Points of 100", "", ...d.points.map((x) => x.toFixed(1))]], "decision.csv")}>CSV</Button>
        </SavePages>
        <p className="tl-hint">0 is bad and 10 is very good, also for prices: give a cheap thing a high mark.</p>
      </div>
    );
  },
};

// ── Time sheet ────────────────────────────────────────────────
const monday = (() => { const d = new Date(); return -((d.getDay() + 6) % 7); })();
const WEEK = { title: "Robin Example", rate: "", step: "0", rows: [["8:30", "17:00", "30", "Drawings for the book shop"], ["8:30", "17:15", "45", "Cut and glue"], ["9:00", "16:30", "30", "Fitting"], ["8:30", "17:00", "30", "Oil, second coat"], ["8:30", "14:00", "0", "Delivery"]].map(([from, to, pause, what], i) => ({ date: todayIso(monday + i), from, to, pause, what })) };
const named = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? ""); return m ? new Date(Date.UTC(m[1], m[2] - 1, m[3])).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }) : ""; };
function drawSheet(s, h) {
  const [a, b] = PAPER.a4, pages = [], each = 34;
  for (let n = 0; n < Math.max(1, h.rows.length); n += each) {
    const p = new Page(a, b), list = h.rows.slice(n, n + each), end = n + each >= h.rows.length;
    p.text("Time sheet", 40, 60, { size: 20, bold: true }).fit(s.title, a - 40, 60, 260, { size: 12, align: "right" });
    const X = [44, 150, 200, 250, 300, a - 44], head = ["Day", "From", "To", "Break", "Work", "Hours"];
    p.rect(40, 80, a - 80, 20, { fill: "#16151c", r: 4 }); head.forEach((t, i) => p.text(t, X[i], 94, { size: 9, bold: true, color: "#ffffff", align: i === 5 ? "right" : "left" }));
    list.forEach((r, i) => { const y = 100 + i * 18; if (i % 2) p.rect(40, y, a - 80, 18, { fill: "#f4f3f7" }); [named(r.date), r.from, r.to, r.pause ? `${r.pause} min` : ""].forEach((t, k) => p.text(t, X[k], y + 12.5, { size: 9 })); p.fit(r.what, X[4], y + 12.5, 190, { size: 9 }).text(hm(r.min), X[5], y + 12.5, { size: 9, align: "right" }); });
    let y = 100 + list.length * 18 + 8;
    if (end) {
      p.line(40, y, a - 40, y, { lw: 1, stroke: "#16151c" }).text("Together", 44, y + 18, { size: 11, bold: true }).text(`${hm(h.total)} (${(h.total / 60).toFixed(2)} hours)`, a - 44, y + 18, { size: 11, bold: true, align: "right" });
      if (h.per) p.text(`At ${cash(h.per)} an hour`, 44, y + 36, { size: 11 }).text(cash(h.pay), a - 44, y + 36, { size: 11, bold: true, align: "right" });
      y += 100; for (const [x, t] of [[44, "Date, signature"], [a / 2 + 10, "Date, signature of the customer or employer"]]) p.line(x, y, x + 220, y, { stroke: "#5d5b68", lw: 0.6 }).text(t, x, y + 11, { size: 8, color: "#5d5b68" });
    }
    pages.push(p);
  }
  return pages;
}
export const timeSheet = {
  kind: "page", start: WEEK, titleOf: (s) => s.title,
  Page({ work }) {
    const { state: s, set } = work;
    let h, error = null;
    try { h = hoursOf(s.rows, { rate: s.rate, step: Number(s.step) }); } catch (e) { error = e.message; h = hoursOf(s.rows, { step: Number(s.step) }); }
    const wrong = error ?? h.wrong, put = (i, p) => set((x) => ({ ...x, rows: x.rows.map((r, k) => (k === i ? { ...r, ...p } : r)) }));
    const next = () => set((x) => { const l = x.rows.at(-1), m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(l?.date ?? ""), d = m ? new Date(Date.UTC(m[1], m[2] - 1, Number(m[3]) + 1)).toISOString().slice(0, 10) : todayIso(); return { ...x, rows: [...x.rows, { date: d, from: l?.from ?? "9:00", to: l?.to ?? "17:00", pause: l?.pause ?? "30", what: "" }] }; });
    const need = () => { if (wrong) problem(wrong); if (!h.total) problem("Fill in at least one day first."); return h; };
    return (
      <div className="bz-board">
        <div className="bz-top"><Cell label="Whose hours" value={s.title} onChange={(e) => set((x) => ({ ...x, title: e.target.value }))} className="tl-input bz-title" placeholder="Name" /><Button variant="subtle" icon={<RotateCcw size={15} aria-hidden />} onClick={() => set((x) => ({ ...x, rows: x.rows.length ? [] : WEEK.rows }))}>{s.rows.length ? "Remove all days" : "Example"}</Button></div>
        <div className="tl-panel bz-days">
          {s.rows.map((r, i) => (
            <div key={i} className="bz-day" data-wrong={!!h.rows[i].wrong || undefined}>
              <label className="bz-mini bz-date"><span>Day</span><input type="date" className="tl-input" aria-label={`Day, line ${i + 1}`} value={r.date} onChange={(e) => put(i, { date: e.target.value })} /></label>
              <label className="bz-mini"><span>From</span><Cell label={`From, line ${i + 1}`} value={r.from} onChange={(e) => put(i, { from: e.target.value })} /></label>
              <label className="bz-mini"><span>To</span><Cell label={`To, line ${i + 1}`} value={r.to} onChange={(e) => put(i, { to: e.target.value })} /></label>
              <label className="bz-mini"><span>Break, min</span><Cell label={`Break in minutes, line ${i + 1}`} inputMode="numeric" value={r.pause} onChange={(e) => put(i, { pause: e.target.value })} /></label>
              <label className="bz-mini bz-what"><span>Work</span><Cell label={`Work, line ${i + 1}`} value={r.what} onChange={(e) => put(i, { what: e.target.value })} /></label>
              <div className="bz-mini bz-sum-cell"><span>Hours</span><output title={h.rows[i].night ? "Past midnight" : undefined}>{hm(h.rows[i].min)}</output></div>
              <Button variant="ghost" aria-label={`Remove line ${i + 1}`} icon={<X size={16} aria-hidden />} onClick={() => set((x) => ({ ...x, rows: x.rows.filter((_, k) => k !== i) }))} />
            </div>
          ))}
          <Button variant="secondary" className="self-start" icon={<Plus size={17} aria-hidden />} disabled={s.rows.length > 199} onClick={next}>Next day</Button>
        </div>
        <div className="tl-panel grid gap-4" aria-live="polite">
          <div className="bz-total">
            <div><p className="tl-label">Together</p><p className="tl-big-value" style={{ "--len": 12 }}>{hm(h.total)}</p><p className="tl-hint">{(h.total / 60).toLocaleString("en-US", { maximumFractionDigits: 2 })} hours</p></div>
            {h.per > 0 && <div><p className="tl-label">Pay</p><p className="tl-big-value" style={{ "--len": 12 }}>{cash(h.pay)}</p></div>}
            <div className="tl-field"><label className="tl-label" htmlFor="bz-rate">Pay for an hour</label><input id="bz-rate" className="tl-input" inputMode="decimal" value={s.rate} placeholder="Leave empty for hours only" onChange={(e) => set((x) => ({ ...x, rate: e.target.value }))} /></div>
            <div className="tl-field"><label className="tl-label" htmlFor="bz-step">Round each day</label><select id="bz-step" className="tl-input tl-select" value={s.step} onChange={(e) => set((x) => ({ ...x, step: e.target.value }))}>{[["0", "To the minute"], ["5", "To 5 minutes"], ["6", "To 6 minutes"], ["15", "To 15 minutes"], ["30", "To 30 minutes"]].map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          </div>
          {wrong && <Note kind="error">{wrong}</Note>}
          <SavePages name={`Time sheet ${s.title}`} make={() => drawSheet(s, need())}>
            <Button variant="secondary" icon={<FileSpreadsheet size={17} aria-hidden />} onClick={() => csv([["Day", "From", "To", "Break in minutes", "Work", "Hours", "Hours as a decimal"], ...h.rows.map((r) => [r.date, r.from, r.to, r.pause, r.what, hm(r.min), (r.min / 60).toFixed(2)])], "time-sheet.csv")}>CSV</Button>
          </SavePages>
          <p className="tl-hint">An end before the start counts as the next morning. {h.total > 0 && s.rows.length > 1 ? `On average ${hm(h.total / h.rows.filter((r) => r.min).length)} a day.` : ""}</p>
        </div>
      </div>
    );
  },
};
