// PondRipple: the page is a pond. Rings run from the pointer or finger, a click
// drops a stone, every key typed into a field a small one, and now and then one
// falls by itself. A layer behind the content of the page that holds it; it
// takes no clicks. A heading with the class "pond-over" lies under the water
// and bends with it while a ring passes.
//
// Started once the heading is in. Reduced motion, weak devices and browsers
// without float textures get rings carved in stone instead.
import { useEffect, useRef, useState } from 'react';
import { afterPaint } from '../afterPaint';
import { useCalm } from '../useCalm';
import './pond.css';

const RINGS = Array.from({ length: 9 }, (_, i) => 62 + i * 25 + i * i * 1.7);

export default function PondRipple() {
  const layer = useRef(null), box = useRef(null);
  const [failed, setFailed] = useState(false);
  const calm = useCalm() || failed;

  useEffect(() => {
    if (calm) return undefined;
    let gone = false, stop = null;
    const cancel = afterPaint(async () => {
      try {
        const root = layer.current.parentElement, { startPond } = await import('./engine');
        // The words come in first: compiling the shaders meanwhile would hold them up.
        await Promise.allSettled((root.querySelector('h1')?.getAnimations({ subtree: true }) || []).map((a) => a.finished));
        if (gone) return;
        const end = await startPond({ root, box: box.current, gone: () => gone, onFail: () => setFailed(true) });
        if (gone) end?.(); else stop = end;
      } catch { if (!gone) setFailed(true); }
    });
    return () => { gone = true; cancel(); stop?.(); };
  }, [calm]);

  return (
    <div ref={layer} aria-hidden className="pond">
      {calm ? (
        <svg className="pond-still" viewBox="-460 -460 920 920">
          <defs>
            <radialGradient id="pond-stone" cx="36%" cy="28%" r="80%"><stop offset="0" className="pond-hi" /><stop offset="1" className="pond-lo" /></radialGradient>
          </defs>
          {RINGS.map((r, i) => (
            <g key={r} fill="none" strokeWidth={7 - i * 0.45} opacity={1 - i * 0.1}>
              <circle r={r} cx="2.5" cy="3" className="pond-dark" /><circle r={r} cx="-1.5" cy="-2" className="pond-light" />
            </g>
          ))}
          <path d="M-33-8C-31-27-9-34 11-30 31-26 39-12 35 5 31 22 11 28-9 26-27 24-35 10-33-8Z" fill="url(#pond-stone)" />
        </svg>
      ) : <div ref={box} className="pond-box" />}
    </div>
  );
}
