// Chooses how the modules are shown: the wheel, or the plain grid. The grid is
// always one press away, is remembered, and is the only version for visitors
// who asked for reduced motion. Low-end devices start with it.
import { useState, useSyncExternalStore } from 'react';
import { Button } from '../../ui';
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

export default function ModulePicker({ modules, grid }) {
  const reduced = useSyncExternalStore(still.subscribe, still.get);
  // The tier is read once: it can drop later, and swapping the layout under
  // someone's hands would be worse than a wheel that costs nothing at rest.
  const [choice, setChoice] = useState(() => saved() ?? (getTier() === 'low' ? 'grid' : 'wheel'));

  const pick = (view) => {
    setChoice(view);
    try { localStorage.setItem(KEY, view); } catch { /* private mode */ }
  };

  const view = reduced ? 'grid' : choice;

  return (
    <section aria-label="Pick a module" className="pb-24">
      {!reduced && (
        <div className="mx-auto mb-5 flex max-w-container items-center justify-between gap-4 px-6">
          <p className="text-caption text-ink-2">
            {view === 'grid' ? 'All modules at a glance.' : (
              <>
                <span className="[@media(hover:none)]:hidden">Drag to spin, or use the arrow keys.</span>
                <span className="hidden [@media(hover:none)]:inline">Swipe sideways to spin.</span>
              </>
            )}
          </p>
          <div role="group" aria-label="Layout" className="flex shrink-0 gap-1">
            {['wheel', 'grid'].map((v) => (
              <Button
                key={v}
                variant={view === v ? 'tonal' : 'subtle'}
                className="!min-h-[44px] !rounded-full !px-4 capitalize"
                aria-pressed={view === v}
                onClick={() => pick(v)}
              >
                {v}
              </Button>
            ))}
          </div>
        </div>
      )}
      {view === 'wheel'
        ? <ModuleWheel modules={modules} />
        : <div className="mx-auto max-w-container px-6">{grid}</div>}
    </section>
  );
}
