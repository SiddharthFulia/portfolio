// How strong a password is as a scale, and what it is made of, without showing it.
import Scale from "./Scale";

export default function Pieces({ bits, parts }) {
  return (
    <div className="dt-pieces">
      <Scale bits={bits} />
      <ul className="dt-parts" aria-label="What it is made of">
        {parts.map((p) => <li key={p.from} data-odd={p.what === "random" || undefined}><b aria-hidden>{"•".repeat(Math.min(24, p.to - p.from))}</b><span>{p.to - p.from === 1 ? `Sign ${p.to}` : `Signs ${p.from + 1} to ${p.to}`}: {p.what === "random" ? "no pattern found" : p.what}</span><em>{Math.max(1, Math.round(p.own))} bits</em></li>)}
      </ul>
    </div>
  );
}
