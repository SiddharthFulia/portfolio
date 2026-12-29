import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { getTier } from '../../../lib/perfTier';

export function useMedia(query) {
  const subscribe = useCallback((l) => {
    const m = window.matchMedia(query);
    m.addEventListener('change', l);
    return () => m.removeEventListener('change', l);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/** True when movement should be skipped: the person asked for less, or the device is slow. */
export const isCalm = () => getTier() === 'low' || reducedMotion.matches;

/** Stays true for a moment after `on` ends, so what is leaving can leave gracefully. */
export function useLinger(on, ms) {
  const [held, setHeld] = useState(on);
  useEffect(() => {
    if (on) { setHeld(true); return undefined; }
    const t = setTimeout(() => setHeld(false), ms);
    return () => clearTimeout(t);
  }, [on, ms]);
  return on || (held && !isCalm());
}

/**
 * Text arrives in bursts; this lets it out evenly so reading feels smooth.
 * The further behind it is, the faster it goes, so it never lags the network.
 */
export function usePacedText(target, live) {
  const [length, setLength] = useState(target.length);
  const state = useRef({ target, length: target.length, frame: 0, at: 0 }).current;
  state.target = target;
  if (state.length > target.length) state.length = target.length;   // the answer started over

  useEffect(() => {
    if (!live || isCalm()) return undefined;
    const gap = getTier() === 'high' ? 36 : 50;   // ms between renders
    const step = (now) => {
      const behind = state.target.length - state.length;
      if (behind > 0 && now - state.at >= gap) {
        state.at = now;
        let next = state.length + Math.min(behind, Math.max(3, Math.ceil(behind * 0.28)));
        // Up to the end of a word, so words arrive whole.
        const space = state.target.slice(next, next + 24).search(/\s/);
        if (space >= 0) next += space + 1;
        const code = state.target.charCodeAt(next - 1);
        if (code >= 0xd800 && code <= 0xdbff) next += 1;   // never cut an emoji in half
        state.length = next;
        setLength(next);
      }
      state.frame = state.length < state.target.length ? requestAnimationFrame(step) : 0;
    };
    if (!state.frame && state.length < target.length) state.frame = requestAnimationFrame(step);
    return undefined;
  }, [target, live, state]);

  useEffect(() => {
    if (live) return undefined;
    cancelAnimationFrame(state.frame);
    state.frame = 0;
    state.length = state.target.length;
    return undefined;
  }, [live, state]);
  useEffect(() => () => { cancelAnimationFrame(state.frame); state.frame = 0; }, [state]);

  return !live || isCalm() ? target : target.slice(0, length);
}

const NEAR = 40;

/**
 * Keeps a scroller at its end while content grows, but only for someone who is
 * already there. Scrolling up lets go, and so does opening something to read;
 * coming back to the end holds on again.
 */
export function useStickToEnd(resetKey) {
  const scroller = useRef(null);
  const content = useRef(null);
  const [away, setAway] = useState(false);
  const s = useRef({ held: true, top: 0, frame: 0, touching: false, at: 0 }).current;

  const glide = useCallback((jump) => {
    if (s.frame) return;
    const step = (now) => {
      s.frame = 0;
      const el = scroller.current;
      if (!el || !s.held || s.touching) return;
      if (!jump && now - s.at < 7) { s.frame = requestAnimationFrame(step); return; }     // 120 steps a second are plenty
      const gap = el.scrollHeight - el.clientHeight - el.scrollTop;
      if (gap < 1) return;
      const far = jump || gap > el.clientHeight || isCalm();
      // By time, not by frame: the same glide on a 60 Hz and a 240 Hz screen.
      const passed = now - s.at < 64 ? now - s.at : 16;
      s.at = now;
      el.scrollTop += far ? gap : Math.max(1, gap * (1 - Math.exp(-passed / 58)));
      s.top = el.scrollTop;
      if (!far) s.frame = requestAnimationFrame(step);
    };
    if (jump) step(performance.now()); else s.frame = requestAnimationFrame(step);
  }, [s]);

  const toEnd = useCallback((jump) => { s.held = true; setAway(false); glide(jump); }, [s, glide]);

  useLayoutEffect(() => { s.held = true; setAway(false); glide(true); }, [resetKey, s, glide]);

  useEffect(() => {
    const el = scroller.current;
    const gapOf = () => el.scrollHeight - el.clientHeight - el.scrollTop;
    const letGo = () => { s.held = false; };
    const onScroll = () => {
      const gap = gapOf();
      if (el.scrollTop < s.top - 2 && gap > NEAR) s.held = false;
      else if (gap <= NEAR) s.held = true;
      s.top = el.scrollTop;
      setAway(!s.held && gap > 120);
    };
    const onWheel = (e) => { if (e.deltaY < 0 && el.scrollHeight > el.clientHeight) letGo(); };
    const onTouch = (e) => { s.touching = e.touches.length > 0; if (!s.touching && s.held) glide(); };
    let opened = 0;
    const onOpen = (e) => {
      if (!e.target.closest('[aria-expanded="false"]')) return;
      letGo();
      clearTimeout(opened);
      opened = setTimeout(() => { if (gapOf() <= NEAR) s.held = true; }, 400);   // it all fitted
    };
    const grown = new ResizeObserver(() => {
      if (s.held) glide(); else setAway(gapOf() > 120);
    });
    grown.observe(content.current);
    grown.observe(el);
    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('wheel', onWheel, { passive: true });
    el.addEventListener('click', onOpen, true);
    el.addEventListener('touchstart', onTouch, { passive: true });
    el.addEventListener('touchend', onTouch, { passive: true });
    el.addEventListener('touchcancel', onTouch, { passive: true });
    return () => {
      grown.disconnect();
      clearTimeout(opened);
      cancelAnimationFrame(s.frame);
      s.frame = 0;
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('click', onOpen, true);
      el.removeEventListener('touchstart', onTouch);
      el.removeEventListener('touchend', onTouch);
      el.removeEventListener('touchcancel', onTouch);
    };
  }, [s, glide]);

  return { scroller, content, away, toEnd };
}

/** Height of the on-screen keyboard, which the layout viewport ignores. */
export function useKeyboardInset(ref) {
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return undefined;
    const update = () => {
      // Pinch zoom also shrinks the visual viewport; that is not a keyboard.
      const covered = view.scale > 1.05 ? 0 : window.innerHeight - view.height - view.offsetTop;
      const inset = covered > 100 ? Math.round(covered) : 0;
      ref.current?.style.setProperty('--sw-keyboard', `${inset}px`);
      ref.current?.toggleAttribute('data-keyboard', inset > 0);
    };
    update();
    view.addEventListener('resize', update);
    view.addEventListener('scroll', update);
    return () => { view.removeEventListener('resize', update); view.removeEventListener('scroll', update); };
  }, [ref]);
}
