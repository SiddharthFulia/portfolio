// The SVG filter `lens-bend`, for the navigation's glass lens
// (components/glass): a drawn map instead of noise, so light bends at the rim
// and the middle stays clear. Chromium only; html[data-bend] tells the CSS.
//
// Mounted once at the app root. The SVG itself is 0×0 so it never occupies
// layout. Renders once per page mount, and once more where the lens can bend.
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
