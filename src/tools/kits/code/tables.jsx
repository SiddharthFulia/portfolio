// Two tables of characters to look at, search and copy from.
import { useMemo, useState } from "react";
import { Button } from "../../../components/ui";
import { CopyButton } from "../../parts/actions";
import Fields from "../../parts/Fields";
import { hexOf, utf8 } from "./common.js";
import { GROUPS, NAME_OF } from "./names.js";
import { NAME_OF as ENTITY } from "./entities.js";
import "./code.css";

const hex = (n, w = 4) => n.toString(16).toUpperCase().padStart(w, "0");
const codes = (c) => {
  const n = c.codePointAt(0);
  return [["Unicode", `U+${hex(n)}`], ["HTML", ENTITY[c] ? `&${ENTITY[c]};` : `&#x${hex(n, 1)};`], ["CSS", `"\\${hex(n)}"`], ["JavaScript", n > 0xffff ? `\\u{${hex(n)}}` : `\\u${hex(n)}`], ["UTF-8", hexOf(utf8(c), " ").toUpperCase()]];
};

// On a phone the panel of the picked sign covers a part of the table. It waits for the first press.
const useIdle = (start) => { const [touched, set] = useState(false); return [start && !touched, () => set(true)]; };

function Grid({ list, picked, pick, label }) {
  return (
    <ul className="cd-grid" aria-label={label}>
      {list.map(([c, name, text, kind]) => <li key={`${c}${name}`}><Button variant="bare" className="cd-cell" data-kind={kind} aria-pressed={picked === c} title={name} aria-label={name} onClick={() => pick(c)}>{text ?? c}</Button></li>)}
    </ul>
  );
}

function Special({ work }) {
  const { q, group, picked } = work.state, [idle, pressed] = useIdle(picked === specialCharacters.start.picked);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = useMemo(() => GROUPS.filter(([g]) => words.length || group === "all" || g === group).map(([g, list]) => [g, words.length ? list.filter(([c, name]) => c === q.trim() || words.every((w) => name.includes(w) || g.toLowerCase().includes(w))) : list]).filter(([, l]) => l.length), [q, group]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="tl-bench" data-form>
      <div className="tl-panel cd-picked" data-idle={idle || undefined}>
        <div className="cd-one" aria-live="polite">
          <b className="cd-one-sign">{picked}</b>
          <div className="min-w-0"><h2 className="text-h3">{NAME_OF.get(picked)}</h2><div className="tl-actions mt-3"><CopyButton text={picked} variant="primary" label="Copy it" /></div></div>
        </div>
        <ul className="tl-rows">{codes(picked).map(([k, v]) => <li key={k}><span>{k}</span><CopyButton text={v} label={v} variant="subtle" className="cd-row-copy" /></li>)}</ul>
      </div>
      <div className="tl-panel">
        <Fields fields={[{ id: "q", label: "Search by name", type: "text", placeholder: "arrow, heart, half, euro", hint: "Press a sign to copy it and to see its codes." }, { id: "group", label: "Group", type: "choice", options: [["all", "All of them"], ...GROUPS.map(([g]) => [g, g])], when: () => !words.length }]} values={work.state} onChange={(v) => work.set(v)} />
        {shown.map(([g, list]) => <section key={g}><h2 className="tl-label mb-2">{g}</h2><Grid label={g} list={list} picked={picked} pick={(c) => { pressed(); work.set({ picked: c }); }} /></section>)}
        {!shown.length && <p className="tl-nothing mx-auto my-8">Nothing has that name. Try one English word, such as star, dash or infinity.</p>}
      </div>
    </div>
  );
}
export const specialCharacters = { kind: "page", start: { q: "", group: "all", picked: "→" }, titleOf: (s) => `${s.picked} ${NAME_OF.get(s.picked) ?? ""}`, Page: Special };

// ── ASCII ──────────────────────────────────────────────────────
const CONTROL = [["NUL", "null, the end of a string in C"], ["SOH", "start of heading"], ["STX", "start of text"], ["ETX", "end of text, sent by Ctrl+C"], ["EOT", "end of transmission, sent by Ctrl+D"], ["ENQ", "enquiry"], ["ACK", "acknowledge"], ["BEL", "bell, \\a"], ["BS", "backspace, \\b"], ["HT", "tab, \\t"], ["LF", "line feed, \\n"], ["VT", "vertical tab, \\v"], ["FF", "form feed, \\f"], ["CR", "carriage return, \\r"], ["SO", "shift out"], ["SI", "shift in"], ["DLE", "data link escape"], ["DC1", "device control 1, XON"], ["DC2", "device control 2"], ["DC3", "device control 3, XOFF"], ["DC4", "device control 4"], ["NAK", "negative acknowledge"], ["SYN", "synchronous idle"], ["ETB", "end of transmission block"], ["CAN", "cancel"], ["EM", "end of medium"], ["SUB", "substitute, Ctrl+Z"], ["ESC", "escape, starts terminal codes"], ["FS", "file separator"], ["GS", "group separator"], ["RS", "record separator"], ["US", "unit separator"]];
const ASCII = Array.from({ length: 128 }, (_, n) => {
  const c = String.fromCharCode(n);
  if (n < 32) return [c, CONTROL[n][1], CONTROL[n][0], "control"];
  if (n === 127) return [c, "delete", "DEL", "control"];
  return [c, NAME_OF.get(c), n === 32 ? "SP" : c, /\d/.test(c) ? "digit" : /[a-z]/i.test(c) ? "letter" : "sign"];
});
function Ascii({ work }) {
  const { q, picked } = work.state, [idle, pressed] = useIdle(picked === asciiTable.start.picked);
  const want = q.trim().toLowerCase();
  const n = picked.charCodeAt(0), [, name, short] = ASCII[n];
  const fits = ([c, long, text]) => { const k = c.charCodeAt(0); return !want || c === q || String(k) === want || k.toString(16).padStart(2, "0") === want.replace(/^0x/, "") || text.toLowerCase() === want || (want.length > 1 && long.includes(want)); };
  const list = ASCII.filter(fits);
  return (
    <div className="tl-bench" data-form>
      <div className="tl-panel cd-picked" data-idle={idle || undefined}>
        <div className="cd-one" aria-live="polite"><b className="cd-one-sign">{short}</b><div><h2 className="text-h3">{name}</h2><p className="tl-hint mt-1">{n < 32 || n === 127 ? "A control character: it does something and shows nothing." : `Number ${n} of 128.`}</p></div></div>
        <ul className="tl-rows">{[["Decimal", String(n)], ["Hex", n.toString(16).toUpperCase().padStart(2, "0")], ["Octal", n.toString(8).padStart(3, "0")], ["Binary", n.toString(2).padStart(7, "0")], ["HTML", `&#${n};`], ...(n < 32 ? [["Key", `Ctrl+${String.fromCharCode(n + 64)}`]] : [])].map(([k, v]) => <li key={k}><span>{k}</span><CopyButton text={v} label={v} variant="subtle" className="cd-row-copy" /></li>)}</ul>
      </div>
      <div className="tl-panel">
        <Fields fields={[{ id: "q", label: "Search", type: "text", placeholder: "A, 65, 0x41, escape", hint: "A character, its number or its name." }]} values={work.state} onChange={(v) => work.set(v)} />
        {list.length ? <Grid label="ASCII" list={list} picked={picked} pick={(c) => { pressed(); work.set({ picked: c }); }} /> : <p className="tl-nothing mx-auto my-8">Not in ASCII. It has 128 characters, the numbers 0 to 127.</p>}
        <p className="cd-key"><span data-kind="control">Control</span><span data-kind="digit">Digits</span><span data-kind="letter">Letters</span><span data-kind="sign">Signs</span></p>
      </div>
    </div>
  );
}
export const asciiTable = { kind: "page", start: { q: "", picked: "A" }, titleOf: (s) => `${s.picked} ${s.picked.charCodeAt(0)}`, Page: Ascii };
