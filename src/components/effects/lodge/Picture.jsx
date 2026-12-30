import { filesFor, shownOf } from './views';

// One place as a plain picture: the upright cut on upright screens.
export default function Picture({ place, wide, eager, alt = '', className }) {
  const { id, sheet } = place, tall = !wide && filesFor(id, 'tall'), flat = filesFor(id, 'wide');
  // A file that holds more than the screen shows is moved to the same place.
  const at = sheet && ((shownOf(place, 'wide')[1] - sheet[1]) / (sheet[3] - 0.5625)) * 100;
  return (
    <picture className={className}>
      {tall && <source media="(max-aspect-ratio: 86/100)" srcSet={tall.avif} type="image/avif" />}
      {tall && <source media="(max-aspect-ratio: 86/100)" srcSet={tall.webp} type="image/webp" />}
      <source srcSet={flat.avif} type="image/avif" />
      <img src={flat.webp} alt={alt} loading={eager ? 'eager' : 'lazy'} fetchpriority={eager ? 'high' : undefined} decoding="async" style={at ? { objectPosition: `50% ${at}%` } : undefined} />
    </picture>
  );
}
