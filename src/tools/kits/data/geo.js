// GeoJSON and GPX as shapes to draw and to measure. Everything in degrees, longitude first.
import { problem } from "../../problem.js";
import { checkJson } from "./json-text.js";
import { slow, tooLong } from "./slow.js";
import { readXml } from "./xml.js";

const R = 6371008.8, RAD = Math.PI / 180; // mean radius of the Earth in metres
/** Metres between two places, on a round Earth: at most 0.6 % off, near the equator from north to south. */
export function metres([a, b], [c, d]) {
  const p = Math.sin(((d - b) * RAD) / 2) ** 2 + Math.cos(b * RAD) * Math.cos(d * RAD) * Math.sin(((c - a) * RAD) / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(p)));
}
export const lengthOf = (line) => { let s = 0; for (let i = 1; i < line.length; i++) s += metres(line[i - 1], line[i]); return s; };
/** Square metres inside a ring, whose sides are straight in degrees as RFC 7946 wants it: at most 0.9 % off, near the poles. */
export function ringArea(ring) {
  let s = 0;
  for (let i = 0; i < ring.length; i++) { const [a, b] = ring[i], [c, d] = ring[(i + 1) % ring.length]; let w = c - a; if (w > 180) w -= 360; else if (w < -180) w += 360; const half = ((d - b) * RAD) / 2; s += w * RAD * (1 + Math.sin(((b + d) * RAD) / 2) * (half ? Math.sin(half) / half : 1)); }
  return Math.abs(s * R * R);
}
export const polygonArea = (rings) => rings.reduce((s, r, i) => s + (i ? -1 : 1) * ringArea(r), 0);

export const far = (m) => (m < 1000 ? `${Math.round(m).toLocaleString("en-US")} m` : `${(m / 1000).toLocaleString("en-US", { maximumFractionDigits: m < 100000 ? 2 : 0 })} km`);
export const wide = (m) => (m < 10000 ? `${Math.round(m).toLocaleString("en-US")} m²` : m < 1e6 ? `${(m / 1e4).toLocaleString("en-US", { maximumFractionDigits: 2 })} ha` : `${(m / 1e6).toLocaleString("en-US", { maximumFractionDigits: m < 1e9 ? 2 : 0 })} km²`);

// ── GeoJSON (RFC 7946) ─────────────────────────────────────────
const KINDS = { Point: 0, MultiPoint: 1, LineString: 1, MultiLineString: 2, Polygon: 2, MultiPolygon: 3 };
/** { shapes: [{ type, points, lines, areas, props, id }], box, notes } */
export function readGeo(text) {
  tooLong(text); checkJson(text);
  const root = JSON.parse(text);
  if (root === null || typeof root !== "object" || Array.isArray(root)) problem("This is JSON, and not GeoJSON: it should be an object with a type such as FeatureCollection.");
  if (root.type === "Topology") problem("This is TopoJSON. Turn it into GeoJSON first; most map programs can do that.");
  const shapes = [], box = [Infinity, Infinity, -Infinity, -Infinity], notes = { swapped: 0, open: 0, none: 0 };
  const spot = (c, where) => {
    if (!Array.isArray(c) || c.length < 2 || typeof c[0] !== "number" || typeof c[1] !== "number") problem(`${where}: a place has to be [longitude, latitude], and there is ${(JSON.stringify(c) ?? "nothing").slice(0, 60)}.`);
    const [x, y] = c;
    if (Math.abs(y) > 90 || Math.abs(x) > 540) { if (Math.abs(x) > 1000 || Math.abs(y) > 1000) problem(`${where}: ${x}, ${y} are not degrees. The file is in another coordinate system, probably in metres. Save it as WGS 84 (EPSG:4326).`); if (Math.abs(x) <= 90) problem(`${where}: the latitude ${y} is larger than 90. Longitude comes first in GeoJSON; here the two seem to be swapped.`); problem(`${where}: ${x}, ${y} is not a place on Earth.`); }
    if (x < box[0]) box[0] = x; if (x > box[2]) box[2] = x; if (y < box[1]) box[1] = y; if (y > box[3]) box[3] = y;
    return c;
  };
  const deep = (c, n, where) => { if (n === 0) return spot(c, where); if (!Array.isArray(c)) problem(`${where}: the coordinates are not nested deeply enough for its type.`); return c.map((e) => deep(e, n - 1, where)); };
  const geometry = (g, shape, where) => {
    if (g === null || g === undefined) { notes.none++; return; }
    if (g.type === "GeometryCollection") { shape.type = g.type; for (const e of g.geometries ?? []) geometry(e, shape, where); return; }
    if (!(g.type in KINDS)) problem(`${where}: ${JSON.stringify(g.type) ?? "nothing"} is not a type of GeoJSON. There are ${Object.keys(KINDS).join(", ")}.`);
    const c = deep(g.coordinates, KINDS[g.type], where);
    shape.type ??= g.type;
    if (g.type === "Point") shape.points.push(c);
    else if (g.type === "MultiPoint") shape.points.push(...c);
    else if (g.type === "LineString") shape.lines.push(c);
    else if (g.type === "MultiLineString") shape.lines.push(...c);
    else for (const p of g.type === "Polygon" ? [c] : c) { for (const r of p) if (r.length < 4 || r[0][0] !== r[r.length - 1][0] || r[0][1] !== r[r.length - 1][1]) notes.open++; shape.areas.push(p); }
  };
  const feature = (f, i) => {
    const where = `Entry ${i + 1}`;
    if (!f || typeof f !== "object") problem(`${where} is not a Feature.`);
    if (f.type !== "Feature") problem(`${where}: its type is ${JSON.stringify(f.type) ?? "missing"}, and should be "Feature".`);
    const shape = { type: null, points: [], lines: [], areas: [], props: f.properties ?? {}, id: f.id };
    geometry(f.geometry, shape, where);
    shapes.push(shape);
  };
  if (root.type === "FeatureCollection") { if (!Array.isArray(root.features)) problem("This FeatureCollection has no list of features."); root.features.forEach(feature); } else if (root.type === "Feature") feature(root, 0);
  else feature({ type: "Feature", geometry: root }, 0);
  if (box[0] === Infinity) problem("There is no place in this file, so there is nothing to draw.");
  for (const s of shapes) { s.length = s.lines.reduce((n, l) => n + lengthOf(l), 0); s.area = s.areas.reduce((n, a) => n + polygonArea(a), 0); }
  return { shapes, box, notes };
}
export const openGeo = { run: slow("openGeo", (text) => readGeo(text)) };

// ── GPX ────────────────────────────────────────────────────────
const inside = (el, name) => el.kids.filter((k) => k.name?.replace(/^.*:/, "") === name);
const wordsIn = (el) => (el ? el.kids.map((k) => (typeof k === "string" ? k : k.raw ?? "")).join("").trim() : "");
const attrOf = (el, name) => el.attrs.find(([k]) => k === name)?.[1];
/** { name, points: [{ at, up, time, far, speed }], stops: [{ at, name }], cuts, … measures } */
export function readTrack(text) {
  tooLong(text);
  const root = readXml(text), is = root.name.replace(/^.*:/, "");
  if (is !== "gpx") problem(is === "kml" || is === "TrainingCenterDatabase" ? `This is a ${is === "kml" ? "KML" : "TCX"} file. Save it as GPX and open it again.` : `This is XML, and not GPX: its first element is <${root.name}>.`);
  const spot = (el) => {
    const lat = Number(attrOf(el, "lat") ?? NaN), lng = Number(attrOf(el, "lon") ?? NaN);
    if (!(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) problem(`A point has no correct place: lat ${attrOf(el, "lat") ?? "is missing"}, lon ${attrOf(el, "lon") ?? "is missing"}.`);
    const up = wordsIn(inside(el, "ele")[0]), time = Date.parse(wordsIn(inside(el, "time")[0]));
    return { at: [lng, lat], up: up !== "" && Number.isFinite(Number(up)) ? Number(up) : null, time: Number.isNaN(time) ? null : time, name: wordsIn(inside(el, "name")[0]) };
  };
  const tracks = inside(root, "trk"), routes = inside(root, "rte");
  const parts = [...tracks.flatMap((t) => inside(t, "trkseg").map((s) => inside(s, "trkpt").map(spot))), ...(tracks.length ? [] : routes.map((r) => inside(r, "rtept").map(spot)))].filter((p) => p.length);
  const stops = inside(root, "wpt").map(spot);
  if (!parts.length && !stops.length) problem("There is no track, no route and no place in this file.");
  const points = [];
  let far = 0, moving = 0, up = 0, down = 0, low = Infinity, high = -Infinity, level = null, fastest = 0;
  parts.forEach((part, n) => part.forEach((p, i) => {
    const q = i ? points[points.length - 1] : null;
    if (q) { const d = metres(q.at, p.at), t = p.time !== null && q.time !== null ? (p.time - q.time) / 1000 : 0; far += d; if (t > 0) { p.speed = (d / t) * 3.6; if (p.speed > 0.7) moving += t; } }
    if (p.up !== null) {
      if (p.up < low) low = p.up; if (p.up > high) high = p.up;
      // the height from satellites trembles: only steps of more than 3 m count as climbing
      if (level === null || !q) level = p.up; else if (p.up - level > 3) { up += p.up - level; level = p.up; } else if (level - p.up > 3) { down += level - p.up; level = p.up; }
    }
    points.push({ ...p, far, part: n });
  }));
  // speed over about 20 seconds, single jumps of the receiver don't count
  let a = 0;
  points.forEach((p, i) => { if (p.time === null) return; while (points[a].part !== p.part || p.time - (points[a].time ?? p.time) > 20000) a++; const t = (p.time - points[a].time) / 1000; p.pace = t >= 10 ? ((p.far - points[a].far) / t) * 3.6 : null; if (i && p.pace > fastest) fastest = p.pace; });
  const times = points.map((p) => p.time).filter((t) => t !== null), box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const { at: [x, y] } of [...points, ...stops]) { if (x < box[0]) box[0] = x; if (x > box[2]) box[2] = x; if (y < box[1]) box[1] = y; if (y > box[3]) box[3] = y; }
  return { name: wordsIn(inside(tracks[0] ?? routes[0] ?? root, "name")[0]) || wordsIn(inside(inside(root, "metadata")[0] ?? { kids: [] }, "name")[0]), points, stops, parts: parts.length, box, far, up, down, low: low === Infinity ? null : low, high: high === -Infinity ? null : high, from: times[0] ?? null, took: times.length > 1 ? (times[times.length - 1] - times[0]) / 1000 : null, moving: moving || null, fastest: fastest || null };
}
export const openTrack = { run: slow("openTrack", (text) => readTrack(text)) };
