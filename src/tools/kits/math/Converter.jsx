// The converter with all units on one page: what you write on one side is on
// the other at once, and the list below has every other unit as well.
import { useEffect, useId, useRef } from "react";
import { ArrowLeftRight } from "lucide-react";
import { Button } from "../../../components/ui";
import { CopyButton } from "../../parts/actions";
import { num, show } from "./say.js";
import { UNITS, convert, counted, rulers } from "./units.js";

const FIRST = { length: ["cm", "in"], weight: ["kg", "lb"], temperature: ["c", "f"], area: ["m2", "ft2"], volume: ["l", "gal"], speed: ["kmh", "mph"], time: ["h", "min"], pressure: ["bar", "psi"], energy: ["kwh", "kj"], power: ["kw", "hp"], data: ["gb", "gib"], angle: ["deg", "rad"], fuel: ["l100", "mpg"], force: ["n", "lbf"], torque: ["nm", "lbft"], frequency: ["hz", "rpm"], density: ["kgm3", "lbft3"], flow: ["lmin", "gpm"] };
const nice = (v) => (Number.isFinite(v) ? show(v, 9) : "");
const START = { kind: "length", from: "cm", to: "in", x: "100", side: "from" };

function lowest(kind, id) { return kind === "temperature" ? { c: -273.15, f: -459.67 }[id] ?? 0 : -Infinity; }

export const unitConverter = {
  kind: "page", start: START, titleOf: (s) => `${s.x} ${UNITS[s.kind].units[s[s.side]][1]}`,
  Page({ work }) {
    const id = useId(), kinds = useRef(null), { state: s, set } = work, units = UNITS[s.kind].units, other = s.side === "from" ? "to" : "from";
    // on a phone the kinds are one row that moves sideways: the chosen one stays in sight
    useEffect(() => { const row = kinds.current, b = row.querySelector("[aria-pressed=true]"); row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: "smooth" }); }, [s.kind]);
    const v = num(s.x), bad = Number.isNaN(v) ? "Write a number, for example 100." : v < lowest(s.kind, s[s.side]) ? "Nothing is colder than absolute zero, -273.15 °C." : s.kind === "fuel" && v <= 0 ? "Write more than zero." : null;
    const r = bad ? NaN : convert(s.kind, v, s[s.side], s[other]), shown = { [s.side]: s.x, [other]: nice(r) };
    const change = (more) => set((x) => ({ ...x, ...more }));
    const kind = (k) => change({ kind: k, from: FIRST[k][0], to: FIRST[k][1], side: "from", x: s.side === "from" && !bad ? s.x : "1" });
    const box = (side, label) => (
      <div className="ma-unit">
        <label className="tl-label" htmlFor={`${id}${side}`}>{label}</label>
        <input id={`${id}${side}`} className="tl-input" inputMode={s.kind === "temperature" ? "text" : "decimal"} autoComplete="off" value={shown[side]} data-got={side === other || undefined} onChange={(e) => change({ side, x: e.target.value })} />
        <select className="tl-input tl-select" aria-label={`${label}, unit`} value={s[side]} onChange={(e) => change({ [side]: e.target.value, ...(side === other ? {} : null) })}>
          {Object.entries(units).map(([k, [name, sign]]) => <option key={k} value={k}>{`${name}, ${sign}`}</option>)}
        </select>
      </div>
    );
    const say = (k) => units[k][1], from = s[s.side], to = s[other], one = bad || s.kind === "temperature" ? null : convert(s.kind, 1, from, to);
    return (
      <div className="tl-bench ma-units" data-form>
        <div ref={kinds} role="group" className="ma-kinds" aria-label="What do you want to convert?">
          {Object.entries(UNITS).map(([k, u]) => <Button variant="bare" key={k} aria-pressed={k === s.kind} onClick={() => kind(k)}>{u.label}</Button>)}
        </div>
        <div className="tl-panel">
          {box("from", "From")}
          <Button variant="secondary" className="ma-swap" onClick={() => change({ from: s.to, to: s.from, side: s.side, x: s.x })} icon={<ArrowLeftRight size={16} aria-hidden />}>Swap</Button>
          {box("to", "To")}
          {bad && <p className="tl-hint" role="status">{bad}</p>}
        </div>
        <div className="tl-panel" aria-live="polite">
          {!bad && (
            <>
              <div className="tl-big">
                <p className="tl-label">{counted(v, units[from][0])}</p>
                <p className="tl-big-value" style={{ "--len": nice(r).length + say(to).length }}>{`${nice(r)} ${say(to)}`}</p>
                {one != null && s.kind !== "fuel" && <p className="tl-big-note">{`1 ${say(from)} = ${show(one, 7)} ${say(to)}, and 1 ${say(to)} = ${show(1 / one, 7)} ${say(from)}`}</p>}
                <CopyButton text={nice(r).replaceAll(",", "")} variant="ghost" />
              </div>
              {rulers(s.kind, v, from, to)}
              <ul className="ma-all" aria-label="In all units">
                {Object.entries(units).map(([k, [name, sign]]) => (
                  <li key={k}><Button variant="bare" aria-pressed={k === to} disabled={k === from} onClick={() => change({ [other]: k })}><span>{name}</span><b>{`${show(convert(s.kind, v, from, k), 7)} ${sign}`}</b></Button></li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
    );
  },
};
