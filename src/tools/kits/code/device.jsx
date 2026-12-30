// Rights of a file to switch on and off, and what a key says when it is pressed.
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Keyboard, Minus } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton } from "../../parts/actions";
import { TextOut } from "../../parts/Answer";
import Fields from "../../parts/Fields";
import Note, { saying } from "../../parts/Note";
import { shellQuote } from "./shell.js";
import { EXTRA, WELL, WHAT, WHO, letters, octal, readMode, sayMode, symbolic, umaskFor, warnMode } from "./modes.js";
import "./code.css";

function Modes({ work }) {
  const { mode, typed, kind, path, deep } = work.state, dir = kind === "dir", n = parseInt(mode, 8);
  const wrong = useMemo(() => { try { if (typed) readMode(typed, n); return null; } catch (e) { return saying(e); } }, [typed]); // eslint-disable-line react-hooks/exhaustive-deps
  const put = (x) => work.set({ mode: octal(x), typed: "" });
  const type = (t) => { let next = mode; try { next = octal(readMode(t, n)); } catch { /* shown under the field */ } work.set({ typed: t, mode: next }); };
  const name = path.trim() || (dir ? "folder" : "file"), warn = warnMode(n, dir), mask = umaskFor(n, dir);
  return (
    <div className="grid gap-4">
      <div className="tl-panel">
        <Fields fields={[{ id: "kind", label: "It is", type: "choice", options: [["file", "A file"], ["dir", "A folder"]] }, { id: "typed", label: "Type it instead", type: "text", placeholder: "755, rwxr-xr-x or u+x", hint: "A change such as go-w is made to what is set below." }]} values={work.state} onChange={(v) => ("typed" in v && v.typed !== typed ? type(v.typed) : work.set(v))} />
        {wrong && <Note kind="error" className="mt-3">{wrong}</Note>}
        <div className="cd-modes" role="group" aria-label="Rights">
          <span aria-hidden />{WHAT.map(([k, w]) => <b key={k}>{k === "x" && dir ? "Go in" : w}</b>)}<b>Digit</b>
          {WHO.map(([w, who], i) => { const sh = 6 - 3 * i; return (
            <div key={w} className="contents">
              <span>{who}</span>
              {WHAT.map(([k, what, v]) => { const on = !!((n >> sh) & v); return <Button key={k} variant="bare" className="cd-mode" aria-pressed={on} aria-label={`${who}: ${k === "x" && dir ? "go in" : what.toLowerCase()}`} onClick={() => put(n ^ (v << sh))}>{on ? <Check size={20} aria-hidden /> : <Minus size={18} aria-hidden />}<i aria-hidden>{k}</i></Button>; })}
              <strong>{(n >> sh) & 7}</strong>
            </div>
          ); })}
        </div>
        <ul className="cd-presets" aria-label="Special rights">{EXTRA.map(([bit, w, about]) => <li key={w}><Button variant="ghost" title={about} aria-pressed={!!(n & bit)} onClick={() => put(n ^ bit)}>{w}</Button></li>)}</ul>
      </div>
      <div className="tl-bench" data-form>
        <div className="tl-panel" aria-live="polite">
          <p className="cd-exact cd-modes-big">{octal(n)}</p>
          <p className="cd-token">{dir ? "d" : "-"}{letters(n)}</p>
          <ul className="tl-rows">{sayMode(n, dir).map(([who, can]) => <li key={who}><span>{who} may</span><b>{can}</b></li>)}{[["In letters", symbolic(n)], ...(mask ? [[`umask for new ${dir ? "folders" : "files"}`, mask]] : [])].map(([k, v]) => <li key={k}><span>{k}</span><CopyButton text={v} label={v} variant="subtle" className="cd-row-copy" /></li>)}</ul>
          {warn && <Note className="mt-4">{warn}</Note>}
        </div>
        <div className="tl-panel">
          <Fields fields={[{ id: "path", label: "Name", type: "text", placeholder: dir ? "/srv/shop" : "deploy.sh" }, { id: "deep", label: "With everything in it", type: "switch", when: () => dir }]} values={work.state} onChange={(v) => work.set(v)} />
          <div className="mt-4"><TextOut label="Command" lang="shell" file="chmod.sh" text={dir && deep ? `find ${shellQuote(name)} -type d -exec chmod ${octal(n)} {} +\nfind ${shellQuote(name)} -type f -exec chmod ${octal(n & 0o666)} {} +\n` : `chmod ${octal(n)} ${shellQuote(name)}\n`} /></div>
          {dir && deep && <p className="tl-hint mt-3">Two commands, since files do not need the x that folders need.</p>}
          <h2 className="tl-label mt-6">Often used</h2>
          <ul className="cd-well">{WELL.map(([m, w, about]) => <li key={m}><Button variant="bare" aria-pressed={octal(n) === m} onClick={() => put(parseInt(m, 8))}><b>{m}</b><span>{w}<small>{about}</small></span></Button></li>)}</ul>
        </div>
      </div>
    </div>
  );
}
export const chmodCalculator = { kind: "page", start: { mode: "755", typed: "", kind: "file", path: "", deep: false }, titleOf: (s) => `${s.mode} ${s.path}`, Page: Modes };

// ── Keys ───────────────────────────────────────────────────────
const PLACE = ["Only one of them", "Left", "Right", "Number pad"], MODS = [["ctrlKey", "Ctrl"], ["altKey", "Alt"], ["shiftKey", "Shift"], ["metaKey", "Cmd or Windows"]];
const nameOf = (k) => (k === " " ? "Space" : k);
function Keys() {
  const [now, setNow] = useState(null), [list, setList] = useState([]), [down, setDown] = useState(false), area = useRef(null);
  const take = (e, prevent) => {
    if (prevent && !["Tab", "Escape"].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    const one = { key: e.key, code: e.code, which: e.keyCode, place: e.location, mods: MODS.filter(([m]) => e[m]).map(([, w]) => w), raw: MODS.filter(([m]) => e[m]).map(([m]) => m) };
    setNow(one); setDown(true); setList((l) => [one, ...l].slice(0, 12));
  };
  useEffect(() => {
    // Ctrl+K and the like stay in the field: the site itself has shortcuts too.
    // Keys count wherever the focus is, but only on the field itself are they kept from the browser
    const key = (e) => { if (area.current?.contains(e.target)) return; if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName ?? "") || e.target.isContentEditable) return; take(e, false); }, up = () => setDown(false);
    window.addEventListener("keydown", key); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("keyup", up); };
  }, []);
  const mods = now?.raw.filter((m) => !now.key.startsWith({ ctrlKey: "Control", altKey: "Alt", shiftKey: "Shift", metaKey: "Meta" }[m])) ?? [];
  const code = now && `window.addEventListener("keydown", (event) => {\n  if (${[...mods.filter((m) => m !== "shiftKey" || now.key.length > 1).map((m) => `event.${m}`), `event.key === ${JSON.stringify(now.key)}`].join(" && ")}) {\n    event.preventDefault();\n    // your code\n  }\n});\n`;
  return (
    <div className="grid gap-4">
      <label ref={area} className="tl-panel cd-keyboard" data-down={down || undefined}>
        <Keyboard size={30} aria-hidden />
        <b aria-live="polite">{now ? nameOf(now.key) : "Press any key"}</b>
        <span>{now ? [...now.mods.filter((m) => !now.key.startsWith(m.split(" ")[0])), nameOf(now.key)].join(" + ") : "Click here first, then the browser keeps its hands off most shortcuts. On a phone this opens the keyboard."}</span>
        <input className="tl-input" aria-label="Press keys here" value="" autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="Press keys here" onChange={() => {}} onKeyDown={(e) => { if (!["Tab", "Escape"].includes(e.key)) e.nativeEvent.stopPropagation(); take(e.nativeEvent, true); }} />
      </label>
      {now && (
        <div className="tl-bench" data-form>
          <div className="tl-panel">
            <ul className="tl-rows">{[["event.key, what it writes", now.key === "Unidentified" ? "Unidentified" : now.key === " " ? '" "' : now.key], ["event.code, where it lies", now.code || "Not told by this keyboard"], ["event.keyCode, the old way", String(now.which)], ["event.location", `${now.place}, ${PLACE[now.place] ?? ""}`]].map(([k, v]) => <li key={k}><span>{k}</span><CopyButton text={v} label={v} variant="subtle" className="cd-row-copy" /></li>)}</ul>
            <p className="tl-hint mt-3">Use key for what somebody writes, and code for games: W A S D stay at their place on every keyboard.</p>
          </div>
          <div className="tl-panel">
            <TextOut label="Listen for it" lang="js" file="keys.js" text={code} />
            <h2 className="tl-label mt-6">The last ones</h2>
            <ul className="cd-keys">{list.map((k, i) => <li key={list.length - i}><kbd>{nameOf(k.key)}</kbd></li>)}</ul>
          </div>
        </div>
      )}
    </div>
  );
}
export const keyboardCodes = { kind: "page", start: {}, titleOf: () => "", Page: Keys };
