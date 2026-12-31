// The first screen of a module page: a large drum of pictures under the page
// title, turned by hand, by throwing it or with the arrow keys. The name, the
// description, the light and the small dial below follow the card in front, and
// that card is the one a click or Enter opens. Every card is a real link with
// real text; only its picture is cut into strips so it follows the curve.
//
// Physics: drum.js. What the pictures do in front: moments.js.
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../ui';
import GestureHint from '../../ui/GestureHint';
import { CARD_DEG, createDrum } from './drum';
import { playMoment } from './moments';
import './drum.css';

const STRIPS = 8;
const strips = Array.from({ length: STRIPS }, (_, j) => j);
const OVERLAP = 1; // px each strip adds on both sides, which closes the seams
const FOCUS = { pokedex: -0.11, launches: 0.75, dogs: 0.62, countries: 0, quotes: 0 }; // what a narrow card shows: 0 left, 1 right
const TUG = 104; // px the hint pulls the rim; its hand travels as far (--travel)
const picture = (id) => `/cards/explore/${id}-800.webp`;
// "T-minus" stays on one line.
const whole = (text) => text.split(/(\S+-\S+)/).map((w, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{w}</span> : w));
const canHover = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

let lastFront = -1; // coming back from a module, the wheel stands where it was

/* ── One card: the picture on the curve, and the way in ── */
const Card = memo(function Card({ module: m, index, isFront, playing, loaded, onDone }) {
  const root = useRef(null);
  const focus = FOCUS[m.id] ?? 0.5;

  useEffect(() => {
    if (!playing) return undefined;
    const canvases = [...root.current.querySelectorAll('canvas')];
    const art = root.current.querySelector('.drum-art');
    const w = art.offsetWidth;
    const wide = (art.offsetHeight * 16) / 9;
    const slices = strips.map((j) => [
      ((wide - w) * focus + (w * j) / STRIPS - OVERLAP) / wide,
      (w / STRIPS + OVERLAP * 2) / wide,
    ]);
    const stop = playMoment({ id: m.id, src: picture(m.id), canvases, slices, onDone });
    return () => { stop(); canvases.forEach((c) => { delete c.dataset.on; }); };
  }, [playing, m.id, focus, onDone]);

  return (
    <li className="drum-slot" data-slot={index} style={{ '--hue': m.hue, '--focus': focus }}>
      <Link ref={root} to={`/explore/${m.id}`} className="drum-card" draggable={false} aria-current={isFront || undefined}>
        <span aria-hidden="true" className="drum-art">
          {strips.map((j) => (
            <span key={j} className="drum-strip" style={{ '--j': j, '--a': `${((j + 0.5) / STRIPS - 0.5) * CARD_DEG}deg` }}>
              <i style={loaded ? { backgroundImage: `url(${picture(m.id)})` } : undefined} />
              {isFront && <canvas />}
            </span>
          ))}
        </span>
        <h3 className="sr-only">{m.label}</h3>
        <p className="sr-only">{m.desc}</p>
        <span aria-hidden="true" className="drum-open">
          Open
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
        </span>
      </Link>
    </li>
  );
});

/* ── The dial: the drum seen from above, one mark per module ── */
const arc = (i, n) => {
  const [mid, half] = [90 - (i * 360) / n, 180 / n - 6.5];
  const p = (a) => `${(50 + 42 * Math.cos((a * Math.PI) / 180)).toFixed(2)} ${(50 + 42 * Math.sin((a * Math.PI) / 180)).toFixed(2)}`;
  return `M${p(mid - half)}A42 42 0 0 1 ${p(mid + half)}`;
};

const Cap = ({ d }) => (
  <svg aria-hidden="true" className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <path d={d < 0 ? 'M19 12H5m6-6-6 6 6 6' : 'M5 12h14m-6-6 6 6-6 6'} />
  </svg>
);

export default function ModuleWheel({ modules, title }) {
  const n = modules.length;
  const stage = useRef(null);
  const ring = useRef(null);
  const names = useRef(null);
  const dial = useRef(null);
  const deck = useRef(null);
  const drum = useRef(null);
  const [front, setFront] = useState(Math.max(0, lastFront));
  const [rest, setRest] = useState(-1); // the card standing in front, -1 while turning
  const [playing, setPlaying] = useState(-1);
  const [ready, setReady] = useState(false); // it has rolled in
  const [spoken, setSpoken] = useState('');

  const say = useCallback((i) => setSpoken(`${modules[i].label}, ${i + 1} of ${n}`), [modules, n]);

  // The arrow buttons are the arrow keys: they go down together.
  const press = useCallback((d) => {
    const cap = deck.current?.querySelector(`[data-d="${d}"]`);
    if (!cap) return;
    cap.dataset.pressed = '';
    clearTimeout(cap.up);
    cap.up = setTimeout(() => { delete cap.dataset.pressed; }, 150);
  }, []);

  useLayoutEffect(() => {
    const plates = [...names.current.children];
    const shown = plates.map(() => null);
    let gap = 0, dim = 0; // px between two names; how much the ones aside fade
    const onSize = () => {
      const css = getComputedStyle(names.current);
      gap = parseFloat(css.columnGap);
      dim = 1 - parseFloat(css.getPropertyValue('--aside'));
    };
    const onTurn = (at) => {
      dial.current.style.transform = `rotateX(58deg) rotate(${((at * 360) / n).toFixed(2)}deg)`;
      plates.forEach((el, i) => {
        const d = i + n * Math.round((at - i) / n) - at;
        const a = Math.abs(d);
        const on = a < 1.7;
        if (on !== shown[i]) { shown[i] = on; el.style.visibility = on ? '' : 'hidden'; }
        if (!on) return;
        const far = Math.min(1, a);
        el.style.transform = `translate3d(${(gap * d).toFixed(2)}px, 0, 0) scale(${(1 - far * 0.56).toFixed(4)})`;
        el.style.opacity = (1 - dim * Math.min(1, a * 1.7)).toFixed(3);
      });
    };
    drum.current = createDrum({
      stage: stage.current,
      ring: ring.current,
      slots: [...ring.current.children],
      start: Math.max(0, lastFront),
      rollIn: lastFront < 0 ? 1.6 : 0,
      onFront: setFront,
      onTurn,
      onSize,
      onRest: (i) => { setRest(i); if (i >= 0) setReady(true); },
      onKey: (d, focused) => { press(d); if (!focused) say(drum.current.current()); },
    });
    return () => {
      lastFront = drum.current.current();
      drum.current.destroy();
      drum.current = null;
    };
  }, [modules, n, press, say]);

  // A picture plays its moment when it comes to rest in front, and on hover.
  useEffect(() => {
    setPlaying(-1);
    if (rest < 0) return undefined;
    const t = setTimeout(() => setPlaying(rest), 260);
    return () => clearTimeout(t);
  }, [rest]);
  const done = useCallback(() => setPlaying(-1), []);
  const onOver = (e) => {
    if (rest < 0 || playing >= 0 || !canHover() || e.target.closest('[aria-current]') === null || e.target.closest('[aria-current]').contains(e.relatedTarget)) return;
    setPlaying(rest);
  };

  // The hint takes the rim and pulls; the arrow keys follow.
  const pushed = useRef(0);
  const hint = useCallback((step, x) => {
    drum.current?.pull(x * TUG);
    const d = step === 'keys' && Math.abs(x) > 0.05 ? -Math.sign(x) : 0;
    if (d && d !== pushed.current) press(d);
    pushed.current = d;
  }, [press]);

  const [back, next] = useMemo(() => [[-1, 'Previous module'], [1, 'Next module']].map(([d, label]) => (
    <Button key={d} data-d={d} className="mw-key" aria-label={label} icon={<Cap d={d} />} onClick={() => { say(drum.current.step(d)); press(d); }} />
  )), [press, say]);

  const hues = useMemo(() => [...new Set(modules.map((m) => m.hue))], [modules]);
  const near = (i) => ready || Math.min(Math.abs(i - front), n - Math.abs(i - front)) < 3;

  return (
    <div className="mw" style={{ '--hue': modules[front].hue }}>
      <div aria-hidden="true" className="mw-light">
        {hues.map((h) => <i key={h} style={{ '--hue': h }} data-on={h === modules[front].hue || undefined} />)}
      </div>
      <div className="mw-title">{title}</div>

      <div ref={stage} className="mw-stage">
        <div className="drum" data-rest={rest >= 0 || undefined}>
          <ul ref={ring} className="drum-ring" aria-label="Modules" onPointerOver={onOver}>
            {modules.map((m, i) => (
              <Card key={m.id} module={m} index={i} isFront={i === front} playing={i === playing} loaded={near(i)} onDone={done} />
            ))}
          </ul>
          <div className="mw-hint">
            <GestureHint
              id="explore-wheel"
              of={stage}
              bare
              caps={false}
              steps={['drag-x', 'keys']}
              say="Drag to spin the wheel, or use the left and right arrow keys. Enter opens the module in front."
              sayTouch="Swipe sideways to spin the wheel. Tap the module in front to open it."
              ready={ready}
              act={hint}
            />
          </div>
        </div>
        <div ref={names} aria-hidden="true" className="mw-names">
          {modules.map((m, i) => (
            <span key={m.id} className="mw-name">
              <Link data-slot={i} to={`/explore/${m.id}`} tabIndex={-1} draggable={false}>{m.label}</Link>
            </span>
          ))}
        </div>
        <div aria-hidden="true" className="mw-facts">
          {modules.map((m, i) => <p key={m.id} data-on={i === front || undefined}>{whole(m.desc)}</p>)}
        </div>
      </div>

      <div ref={deck} className="mw-deck">
        <div className="mw-turn">
          {back}
          <span aria-hidden="true" className="mw-dial">
            <svg ref={dial} viewBox="0 0 100 100">
              {modules.map((m, i) => (
                <g key={m.id} stroke={m.hue}>
                  <path d={arc(i, n)} />
                  <path d={arc(i, n)} data-on={i === front || undefined} />
                </g>
              ))}
            </svg>
          </span>
          {next}
        </div>
        <span aria-hidden="true" className="mw-room" />
      </div>
      <p className="sr-only" aria-live="polite">{spoken}</p>
    </div>
  );
}
