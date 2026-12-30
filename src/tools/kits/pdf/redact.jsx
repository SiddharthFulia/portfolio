// "Black out": boxes over words, by dragging, tapping or searching. What they
// cover is taken away by blackout.js.
import { useRef, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "../../../components/ui";
import { baseName } from "../../parts/files";
import Note from "../../parts/Note";
import { pagesText, readPdf } from "../../parts/pdf";
import { problem } from "../../problem";
import Board, { itemsFor, useItems } from "./Board";
import { findOn, lettersOf, wordBoxes } from "./find";
import { count } from "./marks";
import { blackOut } from "./blackout";

const KINDS = [["Email addresses", /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu], ["Long numbers", /\+?\d(?:[\s./()-]{0,2}\d){5,}/g]];

/** A field for words, and a button that marks them on every page. */
export function useFinder(file, add) {
  const [word, setWord] = useState(""), [said, say] = useState(null), pages = useRef(new Map()), busy = useRef(false);
  const page = (pdf, i) => { const key = `${file.name}${file.size}${i}`; if (!pages.current.has(key)) pages.current.set(key, lettersOf(pdf, i)); return pages.current.get(key); };
  const find = async (what, name) => {
    if (busy.current || !(what instanceof RegExp || what.trim())) return;
    busy.current = true; say({ text: "Looking through the pages..." });
    const pdf = await readPdf(file);
    try {
      const found = [], empty = [];
      for (let i = 0; i < pdf.numPages; i++) { const p = await page(pdf, i); if (!p.letters.length) empty.push(i); findOn(p, what).forEach((boxes, n) => found.push(...boxes.map((b) => ({ page: i, ...b, group: `${name}${i}-${n}-${Date.now()}` })))); }
      const places = new Set(found.map((f) => f.group)).size, fresh = add(found);
      say({ kind: places ? "ok" : "info", text: `${places ? `Found ${places} ${places === 1 ? "time" : "times"} on ${count(new Set(found.map((f) => f.page)).size)}${fresh ? "" : ", all marked already"}.` : `${name} ${what instanceof RegExp ? "are" : "is"} not in the text.`}${empty.length ? ` ${empty.length === 1 ? "Page" : "Pages"} ${pagesText(empty)} ${empty.length === 1 ? "has" : "have"} no text that can be searched, look at ${empty.length === 1 ? "it" : "them"} yourself.` : ""}` });
    } finally { busy.current = false; pdf.destroy(); }
  };
  return { word, setWord, said, say, find, page };
}
export function Finder({ finder: { word, setWord, said, find }, label, verb, kinds = [] }) {
  return (
    <>
      <form className="pf-find" onSubmit={(e) => { e.preventDefault(); find(word, `"${word.trim()}"`); }}>
        <input className="tl-input" aria-label={label} placeholder={label} value={word} autoComplete="off" autoCapitalize="off" spellCheck={false} onChange={(e) => setWord(e.target.value)} />
        <Button htmlType="submit" variant="secondary" disabled={!word.trim()} icon={<Search size={16} aria-hidden />}>{verb}</Button>
        {kinds.map(([name, what]) => <Button key={name} variant="subtle" onClick={() => find(what, name)}>{name}</Button>)}
      </form>
      {said && <Note kind={said.kind ?? "info"}>{said.text}</Note>}
    </>
  );
}

/** Boxes that are not there yet; two that lie on each other count as one. */
export const freshOnly = (items, found) => found.filter((f) => !items.some((i) => i.page === f.page && Math.abs(i.x - f.x) < 1.5 && Math.abs(i.y - f.y) < 1.5 && Math.abs(i.w - f.w) < 3));
export const wordAt = (page, [x, y]) => wordBoxes(page).filter((w) => x > w.x - 3 && x < w.x + w.w + 3 && y > w.y - 2 && y < w.y + w.h + 2).sort((a, b) => Math.abs(a.y + a.h / 2 - y) - Math.abs(b.y + b.h / 2 - y))[0];

function Stage({ files: [file], values, set }) {
  const it = useItems([file], values, set), now = useRef(null);
  const finder = useFinder(file, (found) => { const fresh = freshOnly(it.items, found); if (fresh.length) it.change((l) => [...l, ...fresh.map((b, i) => ({ ...b, id: `${b.group}-${i}`, kind: "black" }))]); return fresh.length; });
  const make = async ({ page, x, y, w, h, tap, from }) => {
    if (!tap) return w > 3 && h > 3 ? { page, x, y, w, h, kind: "black" } : null;
    const word = wordAt(await finder.page(now.current.pdf, page), from);
    if (!word) finder.say({ text: "There is no text here that can be read, as in a scan. Drag over what has to go." });
    return word ? { page, x: word.x, y: word.y, w: word.w, h: word.h, size: word.size, kind: "black" } : null;
  };
  const pages = [...new Set(it.items.map((i) => i.page))].sort((a, b) => a - b);
  return (
    <Board file={file} it={it} draw="box" stay make={make} onPage={(p) => { now.current = p; }} repeat nameOf={() => "Black box"} hint="Drag over what has to go, or tap a word."
      tools={<Finder finder={finder} label="Words to black out" verb="Black out all" kinds={KINDS} />} render={() => <i className="pf-black" />}
      foot={({ setPage }) => pages.length > 0 && <div className="pf-jump"><span className="tl-hint">{it.items.length} {it.items.length === 1 ? "box" : "boxes"} on</span>{pages.slice(0, 40).map((p) => <Button key={p} variant="subtle" onClick={() => setPage(p)}>Page {p + 1}</Button>)}</div>} />
  );
}

export const redactPdf = {
  kind: "files", saving: false, large: true, accept: ".pdf,application/pdf", title: "Drop a PDF here", verb: "Black it out", Stage,
  note: "What is under a box is removed, not only covered. Pages with a box become pictures.",
  nothing: "Mark something on the page, then press Black it out. The new file appears here.",
  fields: [
    { id: "dpi", label: "Sharpness of these pages", type: "choice", options: [["150", "Screen"], ["200", "Good"], ["300", "Print"]], default: "200", wide: true, hint: "Pages with a box become pictures. Their text can't be marked or searched any more." },
    { id: "all", label: "Make every page a picture", type: "switch", hint: "The safest way. Without it the other pages keep their text." },
  ],
  async run([file], v, { progress, signal }) {
    const boxes = itemsFor(file, v);
    if (!boxes.length) problem("Mark something first: drag over it on the page, or search for a word.");
    const got = await blackOut(file, boxes, { dpi: Number(v.dpi), all: v.all, progress, signal });
    if (!got) return null;
    const hit = [...new Set(boxes.map((b) => b.page))], base = baseName(file.name), plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ");
    // a name that was blacked out may not live on in the name of the file
    const told = got.words.flatMap((w) => plain(w).split(" ")).some((w) => w.length > 3 && plain(base).split(" ").includes(w));
    const file2 = { blob: got.blob, name: told ? "blacked-out.pdf" : `${base}-blacked-out.pdf`, note: `${boxes.length} ${boxes.length === 1 ? "box" : "boxes"} on ${count(hit.length)}. Checked: no text is left on ${hit.length === 1 ? "this page" : "these pages"}${got.extra.length ? `. Page ${pagesText(got.extra)} became a picture too, it has hidden layers or letters that can't be cleaned in another way` : ""}. Notes, bookmarks, attached files and metadata are gone${told ? ". The old name of the file had one of the words in it, so it got a new one" : ""}` };
    if (!got.left.length) return file2;
    const list = got.left.slice(0, 4).map(([w, on]) => `"${w}" on page ${pagesText(on)}`).join(", ");
    return [file2, { note: `Still to be read, because no box is over it: ${list}${got.left.length > 4 ? ` and ${got.left.length - 4} more` : ""}. Search for it and press Black out all if it has to go everywhere.` }];
  },
};
