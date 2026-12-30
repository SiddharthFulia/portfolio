// How strong a password is, on a scale of five steps that are as wide as their bits.
import "./privacy.css";

const STEPS = [[28, "Very weak"], [45, "Weak"], [60, "Fair"], [80, "Strong"], [110, "Very strong"]];
export default function Scale({ bits }) {
  const on = STEPS.findIndex(([to]) => bits < to), last = on < 0 ? STEPS.length - 1 : on;
  return (
    <div className="dt-scale" data-at={last} role="img" aria-label={`${STEPS[last][1]}, step ${last + 1} of ${STEPS.length}`}>
      {STEPS.map(([to, name], i) => { const from = STEPS[i - 1]?.[0] ?? 0; return <span key={name} style={{ flexGrow: to - from }}><i><i style={{ width: `${Math.max(0, Math.min(1, (bits - from) / (to - from))) * 100}%` }} /></i><small>{name}</small></span>; })}
    </div>
  );
}
