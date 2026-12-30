// Chords: how they are spelled, how they sound, how to hold them.
import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { Button } from "../../../components/ui";
import Fields from "../../parts/Fields";
import Keys, { useKeyCount } from "./Keys";
import { useAudio } from "./devices.js";
import { CHORDS, CHORD_LIST, INSTRUMENTS, ROOTS, chordKeys, chordName, chordNotes, keyChords, nameChord, pcOf, pretty, shapesOf } from "./harmony.js";
import { startNote } from "./voices.js";
import "./md.css";

const black = (m) => [1, 3, 6, 8, 10].includes(m % 12);
export function KeyPicture({ keys, names, from = 60, count = 25 }) {
  const all = Array.from({ length: count }, (_, i) => from + i), whites = all.filter((m) => !black(m)); let w = 0;
  const label = new Map(keys.map((k, i) => [k, names[i]]));
  return (
    <svg viewBox={`0 0 ${whites.length * 24} 100`} className="md-keypic" role="img" aria-label={`Piano keys: ${names.map(pretty).join(", ")}`}>
      {whites.map((m, i) => <g key={m}><rect x={i * 24 + 0.5} y="0.5" width="23" height="99" rx="3" fill={label.has(m) ? "#fbbf24" : "#fff"} stroke="#8d8896" />{label.has(m) && <text x={i * 24 + 12} y="90" textAnchor="middle" fontSize="12" fontWeight="700" fill="#3b2600">{pretty(label.get(m))}</text>}</g>)}
      {all.map((m) => { if (!black(m)) { w += 1; return null; } return <g key={m}><rect x={w * 24 - 7} y="0" width="14" height="60" rx="2" fill={label.has(m) ? "#f59e0b" : "#211e28"} stroke="#211e28" />{label.has(m) && <text x={w * 24} y="54" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1a1200">{pretty(label.get(m))}</text>}</g>; })}
    </svg>
  );
}
/** The neck from the front, as in song books. */
export function Shape({ shape, instrument, name }) {
  const { frets, low, bar } = shape, n = frets.length, top = low > 0 && Math.max(...frets) > 4 ? low : 1, X = (i) => 22 + i * 18, Y = (f) => 24 + f * 22;
  return (
    <svg viewBox={`0 0 ${26 + n * 18} 138`} className="md-shape" role="img" aria-label={`${name} on ${INSTRUMENTS[instrument].name.toLowerCase()}: ${frets.map((f) => (f < 0 ? "not played" : f === 0 ? "open" : `fret ${f}`)).join(", ")}`}>
      {Array.from({ length: n }, (_, i) => <line key={i} x1={X(i)} x2={X(i)} y1={Y(0)} y2={Y(5)} stroke="currentColor" strokeOpacity="0.55" strokeWidth="1.2" />)}
      {Array.from({ length: 6 }, (_, i) => <line key={i} x1={X(0)} x2={X(n - 1)} y1={Y(i)} y2={Y(i)} stroke="currentColor" strokeOpacity={i === 0 && top === 1 ? 1 : 0.4} strokeWidth={i === 0 && top === 1 ? 4 : 1.2} />)}
      {top > 1 && <text x="1" y={Y(0) + 15} fontSize="11" fontWeight="700" fill="currentColor">{top}</text>}
      {bar && <rect x={X(bar.from) - 7} y={Y(bar.fret - top) + 4} width={X(bar.to) - X(bar.from) + 14} height="14" rx="7" fill="var(--accent)" />}
      {frets.map((f, i) => (f > 0 ? <circle key={i} cx={X(i)} cy={Y(f - top) + 11} r="7" fill="var(--accent)" /> : <text key={i} x={X(i)} y="16" textAnchor="middle" fontSize="12" fontWeight="600" fill="currentColor">{f < 0 ? "×" : "○"}</text>))}
    </svg>
  );
}

const fields = [
  { id: "mode", label: "I want to", type: "choice", options: [["one", "See a chord"], ["key", "Chords of a key"], ["name", "Name my notes"]], wide: true },
  { id: "root", label: "Note", type: "choice", options: ROOTS.map((r) => [r, pretty(r)]), when: (v) => v.mode !== "name" }, { id: "type", label: "Chord", type: "choice", options: CHORD_LIST.map((k) => [k, CHORDS[k]]).map(([k, c]) => [k, `${c.name}${c.sign ? ` (${pretty(c.sign).replace("a♭", "ab").replace("♯", "#")})` : ""}`]), when: (v) => v.mode === "one" },
  { id: "inversion", label: "Lowest note", type: "choice", options: [["0", "Root"], ["1", "Second"], ["2", "Third"]], when: (v) => v.mode === "one" }, { id: "scale", label: "Key", type: "choice", options: [["major", "Major"], ["minor", "Minor"]], when: (v) => v.mode === "key" }, { id: "seven", label: "With sevenths", type: "switch", when: (v) => v.mode === "key" },
  { id: "on", label: "Shapes for", type: "choice", options: [["guitar", "Guitar"], ["ukulele", "Ukulele"]], when: (v) => v.mode !== "name" },
];
export const chordFinder = {
  kind: "page", start: { picked: [60, 64, 67] }, fields, titleOf: (s) => (s.values.mode === "one" ? chordName(s.values.root, s.values.type) : s.values.mode === "key" ? `Key of ${pretty(s.values.root)} ${s.values.scale}` : "My notes"),
  Page({ work }) {
    const { state, set } = work, { values: v, picked } = state, audio = useAudio(), offs = useRef([]), count = useKeyCount(), [lit, setLit] = useState(-1);
    useEffect(() => () => offs.current.forEach((f) => f()), []);
    const play = async (keys, roll = 0.03) => { offs.current.forEach((f) => f()); const { ctx, out } = await audio(), t = ctx.currentTime + 0.03; offs.current = keys.map((m, i) => startNote(ctx, out, "piano", m, t + i * roll, 0.9)); };
    const strum = (s) => play(s.frets.flatMap((f, i) => (f < 0 ? [] : [INSTRUMENTS[v.on].strings[i] + f])), 0.035);
    const keys = chordKeys(v.root, v.type, Number(v.inversion)), notes = chordNotes(v.root, v.type), byPc = new Map(notes.map((n) => [pcOf(n), n]));
    const name = chordName(v.root, v.type), shapes = v.mode === "one" ? shapesOf(v.root, v.type, v.on) : [], own = v.mode === "name" ? nameChord([...picked].sort((a, b) => a - b)) : [];
    return (
      <div className="md-page">
        <div className="tl-panel"><Fields fields={fields} values={v} onChange={(x) => set({ values: x })} /></div>
        {v.mode === "one" && (
          <div className="tl-panel">
            <div className="md-chord"><div><p className="md-chord-name">{name}</p><p className="tl-hint">{pretty(v.root)} {CHORDS[v.type].name}: <b>{notes.map(pretty).join(" · ")}</b></p></div><Button variant="primary" className="!min-h-[48px] !px-5" onClick={() => play(keys)} icon={<Play size={16} aria-hidden />}>Play</Button><Button variant="secondary" className="!min-h-[48px]" onClick={() => play(keys, 0.32)}>One by one</Button></div>
            <KeyPicture keys={keys} names={keys.map((k) => byPc.get(k % 12))} />
            {shapes.length > 0 ? <div className="md-shapes">{shapes.map((s, i) => <Button variant="bare" key={s.frets.join()} onClick={() => strum(s)} aria-label={`Play shape ${i + 1}`}><Shape shape={s} instrument={v.on} name={name} /><small>{s.frets.map((f) => (f < 0 ? "x" : f)).join(s.frets.some((f) => f > 9) ? " " : "")}</small></Button>)}</div> : <p className="tl-hint">A hand can hardly hold this one on a {v.on}.</p>}
            {shapes.length > 0 && <p className="tl-hint">Press a shape to hear it. × is not played, ○ is an open string, a number at the side is the fret where it starts.</p>}
          </div>
        )}
        {v.mode === "key" && (
          <div className="tl-panel">
            <div className="md-shapes">{keyChords(v.root, v.scale === "minor", v.seven).map((c, i) => { const s = shapesOf(c.root, c.type, v.on, 1)[0]; return <Button variant="bare" key={c.roman} data-on={lit === i || undefined} onClick={() => { setLit(i); play(chordKeys(c.root, c.type, 0, 57)); }}><i>{c.roman}</i><b>{chordName(c.root, c.type)}</b>{s && <Shape shape={s} instrument={v.on} name={chordName(c.root, c.type)} />}<small>{chordNotes(c.root, c.type).map(pretty).join(" ")}</small></Button>; })}</div>
            <p className="tl-hint">These seven fit together. {v.scale === "major" ? "A great many songs use only I, IV, V and vi." : "Many songs in minor also use the major chord on V."} Press one to hear it.</p>
          </div>
        )}
        {v.mode === "name" && (
          <div className="tl-panel">
            <div className="md-chord"><div><p className="md-chord-name" role="status">{own.length ? chordName(own[0].root, own[0].type) + (own[0].bass ? `/${pretty(own[0].bass)}` : "") : picked.length < 2 ? "Press some keys" : "No common name"}</p><p className="tl-hint">{own.length > 1 ? `Also ${own.slice(1, 4).map((c) => chordName(c.root, c.type) + (c.bass ? `/${pretty(c.bass)}` : "")).join(", ")}` : picked.length > 1 && !own.length ? "Add or take away a note." : "Press a key again to take it away."}</p></div><Button variant="primary" className="!min-h-[48px] !px-5" disabled={!picked.length} onClick={() => play([...picked].sort((a, b) => a - b))} icon={<Play size={16} aria-hidden />}>Play</Button><Button variant="ghost" className="!min-h-[48px]" onClick={() => set({ picked: [] })}>Clear</Button></div>
            <Keys from={count < 20 ? 60 : 48} count={count} names on={new Set(picked)} onDown={(m) => { if (!picked.includes(m)) play([m]); set((s) => ({ ...s, picked: s.picked.includes(m) ? s.picked.filter((x) => x !== m) : [...s.picked, m] })); }} onUp={() => {}} />
          </div>
        )}
      </div>
    );
  },
};
