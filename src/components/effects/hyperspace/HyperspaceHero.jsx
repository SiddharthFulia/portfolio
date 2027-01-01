// HyperspaceHero: the top of /contact. You land inside a tunnel of light that
// is already moving, gathers speed as you arrive, bends a little toward the
// pointer and settles to a cruise. The words are plain HTML in its quiet
// centre; the tunnel runs on behind whatever follows and fades out there.
//
// Reduced motion and low-end devices get the same tunnel as one still picture,
// and without WebGL its rays are drawn in CSS.
import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { getTier } from '../../../lib/perfTier';
import { whenSmooth } from '../afterPaint';
import { mountTunnel } from './drive';
import './hyperspace.css';

// slow: somebody is writing, so the tunnel eases off and stays out of the way.
export default function HyperspaceHero({ children, slow = false }) {
  const stage = useRef(null), host = useRef(null), glow = useRef(null), words = useRef(null), flight = useRef(null), eased = useRef(slow);
  const reduce = useReducedMotion();
  const [low, setLow] = useState(() => getTier() === 'low');
  const [noGl, setNoGl] = useState(false);
  const still = reduce || low;

  // The device tier can drop while the page is open.
  useEffect(() => {
    const seen = new MutationObserver(() => setLow(getTier() === 'low'));
    seen.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tier'] });
    return () => seen.disconnect();
  }, []);

  useEffect(() => {
    const els = { stage: stage.current, host: host.current, glow: glow.current, words: words.current };
    let gone = false;
    const cancel = whenSmooth(async () => {
      const made = await mountTunnel(els, { still, onLost: () => setNoGl(true), gone: () => gone });
      if (gone) { made?.stop(); return; }
      if (!made) { setNoGl(true); return; }
      made.slow(eased.current);
      flight.current = made;
    });
    return () => { gone = true; cancel(); flight.current?.stop(); flight.current = null; };
  }, [still]);

  useEffect(() => { eased.current = slow; flight.current?.slow(slow); }, [slow, still]);

  return (
    <div className='hyperspace'>
      <div ref={stage} aria-hidden className='hyperspace-stage' data-rays={noGl ? '' : undefined}>
        <div ref={glow} className='hyperspace-glow' />
        <div ref={host} />
      </div>
      <div ref={words} className='hyperspace-words'>{children}</div>
    </div>
  );
}
