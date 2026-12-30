import { useCallback, useSyncExternalStore } from 'react';

/** Is this media query true right now? */
export default function useMedia(query) {
  const subscribe = useCallback((l) => {
    const m = window.matchMedia(query);
    m.addEventListener('change', l);
    return () => m.removeEventListener('change', l);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}
