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
  { id: 'aurora',      cat: 'motion',       title: 'Aurora Borealis',       desc: 'Northern lights over a dark ridge, painted with CSS alone.', tags: ['CSS', 'Starfield', 'Blend'] },
  { id: 'morphing',    cat: 'motion',       title: 'Morphing Blob',         desc: 'A soft blob behind frosted glass that leans towards your pointer.', tags: ['Border-radius', 'Glass', 'Mouse'] },
  { id: 'marquee',     cat: 'motion',       title: 'Infinite Marquee',      desc: 'Two rows of glass badges that never stop. Hover to hold them.', tags: ['Glass', 'Shimmer', 'Loop'] },
  { id: 'textanim',    cat: 'motion',       title: 'Text Animator',         desc: 'Type your own words and give them one of eight entrances.', tags: ['8 effects', 'Custom text', 'Speed'] },
  { id: 'neon',        cat: 'motion',       title: 'Neon Sign Text',        desc: 'A neon sign that flickers on letter by letter.', tags: ['CSS Glow', 'Flicker'] },
  { id: 'wave',        cat: 'motion',       title: 'Wave Visualizer',       desc: 'Sine, triangle and square waves in layers you can tune.', tags: ['Canvas', 'Sine/Tri/Sq', 'Layers'] },

  // Effects (13)
  { id: 'warp',        cat: 'effects',      title: 'Warp Drive',            desc: 'Press once and the stars stretch into light.', tags: ['Canvas', 'Starfield', 'Blue-shift'] },
  { id: 'neural',      cat: 'effects',      title: 'Neural Particles',      desc: 'A net of particles that opens up around your pointer.', tags: ['Canvas', 'Mouse repel'] },
  { id: 'particles',   cat: 'effects',      title: 'Particle Playground',   desc: 'Pull, push or trail hundreds of particles across a field.', tags: ['Canvas', 'Gravity wells', 'Palettes'] },
  { id: 'glitch',      cat: 'effects',      title: 'Glitch Text',           desc: 'Type a word and break it, from a light tear to full static.', tags: ['Canvas', 'RGB Split', 'VHS'] },
  { id: 'matrix',      cat: 'effects',      title: 'Matrix Rain',           desc: 'Green katakana rain. You know the film.', tags: ['Katakana', 'Canvas'] },
  { id: 'fractal',     cat: 'effects',      title: 'Mandelbrot Fractal',    desc: 'Click into the Mandelbrot set and keep falling.', tags: ['Deep zoom', 'Complex plane'] },
  { id: 'holographic', cat: 'effects',      title: 'Holographic Card',      desc: 'A foil trading card that tilts and shines as you move.', tags: ['3D Tilt', 'Rainbow', 'Mouse'] },
  { id: 'liquid-glass', cat: 'effects',     title: 'Liquid Glass',          desc: 'A glass lens that bends the page under it. Drag it around.', tags: ['SVG filter', 'Backdrop', 'Drag'] },
  { id: 'scroll-reveal', cat: 'effects',    title: 'Scroll Reveal',         desc: 'Pictures and words that open as you scroll to them.', tags: ['Clip-path', 'Observer', 'Stagger'] },
  { id: 'flashlight',  cat: 'effects',      title: 'Flashlight',            desc: 'The light is out, and a torch follows your pointer or your finger.', tags: ['Torch', 'Pointer', 'Touch'] },
  { id: 'silk',        cat: 'effects',      title: 'Silk',                  desc: 'A sheet of silk that falls into place and gives way to your hand.', tags: ['WebGL', 'Cloth', 'Verlet'] },
  { id: 'shatter',     cat: 'effects',      title: 'Glass Shatter',         desc: 'A card that cracks where you press it and falls in pieces.', tags: ['CSS 3D', 'Animations', 'Geometry'] },
  { id: 'photo-spiral', cat: 'effects',     title: 'Photo Spiral',          desc: 'A tunnel of pictures that turns as you scroll and follows your drag.', tags: ['CSS 3D', 'Scroll', 'Drag'] },

  // Interactions (5)
  { id: 'thinking-orbs', cat: 'interactions', title: 'Thinking Orbs',        desc: 'Nine small orbs that show what an AI is busy with.', tags: ['AI UX', '9 states', 'MIT'] },
  { id: 'magnetic',    cat: 'interactions', title: 'Magnetic Button',       desc: 'A button that reaches for your pointer before you press it.', tags: ['Cursor', 'Ripple', 'Gradient'] },
  { id: 'cube',        cat: 'interactions', title: '3D Tech Cube',          desc: 'Six sides of a tech stack. Drag to turn it.', tags: ['CSS 3D', 'Drag', 'Touch'] },
  { id: 'gradient',    cat: 'interactions', title: 'Gradient Generator',    desc: 'Mix up to six colours and copy the CSS.', tags: ['Color', 'Presets', 'Copy CSS'] },
  { id: 'shadow',      cat: 'interactions', title: 'Shadow Generator',      desc: 'Stack shadows on a box and copy the CSS.', tags: ['Multi-layer', 'Presets'] },

  // Simulations (3)
  { id: 'solar',       cat: 'simulations',  title: 'Solar System',          desc: 'Eight planets at their real relative speeds. Drag to look around.', tags: ['Three.js', 'Orbits'] },
  { id: 'gameoflife',  cat: 'simulations',  title: "Conway's Game of Life", desc: 'Draw a few cells, press play and see what survives.', tags: ['Cellular', 'Emergence', 'Canvas'] },
  { id: 'gravity',     cat: 'simulations',  title: 'N-Body Gravity',        desc: 'Drop planets into space and let them pull on each other.', tags: ['Physics', 'Field lines'] },

  // Algorithms (7)
  { id: 'sorting',     cat: 'algorithms',   title: 'Sorting Algorithms',    desc: 'Watch five sorting methods work through the same bars.', tags: ['Bubble', 'Quick', 'Merge'] },
  { id: 'pathfinding', cat: 'algorithms',   title: 'Pathfinding',           desc: 'Draw walls and let A*, BFS or DFS find a way around.', tags: ['A*', 'BFS', 'DFS'] },
  { id: 'bst',         cat: 'algorithms',   title: 'Binary Search Tree',    desc: 'Insert, find and delete numbers in a binary search tree.', tags: ['Insert', 'Search', 'SVG'] },
  { id: 'graph',       cat: 'algorithms',   title: 'Graph Traversal',       desc: 'Follow BFS and DFS through a graph, with the queue beside it.', tags: ['BFS', 'DFS', 'Queue'] },
  { id: 'rbtree',      cat: 'algorithms',   title: 'Red-Black Tree',        desc: 'Insert numbers and see the tree rotate to stay balanced.', tags: ['Self-balancing', 'Rotations'] },
  { id: 'heap',        cat: 'algorithms',   title: 'Heap & PQ',             desc: 'A min or max heap as a tree and as the array behind it.', tags: ['Min heap', 'Max heap'] },
  { id: 'dp',          cat: 'algorithms',   title: 'Dynamic Programming',   desc: 'Fibonacci, LCS and knapsack, one table cell at a time.', tags: ['Memoise', 'LCS', 'Knapsack'] },

  // Games & Data (3)
  { id: 'tictactoe',   cat: 'games-data',   title: 'Minimax Tic-Tac-Toe',   desc: 'It looks at every possible game. A draw is the best you can get.', tags: ['Minimax', 'Alpha-Beta'] },
  { id: 'sql',         cat: 'games-data',   title: 'SQL Playground',        desc: 'Three small tables and a real SQL prompt in your browser.', tags: ['SELECT', 'JOIN', 'GROUP BY'] },
  { id: 'code',        cat: 'games-data',   title: 'JavaScript REPL',       desc: 'Write JavaScript, run it, read the console.', tags: ['console.log', 'Sandbox'] },
]
