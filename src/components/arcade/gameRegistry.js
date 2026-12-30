// Arcade game registry — single source of truth for every game shipping
// in the /arcade hub. Each entry drives:
//   1. The hub grid (title, category, description, difficulty)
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

export const GAMES = [
  // Arcade Pack (5)
  { slug: 'breakout',        title: 'Breakout',            category: 'Arcade',   difficulty: 2, estMinutes: 5, desc: 'Bounce the ball, break the bricks, don\'t drop it.' },
  { slug: 'space-invaders',  title: 'Space Invaders',      category: 'Arcade',   difficulty: 3, estMinutes: 5, desc: 'Alien waves descend. You have a laser cannon.' },
  { slug: 'asteroids',       title: 'Asteroids',           category: 'Arcade',   difficulty: 3, estMinutes: 5, desc: 'Rotate, thrust, shoot the rocks. Beware the saucer.' },
  { slug: 'missile-command', title: 'Missile Command',     category: 'Arcade',   difficulty: 3, estMinutes: 5, desc: 'Six cities on a bay, three silos. Send up fire to meet the missiles.' },
  { slug: 'frogger',         title: 'Frogger',             category: 'Arcade',   difficulty: 3, estMinutes: 5, desc: 'Hop over a busy road and from back to back across the river, home to the lotus.' },

  // Puzzle Pack (5)
  { slug: 'tetris',          title: 'Tetris',              category: 'Puzzle',   difficulty: 3, estMinutes: 10, desc: 'Rotate tetrominoes to fill lines.' },
  { slug: 'twenty48',        title: '2048',                category: 'Puzzle',   difficulty: 2, estMinutes: 8, desc: 'Slide tiles, merge equal numbers, reach 2048.' },
  { slug: 'sudoku',          title: 'Sudoku',              category: 'Puzzle',   difficulty: 4, estMinutes: 20, desc: 'Fill 9×9 grid so every row, column, box has 1-9.' },
  { slug: 'minesweeper',     title: 'Minesweeper',         category: 'Puzzle',   difficulty: 3, estMinutes: 10, desc: 'Flag mines by deducing from number hints.' },
  { slug: 'wordle',          title: 'Wordle',              category: 'Puzzle',   difficulty: 2, estMinutes: 5, desc: '5-letter guess. Green = right spot, yellow = wrong spot.' },

  // Logic Puzzle Pack (10) — backfilled the retired Card slot with
  // Nikoli-style deduction puzzles. Pure logic, no RNG, no luck.
  // `comingSoon: true` (none right now) = the route is still a placeholder: the hub labels the card
  // and leaves it out of every count, pick and difficulty / play-time claim.
  // Drop the flag when the real game ships.
  { slug: 'slitherlink',     title: 'Slitherlink',         category: 'Puzzle',   difficulty: 4, estMinutes: 15, desc: 'Build one closed fence. Each number says how many of its sides have fence.' },
  { slug: 'nurikabe',        title: 'Nurikabe',            category: 'Puzzle',   difficulty: 4, estMinutes: 15, desc: 'Let the sea in until every number sits on an island of that many squares.' },
  { slug: 'nonogram',        title: 'Nonogram',            category: 'Puzzle', difficulty: 3, estMinutes: 12, desc: 'Fill the grid from the row and column run-length clues.' },
  { slug: 'hitori',          title: 'Hitori',              category: 'Puzzle',   difficulty: 4, estMinutes: 10, desc: 'Turn tiles over until no number repeats in a row or column, and the rest stay joined.' },
  { slug: 'masyu',           title: 'Masyu',               category: 'Puzzle',   difficulty: 4, estMinutes: 10, desc: 'String all the pearls on one closed chain: straight on white ones, turning on black ones.' },
  { slug: 'kakuro',          title: 'Kakuro',              category: 'Puzzle', difficulty: 4, estMinutes: 20, desc: 'Cross-sums: fill digits 1-9 so each run adds up to its clue with no repeats.' },
  { slug: 'lights-out',      title: 'Lights Out',          category: 'Puzzle',difficulty: 3, estMinutes: 10, desc: 'Toggle cells — and their neighbours — until every light is off.' },
  { slug: 'bridges-hashi',   title: 'Bridges (Hashi)',     category: 'Puzzle', difficulty: 4, estMinutes: 10, desc: 'Connect islands with straight bridges matching each island\'s number.' },
  { slug: 'peg-solitaire',   title: 'Peg Solitaire',       category: 'Puzzle', difficulty: 3, estMinutes: 8, desc: 'Jump over macarons to eat them, until one is left in the centre.' },
  { slug: 'rush-hour',       title: 'Rush Hour',           category: 'Puzzle', difficulty: 3, estMinutes: 8, desc: 'Slide blocking cars aside to free the red car out of the gridlock.' },

  // Board Pack (5)
  { slug: 'connect-four',    title: 'Connect Four',        category: 'Board',    difficulty: 3, estMinutes: 10, desc: 'Drop pieces. Four in a row wins.' },
  { slug: 'reversi',         title: 'Reversi',             category: 'Board',    difficulty: 4, estMinutes: 10, desc: 'Flip discs by sandwiching. Most discs wins.' },
  { slug: 'checkers',        title: 'Checkers',            category: 'Board',    difficulty: 3, estMinutes: 10, desc: 'Jump captures. Kings move both ways.' },
  { slug: 'nine-mens-morris',title: "Nine Men's Morris",   category: 'Board',    difficulty: 3, estMinutes: 10, desc: 'Form mills (3 in a row) to remove opponent pieces.' },
  { slug: 'chinese-checkers',title: 'Chinese Checkers',    category: 'Board',    difficulty: 3, estMinutes: 10, desc: 'Race pieces across the star board.' },

  // Physics Pack (5)
  { slug: 'pinball',         title: 'Pinball',             category: 'Physics',  difficulty: 3, estMinutes: 5, desc: 'Flippers, bumpers, slingshots. Keep the ball alive.' },
  { slug: 'golf',            title: 'Mini Golf',           category: 'Physics',  difficulty: 2, estMinutes: 5, desc: 'Drag to aim, release to putt. Fewest strokes wins.' },
  { slug: 'angry-slings',    title: 'Angry Slings',        category: 'Physics',  difficulty: 3, estMinutes: 5, desc: 'A branch with a temper throws stones at towers. Break the jars and set the fireflies free.' },
  { slug: 'rope-cutter',     title: 'Rope Cutter',         category: 'Physics',  difficulty: 3, estMinutes: 5, desc: 'Cut the twines so that the bulb falls into the pot and blooms.' },
  { slug: 'line-rider',      title: 'Line Rider',          category: 'Physics',  difficulty: 2, estMinutes: 5, desc: 'Draw the slope, send the rider, bring him to the flag. 24 levels and a free valley.' },

  // Runner Pack (5)
  { slug: 'flappy',          title: 'Flappy',              category: 'Runner',   difficulty: 3, estMinutes: 3, desc: 'A kingfisher over a lake at night. Every pair of lanterns you pass lights up.' },
  { slug: 'doodle-jump',     title: 'Doodle Jump',         category: 'Runner',   difficulty: 3, estMinutes: 3, desc: 'A radish jumps by itself. Steer it from leaf to leaf, up to the stars.' },
  { slug: 'icy-tower',       title: 'Icy Tower',           category: 'Runner',   difficulty: 3, estMinutes: 3, desc: 'A mountain goat kicks its way up a tower of ice. The lava below rises faster the higher you get.' },
  { slug: 'subway-runner',   title: 'Subway Runner',       category: 'Runner',   difficulty: 3, estMinutes: 3, desc: 'Three lanes, three worlds. Jump the barriers, slide under the signs.' },
  { slug: 'temple-runner',   title: 'Temple Runner',       category: 'Runner',   difficulty: 3, estMinutes: 3, desc: 'Turn corners, jump gaps, slide under vines.' },

  // Retro Pack (5)
  { slug: 'pacman',          title: 'Pac-Man',             category: 'Retro',    difficulty: 3, estMinutes: 6, desc: 'A dust bunny eats the crumbs off the carpet, and four cleaning robots are after it.' },
  { slug: 'centipede',       title: 'Centipede',           category: 'Retro',    difficulty: 3, estMinutes: 6, desc: 'Shoot the centipede as it winds down. Watch for spiders.' },
  { slug: 'tempest',         title: 'Tempest',             category: 'Retro',    difficulty: 4, estMinutes: 6, desc: 'A claw on the rim of a glass tube. Shoot what climbs up.' },
  { slug: 'galaga',          title: 'Galaga',              category: 'Retro',    difficulty: 4, estMinutes: 6, desc: 'A swarm flies in and dives at you. Win a captured ship back to fly two.' },
  { slug: 'defender',        title: 'Defender',            category: 'Retro',    difficulty: 4, estMinutes: 6, desc: 'Rescue humans from abductors on a scrolling planet.' },

  // Strategy Pack (5)
  { slug: 'tower-defense',   title: 'Tower Defense',       category: 'Strategy', difficulty: 4, estMinutes: 15, desc: 'Towers beside the road, beetles on it. Keep them out of the castle.' },
  { slug: 'mini-rts',        title: 'Mini RTS',            category: 'Strategy', difficulty: 4, estMinutes: 20, desc: 'Gather, build, command squads. Fog of war.' },
  { slug: 'city-builder',    title: 'City Builder',        category: 'Strategy', difficulty: 3, estMinutes: 20, desc: 'Zone, tax, watch neighbourhoods evolve.' },
  { slug: 'snake-ai',        title: 'Snake AI',            category: 'Strategy', difficulty: 3, estMinutes: 15, desc: 'Watch a genetic-algorithm-trained snake play itself.' },
  { slug: 'sokoban',         title: 'Sokoban',             category: 'Strategy', difficulty: 4, estMinutes: 15, desc: 'Push boxes onto targets. No pulls.' },

  // Reflex Pack (5)
  { slug: 'whack',           title: 'Whack-a-Mole',        category: 'Reflex',   difficulty: 2, estMinutes: 2, desc: 'Hit the octopuses before they duck.' },
  { slug: 'simon',           title: 'Simon',               category: 'Reflex',   difficulty: 3, estMinutes: 3, desc: 'Repeat the growing colour sequence.' },
  { slug: 'reaction',        title: 'Reaction Test',       category: 'Reflex',   difficulty: 1, estMinutes: 1, desc: 'Wait for the balloon to burst, then press as fast as you can.' },
  { slug: 'rhythm-tap',      title: 'Rhythm Tap',          category: 'Reflex',   difficulty: 3, estMinutes: 2, desc: 'Hit the drums on the beat and play the tune of the band.' },
  { slug: 'bullet-hell',     title: 'Bullet Hell',         category: 'Reflex',   difficulty: 4, estMinutes: 4, desc: 'A paper plane among drops of ink. Bring down five folded figures, one in each landscape.' },

  // Simulation Pack (5)
  { slug: 'game-of-life',    title: 'Game of Life',        category: 'Sim',      difficulty: 2, estMinutes: 5, desc: 'Conway\'s classic as lichen on a stone. Paint cells and watch them live.' },
  { slug: 'powder',          title: 'Powder Game',         category: 'Sim',      difficulty: 2, estMinutes: 8, desc: 'Sand, water, oil, wood and fire in a glass tank. Pour them together and watch.' },
  { slug: 'idle-miner',      title: 'Idle Miner',          category: 'Sim',      difficulty: 1, estMinutes: 10, desc: 'Auto-mine, buy upgrades, prestige.' },
  { slug: 'farming-sim',     title: 'Farming Sim',         category: 'Sim',      difficulty: 2, estMinutes: 8, desc: 'Plant, water, harvest, sell. Seasons cycle.' },
  { slug: 'fishing-sim',     title: 'Fishing Sim',         category: 'Sim',      difficulty: 2, estMinutes: 8, desc: 'Cast, hook, reel. Depth-based species.' },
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
