import { useId } from 'react';
import { readable, specialist } from '../specialists';

// One run as a small drawing: the cord comes in, opens into a strand for each
// specialist, and closes again. Every wave is one opening.
//   lanes: [{ specialist, from, to, hue? }] with from/to between 0 and 1

function wavesIn(lanes) {
  const waves = [];
  let until = -1;
  for (const lane of [...lanes].sort((a, b) => a.from - b.from)) {
    const last = waves[waves.length - 1];
    if (last && lane.from < until - 0.01) last.push(lane); else waves.push([lane]);
    until = Math.max(waves[waves.length - 1].length === 1 ? lane.to : until, lane.to);
  }
  return waves;
}

export default function RunGlyph({ lanes, width = 104, height = 26, className = '' }) {
  const id = useId();
  const waves = wavesIn(lanes);
  const mid = height / 2;
  const lead = 9;            // cord on its own, before, between and after
  const span = (width - lead * (waves.length + 1)) / Math.max(1, waves.length);
  const strands = [];
  const cord = [];
  let x = 0;
  waves.forEach((wave, w) => {
    cord.push(`M${x} ${mid}h${lead}`);
    x += lead;
    const room = height - 3;
    const gap = Math.min(room / 2.4, room / Math.max(1, wave.length - 1));
    wave.forEach((lane, i) => {
      // A strand on its own still leaves the cord: up in one wave, down in the next.
      const y = wave.length === 1 ? mid + (w % 2 ? 0.36 : -0.36) * room : mid + (i - (wave.length - 1) / 2) * gap;
      const b = span * 0.47;
      strands.push({ key: `${w}.${i}`, hue: lane.hue || readable(specialist(lane.specialist).hue), d: `M${x} ${mid}C${x + b * 0.5} ${mid} ${x + b * 0.42} ${y} ${x + b} ${y}H${x + span - b}C${x + span - b * 0.42} ${y} ${x + span - b * 0.5} ${mid} ${x + span} ${mid}`, x: x + span / 2, y });
    });
    x += span;
  });
  cord.push(`M${x} ${mid}h${lead}`);
  return (
    <svg className={`sw-glyph ${className}`} viewBox={`0 0 ${width} ${height}`} width={width} height={height} aria-hidden="true">
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={width} y2="0">
          <stop offset="0" stopColor="var(--sw-t1)" />
          <stop offset="0.55" stopColor="var(--sw-t2)" />
          <stop offset="1" stopColor="var(--sw-t3)" />
        </linearGradient>
      </defs>
      {strands.map((s) => <path key={s.key} d={s.d} pathLength="1" style={{ stroke: s.hue }} />)}
      {cord.map((d) => <path key={d} d={d} className="sw-glyph-cord" stroke={`url(#${id})`} />)}
    </svg>
  );
}

export function lanesOf(agents, hues) {
  const timed = agents.filter((a) => a.startedAt);
  const lane = (a, from, to) => ({ specialist: a.specialist, hue: hues?.get(a.id), from, to });
  if (!timed.length) return agents.map((a) => lane(a, 0, 1));
  const start = Math.min(...timed.map((a) => a.startedAt));
  const end = Math.max(...timed.map((a) => a.endedAt || a.startedAt), start + 1);
  const at = (t) => (t - start) / (end - start);
  return agents.map((a) => (a.startedAt ? lane(a, at(a.startedAt), at(a.endedAt || end)) : lane(a, 0, 0)));
}
