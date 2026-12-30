// Keys that belong to a whole tool: the space bar of a timer, Enter for a lap.
//
// A button keeps the focus after a click and would take the next key for itself:
// Start with the mouse, then Enter for a lap, and the watch stopped. So a button
// that was clicked with a mouse or a finger gives up the keys the tool has a use
// for. Reached with Tab it stays what it is, and all other keys stay its own.
import { useCallback, useEffect, useRef } from "react";

const TAKEN = "a, input:not([type=range]), select, textarea, summary, [role=dialog], [role=listbox], [role=combobox], [contenteditable=true]";

/** → free(target): nothing there wants the key. A clicked button lets go of the focus then. */
export function useFreeKeys() {
  const clicked = useRef(null);
  useEffect(() => {
    const click = (e) => { clicked.current = e.detail ? e.target.closest?.("button") : null; };
    const leave = () => { clicked.current = null; };
    document.addEventListener("click", click);
    document.addEventListener("focusout", leave);
    return () => { document.removeEventListener("click", click); document.removeEventListener("focusout", leave); };
  }, []);
  return useCallback((target) => {
    if (target.closest?.(TAKEN)) return false;
    const button = target.closest?.("button");
    if (!button) return true;
    if (button !== clicked.current) return false;
    button.blur(); // or Firefox still presses it when the key comes up
    return true;
  }, []);
}

/** `act` is { space, enter }: what these keys do wherever nothing else wants them. */
export function usePageKeys(act) {
  const now = useRef(act);
  now.current = act;
  const free = useFreeKeys();
  useEffect(() => {
    const press = (e) => {
      const run = now.current[{ " ": "space", Enter: "enter" }[e.key]];
      if (!run || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !free(e.target)) return;
      e.preventDefault();
      run();
    };
    document.addEventListener("keydown", press);
    return () => document.removeEventListener("keydown", press);
  }, [free]);
}
