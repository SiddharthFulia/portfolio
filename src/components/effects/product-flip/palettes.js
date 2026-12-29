// Flat poster palettes, one per cartridge. Neighbours in the registry never
// share one, so every flip changes the whole room.
//   stage: hero background [light theme, dark theme]   shell: plastic
//   pop: play button + small accents                   bg/ink/hi/a/b/c: label art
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

const BY_SLUG = {
  breakout: 'tangerine', 'space-invaders': 'grape', asteroids: 'noir', 'missile-command': 'brick', frogger: 'lime',
  tetris: 'cobalt', twenty48: 'butter', sudoku: 'sky', minesweeper: 'sand', wordle: 'mint',
  slitherlink: 'berry', nurikabe: 'lagoon', nonogram: 'tangerine', hitori: 'noir', masyu: 'butter',
  kakuro: 'grape', 'lights-out': 'cobalt', 'bridges-hashi': 'sky', 'peg-solitaire': 'brick', 'rush-hour': 'lime',
  'connect-four': 'cobalt', reversi: 'mint', checkers: 'berry', 'nine-mens-morris': 'sand', 'chinese-checkers': 'lagoon',
  pinball: 'grape', golf: 'lime', 'angry-slings': 'sky', 'rope-cutter': 'berry', 'line-rider': 'noir',
  flappy: 'sky', 'doodle-jump': 'butter', 'icy-tower': 'cobalt', 'subway-runner': 'tangerine', 'temple-runner': 'mint',
  pacman: 'noir', centipede: 'lime', tempest: 'grape', galaga: 'brick', defender: 'lagoon',
  'tower-defense': 'sand', 'mini-rts': 'mint', 'city-builder': 'tangerine', 'snake-ai': 'lagoon', sokoban: 'butter',
  whack: 'brick', simon: 'noir', reaction: 'mint', 'rhythm-tap': 'berry', 'bullet-hell': 'cobalt',
  'game-of-life': 'lime', powder: 'sand', 'idle-miner': 'grape', 'farming-sim': 'butter', 'fishing-sim': 'lagoon',
}
const NAMES = Object.keys(PALETTES)

export function paletteFor(slug = '') {
  const known = BY_SLUG[slug]
  if (known) return PALETTES[known]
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
  }
}
