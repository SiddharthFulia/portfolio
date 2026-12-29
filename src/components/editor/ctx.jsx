// What the parts of the editor share: the store, the player and the actions.
import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';

const Kit = createContext(null);
export const KitProvider = Kit.Provider;
export const useKit = () => useContext(Kit);

const shallow = (a, b) => {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => Object.is(a[k], b[k]));
};

/** Reads from the store; re-renders only when the picked value changes. Objects and arrays are compared one level deep. */
export function useEditor(pick) {
  const { store } = useKit();
  const last = useRef(null);
  const read = useCallback(() => {
    const next = pick(store.get());
    if (last.current && shallow(last.current.value, next)) return last.current.value;
    last.current = { value: next };
    return next;
  }, [store, pick]);
  return useSyncExternalStore(store.subscribe, read);
}

/** Calls `fn(seconds)` on every change of the playhead, without rendering. */
export function usePlayhead(fn, deps = []) {
  const { player } = useKit();
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    ref.current(player.time);
    return player.on('time', (t) => ref.current(t));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player, ...deps]);
}

/** The playhead as state, for controls that show a value at that moment. Rests while playing. */
export function useTime() {
  const { player } = useKit();
  const [t, setT] = useState(player.time);
  usePlayhead((now) => { if (!player.playing) setT(now); });
  useEffect(() => player.on('state', () => setT(player.time)), [player]);
  return t;
}

export function useMedia(query) {
  const [hit, setHit] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setHit(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [query]);
  return hit;
}
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
