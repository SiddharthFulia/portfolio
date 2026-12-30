// Is the window "Missing a tool?" open? The address says so (#wish): a link can
// open it, Back closes it, and a reload keeps it.
import { useCallback, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { bringWords } from "./draft";

const WISH = "#wish";

export function useWish() {
  const { hash, state, key } = useLocation();
  const go = useNavigate();
  const open = hash === WISH;
  const now = useRef(null);
  now.current = { open, state };
  const leaving = useRef(false); // Back takes a moment: a second press would leave the page
  useEffect(() => { leaving.current = false; }, [key]);

  const ask = useCallback((words) => {
    if (now.current.open) return;
    if (words) bringWords(words);
    go({ search: window.location.search, hash: WISH }, { state: { ...now.current.state, asked: true }, preventScrollReset: true });
  }, [go]);
  const close = useCallback(() => {
    if (!now.current.open || leaving.current) return;
    leaving.current = true;
    if (now.current.state?.asked) go(-1);
    else go({ search: window.location.search, hash: "" }, { state: now.current.state, replace: true, preventScrollReset: true });
  }, [go]);
  return { open, ask, close };
}
