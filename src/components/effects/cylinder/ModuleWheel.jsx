// The modules on a large cylinder that can be dragged, thrown and turned with
// the keyboard. Every card is a real link with real text; only its picture is
// cut into strips so it follows the curve. Physics live in drum.js.
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../ui';
import ArtSheet from './art';
import { CARD_DEG, createDrum } from './drum';
import './drum.css';

const STRIPS = 8;
const strips = Array.from({ length: STRIPS }, (_, j) => j);
let lastFront = 0; // coming back from a module, the wheel stands where it was
const pad = (n) => String(n).padStart(2, '0');

// The art is 1000 x 600 (phones crop the sides); +1 matches the strips' overlap.
const Picture = memo(function Picture({ id, phone }) {
  const [x0, wide, y0, high] = phone ? [130, 740, 4, 592] : [0, 1000, 10, 580];
  const step = wide / STRIPS;
  return (
    <span aria-hidden="true" className="drum-art" style={{ '--n': STRIPS }}>
      {strips.map((j) => (
        <span key={j} className="drum-strip" style={{ '--a': `${((j + 0.5) / STRIPS - 0.5) * CARD_DEG}deg` }}>
          <svg viewBox={`${x0 + j * step - 0.8} ${y0} ${step + 1.6} ${high}`} preserveAspectRatio="none" focusable="false">
            <use href={`#drum-art-${id}`} />
          </svg>
        </span>
      ))}
    </span>
  );
});

const Card = memo(function Card({ module: m, index, isFront, phone }) {
  return (
    <li className="drum-slot" data-slot={index} style={{ '--hue': m.hue }}>
      <Link to={`/explore/${m.id}`} className="drum-card" draggable={false} aria-current={isFront || undefined}>
        <Picture id={m.id} phone={phone} />
        <div className="drum-cap drum-cap-main">
          <h3 className="flex items-center gap-2 text-[17px] font-semibold leading-snug text-ink-1">
            {m.label}
            <svg aria-hidden="true" className="drum-arrow h-4 w-4 shrink-0 text-ink-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          </h3>
          <p className="mt-1 text-[15px] leading-normal text-ink-2">{m.desc}</p>
        </div>
        <div className="drum-cap drum-cap-side font-mono text-caption text-ink-2">
          <span aria-hidden="true" className="block leading-[1.6rem]">./{m.id}</span>
          <span className="mt-1 flex items-center justify-end gap-2">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: m.hue }} />
            Live module
          </span>
        </div>
      </Link>
    </li>
  );
});

const Chevron = ({ left }) => (
  <svg aria-hidden="true" className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
    <path strokeLinecap="round" strokeLinejoin="round" d={left ? 'M15.75 19.5L8.25 12l7.5-7.5' : 'M8.25 4.5l7.5 7.5-7.5 7.5'} />
  </svg>
);

export default function ModuleWheel({ modules }) {
  const stage = useRef(null);
  const ring = useRef(null);
  const drum = useRef(null);
  const [front, setFront] = useState(lastFront);
  const [spoken, setSpoken] = useState('');
  const [phone, setPhone] = useState(() => window.matchMedia('(max-width: 767px)').matches);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setPhone(mq.matches);
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    drum.current = createDrum({
      stage: stage.current,
      ring: ring.current,
      slots: [...ring.current.children],
      start: lastFront,
      onFront: setFront,
    });
    return () => {
      lastFront = drum.current.current();
      drum.current.destroy();
      drum.current = null;
    };
  }, [modules]);

  // Kept out of the render that follows every card passing the front.
  const [back, next] = useMemo(() => {
    const step = (d) => {
      const i = drum.current.step(d);
      // The buttons keep focus, so say what came to the front.
      setSpoken(`${modules[i].label}, ${i + 1} of ${modules.length}`);
    };
    return [[-1, 'Previous module'], [1, 'Next module']].map(([d, label]) => (
      <Button key={d} shape="circle" className="!min-h-[44px] !w-11" aria-label={label} icon={<Chevron left={d < 0} />} onClick={() => step(d)} />
    ));
  }, [modules]);

  return (
    <div>
      <ArtSheet modules={modules} />
      <div ref={stage} className="drum">
        <ul ref={ring} className="drum-ring" aria-label="Modules">
          {modules.map((m, i) => <Card key={m.id} module={m} index={i} isFront={i === front} phone={phone} />)}
        </ul>
      </div>
      <div className="mt-4 flex items-center justify-center gap-4 px-6">
        {back}
        <p className="min-w-[4.5rem] text-center font-mono text-caption tabular-nums text-ink-2">
          <span className="text-ink-1">{pad(front + 1)}</span> / {pad(modules.length)}
        </p>
        {next}
      </div>
      <p className="sr-only" aria-live="polite">{spoken}</p>
    </div>
  );
}
