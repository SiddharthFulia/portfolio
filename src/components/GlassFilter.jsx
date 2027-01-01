// The SVG filter `lens-bend`, for the navigation's glass lens
// (components/glass): a drawn map instead of noise, so light bends at the rim
// and the middle stays clear. Chromium only; html[data-bend] tells the CSS.
//
// Mounted once at the app root. The SVG itself is 0×0 so it never occupies
// layout. Renders once per page mount, and once more where the lens can bend:
// in a quiet moment, because drawing the map before the first picture of the
// page made it wait for the graphics card to start.
import { useEffect, useState } from 'react';
import { BEND, LENS_TALL, canBend, drawLens } from './glass/bend';
import BendFilter from './glass/BendFilter';
import { quiet } from './effects/quiet';
import { LENS_LONG } from './glass/lens';

export default function GlassFilter() {
  const [map, setMap] = useState('');
  // without a pointer that hovers there is no lens
  useEffect(() => {
    if (!canBend() || !window.matchMedia('(hover: hover)').matches) return undefined;
    let gone = false;
    quiet(() => gone).then(() => { if (!gone) setMap(drawLens()); });
    return () => { gone = true; };
  }, []);
  useEffect(() => { if (map) document.documentElement.dataset.bend = ''; }, [map]);

  return map && <BendFilter id='lens-bend' map={map} width={LENS_LONG} height={LENS_TALL} shift={BEND} split={0.06} />;
}
