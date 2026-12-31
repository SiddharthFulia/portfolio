// Chooses how the modules are shown: the wheel, or all of them at once. The
// grid is always one press away, is remembered, and is the only version for
// visitors who asked for reduced motion. Low-end devices start with it. The
// switch belongs to both and stands in the same corner of the window in both, so
// it never moves under the hand that presses it.
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import CategoryRail from '../../redesign/ui/CategoryRail';
import { jumpTo } from '../../redesign/ui/underHeader';
import { useLenis } from '../../redesign/motion/SmoothScroll';
import { getTier } from '../../../lib/perfTier';
import ModuleWheel from './ModuleWheel';

const KEY = 'explore-view';
const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

const still = {
  query: () => window.matchMedia('(prefers-reduced-motion: reduce)'),
  subscribe(cb) {
    const mq = still.query();
    mq.addEventListener('change', cb);
    return () => mq.removeEventListener('change', cb);
  },
  get: () => still.query().matches,
};

const VIEWS = [
  ['wheel', 'Wheel', <path key="w" d="M4 8.5C4 6.600 7.600 5 12 5s8 1.600 8 3.500v7c0 1.900-3.600 3.500-8 3.500s-8-1.600-8-3.500zM4 8.500C4 10.400 7.600 12 12 12s8-1.600 8-3.500M9 11.700v7M15 11.700v7" />],
  ['grid', 'Grid', <path key="g" d="M5 5h5.500v5.500H5zM13.500 5H19v5.500h-5.500zM5 13.500h5.500V19H5zM13.500 13.500H19V19h-5.500z" />],
];

const OPTIONS = VIEWS.map(([key, name, icon]) => ({
  key, name, title: name,
  label: <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinejoin="round" strokeLinecap="round">{icon}</svg>,
}));

export default function ModulePicker({ modules, title, grid }) {
  const reduced = useSyncExternalStore(still.subscribe, still.get);
  // The tier is read once: it can drop later, and swapping the layout under
  // someone's hands would be worse than a wheel that costs nothing at rest.
  const [choice, setChoice] = useState(() => saved() ?? (getTier() === 'low' ? 'grid' : 'wheel'));

  const lenis = useLenis();

  const pick = (view) => {
    setChoice(view);
    try { localStorage.setItem(KEY, view); } catch { /* private mode */ }
  };

  const view = reduced ? 'grid' : choice;
  // Pressed from further down: the other layout starts at its top.
  const was = useRef(view);
  useLayoutEffect(() => {
    if (was.current === view) return;
    was.current = view;
    if (window.scrollY) jumpTo(0, lenis);
  }, [view, lenis]);

  return (
    <section aria-label="Pick a module" data-own-corner={reduced ? undefined : ''}>
      {view === 'wheel'
        ? <ModuleWheel modules={modules} title={title} />
        : <div className="mg">{title}{grid}</div>}
      {!reduced && <div className="mp-switch"><CategoryRail label="Layout" className="view-switch" options={OPTIONS} value={view} onChange={pick} /></div>}
    </section>
  );
}
