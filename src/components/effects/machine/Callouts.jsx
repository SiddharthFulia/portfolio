// The names of the parts in two columns, each with a line to its part. The list
// is normal text. When the live card is there, it stands beside it and the
// lines follow the parts; without it, it is simply a list.
import { forwardRef, useImperativeHandle, useRef } from 'react';
import { LABELS } from './labels';

const clamp = (v) => Math.min(1, Math.max(0, v));

const Callouts = forwardRef(function Callouts(_, handle) {
  const box = useRef(null);
  const caption = useRef(null), active = useRef(-1);
  const items = useRef([]); // [{ li, line, dot, x, y, shown }]

  useImperativeHandle(handle, () => ({
    /** Reads the layout. Only on a resize, never while drawing. */
    measure() {
      const lines = box.current.querySelectorAll('.mc-line'), dots = box.current.querySelectorAll('.mc-dot');
      items.current = LABELS.map(({ id, side }, i) => {
        const li = box.current.querySelector(`[data-part="${id}"]`), column = li.offsetParent, name = li.firstChild;
        const x = column.offsetLeft + li.offsetLeft + (side === 'left' ? li.offsetWidth : 0);
        return { li, line: lines[i], dot: dots[i], x, y: column.offsetTop + li.offsetTop + name.offsetTop + name.offsetHeight / 2, shown: -1 };
      });
    },
    /** Every frame: where the parts are (pixels), how far apart the card is, how far the visitor has scrolled through (0 to 1). */
    place(points, apart, spread, way) {
      const lit = clamp(1 - (spread - 1.05) * 3);
      // Down the stack, left and right in turn. Only narrow screens show which one it is.
      const n = Math.min(LABELS.length - 1, Math.floor(way * LABELS.length)), now = (n % 2) * 6 + (n >> 1);
      if (now !== active.current && items.current.length) {
        items.current[active.current]?.li.removeAttribute('data-active');
        items.current[now].li.setAttribute('data-active', '');
        caption.current.textContent = LABELS[now].text;
        active.current = now;
      }
      caption.current.style.opacity = clamp((apart - 0.8) * 7) * lit;
      items.current.forEach((item, i) => {
        const shown = Math.round(clamp((apart - 0.6 - (i % 6) * 0.035) * 7) * lit * 100) / 100;
        if (shown !== item.shown) {
          item.shown = shown;
          item.li.style.opacity = item.dot.style.opacity = shown;
          item.li.style.transform = `translate3d(${(LABELS[i].side === 'left' ? -1 : 1) * (1 - shown) * 18}px, 0, 0)`;
          item.line.style.opacity = shown;
        }
        if (!shown) return;
        const x = points[i * 2], y = points[i * 2 + 1], dx = (x - item.x) * shown, dy = (y - item.y) * shown;
        item.line.style.transform = `translate3d(${item.x}px, ${item.y}px, 0) rotate(${Math.atan2(dy, dx)}rad) scaleX(${Math.hypot(dx, dy)})`;
        item.dot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      });
    },
  }), []);

  return (
    <div ref={box} className='mc-callouts'>
      {['left', 'right'].map((side) => (
        <ul key={side} className='mc-column' data-side={side}>
          {LABELS.filter((l) => l.side === side).map(({ id, name, text }) => (
            <li key={id} data-part={id}><b>{name}</b> <span>{text}</span></li>
          ))}
        </ul>
      ))}
      <p ref={caption} className='mc-caption' aria-hidden />
      <div className='mc-lines' aria-hidden>
        {LABELS.map(({ id }) => <i key={id} className='mc-line' />)}
        {LABELS.map(({ id }) => <i key={id} className='mc-dot' />)}
      </div>
    </div>
  );
});

export default Callouts;
