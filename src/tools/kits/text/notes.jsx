// A few notes that stay in the browser.
import { useMemo, useRef, useState } from "react";
import { Plus, Search, Trash2, Undo2 } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton, SaveButton } from "../../parts/actions";
import Fields from "../../parts/Fields";
import { many, plural, words } from "./units";
import "./text.css";

const note = () => ({ id: Math.random().toString(36).slice(2, 10), text: "", at: Date.now() });
const nameOf = (n) => n.text.trim().split("\n")[0].slice(0, 80) || "Empty note";
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const fold = (s) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

function Page({ def, work }) {
  const { notes, now, values } = work.state, [find, setFind] = useState(""), [gone, setGone] = useState(null), box = useRef(null);
  const open = notes.find((n) => n.id === now) ?? notes[0];
  const shown = useMemo(() => { const q = fold(find.trim()); return [...notes].filter((n) => !q || fold(n.text).includes(q)).sort((a, b) => b.at - a.at); }, [notes, find]);
  const write = (text) => work.set((s) => ({ ...s, now: open.id, notes: s.notes.map((n) => (n.id === open.id ? { ...n, text, at: Date.now() } : n)) }));
  const add = () => { const empty = notes.find((n) => !n.text.trim()), n = empty ?? note(); work.set((s) => ({ ...s, now: n.id, notes: empty ? s.notes : [n, ...s.notes] })); setFind(""); setTimeout(() => box.current?.focus(), 30); };
  const remove = () => { setGone(open); work.set((s) => { const rest = s.notes.filter((n) => n.id !== open.id), list = rest.length ? rest : [note()]; return { ...s, notes: list, now: [...list].sort((a, b) => b.at - a.at)[0].id }; }); };
  const n = words(open.text).length;
  return (
    <div className="tx-notes">
      <div className="tl-panel">
        <Button variant="primary" className="w-full !min-h-[48px]" onClick={add} icon={<Plus size={17} aria-hidden />}>New note</Button>
        {notes.length > 1 && <label className="tx-find"><Search size={17} aria-hidden /><input className="tl-input" type="search" value={find} placeholder="Search your notes" aria-label="Search your notes" onChange={(e) => setFind(e.target.value)} /></label>}
        <ul>{shown.map((x) => <li key={x.id}><Button variant="bare" aria-current={x.id === open.id || undefined} onClick={() => work.set({ now: x.id })}><b>{nameOf(x)}</b><span>{x.text ? day.format(x.at) : "Nothing in it yet"}</span></Button></li>)}</ul>
        {!shown.length && <p className="tl-hint">No note has these words.</p>}
        {gone && <Button variant="subtle" onClick={() => { work.set((s) => ({ ...s, notes: [gone, ...s.notes.filter((x) => x.text.trim())], now: gone.id })); setGone(null); }} icon={<Undo2 size={15} aria-hidden />}>Bring the removed note back</Button>}
      </div>
      <div className="tl-panel">
        <textarea ref={box} className="tx-page" data-font={values.font} aria-label="Your note" value={open.text} placeholder="Start writing. The first line is its name." spellCheck onChange={(e) => write(e.target.value)} />
        <Fields fields={def.fields} values={values} onChange={(v) => work.set({ values: v })} />
        <div className="tl-actions">
          <CopyButton text={open.text} /><SaveButton variant="secondary" blob={open.text ? () => new Blob([open.text], { type: "text/plain" }) : null} name={`${nameOf(open).replace(/[\\/:*?"<>|]+/g, " ").trim().slice(0, 40) || "note"}.txt`} />
          {(notes.length > 1 || open.text) && <Button variant="ghost" onClick={remove} icon={<Trash2 size={16} aria-hidden />}>Remove</Button>}
          <span className="tl-hint ml-auto">{plural(n, "word")}, {many([...open.text].length)} characters</span>
        </div>
      </div>
    </div>
  );
}
const first = { id: "first", text: "", at: Date.UTC(2026, 0, 1) };
export const notepad = {
  kind: "page", Page, start: { notes: [first], now: "first", values: { font: "sans" } },
  fields: [{ id: "font", label: "Letters", type: "choice", options: [["sans", "Clear"], ["serif", "Book"], ["mono", "Typewriter"]] }],
  titleOf: (s) => { const l = s.notes.filter((n) => n.text.trim()); return l.length > 1 ? `${nameOf(l[0])} and ${plural(l.length - 1, "more", "more")}` : l.length ? nameOf(l[0]) : ""; },
};
