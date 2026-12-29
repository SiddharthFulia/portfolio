// Global SVG filter for refractive glass surfaces.
//
// Mount once at the app root. Any element with class `luxe-glass` picks up
// the filter via `backdrop-filter: url(#luxe-glass-filter)` — that adds
// real light distortion (fractal noise → displacement map) on top of the
// blur, instead of the flat frosted-blur most portfolios ship.
//
// The second filter, `lens-bend`, belongs to the navigation's glass lens
// (components/glass): a drawn map instead of noise, so light bends at the rim
// and the middle stays clear. Chromium only; html[data-bend] tells the CSS.
//
// The SVG itself is 0×0 so it never occupies layout. Renders once per page
// mount, and once more where the lens can bend.
import { useEffect, useState } from 'react';
import { BEND, LENS_TALL, canBend, drawBend } from './glass/bend';
import { LENS_LONG } from './glass/lens';

const BOX = { x: 0, y: 0, width: LENS_LONG, height: LENS_TALL };

export default function GlassFilter() {
  const [bend, setBend] = useState('');
  useEffect(() => { if (canBend()) setBend(drawBend()); }, []);
  useEffect(() => { if (bend) document.documentElement.dataset.bend = ''; }, [bend]);

  return (
    <svg
      width='0'
      height='0'
      aria-hidden='true'
      style={{ position: 'absolute', pointerEvents: 'none', width: 0, height: 0 }}
    >
      <defs>
        {/* Fractal-noise turbulence + light displacement. baseFrequency
            tuned so the distortion reads as glass, not shattered
            plastic. scale controls how strong the refraction is. */}
        <filter id='luxe-glass-filter' x='0%' y='0%' width='100%' height='100%'>
          <feTurbulence
            type='fractalNoise'
            baseFrequency='0.008 0.012'
            numOctaves='2'
            seed='7'
            result='noise'
          />
          <feDisplacementMap
            in='SourceGraphic'
            in2='noise'
            scale='36'
            xChannelSelector='R'
            yChannelSelector='G'
          />
        </filter>
        {bend && (
          <filter id='lens-bend' {...BOX} filterUnits='userSpaceOnUse' primitiveUnits='userSpaceOnUse' colorInterpolationFilters='sRGB'>
            <feImage href={bend} {...BOX} preserveAspectRatio='none' result='map' />
            {/* red bends least and blue most: the thin colour edge of real glass */}
            <feDisplacementMap in='SourceGraphic' in2='map' scale={2 * BEND * 0.94} xChannelSelector='R' yChannelSelector='G' result='r' />
            <feDisplacementMap in='SourceGraphic' in2='map' scale={2 * BEND} xChannelSelector='R' yChannelSelector='G' result='g' />
            <feDisplacementMap in='SourceGraphic' in2='map' scale={2 * BEND * 1.06} xChannelSelector='R' yChannelSelector='G' result='b' />
            <feColorMatrix in='r' values='1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0' result='r1' />
            <feColorMatrix in='g' values='0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0' result='g1' />
            <feColorMatrix in='b' values='0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0' result='b1' />
            <feBlend in='r1' in2='g1' mode='screen' result='rg' />
            <feBlend in='rg' in2='b1' mode='screen' />
          </filter>
        )}
      </defs>
    </svg>
  );
}
