// Arcade game registry — single source of truth for every game shipping
// in the /arcade hub. Each entry drives:
//   1. The hub grid (icon, title, category, description, difficulty)
//   2. The route table in App.jsx (slug → lazy component)
//   3. The GameShell top bar (title, category chip)
//
// Sibling agents building individual games import from here to keep
// metadata consistent. Add new games by appending to GAMES — no other
// file needs to change if you also drop the matching component at
// src/pages/arcade/<PascalSlug>.jsx.

// Card / gambling category removed 2026-09 — Solitaire, Blackjack, Poker,
// Baccarat and Rummy were pulled from the arcade because betting-style card
// games don't fit a professional software portfolio. Their slots were
// backfilled with Nikoli-style logic puzzles (Slitherlink, Nurikabe, Nonogram,
// Hitori, Masyu, Kakuro, Lights Out, Bridges/Hashi, Peg Solitaire, Rush Hour)
// — all pure-deduction games that showcase algorithmic thinking instead of
// luck. See src/pages/arcade/ for the corresponding component files.
export const CATEGORIES = [
  'Arcade',
  'Puzzle',
  'Board',
  'Physics',
  'Runner',
  'Retro',
  'Strategy',
  'Reflex',
  'Sim',
]

// Category → accent hue mapping. Used for chips + category filters on the
// hub grid. Keep these Tailwind hues static so JIT doesn't strip them.
export const CATEGORY_ACCENTS = {
  Arcade:   { chip: 'text-amber-300 bg-amber-500/15 border-amber-500/30',   dot: 'bg-amber-400',   ring: 'hover:border-amber-500/50' },
  Puzzle:   { chip: 'text-cyan-300 bg-cyan-500/15 border-cyan-500/30',      dot: 'bg-cyan-400',    ring: 'hover:border-cyan-500/50' },
  Board:    { chip: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30', dot: 'bg-emerald-400', ring: 'hover:border-emerald-500/50' },
  Physics:  { chip: 'text-violet-300 bg-violet-500/15 border-violet-500/30', dot: 'bg-violet-400', ring: 'hover:border-violet-500/50' },
  Runner:   { chip: 'text-fuchsia-300 bg-fuchsia-500/15 border-fuchsia-500/30', dot: 'bg-fuchsia-400', ring: 'hover:border-fuchsia-500/50' },
  Retro:    { chip: 'text-yellow-300 bg-yellow-500/15 border-yellow-500/30', dot: 'bg-yellow-400', ring: 'hover:border-yellow-500/50' },
  Strategy: { chip: 'text-sky-300 bg-sky-500/15 border-sky-500/30',         dot: 'bg-sky-400',    ring: 'hover:border-sky-500/50' },
  Reflex:   { chip: 'text-orange-300 bg-orange-500/15 border-orange-500/30', dot: 'bg-orange-400', ring: 'hover:border-orange-500/50' },
  Sim:      { chip: 'text-lime-300 bg-lime-500/15 border-lime-500/30',      dot: 'bg-lime-400',    ring: 'hover:border-lime-500/50' },
}

// Category → gradient preview for game cards without a custom thumbnail.
export const CATEGORY_GRADIENTS = {
  Arcade:   'linear-gradient(135deg,#f59e0b,#ef4444,#7c3aed)',
  Puzzle:   'linear-gradient(135deg,#0ea5e9,#22d3ee,#0f172a)',
  Board:    'linear-gradient(135deg,#10b981,#0d9488,#0f172a)',
  Physics:  'linear-gradient(135deg,#8b5cf6,#ec4899,#0f172a)',
  Runner:   'linear-gradient(135deg,#d946ef,#f97316,#7c3aed)',
  Retro:    'linear-gradient(135deg,#eab308,#f97316,#0f172a)',
  Strategy: 'linear-gradient(135deg,#0284c7,#0ea5e9,#0f172a)',
  Reflex:   'linear-gradient(135deg,#f97316,#ef4444,#0f172a)',
  Sim:      'linear-gradient(135deg,#84cc16,#10b981,#0f172a)',
}

export const GAMES = [
  // Arcade Pack (5)
  { slug: 'breakout',        title: 'Breakout',            category: 'Arcade',   icon: '🧱', difficulty: 2, estMinutes: 5, desc: 'Bounce the ball, break the bricks, don\'t drop it.' },
  { slug: 'space-invaders',  title: 'Space Invaders',      category: 'Arcade',   icon: '👾', difficulty: 3, estMinutes: 5, desc: 'Alien waves descend. You have a laser cannon.' },
  { slug: 'asteroids',       title: 'Asteroids',           category: 'Arcade',   icon: '🌑', difficulty: 3, estMinutes: 5, desc: 'Rotate, thrust, shoot the rocks. Beware the saucer.' },
  { slug: 'missile-command', title: 'Missile Command',     category: 'Arcade',   icon: '🚀', difficulty: 3, estMinutes: 5, desc: 'Defend six cities from ICBMs. Cursor to aim.' },
  { slug: 'frogger',         title: 'Frogger',             category: 'Arcade',   icon: '🐸', difficulty: 3, estMinutes: 5, desc: 'Cross a road and a river without getting flattened.' },

  // Puzzle Pack (5)
  { slug: 'tetris',          title: 'Tetris',              category: 'Puzzle',   icon: '🟦', difficulty: 3, estMinutes: 10, desc: 'Rotate tetrominoes to fill lines.' },
  { slug: 'twenty48',        title: '2048',                category: 'Puzzle',   icon: '🎯', difficulty: 2, estMinutes: 8, desc: 'Slide tiles, merge equal numbers, reach 2048.' },
  { slug: 'sudoku',          title: 'Sudoku',              category: 'Puzzle',   icon: '🔢', difficulty: 4, estMinutes: 20, desc: 'Fill 9×9 grid so every row, column, box has 1-9.' },
  { slug: 'minesweeper',     title: 'Minesweeper',         category: 'Puzzle',   icon: '💣', difficulty: 3, estMinutes: 10, desc: 'Flag mines by deducing from number hints.' },
  { slug: 'wordle',          title: 'Wordle',              category: 'Puzzle',   icon: '🔤', difficulty: 2, estMinutes: 5, desc: '5-letter guess. Green = right spot, yellow = wrong spot.' },

  // Logic Puzzle Pack (10) — backfilled the retired Card slot with
  // Nikoli-style deduction puzzles. Pure logic, no RNG, no luck.
  // `comingSoon` = the route is still a placeholder: the hub labels the card
  // and leaves it out of every count, pick and difficulty / play-time claim.
  // Drop the flag when the real game ships.
  { slug: 'slitherlink',     title: 'Slitherlink',         category: 'Puzzle', comingSoon: true,   icon: '➰', difficulty: 4, estMinutes: 15, desc: 'Draw a single closed loop obeying every numbered cell.' },
  { slug: 'nurikabe',        title: 'Nurikabe',            category: 'Puzzle', comingSoon: true,   icon: '🏝️', difficulty: 4, estMinutes: 15, desc: 'Shade cells so islands match their number clues and the sea stays connected.' },
  { slug: 'nonogram',        title: 'Nonogram',            category: 'Puzzle', comingSoon: true,   icon: '🖼️', difficulty: 3, estMinutes: 12, desc: 'Fill the grid from the row and column run-length clues.' },
  { slug: 'hitori',          title: 'Hitori',              category: 'Puzzle', comingSoon: true,   icon: '⬛', difficulty: 4, estMinutes: 10, desc: 'Shade cells so no number repeats in a row or column — unshaded cells stay connected.' },
  { slug: 'masyu',           title: 'Masyu',               category: 'Puzzle', comingSoon: true,   icon: '⚪', difficulty: 4, estMinutes: 10, desc: 'Draw a loop that turns on black pearls and goes straight through white ones.' },
  { slug: 'kakuro',          title: 'Kakuro',              category: 'Puzzle', comingSoon: true,   icon: '➕', difficulty: 4, estMinutes: 20, desc: 'Cross-sums: fill digits 1-9 so each run adds up to its clue with no repeats.' },
  { slug: 'lights-out',      title: 'Lights Out',          category: 'Puzzle', comingSoon: true,   icon: '💡', difficulty: 3, estMinutes: 10, desc: 'Toggle cells — and their neighbours — until every light is off.' },
  { slug: 'bridges-hashi',   title: 'Bridges (Hashi)',     category: 'Puzzle', comingSoon: true,   icon: '🌉', difficulty: 4, estMinutes: 10, desc: 'Connect islands with straight bridges matching each island\'s number.' },
  { slug: 'peg-solitaire',   title: 'Peg Solitaire',       category: 'Puzzle', comingSoon: true,   icon: '🎯', difficulty: 3, estMinutes: 8, desc: 'Jump pegs over pegs until one remains on the English board.' },
  { slug: 'rush-hour',       title: 'Rush Hour',           category: 'Puzzle', comingSoon: true,   icon: '🚗', difficulty: 3, estMinutes: 8, desc: 'Slide blocking cars aside to free the red car out of the gridlock.' },

  // Board Pack (5)
  { slug: 'connect-four',    title: 'Connect Four',        category: 'Board',    icon: '🔴', difficulty: 3, estMinutes: 10, desc: 'Drop pieces. Four in a row wins.' },
  { slug: 'reversi',         title: 'Reversi',             category: 'Board',    icon: '⚫', difficulty: 4, estMinutes: 10, desc: 'Flip discs by sandwiching. Most discs wins.' },
  { slug: 'checkers',        title: 'Checkers',            category: 'Board',    icon: '⬛', difficulty: 3, estMinutes: 10, desc: 'Jump captures. Kings move both ways.' },
  { slug: 'nine-mens-morris',title: "Nine Men's Morris",   category: 'Board',    icon: '⚪', difficulty: 3, estMinutes: 10, desc: 'Form mills (3 in a row) to remove opponent pieces.' },
  { slug: 'chinese-checkers',title: 'Chinese Checkers',    category: 'Board',    icon: '⭐', difficulty: 3, estMinutes: 10, desc: 'Race pieces across the star board.' },

  // Physics Pack (5)
  { slug: 'pinball',         title: 'Pinball',             category: 'Physics',  icon: '🎯', difficulty: 3, estMinutes: 5, desc: 'Flippers, bumpers, ramps. Keep the ball alive.' },
  { slug: 'golf',            title: 'Mini Golf',           category: 'Physics',  icon: '⛳', difficulty: 2, estMinutes: 5, desc: 'Drag to aim, release to putt. Fewest strokes wins.' },
  { slug: 'angry-slings',    title: 'Angry Slings',        category: 'Physics',  icon: '🪃', difficulty: 3, estMinutes: 5, desc: 'Slingshot projectiles at towers. Physics chain reactions.' },
  { slug: 'rope-cutter',     title: 'Rope Cutter',         category: 'Physics',  icon: '✂️', difficulty: 3, estMinutes: 5, desc: 'Cut ropes to feed the treat. Timing matters.' },
  { slug: 'line-rider',      title: 'Line Rider',          category: 'Physics',  icon: '🛷', difficulty: 2, estMinutes: 5, desc: 'Draw a track. Sledder rides it.' },

  // Runner Pack (5)
  { slug: 'flappy',          title: 'Flappy',              category: 'Runner',   icon: '🐤', difficulty: 3, estMinutes: 3, desc: 'Tap to flap. Squeeze through pipes.' },
  { slug: 'doodle-jump',     title: 'Doodle Jump',         category: 'Runner',   icon: '🦘', difficulty: 3, estMinutes: 3, desc: 'Auto-jump. Land on platforms, avoid the void.' },
  { slug: 'icy-tower',       title: 'Icy Tower',           category: 'Runner',   icon: '🧊', difficulty: 3, estMinutes: 3, desc: 'Climb by chaining wall jumps. Screen scrolls up faster over time.' },
  { slug: 'subway-runner',   title: 'Subway Runner',       category: 'Runner',   icon: '🏃', difficulty: 3, estMinutes: 3, desc: 'Three lanes. Dodge oncoming trains, jump barriers.' },
  { slug: 'temple-runner',   title: 'Temple Runner',       category: 'Runner',   icon: '🏛️', difficulty: 3, estMinutes: 3, desc: 'Turn corners, jump gaps, slide under vines.' },

  // Retro Pack (5)
  { slug: 'pacman',          title: 'Pac-Man',             category: 'Retro',    icon: '🟡', difficulty: 3, estMinutes: 6, desc: 'Chomp dots. Avoid ghosts. Eat power pellets to fight back.' },
  { slug: 'centipede',       title: 'Centipede',           category: 'Retro',    icon: '🐛', difficulty: 3, estMinutes: 6, desc: 'Shoot the centipede as it winds down. Watch for spiders.' },
  { slug: 'tempest',         title: 'Tempest',             category: 'Retro',    icon: '🕳️', difficulty: 4, estMinutes: 6, desc: 'Vector-graphics wireframe tunnel. Blast enemies climbing up.' },
  { slug: 'galaga',          title: 'Galaga',              category: 'Retro',    icon: '🚀', difficulty: 4, estMinutes: 6, desc: 'Vertical scroller. Formation attacks. Rescue captured ships for double firepower.' },
  { slug: 'defender',        title: 'Defender',            category: 'Retro',    icon: '🛸', difficulty: 4, estMinutes: 6, desc: 'Rescue humans from abductors on a scrolling planet.' },

  // Strategy Pack (5)
  { slug: 'tower-defense',   title: 'Tower Defense',       category: 'Strategy', icon: '🗼', difficulty: 4, estMinutes: 15, desc: 'Build towers on a path. Waves of enemies march.' },
  { slug: 'mini-rts',        title: 'Mini RTS',            category: 'Strategy', icon: '⚔️', difficulty: 4, estMinutes: 20, desc: 'Gather, build, command squads. Fog of war.' },
  { slug: 'city-builder',    title: 'City Builder',        category: 'Strategy', icon: '🏙️', difficulty: 3, estMinutes: 20, desc: 'Zone, tax, watch neighbourhoods evolve.' },
  { slug: 'snake-ai',        title: 'Snake AI',            category: 'Strategy', icon: '🐍', difficulty: 3, estMinutes: 15, desc: 'Watch a genetic-algorithm-trained snake play itself.' },
  { slug: 'sokoban',         title: 'Sokoban',             category: 'Strategy', icon: '📦', difficulty: 4, estMinutes: 15, desc: 'Push boxes onto targets. No pulls.' },

  // Reflex Pack (5)
  { slug: 'whack',           title: 'Whack-a-Mole',        category: 'Reflex',   icon: '🔨', difficulty: 2, estMinutes: 2, desc: 'Tap the moles as they pop up.' },
  { slug: 'simon',           title: 'Simon',               category: 'Reflex',   icon: '🎨', difficulty: 3, estMinutes: 3, desc: 'Repeat the growing colour sequence.' },
  { slug: 'reaction',        title: 'Reaction Test',       category: 'Reflex',   icon: '⚡', difficulty: 1, estMinutes: 1, desc: 'Wait for green. Tap as fast as possible.' },
  { slug: 'rhythm-tap',      title: 'Rhythm Tap',          category: 'Reflex',   icon: '🎵', difficulty: 3, estMinutes: 2, desc: 'Tap on the beat. Four lanes, cascading notes.' },
  { slug: 'bullet-hell',     title: 'Bullet Hell',         category: 'Reflex',   icon: '🌸', difficulty: 5, estMinutes: 2, desc: 'Weave through hundreds of projectiles.' },

  // Simulation Pack (5)
  { slug: 'game-of-life',    title: 'Game of Life',        category: 'Sim',      icon: '🦠', difficulty: 2, estMinutes: 5, desc: 'Conway\'s classic. Paint cells, watch generations evolve.' },
  { slug: 'powder',          title: 'Powder Game',         category: 'Sim',      icon: '🏖️', difficulty: 2, estMinutes: 8, desc: 'Falling-sand sim. Sand, water, fire, salt, plant.' },
  { slug: 'idle-miner',      title: 'Idle Miner',          category: 'Sim',      icon: '⛏️', difficulty: 1, estMinutes: 10, desc: 'Auto-mine, buy upgrades, prestige.' },
  { slug: 'farming-sim',     title: 'Farming Sim',         category: 'Sim',      icon: '🌾', difficulty: 2, estMinutes: 8, desc: 'Plant, water, harvest, sell. Seasons cycle.' },
  { slug: 'fishing-sim',     title: 'Fishing Sim',         category: 'Sim',      icon: '🎣', difficulty: 2, estMinutes: 8, desc: 'Cast, hook, reel. Depth-based species.' },
]

// Games you can actually play — every number and recommendation uses this.
export const PLAYABLE_GAMES = GAMES.filter((g) => !g.comingSoon)

// Lookup by slug — used by the /arcade/:slug route resolver and by the
// GameShell (to auto-look-up title/category if the caller doesn't pass
// them explicitly, though the caller *should* pass them for tree-shaking).
export const GAMES_BY_SLUG = GAMES.reduce((acc, g) => {
  acc[g.slug] = g
  return acc
}, {})

// Slug → PascalCase component name. Matches the file that the sibling
// agents will create at src/pages/arcade/<PascalSlug>.jsx.
export function toPascalCase(slug) {
  return slug
    .split('-')
    .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
    .join('')
}
