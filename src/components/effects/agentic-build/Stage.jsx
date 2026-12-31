import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightOutlined, CaretRightOutlined, PauseOutlined } from '@ant-design/icons';
import Button from '../../ui/Button';
import { getTier } from '../../../lib/perfTier';
import { Swarm } from './swarm';
import { paint, readPalette } from './draw';

const reduceQuery = '(prefers-reduced-motion: reduce)';
const wantsCalm = () => getTier() === 'low' || window.matchMedia(reduceQuery).matches;

export default function Stage({ onUnavailable }) {
  const canvasRef = useRef(null);
  const pausedRef = useRef(false);
  const wakeRef = useRef(() => {});
  const [calm, setCalm] = useState(wantsCalm);
  const [paused, setPaused] = useState(false);
  const [status, setStatus] = useState(null);

  // Follow the visitor's motion setting and the device tier if they change.
  useEffect(() => {
    const sync = () => setCalm(wantsCalm());
    const mq = window.matchMedia(reduceQuery), mo = new MutationObserver(sync);
    mq.addEventListener('change', sync);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tier'] });
    return () => { mq.removeEventListener('change', sync); mo.disconnect(); };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current, g = canvas.getContext('2d');
    if (!g) { onUnavailable?.(); return undefined; }
    let sim = null, raf = 0, last = 0, visible = true, alive = true, palette = readPalette(canvas);

    const draw = () => { if (sim) paint(g, sim, palette); };
    const frame = (now) => {
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); // a first frame can predate wake()
      last = now;
      const n = dt > 0.012 ? 2 : 1; // smaller steps keep the steering steady on slow screens
      for (let i = 0; i < n; i++) sim.step(dt / n);
      draw();
      raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      cancelAnimationFrame(raf); raf = 0;
      if (!alive || !sim || calm || pausedRef.current || !visible || document.hidden) return;
      last = performance.now(); raf = requestAnimationFrame(frame);
    };
    wakeRef.current = wake;

    const size = () => {
      const W = canvas.clientWidth, H = canvas.clientHeight;
      if (!W || !H) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const isNew = !sim;
      if (isNew) sim = new Swarm({ count: W < 420 ? 38 : 58, onStatus: (s) => alive && setStatus(s) });
      sim.resize(W, H);
      if (calm) sim.settle();
      draw();
      if (isNew) wake();
    };

    const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    let seen = 0;
    const onMove = (e) => {
      if (e.pointerType === 'touch' || !raf) return; // fingers are for scrolling; a tap still works
      sim.move(...at(e), Math.max(0.004, (e.timeStamp - seen) / 1000)); seen = e.timeStamp;
    };
    const onLeave = () => sim?.leave();
    const onClick = (e) => { if (raf) sim.burst(...at(e)); };

    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    const io = new IntersectionObserver((entries) => { visible = entries.at(-1).isIntersecting; wake(); });
    io.observe(canvas);
    const mo = new MutationObserver(() => { palette = readPalette(canvas); if (!raf) draw(); });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    document.addEventListener('visibilitychange', wake);
    document.fonts?.ready.then(() => { if (alive && !raf) draw(); });
    canvas.addEventListener('pointermove', onMove, { passive: true });
    canvas.addEventListener('pointerleave', onLeave);
    canvas.addEventListener('click', onClick);
    return () => {
      alive = false; cancelAnimationFrame(raf); raf = 0; wakeRef.current = () => {};
      ro.disconnect(); io.disconnect(); mo.disconnect();
      document.removeEventListener('visibilitychange', wake);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('click', onClick);
    };
  }, [calm]);

  const toggle = () => { pausedRef.current = !pausedRef.current; setPaused(pausedRef.current); wakeRef.current(); };

  return (
    <div className="relative h-full w-full">
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex h-11 items-center justify-between gap-2 sm:gap-3">
        {status && (
          <p className="flex min-w-0 items-center font-mono text-[11px] text-ink-2">
            <Link to={`/algorithms/${status.slug}`} className="group pointer-events-auto inline-flex min-h-[44px] shrink-0 items-center gap-1 font-medium text-ink-1 transition-colors hover:text-accent">
              {status.name} <ArrowRightOutlined className="text-[10px] transition-transform group-hover:translate-x-0.5" />
            </Link>
            <span className="ml-2 min-w-0 truncate sm:ml-3">{status.label}{status.counting && <span className="tabular-nums"> {status.placed}/{status.total}</span>}</span>
          </p>
        )}
        {status && !calm && (
          <Button
            variant="subtle"
            shape="circle"
            className="pointer-events-auto !h-11 !w-11 !min-w-0 shrink-0"
            onClick={toggle}
            aria-label={paused ? 'Resume the building animation' : 'Pause the building animation'}
            icon={paused ? <CaretRightOutlined /> : <PauseOutlined />}
          />
        )}
      </div>
    </div>
  );
}
