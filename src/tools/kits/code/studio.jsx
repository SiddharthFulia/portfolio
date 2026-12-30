// A small page to write and see at once, and code as a picture.
import { useEffect, useMemo, useRef, useState } from "react";
import { Play } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton, SaveButton } from "../../parts/actions";
import Fields from "../../parts/Fields";
import { paintLines } from "../../parts/paint";
import { canvas, toBlob } from "../../parts/pictures";
import { START, frameOf, pageOf } from "./playground.js";
import "./code.css";

const PARTS = [["html", "HTML"], ["css", "CSS"], ["js", "JavaScript"]];
const indent = (e, set) => { // Tab writes two spaces while Escape was not pressed before, so nobody is caught in the field
  if (e.key === "Escape") { e.currentTarget.dataset.free = "1"; return; }
  if (e.key !== "Tab" || e.shiftKey || e.currentTarget.dataset.free) return;
  e.preventDefault(); const t = e.currentTarget, at = t.selectionStart; t.setRangeText("  ", at, t.selectionEnd, "end"); set(t.value);
};

function Playground({ work }) {
  const { part, net, ...text } = work.state, sample = text.js === START.js;
  // The script runs only when it is the sample or somebody asked for it: a loop
  // without an end must not come back with every letter or with a reload.
  const [ran, setRan] = useState(null), [turn, setTurn] = useState(0), [log, setLog] = useState([]), [doc, setDoc] = useState(""), frame = useRef(null);
  const asked = ran === text.js, run = sample || asked;
  useEffect(() => { const t = setTimeout(() => { setLog([]); setDoc(frameOf(text, { run, net })); }, doc ? 500 : 0); return () => clearTimeout(t); }, [text.html, text.css, text.js, run, net, turn]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const hear = (e) => { if (!frame.current || e.source !== frame.current.contentWindow || typeof e.data?.playground !== "string") return; setLog((l) => [...l, [e.data.playground, String(e.data.text)]].slice(-100)); }; window.addEventListener("message", hear); return () => window.removeEventListener("message", hear); }, []);
  const start = () => { setRan(text.js); setTurn((n) => n + 1); };
  return (
    <div className="tl-bench cd-play">
      <div className="tl-panel">
        <Fields fields={[{ id: "part", label: "Write", type: "choice", options: PARTS }]} values={work.state} onChange={(v) => work.set(v)} />
        <textarea key={part} className="tl-input tl-area cd-editor" aria-label={PARTS.find((p) => p[0] === part)[1]} value={text[part]} spellCheck={false} autoCapitalize="off" autoComplete="off" onChange={(e) => work.set({ [part]: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); start(); return; } indent(e, (v) => work.set({ [part]: v })); }} />
        <div className="tl-actions mt-4"><Button variant="primary" icon={<Play size={16} aria-hidden />} onClick={start}>Run</Button><SaveButton blob={() => new Blob([pageOf(text)], { type: "text/html" })} name="page.html" label="Save as a page" variant="secondary" /><CopyButton text={() => pageOf(text)} label="Copy all" variant="ghost" /></div>
        <p className="tl-hint mt-3">HTML and CSS show at once. A script you changed starts with Run or Ctrl+Enter.</p>
        <Fields className="mt-4" fields={[{ id: "net", label: "Let it load from the internet", type: "switch", hint: "For pictures, fonts and scripts from other addresses. Those servers then see your visit." }]} values={work.state} onChange={(v) => work.set(v)} />
      </div>
      <div className="tl-panel">
        <h2 className="tl-label mb-3">Your page</h2>
        {doc && <iframe key={turn} ref={frame} className="cd-frame" title="Your page" sandbox="allow-scripts" srcDoc={doc} />}
        <h2 className="tl-label mt-5 mb-2">Console</h2>
        <ul className="cd-console" tabIndex={0} aria-label="Console" aria-live="polite">{log.length ? log.map(([kind, t], i) => <li key={i} data-kind={kind}>{t}</li>) : <li className="tl-hint">{run ? "Nothing said yet." : "The script waits for Run."}</li>}</ul>
      </div>
    </div>
  );
}
export const htmlPlayground = { kind: "page", start: { ...START, part: "html", net: false }, titleOf: (s) => /<(?:h1|title)[^>]*>([^<]+)/i.exec(s.html)?.[1] ?? "Playground", Page: Playground };

// ── Code as a picture ──────────────────────────────────────────
const LANGS = [["js", "JavaScript, TypeScript"], ["jsx", "JSX"], ["python", "Python"], ["html", "HTML"], ["css", "CSS"], ["json", "JSON"], ["sql", "SQL"], ["shell", "Shell"], ["yaml", "YAML"], ["go", "Go"], ["rust", "Rust"], ["php", "PHP"], ["java", "Java, C#"], ["cpp", "C, C++"], ["kotlin", "Kotlin"], ["markdown", "Markdown"], ["", "Plain text"]];
const LOOKS = { // back, text, comment, keyword, string, number, tag, function, sign
  night: ["#15161e", "#e6e6f0", "#7f8299", "#c4a2ff", "#a5dc86", "#ffb977", "#7cc7ff", "#ffd479", "#a9acc4"], paper: ["#fdfbf6", "#2c2a33", "#77727f", "#7b3fc4", "#2f7a35", "#b3500f", "#1a64ad", "#9a6200", "#6b6675"], sea: ["#0f2430", "#dcecf2", "#7795a3", "#6fd3ff", "#9fe3b4", "#ffc48a", "#8fb8ff", "#f2d98d", "#9db8c4"], print: ["#ffffff", "#111111", "#6d6d6d", "#111111", "#444444", "#111111", "#111111", "#111111", "#444444"],
};
const BACKS = { dawn: ["#ffb25e", "#f0567a", "#b04be0"], sea: ["#36c5b0", "#3b7bf0"], leaf: ["#c5e063", "#2fa866"], stone: ["#d8d5cf", "#a9a49c"], none: null };
const AT = { "": 1, c: 2, k: 3, s: 4, d: 4, n: 5, t: 6, a: 7, f: 7, o: 8, r: 3 };
const MOST = 200;
export function drawCode(s, scale = 2) {
  const { code, lang, look, back, size, pad, numbers, bar, title } = s, L = LOOKS[look], lines = paintLines(code.replace(/\r\n?/g, "\n").replace(/\t/g, "  ").replace(/\s+$/, ""), lang).slice(0, MOST);
  const font = (kind) => `${kind === "c" ? "italic " : ""}${look === "print" && kind === "k" ? "700 " : ""}${size}px "Cascadia Code", "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace`;
  const probe = canvas(1, 1).getContext("2d"); probe.font = font("");
  const letter = probe.measureText("0").width, row = Math.round(size * 1.6), gutter = numbers ? letter * (String(lines.length).length + 2) : 0, head = bar ? Math.round(size * 2.6) : 0, inner = Math.round(size * 1.4);
  const width = Math.max(size * 16, ...lines.map((l) => { let w = 0; for (const [kind, t] of l) { probe.font = font(kind); w += probe.measureText(t).width; } return w; })) + gutter + inner * 2, height = lines.length * row + inner * 2 + head - (bar ? inner * 0.5 : 0), W = width + pad * 2, H = height + pad * 2;
  const k = Math.min(scale, 16000 / Math.max(W, H), Math.sqrt(1e8 / (W * H))), c = canvas(W * k, H * k), g = c.getContext("2d"); g.scale(k, k);
  if (BACKS[back]) { const f = g.createLinearGradient(0, 0, W, H); BACKS[back].forEach((x, i, all) => f.addColorStop(i / (all.length - 1), x)); g.fillStyle = f; g.fillRect(0, 0, W, H); }
  g.save(); if (pad > 8) { g.shadowColor = "rgba(15, 10, 30, 0.38)"; g.shadowBlur = Math.min(pad, 40) * k; g.shadowOffsetY = Math.min(pad / 3, 14) * k; } g.fillStyle = L[0]; g.beginPath(); g.roundRect(pad, pad, width, height, Math.min(14, pad || 0)); g.fill(); g.restore();
  if (bar) { ["#ff6b61", "#ffbf3f", "#36c94f"].forEach((x, i) => { g.fillStyle = look === "print" ? L[2] : x; g.beginPath(); g.arc(pad + inner + size * 0.4 + i * size * 1.35, pad + head / 2, size * 0.4, 0, 7); g.fill(); }); if (title.trim()) { g.font = `${size * 0.85}px system-ui, sans-serif`; g.fillStyle = L[2]; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(title.trim(), pad + width / 2, pad + head / 2, width - size * 12); } }
  g.textBaseline = "alphabetic"; let y = pad + (bar ? head + inner * 0.5 : inner) + size * 1.15;
  lines.forEach((l, i) => { let x = pad + inner; if (numbers) { g.font = font(""); g.fillStyle = L[2]; g.textAlign = "right"; g.fillText(String(i + 1), x + gutter - letter * 2, y); x += gutter; } g.textAlign = "left"; for (const [kind, t] of l) { g.font = font(kind); g.fillStyle = L[AT[kind] ?? 1]; g.fillText(t, x, y); x += g.measureText(t).width; } y += row; });
  return c;
}
function Picture({ work }) {
  const s = work.state, box = useRef(null), [size, setSize] = useState(null), many = useMemo(() => s.code.split("\n").length > MOST, [s.code]), empty = !s.code.trim();
  useEffect(() => { if (empty || !box.current) return; const c = drawCode(s, Number(s.scale)); c.setAttribute("role", "img"); c.setAttribute("aria-label", "Your code as a picture"); box.current.replaceChildren(c); setSize([c.width, c.height]); }, [s, empty]);
  const name = `${(s.title.trim() || "code").replace(/[^\w.-]+/g, "-")}.png`;
  return (
    <div className="tl-bench cd-shoot" data-form>
      <div className="tl-panel">
        <Fields fields={[
          { id: "code", label: "Code", type: "area", rows: 9, wide: true }, { id: "lang", label: "Language", type: "choice", options: LANGS }, { id: "title", label: "Name on top", type: "text", placeholder: "tea.js", when: (v) => v.bar },
          { id: "look", label: "Look", type: "choice", options: [["night", "Night"], ["paper", "Paper"], ["sea", "Sea"], ["print", "Print"]], wide: true }, { id: "back", label: "Behind it", type: "choice", options: [["dawn", "Dawn"], ["sea", "Sea"], ["leaf", "Leaf"], ["stone", "Stone"], ["none", "None"]], wide: true },
          { id: "size", label: "Letters", type: "slider", min: 12, max: 28, unit: "px" }, { id: "pad", label: "Room around", type: "slider", min: 0, max: 96, step: 4, unit: "px" }, { id: "bar", label: "Window bar", type: "switch" }, { id: "numbers", label: "Line numbers", type: "switch" }, { id: "scale", label: "Sharpness", type: "choice", options: [["1", "1x"], ["2", "2x"], ["3", "3x"]] },
        ]} values={s} onChange={(v) => work.set(v)} />
      </div>
      <div className="tl-panel">
        {empty ? <p className="tl-nothing m-auto">Paste some code on the left and it becomes a picture.</p> : <div ref={box} className="cd-shot" />}
        {!empty && size && <p className="tl-hint mt-3">{size[0].toLocaleString("en-US")} × {size[1].toLocaleString("en-US")} pixels{many ? `. Only the first ${MOST} lines are drawn.` : ""}</p>}
        {!empty && <div className="tl-actions mt-4"><SavePicture s={s} name={name} /></div>}
      </div>
    </div>
  );
}
function SavePicture({ s, name }) {
  const [blob, setBlob] = useState(null);
  useEffect(() => { let here = true; const t = setTimeout(() => toBlob(drawCode(s, Number(s.scale))).then((b) => here && setBlob(b)), 250); return () => { here = false; clearTimeout(t); }; }, [s]);
  return <SaveButton blob={blob} name={name} label="Download the picture" />;
}
const SAMPLE = "// How long tea needs, in seconds\nconst MINUTES = { green: 2, black: 4, herbal: 8 };\n\nexport function steep(kind, cups = 1) {\n  const minutes = MINUTES[kind] ?? 3;\n  if (cups > 4) return minutes * 60 + 30;\n  return minutes * 60;\n}\n\nconsole.log(`Ready in ${steep(\"green\")} seconds`);";
export const codePicture = { kind: "page", start: { code: SAMPLE, lang: "js", title: "steep.js", look: "night", back: "dawn", size: 18, pad: 48, bar: true, numbers: false, scale: "2" }, titleOf: (s) => s.title || s.code.trim().split("\n")[0], Page: Picture };
