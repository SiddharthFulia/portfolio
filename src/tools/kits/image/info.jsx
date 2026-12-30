// What is in a picture file besides the picture, and what is different between two of them.
import { useEffect, useMemo, useState } from "react";
import { ArrowLeftRight, ExternalLink, ShieldCheck } from "lucide-react";
import { countryAt, useShapes } from "../../../components/explore/shapes";
import { Button } from "../../../components/ui";
import { SaveButton, copyText } from "../../parts/actions";
import DropZone from "../../parts/DropZone";
import Fields from "../../parts/Fields";
import { baseName, sizeOf } from "../../parts/files";
import { FileRow } from "../../parts/FilesTool";
import Note from "../../parts/Note";
import { decode, encode } from "../../parts/pictures";
import useUrl from "../../parts/useUrl";
import { problem } from "../../problem";
import { readMeta, stripMeta, writeMeta } from "./exif";
import { dpiOf } from "./formats";
import { EXT, drawn, onlyFirst, pixels, pixelsOf, sayAll } from "./lib";
import { Desk, Presets, Samples, Shown, Stage, useExample, useLive, usePicture } from "./parts";
import { fingerprint, tint } from "./pixels";
import { Gone } from "./views";

const bytesOf = async (f) => new Uint8Array(await f.arrayBuffer());
const KIND = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

// ── Where it was taken ──
/** The land around a place, from the outlines this site has itself. Nothing is asked from a map service. */
function Where({ lat, lon }) {
  const shapes = useShapes(true), wide = 26, k = Math.max(0.2, Math.cos((lat * Math.PI) / 180)), W = 600, H = 360, high = (wide * k * H) / W;
  const parts = useMemo(() => {
    if (!shapes) return []; const here = countryAt(shapes, lon, lat), out = [];
    for (const [code, rings] of Object.entries(shapes)) {
      let d = "";
      for (const turn of [-360, 0, 360]) for (const ring of rings) { if (!ring.some(([x, y]) => Math.abs(x + turn - lon) < wide * 1.6 && Math.abs(y - lat) < high * 1.6)) continue; d += `${ring.map(([x, y], i) => `${i ? "L" : "M"}${(((x + turn - lon) / wide + 1) * W) / 2},${((1 - (y - lat) / high) * H) / 2}`).join("")}Z`; }
      if (d) out.push([code, d, code === here]);
    }
    return out;
  }, [shapes, lat, lon, high, k]);
  if (shapes === false) return null;
  return <svg className="im-map" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`A map with a mark at ${lat.toFixed(3)}, ${lon.toFixed(3)}`}>{parts.map(([code, d, here]) => <path key={code} d={d} data-here={here || undefined} />)}<circle cx={W / 2} cy={H / 2} r="22" className="im-map-ring" /><circle cx={W / 2} cy={H / 2} r="8" className="im-map-pin" /></svg>;
}
function Meta({ file, meta, clean, size }) {
  const at = meta.place;
  return (
    <div className="im-meta">
      {at && (
        <section>
          <Note>This photo says where it was taken, to within a few metres. Take that out before you send it to strangers.</Note>
          <Where lat={at.lat} lon={at.lon} />
          <a className="im-link im-out-link" href={`https://www.openstreetmap.org/?mlat=${at.lat.toFixed(6)}&mlon=${at.lon.toFixed(6)}#map=15/${at.lat.toFixed(5)}/${at.lon.toFixed(5)}`} target="_blank" rel="noopener noreferrer">Open the place on OpenStreetMap<ExternalLink size={15} aria-hidden /></a>
        </section>
      )}
      {[["The picture", size], ...meta.groups].map(([title, rows]) => (
        <section key={title}><h2 className="im-title">{title}</h2><ul className="tl-rows">{rows.map(([k, v], i) => <li key={`${k}${i}`}><span>{k}</span><Button variant="bare" className="tl-value" title="Copy" onClick={() => copyText(v)}><span>{v}</span></Button></li>)}</ul></section>
      ))}
      {!meta.groups.length && <p>Nobody wrote anything into this file. Messengers and websites often take such notes out.</p>}
      {clean && <div className="tl-actions"><SaveButton variant="primary" blob={clean} name={`${baseName(file.name)}-clean.${EXT[meta.kind]}`} label="Save it without all this" icon={<ShieldCheck size={16} aria-hidden />} /></div>}
    </div>
  );
}
const One = (ids) => function Before(p) { return <Samples {...p} ids={ids} />; };
export const readMetadata = {
  kind: "files", accept: "image/*,.heic,.heif,.tif,.tiff", auto: true, title: "Open your photo", Before: One(["travel", "robot"]),
  async run([file]) {
    const b = await bytesOf(file), meta = readMeta(b); if (!meta.kind) problem("That file is not a picture.");
    const pic = await decode(file).catch(() => null), dpi = dpiOf(b) ?? meta.dpi, size = [["Kind", meta.kind.toUpperCase().replace("JPEG", "JPG")], ["File", sizeOf(file.size)], ...(pic ? [["Size", `${pic.width} × ${pic.height} px`], ["Megapixels", ((pic.width * pic.height) / 1e6).toFixed(1)]] : []), ...(dpi ? [["Resolution", `${Math.round(dpi)} dpi`]] : []), ...(meta.profile ? [["Colour profile", "yes"]] : [])];
    const less = meta.groups.length ? stripMeta(b) : null; pic?.close();
    return { node: <Meta file={file} meta={meta} size={size} clean={less?.removed.length ? new Blob([less.bytes], { type: KIND[meta.kind] }) : null} /> };
  },
};

export const removeMetadata = {
  kind: "files", accept: "image/*,.heic,.heif", many: true, each: true, auto: true, Before: One(["travel", "robot"]),
  async run(file) {
    const b = await bytesOf(file), done = stripMeta(b), had = readMeta(b), name = baseName(file.name), first = { Where: 0, When: 1, Camera: 2 };
    // what gives most away comes first; how the photo is held stays in the file
    const rows = [...had.groups].sort(([p], [q]) => (first[p] ?? 3) - (first[q] ?? 3)).flatMap(([, l]) => l).filter(([k]) => k !== "Held");
    // other kinds are drawn anew: only the picture is left then
    if (!done) { const pic = await decode(file), jpg = ["avif", "heic"].includes(had.kind), blob = await encode(pic, { type: jpg ? "image/jpeg" : "image/png", quality: 0.95 }); pic.close(); return { blob, name: `${name}-clean.${jpg ? "jpg" : "png"}`, note: sayAll("Drawn anew, so nothing but the picture is in it", await onlyFirst(file)), node: <Gone blob={blob} rows={rows} /> }; }
    const kind = had.kind, what = done.removed.join(", ").toLowerCase().replace(/\((.*?)\)/g, (m) => m.toUpperCase());
    const blob = new Blob([done.bytes], { type: KIND[kind] });
    return { blob, name: `${name}-clean.${EXT[kind]}`, node: <Gone blob={blob} rows={done.removed.length ? rows : []} />, note: done.removed.length ? `Taken out: ${what}${had.place ? ", and with it the place where it was taken" : ""}. The picture itself is untouched` : "There was nothing in it to take out" };
  },
};

export const editMetadata = {
  kind: "files", accept: "image/jpeg,image/png", many: true, each: true, auto: true, title: "Open JPG or PNG photos", Before: One(["travel"]),
  fields: [
    { id: "description", label: "What it shows", type: "text", wide: true }, { id: "artist", label: "Made by", type: "text" }, { id: "copyright", label: "Copyright", type: "text", placeholder: "© 2026 Your name" }, { id: "taken", label: "Taken on", type: "datetime", hint: "For a camera whose clock was wrong, or a scanned photo." },
    { id: "clear", label: "Empty fields delete what is there", type: "switch" }, { id: "noPlace", label: "Take the place out", type: "switch" },
  ],
  async run(file, { clear, noPlace, ...v }) {
    const b = await bytesOf(file), words = Object.fromEntries(Object.entries(v).map(([k, s]) => [k, s.trim() || (clear ? "" : undefined)])), out = writeMeta(b, { ...words, noPlace }); if (!out) problem("Only JPG and PNG files can take these notes.");
    const now = readMeta(out), kind = now.kind, said = now.groups.flatMap(([, l]) => l).filter(([k]) => ["Made by", "Copyright", "Description", "Taken"].includes(k)).map(([k, s]) => `${k}: ${s}`);
    return { blob: new Blob([out], { type: KIND[kind] }), name: `${baseName(file.name)}-notes.${EXT[kind]}`, note: said.length ? said.join(". ") : "No notes in it yet" };
  },
};

// ── Two pictures ──
const VIEWS = [["slide", "Slider"], ["fade", "Fade"], ["diff", "Changes"], ["side", "Side by side"]];
function Slot({ file, name, open, drop }) {
  return file ? <div className="grid gap-2"><p className="tl-label">{name}</p><ul className="tl-files"><FileRow file={file} onRemove={drop} /></ul></div> : <DropZone small accept="image/*" open={open} title={name} note="" />;
}
function CompareTwo({ def, tool, work }) {
  const { files, state } = work, v = state.values, set = (values) => work.set({ values }), own = files.length > 0, one = useExample(files[0], "screen"), two = useExample(own ? files[1] : null, own ? null : "evening");
  const a = usePicture(one), b = usePicture(two), second = b.small, [at, setAt] = useState(50);
  const live = useLive(async () => {
    if (!a.small || !second) return null; const first = drawn(a.small, a.small.width, a.small.height), other = drawn(second, a.small.width, a.small.height);
    const d = await pixels(first, [["difference", { other: pixelsOf(other), over: v.over }]]); return { first, other, d };
  }, [a.small, second, v.over]);
  // the stage is a small copy, where a single changed pixel is lost: the numbers come from the whole pictures
  const big = !!(a.pic && b.pic && a.width > a.small.width), many = big && a.width * a.height > 24e6;
  const whole = useLive(async () => (big && !many ? pixels(drawn(a.pic, a.width, a.height), [["difference", { other: pixelsOf(drawn(b.pic, a.width, a.height)), over: v.over }]], { full: true }) : null), [a.pic, b.pic, big, many, v.over]);
  const r = live.value, m = whole.value ?? r?.d, counting = big && !many && whole.busy, put = (i, f) => { const l = [...files]; l[i] = f[0]; if (f[1]) l[1] = f[1]; work.setFiles(l.filter(Boolean).slice(0, 2)); };
  const same = own && b.pic && a.width === b.width && a.height === b.height, shape = own && b.pic && Math.abs(a.width / a.height - b.width / b.height) > 0.01;
  const share = m?.facts.changed, d = m?.facts.box, part = (n, of) => Math.round((n / of) * 100);
  const words = !r ? "" : counting ? "Comparing every pixel" : `${share === 0 ? `No pixel is different${m.facts.any ? ", apart from the small changes that are ignored" : ""}` : `${share < 0.001 ? "Less than 0.1" : (share * 100).toFixed(1)}% of the picture is different${d && (d[2] - d[0]) * (d[3] - d[1]) < 0.4 * m.width * m.height ? `, all of it between ${part(d[0], m.width)}% and ${part(d[2], m.width)}% across and ${part(d[1], m.height)}% and ${part(d[3], m.height)}% down` : ""}`}.${many ? ` Measured on copies of ${m.width} × ${m.height} px, because the pictures are very large.` : ""}`;
  const slides = v.view === "slide" || v.view === "fade", canvas = !r ? null : v.view === "diff" ? r.d : r.other;
  return (
    <Desk data-loose side={<>
      <div className="tl-panel im-set">
        {files.length ? <><Slot file={files[0]} name="First picture" drop={() => work.setFiles(files.slice(1))} /><Slot file={files[1]} name={files[1] ? "Second picture" : "Open the second picture"} open={(f) => put(1, f)} drop={() => work.setFiles(files.slice(0, 1))} />{files.length === 2 && <Button variant="tonal" className="im-again" onClick={() => work.setFiles([files[1], files[0]])} icon={<ArrowLeftRight size={16} aria-hidden />}>Change places</Button>}</>
          : <DropZone accept="image/*" many open={(f) => work.setFiles(f.slice(0, 2))} title="Open two pictures" note="What you see is an example." />}
      </div>
      <div className="tl-panel im-set"><Presets label="Look at them" list={VIEWS.map(([view, name]) => [name, { view }])} v={v} set={set} /><Fields fields={def.fields.filter((f) => f.id !== "view")} values={v} onChange={set} />
        {r && <p role="status">{words}</p>}
        {own && b.pic && !same && <p className="tl-hint">{`The sizes differ: ${a.width} × ${a.height} and ${b.width} × ${b.height} px. ${shape ? "The second one is stretched to the first." : "The second one is shown at the size of the first."}`}</p>}
      </div>
    </>}>
      {v.view === "side" && r ? <div className="tl-panel im-pair"><figure><Shown canvas={r.first} label="First picture" /><figcaption>First</figcaption></figure><figure><Shown canvas={r.other} label="Second picture" /><figcaption>Second</figcaption></figure></div>
        : <Stage canvas={canvas} error={a.error ?? b.error ?? live.error} busy={live.busy || (own && files.length < 2 ? false : !r)} label={tool.name} hold={false}
          over={slides && r && <div className="im-two" data-view={v.view} style={{ "--at": `${at}%`, "--left": 1 - at / 100 }}><Shown canvas={r.first} label="First picture" /><i aria-hidden className="tl-compare-line" />{v.view === "slide" && <><span aria-hidden className="tl-compare-tag">First</span><span aria-hidden className="tl-compare-tag" data-right>Second</span></>}<input type="range" min="0" max="100" value={at} aria-label={v.view === "slide" ? "First and second picture" : "Fade from the first to the second picture"} onChange={(e) => setAt(Number(e.target.value))} /></div>}
          note={own && files.length < 2 ? "Open the second picture to compare." : v.view === "diff" ? "Red is different, grey is the same." : v.view === "fade" ? "Drag across the picture to fade." : ""} />}
      {r && v.view === "diff" && own && <div className="tl-panel im-out"><div className="tl-actions"><SaveDiff canvas={m} /></div></div>}
    </Desk>
  );
}
function SaveDiff({ canvas }) {
  const [blob, setBlob] = useState(null); useEffect(() => { let here = true; setBlob(null); canvas.toBlob((b) => here && setBlob(b)); return () => { here = false; }; }, [canvas]);
  return <SaveButton blob={blob} name="differences.png" label="Save the differences" />;
}
export const compareImages = { kind: "page", many: true, start: {}, fields: [{ id: "view", label: "Look at them", type: "choice", options: VIEWS, wide: true }, { id: "over", label: "Ignore small changes", type: "slider", min: 0, max: 60, default: 8, when: (v) => v.view === "diff" }], Page: CompareTwo };

// ── Which of many are the same ──
const apart = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) n += a[i] !== b[i]; return n; };
const Thumb = ({ file }) => { const url = useUrl(file); return <img src={url} alt={file.name} loading="lazy" />; };
function Groups({ groups, all }) {
  if (!groups.length) return <p>{`No two of these ${all} pictures are alike.`}</p>;
  return <div className="im-groups">{groups.map((g, i) => <section key={i}><h2 className="im-title">{g.exact ? "Exactly the same file" : "The same picture"}</h2><ul>{g.list.map((p, k) => <li key={k} data-best={k === 0 || undefined}><Thumb file={p.file} /><b title={p.file.name}>{p.file.name}</b><span>{`${p.width} × ${p.height}, ${sizeOf(p.file.size)}`}</span>{k === 0 && !g.exact && <em>Largest, keep this one</em>}</li>)}</ul></section>)}</div>;
}
export const similarImages = {
  kind: "files", accept: "image/*", many: true, least: 2, auto: true, title: "Open a folder full of pictures", short: "Add at least two pictures.",
  fields: [{ id: "reach", label: "How alike", type: "choice", options: [["4", "Nearly the same"], ["9", "Also a little changed"], ["14", "Loosely"]], wide: true, hint: "Finds copies in another size, format or quality, also slightly brighter or darker. Not turned or cut ones. Copies in other colours, such as black and white, only count with Loosely." }],
  async run(files, { reach }, { progress, signal }) {
    if (files.length > 600) problem("600 pictures at once is the most. Take a part of them."); const list = [], bad = [];
    for (const [i, file] of files.entries()) {
      if (signal.aborted) return null;
      try { const pic = await decode(file), tiny = pixelsOf(drawn(pic, 72, 64)), print = fingerprint(tiny); list.push({ file, print, tint: tint(tiny), width: pic.width, height: pic.height, hash: [...new Uint8Array(await crypto.subtle.digest("SHA-256", await file.arrayBuffer()))].join() }); pic.close(); } catch { bad.push(file.name); }
      progress((i + 1) / files.length);
    }
    const left = new Set(list), groups = [], most = { 4: 9, 9: 18 }[reach] ?? 999, near = (a, b) => a.tint.every((t, i) => Math.abs(t - b.tint[i]) < most);
    for (const p of list) { if (!left.has(p)) continue; left.delete(p); const g = [p]; for (let i = 0; i < g.length; i++) for (const q of [...left]) if (g[i].hash === q.hash || (apart(g[i].print, q.print) <= Number(reach) && near(g[i], q) && Math.abs(g[i].width / g[i].height / (q.width / q.height) - 1) < 0.03)) { g.push(q); left.delete(q); } if (g.length > 1) groups.push({ list: g.sort((a, b) => b.width * b.height - a.width * a.height || b.file.size - a.file.size), exact: g.every((x) => x.hash === g[0].hash) }); }
    const spare = groups.reduce((n, g) => n + g.list.slice(1).reduce((s, p) => s + p.file.size, 0), 0);
    return { big: { label: "Pictures you have more than once", value: String(groups.length), note: spare ? `${sizeOf(spare)} would be free without the copies` : "" }, node: <Groups groups={groups} all={list.length} />, note: bad.length ? `Could not be opened: ${bad.slice(0, 5).join(", ")}` : null };
  },
};
