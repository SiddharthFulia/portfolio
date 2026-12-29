// Typefaces for titles. The stylesheet is asked for when the first text appears;
// each font file only when somebody uses it.
export const FONTS = [
  { family: 'Geist', label: 'Geist', group: 'Clean', weights: [400, 500, 600, 700, 800] },
  { family: 'Montserrat', label: 'Montserrat', group: 'Clean', weights: [400, 600, 700, 900] },
  { family: 'Poppins', label: 'Poppins', group: 'Clean', weights: [400, 600, 700, 800] },
  { family: 'Space Grotesk', label: 'Space Grotesk', group: 'Clean', weights: [400, 500, 700] },
  { family: 'Syne', label: 'Syne', group: 'Clean', weights: [500, 700, 800] },
  { family: 'Anton', label: 'Anton', group: 'Loud', weights: [400] },
  { family: 'Bebas Neue', label: 'Bebas Neue', group: 'Loud', weights: [400] },
  { family: 'Archivo Black', label: 'Archivo Black', group: 'Loud', weights: [400] },
  { family: 'Oswald', label: 'Oswald', group: 'Loud', weights: [400, 600, 700] },
  { family: 'Righteous', label: 'Righteous', group: 'Loud', weights: [400] },
  { family: 'Instrument Serif', label: 'Instrument Serif', group: 'Serif', weights: [400], italic: true },
  { family: 'Playfair Display', label: 'Playfair Display', group: 'Serif', weights: [400, 700, 900], italic: true },
  { family: 'DM Serif Display', label: 'DM Serif Display', group: 'Serif', weights: [400], italic: true },
  { family: 'Abril Fatface', label: 'Abril Fatface', group: 'Serif', weights: [400] },
  { family: 'Caveat', label: 'Caveat', group: 'By hand', weights: [400, 700] },
  { family: 'Pacifico', label: 'Pacifico', group: 'By hand', weights: [400] },
  { family: 'Permanent Marker', label: 'Permanent Marker', group: 'By hand', weights: [400] },
  { family: 'Space Mono', label: 'Space Mono', group: 'Typed', weights: [400, 700], italic: true },
  { family: 'Press Start 2P', label: 'Press Start 2P', group: 'Typed', weights: [400] },
];
const BY_NAME = new Map(FONTS.map((f) => [f.family, f]));
export const fontOf = (family) => BY_NAME.get(family) || FONTS[0];
/** The nearest weight the typeface has. */
export const weightOf = (family, weight = 400) => fontOf(family).weights.reduce((a, b) => (Math.abs(b - weight) < Math.abs(a - weight) ? b : a));

let sheet = null;
export function loadSheet() {
  sheet ||= new Promise((resolve) => {
    const families = FONTS.map((f) => {
      const name = f.family.replace(/ /g, '+');
      if (f.italic) return `family=${name}:ital,wght@${[...f.weights.map((w) => `0,${w}`), ...f.weights.map((w) => `1,${w}`)].join(';')}`;
      return f.weights.length > 1 ? `family=${name}:wght@${f.weights.join(';')}` : `family=${name}`;
    });
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?${families.join('&')}&display=swap`;
    link.onload = () => resolve(true);
    link.onerror = () => { sheet = null; link.remove(); resolve(false); };
    document.head.appendChild(link);
  });
  return sheet;
}

const ready = new Map();   // css font → true | Promise
/** True when the typeface can be drawn now; otherwise starts loading it and calls `later`. */
export function fontReady(css, sample, later) {
  const key = `${css}|${/[^\u0000-\u00ff]/.test(sample) ? sample : ''}`;
  const known = ready.get(key);
  if (known === true) return true;
  const p = known || (async () => {
    await Promise.race([loadSheet(), new Promise((r) => setTimeout(r, 6000))]);
    await Promise.race([document.fonts.load(css, sample || 'Aa'), new Promise((r) => setTimeout(r, 6000))]).catch(() => {});
    ready.set(key, true);
  })();
  if (!known) ready.set(key, p);
  if (later) p.then(later);
  return p;
}
