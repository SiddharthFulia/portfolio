// A small page to write and see at once, and code as a picture.
import { useEffect, useMemo, useRef, useState } from "react";
import { CircleStop, Play } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton, SaveButton } from "../../parts/actions";
import Fields from "../../parts/Fields";
import { paintLines } from "../../parts/paint";
import { canvas, toBlob } from "../../parts/pictures";
import { START, frameOf, hasScript, pageOf } from "./playground.js";
import "./code.css";

const PARTS = [["html", "HTML"], ["css", "CSS"], ["js", "JavaScript"]];
const indent = (e, set) => { // Tab writes two spaces while Escape was not pressed before, so nobody is caught in the field
  if (e.key === "Escape") { e.currentTarget.dataset.free = "1"; return; }
  if (e.key !== "Tab" || e.shiftKey || e.currentTarget.dataset.free) return;
  e.preventDefault(); const t = e.currentTarget, at = t.selectionStart; t.setRangeText("  ", at, t.selectionEnd, "end"); set(t.value);
};

const GONE = {
  loop: (line) => ["A loop did not come to an end", `The one in line ${line} ran for three seconds without a pause, so the page was stopped.`],
  stuck: () => ["The page did not answer any more", "A script kept it busy for more than five seconds, so it was stopped."],
  left: () => ["The page left for another address", "Pages stay at their place here, so it was taken away. That address may have been asked once."],
  flood: () => ["The page sent too much at once", "More than 1,000 messages came within a second, so it was stopped."],
  stopped: () => ["Stopped", "Run starts it again from the beginning."],
};
function Playground({ work }) {
  const { part, net, ...text } = work.state, script = text.js + (hasScript(text.html) ? text.html : ""), sample = script === START.js;
  // Scripts run only when they are the sample or somebody asked for them: a loop
  // without an end must not come back with every letter or with a reload.
  const [ran, setRan] = useState(null), [turn, setTurn] = useState(0), [log, setLog] = useState([]), [doc, setDoc] = useState(null), [gone, setGone] = useState(null), frame = useRef(null), beat = useRef(0), loads = useRef(0), no = useRef(0), heard = useRef({ since: 0, n: 0 });
  const run = sample || ran === script, waits = !run && !!script.trim();
  const end = (why, line) => { setGone(GONE[why](line)); setRan(null); }, edit = (v) => { work.set(v); if (!("part" in v)) { setGone(null); setLog([]); } };
  useEffect(() => { const t = setTimeout(() => { loads.current = 0; beat.current = Date.now(); heard.current = { since: 0, n: 0 }; no.current += 1; setDoc({ n: no.current, run, text: frameOf(text, { run, net, no: no.current }) }); }, doc ? 500 : 0); return () => clearTimeout(t); }, [text.html, text.css, text.js, run, net, turn]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const hear = (e) => { const { playground: kind, text: said } = e.data ?? {}; if (!frame.current || typeof kind !== "string") return;
      // The goodbye of a page has no sender any more in Chrome, so it carries its number
      if (kind === "left" ? (e.source !== null && e.source !== frame.current.contentWindow) || said !== String(no.current) : e.source !== frame.current.contentWindow) return;
      // The console in the frame ends after 300 lines, so this many come from a script that writes to us by itself
      const count = heard.current, now = Date.now(); if (count.n > 1000) return; if (now - count.since > 1000) Object.assign(count, { since: now, n: 0 }); if ((count.n += 1) > 1000) { end("flood"); return; }
      beat.current = now; if (kind === "left" || kind === "loop") end(kind, /^\d+( of the HTML)?$/.test(said) ? said : "?"); else if (["log", "warn", "error"].includes(kind) && typeof said === "string") setLog((l) => [...l, [kind, said.slice(0, 4000)]].slice(-300)); };
    window.addEventListener("message", hear); return () => window.removeEventListener("message", hear);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!doc?.run || gone) return undefined; let missed = 0; const t = setInterval(() => { missed = document.hidden || Date.now() - beat.current < 4000 ? 0 : missed + 1; if (missed > 1) end("stuck"); }, 1000); return () => clearInterval(t); }, [doc, gone]); // eslint-disable-line react-hooks/exhaustive-deps
  // A second page in the frame: the first one no longer answers then
  const moved = () => { loads.current += 1; if (loads.current < 2) return; if (!doc.run) { end("left"); return; } const at = Date.now(), from = frame.current; setTimeout(() => { if (frame.current === from && beat.current < at) end("left"); }, 900); };
  const start = () => { setGone(null); setLog([]); setRan(script); setTurn((n) => n + 1); };
  return (
    <div className="tl-bench cd-play">
      <div className="tl-panel">
        <Fields fields={[{ id: "part", label: "Write", type: "choice", options: PARTS }]} values={work.state} onChange={(v) => work.set(v)} />
        <textarea key={part} className="tl-input tl-area cd-editor" aria-label={PARTS.find((p) => p[0] === part)[1]} value={text[part]} spellCheck={false} autoCapitalize="off" autoComplete="off" onChange={(e) => edit({ [part]: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); start(); return; } indent(e, (v) => edit({ [part]: v })); }} />
        <div className="tl-actions mt-4"><Button variant="primary" icon={<Play size={16} aria-hidden />} onClick={start}>Run</Button>{run && !gone && <Button variant="secondary" icon={<CircleStop size={16} aria-hidden />} onClick={() => end("stopped")}>Stop</Button>}<SaveButton blob={() => new Blob([pageOf(text)], { type: "text/html" })} name="page.html" label="Save as a page" variant="secondary" /><CopyButton text={() => pageOf(text)} label="Copy all" variant="ghost" /></div>
        <p className="tl-hint mt-3">HTML and CSS show at once. A script you changed starts with Run or Ctrl+Enter. Tab writes spaces; press Escape first and it leads on to the buttons.</p>
        <Fields className="mt-4" fields={[{ id: "net", label: "Let it load from the internet", type: "switch", hint: "For pictures, fonts and scripts from other addresses. Those servers then see your visit." }]} values={work.state} onChange={edit} />
      </div>
      <div className="tl-panel cd-stage">
        <h2 className="tl-label mb-3">Your page</h2>
        {gone ? <div className="cd-frame cd-gone" role="status"><b>{gone[0]}</b><span>{gone[1]}</span></div> : doc && <iframe key={doc.n} ref={frame} className="cd-frame" title="Your page" sandbox={doc.run ? "allow-scripts allow-forms" : ""} srcDoc={doc.text} onLoad={moved} />}
        <h2 className="tl-label mt-5 mb-2">Console</h2>
        <ul className="cd-console" tabIndex={0} aria-label="Console" aria-live="polite">{log.map(([kind, t], i) => <li key={i} data-kind={kind}>{t}</li>)}{(waits || !log.length) && !gone && <li className="tl-hint">{waits ? "The script waits for Run." : "Nothing said yet."}</li>}</ul>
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
const MOST = 200, WIDEST = 400;
// Cut before it is coloured: a pasted file can be a thousand times longer than what fits in a picture
const drawn = (code) => code.split(/\r\n?|\n/, MOST).map((l) => (l.length > WIDEST ? `${l.slice(0, WIDEST).replace(/[\ud800-\udbff]$/, "")}…` : l).replace(/\t/g, "  ")).join("\n").trimEnd();
export function drawCode(s, scale = 2) {
  const { code, lang, look, back, size, pad, numbers, bar, title } = s, L = LOOKS[look], lines = paintLines(drawn(code), lang);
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
  const s = work.state, box = useRef(null), [size, setSize] = useState(null), [many, long] = useMemo(() => { const l = s.code.split("\n"); return [l.length > MOST, l.slice(0, MOST).some((x) => x.length > WIDEST)]; }, [s.code]), empty = !s.code.trim();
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
        {empty ? <p className="tl-nothing m-auto">Paste some code and it becomes a picture.</p> : <div ref={box} className="cd-shot" />}
        {!empty && size && <p className="tl-hint mt-3">{size[0].toLocaleString("en-US")} × {size[1].toLocaleString("en-US")} pixels{many ? `. Only the first ${MOST} lines are drawn.` : ""}{long ? `${many ? "" : "."} Long lines end after ${WIDEST} letters.` : ""}</p>}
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
