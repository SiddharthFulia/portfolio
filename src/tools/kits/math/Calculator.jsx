// The scientific calculator: a line to type in, keys for the thumb, and
// everything worked out so far beside it.
import { useEffect, useRef, useState } from "react";
import { Delete, Equal, Trash2 } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton } from "../../parts/actions";
import { closed, solve } from "./calc.js";
import "./calc.css";

// [what is on it, what it writes, its name]; the second row is behind “2nd”
const FIRST = [["sin", "sin(", "Sine"], ["cos", "cos(", "Cosine"], ["tan", "tan(", "Tangent"], ["xʸ", "^", "To the power of"], ["√", "√(", "Square root"], ["ln", "ln(", "Natural logarithm"], ["log", "log(", "Logarithm to base 10"], ["n!", "!", "Factorial"]];
const SECOND = [["sin⁻¹", "asin(", "Inverse sine"], ["cos⁻¹", "acos(", "Inverse cosine"], ["tan⁻¹", "atan(", "Inverse tangent"], ["x²", "²", "Squared"], ["∛", "∛(", "Cube root"], ["eˣ", "e^(", "e to the power of"], ["10ˣ", "10^(", "10 to the power of"], ["nCr", "ncr(", "Ways to choose, n and r with a comma"]];
const MORE = [["π", "π", "Pi"], ["e", "e", "Euler's number"], ["(", "(", "Open bracket"], [")", ")", "Close bracket"], ["%", "%", "Percent"]];
const EXTRA = [["|x|", "abs(", "Absolute value"], [",", ",", "Comma"], ["mod", " mod ", "Remainder"], ["ʸ√x", "root(", "Any root, first which one"], ["1/x", "^-1", "One divided by it"]];
const pad = [["7"], ["8"], ["9"], ["back"], ["clear"], ["4"], ["5"], ["6"], ["×", "×", "Times"], ["÷", "÷", "Divided by"], ["1"], ["2"], ["3"], ["+", "+", "Plus"], ["−", "-", "Minus"], ["0"], [".", ".", "Point"], ["Ans", "Ans", "The last answer"], ["×10ˣ", "×10^", "Times ten to the power of"], ["equals"]];
const SIGN = /^[-+×÷*/^%!²]|^ mod /, FRESH = { line: "", deg: true, log: [], done: false };

export const scientificCalculator = {
  kind: "page", start: FRESH, titleOf: (s) => (s.log[0] ? `${s.log[0].s} = ${s.log[0].t}` : "Calculator"),
  Page({ work }) {
    const { state: s, set } = work, field = useRef(null), spot = useRef(null), [second, setSecond] = useState(false), [wrong, setWrong] = useState("");
    const ans = s.log[0]?.v, change = (more) => { setWrong(""); set((x) => ({ ...x, ...more })); };
    let live = null; try { if (s.line.trim() && !s.done) live = solve(closed(s.line), { deg: s.deg, ans }); } catch { /* still typing */ }
    const plainNumber = /^\s*-?[\d.,]*\s*$/.test(s.line);
    useEffect(() => { if (spot.current == null) return; const at = spot.current; spot.current = null; field.current?.setSelectionRange(at, at); if (field.current) field.current.scrollLeft = 1e6; }, [s.line]);
    const write = (what) => {
      if (s.done) { const line = SIGN.test(what) ? `Ans${what}` : what; spot.current = line.length; return change({ line, done: false }); }
      const el = field.current, a = el?.selectionStart ?? s.line.length, b = el?.selectionEnd ?? a, line = s.line.slice(0, a) + what + s.line.slice(b);
      spot.current = a + what.length; return change({ line });
    };
    const back = () => { if (s.done) return change({ line: "", done: false }); const el = field.current, a = el?.selectionStart ?? s.line.length, b = el?.selectionEnd ?? a, before = s.line.slice(0, a), word = before.match(/(?:[a-z]+|√|∛)\($|Ans$| mod $/i)?.[0].length ?? 1, from = a === b ? Math.max(0, a - word) : a; spot.current = from; return change({ line: s.line.slice(0, from) + s.line.slice(b) }); };
    const equals = () => {
      if (!s.line.trim() || s.done) return;
      const line = closed(s.line);
      try { const r = solve(line, { deg: s.deg, ans }); change({ line, done: true, log: [{ s: line, t: r.text, x: r.exact, v: r.value, raw: r.raw, id: (s.log[0]?.id ?? 0) + 1 }, ...s.log].slice(0, 100) }); } catch (e) { if (!e.shown && e.name !== "Problem") throw e; setWrong(e.message); }
    };
    const keys = (e) => {
      if (e.key === "Enter" || (e.key === "=" && !e.ctrlKey)) { e.preventDefault(); equals(); } else if (e.key === "Escape") change({ line: "", done: false }); else if (s.done && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); write({ "*": "×", "/": "÷" }[e.key] ?? e.key); }
    };
    const key = ([face, what, name], kind) => <Button variant="bare" key={face} className="ma-key" data-kind={kind} aria-label={name ?? face} onClick={() => write(what ?? face)}>{face}</Button>;
    const last = s.done ? s.log[0] : null, touch = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
    return (
      <div className="ma-calc">
        <div className="tl-panel ma-calc-box">
          <div className="ma-calc-top">
            <div role="group" aria-label="Angles in" className="ma-two">
              {[[true, "Degrees"], [false, "Radians"]].map(([deg, name]) => <Button variant="bare" key={name} aria-pressed={s.deg === deg} onClick={() => change({ deg })}>{name}</Button>)}
            </div>
            <Button variant="bare" className="ma-key" data-kind="second" aria-pressed={second} onClick={() => setSecond((x) => !x)}>2nd</Button>
          </div>
          <div className="ma-screen">
            <input ref={field} aria-label="What to work out" value={s.line} placeholder="0" inputMode={touch ? "none" : "text"} autoComplete="off" autoCapitalize="off" spellCheck={false} onKeyDown={keys} onChange={(e) => change({ line: e.target.value.replace(/\*/g, "×").replace(/\//g, "÷"), done: false })} />
            <p role="status" data-live={!last || undefined} data-wrong={!!wrong || undefined} style={{ "--len": (last?.t ?? live?.text ?? "").length }}>{wrong || (last ? `= ${last.t}` : live && !plainNumber ? live.text : " ")}</p>
            <small>{last?.x ? `exactly ${last.x}` : live?.exact && !last ? `exactly ${live.exact}` : " "}</small>
          </div>
          <div className="ma-pad">
            {(second ? SECOND : FIRST).slice(0, 5).map((k) => key(k, "fn"))}
            {[...(second ? SECOND : FIRST).slice(5), ...(second ? [["φ", "φ", "Golden ratio"], ["log₂", "log2(", "Logarithm to base 2"]] : [["x²", "²", "Squared"], ["x³", "³", "To the third power"]])].map((k) => key(k, "fn"))}
            {(second ? EXTRA : MORE).map((k) => key(k, "fn"))}
            {pad.map((k) => (k[0] === "back" ? <Button variant="bare" key="b" className="ma-key" data-kind="sign" aria-label="Delete the last sign" onClick={back}><Delete size={20} aria-hidden /></Button> : k[0] === "clear" ? <Button variant="bare" key="c" className="ma-key" data-kind="clear" aria-label="Clear the line" onClick={() => change({ line: "", done: false })}>AC</Button> : k[0] === "equals" ? <Button variant="bare" key="=" className="ma-key" data-kind="equals" aria-label="Work it out" onClick={equals}><Equal size={22} aria-hidden /></Button> : key(k, /^[\d.]$/.test(k[0]) ? "digit" : "sign")))}
          </div>
        </div>
        <section className="tl-panel ma-log" aria-label="Earlier results">
          <div className="ma-log-top"><h2 className="tl-label">Earlier results</h2>{s.log.length > 0 && <Button variant="ghost" onClick={() => change({ log: [], done: false })} icon={<Trash2 size={16} aria-hidden />}>Clear</Button>}</div>
          {s.log.length ? (
            <ol>
              {s.log.map((l) => (
                <li key={l.id}>
                  <Button variant="bare" aria-label={`Change ${l.s}`} onClick={() => { spot.current = l.s.length; change({ line: l.s, done: false }); }}>{l.s}</Button>
                  <Button variant="bare" aria-label={`Use ${l.t}`} onClick={() => write(l.raw.includes("e") || l.raw.startsWith("-") ? `(${l.raw})` : l.raw)}><b>{l.t}</b></Button>
                  <CopyButton text={l.raw} label="" variant="ghost" className="!min-w-[44px] !min-h-[44px] !px-0" aria-label={`Copy ${l.t}`} />
                </li>
              ))}
            </ol>
          ) : <p className="tl-hint">Type a sum or use the keys. It reads 2(3 + 4), 5!, 200 + 10%, sin 30 and √2, and it knows the usual order. Press a result here to use it again.</p>}
        </section>
      </div>
    );
  },
};
