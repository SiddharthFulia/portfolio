// Brings the live card to the page: when it may run, where the sections are,
// and what pointer and theme do to it. `still` says that pictures are shown
// instead: reduced motion, a weak device, or no WebGL.
import { useEffect, useRef, useState } from 'react';
import { hasWebGL } from '../../WebGLBoundary';
import { afterPaint } from '../afterPaint';
import { CUES } from './cues';
import { createSound } from './sound';

const loadEngine = () => import('./engine'); // brings three.js with it
const root = () => document.documentElement;
const readTheme = () => (root().dataset.theme === 'light' ? 'light' : 'dark');
const readCalm = () => root().dataset.tier === 'low' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function useRootState() {
  const [state, set] = useState(() => ({ theme: readTheme(), calm: readCalm() }));
  useEffect(() => {
    const read = () => set((s) => {
      const next = { theme: readTheme(), calm: readCalm() };
      return next.theme === s.theme && next.calm === s.calm ? s : next;
    });
    const watch = new MutationObserver(read);
    watch.observe(root(), { attributes: true, attributeFilter: ['data-theme', 'data-tier'] });
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    mq.addEventListener('change', read);
    read();
    return () => { watch.disconnect(); mq.removeEventListener('change', read); };
  }, []);
  return state;
}

/** Scroll position of every cue of the camera script. */
const measure = (story) => CUES.map(({ in: name, at }) => {
  const el = story.querySelector(`[data-scene="${name}"]`);
  return el.getBoundingClientRect().top + window.scrollY + at * Math.max(0, el.offsetHeight - window.innerHeight);
});

/** The pointer turns the light. A phone does it by being tilted. */
function followPointer(engine, signal) {
  const clamp = (v) => Math.max(-1, Math.min(1, v));
  window.addEventListener('pointermove', (e) => engine.aim((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1), { passive: true, signal });
  const needsAsking = typeof window.DeviceOrientationEvent?.requestPermission === 'function';
  if (needsAsking || !window.matchMedia('(pointer: coarse)').matches) return;
  window.addEventListener('deviceorientation', (e) => { if (e.gamma !== null) engine.aim(clamp(e.gamma / 28), clamp((e.beta - 45) / 34)); }, { signal });
}

/**
 * story    the element around all sections the card is behind
 * canvas   where it is drawn; the veil behind the words is the element after it
 * ring     (share) the ring of the button, 0 to 1
 * labels   ref to { measure(), place(points, apart, spread) }
 */
export function useMachine({ story, canvas, ring, labels, soundOn }) {
  const { theme, calm } = useRootState();
  const [failed, setFailed] = useState(false);
  const [triangles, setTriangles] = useState(0); // more than none once the scene stands
  const [on, setOn] = useState(false);
  const engine = useRef(null), sound = useRef(null), held = useRef(false);
  const still = calm || failed;
  const latest = useRef({});
  latest.current = { theme, soundOn };
  // Fetched while the page is still rendering, so it is there once the text has painted.
  useState(() => { if (!readCalm()) loadEngine().catch(() => {}); });

  useEffect(() => {
    if (still) return undefined;
    const abort = new AbortController(), { signal } = abort;
    const own = createSound(latest.current.soundOn);
    sound.current = own;
    let sizes, seen;
    const fail = () => { if (!signal.aborted) setFailed(true); };

    const cancel = afterPaint(async () => {
      if (!hasWebGL()) { fail(); return; }
      try {
        const { createEngine } = await loadEngine();
        const phone = window.matchMedia('(pointer: coarse)').matches && Math.min(window.innerWidth, window.innerHeight) < 600;
        const made = await createEngine({
          canvas: canvas.current, veil: canvas.current.nextSibling, theme: latest.current.theme, phone, shadows: root().dataset.tier !== 'mid', sound: own,
          onHold: ring, onPower: setOn, onLabels: (...a) => labels.current.place(...a), onLost: fail, gone: () => signal.aborted,
        });
        if (!made) return;
        engine.current = made;
        made.paint(latest.current.theme);
        const fit = () => {
          made.resize(canvas.current.clientWidth, canvas.current.clientHeight);
          made.setMarks(measure(story.current));
          labels.current.measure();
        };
        sizes = new ResizeObserver(fit);
        sizes.observe(canvas.current);
        sizes.observe(story.current);
        fit();
        // Out of sight it rests, and is hidden: the footer of the site lets the background through.
        seen = new IntersectionObserver((entries) => {
          const here = entries.at(-1).isIntersecting;
          made.setSeen(here);
          canvas.current?.toggleAttribute('data-away', !here);
        });
        seen.observe(story.current);
        followPointer(made, signal);
        if (held.current) made.hold(true); // pressed before it was there
        setTriangles(made.triangles);
      } catch { fail(); }
    });

    return () => {
      abort.abort();
      cancel();
      sizes?.disconnect();
      seen?.disconnect();
      engine.current?.dispose();
      engine.current = null;
      own.dispose();
      setTriangles(0);
      setOn(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still]);

  useEffect(() => { engine.current?.paint(theme); }, [theme]);
  useEffect(() => { sound.current?.set(soundOn); }, [soundOn, still]);

  return {
    theme, still, triangles, on,
    press: (v) => { held.current = v; engine.current?.hold(v); },
    toggle: () => { if (engine.current) engine.current.setPower(!on, true); else setOn(!on); },
    drawing: (v) => engine.current?.setBlueprint(v),
  };
}
