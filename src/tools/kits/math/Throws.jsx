// Dice and a coin to throw on the screen, with a count of what came.
// The luck comes from the random numbers of the browser that also make keys.
import { useEffect, useRef, useState } from "react";
import { Dices, RotateCcw } from "lucide-react";
import { Button } from "../../../components/ui";
import Fields from "../../parts/Fields";
import { pick } from "./chance.js";
import { picture, rect, text } from "./draw.js";
import { count, fixed, list } from "./say.js";
import "./look.css";
import "./timers.css";
import "./throws.css";

const PIPS = { 1: [[50, 50]], 2: [[27, 27], [73, 73]], 3: [[27, 27], [50, 50], [73, 73]], 4: [[27, 27], [73, 27], [27, 73], [73, 73]], 5: [[27, 27], [73, 27], [50, 50], [27, 73], [73, 73]], 6: [[27, 25], [73, 25], [27, 50], [73, 50], [27, 75], [73, 75]] };
// the outline of the other dice, as you see them lying on the table
const SHAPE = { 4: "50,8 95,88 5,88", 8: "50,3 94,28 94,72 50,97 6,72 6,28", 10: "50,3 96,40 88,68 50,97 12,68 4,40", 12: "50,3 80,12 97,38 97,64 78,89 50,97 22,89 3,64 3,38 20,12", 20: "50,2 92,26 92,74 50,98 8,74 8,26", 100: "50,3 96,40 88,68 50,97 12,68 4,40" };
const LINES = { 4: "", 8: "50,3 90,70 10,70", 10: "50,3 76,58 50,74 24,58", 12: "50,24 76,43 66,73 34,73 24,43", 20: "50,24 77,68 23,68", 100: "50,3 76,58 50,74 24,58" };
function Die({ sides, value, i }) {
  if (sides === 6) return <svg viewBox="0 0 100 100" className="ma-die" style={{ "--i": i }} aria-hidden><rect x="4" y="4" width="92" height="92" rx="20" />{PIPS[value].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="9.5" />)}</svg>;
  return <svg viewBox="0 0 100 100" className="ma-die" data-many style={{ "--i": i }} aria-hidden><polygon points={SHAPE[sides] ?? SHAPE[12]} />{LINES[sides] && <polygon className="ma-die-line" points={LINES[sides]} />}<text x="50" y={sides === 4 ? 66 : sides === 10 || sides === 100 ? 49 : 56} fontSize={value > 99 ? 20 : 27}>{value}</text></svg>;
}

const SIDES = [4, 6, 8, 10, 12, 20, 100];
const throwing = (n, sides) => Array.from({ length: n }, () => 1 + pick(sides));
const DICE = { n: 2, sides: 6, plus: 0, roll: [5, 2], turn: 0, counts: {}, last: [] };
export const rollDice = {
  kind: "page", start: DICE, titleOf: (s) => `${s.n}d${s.sides}${s.plus ? (s.plus > 0 ? `+${s.plus}` : s.plus) : ""}`,
  Page({ work }) {
    const { state: s, set } = work, sum = s.roll.reduce((a, b) => a + b, 0) + s.plus, thrown = Object.values(s.counts).reduce((a, b) => a + b, 0);
    const setup = (more) => set((x) => { const y = { ...x, ...more }; return { ...y, roll: throwing(y.n, y.sides), counts: {}, last: [], turn: 0 }; });
    const roll = () => set((x) => { const r = throwing(x.n, x.sides), t = r.reduce((a, b) => a + b, 0) + x.plus; return { ...x, roll: r, turn: x.turn + 1, counts: { ...x.counts, [t]: (x.counts[t] ?? 0) + 1 }, last: [t, ...x.last].slice(0, 12) }; });
    const lo = s.n + s.plus, hi = s.n * s.sides + s.plus, spread = hi - lo + 1, bars = Array.from({ length: Math.min(spread, 121) }, (_, i) => [lo + i, s.counts[lo + i] ?? 0]), top = Math.max(1, ...bars.map((b) => b[1]));
    return (
      <div className="tl-panel ma-timer ma-luck">
        <div className="ma-table" key={s.turn} data-rolled={s.turn > 0 || undefined}>{s.roll.map((v, i) => <Die key={i} sides={s.sides} value={v} i={i} />)}</div>
        <p className="ma-luck-sum" role="status"><b>{s.turn ? sum : "Ready"}</b><span>{s.turn ? (s.n > 1 || s.plus ? `${list(s.roll.map(String))}${s.plus ? `, ${s.plus > 0 ? "plus" : "minus"} ${Math.abs(s.plus)}` : ""}` : `a ${s.sides}-sided die`) : (MOUSE ? "Press the button or the space bar" : "Press the button")}</span></p>
        <Button variant="primary" className="!min-h-[56px] !px-10" onClick={roll} icon={<Dices size={20} aria-hidden />}>Roll</Button>
        <div className="ma-luck-set">
          <div role="group" aria-label="Sides"><p className="tl-label">Sides</p><div className="ma-chips" data-left>{SIDES.map((n) => <Button variant="bare" key={n} aria-pressed={s.sides === n} onClick={() => setup({ sides: n })}>{n}</Button>)}</div></div>
          <Fields fields={[{ id: "n", label: "Dice", type: "slider", min: 1, max: 12 }, { id: "plus", label: "Add to the sum", type: "slider", min: -10, max: 20 }]} values={{ n: s.n, plus: s.plus }} onChange={(v) => setup({ n: v.n, plus: v.plus })} />
        </div>
        {thrown > 0 && (
          <section className="ma-luck-log" aria-label="So far">
            <div><h2 className="tl-label">{`So far, ${count(thrown, "roll")}`}</h2><Button variant="ghost" onClick={() => set((x) => ({ ...x, counts: {}, last: [], turn: 0 }))} icon={<RotateCcw size={16} aria-hidden />}>Count anew</Button></div>
            {spread <= 121 && picture(`How often each sum came in ${thrown} rolls`, 130, (w) => { const one = w / bars.length, skip = Math.ceil(26 / one); return bars.map(([v, c], i) => [rect(i * one + 1, 104 - (c / top) * 82, Math.max(1, one - 2), Math.max(c ? 2 : 0, (c / top) * 82), v === sum ? "fill" : "tint", { key: `b${v}`, rx: 3 }), c > 0 && one > 20 && text(i * one + one / 2, 95 - (c / top) * 82, String(c), { key: `c${v}`, cls: "t2" }), i % skip === 0 && text(i * one + one / 2, 119, String(v), { key: `t${v}`, cls: "t2" })]); })}
            <p>{`Last: ${s.last.join(", ")}. The average is ${fixed(Object.entries(s.counts).reduce((a, [v, c]) => a + v * c, 0) / thrown, 2)}, and ${fixed((s.n * (s.sides + 1)) / 2 + s.plus, 1)} is to be expected.`}</p>
          </section>
        )}
        <Space onPress={roll} />
      </div>
    );
  },
};
const MOUSE = globalThis.matchMedia?.("(hover: hover)").matches;
/** The space bar throws, unless something else on the page has it. */
function Space({ onPress }) {
  const now = useRef(onPress); now.current = onPress;
  useEffect(() => { const key = (e) => { if (e.key !== " " || e.repeat || e.target.closest?.("button, a, input, textarea, select, [role=slider], [contenteditable]")) return; e.preventDefault(); now.current(); }; addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, []);
  return null;
}

const COIN = { a: "Heads", b: "Tails", side: 0, turn: 0, got: [0, 0], run: 0, best: 0, last: [] };
export const flipACoin = {
  kind: "page", start: COIN, titleOf: (s) => (s.turn ? `${s.got[0] + s.got[1]} flips` : "A coin"),
  Page({ work }) {
    const { state: s, set } = work, [many, setMany] = useState(null), all = s.got[0] + s.got[1], names = [s.a.trim() || "Heads", s.b.trim() || "Tails"], busy = useRef(0), [air, setAir] = useState(false);
    useEffect(() => () => clearTimeout(busy.current), []);
    const flip = () => { const side = pick(2); setMany(null); setAir(true); clearTimeout(busy.current); busy.current = setTimeout(() => setAir(false), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 900); set((x) => { const run = x.last[0] === side ? x.run + 1 : 1; return { ...x, side, turn: x.turn + 1, got: x.got.map((n, i) => n + (i === side ? 1 : 0)), run, best: Math.max(x.best, run), last: [side, ...x.last].slice(0, 24) }; }); };
    const hundred = () => set((x) => { let { run, best } = x, before = x.last[0]; const got = [...x.got], last = [...x.last], now = [0, 0]; for (let i = 0; i < 100; i++) { const side = pick(2); run = side === before ? run + 1 : 1; before = side; best = Math.max(best, run); got[side]++; now[side]++; last.unshift(side); } setMany(now); setAir(false); return { ...x, side: before, turn: x.turn + 1, got, run, best, last: last.slice(0, 24) }; });
    const share = all ? (100 * s.got[0]) / all : 50;
    return (
      <div className="tl-panel ma-timer ma-luck">
        <Button variant="bare" className="ma-coin" aria-label="Flip the coin" onClick={flip}><span key={s.turn} data-air={air || undefined} data-side={s.side}><i>{names[0].slice(0, 1).toUpperCase()}</i><i>{names[1].slice(0, 1).toUpperCase()}</i></span></Button>
        <p className="ma-luck-sum" role="status"><b>{!s.turn ? "Ready" : air ? "…" : many ? `${many[0]} to ${many[1]}` : names[s.side]}</b><span>{!s.turn ? (MOUSE ? "Press the coin or the space bar" : "Press the coin") : air ? "in the air" : many ? `${names[0]} and ${names[1]} in 100 flips` : s.run > 1 ? `${s.run} times in a row` : "both sides are equally likely, every time"}</span></p>
        <div className="ma-pair"><Button variant="primary" className="!min-h-[56px] !px-10" onClick={flip}>Flip</Button><Button variant="secondary" className="!min-h-[56px] !px-6" onClick={hundred}>Flip 100 times</Button></div>
        <div className="ma-luck-set"><Fields fields={[{ id: "a", label: "One side", type: "text", placeholder: "Heads" }, { id: "b", label: "The other side", type: "text", placeholder: "Tails" }]} values={{ a: s.a, b: s.b }} onChange={(v) => set((x) => ({ ...x, a: v.a.slice(0, 40), b: v.b.slice(0, 40) }))} /></div>
        {all > 0 && !air && (
          <section className="ma-luck-log" aria-label="So far">
            <div><h2 className="tl-label">{`So far, ${count(all, "flip")}`}</h2><Button variant="ghost" onClick={() => { setMany(null); set((x) => ({ ...COIN, a: x.a, b: x.b })); }} icon={<RotateCcw size={16} aria-hidden />}>Count anew</Button></div>
            <div className="ma-share" role="img" aria-label={`${fixed(share, 1)}% ${names[0]}`}><i style={{ width: `${share}%` }} /><u /></div>
            <p className="ma-share-names"><span><b>{s.got[0]}</b>{` ${names[0]}, ${fixed(share, 1)}%`}</span><span><b>{s.got[1]}</b>{` ${names[1]}, ${fixed(100 - share, 1)}%`}</span></p>
            <ol className="ma-row" aria-label="The last flips, newest first">{s.last.map((v, i) => <li key={`${s.turn}${i}`} data-side={v} aria-label={names[v]}>{names[v].slice(0, 1).toUpperCase()}</li>)}</ol>
            <p>{`The longest run of one side was ${s.best}.`}</p>
          </section>
        )}
        <Space onPress={flip} />
      </div>
    );
  },
};
