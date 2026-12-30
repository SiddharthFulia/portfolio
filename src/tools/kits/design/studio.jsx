// The bench of the design tools: a large stage to touch, the settings beside it
// and the code under it, always the one the stage is painted with.
//
//   export const boxShadow = studio({
//     start: { … },                               plain data, kept as the work
//     Stage: ({ s, set, work }) => …,             what is on the stage
//     fields: [...] or (s) => [...],              settings, see parts/Fields.jsx
//     Controls: ({ s, set, work }) => …,          more settings, above the fields
//     code: (s) => [["CSS", "…"], …],             may throw problem("…")
//     presets: [["Soft", { … }], …], Thumb: ({ s }) => …,   ready-made starts
//     surprise: (s) => ({ … }),                   the dice
//     saves: (s, work) => [["PNG", "name.png", async () => blob], …],
//     hint: "Move the light.",                    on the stage until something was changed; under it on a phone, or always with hintAt: "under"
//     (`tell({ … })` puts what the stage found out into `live`, the last thing Controls, Under, code and saves get;
//     it is shown and never saved)
//     note, tall, bare, flow, wide                a sentence; a higher stage; no box around it; not fixed on a phone; settings below
//   })
//
// A setting that is a word, a number, a yes or no, or a list of colours can come
// with the address: /tools/color-shades?color=%23ff8800 (`arrive(asked, start)` adds what follows from it)
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, ChevronRight, Copy, Dices, Download, Redo2, RotateCcw, Undo2 } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton, copyText, saveBlob } from "../../parts/actions";
import Fields from "../../parts/Fields";
import Note, { saying } from "../../parts/Note";
import { decode } from "../../parts/pictures.js";
import { notice } from "../../../lib/notice";
import "./ds.css";

const inAddress = ({ start, arrive, allow = {}, fields }) => (search) => {
  const asked = new URLSearchParams(search), out = {};
  // what a setting may be: the ends of its slider or its choices; `allow` says it for settings that are not in `fields`
  let list = []; try { list = (typeof fields === "function" ? fields(start, { files: [] }, {}) : fields) ?? []; } catch { /* they need the work */ }
  const may = (k) => allow[k] ?? (({ type, min, max, options } = {}) => (type === "slider" ? [min, max] : type === "choice" ? options.map((o) => o[0]) : null))(list.find((f) => f.id === k));
  for (const [k, was] of Object.entries(start)) {
    const v = asked.get(k)?.slice(0, 2000);
    if (v == null) continue;
    if (typeof was === "number") { const [lo, hi] = may(k) ?? [0, Math.max(100, was * 10)], n = Math.min(hi, Math.max(lo, Number(v))); if (v !== "" && Number.isFinite(n)) out[k] = Number.isInteger(was) && Number.isInteger(lo) ? Math.round(n) : n; }
    else if (typeof was === "boolean") out[k] = !["", "0", "false", "no"].includes(v);
    else if (typeof was === "string") { if (may(k)?.includes(v) ?? true) out[k] = v; }
    else if (Array.isArray(was) && was.every((x) => typeof x === "string")) out[k] = v.split(/,(?![^(]*\))/).filter(Boolean).slice(0, 12);
  }
  return Object.keys(out).length ? { ...start, ...out, ...arrive?.(out, start) } : null;
};

/** The work with a way back: changes in quick succession are one step. */
function useSteps(work) {
  const now = useRef(work.state), past = useRef([]), later = useRef([]), last = useRef(0);
  now.current = work.state;
  const put = useCallback((next) => { now.current = next; work.set(() => next); }, [work.set]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = useCallback((change) => {
    const was = now.current, next = { ...was, ...(typeof change === "function" ? change(was) : change) };
    if (Date.now() - last.current > 600) past.current = [...past.current.slice(-79), was];
    last.current = Date.now();
    later.current = [];
    put(next);
  }, [put]);
  const step = useCallback((from, to) => { if (!from.current.length) return; to.current = [...to.current, now.current]; const next = from.current.at(-1); from.current = from.current.slice(0, -1); last.current = 0; put(next); }, [put]);
  return { set, undo: () => step(past, later), redo: () => step(later, past), canUndo: past.current.length > 0, canRedo: later.current.length > 0, cut: () => { last.current = 0; } };
}

// ── Code with a little colour ──────────────────────────────────
const TOKENS = /(\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)|("[^"\n]*"|'[^'\n]*')|(@[\w-]+|--[\w-]+|<\/?[\w-]+|\/?>)|([\w-]+)(?=\s*:(?!:)|=)|(#[0-9a-f]{3,8}\b|-?\b\d*\.?\d+(?:[a-z%]+)?)/gi;
const KINDS = [null, "note", "text", "name", "key", "num"];
export function Painted({ text }) {
  const out = [];
  let at = 0;
  if (text.length < 20_000) for (const m of text.matchAll(TOKENS)) {
    if (m.index > at) out.push(text.slice(at, m.index));
    out.push(<span key={m.index} data-k={KINDS[m.findIndex((g, i) => i && g != null)]}>{m[0]}</span>);
    at = m.index + m[0].length;
  }
  out.push(text.slice(at));
  return out;
}

export function Code({ tabs, wrong, children }) {
  const [at, setAt] = useState(0);
  const on = Math.min(at, Math.max(0, tabs.length - 1)), [label, text] = tabs[on] ?? [];
  const keys = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const next = (on + d + tabs.length) % tabs.length; setAt(next); e.currentTarget.querySelectorAll("button")[next].focus(); };
  return (
    <section className="tl-panel ds-code" aria-label="Code">
      <div className="ds-code-head">
        <div role="tablist" aria-label="Kind of code" className="ds-tabs" onKeyDown={keys}>
          {tabs.map(([name], i) => <Button key={name} variant="bare" role="tab" aria-selected={i === on} tabIndex={i === on ? 0 : -1} onClick={() => setAt(i)}>{name}</Button>)}
        </div>
        {!wrong && <CopyButton text={text} variant="primary" aria-label={`Copy ${label}`} />}
      </div>
      {wrong ? <Note kind="error">{saying(wrong)}</Note> : <pre tabIndex={0} aria-label={label}><code>{text != null && <Painted text={text} />}</code></pre>}
      {children}
    </section>
  );
}

// ── Small parts of the settings ────────────────────────────────
export const Group = ({ title, children, end }) => <section className="ds-group">{(title || end) && <div className="ds-group-head"><h2 className="tl-label">{title}</h2>{end}</div>}{children}</section>;

/** A colour as a tile that opens the picker. */
export const Tile = ({ value, onChange, label, size }) => (
  <span className="ds-tile" style={{ background: value, width: size, height: size }}>
    <input type="color" aria-label={label} title={label} value={/^#[0-9a-f]{6}/i.test(value) ? value.slice(0, 7) : "#000000"} onChange={(e) => onChange(e.target.value)} />
  </span>
);

/** Other tools that go on with this colour or these colours. */
export const GoOn = ({ links }) => (
  <nav className="ds-go" aria-label="Go on with it">
    {links.map(([to, words]) => <Link key={to} to={to}>{words}<ChevronRight size={15} aria-hidden /></Link>)}
  </nav>
);
export const withColor = (hex) => [[`/tools/color-shades?color=${encodeURIComponent(hex)}`, "Its shades"], [`/tools/contrast-checker?back=${encodeURIComponent(hex)}`, "Contrast"], [`/tools/color-palette?base=${encodeURIComponent(hex)}`, "Colours that fit"], [`/tools/mix-colors?a=${encodeURIComponent(hex)}`, "Mix it"]];

/** For a DropZone: keeps the picture when it is one, and says so when it is not. */
export const openPicture = (work, then) => async (files) => { try { (await decode(files[0])).close?.(); work.setFiles(files); then?.(); } catch (e) { notice.warning(saying(e)); } };

/** Values to copy: [[label, value], …]. */
export function Rows({ list }) {
  const [done, setDone] = useState(null);
  return (
    <ul className="ds-rows">
      {list.map(([label, value]) => (
        <li key={label}><span>{label}</span><Button variant="bare" title="Copy" onClick={async () => { if (await copyText(value)) { setDone(label); setTimeout(() => setDone(null), 1200); } }}><span>{value}</span>{done === label ? <Check size={15} aria-label="Copied" /> : <Copy size={15} aria-label="Copy" />}</Button></li>
      ))}
    </ul>
  );
}

// ── The bench ──────────────────────────────────────────────────
function Saves({ list }) {
  const [busy, setBusy] = useState(null);
  const [wrong, setWrong] = useState(null);
  const run = async ([label, name, make]) => {
    setBusy(label); setWrong(null);
    try { saveBlob(await make(), name); } catch (e) { setWrong(e); }
    setBusy(null);
  };
  return (
    <>
      {list.map((one) => <Button key={one[0]} variant="secondary" className="ds-tool" loading={busy === one[0]} onClick={() => run(one)} icon={<Download size={16} aria-hidden />} aria-label={`Download as ${one[0]}`}>{one[0]}</Button>)}
      {wrong && <Note kind="error">{saying(wrong)}</Note>}
    </>
  );
}

function Studio({ spec, tool, work }) {
  const { Stage, Controls, Under, Thumb, code, presets, surprise, saves } = spec;
  const s = work.state;
  const { set, undo, redo, canUndo, canRedo, cut } = useSteps(work);
  const [glide, setGlide] = useState(0), [live, setLive] = useState({});
  const tell = useCallback((news) => setLive((was) => (Object.keys(news).every((k) => was[k] === news[k]) ? was : { ...was, ...news })), []);
  const jump = useCallback((next) => { cut(); set(next); cut(); setGlide(Date.now()); }, [set]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!glide) return undefined; const id = setTimeout(() => setGlide(0), 520); return () => clearTimeout(id); }, [glide]);

  const back = useRef(null);
  back.current = { undo, redo };
  useEffect(() => {
    const key = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || !/^[zy]$/i.test(e.key) || e.target.closest?.("input:not([type=color]):not([type=range]):not([type=checkbox]), textarea, [contenteditable]")) return;
      e.preventDefault();
      if (e.key.toLowerCase() === "y" || e.shiftKey) back.current.redo(); else back.current.undo();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  const [tabs, wrong] = useMemo(() => { try { return [code?.(s, work, live) ?? [], null]; } catch (e) { return [[], e]; } }, [code, s, work, live]);
  const fields = typeof spec.fields === "function" ? spec.fields(s, work, live) : spec.fields;
  const moved = Object.keys(spec.start).some((k) => JSON.stringify(spec.start[k]) !== JSON.stringify(s[k]));
  const shared = { s, set, jump, work, tool, cut, live, tell };
  const list = saves?.(s, work, live) ?? [];
  return (
    <div className="ds-bench" data-hold={(!spec.flow && !spec.bare && (Controls || fields)) ? true : undefined} data-wide={spec.wide || undefined}>
      <div className="ds-main">
        <div className="ds-hold"><div className="ds-view" data-preview data-tall={spec.tall || undefined} data-bare={spec.bare || undefined} data-glide={glide ? true : undefined}><Stage {...shared} />{spec.hint && spec.hintAt !== "under" && !canUndo && !moved && <p className="ds-hint" style={spec.hintAt}>{spec.hint}</p>}</div></div>
        <div className="ds-bar">
          {spec.hint && <p className="ds-hint-under" data-always={spec.hintAt === "under" || undefined}>{spec.hint}</p>}
          {Thumb && presets?.length > 0 && (
            <div className="ds-presets" role="group" aria-label="Ready-made">
              {presets.map(([name, p]) => <Button key={name} variant="bare" onClick={() => jump(p)} title={name}><span className="ds-thumb" aria-hidden><Thumb s={{ ...spec.start, ...p }} /></span><span>{name}</span></Button>)}
            </div>
          )}
          <div className="ds-tools">
            {surprise && <Button variant="secondary" className="ds-tool" onClick={() => jump(surprise(s))} icon={<Dices size={17} aria-hidden />}>Surprise me</Button>}
            <Saves list={list} />
            <span className="ds-steps">
              <Button variant="subtle" onClick={() => { undo(); setGlide(Date.now()); }} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)" icon={<Undo2 size={18} aria-hidden />} />
              <Button variant="subtle" onClick={() => { redo(); setGlide(Date.now()); }} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Y)" icon={<Redo2 size={18} aria-hidden />} />
              <Button variant="subtle" onClick={() => jump(spec.start)} disabled={!moved} aria-label="Back to the start" title="Back to the start" icon={<RotateCcw size={17} aria-hidden />} />
            </span>
          </div>
        </div>
        {Under && <div className="ds-under"><Under {...shared} /></div>}
        {(tabs.length > 0 || wrong) && <Code tabs={tabs} wrong={wrong}>{spec.note && <p className="tl-hint">{spec.note}</p>}</Code>}
      </div>
      {(Controls || fields) && (
        <div className="tl-panel ds-side">
          {Controls && <Controls {...shared} />}
          {fields?.length > 0 && <Fields fields={fields} values={s} onChange={(v) => set(v)} />}
          {!code && spec.note && <p className="tl-hint">{spec.note}</p>}
        </div>
      )}
    </div>
  );
}

export const studio = (spec) => ({ kind: "page", start: spec.start, given: inAddress(spec), titleOf: spec.titleOf, many: spec.many, Page: function DesignPage(props) { return <Studio spec={spec} {...props} />; } });

// ── CSS as text and as a style ─────────────────────────────────
const camel = (k) => (k.startsWith("--") ? k : k.replace(/^-(webkit|moz)-/, (_, v) => `${v[0].toUpperCase()}${v.slice(1)}-`).replace(/-(\w)/g, (_, c) => c.toUpperCase()));
/** { "box-shadow": "…" } for React. */
export const styled = (css) => Object.fromEntries(Object.entries(css).filter(([, v]) => v != null && v !== "").map(([k, v]) => [camel(k), v]));
/** The same as text: a rule for .name, or only the lines without a name. */
export const rule = (css, name) => { const lines = Object.entries(css).filter(([, v]) => v != null && v !== "").map(([k, v]) => `${name ? "  " : ""}${k}: ${v};`).join("\n"); return name ? `${name} {\n${lines}\n}` : lines; };
/** One declaration as a class of Tailwind: [box-shadow:0_1px_2px_#000]. */
export const tailwind = (css) => Object.entries(css).filter(([, v]) => v).map(([k, v]) => `[${k}:${String(v).replace(/\s*\n\s*/g, " ").replace(/_/g, "\\_").replace(/,\s+/g, ",").replace(/\s+/g, "_")}]`).join(" ");
