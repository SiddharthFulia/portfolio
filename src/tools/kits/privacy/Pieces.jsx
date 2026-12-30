// How strong a password is as a scale, and what it is made of, without showing it.
import "./privacy.css";

const STEPS = [[28, "Very weak"], [45, "Weak"], [60, "Fair"], [80, "Strong"], [110, "Very strong"]];
export default function Pieces({ bits, parts }) {
  const on = STEPS.findIndex(([to]) => bits < to), last = on < 0 ? STEPS.length - 1 : on;
  return (
    <div className="dt-pieces">
      <div className="dt-scale" data-at={last} role="img" aria-label={`${STEPS[last][1]}, step ${last + 1} of ${STEPS.length}`}>
        {STEPS.map(([to, name], i) => { const from = STEPS[i - 1]?.[0] ?? 0; return <span key={name} style={{ flexGrow: to - from }}><i><i style={{ width: `${Math.max(0, Math.min(1, (bits - from) / (to - from))) * 100}%` }} /></i><small>{name}</small></span>; })}
      </div>
      <ul className="dt-parts" aria-label="What it is made of">
        {parts.map((p) => <li key={p.from} data-odd={p.what === "random" || undefined}><b aria-hidden>{"•".repeat(Math.min(24, p.to - p.from))}</b><span>{p.to - p.from === 1 ? `Sign ${p.to}` : `Signs ${p.from + 1} to ${p.to}`}: {p.what === "random" ? "no pattern found" : p.what}</span><em>{Math.max(1, Math.round(p.own))} bits</em></li>)}
      </ul>
    </div>
  );
}
