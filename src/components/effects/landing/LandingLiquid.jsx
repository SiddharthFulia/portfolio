// LandingLiquid: the home hero's signature. The first frame of the film is a
// liquid surface; under it lies the same room with everything assembled and
// switched on. On landing the liquid bursts out of the chip once, then the
// pointer opens it. A layer between the film and the text: it takes no clicks.
//
// Loaded after the first frame has painted. Reduced motion, slow devices and
// browsers without WebGL2 get StillPools instead.
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { whenSmooth } from '../afterPaint';
import { LIQUID_GONE } from './useFilm';

const StillPools = lazy(() => import('./StillPools'));

// The room settles into place with the first paint; this needs no script. Kept
// inline because a stylesheet of its own would hold the whole page chunk back.
const CSS = `
@keyframes landing-settle { from { transform: scale(1.09); } to { transform: none; } }
@keyframes landing-fade { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: no-preference) {
  html:not([data-tier="low"]) .landing-scene { animation: landing-settle 1.9s cubic-bezier(0.16, 1, 0.3, 1) both; }
}
.landing-still { animation: landing-fade 500ms ease-out backwards; }
@media (max-aspect-ratio: 0.999) { .landing-wide { display: none; } }
@media (min-aspect-ratio: 1/1) { .landing-tall { display: none; } }
`;

const isCalm = () => {
  try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch { /* old browser */ }
  return document.documentElement.dataset.tier === 'low';
};

// Reduced motion can be switched, and the device tier can drop, while the page is open.
function useCalm() {
  const [calm, setCalm] = useState(isCalm);
  useEffect(() => {
    const check = () => setCalm(isCalm());
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    mq.addEventListener('change', check);
    const seen = new MutationObserver(check);
    seen.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tier'] });
    check();
    return () => { mq.removeEventListener('change', check); seen.disconnect(); };
  }, []);
  return calm;
}

// The first frame gets the network to itself; then the liquid's two files load
// while the page paints, and nothing heavy runs until that paint is out.
const loaded = (img) => (!img || img.complete ? null : new Promise((r) => {
  img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true });
}));
const painted = () => new Promise(whenSmooth);
const loadFilm = async (url) => createImageBitmap(await (await fetch(url, { priority: 'high' })).blob());

export default function LandingLiquid({ film, rootRef, posterRef, contentRef, progressRef }) {
  const hostRef = useRef(null);
  const [failed, setFailed] = useState(false);
  const calm = useCalm() || failed;

  useEffect(() => {
    if (calm) return undefined;
    let dead = false, stop = null;
    const gone = () => dead;
    const fail = () => { if (!dead) setFailed(true); };
    (async () => {
      await loaded(posterRef.current);
      if (dead) return;
      const [{ startStage }, picture] = await Promise.all([import('./stage'), loadFilm(film), painted()]);
      if (!dead) {
        stop = await startStage({
          root: rootRef.current, host: hostRef.current, content: contentRef.current,
          film: picture, playing: () => progressRef.current > 0, live: () => progressRef.current < LIQUID_GONE, gone, onFail: fail,
        });
        if (dead) stop?.();
      }
      picture.close();
    })().catch(fail);
    return () => { dead = true; stop?.(); };
  }, [calm, film, rootRef, posterRef, contentRef, progressRef]);

  return (
    <>
      <style>{CSS}</style>
      {calm
        ? <Suspense fallback={null}><StillPools film={film} /></Suspense>
        : <div ref={hostRef} aria-hidden className="pointer-events-none absolute inset-0" />}
    </>
  );
}
