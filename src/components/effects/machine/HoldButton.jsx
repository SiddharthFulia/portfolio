// Hold it with the mouse, a finger, or Space / Enter: the ring fills, and the
// card wakes up. Letting go early lets the ring run back. Assistive technology
// that sends a plain click switches at once, and so does the still version.
import { forwardRef, useEffect, useRef, useState } from 'react';
import { Button } from '../../ui';

const HoldButton = forwardRef(function HoldButton({ on, still, onHold, onToggle }, ring) {
  const [early, setEarly] = useState(false);
  const before = useRef(null); // while it is held: what it was when the hold began

  const press = () => { if (before.current === null) { before.current = on; setEarly(false); onHold(true); } };
  const release = () => {
    if (before.current === null) return;
    setEarly(on === before.current); // nothing switched: the ring was not full yet
    before.current = null;
    onHold(false);
  };
  useEffect(() => {
    if (!early) return undefined;
    const t = setTimeout(() => setEarly(false), 2200);
    return () => clearTimeout(t);
  }, [early]);

  const isKey = (e) => e.key === ' ' || e.key === 'Enter';
  const holding = still ? {} : {
    onPointerDown: (e) => { if (e.button === 0) { e.currentTarget.setPointerCapture(e.pointerId); press(); } },
    onPointerUp: release,
    onPointerCancel: release,
    onBlur: release,
    onContextMenu: (e) => e.preventDefault(),
    onKeyDown: (e) => { if (isKey(e)) { e.preventDefault(); if (!e.repeat) press(); } },
    onKeyUp: (e) => { if (isKey(e)) { e.preventDefault(); release(); } },
  };
  const verb = still ? 'Press' : 'Hold';

  return (
    <div className='mc-hold'>
      <Button variant='bare' className='mc-hold__button' data-on={on} {...holding}
        onClick={(e) => { if (still || e.detail === 0) onToggle(); }}>
        <span ref={ring} className='mc-ring' aria-hidden>
          <span><i /></span><span><i /></span>
          <svg viewBox='0 0 24 24'><path d='M12 3.5v8M7.2 6.8a7 7 0 1 0 9.6 0' /></svg>
        </span>
        <span className='mc-hold__label'>{on ? `${verb} to switch off` : `${verb} to power up`}</span>
      </Button>
      <p className='mc-hold__hint' role='status'>{early ? 'Keep holding until the ring is full.' : ''}</p>
    </div>
  );
});

export default HoldButton;

/** Two half rings that turn into view one after the other: only transforms move. */
export function drawRing(ring, share) {
  if (!ring) return;
  const [right, left] = ring.querySelectorAll('i');
  right.style.transform = `rotate(${Math.min(1, share * 2) * 180 - 180}deg)`;
  left.style.transform = `rotate(${Math.max(0, share * 2 - 1) * 180 - 180}deg)`;
}
