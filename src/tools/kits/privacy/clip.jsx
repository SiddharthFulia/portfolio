// Shows what is really in the clipboard, and puts only the words back.
import { useEffect, useState } from "react";
import { ClipboardCheck, ClipboardPaste, Eraser } from "lucide-react";
import { Button } from "../../../components/ui";
import { notice } from "../../../lib/notice";
import { sizeOf } from "../../parts/files.js";
import Fields from "../../parts/Fields";
import Note from "../../parts/Note";
import { splitLinks } from "./links.js";
import "./privacy.css";

const FIELDS = [
  { id: "links", label: "Take the tracking out of links", type: "switch" }, { id: "lines", label: "Join broken lines", type: "switch", hint: "For text from a PDF. Empty lines stay." }, { id: "spaces", label: "Take out double and hidden spaces", type: "switch" },
];
const HIDDEN = /[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g;
export function tidy(text, { links, lines, spaces }) {
  let t = text.replace(/\r\n?/g, "\n");
  // joiners inside emojis and in some alphabets belong there
  if (spaces) t = t.replace(HIDDEN, (c, i) => ((c === "\u200d" || c === "\u200c") && /[^\x00-\u024f\s]/.test(t[i - 1] ?? "") ? c : "")).replace(/[\u00a0\u2000-\u200a\u202f\u205f\u3000]/g, " ").replace(/[ \t]{2,}/g, " ").replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
  if (lines) t = t.replace(/(\p{Ll})-\n(?=\p{Ll})/gu, "$1").replace(/([^\n])\n(?!\n|\s*(?:[-*•]|\d+[.)])\s)/g, "$1 ");
  return links ? splitLinks(t).text : t;
}
/** What came along with the words. */
export function look(html) {
  if (!html) return [];
  const out = [], n = (r) => (html.match(r) ?? []).length, say = (k, one, many) => k && out.push(k === 1 ? `1 ${one}` : `${k} ${many ?? `${one}s`}`);
  say(n(/\sstyle=/gi), "piece of formatting", "pieces of formatting"); say(n(/<a\s/gi), "link"); say(n(/<img\s/gi), "picture"); say(n(/<img[^>]+(?:width|height)=["']?[01]["'\s>]/gi), "invisible picture that reports back", "invisible pictures that report back"); say(n(/<!--/g), "hidden comment"); say(n(/\sdata-[\w-]+=/gi), "hidden mark of the program it came from", "hidden marks of the program it came from");
  if (/<meta[^>]+generator|urn:schemas-microsoft-com|docs-internal-guid/i.test(html)) out.push(`the name of the program it came from`);
  return out;
}

function Page({ work }) {
  const { text, html, from, ...values } = work.state;
  const [done, setDone] = useState(false);
  const clean = tidy(text, values), extras = look(html);
  useEffect(() => setDone(false), [clean]);
  const set = (t, h, kinds) => work.set({ text: t, html: h, from: kinds });
  const read = async () => {
    try {
      const got = await navigator.clipboard.read(); let t = "", h = ""; const kinds = [];
      for (const item of got) for (const type of item.types) { const b = await item.getType(type); kinds.push([type, b.size]); if (type === "text/plain") t += await b.text(); if (type === "text/html") h += await b.text(); }
      if (!t && h) t = new DOMParser().parseFromString(h, "text/html").body.textContent;
      if (!t) { notice.info(kinds.length ? "There is no text in the clipboard, only a picture or a file." : "The clipboard is empty."); return; }
      set(t, h, kinds);
    } catch { notice.info("The browser did not allow reading the clipboard. Press Ctrl+V (or ⌘V) in the field."); }
  };
  const paste = (e) => { const d = e.clipboardData, t = d.getData("text/plain"); if (!t) return; e.preventDefault(); set(t, d.getData("text/html"), [...d.types].map((k) => [k, new Blob([d.getData(k)]).size])); };
  const write = async () => { try { await navigator.clipboard.writeText(clean); setDone(true); } catch { notice.error("The browser did not allow copying. Select the text and copy it by hand."); } };
  const empty = async () => { try { await navigator.clipboard.writeText(""); notice.info("The clipboard is empty now."); set("", "", []); } catch { notice.error("The browser did not allow it."); } };
  return (
    <div className="tl-bench" data-form>
      <div className="tl-panel">
        <div className="tl-actions"><Button variant="primary" className="!min-h-[48px]" onClick={read} icon={<ClipboardPaste size={16} aria-hidden />}>Look into the clipboard</Button><Button variant="ghost" className="!min-h-[48px]" onClick={empty} icon={<Eraser size={16} aria-hidden />}>Empty it</Button></div>
        <label className="tl-label mt-5 block" htmlFor="dt-clip">What you copied</label>
        <textarea id="dt-clip" className="tl-input tl-area" rows={9} value={text} onPaste={paste} onChange={(e) => set(e.target.value, "", [])} placeholder="Or paste here." autoComplete="off" spellCheck={false} />
        <Fields className="mt-5" fields={FIELDS} values={values} onChange={(v) => work.set(v)} />
      </div>
      <div className="tl-panel" data-empty={!text || undefined}>
        {!text ? <p className="tl-nothing">Text from a web page or Word brings its formatting, links and hidden marks along. Here you see them, and get only the words back.</p> : (
          <>
            {from.length > 0 && <p className="tl-hint mb-3">{from.map(([k, n]) => `${{ "text/plain": "Words", "text/html": "Formatted copy", "text/rtf": "Copy for Word", "image/png": "Picture" }[k] ?? k}, ${sizeOf(n)}`).join(". ")}.</p>}
            {extras.length > 0 && <Note className="mb-4">Came along without being seen: {extras.join(", ")}.</Note>}
            <h2 className="tl-label mb-2">Only the words</h2>
            <pre className="dt-text !mt-0" tabIndex={0}>{clean}</pre>
            <div className="tl-actions mt-4"><Button variant="primary" className="!min-h-[48px]" onClick={write} icon={<ClipboardCheck size={16} aria-hidden />}>{done ? "In the clipboard now" : "Put it back clean"}</Button></div>
          </>
        )}
      </div>
    </div>
  );
}
export const clipboardCleaner = { kind: "page", start: { text: "", html: "", from: [], links: true, lines: false, spaces: true }, Page };
