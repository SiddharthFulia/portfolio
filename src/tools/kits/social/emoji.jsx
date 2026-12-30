// Every emoji, found by a word, in every skin tone.
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Delete, Search, X } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton } from "../../parts/actions";
import Pick from "../../parts/Pick";
import { radioKeys } from "../../parts/radioKeys.js";
import { letters } from "../text/units";
import { findEmoji, readEmoji, toned } from "./emojiFind";
import "./social.css";

const TONES = [["", "\u270b", "Yellow"], ["\u{1f3fb}", "\u270b\u{1f3fb}", "Light"], ["\u{1f3fc}", "\u270b\u{1f3fc}", "Medium light"], ["\u{1f3fd}", "\u270b\u{1f3fd}", "Medium"], ["\u{1f3fe}", "\u270b\u{1f3fe}", "Medium dark"], ["\u{1f3ff}", "\u270b\u{1f3ff}", "Dark"]];
const codes = (e) => [...e].map((c) => `U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`).join(" ");

function Page({ work }) {
  const { tray = "", tone = "", recent = [], group = "Faces" } = work.state;
  const [data, setData] = useState(null), [q, setQ] = useState(""), [on, setOn] = useState(null), late = useDeferredValue(q), grid = useRef(null);
  useEffect(() => { let here = true; import("./emojiData").then((m) => here && setData(readEmoji(m.default))); return () => { here = false; }; }, []);
  const shown = useMemo(() => (!data ? [] : late.trim() ? findEmoji(data.all, late).slice(0, 240) : group === "Recent" ? recent.map((e) => data.by.get(e)).filter(Boolean) : data.groups[group] ?? []), [data, late, group, recent]);
  const at = on ?? shown[0], face = (e) => (e.tones && tone ? toned(e.sign, tone) : e.sign);
  const take = (e) => { setOn(e); work.set((s) => ({ ...s, tray: (s.tray ?? "") + face(e), recent: [e.sign, ...(s.recent ?? []).filter((r) => r !== e.sign)].slice(0, 32) })); };
  const move = (e) => {
    const list = [...grid.current.querySelectorAll("button")], i = list.indexOf(document.activeElement), cols = Math.max(1, Math.round(grid.current.clientWidth / list[0].offsetWidth)), d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
    if (d && i >= 0 && list[i + d]) { e.preventDefault(); list[i + d].focus(); }
  };
  const groups = data ? [...(recent.length ? ["Recent"] : []), ...Object.keys(data.groups)] : [];
  return (
    <div className="tl-bench">
      <div className="tl-panel">
        <div className="tx-tray">
          <label className="tl-label" htmlFor="tx-tray">Yours</label>
          <input id="tx-tray" className="tl-input" value={tray} placeholder="Press an emoji, and it lands here" onChange={(e) => work.set({ tray: e.target.value })} />
          <div className="tl-actions"><CopyButton text={tray} variant="primary" /><Button variant="secondary" disabled={!tray} aria-label="Take the last one out" onClick={() => work.set({ tray: letters(tray).slice(0, -1).join("") })} icon={<Delete size={18} aria-hidden />} /><Button variant="subtle" disabled={!tray} onClick={() => work.set({ tray: "" })}>Clear</Button></div>
        </div>
      </div>
      <div className="tl-panel tx-emoji">
        <div className="tx-find"><Search size={18} aria-hidden /><input className="tl-input" aria-label="Find an emoji" type="search" value={q} placeholder="Find one: party, rain, thank you" onChange={(e) => { setQ(e.target.value); setOn(null); }} />{q && <Button variant="subtle" aria-label="Clear the search" onClick={() => setQ("")} icon={<X size={18} aria-hidden />} />}</div>
        <div className="tx-tones" role="radiogroup" aria-label="Skin tone" onKeyDown={radioKeys}>{TONES.map(([t, e, name]) => <Button variant="bare" key={name} role="radio" aria-checked={t === tone} tabIndex={t === tone ? 0 : -1} aria-label={name} title={name} onClick={() => work.set({ tone: t })}>{e}</Button>)}</div>
        {!late.trim() && <Pick label="Kind" options={groups.map((g) => [g, g])} value={group} onChange={(g) => { work.set({ group: g }); setOn(null); }} />}
        <div ref={grid} className="tx-signs" role="group" aria-label={late.trim() ? "What fits" : group} onKeyDown={move}>
          {shown.map((e) => <Button variant="bare" key={e.sign} tabIndex={e === at ? 0 : -1} aria-label={e.name} title={e.name} onClick={() => take(e)} onFocus={() => setOn(e)} onMouseEnter={() => setOn(e)}>{face(e)}</Button>)}
        </div>
        {data && !shown.length && <p className="tl-nothing">Nothing fits &quot;{late}&quot;. Try another word, such as happy, work or sea.</p>}
        {at && <div className="tx-about" aria-live="off"><span aria-hidden>{face(at)}</span><div><b>{at.name}</b><p className="tl-hint">{codes(face(at))}</p><p className="tl-hint">{at.words.slice(0, 8).join(", ")}</p></div></div>}
        <p className="tl-hint">Every device draws them in its own way. Windows shows flags as two letters; on phones they are flags.</p>
      </div>
    </div>
  );
}
export const emojiPicker = { kind: "page", start: { tray: "", tone: "", recent: [], group: "Faces" }, Page, titleOf: (s) => s.tray };
