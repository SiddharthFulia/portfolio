// Writing Markdown next to its page, and a table that becomes Markdown.
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { AlignCenter, AlignLeft, AlignRight, Bold, Code, FileUp, Heading2, Italic, Link2, List, ListChecks, ListOrdered, Quote, Table2, X, ArrowDown, ArrowUp, ArrowLeft, ArrowRight, Trash2, Plus } from "lucide-react";
import { Button } from "../../../components/ui";
import { notice } from "../../../lib/notice";
import { TextOut } from "../../parts/Answer";
import { NO_TEXT, textFrom } from "../../parts/files";
import { CopyButton, SaveButton } from "../../parts/actions";
import Fields from "../../parts/Fields";
import { many, words } from "./units";
import { markdownToHtmlText, readMarkdown } from "./markdown";
import { SAMPLE, linksGone } from "./mdtools";
import { tableFrom, tableOut } from "./mdtable";
import "./text.css";

// ── Looks of the page ──────────────────────────────────────────
const LOOKS = {
  paper: ["Paper", "body{font:16px/1.65 system-ui,sans-serif;color:#1d1b22;background:#fff}a{color:#0b5fd0}code,pre{background:#f1f0f4}th{background:#f6f5f8}hr,td,th,h1,h2,blockquote{border-color:#dcdae2}blockquote{color:#55515f}"],
  book: ["Book", "body{font:18px/1.7 Georgia,'Times New Roman',serif;color:#2b2419;background:#fbf6ea}a{color:#8a3b12}code,pre{background:#f0e7d3}th{background:#f3ead8}hr,td,th,h1,h2,blockquote{border-color:#ddcfb2}blockquote{color:#6a5a3d;font-style:italic}h1,h2,h3{font-weight:500}"],
  night: ["Night", "body{font:16px/1.65 system-ui,sans-serif;color:#e7e5ee;background:#17161d}a{color:#8ab8ff}code,pre{background:#262430}th{background:#211f29}hr,td,th,h1,h2,blockquote{border-color:#3a3745}blockquote{color:#aeaabb}"],
};
const BASE = "*{box-sizing:border-box}body{margin:0;padding:28px clamp(16px,5vw,40px);overflow-wrap:anywhere}body>:first-child,.here+*{margin-top:0}h1,h2,h3,h4,h5,h6{line-height:1.25;margin:1.6em 0 .6em}h1{font-size:2em}h2{font-size:1.5em}h1,h2{padding-bottom:.3em;border-bottom:1px solid}h3{font-size:1.2em}p,ul,ol,pre,table,blockquote{margin:0 0 1em}li>p{margin-bottom:.4em}img{max-width:100%;height:auto;border-radius:6px}code{font:.88em/1.5 ui-monospace,Consolas,monospace;padding:.15em .35em;border-radius:5px}pre{padding:14px 16px;border-radius:10px;overflow:auto}pre code{padding:0;background:none}table{border-collapse:collapse;display:block;overflow:auto}td,th{border:1px solid;padding:7px 13px}hr{border:0;border-top:2px solid;margin:2em 0}blockquote{margin-left:0;padding-left:16px;border-left:4px solid}li:has(>input){list-style:none}li>input{margin:0 .5em 0 -1.4em}.here{display:block;height:0;scroll-initial-target:nearest}";
const pageOf = (body, look, title = "Preview") => `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width">\n<title>${title.replace(/[<&]/g, "")}</title>\n<style>${BASE.replace(/\.here\{[^}]*\}/, look.here ? "$&" : "")}${look.css}</style>\n</head>\n<body>\n${body}\n</body>\n</html>`;
const SAFE = "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; img-src https: data:; style-src 'unsafe-inline'\"><base target=\"_blank\">";

const LINE = { h: "## ", ul: "- ", ol: "1. ", task: "- [ ] ", quote: "> " };
const BUTTONS = [["b", "Bold", Bold], ["i", "Italic", Italic], ["h", "Heading", Heading2], ["a", "Link", Link2], ["ul", "List", List], ["ol", "Numbered list", ListOrdered], ["task", "List to tick off", ListChecks], ["quote", "Quote", Quote], ["code", "Code", Code], ["table", "Table", Table2]];

/** Puts text where the caret is, so that Ctrl+Z takes it back. */
function put(box, from, to, text, a, b) {
  box.focus();
  box.setSelectionRange(from, to);
  if (!document.execCommand("insertText", false, text)) { box.setRangeText(text, from, to, "end"); box.dispatchEvent(new Event("input", { bubbles: true })); }
  box.setSelectionRange(from + a, from + b);
}
function mark(box, what) {
  const { value: v, selectionStart: s, selectionEnd: e } = box, picked = v.slice(s, e);
  const around = (m, empty) => {
    if (picked && v.slice(s - m.length, s) === m && v.slice(e, e + m.length) === m) { put(box, s - m.length, e + m.length, picked, 0, picked.length); return; }
    const t = picked || empty; put(box, s, e, m + t + m, m.length, m.length + t.length);
  };
  if (what === "b") around("**", "bold");
  else if (what === "i") around("*", "italic");
  else if (what === "code") { if (picked.includes("\n")) put(box, s, e, `\`\`\`\n${picked}\n\`\`\``, 3, 3); else around("`", "code"); }
  else if (what === "a") { const web = /^https?:\/\/\S+$/.test(picked), t = web ? "text" : picked || "text", href = web ? picked : "https://"; put(box, s, e, `[${t}](${href})`, web ? 1 : t.length + 3, web ? 5 : t.length + 3 + href.length); }
  else if (what === "table") { const lead = s && v[s - 1] !== "\n" ? "\n\n" : ""; put(box, s, e, `${lead}| Name | Number |\n| --- | ---: |\n| One | 1 |\n| Two | 2 |\n`, lead.length + 2, lead.length + 6); }
  else {
    const from = v.lastIndexOf("\n", s - 1) + 1, end = v.indexOf("\n", e), to = end < 0 ? v.length : end, all = v.slice(from, to).split("\n"), m = LINE[what];
    const on = all.every((l) => l.startsWith(m)), out = all.map((l, i) => (on ? l.slice(m.length) : (what === "ol" ? `${i + 1}. ` : m) + l.replace(/^(?:#{1,6} |- \[[ x]\] |[-*+] |\d+\. |> )/, ""))).join("\n");
    put(box, from, to, out, out.length, out.length);
  }
}

/** What the preview holds back, and what it fetches. */
function Sleeping({ body, seen }) {
  const real = body.replace(/<code[\s>][\s\S]*?<\/code>/gi, ""), runs = /<(script|iframe|object|embed|form|meta|link|base)\b|<[^>]+\son\w+\s*=|(href|src|action)\s*=\s*["']?\s*(javascript|vbscript):/i.test(real), web = /<img[^>]+src\s*=\s*["']?https:/i.test(real);
  if (!runs && !web && !seen.links) return null;
  return <p className="tl-hint" role="status">{seen.links > 0 && `${linksGone(seen)} `}{runs && "Your text brings scripts or forms along. They sleep in this preview, and wake up in the page you download or paste. "}{web && "Its pictures come from their own addresses, and those see that somebody fetches them."}</p>;
}

// Chrome can open a page at a place by itself. Elsewhere the page gets an address of its own, and the place is its end.
const AT_ONCE = typeof CSS !== "undefined" && CSS.supports("scroll-initial-target: nearest"), HERE = "tx:here";
function Sheet({ html, onLoad, ...rest }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    if (AT_ONCE || !html) return undefined;
    const url = URL.createObjectURL(new Blob([html.replace('<i class="here">', `<i class="here" id="${HERE}" style="scroll-margin-top:45vh">`)], { type: "text/html;charset=utf-8" }));
    setSrc(`${url}#${HERE}`);
    return () => URL.revokeObjectURL(url);
  }, [html]);
  return <iframe title="Preview of your Markdown" sandbox="" {...(AT_ONCE ? { srcDoc: html, onLoad } : src ? { src, onLoad } : { src: "about:blank" })} {...rest} />;
}

// Two frames: the new page is loaded behind the old one, so that nothing flickers. `want` is the page
// that should be seen. One that is behind already, after Ctrl+Z for example, loads no second time and
// comes to the front by itself; one that is loaded too late stays behind.
const FRAMES = { pages: ["", ""], ready: [false, false], front: 0, want: "" };
const wish = (html) => (s) => {
  const back = 1 - s.front, one = (list, v) => list.map((x, i) => (i === back ? v : x));
  if (s.pages[s.front] === html) return { ...s, want: html };
  if (s.pages[back] === html) return { ...s, want: html, front: s.ready[back] ? back : s.front };
  return { ...s, want: html, pages: one(s.pages, html), ready: one(s.ready, false) };
};
const loaded = (at) => (s) => (s.pages[at] ? { ...s, ready: s.ready.map((x, i) => x || i === at), front: s.pages[at] === s.want ? at : s.front } : s);

function Preview({ def, tool, work }) {
  // `look` stood beside the text in work saved before
  const { text = "", values, look = values?.look ?? "paper" } = work.state, box = useRef(null), file = useRef(null);
  const [caret, setCaret] = useState(0), shown = text || SAMPLE, slow = useDeferredValue(shown);
  const [{ pages, front }, setFrames] = useState(FRAMES);
  const [body, seen] = useMemo(() => { const said = {}; return [markdownToHtmlText(slow, { ids: true, seen: said }), said]; }, [slow]);
  useEffect(() => {
    const id = setTimeout(() => {
      const at = text ? Math.max(0, readMarkdown(slow.slice(0, caret)).kids.length - 1) : 0;
      const html = pageOf(markdownToHtmlText(slow, { ids: true, at }), { css: LOOKS[look][1], here: true }).replace("<head>", `<head>${SAFE}`);
      setFrames(wish(html));
    }, 120);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slow, look]);
  const type = (v, at) => { setCaret(at ?? v.length); work.set({ text: v }); };
  const keys = (e) => { const k = (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && { b: "b", i: "i", k: "a" }[e.key.toLowerCase()]; if (k) { e.preventDefault(); mark(box.current, k); } };
  const title = readMarkdown(shown).kids.find((b) => b.t === "h")?.text ?? "Document";
  return (
    <div className="tl-bench" data-two>
      <div className="tl-panel">
        <div className="tl-in">
          <div className="tl-panel-head">
            <label htmlFor={`${tool.slug}-in`} className="tl-label">Your Markdown</label>
            <span className="tl-tools">
              <Button variant="subtle" icon={<FileUp size={15} aria-hidden />} aria-label="Open a file" onClick={() => file.current.click()}>File</Button>
              {text && <Button variant="subtle" icon={<X size={15} aria-hidden />} onClick={() => type("")}>Clear</Button>}
            </span>
          </div>
          <div className="tx-marks" role="toolbar" aria-label="Marks">{BUTTONS.map(([k, name, Icon]) => <Button variant="bare" key={k} title={name} aria-label={name} onMouseDown={(e) => e.preventDefault()} onClick={() => mark(box.current, k)}><Icon size={18} aria-hidden /></Button>)}</div>
          <textarea ref={box} id={`${tool.slug}-in`} className="tl-input tl-area tx-write" data-mono value={text} placeholder={SAMPLE} spellCheck onKeyDown={keys} onChange={(e) => type(e.target.value, e.target.selectionStart)} />
          <input ref={file} type="file" hidden accept=".md,.markdown,.txt,text/*" onChange={async (e) => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; const t = await textFrom(f); if (!t) notice.warning(NO_TEXT(f.name)); else type(t.text.slice(0, 2_000_000), 0); }} />
        </div>
        <p className="tl-hint">{text ? `${many(words(text).length)} words` : "The page on the other side is an example, until you write."}</p>
      </div>
      <div className="tl-panel">
        <Fields fields={def.fields} values={{ look }} onChange={(v) => work.set({ values: v, look: undefined })} />
        <div className="tx-sheet">
          {pages.map((html, i) => <Sheet key={i} html={html} data-front={i === front || undefined} aria-hidden={i !== front} tabIndex={i === front ? 0 : -1} onLoad={() => setFrames(loaded(i))} />)}
        </div>
        {text && <Sleeping body={body} seen={seen} />}
        <div className="tl-actions">
          <CopyButton variant="primary" text={body} label="Copy HTML" />
          <SaveButton variant="secondary" label="Page" aria-label="Download as a page" name="page.html" blob={() => new Blob([pageOf(body, { css: LOOKS[look][1] }, title)], { type: "text/html" })} />
          <SaveButton variant="ghost" label="Markdown" aria-label="Download as Markdown" name="text.md" blob={() => new Blob([shown], { type: "text/markdown" })} />
        </div>
      </div>
    </div>
  );
}
export const markdownPreview = {
  kind: "page", Page: Preview, start: { text: "" },
  titleOf: (s) => s.text.replace(/^[#>\s*-]+/, "").split("\n")[0],
  fields: [{ id: "look", label: "Look", type: "choice", options: Object.entries(LOOKS).map(([k, [name]]) => [k, name]) }],
};

// ── A table ────────────────────────────────────────────────────
const START = { cells: [["Fruit", "Price", "In season"], ["Apples", "1.20", "Autumn"], ["Cherries", "4.80", "Summer"], ["Oranges", "2.10", "Winter"]], align: ["", "right", ""] };
const SIDES = [["", "left", AlignLeft], ["center", "middle", AlignCenter], ["right", "right", AlignRight]];
const MOST = [200, 20];
const Tool = ({ name, icon: Icon, off, run }) => <Button variant="bare" title={name} aria-label={name} disabled={off} onClick={run}><Icon size={18} aria-hidden /></Button>;
function Grid({ work }) {
  const { cells, align } = work.state, [at, setAt] = useState([0, 0]), [old, setOld] = useState(""), [said, setSaid] = useState("");
  const r = Math.min(at[0], cells.length - 1), c = Math.min(at[1], cells[0].length - 1), wide = cells[0].length;
  const set = (next, a = align) => work.set({ cells: next, align: a });
  const write = (y, x, v) => set(cells.map((row, i) => (i === y ? row.map((old, k) => (k === x ? v : old)) : row)));
  // What was copied from a spreadsheet fills the cells from here on
  const paste = (e, y, x) => {
    const t = e.clipboardData.getData("text/plain").replace(/\r\n?/g, "\n").replace(/\n$/, "");
    if (!/[\t\n]/.test(t)) return;
    e.preventDefault();
    const add = tableFrom(t), h = Math.min(MOST[0], Math.max(cells.length, y + add.cells.length)), w = Math.min(MOST[1], Math.max(wide, x + add.cells[0].length));
    set(Array.from({ length: h }, (_, i) => Array.from({ length: w }, (_, k) => add.cells[i - y]?.[k - x] ?? cells[i]?.[k] ?? "")), Array.from({ length: w }, (_, k) => align[k] ?? ""));
  };
  const move = (list, i, by) => { const n = [...list], [x] = n.splice(i, 1); n.splice(i + by, 0, x); return n; };
  const go = (e, y, x) => {
    const to = { ArrowUp: [y - 1, x], ArrowDown: [y + 1, x], Enter: [y + 1, x] }[e.key];
    if (!to || e.nativeEvent.isComposing) return;
    e.preventDefault();
    if (e.key === "Enter" && y === cells.length - 1 && cells.length < MOST[0]) set([...cells, Array(wide).fill("")]);
    const box = e.currentTarget.closest("table");
    setTimeout(() => box.querySelector(`[data-at="${to[0]}-${to[1]}"]`)?.focus());
  };
  const read = () => { const t = tableFrom(old); if (!old.trim() || !t.cells.length) { setSaid("Paste a table first: Markdown, CSV, or cells from a spreadsheet."); return; } setSaid(t.cells.length > MOST[0] || t.cells[0].length > MOST[1] ? "The table was cut at 200 rows and 20 columns." : ""); set(t.cells.slice(0, MOST[0]).map((x) => x.slice(0, MOST[1])), t.align.slice(0, MOST[1])); setOld(""); };
  const out = tableOut(cells, align);
  return (
    <div className="tl-bench">
      <div className="tl-panel">
        <div className="tx-grid" role="region" aria-label="Your table">
          <table><tbody>
            {cells.map((row, y) => <tr key={y}>{row.map((v, x) => { const Tag = y ? "td" : "th"; return <Tag key={x}><input data-at={`${y}-${x}`} value={v} style={{ textAlign: align[x] || "left" }} aria-label={`${y ? `Row ${y}` : "Heading"}, column ${x + 1}`} data-on={(y === r && x === c) || undefined} onFocus={() => setAt([y, x])} onChange={(e) => write(y, x, e.target.value)} onPaste={(e) => paste(e, y, x)} onKeyDown={(e) => go(e, y, x)} /></Tag>; })}</tr>)}
          </tbody></table>
        </div>
        <div className="tx-tools">
          <div role="group" aria-label={`Row ${r || "of headings"}`}>
            <span>{r ? `Row ${r}` : "Headings"}</span>
            <Tool name="Row up" icon={ArrowUp} off={!r} run={() => { set(move(cells, r, -1)); setAt([r - 1, c]); }} /><Tool name="Row down" icon={ArrowDown} off={r >= cells.length - 1} run={() => { set(move(cells, r, 1)); setAt([r + 1, c]); }} /><Tool name="Remove the row" icon={Trash2} off={cells.length < 2} run={() => set(cells.filter((_, i) => i !== r))} />
          </div>
          <div role="group" aria-label={`Column ${c + 1}`}>
            <span>Column {c + 1}</span>
            {SIDES.map(([v, name, Icon]) => <Button variant="bare" key={name} title={`Text on the ${name}`} aria-label={`Text on the ${name}`} aria-pressed={align[c] === v} onClick={() => set(cells, align.map((a, i) => (i === c ? v : a)))}><Icon size={18} aria-hidden /></Button>)}
            <Tool name="Column to the left" icon={ArrowLeft} off={!c} run={() => { set(cells.map((x) => move(x, c, -1)), move(align, c, -1)); setAt([r, c - 1]); }} /><Tool name="Column to the right" icon={ArrowRight} off={c >= wide - 1} run={() => { set(cells.map((x) => move(x, c, 1)), move(align, c, 1)); setAt([r, c + 1]); }} /><Tool name="Remove the column" icon={Trash2} off={wide < 2} run={() => set(cells.map((x) => x.filter((_, i) => i !== c)), align.filter((_, i) => i !== c))} />
          </div>
          <div className="tl-actions">
            <Button variant="secondary" icon={<Plus size={16} aria-hidden />} disabled={cells.length >= MOST[0]} onClick={() => set([...cells.slice(0, r + 1), Array(wide).fill(""), ...cells.slice(r + 1)])}>Row</Button>
            <Button variant="secondary" icon={<Plus size={16} aria-hidden />} disabled={wide >= MOST[1]} onClick={() => set(cells.map((x) => [...x.slice(0, c + 1), "", ...x.slice(c + 1)]), [...align.slice(0, c + 1), "", ...align.slice(c + 1)])}>Column</Button>
          </div>
        </div>
        <p className="tl-hint">Copy cells in a spreadsheet and paste them into any cell here. Enter goes to the next row.</p>
      </div>
      <div className="tl-bench !mt-0" data-two>
        <div className="tl-panel"><TextOut text={out} label="Markdown" file="table.md" type="text/markdown" mono whole /></div>
        <div className="tl-panel">
          <div className="tl-in">
            <div className="tl-panel-head"><label htmlFor="tx-old" className="tl-label">Bring a table along</label></div>
            <textarea id="tx-old" className="tl-input tl-area tl-in-text" data-mono value={old} placeholder={"Name;Age\nAnna;31"} onChange={(e) => { setOld(e.target.value); setSaid(""); }} />
          </div>
          {said && <p className="tl-note" data-kind="error" role="alert">{said}</p>}
          <div className="tl-actions"><Button variant="secondary" onClick={read}>Put it into the table</Button></div>
        </div>
      </div>
    </div>
  );
}
export const markdownTable = { kind: "page", Page: Grid, start: START, titleOf: (s) => s.cells[0].filter(Boolean).join(", ") };
