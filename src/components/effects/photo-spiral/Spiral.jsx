// The section itself: words, links and the stage. The renderer and its pictures
// live in engine.js; the WebGL context exists only while the section is near.
// Reduced motion, low-end devices and browsers without WebGL get a still.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { PLACE, REDUCE, isCalm } from './calm';
import Still from './Still';
import { things } from './pictures/summary.json';
import './photo-spiral.css';

export default function Spiral() {
  const [calm, setCalm] = useState(isCalm);
  const track = useRef(null), end = useRef(null), els = useRef({}), left = useRef(null);
  const navigate = useNavigate(), { key } = useLocation(), arrived = useNavigationType();
  const el = (id) => (node) => { els.current[id] = node; };

  const giveUp = () => { left.current = end.current.getBoundingClientRect().top; setCalm(true); };

  useEffect(() => {
    const mq = window.matchMedia(REDUCE);
    const on = () => (mq.matches ? giveUp() : setCalm(isCalm()));
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // Without the long scroll the page gets shorter: keep the visitor in place.
  useLayoutEffect(() => {
    const was = left.current, box = track.current.getBoundingClientRect();
    left.current = null;
    if (was === null || box.top >= 0) return;
    const past = was < window.innerHeight * 0.6;
    window.scrollBy({ top: past ? end.current.getBoundingClientRect().top - was : box.top, behavior: 'instant' });
  }, [calm]);

  // Back from a picture's page: return to the same place in the fall.
  useEffect(() => {
    let place = null;
    try { place = JSON.parse(sessionStorage.getItem(PLACE)); } catch { /* storage is off */ }
    if (arrived !== 'POP' || place?.key !== key) return undefined;
    sessionStorage.removeItem(PLACE);
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (track.current) window.scrollBy({ top: track.current.getBoundingClientRect().top + place.into, behavior: 'instant' });
      });
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (calm) return undefined;
    let stop = null, wanted = false, close = false, timer = 0;
    const leave = () => { clearTimeout(timer); wanted = false; stop?.(); stop = null; };
    const start = () => {
      if (wanted) return;
      wanted = true;
      import('./engine')
        .then((m) => { if (wanted && !stop) stop = m.mount({ track: track.current, next: end.current.nextElementSibling, ...els.current }, { onFail: giveUp }); })
        .catch(() => { if (wanted) giveUp(); });
    };
    // Gives the context back soon after leaving, also when the page rests at the
    // top (on a large screen that is near), and at once when really far away.
    const check = () => {
      clearTimeout(timer);
      if (close) start();
      const resting = window.scrollY === 0 && track.current.getBoundingClientRect().top >= window.innerHeight;
      if (wanted && (!close || resting)) timer = setTimeout(leave, 2500);
    };
    const near = new IntersectionObserver((entries) => { close = entries.at(-1).isIntersecting; check(); }, { rootMargin: '100% 0px' });
    const far = new IntersectionObserver((entries) => { if (!entries.at(-1).isIntersecting) leave(); }, { rootMargin: '200% 0px' });
    const moves = ['wheel', 'touchmove', 'scroll'];
    near.observe(track.current); far.observe(track.current);
    moves.forEach((type) => window.addEventListener(type, check, { passive: true }));
    return () => {
      near.disconnect(); far.disconnect(); leave();
      moves.forEach((type) => window.removeEventListener(type, check));
    };
  }, [calm]);

  const remember = () => {
    try { sessionStorage.setItem(PLACE, JSON.stringify({ key, into: -track.current.getBoundingClientRect().top })); } catch { /* storage is off */ }
  };
  const open = (e) => {
    const to = e.currentTarget.getAttribute('href');
    if (!to) return;
    remember();
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };
  const skip = (e) => {
    e.preventDefault();
    end.current.scrollIntoView({ block: 'start', behavior: 'instant' });
    end.current.focus({ preventScroll: true });
  };

  return (
    <>
      <section ref={track} className="ps-track" data-calm={calm || undefined} aria-labelledby="spiral-title">
        <div ref={el('stage')} className="ps-stage">
          <div ref={el('glow')} className="ps-glow" aria-hidden><div ref={el('iris')} className="ps-iris" /></div>
          {calm && <Still />}
          <div ref={el('host')} className="ps-host" aria-hidden />
          <div ref={el('scrim')} className="ps-scrim" aria-hidden />
          {!calm && (
            // Which page this leads to depends on the picture under the pointer. It is
            // for pointers only, so it never takes the keyboard focus.
            // eslint-disable-next-line jsx-a11y/anchor-is-valid
            <a ref={el('link')} className="ps-link" tabIndex={-1} aria-hidden="true" onMouseDown={(e) => !e.button && e.preventDefault()} onClick={open}>
              <span ref={el('name')} className="ps-name"> </span>
            </a>
          )}
          <div ref={el('words')} className="ps-words">
            <h2 id="spiral-title" className="text-h1">
              {things} things <span className="serif-accent text-grad">built here</span>
            </h2>
            <p>{calm ? 'Every one of them is a page you can open.' : 'Every picture opens a page. Scroll to fall in.'}</p>
            <a href="#workbench" className="ps-list">Browse them as a list</a>
          </div>
          {!calm && <a href="#selected-work" className="ps-skip" onClick={skip}>Skip</a>}
        </div>
      </section>
      <div ref={end} id="selected-work" tabIndex={-1} className="ps-end" />
    </>
  );
}
