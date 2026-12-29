// A picture of the card, made by scripts/machine-stills.mjs from the same scene.
// It stands exactly where the live card will be: a cue says how many millimetres
// have to fit into which part of the screen, and the picture is STILL_MM wide.
import { CUES } from './cues';
import apart from './stills/apart.webp';
import blueDark from './stills/blueprint-dark.webp';
import blueLight from './stills/blueprint-light.webp';
import chip from './stills/chip.webp';
import close from './stills/close.webp';
import off from './stills/off.webp';
import offTall from './stills/off-tall.webp';
import on from './stills/on.webp';
import onTall from './stills/on-tall.webp';

const PICTURES = { apart, 'blueprint-dark': blueDark, 'blueprint-light': blueLight, chip, close };
const STILL_MM = 384;

const place = ({ fit: [mw, mh], box: [cx, cy, bw, bh] }) => [`min(${((bh / mh) * 100).toFixed(4)}lvh, ${((bw / mw) * 100).toFixed(4)}vw)`, `${cx * 100}%`, `${cy * 100}%`];

/** The first screen: under the live card until that has started, or instead of it. */
export function HeroStill({ lit }) {
  const { shot, tall, low } = CUES[0];
  const style = {};
  for (const [kind, cue] of Object.entries({ shot, tall, low })) place(cue).forEach((v, i) => { style[`--${kind}-${'mxy'[i]}`] = v; });
  return (
    <picture className='mc-hero-still' style={style} aria-hidden>
      <source media='(max-aspect-ratio: 4/5)' srcSet={lit ? onTall : offTall} width={STILL_MM * 3} height={352 * 3} />
      <img src={lit ? on : off} width={STILL_MM * 3} height={288 * 3} alt='' decoding='async' fetchpriority='high' />
    </picture>
  );
}

export function Still({ name, alt }) {
  return <img className='mc-still' src={PICTURES[name]} alt={alt} width='1100' height='900' loading='lazy' decoding='async' />;
}
