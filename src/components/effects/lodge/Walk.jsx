// The house on a stage that stands still while the page scrolls underneath:
// the scroll takes you from the snow into the lounge, and from there you walk
// with the card, the labels in the room, the arrow keys or the Back button.
// The room is in the address (?room=study).
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../ui';
import { useLenis } from '../../redesign/motion/SmoothScroll';
import { afterPaint } from '../afterPaint';
import { getTier } from '../../../lib/perfTier';
import { createWalk } from './engine';
import { HOUSE, ROOMS } from './rooms';
import { moveTitle } from './title';
import Card from './Card';
import Picture from './Picture';
import useRoomKeys from './useRoomKeys';

const easeInOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export default function Walk({ room, onFail }) {
  const navigate = useNavigate(), lenis = useLenis();
  const track = useRef(null), stage = useRef(null), canvas = useRef(null), way = useRef(null);
  const sky = useRef(null), name = useRef(null), intro = useRef(null), heading = useRef(null), shade = useRef(null);
  const spots = useRef(new Map()), walk = useRef(null), live = useRef({});
  const [ready, setReady] = useState(false);
  const [began] = useState(room);           // where you came in: null is outside
  const [shown, setShown] = useState(room); // the room whose card is open
  const [busy, setBusy] = useState(null);   // the room you are walking to
  live.current = { room, lenis, onFail };

  const to = useCallback((id, opts) => navigate({ search: id ? `?room=${id}` : '' }, opts), [navigate]);

  // ── Scroll ──
  const scrollTo = useCallback((y, seconds) => {
    const { lenis: l } = live.current;
    l?.resize(); // it may still know the length of the page before
    if (!seconds) { l?.scrollTo(y, { immediate: true, force: true }); window.scrollTo({ top: y, behavior: 'instant' }); return; }
    if (l) l.scrollTo(y, { duration: seconds, easing: easeInOut });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const quit = new AbortController(), { signal } = quit;
    const start = afterPaint(() => {
      const { room: from } = live.current;
      walk.current = createWalk(
        { canvas: canvas.current, stage: stage.current, shade: shade.current, track: track.current, spots: () => spots.current, run: () => way.current.offsetHeight, card: () => stage.current.querySelector('.lodge-card'), title: (...a) => moveTitle(sky.current, name.current, intro.current, ...a) },
        {
          ready: () => {
            setReady(true);
            // Somebody may have walked on while the pictures were loading.
            const { room: now } = live.current;
            if (now && now !== from && (from || now !== 'lounge')) walk.current.enter(now);
          },
          failed: () => live.current.onFail(),
          at: (id) => { setShown(id); setBusy(null); },
          moved: () => scrollTo(track.current.offsetTop + way.current.offsetHeight + 2),
          arrived: (inside) => {
            setShown(inside ? 'lounge' : null);
            setBusy(null);
            if (inside !== !!live.current.room) to(inside ? 'lounge' : null, { replace: true });
          },
        },
        { room: from, lite: window.matchMedia('(hover: none)').matches || getTier() !== 'high' },
      );
    });
    // A hand on the wheel or the screen stops you on the way in or out: then
    // you are outside, whatever the address was going to say.
    const stop = () => {
      const w = walk.current, asked = !!live.current.room;
      if (!w || w.walking || w.inside === asked) return;
      if (asked) to(null, { replace: true }); else w.leave();
    };
    for (const type of ['wheel', 'touchstart']) window.addEventListener(type, stop, { passive: true, signal });
    return () => { start(); quit.abort(); walk.current?.destroy(); walk.current = null; };
  }, [to, scrollTo]);

  // The room decides where the page stands, not the place the browser remembers.
  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    return () => { window.history.scrollRestoration = 'auto'; };
  }, []);

  // ── The address says where you are ──
  const first = useRef(true);
  useEffect(() => {
    const w = walk.current, el = track.current;
    const top = el.getBoundingClientRect().top + window.scrollY, end = top + way.current.offsetHeight;
    if (first.current) { first.current = false; return; }
    if (!w) { setShown(room); scrollTo(room ? end + 2 : top); return; }
    const y = window.scrollY, aside = y < end - 4 || y > end + window.innerHeight * 0.7;
    if (!room) {
      if (!w.inside) return;
      const fromLounge = shown === 'lounge' && !w.walking;
      setShown(null);
      if (fromLounge) scrollTo(top, 3);
      else { w.leave(); scrollTo(top); }
    } else if (room === 'lounge' && !w.inside) {
      if (y < end - 4) scrollTo(end + 2, 4.6);
    } else {
      if (shown !== room) { setShown(null); setBusy(room); }
      w.enter(room);
      if (aside) scrollTo(end + 2, y > end && w.inside ? 0.9 : 0);
    }
    // `shown` only matters at the moment the address changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room, scrollTo]);
  // Who comes in through the address of a room starts at the end of the way. The
  // site puts every page at its top first, and again once its smooth scrolling is
  // ready; one frame up there keeps this jump out of the layout shifts.
  useEffect(() => {
    if (!live.current.room) return undefined;
    let raf = requestAnimationFrame(() => { raf = requestAnimationFrame(() => { if (live.current.room) scrollTo(track.current.offsetTop + way.current.offsetHeight + 2); }); });
    return () => cancelAnimationFrame(raf);
  }, [lenis, scrollTo]);

  // The buttons that brought you here are gone: go on at the new card.
  const moved = useRef(false);
  const go = (id) => { moved.current = true; to(id); };
  useLayoutEffect(() => {
    walk.current?.measure();
    if (shown && moved.current) { moved.current = false; heading.current?.focus({ preventScroll: true }); }
  }, [shown]);

  useRoomKeys(stage, shown, go);

  const here = ROOMS.find((r) => r.id === shown);
  return (
    <section ref={track} className="lodge-track" aria-label="A walk through the lodge">
      <div ref={stage} className="lodge-stage" data-own-corner data-theme="dark" data-in={!!room} data-ready={ready}>
        {!ready && <Picture place={ROOMS.find((r) => r.id === room) ?? HOUSE} eager className="lodge-first" />}
        <canvas ref={canvas} aria-hidden className="lodge-canvas" />
        <div ref={shade} aria-hidden className="lodge-shade" />
        {/* The name and the first words: from here on moveTitle() shows and hides them. */}
        <div ref={sky} className="lodge-sky" style={began ? { opacity: 0 } : undefined}>
          <h1 ref={name} className="lodge-name">The <span className="serif-accent text-grad">Lodge</span></h1>
        </div>
        <div className="lodge-safe">
          <div ref={intro} className="lodge-intro" style={began ? { opacity: 0, visibility: 'hidden' } : undefined}>
            <p>A cabin in the snow. Every room in it opens a part of this site.</p>
            <Button variant="primary" className="lodge-enter" onClick={() => go('lounge')}>Go inside</Button>
          </div>
          {here && here.spots.map((s) => {
            const ref = (el) => { if (el) { el.spot = s; spots.current.set(s.says, el); } else spots.current.delete(s.says); };
            const inner = <><i aria-hidden /><b>{s.says}</b></>;
            return s.to
              ? <Link key={s.says} ref={ref} to={s.to} className="lodge-spot">{inner}</Link>
              : <Button key={s.says} ref={ref} variant="bare" className="lodge-spot" onClick={() => go(s.walk)}>{inner}</Button>;
          })}
          {here && <Card ref={heading} room={here} busy={busy} onWalk={go} />}
          {room && <Button className="lodge-leave" onClick={() => go(null)}>Leave the house <kbd aria-hidden>Esc</kbd></Button>}
        </div>
        <p role="status" className="sr-only">{busy ? `Walking to the ${ROOMS.find((r) => r.id === busy).name}` : here ? `You are in the ${here.name}` : ''}</p>
      </div>
      <div ref={way} aria-hidden className="lodge-way" />
      <div aria-hidden className="lodge-rest" />
    </section>
  );
}
