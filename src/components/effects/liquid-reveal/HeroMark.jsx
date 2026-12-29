// The right side of the hero on wide screens: the SF mark, finished. Its
// construction drawing and the system diagram live on the layer underneath,
// drawn into the two marked boxes by blueprint.js.
import { useRef } from 'react';
import GestureHint from '../../ui/GestureHint';
import { MARK } from './drawings';

// Moving does nothing in the calm version, so the hint is not shown there.
const LIQUID_ONLY = "inline-flex motion-reduce:hidden [html[data-tier=low]_&]:hidden [[data-lr-still]_&]:hidden";
const CALM_ONLY = "hidden motion-reduce:inline [html[data-tier=low]_&]:inline [[data-lr-still]_&]:inline";

const pct = (v) => `${(v * 100).toFixed(3)}%`;

export default function HeroMark() {
  const root = useRef(null);
  return (
    <div ref={root} className="flex h-full flex-col">
      <div data-lr-mark className="relative w-full overflow-hidden" style={{ aspectRatio: `${MARK.cw} / ${MARK.ch}` }}>
        <img
          src={MARK.src}
          alt=""
          decoding="async"
          draggable={false}
          className="absolute h-auto max-w-none"
          style={{ width: pct(MARK.w / MARK.cw), left: pct(-MARK.x / MARK.cw), top: pct(-MARK.y / MARK.ch) }}
        />
      </div>
      <div className="mt-3 flex min-h-[44px] items-center gap-4 text-[14px] leading-relaxed text-ink-3">
        <p>
          There is a working drawing under this page.{" "}
          <span className={CALM_ONLY}>Press Blueprint to see it.</span>
        </p>
        <span data-lr-skip className={LIQUID_ONLY}>
          <GestureHint id="about-drawing" of={root} steps={['sweep']} bare say="Move across it, or press Blueprint." />
        </span>
      </div>
      <div data-lr-system aria-hidden className="mt-5 min-h-[160px] flex-1" />
    </div>
  );
}
