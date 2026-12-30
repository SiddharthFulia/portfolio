// Rights of a file to switch on and off, and what a key says when it is pressed.
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Minus } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton } from "../../parts/actions";
import { TextOut } from "../../parts/Answer";
import Fields from "../../parts/Fields";
import Note, { saying } from "../../parts/Note";
import { ALL, ROWS, keyOf, modifierOf } from "./keys.js";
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
const PLACE = ["only one", "left", "right", "number pad"], MODS = [["ctrlKey", "Ctrl"], ["altKey", "Alt"], ["shiftKey", "Shift"], ["metaKey", "Cmd or Windows"]];
const nameOf = (k) => (k === " " ? "Space" : k);
/** The drawn keyboard. The real one does the same, so the drawn keys are no stops for Tab. */
function Board({ down, tried, faces, held, onTap }) {
  return (
    <div className="cd-board" role="group" aria-label="A keyboard to touch" tabIndex={-1}>
      <div>
        {ROWS.map((row, i) => (
          <p key={i}>
            {row.map(([code, face, wide, , shifted]) => { const own = modifierOf(code), name = faces[code] ?? face; return (
              <Button variant="bare" key={code} tabIndex={-1} style={{ "--w": wide }} data-down={down.has(code) || held.includes(own) || undefined} data-tried={tried.has(code) || undefined} data-small={name.length > 1 || undefined} aria-label={`${name}${code.endsWith("Right") && own ? ", right" : ""}`} aria-pressed={own ? held.includes(own) : undefined} onClick={() => onTap(code)}>
                {shifted && !faces[code] && <small aria-hidden>{shifted}</small>}<span>{name}</span>
              </Button>
            ); })}
          </p>
        ))}
      </div>
    </div>
  );
}
function Keys() {
  const [now, setNow] = useState(null), [list, setList] = useState([]), [down, setDown] = useState(() => new Set()), [tried, setTried] = useState(() => new Set()), [faces, setFaces] = useState({}), [held, setHeld] = useState([]), area = useRef(null);
  const show = (one) => { setNow(one); setTried((s) => new Set(s).add(one.code)); setList((l) => [one, ...l].slice(0, 12)); };
  const take = (e, prevent) => {
    if (prevent && !["Tab", "Escape"].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    setDown((s) => new Set(s).add(e.code)); setHeld([]);
    // Another layout shows itself: the key that a US keyboard calls Y may write a z
    if (/^[^\s]$/u.test(e.key) && !e.shiftKey && !e.altKey && !e.getModifierState?.("CapsLock") && ALL.some((k) => k[0] === e.code) && keyOf(e.code).key !== e.key) setFaces((f) => ({ ...f, [e.code]: e.key.toUpperCase().length === 1 ? e.key.toUpperCase() : e.key }));
    show({ key: e.key, code: e.code, which: e.keyCode, place: e.location, raw: MODS.filter(([m]) => e[m]).map(([m]) => m) });
  };
  const tap = (code) => {
    const own = modifierOf(code), raw = own ? (held.includes(own) ? held.filter((m) => m !== own) : [...held, own]) : held;
    if (own) { setHeld(raw); if (!raw.includes(own)) return; } else setHeld([]);
    const one = keyOf(code, raw); show({ ...one, key: faces[code] && one.key.length === 1 && code.startsWith("Key") ? (raw.includes("shiftKey") ? faces[code] : faces[code].toLowerCase()) : one.key, raw, drawn: true });
  };
  useEffect(() => {
    // Ctrl+K and the like stay in the field: the site itself has shortcuts too.
    // Keys count wherever the focus is, but only on the field itself are they kept from the browser
    const key = (e) => { if (area.current?.contains(e.target)) return; if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName ?? "") || e.target.isContentEditable) return; take(e, false); };
    const up = (e) => setDown((s) => { const n = new Set(s); n.delete(e.code); if (e.key === "Meta") n.clear(); return n; }), away = () => setDown(new Set()); // macOS keeps the end of Cmd+K to itself
    window.addEventListener("keydown", key); window.addEventListener("keyup", up); window.addEventListener("blur", away);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("keyup", up); window.removeEventListener("blur", away); };
  }, []);
  const mods = now?.raw.filter((m) => !now.key.startsWith({ ctrlKey: "Control", altKey: "Alt", shiftKey: "Shift", metaKey: "Meta" }[m])) ?? [], blind = now?.which === 229 || now?.key === "Unidentified", count = ALL.filter((k) => tried.has(k[0])).length;
  const code = now && `window.addEventListener("keydown", (event) => {\n  if (${[...mods.filter((m) => m !== "shiftKey" || now.key.length > 1).map((m) => `event.${m}`), `event.key === ${JSON.stringify(now.key)}`].join(" && ")}) {\n    event.preventDefault();\n    // your code\n  }\n});\n`;
  return (
    <div className="grid gap-4">
      <div className="tl-panel cd-keyboard" data-down={down.size > 0 || undefined}>
        <label ref={area}>
          <b aria-live="polite">{now ? nameOf(now.key) : "Press any key"}</b>
          <span>{now ? [...mods.map((m) => MODS.find(([x]) => x === m)[1]), nameOf(now.key)].join(" + ") : "Or touch one below. After a click here the browser keeps its hands off most shortcuts."}</span>
          <input className="tl-input" aria-label="Press keys here" value="" autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="Press keys here" onChange={() => {}} onKeyDown={(e) => { if (!["Tab", "Escape"].includes(e.key)) e.nativeEvent.stopPropagation(); take(e.nativeEvent, true); }} />
        </label>
        <Board down={down} tried={tried} faces={faces} held={held} onTap={tap} />
        <p className="tl-hint" aria-live="off">{count ? `${count} of ${ALL.length} keys tried.` : "Keys you have tried stay marked, so you find one that does not work."}</p>
      </div>
      {now && (
        <div className="tl-bench" data-form>
          <div className="tl-panel">
            <ul className="tl-rows">{[["event.key, what it writes", now.key === "Unidentified" ? "Unidentified" : now.key === " " ? '" "' : now.key], ["event.code, where it lies", now.code || "Not told by this keyboard"], ["event.keyCode, the old way", String(now.which)], ["event.location", `${now.place}, ${PLACE[now.place] ?? ""}`]].map(([k, v]) => <li key={k}><span>{k}</span><CopyButton text={v} label={v} variant="subtle" className="cd-row-copy" /></li>)}</ul>
            <p className="tl-hint mt-3">{blind ? "The keyboard of a phone does not tell which key it was. For what somebody writes, listen to the event input instead." : now.drawn ? "This is what a US keyboard sends. Your own may differ in key, never in code." : "Use key for what somebody writes, and code for games: W A S D stay at their place on every keyboard."}</p>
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
