// One colour of a picture: change it, make it see-through, read it, count them all.
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Trash2, Undo2 } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton, SaveButton, copyText } from "../../parts/actions";
import Fields from "../../parts/Fields";
import { canvas } from "../../parts/pictures";
import Dropper from "./Dropper";
import { drawn, fontOf, pixelsOf, ready } from "./lib";
import { Desk, Open, Stage, useExample, usePicture } from "./parts";
import { histogram, labOf, lum, palette, rgbOf } from "./pixels";
import { studio } from "./Studio";

const pct = (id, label, min, value, rest) => ({ id, label, type: "slider", min, max: 100, default: value, unit: "%", ...rest });

// ── Another colour ──
export const replaceColor = studio({
  sample: "robot", tag: "recoloured", said: () => "Press the colour in the picture that should change.",
  Over: ({ v, set, small }) => <Dropper small={small} reach={2} label="Choose the colour to change" onPick={(from) => set({ ...v, from })} />,
  fields: [
    { id: "from", label: "This colour", type: "color", default: "#c55c2f" }, { id: "into", label: "Becomes", type: "color", default: "#1f7fd1" },
    pct("reach", "How much of it", 1, 22), pct("soft", "Soft edges", 0, 40),
  ],
  about: "Light and shadow stay as they are, so cloth and paint still look real.",
  draw: (pic, { from, into, reach, soft }, { px }) => px(pic, [["replace", { from, to: into, reach, soft }]]),
});

// ── See-through ──
const CORNERS = [[0.004, 0.004], [0.996, 0.004], [0.004, 0.996], [0.996, 0.996]];
function Spots({ state, work }) {
  const list = state.spots;
  return (
    <>
      <p className="tl-hint">{list.length ? `${list.length} ${list.length === 1 ? "place" : "places"} chosen.` : "It starts with the four corners of the picture."}</p>
      {list.length > 0 && (
        <div className="im-row">
          <span className="im-swatches">{list.map((s, i) => <Button variant="bare" key={i} aria-label={`Take back ${s.hex}`} title="Take back" onClick={() => work.set({ spots: list.filter((_, k) => k !== i) })}><i style={{ background: s.hex }} /></Button>)}</span>
          <Button variant="tonal" onClick={() => work.set({ spots: list.slice(0, -1) })} icon={<Undo2 size={16} aria-hidden />}>Take back</Button>
        </div>
      )}
    </>
  );
}
export const transparentBackground = studio({
  sample: "watercolor", tag: "cut-out", clear: true, start: { spots: [] }, state: (s) => s.spots, Controls: Spots,
  said: () => "Press every place that should be see-through.",
  Over: ({ small, work }) => <Dropper small={small} reach={1} label="Make a place see-through" onPick={(hex, x, y) => work.set((s) => ({ ...s, spots: [...s.spots, { x, y, hex }].slice(-24) }))} />,
  fields: [
    { id: "joined", label: "Take away", type: "choice", options: [["yes", "What hangs together"], ["no", "This colour everywhere"]], wide: true },
    pct("reach", "How much of it", 1, 8), pct("soft", "Soft edges", 0, 25), { id: "fill", label: "Put a colour behind it", type: "switch" }, { id: "back", label: "Colour behind it", type: "color", default: "#f6b23c", when: (v) => v.fill },
  ],
  about: <>Made for logos, drawings and things on a plain wall. For people and hair, use <Link to="/ai/image" className="im-link">background removal in Image AI</Link>.</>,
  async draw(pic, { joined, reach, soft, fill, back }, { px, state }) {
    const spots = state.spots.length ? state.spots.map((s) => [s.x, s.y, s.hex]) : CORNERS;
    const all = joined === "yes" ? [["clearColor", { reach, soft, joined: true, seeds: spots }]] : [];
    if (joined === "no") { const img = state.spots.length ? null : pixelsOf(drawn(pic, 200, (200 * pic.height) / pic.width)), seen = new Set(); for (const [x, y, hex] of spots) { const p = img && (Math.floor(y * img.height) * img.width + Math.floor(x * img.width)) * 4, from = hex ?? `#${[0, 1, 2].map((k) => img.data[p + k].toString(16).padStart(2, "0")).join("")}`; if (!seen.has(from)) { seen.add(from); all.push(["clearColor", { from, reach, soft }]); } } }
    const c = await px(pic, all); if (!fill) return c;
    const out = canvas(c.width, c.height), x = out.getContext("2d"); x.fillStyle = back; x.fillRect(0, 0, c.width, c.height); x.drawImage(c, 0, 0); return out;
  },
});

// ── Reading colours ──
export function namesOf(hex) {
  const [r, g, b] = rgbOf(hex), R = r / 255, G = g / 255, B = b / 255, hi = Math.max(R, G, B), lo = Math.min(R, G, B), d = hi - lo, l = (hi + lo) / 2;
  const h = d === 0 ? 0 : 60 * (hi === R ? ((G - B) / d + 6) % 6 : hi === G ? (B - R) / d + 2 : (R - G) / d + 4), s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1)), [L, a, bb] = labOf(r, g, b), C = Math.hypot(a, bb), H = ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360, k = 1 - hi;
  return [["HEX", hex.toUpperCase()], ["RGB", `rgb(${r}, ${g}, ${b})`], ["HSL", `hsl(${Math.round(h) % 360}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`], ["OKLCH", `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${C < 0.002 ? 0 : H.toFixed(1)})`], ["CMYK", k === 1 ? "0, 0, 0, 100" : [R, G, B].map((c) => Math.round((100 * (1 - c - k)) / (1 - k))).concat(Math.round(k * 100)).join(", ")]];
}
export const inkOn = (hex) => (lum(...rgbOf(hex)) > 140 ? "#111114" : "#ffffff");
function Picker({ tool, work }) {
  const { files, state } = work, file = useExample(files[0], "tokyo"), { small, error } = usePicture(file), [seen, setSeen] = useState(null);
  const now = seen ?? state.colors[0] ?? "#2f8f9d", names = namesOf(now);
  const keep = (hex) => work.set((s) => ({ ...s, colors: [hex, ...s.colors.filter((c) => c !== hex)].slice(0, 24) }));
  const shown = useMemo(() => small && drawn(small, small.width, small.height), [small]);
  return (
    <Desk side={<>
      <Open work={work} sample />
      <div className="tl-panel im-set">
        <div className="im-color" style={{ background: now, color: inkOn(now) }}><b>{now.toUpperCase()}</b></div>
        <ul className="tl-rows">{names.map(([k, t]) => <li key={k}><span>{k}</span><Button variant="bare" className="tl-value" title="Copy" onClick={() => copyText(t)}><span>{t}</span></Button></li>)}</ul>
      </div>
    </>}>
      <Stage canvas={shown} error={error} label={tool.name} hold={false} note="Move over the picture, press to keep a colour." over={small && <Dropper small={small} onLook={setSeen} onPick={(hex) => { setSeen(null); keep(hex); copyText(hex); }} />} />
      <div className="tl-panel im-out">
        <div className="tl-panel-head"><h2 className="tl-label">Kept colours</h2>{state.colors.length > 0 && <Button variant="subtle" onClick={() => work.set({ colors: [] })} icon={<Trash2 size={16} aria-hidden />}>Clear</Button>}</div>
        {state.colors.length ? <><Swatches list={state.colors} /><div className="tl-actions"><CopyButton text={state.colors.join("\n")} label="Copy all" variant="primary" /><CopyButton text={`:root {\n${state.colors.map((c, i) => `  --color-${i + 1}: ${c};`).join("\n")}\n}`} label="As CSS" /></div></> : <p className="tl-hint">Every colour you press is copied and kept here.</p>}
      </div>
    </Desk>
  );
}
const Swatches = ({ list, share }) => <ul className="tl-swatches">{list.map((c, i) => <li key={`${c}${i}`}><Button variant="bare" onClick={() => copyText(c)} title={`Copy ${c}`}><i style={{ background: c }} /><span>{c}{share && <small className="im-share"> {share[i]}</small>}</span></Button></li>)}</ul>;
export const colorPickerImage = { kind: "page", start: { colors: [] }, titleOf: (s, files) => files[0]?.name || s.colors.join(" "), Page: Picker };

// ── The main colours ──
const Palette = ({ live }) => {
  const list = live.value?.colors ?? [], hexes = list.map((c) => c.hex); if (!list.length) return null;
  return <><Swatches list={hexes} share={list.map((c) => `${Math.max(1, Math.round(c.share * 100))}%`)} /><div className="tl-actions"><CopyButton text={hexes.join("\n")} label="Copy" variant="primary" /><CopyButton text={`:root {\n${hexes.map((c, i) => `  --color-${i + 1}: ${c};`).join("\n")}\n}`} label="As CSS" /><CopyButton text={JSON.stringify(hexes)} label="As a list" /></div></>;
};
export const imagePalette = studio({
  sample: "dragon", tag: "palette", many: false, hold: false, Controls: Palette,
  fields: [
    { id: "count", label: "Colours", type: "slider", min: 2, max: 12, default: 6 }, { id: "sort", label: "Order", type: "choice", options: [["share", "Most first"], ["light", "Dark to light"]] },
    { id: "card", label: "Picture to save", type: "choice", options: [["both", "Photo and colours"], ["only", "Colours only"]], wide: true }, { id: "codes", label: "Write the codes on them", type: "switch", default: true },
  ],
  async draw(pic, { count, sort, card, codes }) {
    // found on a small copy, so that the preview and the saved file say the same
    const k = 260 / Math.max(pic.width, pic.height); let colors = palette(pixelsOf(drawn(pic, pic.width * k, pic.height * k)), { count });
    if (sort === "light") colors = [...colors].sort((a, b) => lum(...rgbOf(a.hex)) - lum(...rgbOf(b.hex)));
    const W = pic.width, band = Math.round(card === "both" ? Math.max(W * 0.13, 1) : W * 0.42), H = card === "both" ? pic.height + band : band, c = canvas(W, H), x = c.getContext("2d"), top = H - band;
    if (card === "both") x.drawImage(pic, 0, 0);
    const px = Math.min((W / colors.length) * 0.19, band * 0.24); await ready(`600 ${px}px ${fontOf("mono")}`);
    colors.forEach(({ hex }, i) => { const a = Math.round((i * W) / colors.length), b = Math.round(((i + 1) * W) / colors.length); x.fillStyle = hex; x.fillRect(a, top, b - a, band); if (codes) { x.fillStyle = inkOn(hex); x.font = `600 ${px}px ${fontOf("mono")}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(hex.toUpperCase(), (a + b) / 2, top + band / 2); } });
    return Object.assign(c, { colors });
  },
});

// ── Histogram ──
const line = (list, top) => list.map((n, i) => `${i ? "L" : "M"}${i},${(100 - 100 * Math.min(1, n / top)).toFixed(2)}`).join("");
export function factsOf(h) {
  const share = (from, to) => (100 * h.l.slice(from, to + 1).reduce((a, b) => a + b, 0)) / (h.n || 1), mean = h.l.reduce((s, n, i) => s + n * i, 0) / (h.n || 1); let sum = 0, median = 0; while (median < 255 && (sum += h.l[median]) < h.n / 2) median++;
  const dark = share(0, 2), bright = share(253, 255), verdict = dark > 5 && bright > 5 ? "Hard contrast: both the darkest and the brightest parts have lost their detail." : bright > 5 ? "Overexposed in places: the brightest parts have lost their detail." : dark > 5 ? "Some shadows are pure black, there is no detail left in them." : mean < 60 ? "A dark picture, but nothing is lost." : mean > 195 ? "A bright picture, but nothing is lost." : "Well exposed: hardly anything is pure black or pure white.";
  return { mean, median, dark, bright, verdict };
}
function Histogram({ def, tool, work }) {
  const { files, state } = work, v = state.values, file = useExample(files[0], "mountain"), { small, error, width, height } = usePicture(file), one = (n) => (n > 0 && n < 0.05 ? "under 0.1%" : `${n ? n.toFixed(1) : 0}%`);
  const h = useMemo(() => (small ? histogram(pixelsOf(small)) : null), [small]), shown = useMemo(() => small && drawn(small, small.width, small.height), [small]), f = h && factsOf(h);
  const lists = !h ? [] : v.show === "light" ? [["l", h.l]] : v.show === "all" ? [["l", h.l], ["r", h.r], ["g", h.g], ["b", h.b]] : [["r", h.r], ["g", h.g], ["b", h.b]];
  // single high columns, such as a white background, would press everything else flat
  const top = Math.max(1, ...lists.map(([, l]) => [...l].sort((a, b) => b - a)[4]));
  const csv = () => new Blob([`level,red,green,blue,brightness\n${h.l.map((n, i) => [i, h.r[i], h.g[i], h.b[i], n].join(",")).join("\n")}`], { type: "text/csv" });
  return (
    <Desk data-loose side={<><Open work={work} sample /><div className="tl-panel im-set"><Fields fields={def.fields} values={v} onChange={(values) => work.set({ values })} /></div></>}>
      {h && (
        <div className="tl-panel im-out im-chart">
          <p className="im-verdict" role="status">{f.verdict}</p>
          <svg className="im-histo" viewBox="0 0 255 100" preserveAspectRatio="none" role="img" aria-label={`Brightness from black on the left to white on the right. ${f.verdict}`}>{lists.map(([k, l]) => <path key={k} data-k={k} d={`${line(v.log ? l.map((n) => Math.log1p(n)) : l, v.log ? Math.log1p(top) : top)}L255,100L0,100Z`} />)}</svg>
          <div className="im-histo-ends"><span>Black</span><span>White</span></div>
          <dl className="tl-stats">{[["Average", f.mean.toFixed(0)], ["Median", f.median], ["Pure black", one(f.dark)], ["Pure white", one(f.bright)], ["Size", `${width} × ${height}`]].map(([k, t]) => <div key={k}><dt>{k}</dt><dd>{t}</dd></div>)}</dl>
          <div className="tl-actions"><SaveButton variant="secondary" label="Numbers as CSV" blob={csv} name="histogram.csv" /></div>
        </div>
      )}
      <Stage canvas={shown} error={error} label={tool.name} hold={false} />
    </Desk>
  );
}
export const imageHistogram = { kind: "page", start: {}, fields: [{ id: "show", label: "Show", type: "choice", options: [["colors", "Colours"], ["light", "Brightness"], ["all", "Both"]] }, { id: "log", label: "Make small amounts easier to see", type: "switch" }], Page: Histogram };
