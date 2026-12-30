// Words on a page: sizes that grow with the screen, scales, lines that can be read, the own font file.
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import sampleFont from "katex/dist/fonts/KaTeX_Main-Regular.woff?url";
import { Button } from "../../../components/ui";
import DropZone from "../../parts/DropZone";
import Fields from "../../parts/Fields";
import Note, { saying } from "../../parts/Note";
import { extOf, sizeOf } from "../../parts/files.js";
import { problem } from "../../problem.js";
import { readFont } from "./font.js";
import { Handle, between, round, useSize, Roam } from "./drag";
import { Group, Rows, rule, studio } from "./studio";
import { SCALES, fluid, fluidCss, leading, scaleOf } from "./typesizes.js";

const FACES = [["Work Sans, system-ui, sans-serif", "Sans"], ["Georgia, 'Times New Roman', serif", "Serif"], ["Consolas, Menlo, monospace", "Mono"]];
const Verdict = ({ ok, children }) => <p className="ds-verdict" data-ok={ok || undefined}><span>{ok ? <Check size={16} aria-hidden /> : <X size={16} aria-hidden />}</span><span className="ds-verdict-words">{children}</span></p>;

// ── Fluid size ─────────────────────────────────────────────────
const px = (v) => `${round(v, 1)} px`;
export const fluidType = studio({
  allow: { min: [1, 400], max: [1, 400], from: [100, 4000], to: [100, 4000], width: [240, 2000] },
  start: { min: 34, max: 76, from: 360, to: 1280, root: 16, width: 820, text: "A morning at the harbour", steps: 5, low: 1.2, high: 1.333, body: 16, bodyMax: 19 },
  hint: "Pull the edge of the page", hintAt: "under",
  presets: [["Large title", { min: 40, max: 104 }], ["Title", { min: 34, max: 76 }], ["Section", { min: 26, max: 44 }], ["Lead", { min: 19, max: 25 }], ["Body", { min: 16, max: 19 }], ["Space", { min: 40, max: 128 }]],
  Thumb: ({ s }) => <b style={{ fontSize: 10 + s.max / 5, lineHeight: 1 }}>Aa</b>,
  Stage: ({ s, set }) => {
    const v = numbers(s), bad = wrongIn(v), [ref, W] = useSize();
    if (bad) return <div ref={ref} className="ds-fluid"><Note kind="error">{bad}</Note></div>;
    s = { ...s, ...v };
    const top = Math.max(s.to + 160, 1440), size = fluid(s, s.width), k = W ? Math.min(1, W / top) : 1;
    const X = (w) => (w / top) * 100, most = Math.max(s.min, s.max), least = Math.min(s.min, s.max), Y = (v) => 88 - ((v - least) / (most - least || 1)) * 74;
    return (
      <div ref={ref} className="ds-fluid">
        <div className="ds-fluid-page" style={{ width: `${X(s.width)}%` }}>
          <div><div style={{ width: s.width, scale: String(k) }}><i aria-hidden /><p style={{ fontSize: size }} data-out>{s.text || "Your words"}</p>{[96, 88, 92, 54].map((w) => <i key={w} aria-hidden style={{ width: `${w}%` }} />)}</div></div>
          <Handle className="ds-edge" role="slider" aria-valuemin={200} aria-valuemax={top} aria-valuenow={s.width} label="Width of the page" x={100} y={50} step={(20 / s.width) * 100} onMove={(x) => set({ width: Math.round(between((x / 100) * s.width, 200, top)) })} />
        </div>
        <p className="ds-fluid-now"><b>{px(size)}</b> on a page {s.width} px wide</p>
        <div className="ds-fluid-graph" aria-hidden>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path className="ds-line-main" vectorEffect="non-scaling-stroke" fill="none" d={`M0 ${Y(s.min)}L${X(s.from)} ${Y(s.min)}L${X(s.to)} ${Y(s.max)}L100 ${Y(s.max)}`} /></svg>
          <i className="ds-ball" style={{ left: `${X(s.width)}%`, top: `${Y(size)}%` }} />
          <span style={{ left: `${X(s.from)}%` }}>{s.from}</span><span style={{ left: `${X(s.to)}%` }}>{s.to}</span>
        </div>
      </div>
    );
  },
  Controls: ({ s, set }) => {
    const ok = s.max <= s.min * 2.5 && s.from < s.to;
    return (
      <>
        <Fields values={s} onChange={(v) => set(v)} fields={[{ id: "min", label: "Smallest", type: "number", unit: "px" }, { id: "max", label: "Largest", type: "number", unit: "px" }, { id: "from", label: "Up to a page of", type: "number", unit: "px" }, { id: "to", label: "From a page of", type: "number", unit: "px" }]} />
        <Verdict ok={ok}>{Number(s.from) >= Number(s.to) ? "The first page width has to be smaller than the second." : ok ? "People can still zoom it to twice its size." : "The largest is more than 2.5 times the smallest: zooming in may not make it twice as large, as WCAG asks."}</Verdict>
      </>
    );
  },
  fields: [{ id: "text", label: "Words", type: "text", wide: true }, { id: "root", label: "1 rem is", type: "slider", min: 10, max: 24, unit: " px" }],
  code: (s) => {
    const v = check(s), all = ["small", "body", "lead", "h3", "h2", "h1"].map((n, i) => { const e = i - 1; return `  --text-${n}: ${fluidCss({ ...v, min: 16 * 1.2 ** e, max: 18 * 1.28 ** e })};`; });
    return [["CSS", `font-size: ${fluidCss(v)};`], ["Tailwind", `text-[${fluidCss(v).replace(/ /g, "_").replace(/,_/g, ",")}]`], ["Whole set", `/* 16 to 18 px for body, steps of 1.2 on small pages and 1.28 on wide ones */\n:root {\n${all.join("\n")}\n}`]];
  },
  titleOf: (s) => `${s.min} to ${s.max} px`,
});
const numbers = (s) => Object.fromEntries(["min", "max", "from", "to", "root"].map((k) => [k, Number(String(s[k]).replace(",", "."))]));
const wrongIn = (v) => (Object.values(v).some((x) => !Number.isFinite(x) || x <= 0) ? "Write all four sizes as numbers above 0." : v.from >= v.to ? "The first page width has to be smaller than the second." : null);
function check(s) { const v = numbers(s), bad = wrongIn(v); return bad ? problem(bad) : v; }

// ── Scale ──────────────────────────────────────────────────────
const NAMES = { "-2": "xs", "-1": "sm", 0: "base", 1: "lg", 2: "xl", 3: "2xl", 4: "3xl", 5: "4xl", 6: "5xl", 7: "6xl", 8: "7xl" };
export const typeScale = studio({
  allow: { ratio: SCALES.map((x) => String(x[0])), face: FACES.map((f) => f[0]) },
  start: { base: 17, ratio: "1.25", own: 1.3, up: 5, down: 2, face: FACES[0][0], weight: 700, whole: false, text: "Harbour" },
  tall: true,
  Stage: ({ s }) => <div className="ds-scale" tabIndex={0} role="region" aria-label="The sizes">{scaleOf(s).map((x) => <div key={x.step}><span><b>{NAMES[x.step]}</b><small>{round(x.px, 1)} px</small></span><p data-out={x.step} style={{ fontSize: x.px, lineHeight: leading(x.px), fontFamily: s.face, fontWeight: x.step > 0 ? s.weight : 400, letterSpacing: x.px > 30 ? "-0.025em" : undefined }}>{s.text || "Your words"}</p></div>)}</div>,
  fields: (s) => [{ id: "base", label: "Body size", type: "slider", min: 12, max: 24, step: 0.5, unit: " px" }, { id: "ratio", label: "From one step to the next", type: "choice", options: [...SCALES.map(([v, n]) => [String(v), `${v}, ${n}`]), ["own", "My own"]] }, ...(s.ratio === "own" ? [{ id: "own", label: "Times", type: "slider", min: 1.02, max: 2, step: 0.005 }] : []), { id: "up", label: "Steps up", type: "slider", min: 1, max: 8 }, { id: "down", label: "Steps down", type: "slider", min: 0, max: 2 }, { id: "whole", label: "Whole pixels", type: "switch" }, { id: "text", label: "Words", type: "text", wide: true }, { id: "face", label: "Letters", type: "choice", options: FACES }, { id: "weight", label: "Weight of the large ones", type: "slider", min: 300, max: 900, step: 100 }],
  Under: ({ s }) => { const l = scaleOf(s), at = (n) => l.find((x) => x.step === Math.min(n, s.up)) ?? l[0]; const style = (n) => ({ fontSize: at(n).px, lineHeight: leading(at(n).px) }); return <article className="ds-article" style={{ fontFamily: s.face }} data-preview><p style={style(-1)}>Guide</p><h2 style={{ ...style(4), fontWeight: s.weight }}>What to take on board</h2><p style={style(1)}>It is colder out there than on the quay, even in July.</p><p style={style(0)}>A warm coat, shoes with a light sole and something to eat. The rest is on the boat: life jackets, blankets, a kettle. Leave the umbrella at home, the wind will only take it.</p><h3 style={{ ...style(2), fontWeight: s.weight }}>If the weather turns</h3><p style={style(0)}>We call you the evening before. You choose another day or get your money back.</p></article>; },
  code: (s) => { const l = scaleOf(s), rem = (v) => `${round(v / 16, 4)}rem`; return [["CSS", `:root {\n${l.map((x) => `  --text-${NAMES[x.step]}: ${rem(x.px)}; /* ${round(x.px, 2)} px */`).join("\n")}\n}`], ["Tailwind 4", `@theme {\n${l.map((x) => `  --text-${NAMES[x.step]}: ${rem(x.px)};\n  --text-${NAMES[x.step]}--line-height: ${leading(x.px)};`).join("\n")}\n}`], ["SCSS", l.map((x) => `$text-${NAMES[x.step]}: ${rem(x.px)};`).join("\n")], ["List", l.map((x) => `${NAMES[x.step]}\t${round(x.px, 2)}`).join("\n")]]; },
  titleOf: (s) => `${s.base} px, ${s.ratio === "own" ? s.own : s.ratio}`,
});

// ── Reading ────────────────────────────────────────────────────
const TEXT = "Every evening at a quarter to seven she climbed the hundred and twelve steps, lit the lamp and wrote one line in the book: wind, sea, ships. On quiet days the line was short. On others she needed the margin, and once the back of a letter that had come too late to be answered.\n\nThe lamp has been turning by itself for thirty years now. The book is still there, on the desk by the window, open at a page that says: calm, clear, a red sail far out.";
export const readableText = studio({
  start: { size: 18, line: 1.6, wide: 560, letter: 0, word: 0, gap: 1, align: "left", face: FACES[1][0], paper: "light", text: TEXT },
  tall: true, hint: "Pull the edge of the text",
  presets: [["Book", { size: 19, line: 1.58, wide: 590, letter: 0, face: FACES[1][0] }], ["Article", { size: 18, line: 1.65, wide: 620, letter: 0, face: FACES[0][0] }], ["Note", { size: 15, line: 1.5, wide: 360, letter: 0.1, face: FACES[0][0] }], ["Too tight", { size: 14, line: 1.15, wide: 720, letter: -0.3, face: FACES[0][0] }], ["Code", { size: 15, line: 1.7, wide: 560, letter: 0, face: FACES[2][0] }]].map(([n, p]) => [n, { word: 0, gap: 1, align: "left", ...p }]),
  Thumb: ({ s }) => <span style={{ display: "grid", gap: s.line * 3.4 - 1.6, width: `${between(s.wide / 8.5, 30, 78)}%` }}>{[1, 1, 1, 0.6].map((w, i) => <i key={i} style={{ width: `${w * 100}%`, height: s.size / 7, borderRadius: 2, background: "var(--text-2)" }} />)}</span>,
  Stage: ({ s, set, tell }) => {
    const [ref, W] = useSize(), body = useRef(null), w = Math.min(s.wide, Math.max(160, W - 72));
    useEffect(() => { // counts the letters of the full lines, as the browser broke them
      const el = body.current;
      if (!el || !W) return undefined;
      const count = () => {
        let letters = 0, lines = 0;
        for (const p of el.children) { const r = document.createRange(); r.selectNodeContents(p); const rows = [...new Map([...r.getClientRects()].map((b) => [Math.round(b.top), b.width])).values()]; if (!rows.length) continue; const share = rows.at(-1) / Math.max(...rows); letters += p.textContent.length; lines += rows.length - 1 + share; }
        tell({ per: lines ? Math.round(letters / lines) : 0 });
      };
      count();
      const id = setTimeout(count, 80); // and once more when a change of the width has settled
      return () => clearTimeout(id);
    });
    return (
      <div ref={ref} className="ds-read" data-paper={s.paper}>
        <div style={{ width: w }}>
          <div ref={body} data-out style={{ fontFamily: s.face, fontSize: s.size, lineHeight: s.line, letterSpacing: s.letter ? `${s.letter}px` : undefined, wordSpacing: s.word ? `${s.word}px` : undefined, textAlign: s.align, hyphens: s.align === "justify" ? "auto" : undefined }} lang="en">{(s.text || "Your words").split(/\n{2,}/).slice(0, 12).map((p, i) => <p key={i} style={{ marginTop: i ? `${s.gap}em` : 0 }}>{p}</p>)}</div>
          <Handle className="ds-edge" role="slider" aria-valuemin={160} aria-valuemax={1000} aria-valuenow={s.wide} label="Width of the text" x={100} y={50} step={(6 / w) * 100} style={{ translate: "14px 0" }} onMove={(x) => set({ wide: Math.round(between((x / 100) * w, 160, 1000)) })} />
        </div>
      </div>
    );
  },
  Controls: ({ s, live }) => { const n = live.per ?? 0, good = n >= 40 && n <= 80, line = s.line >= 1.4 && s.line <= 1.85; return <><p className="ds-say"><b>{n}</b> letters in a line</p><Verdict ok={good}>{n > 80 ? "Long lines: the eye loses the next one. 45 to 75 is easy." : n < 40 ? "Short lines: fine for a card, restless for a long text." : "Easy to read: 45 to 75 is what printers aim for."}</Verdict><Verdict ok={line}>{line ? "Enough room between the lines." : s.line < 1.4 ? "The lines are close: 1.5 is easier for most people." : "The lines fall apart: stay below 1.85."}</Verdict></>; },
  fields: [{ id: "size", label: "Size", type: "slider", min: 11, max: 32, step: 0.5, unit: " px" }, { id: "line", label: "Line height", type: "slider", min: 1, max: 2.4, step: 0.01 }, { id: "wide", label: "Width of the text", type: "slider", min: 160, max: 1000, unit: " px" }, { id: "letter", label: "Between letters", type: "slider", min: -2, max: 6, step: 0.1, unit: " px" }, { id: "word", label: "Between words", type: "slider", min: -4, max: 16, step: 0.5, unit: " px" }, { id: "gap", label: "Between paragraphs", type: "slider", min: 0, max: 3, step: 0.1, unit: " em" }, { id: "face", label: "Letters", type: "choice", options: FACES }, { id: "align", label: "Edges", type: "choice", options: [["left", "Left"], ["justify", "Both sides"], ["center", "Middle"]] }, { id: "paper", label: "Paper", type: "choice", options: [["light", "White"], ["warm", "Warm"], ["dark", "Dark"]] }, { id: "text", label: "Your text", type: "area", rows: 5 }],
  code: (s) => [["CSS", `${rule({ "max-width": `${round(s.wide / s.size, 1)}em`, "font-family": s.face, "font-size": `${round(s.size / 16, 4)}rem`, "line-height": s.line, "letter-spacing": s.letter ? `${round(s.letter / s.size, 4)}em` : "", "word-spacing": s.word ? `${round(s.word / s.size, 4)}em` : "", "text-align": s.align === "left" ? "" : s.align, hyphens: s.align === "justify" ? "auto" : "" }, ".text")}\n\n${rule({ "margin-top": `${s.gap}em` }, ".text p + p")}`]],
});

// ── The own font ───────────────────────────────────────────────
const BLOCKS = [["Letters", (c) => /\p{Script=Latin}/u.test(String.fromCodePoint(c))], ["Numbers", (c) => /\p{N}/u.test(String.fromCodePoint(c))], ["Marks", (c) => /\p{P}/u.test(String.fromCodePoint(c))], ["Signs", (c) => /\p{S}/u.test(String.fromCodePoint(c))], ["Greek", (c) => /\p{Script=Greek}/u.test(String.fromCodePoint(c))], ["Cyrillic", (c) => /\p{Script=Cyrillic}/u.test(String.fromCodePoint(c))], ["Icons", (c) => (c >= 0xe000 && c <= 0xf8ff) || c >= 0xf0000]];
const AXES = { wght: "Weight", wdth: "Width", slnt: "Slant", ital: "Italic", opsz: "Size it is made for" };
const FEATURES = { liga: "Ligatures", dlig: "Rare ligatures", kern: "Kerning", smcp: "Small capitals", c2sc: "Capitals to small", onum: "Old numbers", lnum: "Tall numbers", tnum: "Numbers in columns", pnum: "Even numbers", frac: "Fractions", zero: "Zero with a line", salt: "Other forms", swsh: "Swashes", calt: "Fits its neighbours", sups: "Raised", subs: "Lowered", case: "For capitals", ordn: "Ordinals" };
const SHOWN = 240;
const code4 = (c) => c.toString(16).toUpperCase().padStart(4, "0");
const Glyphs = ({ chars, family, axes }) => {
  const [kind, setKind] = useState("all"), [most, setMost] = useState(SHOWN), [at, setAt] = useState(null);
  const kinds = useMemo(() => BLOCKS.map(([n, fits]) => [n, chars.filter(fits)]).filter(([, l]) => l.length), [chars]);
  const list = kind === "all" ? chars.filter((c) => c > 32) : kinds.find(([n]) => n === kind)?.[1] ?? [], style = { fontFamily: family, fontVariationSettings: axes }, c = at ?? list.find((x) => x === 0x67) ?? list[0];
  return (
    <Group title={`${chars.length.toLocaleString("en")} characters`}>
      <div className="ds-kinds" role="group" aria-label="Kind">{[["all", "All"], ...kinds.map(([n]) => [n, n])].map(([k, n]) => <Button key={k} variant="bare" aria-pressed={kind === k} onClick={() => { setKind(k); setMost(SHOWN); setAt(null); }}>{n}</Button>)}</div>
      {c != null && <div className="ds-glyph"><b style={style}>{String.fromCodePoint(c)}</b><Rows key={c} list={[["Sign", String.fromCodePoint(c)], ["Code", `U+${code4(c)}`], ["CSS", `\\${code4(c)}`], ["HTML", `&#x${code4(c)};`]]} /></div>}
      <Roam key={kind} className="ds-glyphs" label="Characters" now={list.indexOf(c)} style={style} data-preview>{list.slice(0, most).map((x) => <Button key={x} variant="bare" aria-pressed={x === c} aria-label={`U+${code4(x)}`} title={`U+${code4(x)}`} onClick={() => setAt(x)}>{String.fromCodePoint(x)}</Button>)}</Roam>
      {list.length > most && <Button className="!min-h-[44px]" onClick={() => setMost((v) => v + SHOWN * 2)}>Show more of {list.length.toLocaleString("en")}</Button>}
    </Group>
  );
};
let made = 0;
export const fontViewer = studio({
  start: { text: "Sailing past the old lighthouse, 1928", size: 56, line: 1.15, letter: 0, axes: {}, on: {}, dark: false },
  Stage: ({ s, work, live, tell }) => {
    const [wrong, setWrong] = useState(null), file = work.files[0];
    useEffect(() => {
      let gone = false, face;
      setWrong(null);
      (async () => {
        const buffer = await (file ? file.arrayBuffer() : fetch(sampleFont).then((r) => r.arrayBuffer())), info = await readFont(buffer), family = `ds-own-${++made}`;
        face = new FontFace(family, buffer);
        try { await face.load(); } catch { problem("The browser cannot show this font. The file may be damaged."); }
        if (gone) return;
        document.fonts.add(face);
        // a packed font tells nothing: the usual characters are tried
        if (info.packed) info.chars = [...Array.from({ length: 95 }, (_, i) => 32 + i), ...Array.from({ length: 96 }, (_, i) => 160 + i)];
        tell({ font: { ...info, face: family, name: file?.name ?? "KaTeX_Main-Regular.woff", size: buffer.byteLength } });
      })().catch((e) => { if (!gone) { setWrong(e); tell({ font: null }); } });
      return () => { gone = true; if (face) document.fonts.delete(face); };
    }, [file, tell]);
    const f = live.font;
    return (
      <div className="ds-fontview" data-dark={s.dark || undefined}>
        {wrong ? <Note kind="error">{saying(wrong)}</Note> : f && <p data-out style={{ fontFamily: f.face, fontSize: `min(${s.size}px, 15cqw)`, lineHeight: s.line, letterSpacing: s.letter ? `${s.letter}px` : undefined, ...lookOf(s) }}>{s.text || "Your words"}</p>}
        {f && !wrong && <small>{f.family || f.name}{f.style ? `, ${f.style}` : ""}</small>}
      </div>
    );
  },
  Controls: ({ s, set, work, live }) => {
    const f = live.font;
    return (
      <>
        <DropZone small accept=".ttf,.otf,.woff,.woff2,.ttc" title={work.files.length ? "Open another font" : "Open your font"} note="" open={(files) => { work.setFiles(files); set({ axes: {}, on: {} }); }} />
        {f?.axes.length > 0 && <Fields values={Object.fromEntries(f.axes.map((a) => [a.tag, s.axes[a.tag] ?? a.start]))} onChange={(axes) => set({ axes })} fields={f.axes.map((a) => ({ id: a.tag, label: AXES[a.tag] ?? a.tag, type: "slider", min: a.min, max: a.max, step: a.max - a.min > 20 ? 1 : 0.01 }))} />}
      </>
    );
  },
  fields: [{ id: "text", label: "Words", type: "area", rows: 2 }, { id: "size", label: "Size", type: "slider", min: 10, max: 160, unit: " px" }, { id: "line", label: "Line height", type: "slider", min: 0.8, max: 2, step: 0.01 }, { id: "letter", label: "Between letters", type: "slider", min: -5, max: 20, step: 0.1, unit: " px" }, { id: "dark", label: "White on black", type: "switch" }],
  Under: ({ s, set, live }) => {
    const f = live.font;
    if (!f) return null;
    const part = (v) => (v == null ? null : `${round((v / f.em) * 100, 1)}% of the size`), features = f.features.filter((t) => FEATURES[t] || /^ss\d\d$/.test(t));
    return (
      <div className="ds-fontinfo">
        {features.length > 0 && <Group title="Try what it can do"><div className="ds-kinds" role="group" aria-label="Features">{features.map((t) => <Button key={t} variant="bare" aria-pressed={s.on[t] ?? ["liga", "kern", "calt"].includes(t)} onClick={() => set({ on: { ...s.on, [t]: !(s.on[t] ?? ["liga", "kern", "calt"].includes(t)) } })}>{FEATURES[t] ?? `Set ${Number(t.slice(2))}`}</Button>)}</div></Group>}
        <Group title="About this font">
          {f.packed && <p className="tl-hint">A WOFF2 is packed so tightly that a page cannot look inside. It shows fine, but for its names, all its characters and its features open the TTF, OTF or WOFF of it.</p>}
          <Rows list={[["File", `${f.name}, ${sizeOf(f.size)}`], ["Family", f.family], ["Style", [f.style, f.weight && `weight ${f.weight}`].filter(Boolean).join(", ")], ["By", f.designer], ["Version", f.version?.replace(/^Version\s+/i, "")], ["Glyphs", f.glyphs?.toLocaleString("en")], ["Small x", part(f.xHeight)], ["Capitals", part(f.capHeight)], ["Line", f.up != null ? `${round((f.up - f.down) / f.em, 2)} times the size` : null], ["May be embedded", f.embed == null ? null : f.embed & 2 ? "No, not without leave" : f.embed & 4 ? "Only for view and print" : f.embed & 8 ? "In files that are edited" : "Yes"], ["License", f.license?.slice(0, 160)], ["Copyright", f.copyright?.slice(0, 160)]].filter(([, v]) => v)} />
        </Group>
        <Glyphs key={f.face} chars={f.chars} family={f.face} axes={lookOf(s).fontVariationSettings} />
      </div>
    );
  },
  code: (s, work, live) => {
    const f = live.font;
    if (!f) return [];
    const name = f.family || f.name.replace(/\.[^.]+$/, ""), w = f.axes.find((a) => a.tag === "wght"), ext = extOf(f.name), look = lookOf(s);
    return [["CSS", `@font-face {\n  font-family: "${name.replace(/"/g, "")}";\n  src: url("/fonts/${f.name}") format("${{ ttf: "truetype", otf: "opentype", ttc: "collection" }[ext] ?? ext}");\n  font-weight: ${w ? `${w.min} ${w.max}` : f.weight ?? 400};\n  font-style: ${f.italic ? "italic" : "normal"};\n  font-display: swap;\n}\n\n${rule({ "font-family": `"${name.replace(/"/g, "")}", sans-serif`, "font-size": `${s.size}px`, "line-height": s.line, "letter-spacing": s.letter ? `${s.letter}px` : "", "font-variation-settings": look.fontVariationSettings, "font-feature-settings": look.fontFeatureSettings }, ".title")}`]];
  },
  titleOf: (s, files) => files[0]?.name ?? "Font",
});
function lookOf(s) { const a = Object.entries(s.axes ?? {}).map(([k, v]) => `"${k}" ${v}`).join(", "), f = Object.entries(s.on ?? {}).map(([k, v]) => `"${k}" ${v ? 1 : 0}`).join(", "); return { fontVariationSettings: a || undefined, fontFeatureSettings: f || undefined }; }
