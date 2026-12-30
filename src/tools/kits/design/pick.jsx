// One colour: choosing it, all its notations, and what it is called.
import { useEffect, useMemo, useRef, useState } from "react";
import { Pipette, Plus } from "lucide-react";
import { Button } from "../../../components/ui";
import Fields from "../../parts/Fields";
import Note from "../../parts/Note";
import { NAMES } from "./colorNames.js";
import { fromHsv, fromOklch, hex, inGamut, inkOn, mostChroma, nearestNames, oklch, readColor, toHsv, toOklch, write } from "./color.js";
import { Handle, between, follow, round, Roam } from "./drag";
import { GoOn, Group, Rows, studio, withColor } from "./studio";

const raw = (c) => `color(srgb ${[c.r, c.g, c.b].map((v) => round(v, 5)).join(" ")}${(c.a ?? 1) < 1 ? ` / ${round(c.a, 3)}` : ""})`;
const GREY = readColor("#808080");
const FULL = 0.34; // the most chroma the field shows

/** Lightness up, chroma to the right, for one hue; what a normal screen can't show stays empty. */
function paintOklch(cv, h) {
  const w = (cv.width = 300), t = (cv.height = 200), x = cv.getContext("2d"), img = x.createImageData(w, t);
  for (let j = 0; j < t; j++) for (let i = 0; i < w; i++) {
    const c = fromOklch([1 - j / (t - 1), (i / (w - 1)) * FULL, h]);
    if (!inGamut(c, 0.004)) continue;
    const k = (j * w + i) * 4;
    img.data[k] = c.r * 255; img.data[k + 1] = c.g * 255; img.data[k + 2] = c.b * 255; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
}
function paintHsv(cv, h) {
  const w = (cv.width = 256), t = (cv.height = 200), x = cv.getContext("2d");
  const across = x.createLinearGradient(0, 0, w, 0), down = x.createLinearGradient(0, 0, 0, t);
  across.addColorStop(0, "#fff"); across.addColorStop(1, hex(fromHsv([h, 100, 100])));
  down.addColorStop(0, "transparent"); down.addColorStop(1, "#000");
  x.fillStyle = across; x.fillRect(0, 0, w, t); x.fillStyle = down; x.fillRect(0, 0, w, t);
}

/** A strip to slide on. `at` is 0 to 100. */
export function Strip({ background, at, onMove, label, text, dot, step = 1, children }) {
  const box = useRef(null);
  const go = (e) => { const r = box.current.getBoundingClientRect(); onMove(between(((e.clientX - r.left) / r.width) * 100, 0, 100)); };
  return (
    <div ref={box} className="ds-strip" style={{ background }} onPointerDown={(e) => { go(e); follow(e, go); }}>
      {children}
      <Handle role="slider" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(at)} aria-valuetext={text} label={label} title={undefined} x={at} y={50} step={step} style={{ "--dot": dot }} onMove={(x) => onMove(between(x, 0, 100))} />
    </div>
  );
}

const ofHues = (fn, n = 36) => `linear-gradient(to right, ${Array.from({ length: n + 1 }, (_, i) => fn((i / n) * 360)).join(", ")})`;
const HSV_HUES = ofHues((h) => hex(fromHsv([h, 100, 100])), 12);
const OK_HUES = ofHues((h) => hex(oklch(0.72, Math.min(0.19, mostChroma(0.72, h)), h)));
export const CHECKS = "repeating-conic-gradient(#d9d9de 0 25%, #ffffff 0 50%) 0 0 / 12px 12px";

const NOTATIONS = ["hex", "rgb", "hsl", "oklch", "oklab", "lab", "lch", "hwb", "hsv", "cmyk", "p3"];
export const colorPicker = studio({
  allow: { mode: ["ok", "hsv"] },
  start: { color: "#ff7a45", mode: "ok", hue: null, kept: [] },
  hint: "Pull the ring around", hintAt: { bottom: "auto", top: "1.5rem", left: "auto", right: "1.5rem", translate: "none" },
  Stage: ({ s, set }) => {
    const c = readColor(s.color) ?? GREY, ok = s.mode === "ok", cv = useRef(null), plane = useRef(null), a = c.a ?? 1;
    const [l, k, h0] = toOklch(c), [hv, sat, val] = toHsv(c);
    const grey = ok ? k < 0.004 : sat < 0.6 || val < 0.6, h = grey && s.hue != null ? s.hue : ok ? h0 : hv;
    const hShown = Math.round(h);
    useEffect(() => { (ok ? paintOklch : paintHsv)(cv.current, hShown); }, [ok, hShown]);
    const put = (x, y) => {
      const X = between(x, 0, 100) / 100, Y = 1 - between(y, 0, 100) / 100;
      set({ hue: h, color: ok ? raw({ ...fromOklch([Y, Math.min(X * FULL, mostChroma(Y, h)), h]), a }) : raw(fromHsv([h, X * 100, Y * 100], a)) });
    };
    const go = (e) => { const r = plane.current.getBoundingClientRect(); put(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100); };
    const turn = (p) => { const n = (p / 100) * 359.99; set({ hue: n, color: ok ? raw({ ...fromOklch([l, Math.min(k, mostChroma(l, n)), n]), a }) : raw(fromHsv([n, sat, val], a)) }); };
    const solid = hex({ ...c, a: 1 });
    return (
      <div className="ds-pick">
        <div ref={plane} className="ds-plane" onPointerDown={(e) => { go(e); follow(e, go); }}>
          <canvas ref={cv} aria-hidden />
          <Handle label={ok ? `Lightness ${Math.round(l * 100)}%, chroma ${round(k, 3)}` : `Saturation ${Math.round(sat)}%, brightness ${Math.round(val)}%`} x={ok ? (Math.min(k, FULL) / FULL) * 100 : sat} y={ok ? (1 - l) * 100 : 100 - val} style={{ "--dot": solid }} onMove={put} />
        </div>
        <Strip label="Hue" text={`${Math.round(h)} degrees`} background={ok ? OK_HUES : HSV_HUES} at={(h / 360) * 100} onMove={turn} dot={solid} step={100 / 360} />
        <Strip label="How solid" text={`${Math.round(a * 100)}%`} background={`linear-gradient(to right, transparent, ${solid}), ${CHECKS}`} at={a * 100} onMove={(p) => set({ color: raw({ ...c, a: round(p / 100, 2) }) })} dot={solid} />
      </div>
    );
  },
  Under: ({ s, set }) => {
    const known = readColor(s.color), c = known ?? GREY, h = hex(c);
    return (
      <div className="ds-group">
        {known && <div className="ds-notations"><Rows list={NOTATIONS.map((k) => [k.toUpperCase(), write(c, k)])} /></div>}
        <div className="ds-swatches" role="group" aria-label="Kept colours">
          <Button variant="tonal" className="!min-h-[44px]" onClick={() => set({ kept: [h, ...s.kept.filter((k) => k !== h)].slice(0, 24) })} icon={<Plus size={16} aria-hidden />}>Keep {h}</Button>
          {s.kept.map((k) => <Button key={k} variant="bare" style={{ background: k }} title={`${k}, double click to drop it`} aria-label={`Use ${k}`} onClick={() => set({ color: k, hue: null })} onDoubleClick={() => set({ kept: s.kept.filter((x) => x !== k) })} />)}
        </div>
        <GoOn links={withColor(h.slice(0, 7))} />
      </div>
    );
  },
  Controls: ({ s, set }) => {
    const c = readColor(s.color), typed = s.color.startsWith("color(srgb") ? hex(c) : s.color, now = c ?? GREY, back = hex({ ...now, a: 1 }), [name, known] = nearestNames(now, 1)[0];
    const drop = async () => { try { const r = await new window.EyeDropper().open(); set({ color: r.sRGBHex, hue: null }); } catch { /* closed without choosing */ } };
    return (
      <>
        <div data-out style={{ display: "grid", alignContent: "end", gap: 2, minHeight: 104, borderRadius: 18, padding: "0.8rem 1rem", color: inkOn(now.a < 0.5 ? readColor("#fff") : now), background: `linear-gradient(${hex(now)}, ${hex(now)}), ${CHECKS}` }}>
          <b style={{ fontSize: "1.5rem", lineHeight: 1.1 }}>{back}</b><span style={{ fontSize: "0.9375rem" }}>{known === back ? name : `close to ${name}`}</span>
        </div>
        <Fields values={{ typed, mode: s.mode }} onChange={(v) => set(v.mode !== s.mode ? { mode: v.mode, hue: null } : { color: v.typed, hue: null })} fields={[
          { id: "typed", label: "Any notation", type: "text", placeholder: "#ff8800, rgb(…), oklch(…), orange" }, { id: "mode", label: "Field", type: "choice", options: [["ok", "OKLCH"], ["hsv", "Classic"]], hint: s.mode === "ok" ? "Every height is equally light to the eye. The empty part is out of reach for a normal screen." : undefined },
        ]} />
        {!c && <Note kind="error">That is not a colour I know. Write it like #ff8800, rgb(255 136 0), oklch(75% 0.17 60) or orange.</Note>}
        {typeof window !== "undefined" && "EyeDropper" in window && <Button className="!min-h-[44px]" onClick={drop} icon={<Pipette size={16} aria-hidden />}>Pick from the screen</Button>}
      </>
    );
  },
  note: "CMYK is the plain sum without the profile of a printer. For print, ask the print shop for theirs.",
  titleOf: (s) => { const c = readColor(s.color); return c ? hex(c) : s.color; },
});

// ── Names ──────────────────────────────────────────────────────
const WALL = NAMES.map(([name, v]) => { const c = readColor(v), [l, k, h] = toOklch(c); return { name, v, ink: inkOn(c), sort: k < 0.02 ? l - 10 : Math.floor(h / 20) + l / 2 }; }).sort((a, b) => a.sort - b.sort);
export const colorNames = studio({
  start: { color: "#2f7f8a" },
  Stage: ({ s }) => {
    const c = readColor(s.color) ?? GREY, [name, v] = nearestNames(c, 1)[0];
    return (
      <div className="ds-ease" style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: "1fr 1fr" }}>
        {[[hex(c), "Your colour", hex(c)], [v, name, v]].map(([bg, big, small], i) => <div key={i} data-out={i ? "name" : "own"} style={{ display: "grid", alignContent: "end", padding: "clamp(0.9rem, 4cqw, 1.6rem)", color: inkOn(readColor(bg)), background: bg }}><b style={{ fontSize: "clamp(1.1rem, 4.4cqw, 2rem)", lineHeight: 1.1, overflowWrap: "anywhere" }}>{big}</b><span style={{ fontFamily: "var(--font-mono)" }}>{small}</span></div>)}
      </div>
    );
  },
  Controls: ({ s, set }) => {
    const c = readColor(s.color), near = nearestNames(c ?? GREY, 6);
    return (
      <>
        <Fields values={s} onChange={set} fields={[{ id: "color", label: "Your colour", type: "color" }]} />
        {!c && <Note kind="error">That is not a colour I know. Write it like #ff8800 or rgb(255 136 0).</Note>}
        <p className="ds-say">{c && near[0][1] === hex(c) ? <>It has a name: <b>{near[0][0]}</b>.</> : <>The nearest name is <b>{near[0][0]}</b>{near[0][2] < 3 ? ", and you would hardly see the difference." : near[0][2] < 10 ? ", a close relative." : ", though it is clearly another colour."}</>}</p>
        <Group title="Nearest">
          <Rows list={near.map(([n, v]) => [v, n])} />
        </Group>
      </>
    );
  },
  Under: function Wall({ s, set }) {
    const [find, setFind] = useState("");
    const list = useMemo(() => WALL.filter((w) => w.name.includes(find.toLowerCase().replace(/\s/g, "")) || w.v.includes(find.toLowerCase())), [find]), now = hex(readColor(s.color) ?? GREY);
    return (
      <Group title="All 148 names of CSS">
        <input className="tl-input" aria-label="Find a name" placeholder="Find a name: blue, sea, 7fff" value={find} onChange={(e) => setFind(e.target.value)} />
        {list.length > 0 && <Roam key={find} className="ds-wall" label="Names" now={list.findIndex((w) => w.v === now)}>{list.map((w) => <Button key={w.name} variant="bare" aria-pressed={w.v === now} style={{ background: w.v, color: w.ink }} onClick={() => set({ color: w.name })}>{w.name}<span>{w.v}</span></Button>)}</Roam>}
        {!list.length && <p className="tl-hint">No name has that in it.</p>}
      </Group>
    );
  },
  titleOf: (s) => s.color,
});
