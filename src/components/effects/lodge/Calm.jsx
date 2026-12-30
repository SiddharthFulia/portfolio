// The same house without the walk: one still picture at a time, for reduced
// motion, weak devices and browsers without WebGL2. Same card, same links.
import { useEffect, useLayoutEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../ui';
import { HOUSE, ROOMS } from './rooms';
import { cutRoof } from './title';
import Card from './Card';
import Picture from './Picture';
import useRoomKeys from './useRoomKeys';

export default function Calm({ room }) {
  const navigate = useNavigate();
  const heading = useRef(null), moved = useRef(false), sky = useRef(null), stage = useRef(null);
  const here = ROOMS.find((r) => r.id === room);
  const go = (id) => { moved.current = true; navigate({ search: id ? `?room=${id}` : '' }); };
  useRoomKeys(stage, room, go);
  useEffect(() => {
    if (moved.current && room) heading.current?.focus({ preventScroll: true });
    moved.current = false;
  }, [room]);
  useLayoutEffect(() => {
    const el = sky.current, size = new ResizeObserver(() => cutRoof(el, el.clientWidth, el.clientHeight));
    size.observe(el);
    return () => size.disconnect();
  }, []);

  return (
    <section ref={stage} className="lodge-stage lodge-stage--calm" data-own-corner data-theme="dark" data-in={!!room} aria-label="The lodge">
      <Picture key={room} place={here ?? HOUSE} eager className="lodge-first" />
      <div aria-hidden className="lodge-shade" />
      <div ref={sky} className="lodge-sky">
        <h1 className={here ? 'sr-only' : 'lodge-name'}>The <span className="serif-accent text-grad">Lodge</span></h1>
      </div>
      <div className="lodge-safe">
        {here ? (
          <>
            <Card ref={heading} room={here} onWalk={go} />
            <Button className="lodge-leave" onClick={() => go(null)}>Leave the house <kbd aria-hidden>Esc</kbd></Button>
          </>
        ) : (
          <div className="lodge-intro">
            <p>A cabin in the snow. Every room in it opens a part of this site.</p>
            <Button variant="primary" className="lodge-enter" onClick={() => go('lounge')}>Go inside</Button>
          </div>
        )}
      </div>
    </section>
  );
}
