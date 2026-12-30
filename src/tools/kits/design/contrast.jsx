// Can it be read, by everybody? Contrast, pairs of a palette, other eyes, and
// how far two colours are apart.
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftRight, Check, Download, Wand2, X } from "lucide-react";
import { Button } from "../../../components/ui";
import { notice } from "../../../lib/notice";
import { saveBlob } from "../../parts/actions";
import DropZone from "../../parts/DropZone";
import Fields from "../../parts/Fields";
import { baseName } from "../../parts/files.js";
import Note, { saying } from "../../parts/Note";
import { canvas, decode, toBlob } from "../../parts/pictures.js";
import { EYES, apca, contrast, delta2000, delta76, delta94, hex, inkOn, oklch, over, readColor, seenBy, toLab, toLinear, toGamma, toOklab, toOklch, write } from "./color.js";
import { Handle, round } from "./drag";
import { Strip } from "./pick";
import { GoOn, Group, Rows, openPicture, studio, withColor } from "./studio";

const read = (t, other) => readColor(t) ?? readColor(other);
export const ratioText = (r) => (Math.floor(r * 100) / 100).toFixed(2).replace(/0$/, "").replace(/\.0$/, "");

/** The nearest lightness at which the two reach the ratio, or null. */
export function mend(change, fixed, ratio) {
  const [l, c, h] = toOklch(change);
  let best = null;
  for (let i = 0; i <= 500; i++) for (const d of [-1, 1]) {
    const v = l + (d * i) / 500;
    if (best || v < 0 || v > 1) continue;
    const next = readColor(hex(oklch(v, c, h)));
    if (contrast(next, fixed) >= ratio) best = next;
  }
  return best && hex(best);
}

function Zones({ value, other, onChange, label }) {
  const [l, c, h] = toOklch(value);
  const { stops, marks } = useMemo(() => {
    const at = Array.from({ length: 101 }, (_, i) => oklch(i / 100, c, h));
    const level = at.map((x) => { const r = contrast(x, other); return r >= 7 ? 3 : r >= 4.5 ? 2 : r >= 3 ? 1 : 0; });
    const marks = [];
    level.forEach((v, i) => { if (!i || v !== level[i - 1]) marks.push({ from: i, level: v }); });
    return { stops: at.filter((_, i) => i % 5 === 0).map(hex).join(", "), marks: marks.map((m, i) => ({ ...m, to: marks[i + 1]?.from ?? 100 })) };
  }, [c, h, other]);
  return (
    <div>
      <p className="tl-label">{label}<b>{round(l * 100)}%</b></p>
      <Strip label={`${label}, lightness`} text={`${round(l * 100)}%`} background={`linear-gradient(to right, ${stops})`} at={l * 100} dot={hex(value)} onMove={(p) => onChange(hex(oklch(p / 100, c, h)))} />
      <div aria-hidden className="ds-zones">{marks.filter((m) => m.to - m.from > 0).map((m) => <i key={m.from} data-level={m.level} style={{ flexGrow: m.to - m.from }}>{m.to - m.from > 13 ? ["too close", "large only", "AA", "AAA"][m.level] : ""}</i>)}</div>
    </div>
  );
}

const Pass = ({ ok, children }) => <li data-ok={ok || undefined}><span aria-hidden>{ok ? <Check size={16} /> : <X size={16} />}</span><b>{children}</b><small>{ok ? "passes" : "too weak"}</small></li>;
export const contrastChecker = studio({
  start: { text: "#7b4bd6", back: "#fff3e2", words: "The quick brown fox" },
  Stage: ({ s, set }) => {
    const back = over(read(s.back, "#ffffff"), readColor("#ffffff")), text = over(read(s.text, "#000000"), back), r = contrast(text, back);
    return (
      <div className="ds-ease" data-out style={{ position: "absolute", inset: 0, display: "grid", alignContent: "space-between", gap: "0.5rem", padding: "clamp(1rem, 4cqw, 2rem)", color: hex(text), background: hex(back) }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start" }}>
          <p><b data-ratio style={{ display: "block", fontSize: "clamp(3rem, 12cqw, 5.4rem)", lineHeight: 0.95, letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums" }}>{ratioText(r)}<small style={{ fontSize: "0.42em", letterSpacing: 0 }}> : 1</small></b></p>
          <Button variant="bare" aria-label="Swap text and background" title="Swap" onClick={() => set({ text: s.back, back: s.text })} style={{ display: "grid", placeItems: "center", width: 44, height: 44, borderRadius: 14, border: "1.5px solid currentColor" }}><ArrowLeftRight size={19} aria-hidden /></Button>
        </div>
        <div>
          <p style={{ fontSize: "clamp(1.4rem, 5cqw, 2.3rem)", fontWeight: 650, lineHeight: 1.12, letterSpacing: "-0.02em" }}>{s.words || "Your words"}</p>
          <p style={{ marginTop: "0.5rem", maxWidth: "38rem", fontSize: "1rem", lineHeight: 1.5 }}>Small text like this needs 4.5 to 1. Words from 24 px, or bold from 19 px, get by with 3 to 1, and so do icons and the edges of fields.</p>
        </div>
      </div>
    );
  },
  Under: ({ s, set }) => {
    const back = over(read(s.back, "#ffffff"), readColor("#ffffff")), text = over(read(s.text, "#000000"), back), r = contrast(text, back), lc = apca(text, back);
    const want = r < 4.5 ? 4.5 : 7, a = r < 7 && mend(text, back, want), b = r < 7 && mend(back, text, want);
    return (
      <div className="tl-panel ds-group">
        <ul className="ds-pass"><Pass ok={r >= 4.5}>Small text, AA</Pass><Pass ok={r >= 7}>Small text, AAA</Pass><Pass ok={r >= 3}>Large text, icons</Pass><Pass ok={r >= 4.5}>Large text, AAA</Pass></ul>
        {(a || b) && (
          <Group title={`Nearest ones that reach ${want} to 1`}>
            <div className="ds-row">
              {a && <Button className="!min-h-[48px]" onClick={() => set({ text: a })} icon={<Wand2 size={16} aria-hidden />}><i aria-hidden className="ds-chip" style={{ display: "inline-block", width: 18, height: 18, verticalAlign: "-3px", marginRight: 8, background: a }} />Text {a}</Button>}
              {b && <Button className="!min-h-[48px]" onClick={() => set({ back: b })} icon={<Wand2 size={16} aria-hidden />}><i aria-hidden className="ds-chip" style={{ display: "inline-block", width: 18, height: 18, verticalAlign: "-3px", marginRight: 8, background: b }} />Background {b}</Button>}
            </div>
          </Group>
        )}
        <p className="tl-hint">APCA, the measure of the coming guidelines, says Lc {round(lc, 1)}: {Math.abs(lc) >= 90 ? "good for long text" : Math.abs(lc) >= 75 ? "good for text from 18 px" : Math.abs(lc) >= 60 ? "fine for text from 24 px, or 16 px bold" : Math.abs(lc) >= 45 ? "headlines only" : Math.abs(lc) >= 30 ? "only for large marks and hints" : "nearly invisible"}.</p>
      </div>
    );
  },
  Controls: ({ s, set }) => {
    const back = over(read(s.back, "#ffffff"), readColor("#ffffff")), text = over(read(s.text, "#000000"), back);
    return (
      <>
        <Fields values={s} onChange={set} fields={[{ id: "text", label: "Text", type: "color", wide: true }, { id: "back", label: "Background", type: "color", wide: true }]} />
        {(!readColor(s.text) || !readColor(s.back)) && <Note kind="error">Write both colours like #7b4bd6 or rgb(123 75 214).</Note>}
        <Group title="Slide until it fits">
          <Zones label="Text" value={text} other={back} onChange={(v) => set({ text: v })} /><Zones label="Background" value={back} other={text} onChange={(v) => set({ back: v })} />
        </Group>
        <Fields values={s} onChange={set} fields={[{ id: "words", label: "Words to try", type: "text", wide: true }]} />
      </>
    );
  },
  surprise: () => { const h = Math.random() * 360, dark = Math.random() < 0.4; return { text: hex(oklch(dark ? 0.85 : 0.42, 0.13, h)), back: hex(oklch(dark ? 0.24 : 0.96, 0.03, h + 150)) }; },
  code: (s) => { const b = read(s.back, "#ffffff"), t = read(s.text, "#000000"); return [["CSS", `.text {\n  color: ${write(t)};\n  background: ${write(b)};\n  /* contrast ${ratioText(contrast(over(t, over(b, readColor("#fff"))), over(b, readColor("#fff"))))} to 1 */\n}`]]; },
  titleOf: (s) => `${s.text} on ${s.back}`,
});

// ── Pairs of a palette ─────────────────────────────────────────
const colorsOf = (list) => list.map((t) => ({ t, c: readColor(t) })).filter((x) => x.c).map((x) => ({ ...x, h: hex({ ...x.c, a: 1 }) }));
export const colorPairs = studio({
  allow: { least: ["3", "4.5", "7"] },
  start: { colors: ["#1f1235", "#5b2a86", "#e84a8a", "#ffb35c", "#ffe9c9", "#ffffff"], least: "4.5" },
  bare: true, flow: true,
  Stage: ({ s }) => {
    const list = colorsOf(s.colors).map((x) => ({ ...x, c: readColor(x.h) })), least = Number(s.least);
    return (
      <div className="ds-pairs" data-out tabIndex={0} role="region" aria-label="Every colour on every other">
        <table>
          <thead><tr><td />{list.map((x, i) => <th key={i} scope="col"><i aria-hidden style={{ background: x.h }} />{x.h}</th>)}</tr></thead>
          <tbody>{list.map((back, i) => <tr key={i}><th scope="row"><i aria-hidden style={{ background: back.h }} />{back.h}</th>{list.map((text, k) => { const r = contrast(text.c, back.c), ok = r >= least; return <td key={k}>{i === k ? <span className="ds-pair-self" /> : <span className="ds-pair" data-ok={ok || undefined} style={{ color: text.h, background: back.h }} title={`${text.h} on ${back.h}`}><b aria-hidden>Aa</b><small style={{ color: ok ? undefined : inkOn(back.c) }}>{ratioText(r)}</small></span>}</td>; })}</tr>)}</tbody>
        </table>
      </div>
    );
  },
  Controls: ({ s, set }) => {
    const list = colorsOf(s.colors), least = Number(s.least);
    let good = 0;
    list.forEach((a, i) => list.forEach((b, k) => { if (i < k && contrast(readColor(a.h), readColor(b.h)) >= least) good += 1; }));
    const [text, setText] = useState(s.colors.join("\n"));
    useEffect(() => { setText((t) => (split(t).join() === s.colors.join() ? t : s.colors.join("\n"))); }, [s.colors]);
    return (
      <>
        <Fields values={{ ...s, text }} onChange={(v) => { if (v.text !== text) { setText(v.text); set({ colors: split(v.text) }); } else set({ least: v.least }); }} fields={[{ id: "least", label: "Must reach", type: "choice", options: [["3", "3, large"], ["4.5", "4.5, small"], ["7", "7, AAA"]] }, { id: "text", label: "Your colours, one per line", type: "area", rows: 7 }]} />
        {list.length < 2 ? <Note kind="error">Write at least two colours, one per line: #1f1235, orange, rgb(255 179 92).</Note> : <p className="ds-say"><b>{good}</b> of {(list.length * (list.length - 1)) / 2} pairs are safe for {least === 3 ? "large words" : least === 7 ? "small text at the strict level" : "small text"}.</p>}
      </>
    );
  },
  code: (s) => {
    const list = colorsOf(s.colors), least = Number(s.least), pairs = list.flatMap((b) => list.filter((t) => t.h !== b.h && contrast(readColor(t.h), readColor(b.h)) >= least).map((t) => [t.h, b.h, ratioText(contrast(readColor(t.h), readColor(b.h)))]));
    return [["Safe pairs", pairs.map(([t, b, r]) => `${t} on ${b}  ${r}`).join("\n") || "None of them."], ["CSV", ["text,background,contrast", ...pairs.map((p) => p.join(","))].join("\n")]];
  },
  titleOf: (s) => s.colors.join(" "),
});
const split = (t) => t.split(/[\n;]|,(?![^(]*\))/).map((x) => x.trim()).filter(Boolean).slice(0, 12);

// ── Other eyes ─────────────────────────────────────────────────
/** A picture of our own to start with: things people tell apart by colour. */
function drawSample(x, w, h) {
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#8fd0ee"); g.addColorStop(1, "#f7e8c8"); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.fillStyle = "#6fa84f"; x.beginPath(); x.ellipse(w * 0.2, h * 1.04, w * 0.55, h * 0.36, 0, 0, 7); x.fill();
  x.fillStyle = "#4c8a3a"; x.beginPath(); x.ellipse(w * 0.85, h * 1.08, w * 0.5, h * 0.34, 0, 0, 7); x.fill();
  const ball = (px, py, r, c) => { const b = x.createRadialGradient(px - r * 0.3, py - r * 0.35, r * 0.1, px, py, r); b.addColorStop(0, "#ffffffaa"); b.addColorStop(0.25, c); b.addColorStop(1, c); x.fillStyle = b; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); };
  x.fillStyle = "#7a4a2b"; x.fillRect(w * 0.235, h * 0.42, w * 0.035, h * 0.4);
  [[0.25, 0.3, 0.17], [0.17, 0.38, 0.12], [0.34, 0.37, 0.13]].forEach(([a, b, r]) => { x.fillStyle = "#3f8f3a"; x.beginPath(); x.arc(w * a, h * b, w * r * 0.85, 0, 7); x.fill(); });
  [[0.2, 0.26], [0.29, 0.21], [0.33, 0.36], [0.15, 0.4], [0.25, 0.4]].forEach(([a, b]) => ball(w * a, h * b, w * 0.022, "#d92b2b"));
  x.fillStyle = "#2c2c34"; x.beginPath(); x.roundRect(w * 0.62, h * 0.14, w * 0.13, h * 0.54, w * 0.03); x.fill(); x.fillRect(w * 0.675, h * 0.66, w * 0.02, h * 0.3);
  ball(w * 0.685, h * 0.24, w * 0.043, "#e5322d"); ball(w * 0.685, h * 0.41, w * 0.043, "#f5b21a"); ball(w * 0.685, h * 0.58, w * 0.043, "#2fae4e");
  ["#7a3ff2", "#2f6bff", "#ff7ab8", "#e0a100", "#12a5a5"].forEach((c, i) => ball(w * (0.42 + i * 0.045 + (i > 2 ? 0.28 : 0)), h * 0.86, w * 0.03, c));
}
const EDGE = 900;
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => toLinear(i / 255)), GAMMA = Uint8ClampedArray.from({ length: 4096 }, (_, i) => Math.round(toGamma(i / 4095) * 255));
/** Changes the pixels (RGBA) to what these eyes see. */
export function seeAs(data, eye, much) {
  const [r, g, b] = EYES[eye][much] ?? EYES[eye].none, put = (v) => GAMMA[v <= 0 ? 0 : v >= 1 ? 4095 : (v * 4095 + 0.5) | 0];
  for (let i = 0; i < data.length; i += 4) { const x = LINEAR[data[i]], y = LINEAR[data[i + 1]], z = LINEAR[data[i + 2]]; data[i] = put(r[0] * x + r[1] * y + r[2] * z); data[i + 1] = put(g[0] * x + g[1] * y + g[2] * z); data[i + 2] = put(b[0] * x + b[1] * y + b[2] * z); }
}
function Seen({ base, file, eye, much, label, about, name }) {
  const cv = useRef(null), [busy, setBusy] = useState(false);
  // the page shows a small copy; the file gets every pixel of the picture
  const save = async () => {
    setBusy(true);
    try {
      let c = cv.current;
      if (file) {
        await new Promise((r) => setTimeout(r, 30));
        const pic = await decode(file), full = canvas(pic.width, pic.height), x = full.getContext("2d", { willReadFrequently: true });
        x.drawImage(pic, 0, 0);
        const all = x.getImageData(0, 0, full.width, full.height);
        seeAs(all.data, eye, much); x.putImageData(all, 0, 0);
        c = full;
      }
      saveBlob(await toBlob(c), `${name}-${eye}.png`);
    } catch (e) { notice.warning(saying(e)); }
    setBusy(false);
  };
  useEffect(() => {
    if (!base || !cv.current) return;
    const x = Object.assign(cv.current, { width: base.width, height: base.height }).getContext("2d", { willReadFrequently: true });
    x.drawImage(base, 0, 0);
    if (!eye) return;
    const img = x.getImageData(0, 0, base.width, base.height);
    seeAs(img.data, eye, much); x.putImageData(img, 0, 0);
  }, [base, eye, much]);
  return (
    <figure className="ds-seen" data-eye={eye ?? "all"}>
      <canvas ref={cv} role="img" aria-label={`The picture for ${label.toLowerCase()}`} />
      <figcaption><span><b>{label}</b><small>{about}</small></span>{eye && <Button variant="subtle" aria-label={`Download the picture for ${label.toLowerCase()}`} loading={busy} onClick={save} icon={<Download size={17} aria-hidden />} />}</figcaption>
    </figure>
  );
}
const VIEWS = [[null, "Usual eyes", "92 in 100 men, 199 in 200 women"], ["protan", "No red", "protanopia, 1 man in 100"], ["deutan", "No green", "deuteranopia, 1 man in 100"], ["tritan", "No blue", "tritanopia, very rare"], ["achroma", "Only light and dark", "achromatopsia, 1 in 30,000"]];
const WEAK = { protan: ["Weak red", "protanomaly, 1 man in 100"], deutan: ["Weak green", "deuteranomaly, 5 men in 100"], tritan: ["Weak blue", "tritanomaly, very rare"] };
function Eyes({ s, work }) {
  const [file] = work.files;
  const [base, setBase] = useState(null);
  const [wrong, setWrong] = useState(null);
  useEffect(() => {
    let here = true;
    (async () => {
      try {
        if (!file) { const c = canvas(640, 420); drawSample(c.getContext("2d"), 640, 420); if (here) { setBase(c); setWrong(null); } return; }
        const pic = await decode(file), k = Math.min(1, EDGE / Math.max(pic.width, pic.height)), c = canvas(pic.width * k, pic.height * k);
        c.getContext("2d").drawImage(pic, 0, 0, c.width, c.height);
        if (here) { setBase(c); setWrong(null); }
      } catch (e) { if (here) setWrong(e); }
    })();
    return () => { here = false; };
  }, [file]);
  if (wrong) return <Note kind="error">{saying(wrong)}</Note>;
  return <div className="ds-eyes">{VIEWS.map(([eye, label, about]) => { const [l, a] = (s.much === "weak" && WEAK[eye]) || [label, about]; return <Seen key={eye ?? "all"} base={base} file={file} eye={eye} much={s.much} label={l} about={a} name={file ? baseName(file.name) : "picture"} />; })}</div>;
}
export const colorBlindness = studio({
  allow: { much: ["none", "weak"] },
  start: { much: "none", colors: ["#d92b2b", "#3f8f3a", "#f5b21a", "#2f6bff", "#7a3ff2"] },
  bare: true, flow: true,
  Stage: Eyes,
  Controls: ({ s, set, work }) => {
    const list = colorsOf(s.colors), lost = [];
    for (const [eye, label] of VIEWS.slice(1, 4)) for (let i = 0; i < list.length; i++) for (let k = i + 1; k < list.length; k++) {
      const a = readColor(list[i].h), b = readColor(list[k].h);
      if (delta2000(toLab(a), toLab(b)) > 18 && delta2000(toLab(seenBy(a, eye, s.much)), toLab(seenBy(b, eye, s.much))) < 11) lost.push([list[i].h, list[k].h, (s.much === "weak" && WEAK[eye]?.[0]) || label]);
    }
    return (
      <>
        <DropZone small accept="image/*" open={openPicture(work)} title={work.files.length ? "Another picture" : "Open your picture"} note="" />
        <Fields values={s} onChange={set} fields={[{ id: "much", label: "How strong", type: "choice", options: [["weak", "Weak"], ["none", "Missing"]] }]} />
        <Group title="And your colours">
          <Fields values={{ text: s.colors.join(", ") }} onChange={(v) => set({ colors: split(v.text) })} fields={[{ id: "text", label: "Separated by commas", type: "text", wide: true }]} />
          <div className="ds-eyerows">{VIEWS.map(([eye, label]) => <div key={label}><span>{label}</span><i aria-hidden>{list.map((x, i) => <b key={i} style={{ background: eye ? hex(seenBy(readColor(x.h), eye, s.much)) : x.h }} />)}</i></div>)}</div>
          {lost.length ? <ul className="tl-hint" style={{ display: "grid", gap: 6 }}>{lost.slice(0, 5).map(([a, b, e], i) => <li key={i}><i aria-hidden className="ds-dot" style={{ background: a }} /> {a} and <i aria-hidden className="ds-dot" style={{ background: b }} /> {b} look nearly the same with “{e.toLowerCase()}”.</li>)}</ul> : list.length > 1 && <p className="tl-hint">All of them stay apart. Give shapes or words as well: colour alone should never carry a meaning.</p>}
        </Group>
      </>
    );
  },
  note: "A model by Machado, Oliveira and Fernandes (2009). Real eyes differ from person to person.",
  titleOf: (s, files) => files[0]?.name ?? s.colors.join(" "),
});

// ── Two colours ────────────────────────────────────────────────
const Edge = ({ x, onMove, dot }) => <><i aria-hidden style={{ position: "absolute", inset: `0 auto 0 ${x}%`, width: 2, marginLeft: -1, background: "rgb(255 255 255 / 0.85)", boxShadow: "0 0 0 0.5px rgb(0 0 0 / 0.3)" }} /><Handle label={`Edge at ${Math.round(x)}%`} x={x} y={50} style={{ "--dot": dot }} onMove={onMove} /></>;
const seen = (d) => (d < 1 ? "Nobody sees a difference." : d < 2 ? "Only a trained eye sees it, side by side." : d < 3.5 ? "You see it when they touch." : d < 5 ? "Clearly two shades." : d < 12 ? "Two related colours." : "Two different colours.");
export const compareColors = studio({
  start: { a: "#ff7a45", b: "#ff8a4c", cut: 50 },
  hint: "Pull the edge between them", hintAt: { bottom: "auto", top: "0.9rem" },
  Stage: ({ s, set }) => {
    const a = read(s.a, "#808080"), b = read(s.b, "#808080"), d = delta2000(toLab(a), toLab(b));
    return (
      <div className="ds-ease" data-out style={{ position: "absolute", inset: 0, background: `linear-gradient(to right, ${hex(a)} ${s.cut}%, ${hex(b)} ${s.cut}%)`, touchAction: "pan-y" }}>
        <p data-delta style={{ position: "absolute", left: "clamp(1rem, 4cqw, 2rem)", bottom: "clamp(0.9rem, 4cqw, 1.8rem)", color: inkOn(a) }}><b className="ds-big" style={{ display: "block" }}>{d.toFixed(2)}</b><span>CIEDE2000</span></p>
        <Edge x={s.cut} onMove={(x) => set({ cut: round(Math.min(94, Math.max(6, x)), 1) })} dot={hex(b)} />
      </div>
    );
  },
  Controls: ({ s, set }) => {
    const a = read(s.a, "#808080"), b = read(s.b, "#808080"), la = toLab(a), lb = toLab(b), d = delta2000(la, lb), [l1, c1, h1] = toOklch(a), [l2, c2, h2] = toOklch(b);
    const turn = ((h2 - h1 + 540) % 360) - 180, says = [Math.abs(l2 - l1) > 0.01 && (l2 > l1 ? "lighter" : "darker"), Math.abs(c2 - c1) > 0.008 && (c2 > c1 ? "more vivid" : "greyer"), c1 > 0.02 && c2 > 0.02 && Math.abs(turn) > 2 && `turned ${Math.abs(Math.round(turn))}° on the wheel`].filter(Boolean);
    return (
      <>
        <Fields values={s} onChange={set} fields={[{ id: "a", label: "First", type: "color" }, { id: "b", label: "Second", type: "color" }]} />
        {(!readColor(s.a) || !readColor(s.b)) && <Note kind="error">Write both colours like #ff7a45 or rgb(255 122 69).</Note>}
        <p className="ds-say"><b>{seen(d)}</b>{says.length > 0 && ` The second is ${says.join(", ").replace(/, ([^,]*)$/, " and $1")}.`}</p>
        <Group title="In numbers"><Rows list={[["ΔE 2000", d.toFixed(4)], ["ΔE 94", delta94(la, lb).toFixed(4)], ["ΔE 76", delta76(la, lb).toFixed(4)], ["ΔE OK", delta76(toOklab(a), toOklab(b)).toFixed(4)], ["Contrast", `${ratioText(contrast(a, b))} : 1`]]} /></Group>
        <GoOn links={withColor(hex({ ...b, a: 1 })).slice(0, 3)} />
      </>
    );
  },
  Under: ({ s }) => {
    const a = read(s.a, "#808080"), b = read(s.b, "#808080"), h = [hex(a), hex(b)];
    return (
      <div className="ds-group">
        <Group title="In small pieces">
          <div className="ds-pieces" aria-hidden>
            <span style={{ background: `repeating-conic-gradient(${h[0]} 0 25%, ${h[1]} 0 50%) 0 0 / 28px 28px` }} />
            <span style={{ background: `repeating-linear-gradient(90deg, ${h[0]} 0 6px, ${h[1]} 0 12px)` }} />
            <span style={{ color: h[1], background: h[0] }}><b>Second on first</b></span><span style={{ color: h[0], background: h[1] }}><b>First on second</b></span>
          </div>
        </Group>
        <Group title="For other eyes">
          <ul className="ds-eyepairs">{VIEWS.map(([eye, label]) => { const [p, q] = eye ? [seenBy(a, eye), seenBy(b, eye)] : [a, b]; return <li key={label}><i aria-hidden style={{ background: `linear-gradient(90deg, ${hex(p)} 50%, ${hex(q)} 50%)` }} /><span>{label}</span><b>{delta2000(toLab(p), toLab(q)).toFixed(2)}</b></li>; })}</ul>
        </Group>
      </div>
    );
  },
  note: "Measured in CIE Lab with the white of D50. Below 1 is the usual limit for print and paint.",
  titleOf: (s) => `${s.a} and ${s.b}`,
});
