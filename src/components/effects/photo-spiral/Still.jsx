// The mouth of the spiral as one picture, for visits without the animation.
// Drawn by the live renderer in scripts/photo-spiral.mjs, from the same pictures.
import { useSiteTheme } from '../../redesign/theme';
import dark from './pictures/still-dark.webp';
import light from './pictures/still-light.webp';
import darkTall from './pictures/still-dark-tall.webp';
import lightTall from './pictures/still-light-tall.webp';

export default function Still() {
  const lit = useSiteTheme() === 'light';
  return (
    <picture>
      <source media="(max-aspect-ratio: 4/5)" srcSet={lit ? lightTall : darkTall} />
      <img src={lit ? light : dark} alt="" className="ps-still" loading="lazy" decoding="async" />
    </picture>
  );
}
