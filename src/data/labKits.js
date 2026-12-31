// Which lab demo gives its code, and for what. The Lab page and the lists for
// search read this; the code itself is in labCode/<demo> and loads with the panel.
// scripts/test-lab-code.mjs compares the two.

/** Said under every piece of code. Empty: the page says nothing about a licence. */
export const LICENCE = ''

// Shown in this order. short: the label in the row of the panel.
export const KITS = [
  { id: 'react',      family: 'ui',   name: 'React' },
  { id: 'tailwind',   family: 'ui',   name: 'React with Tailwind', short: 'Tailwind' },
  { id: 'next',       family: 'ui',   name: 'Next.js' },
  { id: 'vue',        family: 'ui',   name: 'Vue' },
  { id: 'svelte',     family: 'ui',   name: 'Svelte' },
  { id: 'angular',    family: 'ui',   name: 'Angular' },
  { id: 'html',       family: 'ui',   name: 'HTML' },
  { id: 'javascript', family: 'algo', name: 'JavaScript' },
  { id: 'typescript', family: 'algo', name: 'TypeScript' },
  { id: 'python',     family: 'algo', name: 'Python' },
  { id: 'java',       family: 'algo', name: 'Java' },
  { id: 'cpp',        family: 'algo', name: 'C++' },
]

const UI = ['react', 'tailwind', 'next', 'vue', 'svelte', 'angular', 'html']
const ALGO = ['javascript', 'typescript', 'python', 'java', 'cpp']

/** Demo id → the kits it has. */
export const LAB_KITS = {
  marquee: UI,
  warp: UI,
  neon: UI,
  morphing: UI,
  textanim: UI,
  aurora: UI,
  holographic: UI,
  silk: UI,
  shatter: UI,
  'photo-spiral': UI,
  magnetic: UI,
  cube: UI,
  gradient: UI,
  shadow: UI,
  'liquid-glass': UI,
  'scroll-reveal': UI,
  flashlight: UI,
  sorting: ALGO,
  pathfinding: ALGO,
  bst: ALGO,
  rbtree: ALGO,
  heap: ALGO,
  graph: ALGO,
  dp: ALGO,
  tictactoe: ALGO,
  code: ['javascript', 'typescript'],
  matrix: [...UI, 'python'],
  wave: [...UI, 'python'],
  neural: UI,
  particles: UI,
  glitch: UI,
  fractal: UI,
  gravity: UI,
  gameoflife: UI,
  solar: UI,
}

/** The demos without code: what the page says in its place. */
export const NO_CODE = {
  'thinking-orbs': { say: "This one is somebody else's library:", name: 'thinking-orbs', href: 'https://github.com/Jakubantalik/thinking-orbs' },
  sql: { say: 'This one has no code to copy.' },
}

export const kitsOf = (demo) => LAB_KITS[demo] ?? []

/** "React, Next.js and Vue", or '' for a demo without code. */
export const kitNames = (demo) => {
  const names = KITS.filter((k) => kitsOf(demo).includes(k.id) && k.id !== 'tailwind').map((k) => k.name)
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names.join()
}
