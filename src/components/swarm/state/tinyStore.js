import { useSyncExternalStore } from 'react';

// State that lives outside React, so a stream keeps going when the page
// remounts and only the parts that read a changed value render again.
export function createStore(initial) {
  let state = initial;
  const listeners = new Set();
  return {
    get: () => state,
    set(patch) {
      const next = typeof patch === 'function' ? patch(state) : { ...state, ...patch };
      if (next === state) return;
      state = next;
      listeners.forEach((l) => l());
    },
    subscribe(l) { listeners.add(l); return () => listeners.delete(l); },
  };
}

// `select` must return a value that is stable while the state is unchanged.
export const useStore = (store, select = (s) => s) =>
  useSyncExternalStore(store.subscribe, () => select(store.get()));
