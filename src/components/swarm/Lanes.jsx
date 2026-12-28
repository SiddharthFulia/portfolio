import { specialist } from './specialists';

// Who worked when, drawn small: one bar per specialist, placed on the run's
// own time line. Bars above each other ran at the same time.
//   lanes: [{ specialist, from, to }] with from/to between 0 and 1
export default function Lanes({ lanes, className = '' }) {
  const gap = lanes.length > 4 ? 3 : 4;
  const height = lanes.length * gap - (gap - 2.5);
  return (
    <svg className={`sw-lanes ${className}`} viewBox={`0 0 26 ${height}`} width="26" height={height} aria-hidden="true">
      {lanes.map((l, i) => (
        <rect key={i} x={l.from * 26} y={i * gap} width={Math.max(3, (l.to - l.from) * 26)} height="2.5" rx="1.25" style={{ fill: specialist(l.specialist).hue }} />
      ))}
    </svg>
  );
}

export function lanesOf(agents) {
  const timed = agents.filter((a) => a.startedAt);
  if (!timed.length) return agents.map((a) => ({ specialist: a.specialist, from: 0, to: 1 }));
  const start = Math.min(...timed.map((a) => a.startedAt));
  const end = Math.max(...timed.map((a) => a.endedAt || a.startedAt), start + 1);
  const at = (t) => (t - start) / (end - start);
  return agents.map((a) => (a.startedAt
    ? { specialist: a.specialist, from: at(a.startedAt), to: at(a.endedAt || end) }
    : { specialist: a.specialist, from: 0, to: 0 }));
}
