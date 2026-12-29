// The /lab demos: one line per demo. The Lab page, the Workbench menu and the
// search read names and descriptions from here; the component behind each id is
// in src/pages/Lab.jsx, its picture in cardPictures.js.

// hue: a --cat-* token or a sixth colour, used only for the small dot or label on
// each tile and the marks in the category row.
export const LAB_CATEGORIES = [
  { id: 'motion',       label: 'Motion',       desc: 'Animations, marquees, morph & wave',   hue: 'var(--cat-eng)'  },
  { id: 'effects',      label: 'Effects',      desc: 'Particles, shaders, glow, distortion', hue: 'var(--cat-sim)'  },
  { id: 'interactions', label: 'Interactions', desc: 'Hover, drag, magnetic, generators',    hue: 'var(--cat-ai)'   },
  { id: 'simulations',  label: 'Simulations',  desc: 'Physics, gravity, cellular automata',  hue: 'var(--cat-tool)' },
  { id: 'algorithms',   label: 'Algorithms',   desc: 'Sorting, pathfinding, trees, graphs',  hue: 'var(--cat-game)' },
  { id: 'games-data',   label: 'Games & Data', desc: 'Games, SQL, code sandboxes',           hue: '#6ea8fe'         },
]

export const LAB_DEMOS = [
  // Motion (6)
  { id: 'aurora',      cat: 'motion',       title: 'Aurora Borealis',       desc: 'Pure CSS aurora + starfield · blend-modes · zero JS.',           tags: ['CSS', 'Starfield', 'Blend'] },
  { id: 'morphing',    cat: 'motion',       title: 'Morphing Blob',         desc: 'Border-radius blob morphs to the mouse · frosted glass.',        tags: ['Border-radius', 'Glass', 'Mouse'] },
  { id: 'marquee',     cat: 'motion',       title: 'Infinite Marquee',      desc: 'Glassmorphic shimmering marquee · hover to pause.',              tags: ['Glass', 'Shimmer', 'Loop'] },
  { id: 'textanim',    cat: 'motion',       title: 'Text Animator',         desc: '8 effects · type your own text · color + speed controls.',      tags: ['8 effects', 'Custom text', 'Speed'] },
  { id: 'neon',        cat: 'motion',       title: 'Neon Sign Text',        desc: 'CSS glow · flicker · letter-by-letter reveal.',                  tags: ['CSS Glow', 'Flicker'] },
  { id: 'wave',        cat: 'motion',       title: 'Wave Visualizer',       desc: 'Sine · triangle · square · layered wave engine on canvas.',      tags: ['Canvas', 'Sine/Tri/Sq', 'Layers'] },

  // Effects (7)
  { id: 'warp',        cat: 'effects',      title: 'Warp Drive',            desc: 'Starfield warp · blue-shift trails · pure canvas.',              tags: ['Canvas', 'Starfield', 'Blue-shift'] },
  { id: 'neural',      cat: 'effects',      title: 'Neural Particles',      desc: 'Particles that repel the cursor · connective lines.',            tags: ['Canvas', 'Mouse repel'] },
  { id: 'particles',   cat: 'effects',      title: 'Particle Playground',   desc: 'Attract / repel · gravity wells · pick a palette.',              tags: ['Canvas', 'Gravity wells', 'Palettes'] },
  { id: 'glitch',      cat: 'effects',      title: 'Glitch Text',           desc: 'Type text · RGB split · VHS scanline · canvas glitch.',          tags: ['Canvas', 'RGB Split', 'VHS'] },
  { id: 'matrix',      cat: 'effects',      title: 'Matrix Rain',           desc: 'Katakana rain · canvas · that Matrix feeling.',                  tags: ['Katakana', 'Canvas'] },
  { id: 'fractal',     cat: 'effects',      title: 'Mandelbrot Fractal',    desc: 'Deep zoom · complex-plane fractal · pan + zoom.',            tags: ['Deep zoom', 'Complex plane'] },
  { id: 'holographic', cat: 'effects',      title: 'Holographic Card',      desc: '3D tilt · rainbow foil overlay · mouse tracked.',                tags: ['3D Tilt', 'Rainbow', 'Mouse'] },

  // Interactions (5)
  { id: 'thinking-orbs', cat: 'interactions', title: 'Thinking Orbs',        desc: 'UI/UX guide for AI loading states · 9 states · 2 sizes · live controls.', tags: ['AI UX', '9 states', 'MIT'] },
  { id: 'magnetic',    cat: 'interactions', title: 'Magnetic Button',       desc: 'Cursor pulls the button · ripple · gradient border.',            tags: ['Cursor', 'Ripple', 'Gradient'] },
  { id: 'cube',        cat: 'interactions', title: '3D Tech Cube',          desc: 'CSS 3D cube · drag to rotate · touch friendly.',                 tags: ['CSS 3D', 'Drag', 'Touch'] },
  { id: 'gradient',    cat: 'interactions', title: 'Gradient Generator',    desc: 'Color-picker · presets · copy CSS · pick your palette.',         tags: ['Color', 'Presets', 'Copy CSS'] },
  { id: 'shadow',      cat: 'interactions', title: 'Shadow Generator',      desc: 'Multi-layer shadow builder · presets · copy CSS · neumorphism.', tags: ['Multi-layer', 'Presets'] },

  // Simulations (3)
  { id: 'solar',       cat: 'simulations',  title: 'Solar System',          desc: 'Three.js · 8 planets on orbital mechanics · rotate & zoom.',        tags: ['Three.js', 'Orbits'] },
  { id: 'gameoflife',  cat: 'simulations',  title: "Conway's Game of Life", desc: 'Cellular automaton · click cells · watch emergence.',            tags: ['Cellular', 'Emergence', 'Canvas'] },
  { id: 'gravity',     cat: 'simulations',  title: 'N-Body Gravity',        desc: 'F=Gm₁m₂/r² · drop planets · watch field lines.',                 tags: ['Physics', 'Field lines'] },

  // Algorithms (7)
  { id: 'sorting',     cat: 'algorithms',   title: 'Sorting Algorithms',    desc: 'Bubble · Quick · Merge · compare O(n²) with O(n log n).',     tags: ['Bubble', 'Quick', 'Merge'] },
  { id: 'pathfinding', cat: 'algorithms',   title: 'Pathfinding',           desc: 'A* · BFS · DFS · draw walls · watch the shortest path.',         tags: ['A*', 'BFS', 'DFS'] },
  { id: 'bst',         cat: 'algorithms',   title: 'Binary Search Tree',    desc: 'Insert · search · in/pre/post-order · SVG rendering.',           tags: ['Insert', 'Search', 'SVG'] },
  { id: 'graph',       cat: 'algorithms',   title: 'Graph Traversal',       desc: 'BFS · DFS · queue vs stack visualised in real time.',            tags: ['BFS', 'DFS', 'Queue'] },
  { id: 'rbtree',      cat: 'algorithms',   title: 'Red-Black Tree',        desc: 'Self-balancing tree · rotations · O(log n) guaranteed.',         tags: ['Self-balancing', 'Rotations'] },
  { id: 'heap',        cat: 'algorithms',   title: 'Heap & PQ',             desc: 'Min / max heap · sift-up · sift-down · priority-queue.',         tags: ['Min heap', 'Max heap'] },
  { id: 'dp',          cat: 'algorithms',   title: 'Dynamic Programming',   desc: 'Memoisation · tabulation · LCS · Knapsack, step by step.',        tags: ['Memoise', 'LCS', 'Knapsack'] },

  // Games & Data (3)
  { id: 'tictactoe',   cat: 'games-data',   title: 'Minimax Tic-Tac-Toe',   desc: 'Minimax + alpha-beta pruning · unbeatable AI · try to draw.',    tags: ['Minimax', 'Alpha-Beta'] },
  { id: 'sql',         cat: 'games-data',   title: 'SQL Playground',        desc: 'SELECT · JOIN · GROUP BY · in-browser SQL engine.',              tags: ['SELECT', 'JOIN', 'GROUP BY'] },
  { id: 'code',        cat: 'games-data',   title: 'JavaScript REPL',       desc: 'Run JS · console.log · sandboxed · example snippets.',           tags: ['console.log', 'Sandbox'] },
]
