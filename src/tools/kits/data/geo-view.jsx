// GeoJSON and GPX on a map without tiles, with their measures.
import { useEffect, useMemo, useRef, useState } from "react";
import { X as Close, LocateFixed } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton, SaveButton } from "../../parts/actions";
import Note from "../../parts/Note";
import GeoMap from "./GeoMap";
import Grid from "./Grid";
import Source from "./Source";
import { niceTicks } from "./chart-data.js";
import { far, lengthOf, openGeo, openTrack, wide } from "./geo.js";
import { count } from "./slow.js";
import { names, writeCsv } from "./table.js";
import useJob from "./useJob";

const AGRA = [78.0081, 27.1767], DELHI = [77.209, 28.6139], JAIPUR = [75.7873, 26.9124];
const place = (coordinates, name, state) => ({ type: "Feature", properties: { name, state }, geometry: { type: "Point", coordinates } });
const GEO = JSON.stringify({ type: "FeatureCollection", features: [
  { type: "Feature", properties: { name: "Golden Triangle", kind: "area" }, geometry: { type: "Polygon", coordinates: [[DELHI, JAIPUR, AGRA, DELHI]] } },
  { type: "Feature", properties: { name: "Delhi to Agra, as the crow flies" }, geometry: { type: "LineString", coordinates: [DELHI, AGRA] } },
  place(DELHI, "Delhi", "Delhi"), place(AGRA, "Agra", "Uttar Pradesh"), place(JAIPUR, "Jaipur", "Rajasthan"),
] }, null, 1);

const measure = (s) => (s.area ? wide(s.area) : s.length ? far(s.length) : s.points.length > 1 ? count(s.points.length, "point") : s.points.length ? `${s.points[0][1].toFixed(5)}, ${s.points[0][0].toFixed(5)}` : "no place");
const say = (v) => (v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v));
const boxOf = (s) => { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (const [x, y] of [...s.points, ...s.lines.flat(), ...s.areas.flat(2)]) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); } return b; };

export const geojsonViewer = {
  kind: "page", start: { input: GEO, name: "" }, titleOf: (s) => s.name || "GeoJSON",
  Page: function GeoPage({ tool, work }) {
    const { answer, error } = useJob(openGeo, work.state.input), [picked, setPicked] = useState(null), map = useRef(null);
    const table = useMemo(() => {
      if (!answer) return null;
      const keys = [...new Set(answer.shapes.flatMap((s) => Object.keys(s.props)))].slice(0, 60);
      return { keys, head: names(["Shape", "Size or place", ...keys], 0), kinds: [], rows: answer.shapes.map((s) => [s.type ?? "nothing", measure(s), ...keys.map((k) => say(s.props[k]))]) };
    }, [answer]);
    const shapes = useMemo(() => answer?.shapes.map((s) => (s.type === "Point" ? { ...s, names: [say(s.props.name ?? s.props.title)] } : s)), [answer]);
    const shape = answer?.shapes[picked];
    const sum = (k) => answer.shapes.reduce((n, s) => n + s[k], 0);
    const pick = (i) => { setPicked(i); };
    return (
      <div className="tl-bench">
        <Source tool={tool} work={work} sample={GEO} title="Open a GeoJSON file" accept=".geojson,.json,application/geo+json,application/json" input={{ label: "The GeoJSON as text", mono: true }} error={error} onNew={() => setPicked(null)}
          facts={answer && [count(answer.shapes.length, "shape"), sum("length") > 0 && `${far(sum("length"))} of lines`, sum("area") > 0 && `${wide(sum("area"))} of areas`].filter(Boolean).join(", ")} empty="There is nothing to draw yet. Open a file or paste some GeoJSON." />
        {answer && (
          <>
            <section className="tl-panel" aria-label="Map">
              <GeoMap key={work.state.input.length} shapes={shapes} box={answer.box} picked={picked} onPick={pick} handle={map} label="Map of the shapes" />
              {shape ? (
                <div className="dt-record">
                  <div className="tl-panel-head"><h2 className="tl-label">{say(shape.props.name ?? shape.props.title ?? shape.id) || `${shape.type} ${picked + 1}`}</h2>
                    <span className="tl-tools"><Button variant="subtle" onClick={() => map.current.fit(boxOf(shape))} icon={<LocateFixed size={16} aria-hidden />}>Go there</Button><Button variant="subtle" onClick={() => setPicked(null)} aria-label="Close" icon={<Close size={18} aria-hidden />} /></span></div>
                  <dl>
                    <div><dt>{shape.type}</dt><dd>{measure(shape)}{shape.area > 0 && shape.areas.length > 0 ? `, ${far(shape.areas.flat().reduce((n, r) => n + lengthOf(r), 0))} around` : ""}</dd></div>
                    {Object.entries(shape.props).slice(0, 80).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{say(v) || <i>empty</i>}</dd></div>)}
                  </dl>
                </div>
              ) : <p className="tl-hint">Press a shape to read what the file says about it. Lengths and areas are worked out on a round Earth, at most one percent off. The map is drawn here: no map service learns what you look at.</p>}
              {answer.notes.open > 0 && <Note>{count(answer.notes.open, "outline")} of an area {answer.notes.open === 1 ? "does" : "do"} not end where it began, which GeoJSON asks for. I closed {answer.notes.open === 1 ? "it" : "them"} in the drawing.</Note>}
              {answer.notes.none > 0 && <Note>{count(answer.notes.none, "entry has", "entries have")} no place and can only be found in the table.</Note>}
            </section>
            <section className="tl-panel" aria-label="All shapes">
              <h2 className="tl-label">Everything in the file</h2>
              <Grid {...table} picked={picked} onPick={pick} height={400} />
              <div className="tl-actions"><SaveButton blob={() => new Blob([writeCsv(table.head, table.rows)], { type: "text/csv" })} name="shapes.csv" label="Download as CSV" /><CopyButton text={() => writeCsv(table.head, table.rows, { sep: "\t" })} label="Copy for a spreadsheet" /></div>
            </section>
          </>
        )}
      </div>
    );
  },
};

// ── GPX ────────────────────────────────────────────────────────
/** A made-up walk round a lake in the hills. */
function walk() {
  const out = [];
  for (let i = 0; i <= 180; i++) {
    const a = (i / 180) * 2 * Math.PI, r = 0.0125 + 0.002 * Math.sin(3 * a) + 0.0012 * Math.cos(5 * a);
    const up = 1940 + 95 * (1 - Math.cos(a)) + 26 * Math.sin(3 * a + 0.6) + 6 * Math.sin(11 * a), slow = i > 88 && i < 96 ? 40 : 34 + 9 * Math.sin(3 * a + 2);
    out.push([(79.46 + 1.25 * r * Math.cos(a)).toFixed(6), (29.386 + r * Math.sin(a)).toFixed(6), up.toFixed(1), slow]);
  }
  let t = Date.UTC(2024, 4, 27, 1, 30);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="example" xmlns="http://www.topografix.com/GPX/1/1">\n${[[0, "Boat house"], [92, "View point"]].map(([i, n]) => `<wpt lat="${out[i][1]}" lon="${out[i][0]}"><name>${n}</name></wpt>`).join("\n")}\n<trk><name>A made-up walk</name><trkseg>\n${out.map(([x, y, up, s]) => { const row = `<trkpt lat="${y}" lon="${x}"><ele>${up}</ele><time>${new Date(t).toISOString()}</time></trkpt>`; t += s * 1000; return row; }).join("\n")}\n</trkseg></trk>\n</gpx>`;
}
const GPX = walk();
const clock = (s) => { const n = Math.round(s), h = Math.floor(n / 3600), m = Math.floor(n / 60) % 60; return h ? `${h} h ${String(m).padStart(2, "0")} min` : m >= 1 ? `${m} min ${String(n % 60).padStart(2, "0")} s` : `${n} s`; };

function Profile({ points, at, setAt }) {
  const box = useRef(null), [w, setW] = useState(900);
  useEffect(() => { const o = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width)))); o.observe(box.current); return () => o.disconnect(); }, []);
  const h = 210, left = 48, bottom = 30, top = 14;
  const has = points.filter((p) => p.up !== null), all = points[points.length - 1].far;
  const [low, high] = minmax(has), ticks = niceTicks(low, high, 4), lo = ticks[0], hi = ticks[ticks.length - 1];
  const X = (f) => left + (f / (all || 1)) * (w - left - 8), Y = (u) => top + (1 - (u - lo) / (hi - lo)) * (h - top - bottom);
  // more points than pixels would only cost time
  const every = Math.max(1, Math.floor(has.length / 1500)), line = has.filter((_, i) => i % every === 0 || i === has.length - 1);
  const d = line.map((p, i) => `${i && line[i - 1].part === p.part ? "L" : "M"}${X(p.far).toFixed(1)} ${Y(p.up).toFixed(1)}`).join("");
  const over = (e) => { const r = e.currentTarget.getBoundingClientRect(), f = ((((e.clientX - r.left) / r.width) * w - left) / (w - left - 8)) * all; let a = 0, b = points.length - 1; while (a < b) { const m = (a + b) >> 1; if (points[m].far < f) a = m + 1; else b = m; } setAt(a); };
  const step = (e) => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return; e.preventDefault(); setAt(Math.min(points.length - 1, Math.max(0, (at ?? 0) + k * Math.max(1, Math.round(points.length / 100))))); };
  const xs = niceTicks(0, all / 1000, w < 500 ? 4 : 7).filter((t) => t * 1000 <= all);
  return (
    <svg ref={box} viewBox={`0 0 ${w} ${h}`} height={h} className="dt-profile" role="img" aria-label={`Height along the way, from ${Math.round(lo)} to ${Math.round(hi)} m`} tabIndex={0} onKeyDown={step} onPointerMove={over} onPointerDown={over} onPointerLeave={(e) => e.pointerType === "mouse" && setAt(null)}>
      {ticks.map((t) => <g key={t}><line x1={left} x2={w - 8} y1={Y(t)} y2={Y(t)} className="dt-grid-line" /><text x={left - 8} y={Y(t) + 5} textAnchor="end">{t.toLocaleString("en-US")}</text></g>)}
      {xs.map((t) => <text key={t} x={X(t * 1000)} y={h - 8} textAnchor={X(t * 1000) > w - 40 ? "end" : "middle"}>{t.toLocaleString("en-US")}{t === xs[xs.length - 1] ? " km" : ""}</text>)}
      <path d={`${d.replace(/M/g, "L").replace("L", "M")}L${X(line[line.length - 1].far)} ${h - bottom}L${X(line[0].far)} ${h - bottom}Z`} className="dt-under" />
      <path d={d} fill="none" className="dt-height" />
      {at !== null && points[at].up !== null && <><line x1={X(points[at].far)} x2={X(points[at].far)} y1={top} y2={h - bottom} className="dt-cross" /><circle cx={X(points[at].far)} cy={Y(points[at].up)} r="7" className="dt-spot" /></>}
    </svg>
  );
}
const minmax = (l) => { let a = Infinity, b = -Infinity; for (const p of l) { if (p.up < a) a = p.up; if (p.up > b) b = p.up; } return [a, b]; };
/** The time each whole kilometre took. */
function splits(points) {
  const out = [];
  let km = 1, from = points[0];
  for (let i = 1; i < points.length; i++) {
    const p = points[i], q = points[i - 1];
    while (p.far >= km * 1000 && p.time !== null && q.time !== null) { const k = (km * 1000 - q.far) / (p.far - q.far || 1), time = q.time + k * (p.time - q.time), up = p.up !== null && q.up !== null ? q.up + k * (p.up - q.up) : null; out.push([String(km), clock((time - from.time) / 1000), from.up !== null && up !== null ? `${up - from.up >= 0 ? "+" : "−"}${Math.abs(Math.round(up - from.up))} m` : "", `${(3600000 / (time - from.time)).toFixed(1)} km/h`]); from = { time, up }; km++; }
  }
  return out;
}

export const gpxViewer = {
  kind: "page", start: { input: GPX, name: "" }, titleOf: (s) => s.name || "GPX",
  Page: function TrackPage({ tool, work }) {
    const { answer: t, error } = useJob(openTrack, work.state.input), [at, setAt] = useState(null);
    const shapes = useMemo(() => { if (!t) return []; const parts = []; t.points.forEach((p) => (parts[p.part] ??= []).push(p.at)); return [...parts.map((l) => ({ lines: [l], tone: 2 })), ...(t.points.length ? [{ points: [t.points[0].at], tone: 5 }, { points: [t.points[t.points.length - 1].at], tone: 3 }] : []), ...(t.stops.length ? [{ points: t.stops.map((s) => s.at), names: t.stops.map((s) => s.name), tone: 1 }] : [])]; }, [t]);
    const rows = useMemo(() => (t ? splits(t.points) : []), [t]);
    const p = at !== null ? t?.points[at] : null, heights = t?.low !== null;
    const csv = () => writeCsv(["latitude", "longitude", "height", "time", "metres"], t.points.map((q) => [String(q.at[1]), String(q.at[0]), q.up === null ? "" : String(q.up), q.time === null ? "" : new Date(q.time).toISOString(), q.far.toFixed(1)]));
    const stats = t && [["Distance", far(t.far)], heights && ["Up", `${Math.round(t.up).toLocaleString("en-US")} m`], heights && ["Down", `${Math.round(t.down).toLocaleString("en-US")} m`], heights && ["Highest", `${Math.round(t.high).toLocaleString("en-US")} m`], t.took && ["Time", clock(t.took)], t.moving && ["Moving", clock(t.moving)], t.moving && ["Average, moving", `${((t.far / t.moving) * 3.6).toFixed(1)} km/h`], t.fastest && ["Fastest", `${t.fastest.toFixed(1)} km/h`]].filter(Boolean);
    return (
      <div className="tl-bench">
        <Source tool={tool} work={work} sample={GPX} title="Open a GPX file" accept=".gpx,.xml,application/gpx+xml" input={{ label: "The GPX as text", mono: true }} error={error} onNew={() => setAt(null)}
          facts={t && [t.name, count(t.points.length, "point"), t.parts > 1 && count(t.parts, "part"), t.stops.length && count(t.stops.length, "place"), t.from && new Date(t.from).toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" })].filter(Boolean).join(", ")} empty="There is no track yet. Open a file from your watch, your phone or a map." />
        {t && (
          <section className="tl-panel" aria-label="Track">
            {t.points.length > 0 && <dl className="tl-stats">{stats.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
            <GeoMap key={work.state.input.length} shapes={shapes} box={t.box} marker={p?.at ?? null} label="Map of the track" />
            {heights && t.points.length > 1 && (
              <div>
                <Profile points={t.points} at={at} setAt={setAt} />
                <p className="dt-chart-say" role="status">{p ? <><span>After <b>{far(p.far)}</b></span>{p.up !== null && <span>Height <b>{Math.round(p.up)} m</b></span>}{p.pace > 0 && <span>Speed <b>{p.pace.toFixed(1)} km/h</b></span>}{p.time !== null && <span><b>{new Date(p.time).toLocaleTimeString("en-GB")}</b></span>}</> : <span>Point at the profile to see the place on the map.</span>}</p>
              </div>
            )}
            {rows.length > 0 && <div><h2 className="tl-label mb-2">Every kilometre</h2><div className="tl-table !max-h-72" tabIndex={0} role="region" aria-label="Every kilometre"><table><thead><tr><th scope="col">Kilometre</th><th scope="col">Time</th><th scope="col">Height</th><th scope="col">Speed</th></tr></thead><tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody></table></div></div>}
            {t.points.length > 0 && <div className="tl-actions"><SaveButton blob={() => new Blob([csv()], { type: "text/csv" })} name="track.csv" label="Points as CSV" /></div>}
            <Note>{heights ? "Heights from satellites tremble, so only steps of more than 3 m count as climbing. Other programs may show a little more or less." : null}</Note>
          </section>
        )}
      </div>
    );
  },
};
