// Flat poster palettes, one per cartridge. Neighbours in the registry never
// share one, so every flip changes the whole room.
//   stage: hero background [light theme, dark theme]   shell: plastic
//   pop: play button + small accents                   bg/ink/hi/a/b/c/d: label art
// The first twelve are for games without a world of their own.
const PALETTES = {
  tangerine: { stage: ['#ffb36b', '#6e2906'], shell: '#ee6a24', pop: '#ff9a4d', bg: '#ffcf8a', ink: '#2b1208', hi: '#fff4e0', a: '#f0501e', b: '#1f6f8b', c: '#ffe27a' },
  lagoon:    { stage: ['#8fdcd3', '#064a4c'], shell: '#12908d', pop: '#46d3c2', bg: '#0f5f66', ink: '#04262b', hi: '#eafff8', a: '#ffd25a', b: '#ff7a59', c: '#59d8c4' },
  berry:     { stage: ['#f7a8c4', '#62133c'], shell: '#cf2f6b', pop: '#ff86ae', bg: '#7c1745', ink: '#2c0618', hi: '#ffeaf1', a: '#ff8fb3', b: '#ffc94d', c: '#5cc8e8' },
  cobalt:    { stage: ['#9dbdff', '#162c80'], shell: '#2c55d8', pop: '#8fb2ff', bg: '#1b2f8f', ink: '#0a1238', hi: '#eef3ff', a: '#ffcf3f', b: '#ff6b5b', c: '#6fb1ff' },
  lime:      { stage: ['#c6e36b', '#35520a'], shell: '#7fae1c', pop: '#b5dc3f', bg: '#d9ee8c', ink: '#1a2607', hi: '#fbffe6', a: '#2f7d32', b: '#f0592b', c: '#f7c52d' },
  grape:     { stage: ['#c9adff', '#3d1b7c'], shell: '#7a45d6', pop: '#bd9bff', bg: '#3a1a7a', ink: '#160836', hi: '#f5eeff', a: '#ff8a5c', b: '#5fe0c0', c: '#b58cff' },
  butter:    { stage: ['#ffdc6b', '#664300'], shell: '#e8ac08', pop: '#ffd23f', bg: '#ffe28a', ink: '#2b2003', hi: '#fffbea', a: '#e5482f', b: '#2d63c8', c: '#2f9e6a' },
  brick:     { stage: ['#ff9c86', '#6d1711'], shell: '#cf3b2a', pop: '#ff8f7a', bg: '#a52a1e', ink: '#2d0806', hi: '#fff0ea', a: '#ffc24a', b: '#ff8d78', c: '#70c1c9' },
  mint:      { stage: ['#a5e6b8', '#0b4f2d'], shell: '#1f9d5c', pop: '#63d892', bg: '#125a37', ink: '#052415', hi: '#effff4', a: '#ffdc5e', b: '#ff6f61', c: '#67d795' },
  sky:       { stage: ['#9adcf7', '#074664'], shell: '#1c93c9', pop: '#5cc5f2', bg: '#bfeafc', ink: '#06222f', hi: '#f6fdff', a: '#1576ad', b: '#ff6a3d', c: '#ffc93c' },
  sand:      { stage: ['#e8cfa4', '#523a1b'], shell: '#b98545', pop: '#e9b364', bg: '#f3dfbb', ink: '#2b1c0b', hi: '#fffaf0', a: '#c4532d', b: '#2f7f79', c: '#e6a532' },
  noir:      { stage: ['#c3c7d6', '#22253c'], shell: '#444a66', pop: '#d5d8e8', bg: '#171926', ink: '#0a0b12', hi: '#f2f3fa', a: '#5ff0b5', b: '#ff5d8f', c: '#ffd54a' },
}

const BY_SLUG = { sudoku: 'sky', 'connect-four': 'cobalt', golf: 'lime', 'fishing-sim': 'lagoon' }

// The colours of the place where a game is set. ink on pop is the play button: keep it at 4.5:1.
const WORLDS = Object.fromEntries(`
  slug             light  dark   shell  pop    bg     ink    hi     a      b      c      d
  breakout         eba9cf 511745 b03a86 ff9ad2 74275f 260a20 fff1d8 e5396a ffc24a a14c8a 5b1c4b
  space-invaders   ffb184 6b2212 d4552a ff9d66 4f2160 220b1c fff3dc f58a3e c4475a ffcb6b 7a2b45
  asteroids        d6cbb8 2e271d 6d6250 e3cfa6 1d1812 0d0a07 fff4d8 ff8a2e 8b7a63 cdb894 453b2e
  missile-command  8ed3d3 07434a 137f85 5fd6d2 0f4a52 04191d e9fff8 ff6a3d 2a8a8c ffd36b 0a3138
  frogger          ffb0c6 6e1b3c d63f76 ff93b4 178a86 26101a fff6e8 62bf3c ff6f96 ff9a45 0f6d6c
  tetris           f7b38c 5f1f10 b9431f ff9a62 40201a 1c0b08 fff0dc ffb02e ff5a36 4cc3ea 5b3026
  twenty48         c3deb0 1f4d33 a8752c edbf6c 17463a 2a1a0a f8ead0 e2a23c c4482f 3d78b8 0f332a
  minesweeper      bccbaa 2b3d22 5f7d46 b4d08c 3f5634 141c10 efece0 f0492e 7e9194 5f7276 2e4126
  wordle           f8ca92 583312 b8742a f5b560 1c4a45 0f1a1c fff4dc 2ea55f f2b134 5d6675 f3a66a
  slitherlink      c0e492 2b5418 4e9130 a5da66 48963a 14290d fbfff0 ff8fb8 ffd84f 2f6f2a 6fb84e
  nurikabe         8fe0e6 064a5c 0f93a8 55d3dd 1aa3b8 06262e fff2cf 35a052 ff6b4a f0d08c 0f7f97
  nonogram         e6d0ad 47311c 96683a e6b87c 6b4a30 1e1712 fdf5e2 474556 e5533d ffd873 50361f
  hitori           f5a18c 6b1712 c23626 ff927a c73b2a 2b0c0a fbf1dd 28336b ffc9d2 e9b458 8f2219
  masyu            e0a0bd 4b1130 9c2d5c f58cb4 7d2148 260812 fff6ee f3bd4e 1d2138 a43a66 5e1535
  kakuro           a3d8b6 0b4a2e 1c8053 7fd3a0 0f5c3d 062417 fff3c9 f0be4b c98a24 e25a3c 0a452d
  lights-out       a9b8f2 19225e 3a4cb4 94a9f7 18245c 0a1030 fff3d0 ffcf5a e2623f 3f8a84 2b3a80
  bridges-hashi    bfe6f5 0c4763 2580ab 86d3f2 12405f 061a29 f4fbff ffc94f e2503c b57a2e 0c3049
  peg-solitaire    ffbccf 74233f d84f7c ff9fbd b5e0cc 33131f fffaf4 e0457a 8fc04c b08be0 f0b03c
  rush-hour        c3c8d8 22263a 4a5170 cdd4ea 272b3d 0c0e17 f5f6fa e8303e ffc83e 2bab9b 3a3f55
  reversi          9ce0d2 07483f 15897b 66d3bf 1b8d92 0a1f20 fff8ea 12604c ff7a3c e9b85a 3fa06a
  checkers         f0ae84 63220d b4481f ff9d6b e3bb82 231310 fff0da d8342c 7a4526 f2a32e 4a2716
  nine-mens-morris ead5ab 4e3d1d a27c3c e8c27a ecd8b0 2a1d10 fff8e8 f0692e 2c48c8 5fb04a a5845a
  chinese-checkers b9b0f5 2a2170 5a49c4 b3a4ff 1c1b5c 0b0a2c fff6e0 5cc8f5 ff5f5a e3ad4b 2c2f86
  pinball          ffbb7c 702a08 d4621a ffa558 ffd394 151a3c fff6e4 f0702c 223a86 ffc33a 4a66bd
  angry-slings     9cc6dc 0f3450 2a6a92 86c5e6 143553 07131f fbf0c4 ffd95e a4683a 9fdcf0 0c2238
  rope-cutter      bfe6c4 1b5136 3a915f 8fdba6 d9f1df 123322 ffffff 3f9a5a d8693a ffb530 a5d6b5
  line-rider       a8d6e4 114a5c 2f86a0 7ccbe2 4fa9c0 0b2a36 ffffff e63f34 ffc638 8a5a34 a9dbe6
  flappy           d0b2f2 44226e 7d48b4 c9a0ff 7b4a9e 1f0f36 fff3d6 ffd35a ff8748 28b4c6 4b2c78
  doodle-jump      a9ccff 16408c 3a72cf 8fbbff 86bdf5 0f2030 ffffff 3a9e43 e5305f 7a4bc4 2a7a34
  icy-tower        f4b0b6 5c2036 b04a66 ff9fae 93506a 2a1020 fff4f0 e6a35a ff6f2c d58fa0 6e3550
  subway-runner    86d0ea 053f60 1479ab 62c3ee 1078a8 051e30 f0fbff e0894a ffcf3f 3d5b2a 0b5680
  temple-runner    e2aede 4d1a57 95419c eca0ea 9a4a9b 1f0a26 ffeedd ffb23a 2f63c4 1d5c47 c9a88a
  pacman           ecd0ad 4c2d1f 9c6238 efbd82 43213d 1c0c1a fff5e6 ffcf7a ff8db0 8fa9d6 efdcc0
  centipede        c6dd8c 31480f 6b8f22 b9dc62 2f5b2f 10200d fff6dc ffc23a e8402e 63b4ff 23471f
  tempest          c9adff 351470 7a45d6 bd9bff 170b35 0b0420 f7ecff ffd34a ff5fb0 a86bff 2c1660
  galaga           a2baf0 142b6c 2f55b8 8fb0ff 0c1f4a 060d24 f3f8ff ff4f5e 4f7dff ffb938 1f4fa0
  defender         a0e8d0 0a4a44 17907c 68dcbc 0d2f52 061526 f1fbff ffb02e ff5a3c 4fe0b0 3f87a6
  tower-defense    ffab97 74190f cc3a26 ff927c 4d8f3a 1c1208 fff2d6 e23d2c c9925a ffcf4a 3a742c
  mini-rts         f5cf8f 5c3d10 b57a24 f2bd62 f0c27e 2b160c fff3dc 16a095 c8402f 6b3f73 d99a54
  city-builder     cce88c 3a5010 71971f b9dd5c a9d468 20280c fff6e2 dd5638 2796ad ffc64a 7f8794
  snake-ai         ffd873 634600 c0860c ffc93c 2f6632 1c1405 fffbe8 ffbb38 e23a34 8a4a1c 285a2c
  sokoban          c6bade 372a54 6e589c c4b0ee 8b7fa0 1c1428 fff3dc 1a9c88 ff7c30 ffc93e 6f6486
  whack            90d2e8 08455f 1b83ab 6fcbec d9a769 0a2330 fff6e6 f26a49 1f7ea0 c08a2e b57f45
  simon            f3a78f 5b1a16 a83c2c ff9b82 3d1418 1b0708 fff0e4 e2384c 32b46a ffb734 632528
  reaction         c2ecdc 1c4a40 2f8c77 93dcc4 1b2523 0b1210 f4fffa c9f2e2 e8283c f7bb3e 34433f
  rhythm-tap       e4adf2 4d1366 a03cc4 ea9cff 2b1050 13062a fff2ff ff4f7e ffb733 3fd49a 4a1c80
  bullet-hell      dfe0c4 3c4130 7c8560 ccd4a4 e6eddc 201a12 ffffff e29a34 4250b8 e23a34 6a4430
  game-of-life     f4e470 544a08 a68f10 ecd83e 63665f 1a1b16 fffbd8 f7dd3a ff962c 7b7e76 50534d
  powder           ffbd90 692b0a c65a1e ffa666 24402f 0b160e fff1d2 ff6a2c 1e9db4 ecc062 9aa294
  idle-miner       cbb0f7 3b1c74 7b4bcb bfa0ff 4c3069 180c28 fff1d8 ffc53a 9fb4cc 55cfe6 35204d
  farming-sim      ffe180 5e4700 be8906 ffd248 34479c 1b1407 fff8dc ffc42e c93a2c 4f9a3c 5a3a22
`.trim().split('\n').slice(1).map((row) => {
  const [slug, light, dark, shell, pop, bg, ink, hi, a, b, c, d] = row.trim().split(/ +/).map((v, i) => (i ? `#${v}` : v))
  return [slug, { stage: [light, dark], shell, pop, bg, ink, hi, a, b, c, d }]
}))
const NAMES = Object.keys(PALETTES)

export function paletteFor(slug = '') {
  const known = WORLDS[slug] ?? PALETTES[BY_SLUG[slug]]
  if (known) return known
  // New games still get a stable colour before anyone picks one.
  let h = 0
  for (const ch of slug) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return PALETTES[NAMES[h % NAMES.length]]
}

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export const channels = (hex) => rgb(hex).join(' ')
export function mix(a, b, t) {
  const x = rgb(a), y = rgb(b)
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`
}

// The number seal: the plastic, darkened just enough for its white number to have 4.5:1.
const light = (hex) => { const [r, g, b] = rgb(hex).map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b }
export function sealFor(p) {
  let t = 0, seal = p.shell
  while (t < 1 && 1.05 / (light(seal) + 0.05) < 4.5) seal = mix(p.shell, p.ink, t += 0.02)
  return seal
}

// The same drawing in shades of the stage colour, for the scenery.
export function tonal(p, theme) {
  const base = p.stage[theme === 'light' ? 0 : 1]
  const [up, down] = theme === 'light' ? ['#ffffff', p.shell] : [p.pop, '#000000']
  const u = theme === 'light' ? 0.34 : 0.1
  const d = theme === 'light' ? 0.22 : 0.3
  return {
    ...p,
    bg: base,
    ink: mix(base, down, d * 1.25),
    hi: mix(base, up, u * 1.25),
    a: mix(base, up, u),
    b: mix(base, down, d),
    c: mix(base, up, u * 0.55),
    d: mix(base, down, d * 0.6),
  }
}
