// A picture made of the words of a text.
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { FileUp, RefreshCw, Undo2, X } from "lucide-react";
import { Button } from "../../../components/ui";
import { notice } from "../../../lib/notice";
import { SaveButton } from "../../parts/actions";
import Fields from "../../parts/Fields";
import { NO_TEXT, readText } from "../../parts/files";
import { canvas, toBlob } from "../../parts/pictures";
import { layOut } from "./cloudLayout";
import { COMMON } from "./count";
import { escapeHtml } from "./entities";
import { num } from "../../parts/numbers";
import { letters, lines, many, plainDigits, plural, words } from "./units";
import "./text.css";

const SAMPLE = "The sea was calm in the morning. The boats left the harbour before the light, and the harbour was quiet again. Gulls followed the boats. The light came slowly over the water, first on the sails, then on the nets, then on the hands of the fishermen. Fishermen know the sea, but they never trust the sea. In the evening the boats came home with silver fish, wet nets and salt on the sails. The harbour smelled of salt, tar and coffee. Children counted the fish, gulls stole the fish, and somebody sang an old song about a storm, a lighthouse and a sailor who never came home. The lighthouse turned its light over the water all night. Morning, evening, morning: the harbour, the boats, the sea, the wind, the stars, the tide.";
const COLORS = {
  sea: ["Sea", "#f3f8fb", ["#0b3c5d", "#1f6f9b", "#2a9d8f", "#e07a3f", "#3d5a80"]], dusk: ["Dusk", "#1c1430", ["#ffd8a8", "#ff9e7a", "#ff6f91", "#c77dff", "#8ecbff"]], forest: ["Forest", "#f6f4ea", ["#2d4a2b", "#5b7f3a", "#a4632f", "#c99a2e", "#38594f"]],
  candy: ["Candy", "#ffffff", ["#e0567f", "#8b5cf6", "#2b82d9", "#ef6f3c", "#169c76"]], ink: ["Ink", "#ffffff", ["#17151c", "#4a4754", "#77737f"]], night: ["Night", "#0f1118", ["#ffffff", "#a9c7ff", "#7ee0c3", "#ffd479", "#b9b6c9"]], own: ["Your own", null, null],
};
const FONTS = { sans: ["Clear", "var(--font-sans)", 700], serif: ["Elegant", "var(--font-serif)", 400], mono: ["Typewriter", "var(--font-mono)", 600], heavy: ["Heavy", "Impact, 'Arial Black', 'Helvetica Neue', sans-serif", 400] };
const SIZES = { wide: [1200, 760], square: [1000, 1000], tall: [900, 1200] };

const fields = [
  { id: "from", label: "Your text is", type: "choice", options: [["text", "A text"], ["list", "A list with numbers"]], wide: true },
  { id: "most", label: "Words", type: "slider", min: 10, max: 150, step: 5, default: 70 },
  { id: "shape", label: "Shape", type: "choice", options: [["cloud", "Oval"], ["box", "Full"], ["round", "Circle"], ["heart", "Heart"]] },
  { id: "size", label: "Format", type: "choice", options: [["wide", "Wide"], ["square", "Square"], ["tall", "Tall"]] },
  { id: "turn", label: "Upright words", type: "choice", options: [["none", "None"], ["some", "Some"], ["all", "All"]], default: "some" },
  { id: "font", label: "Letters", type: "choice", options: Object.entries(FONTS).map(([k, v]) => [k, v[0]]) },
  { id: "color", label: "Colours", type: "choice", options: Object.entries(COLORS).map(([k, v]) => [k, v[0]]) },
  { id: "one", label: "Letters", type: "color", default: "#7a2e8e", when: (v) => v.color === "own" },
  { id: "back", label: "Behind them", type: "color", default: "#fff7ec", when: (v) => v.color === "own" },
  { id: "small", label: "Leave out words such as the, and, is", type: "switch", default: true, when: (v) => v.from === "text" },
];

/** [[word, how often], …], the most frequent first. */
function weigh(text, { from, small, most }, gone) {
  const count = new Map();
  if (from === "list") {
    for (const l of lines(text)) {
      const t = l.trim(), m = /^(.*?)(?:[\s:;,=]+([$\u20ac\u00a3\u20b9\u00a5]?\s?\d[\d.,]*))?$/.exec(plainDigits(t)), w = t.slice(0, Math.min(60, m[1].length)), n = m[2] ? num(m[2]) : 1;
      if (w) count.set(w, (count.get(w) ?? 0) + (n >= 0 ? n : 1));
    }
    return [...count].filter(([w, n]) => n > 0 && !gone.includes(w)).sort((a, b) => b[1] - a[1]).slice(0, most);
  }
  for (const w of words(text)) {
    const k = w.toLowerCase().replace(/['\u2019]s$/, "");
    if (/^[\p{N}.,]+$/u.test(k) || (small && (COMMON.has(k) || (letters(k).length < 2 && /\p{Script=Latin}/u.test(k))))) continue;
    const e = count.get(k) ?? { n: 0, as: new Map() }; e.n += 1; e.as.set(w, (e.as.get(w) ?? 0) + 1); count.set(k, e);
  }
  // written the way it is written most often: Lisbon, but sea and not Sea
  return [...count].map(([k, e]) => [[...e.as].sort((a, b) => b[1] - a[1] || (a[0] === k ? -1 : 1))[0][0].replace(/['\u2019]s$/, ""), e.n, k]).filter((x) => !gone.includes(x[0])).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, most).map(([w, n]) => [w, n]);
}

function Page({ def, tool, work }) {
  const { text = "", values, gone = [], seed = 1 } = work.state, shown = text.trim() ? text : SAMPLE, slow = useDeferredValue(shown);
  const [made, setMade] = useState(null);
  const items = useMemo(() => weigh(text.trim() ? slow : SAMPLE, text.trim() ? values : { ...values, from: "text" }, gone), [slow, text, values, gone]);
  const [w, h] = SIZES[values.size], [, paper, inks] = COLORS[values.color], back = paper ?? values.back, colors = inks ?? [values.one];
  const [, family, weight] = FONTS[values.font];
  const key = JSON.stringify([items, values.size, values.shape, values.turn, values.font, seed]);
  useEffect(() => {
    let here = true;
    const id = setTimeout(async () => {
      const font = family.startsWith("var") ? getComputedStyle(document.documentElement).getPropertyValue(family.slice(4, -1)).trim() : family;
      await document.fonts?.load(`${weight} 40px ${font}`).catch(() => {});
      if (here) setMade({ ...(items.length ? layOut(items, { width: w, height: h, font, weight, shape: values.shape, turn: values.turn, seed, ink: canvas }) : { placed: [], left: [] }), font });
    }, 60);
    return () => { here = false; clearTimeout(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const colorOf = (i) => colors[(i * 7 + Math.floor(i / 3)) % colors.length];
  const spot = (p) => `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})${p.turned ? " rotate(-90)" : ""}`;

  const png = async () => {
    const k = 2, c = canvas(w * k, h * k), x = c.getContext("2d");
    x.scale(k, k); x.fillStyle = back; x.fillRect(0, 0, w, h); x.textAlign = "center";
    made.placed.forEach((p, i) => { x.save(); x.translate(p.x, p.y); if (p.turned) x.rotate(-Math.PI / 2); x.font = `${weight} ${p.size}px ${made.font}`; x.fillStyle = colorOf(i); x.fillText(p.word, 0, p.base); x.restore(); });
    return toBlob(c);
  };
  const svg = () => new Blob([`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">\n<rect width="${w}" height="${h}" fill="${escapeHtml(back)}"/>\n<g font-family="${escapeHtml(made.font)}" font-weight="${weight}" text-anchor="middle">\n${made.placed.map((p, i) => `<text transform="${spot(p)}" y="${p.base.toFixed(1)}" font-size="${p.size.toFixed(1)}" fill="${escapeHtml(colorOf(i))}">${escapeHtml(p.word)}</text>`).join("\n")}\n</g>\n</svg>`], { type: "image/svg+xml" });
  const [file, setFile] = useState(null);
  useEffect(() => { let here = true; setFile(null); if (made?.placed.length) png().then((b) => here && setFile(b)).catch(() => {}); return () => { here = false; }; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [made, back, values.one, values.color]);

  const drop = (word) => work.set({ gone: [...gone, word] });
  return (
    <div className="tl-bench tx-cloudy" data-form>
      <div className="tl-panel">
        <div className="tl-in">
          <div className="tl-panel-head"><label htmlFor={`${tool.slug}-in`} className="tl-label">Your words</label><span className="tl-tools">
            <label className="tx-file"><FileUp size={15} aria-hidden />File<input type="file" aria-label="Open a file" accept=".txt,.md,.csv,text/*" onChange={async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; const t = await readText(f); if (t === null) notice.warning(NO_TEXT(f.name)); else work.set({ text: t.slice(0, 1_000_000), gone: [] }); }} /></label>
            {text && <Button variant="subtle" onClick={() => work.set({ text: "", gone: [] })} icon={<X size={15} aria-hidden />}>Clear</Button>}</span></div>
          <textarea id={`${tool.slug}-in`} className="tl-input tl-area" rows={7} value={text} placeholder={values.from === "list" ? "Harbour 12\nBoats 9\nSalt 4" : SAMPLE} onChange={(e) => work.set({ text: e.target.value.slice(0, 1_000_000) })} />
        </div>
        <Fields fields={def.fields} values={values} onChange={(v) => work.set({ values: v })} />
      </div>
      <div className="tl-panel">
        {!text.trim() && <p className="tl-hint">An example, until you write something of your own.</p>}
        {items.length ? (
          <svg className="tx-cloud" viewBox={`0 0 ${w} ${h}`} style={{ background: back }} role="group" aria-label="Word cloud">
            {made && <g fontFamily={made.font} fontWeight={weight} textAnchor="middle">{made.placed.map((p, i) => <text key={p.word} transform={spot(p)} y={p.base} fontSize={p.size} fill={colorOf(i)} onClick={() => drop(p.word)}><title>{`${p.word}: ${many(p.n)}. Click to leave it out.`}</title>{p.word}</text>)}</g>}
          </svg>
        ) : <p className="tl-nothing">{values.from === "list" ? "Write a word and a number on each line." : "There are no words left. Write more, or keep the small words too."}</p>}
        <div className="tl-actions">
          <SaveButton label="PNG" aria-label="Download as PNG" blob={file} name="word-cloud.png" /><SaveButton variant="secondary" label="SVG" aria-label="Download as SVG" blob={made?.placed.length ? svg : null} name="word-cloud.svg" />
          <Button variant="secondary" onClick={() => work.set({ seed: seed + 1 })} icon={<RefreshCw size={16} aria-hidden />}>Arrange again</Button>
          {gone.length > 0 && <Button variant="ghost" onClick={() => work.set({ gone: gone.slice(0, -1) })} icon={<Undo2 size={16} aria-hidden />}>Bring back {gone.at(-1)}</Button>}
        </div>
        <p className="tl-hint">{plural(made?.placed.length ?? 0, "word")}. The larger, the more often. Click a word to leave it out.{made?.left.length ? ` No room for ${made.left.slice(0, 5).join(", ")}${made.left.length > 5 ? " and others" : ""}.` : ""}</p>
      </div>
    </div>
  );
}
export const wordCloud = {
  kind: "page", Page, fields,
  start: { text: "", gone: [], seed: 1, values: Object.fromEntries(fields.map((f) => [f.id, f.default ?? (f.type === "choice" ? f.options[0][0] : false)])) },
  titleOf: (s) => s.text.trim().split("\n")[0],
};
