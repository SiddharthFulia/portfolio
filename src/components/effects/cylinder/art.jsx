// One drawing per module, as SVG symbols on a 1000 x 600 sheet. Each strip of
// a curved card shows its own slice of the sheet through <use>, so a picture
// exists once and takes its colours from the card: currentColor is the
// module hue, --ink the theme's text colour. Phones crop to x 130..870.

const INK = 'color-mix(in srgb, rgb(var(--ink-1-c)) 82%, rgb(var(--surface-2-c)))';
const SOFT = 'rgb(var(--ink-1-c) / 0.2)';
const PAPER = 'rgb(var(--surface-1-c))';
const HUE = 'currentColor';
const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
const deg = (a) => (a * Math.PI) / 180;
const xy = (cx, cy, r, a) => [cx + r * Math.cos(deg(a)), cy + r * Math.sin(deg(a))].map((v) => v.toFixed(1));

const Pokedex = () => (
  <>
    {[300, 372, 448].map((r) => <circle key={r} cx="500" cy="330" r={r} stroke={SOFT} strokeWidth="2" fill="none" />)}
    <circle cx="500" cy="330" r="224" fill={PAPER} />
    <path d="M276 330a224 224 0 0 1 448 0z" fill={HUE} fillOpacity="0.85" />
    <path d="M330 262a186 186 0 0 1 96-104" stroke="#fff" strokeOpacity="0.55" strokeWidth="14" {...line} />
    <g stroke={INK} strokeWidth="10" {...line}>
      <circle cx="500" cy="330" r="224" />
      <path d="M276 330h154M570 330h154" />
      <circle cx="500" cy="330" r="70" fill={PAPER} />
    </g>
    <circle cx="500" cy="330" r="34" fill={HUE} />
  </>
);

const Portal = () => (
  <g transform="rotate(-14 500 300)">
    {[[330, 262, 0.1], [286, 226, 0.16], [238, 186, 0.24], [186, 144, 0.36], [130, 100, 0.55], [70, 54, 0.9]].map(([rx, ry, o], i) => (
      <ellipse key={rx} cx={500 + i * 5} cy={300 - i * 3} rx={rx} ry={ry} fill={HUE} fillOpacity={o} />
    ))}
    <g stroke={INK} strokeWidth="7" {...line}>
      <path d="M500 296c26-30 78-8 74 36-6 60-96 76-142 34-60-56-28-160 60-184 112-30 214 52 206 160-8 116-146 180-262 142-96-32-158-122-146-216" />
      <path d="M430 118c-60 14-108 46-142 92M724 420c26-30 42-64 48-100" stroke={HUE} />
    </g>
    {[[196, 200, 9], [806, 236, 13], [746, 498, 8], [268, 470, 14], [560, 40, 9]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill={HUE} />)}
  </g>
);

const Launch = () => (
  <>
    {[[210, 120, 4], [330, 70, 3], [420, 180, 4], [600, 60, 3], [860, 300, 4], [740, 400, 3], [160, 260, 3], [900, 110, 4], [520, 110, 3]].map(([x, y, r]) => (
      <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={INK} />
    ))}
    <circle cx="420" cy="1180" r="720" fill={HUE} fillOpacity="0.18" stroke={HUE} strokeWidth="5" />
    <path d="M190 498C300 470 500 400 626 226" stroke={HUE} strokeWidth="7" strokeDasharray="3 22" {...line} />
    <g transform="translate(676 158) rotate(35)">
      <path d="M-24 92C-16 130-8 150 0 176 8 150 16 130 24 92z" fill={HUE} />
      <g stroke={INK} strokeWidth="8" fill={PAPER} strokeLinejoin="round">
        <path d="M-44 26-82 78v34l46-22M44 26 82 78v34L36 90" fill={HUE} />
        <path d="M0-122C46-82 56-14 38 92h-76C-56-14-46-82 0-122z" />
        <circle cx="0" cy="-26" r="20" fill={HUE} />
      </g>
    </g>
  </>
);

const Cards = () => (
  <>
    {[-34, -17, 17, 34, 0].map((a) => (
      <g key={a} transform={`rotate(${a} 500 640)`}>
        <rect x="396" y="96" width="208" height="296" rx="18" fill={PAPER} stroke={INK} strokeWidth="7" />
        <rect x="418" y="118" width="164" height="118" rx="8" fill={HUE} fillOpacity={a ? 0.28 : 0.85} />
        <path d="M420 272h110M420 304h154M420 336h84" stroke={SOFT} strokeWidth="9" {...line} />
      </g>
    ))}
    <path d="M500 134l38 43-38 43-38-43z" fill={PAPER} />
    <path d="M120 520c220-70 540-70 760 0" stroke={HUE} strokeWidth="5" strokeDasharray="2 18" {...line} />
  </>
);

const Meme = () => (
  <>
    <rect x="262" y="70" width="476" height="460" rx="26" fill={PAPER} stroke={INK} strokeWidth="8" />
    <rect x="286" y="94" width="428" height="412" rx="12" fill={HUE} fillOpacity="0.2" />
    <circle cx="500" cy="300" r="112" fill={HUE} fillOpacity="0.9" />
    <g stroke="#17120a" strokeWidth="11" {...line}>
      <path d="M440 276c8-16 34-16 42 0M518 276c8-16 34-16 42 0" />
      <path d="M440 322c16 58 104 58 120 0z" fill="#17120a" />
    </g>
    <g fill={INK}>
      <rect x="326" y="118" width="190" height="34" rx="6" /><rect x="530" y="118" width="144" height="34" rx="6" />
      <rect x="350" y="446" width="108" height="34" rx="6" /><rect x="472" y="446" width="178" height="34" rx="6" />
    </g>
    <path d="M196 180v-76h40M804 420v76h-40" stroke={HUE} strokeWidth="8" {...line} />
  </>
);

const Food = () => (
  <>
    <circle cx="500" cy="318" r="226" fill={PAPER} stroke={INK} strokeWidth="8" />
    <circle cx="500" cy="318" r="158" fill={HUE} fillOpacity="0.22" stroke={SOFT} strokeWidth="5" />
    <path d="M392 306c4-66 70-96 126-78 42 12 96 24 96 86 0 48-34 58-54 88-30 40-92 34-118-4-22-32-54-40-50-92z" fill={PAPER} stroke={INK} strokeWidth="7" />
    <circle cx="504" cy="316" r="56" fill={HUE} />
    <path d="M474 306c4-14 12-22 26-26" stroke="#fff" strokeOpacity="0.7" strokeWidth="8" {...line} />
    <path d="M456 176c-22-28 22-44 0-76M500 164c-22-28 22-48 0-84M544 176c-22-28 22-44 0-76" stroke={HUE} strokeWidth="8" {...line} />
    <g stroke={INK} strokeWidth="12" {...line}>
      <path d="M200 120v104c0 34 48 34 48 0V120M224 120v400" />
      <path d="M778 520V120c-40 36-46 130-30 186h30" fill={PAPER} />
    </g>
  </>
);

const Paw = ({ x, y, s, r, o = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} fill={HUE} fillOpacity={o}>
    <path d="M0-14c54 0 104 56 104 104 0 40-34 52-62 46-16-4-28-8-42-8s-26 4-42 8c-28 6-62-6-62-46C-104 42-54-14 0-14z" />
    <ellipse cx="-104" cy="-34" rx="34" ry="48" transform="rotate(-24 -104 -34)" />
    <ellipse cx="-40" cy="-92" rx="36" ry="54" transform="rotate(-8 -40 -92)" />
    <ellipse cx="40" cy="-92" rx="36" ry="54" transform="rotate(8 40 -92)" />
    <ellipse cx="104" cy="-34" rx="34" ry="48" transform="rotate(24 104 -34)" />
  </g>
);

const Dogs = () => (
  <>
    <Paw x={236} y={470} s={0.44} r={38} o={0.35} />
    <Paw x={330} y={262} s={0.56} r={30} o={0.6} />
    <Paw x={574} y={330} s={1.36} r={16} />
    <g transform="translate(792 128) rotate(-28)">
      <path d="M-62-16H62c-4-36 44-40 46-8 30 4 30 44 0 48-2 32-50 28-46-8H-62c4 36-44 40-46 8-30-4-30-44 0-48 2-32 50-28 46 8z" fill={PAPER} stroke={INK} strokeWidth="8" strokeLinejoin="round" />
    </g>
  </>
);

const PINS = [[388, 214], [612, 176], [566, 404], [420, 426]];
const Globe = () => (
  <>
    <circle cx="500" cy="306" r="236" fill={HUE} fillOpacity="0.2" />
    <g stroke={INK} strokeWidth="6" {...line}>
      <circle cx="500" cy="306" r="236" strokeWidth="8" />
      <ellipse cx="500" cy="306" rx="92" ry="236" /><ellipse cx="500" cy="306" rx="176" ry="236" />
      <path d="M264 306h472M296 188h408M296 424h408" />
    </g>
    <path d="M388 214C440 110 560 90 612 176c70 60 30 180-46 228-40 60-110 60-146 22" stroke={HUE} strokeWidth="9" strokeDasharray="2 20" {...line} />
    {PINS.map(([x, y]) => <circle key={x} cx={x} cy={y} r="19" fill={HUE} stroke={PAPER} strokeWidth="7" />)}
    <ellipse cx="500" cy="306" rx="348" ry="86" transform="rotate(-18 500 306)" stroke={SOFT} strokeWidth="4" fill="none" />
    <circle cx={xy(500, 306, 330, -18)[0]} cy={xy(500, 306, 330, -18)[1]} r="13" fill={HUE} />
  </>
);

const QUOTE = 'M0 0h118v118c0 74-44 118-118 134v-52c36-10 54-34 54-72H0z';
const Quotes = () => (
  <>
    <path d={QUOTE} transform="translate(332 348) rotate(180)" fill={HUE} />
    <path d={QUOTE} transform="translate(482 348) rotate(180)" fill={HUE} />
    <g stroke={INK} strokeWidth="14" {...line}>
      <path d="M540 132h240M540 188h190M540 244h226" />
      <path d="M220 420h330M220 476h250" stroke={SOFT} />
    </g>
    <g transform="translate(594 340)" fill="none" stroke={HUE} strokeWidth="7" strokeLinejoin="round">
      <path d={QUOTE} transform="scale(.72)" /><path d={QUOTE} transform="translate(108 0) scale(.72)" />
    </g>
  </>
);

const ART = { pokedex: Pokedex, rickmorty: Portal, launches: Launch, mtg: Cards, memes: Meme, food: Food, dogs: Dogs, countries: Globe, quotes: Quotes };

/** Every drawing, defined once. Must not be display:none or gradients vanish. */
export default function ArtSheet({ modules }) {
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" style={{ position: 'absolute' }}>
      <defs>
        {modules.map(({ id, hue }) => {
          const Art = ART[id];
          return [
            <radialGradient key={`${id}-g`} id={`drum-glow-${id}`} gradientUnits="userSpaceOnUse" cx="780" cy="-40" r="820" style={{ color: hue }}>
              <stop offset="0" stopColor="currentColor" stopOpacity="0.42" />
              <stop offset="0.55" stopColor="currentColor" stopOpacity="0.12" />
              <stop offset="1" stopColor="currentColor" stopOpacity="0.03" />
            </radialGradient>,
            <g key={id} id={`drum-art-${id}`}>
              <rect x="-20" width="1040" height="600" fill="rgb(var(--surface-2-c))" />
              <rect x="-20" width="1040" height="600" fill={`url(#drum-glow-${id})`} />
              {Art && <Art />}
            </g>,
          ];
        })}
      </defs>
    </svg>
  );
}
