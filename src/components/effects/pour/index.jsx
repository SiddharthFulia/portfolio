// PourScroll: scrolling into the footer pours liquid into the window until it
// is full; scrolling back lets it sink. A layer behind the footer's content,
// first child of a <footer className="pour-foot">. It takes no clicks.
//
// The drawing (engine.js) is fetched when the footer is a screen away, in a
// quiet moment: at the start every page is short, so its footer seems near, and
// the graphics card is still busy with the page itself. Whoever asks the card
// for anything then waits half a second. It is put away again when the footer
// is far. Reduced motion, weak devices and browsers without
// WebGL2 get a still sea from CSS, its surface at the element marked
// data-waterline.
import { useEffect, useRef, useState } from 'react';
import { useCalm } from '../calm';
import { quiet } from '../quiet';
import './pour.css';

export default function PourScroll() {
  const layer = useRef(null), box = useRef(null);
  const [failed, setFailed] = useState(false);
  const calm = useCalm() || failed;

  useEffect(() => {
    if (calm) return undefined;
    const foot = layer.current.parentElement;
    let gone = false, run = 0, stop = null;
    const near = new IntersectionObserver(async (entries) => {
      const mine = ++run;
      stop?.(); stop = null;
      if (!entries.at(-1).isIntersecting) return;
      const old = () => gone || mine !== run;
      try {
        await quiet(old);
        if (old()) return;
        const { startPour } = await import('./engine');
        if (old()) return;
        const end = await startPour({ foot, box: box.current, gone: old, onFail: () => setFailed(true) });
        if (old()) end?.(); else stop = end;
      } catch { if (!old()) setFailed(true); }
    }, { rootMargin: '100% 0px' });
    near.observe(foot);
    return () => { gone = true; near.disconnect(); stop?.(); };
  }, [calm]);

  // The still sea begins where the footer marks it, whatever stands above.
  useEffect(() => {
    if (!calm) return undefined;
    const el = layer.current, line = el.parentElement.querySelector('[data-waterline]');
    const sizes = new ResizeObserver(() => el.style.setProperty('--waterline', `${line.offsetTop}px`));
    sizes.observe(el);
    const words = line.querySelectorAll('.text-grad');
    words.forEach((w) => w.setAttribute('data-wet', ''));
    return () => { sizes.disconnect(); words.forEach((w) => w.removeAttribute('data-wet')); };
  }, [calm]);

  return (
    <div ref={layer} aria-hidden className="pour">
      {calm
        ? <div className="pour-still"><i className="pour-stream" /><i className="pour-sea" /><i className="pour-sea" /><i className="pour-sea" /></div>
        : <div ref={box} className="pour-box" />}
    </div>
  );
}
