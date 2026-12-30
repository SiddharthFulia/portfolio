// Where the text comes in on the pages of their own: a file, the clipboard or typing.
import { useEffect, useRef, useState } from "react";
import { ClipboardPaste, PenLine, Sparkles } from "lucide-react";
import { Button } from "../../../components/ui";
import { notice } from "../../../lib/notice";
import DropZone from "../../parts/DropZone";
import Note, { saying } from "../../parts/Note";
import { TextIn } from "../../parts/TextTool";
import { textOfFile } from "./jobs.js";
import "./data.css";

/** work.state.input is the text, work.state.name the name of its file. */
export default function Source({ tool, work, sample, title, accept, paste: pasteLabel = "Paste", input: field, facts, error, help, empty, onNew }) {
  const { input, name } = work.state;
  const [open, setOpen] = useState(false), [wrong, setWrong] = useState(null), [busy, setBusy] = useState(false), [book, setBook] = useState(null);
  const set = (text, file = "", from = null) => { setWrong(null); setBook(from); onNew?.(); work.set({ input: text, name: file }); };
  const take = async (file, want) => {
    setBusy(true);
    try { const { text, ...from } = await textOfFile(file, want); set(text, from.sheets?.length > 1 ? `${file.name}, ${from.sheet}` : file.name, { file, ...from }); } catch (e) { setWrong(e); }
    setBusy(false);
  };
  // a file that was dropped on the page of all tools is handed over as a file
  const first = work.files[0], taker = useRef(take);
  taker.current = take;
  const { setFiles } = work;
  useEffect(() => { if (first) { taker.current(first); setFiles([]); } }, [first, setFiles]);
  const paste = async () => { try { set(await navigator.clipboard.readText()); } catch { setOpen(true); notice.info("The browser did not allow reading the clipboard. Paste into the text field."); } };
  const bad = wrong ?? error;
  return (
    <section className="tl-panel dt-source" aria-label={field.label}>
      <div className="dt-source-row">
        <DropZone small accept={accept} open={([f]) => take(f)} title={busy ? "Opening…" : title} note="" />
        <span className="tl-tools">
          <Button variant="ghost" onClick={paste} icon={<ClipboardPaste size={16} aria-hidden />}>{pasteLabel}</Button>
          <Button variant="ghost" onClick={() => setOpen(!open)} aria-expanded={open} icon={<PenLine size={16} aria-hidden />}>Edit as text</Button>
          {input !== sample && <Button variant="subtle" onClick={() => set(sample)} icon={<Sparkles size={16} aria-hidden />}>Example</Button>}
        </span>
      </div>
      {facts && !bad && <p className="tl-hint">{name ? <b className="text-ink-1">{name}: </b> : input === sample ? "An example: " : ""}{facts}</p>}
      {book?.note && !bad && <Note>{book.note}</Note>}
      {book?.sheets?.length > 1 && <div className="dt-pick" role="group" aria-label="Sheets of the workbook">{book.sheets.map((s) => <Button variant="bare" key={s} aria-pressed={s === book.sheet} disabled={busy} onClick={() => take(book.file, s)}>{s}</Button>)}</div>}
      {open && <TextIn input={field} tool={tool} value={input} onChange={(v) => set(v)} />}
      {bad && <Note kind="error">{saying(bad)}</Note>}
      {bad && help}
      {!bad && !input.trim() && <Note>{empty}</Note>}
    </section>
  );
}
