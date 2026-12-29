import { useState, useMemo, useRef, lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import useQueryState from '../hooks/useQueryState'
import Reveal from '../components/redesign/motion/Reveal'
import SplitHeading from '../components/redesign/motion/SplitHeading'
import GlassCard from '../components/redesign/ui/GlassCard'
import AmbientBackdrop from '../components/redesign/ui/AmbientBackdrop'
import CountUp from '../components/redesign/ui/CountUp'
import LabCluster from '../components/effects/momentum/LabCluster'

/* ─────────────────────────────────────────────────────────────────
 * Merged Lab page — was two pages (/lab + /creative). Now one home
 * for every browser-native demo across motion, effects, physics,
 * algorithms, games and data. 31 demos across 6 categories, all
 * lazy-loaded on click so the initial payload stays tiny.
 * ─────────────────────────────────────────────────────────────── */

/* ── Lazy imports — nothing loads until the demo is clicked ── */
// Former /lab (17)
const SolarSystem3D          = lazy(() => import('../components/lab/SolarSystem3D'))
const GravitySimulator       = lazy(() => import('../components/lab/GravitySimulator'))
const WarpSpeed              = lazy(() => import('../components/lab/WarpSpeed'))
const ParticleCanvas         = lazy(() => import('../components/lab/ParticleCanvas'))
const SortingVisualizer      = lazy(() => import('../components/lab/SortingVisualizer'))
const PathfindingVisualizer  = lazy(() => import('../components/lab/PathfindingVisualizer'))
const BSTVisualizer          = lazy(() => import('../components/lab/BSTVisualizer'))
const GraphTraversal         = lazy(() => import('../components/lab/GraphTraversal'))
const RedBlackTree           = lazy(() => import('../components/lab/RedBlackTree'))
const HeapVisualizer         = lazy(() => import('../components/lab/HeapVisualizer'))
const DPVisualizer           = lazy(() => import('../components/lab/DPVisualizer'))
const TicTacToe              = lazy(() => import('../components/lab/TicTacToe'))
const GameOfLife             = lazy(() => import('../components/lab/GameOfLife'))
const FractalExplorer        = lazy(() => import('../components/lab/FractalExplorer'))
const MatrixRain             = lazy(() => import('../components/lab/MatrixRain'))
const SQLPlayground          = lazy(() => import('../components/lab/SQLPlayground'))
const CodeRunner             = lazy(() => import('../components/lab/CodeRunner'))
// Former /creative (13)
const HolographicCard        = lazy(() => import('../components/lab/HolographicCard'))
const AuroraEffect           = lazy(() => import('../components/lab/AuroraEffect'))
const MorphingBlob           = lazy(() => import('../components/lab/MorphingBlob'))
const Cube3D                 = lazy(() => import('../components/lab/Cube3D'))
const InfiniteMarquee        = lazy(() => import('../components/lab/InfiniteMarquee'))
const NeonText               = lazy(() => import('../components/lab/NeonText'))
const MagneticButton         = lazy(() => import('../components/lab/MagneticButton'))
const GradientGenerator      = lazy(() => import('../components/lab/GradientGenerator'))
const WaveGenerator          = lazy(() => import('../components/lab/WaveGenerator'))
const GlitchText             = lazy(() => import('../components/lab/GlitchText'))
const ParticlePlayground     = lazy(() => import('../components/lab/ParticlePlayground'))
const TextAnimator           = lazy(() => import('../components/lab/TextAnimator'))
const ShadowGenerator        = lazy(() => import('../components/lab/ShadowGenerator'))
const ThinkingOrbsGallery    = lazy(() => import('../components/lab/ThinkingOrbsGallery'))

/* ── Customize & Export panels — live params → ready-to-paste code in
 *    multiple languages (React / HTML / CSS-only / Python), with the
 *    fancy CopyButton. Lazy like the demos; keyed by demo id. ── */
const NeonSignCustomizer     = lazy(() => import('../components/lab/NeonSignCustomizer'))
const BlobCustomizer         = lazy(() => import('../components/lab/BlobCustomizer'))
const WaveCustomizer         = lazy(() => import('../components/lab/WaveCustomizer'))
const MatrixRainCustomizer   = lazy(() => import('../components/lab/MatrixRainCustomizer'))

const CUSTOMIZERS = {
  neon:     NeonSignCustomizer,
  morphing: BlobCustomizer,
  wave:     WaveCustomizer,
  matrix:   MatrixRainCustomizer,
}

/* ── Category taxonomy (6) — hue is a --cat-* token, used only for
 *    the small identifying dot / label on each tile. ── */
const CATEGORIES = [
  { id: 'motion',       label: 'Motion',       desc: 'Animations, marquees, morph & wave',   hue: 'var(--cat-eng)'  },
  { id: 'effects',      label: 'Effects',      desc: 'Particles, shaders, glow, distortion', hue: 'var(--cat-sim)'  },
  { id: 'interactions', label: 'Interactions', desc: 'Hover, drag, magnetic, generators',    hue: 'var(--cat-ai)'   },
  { id: 'simulations',  label: 'Simulations',  desc: 'Physics, gravity, cellular automata',  hue: 'var(--cat-tool)' },
  { id: 'algorithms',   label: 'Algorithms',   desc: 'Sorting, pathfinding, trees, graphs',  hue: 'var(--cat-game)' },
  { id: 'games-data',   label: 'Games & Data', desc: 'Games, SQL, code sandboxes',           hue: 'var(--cat-eng)'  },
]

/* ── Demo registry ──
 * Card thumbnails are typographic tiles (PreviewTile) tinted by the
 * category hue token — theme-safe, cheap, always renders. */
const DEMOS = [
  // Motion (6)
  { id: 'aurora',      cat: 'motion',       title: 'Aurora Borealis',       desc: 'Pure CSS aurora + starfield · blend-modes · zero JS.',           tags: ['CSS', 'Starfield', 'Blend'],           Comp: AuroraEffect       },
  { id: 'morphing',    cat: 'motion',       title: 'Morphing Blob',         desc: 'Border-radius blob morphs to the mouse · frosted glass.',        tags: ['Border-radius', 'Glass', 'Mouse'],     Comp: MorphingBlob       },
  { id: 'marquee',     cat: 'motion',       title: 'Infinite Marquee',      desc: 'Glassmorphic shimmering marquee · hover to pause.',              tags: ['Glass', 'Shimmer', 'Loop'],            Comp: InfiniteMarquee    },
  { id: 'textanim',    cat: 'motion',       title: 'Text Animator',         desc: '8 effects · type your own text · color + speed controls.',      tags: ['8 effects', 'Custom text', 'Speed'],   Comp: TextAnimator       },
  { id: 'neon',        cat: 'motion',       title: 'Neon Sign Text',        desc: 'CSS glow · flicker · letter-by-letter reveal.',                  tags: ['CSS Glow', 'Flicker'],                 Comp: NeonText           },
  { id: 'wave',        cat: 'motion',       title: 'Wave Visualizer',       desc: 'Sine · triangle · square · layered wave engine on canvas.',      tags: ['Canvas', 'Sine/Tri/Sq', 'Layers'],     Comp: WaveGenerator      },

  // Effects (7)
  { id: 'warp',        cat: 'effects',      title: 'Warp Drive',            desc: 'Starfield warp · blue-shift trails · pure canvas.',              tags: ['Canvas', 'Starfield', 'Blue-shift'],   Comp: WarpSpeed          },
  { id: 'neural',      cat: 'effects',      title: 'Neural Particles',      desc: 'Particles that repel the cursor · connective lines.',            tags: ['Canvas', 'Mouse repel'],               Comp: ParticleCanvas     },
  { id: 'particles',   cat: 'effects',      title: 'Particle Playground',   desc: 'Attract / repel · gravity wells · pick a palette.',              tags: ['Canvas', 'Gravity wells', 'Palettes'], Comp: ParticlePlayground },
  { id: 'glitch',      cat: 'effects',      title: 'Glitch Text',           desc: 'Type text · RGB split · VHS scanline · canvas glitch.',          tags: ['Canvas', 'RGB Split', 'VHS'],          Comp: GlitchText         },
  { id: 'matrix',      cat: 'effects',      title: 'Matrix Rain',           desc: 'Katakana rain · canvas · that Matrix feeling.',                  tags: ['Katakana', 'Canvas'],                  Comp: MatrixRain         },
  { id: 'fractal',     cat: 'effects',      title: 'Mandelbrot Fractal',    desc: 'Deep zoom · complex-plane fractal · pan + zoom.',            tags: ['Deep zoom', 'Complex plane'],      Comp: FractalExplorer    },
  { id: 'holographic', cat: 'effects',      title: 'Holographic Card',      desc: '3D tilt · rainbow foil overlay · mouse tracked.',                tags: ['3D Tilt', 'Rainbow', 'Mouse'],         Comp: HolographicCard    },

  // Interactions (5)
  { id: 'thinking-orbs', cat: 'interactions', title: 'Thinking Orbs',        desc: 'UI/UX guide for AI loading states · 9 states · 2 sizes · live controls.', tags: ['AI UX', '9 states', 'MIT'],           Comp: ThinkingOrbsGallery },
  { id: 'magnetic',    cat: 'interactions', title: 'Magnetic Button',       desc: 'Cursor pulls the button · ripple · gradient border.',            tags: ['Cursor', 'Ripple', 'Gradient'],        Comp: MagneticButton     },
  { id: 'cube',        cat: 'interactions', title: '3D Tech Cube',          desc: 'CSS 3D cube · drag to rotate · touch friendly.',                 tags: ['CSS 3D', 'Drag', 'Touch'],             Comp: Cube3D             },
  { id: 'gradient',    cat: 'interactions', title: 'Gradient Generator',    desc: 'Color-picker · presets · copy CSS · pick your palette.',         tags: ['Color', 'Presets', 'Copy CSS'],        Comp: GradientGenerator  },
  { id: 'shadow',      cat: 'interactions', title: 'Shadow Generator',      desc: 'Multi-layer shadow builder · presets · copy CSS · neumorphism.', tags: ['Multi-layer', 'Presets'],              Comp: ShadowGenerator    },

  // Simulations (3)
  { id: 'solar',       cat: 'simulations',  title: 'Solar System',          desc: 'Three.js · 8 planets on orbital mechanics · rotate & zoom.',        tags: ['Three.js', 'Orbits'],                  Comp: SolarSystem3D      },
  { id: 'gameoflife',  cat: 'simulations',  title: "Conway's Game of Life", desc: 'Cellular automaton · click cells · watch emergence.',            tags: ['Cellular', 'Emergence', 'Canvas'],     Comp: GameOfLife         },
  { id: 'gravity',     cat: 'simulations',  title: 'N-Body Gravity',        desc: 'F=Gm₁m₂/r² · drop planets · watch field lines.',                 tags: ['Physics', 'Field lines'],              Comp: GravitySimulator   },

  // Algorithms (7)
  { id: 'sorting',     cat: 'algorithms',   title: 'Sorting Algorithms',    desc: 'Bubble · Quick · Merge · compare O(n²) with O(n log n).',     tags: ['Bubble', 'Quick', 'Merge'],            Comp: SortingVisualizer  },
  { id: 'pathfinding', cat: 'algorithms',   title: 'Pathfinding',           desc: 'A* · BFS · DFS · draw walls · watch the shortest path.',         tags: ['A*', 'BFS', 'DFS'],                    Comp: PathfindingVisualizer },
  { id: 'bst',         cat: 'algorithms',   title: 'Binary Search Tree',    desc: 'Insert · search · in/pre/post-order · SVG rendering.',           tags: ['Insert', 'Search', 'SVG'],             Comp: BSTVisualizer      },
  { id: 'graph',       cat: 'algorithms',   title: 'Graph Traversal',       desc: 'BFS · DFS · queue vs stack visualised in real time.',            tags: ['BFS', 'DFS', 'Queue'],                 Comp: GraphTraversal     },
  { id: 'rbtree',      cat: 'algorithms',   title: 'Red-Black Tree',        desc: 'Self-balancing tree · rotations · O(log n) guaranteed.',         tags: ['Self-balancing', 'Rotations'],         Comp: RedBlackTree       },
  { id: 'heap',        cat: 'algorithms',   title: 'Heap & PQ',             desc: 'Min / max heap · sift-up · sift-down · priority-queue.',         tags: ['Min heap', 'Max heap'],                Comp: HeapVisualizer     },
  { id: 'dp',          cat: 'algorithms',   title: 'Dynamic Programming',   desc: 'Memoisation · tabulation · LCS · Knapsack, step by step.',        tags: ['Memoise', 'LCS', 'Knapsack'],          Comp: DPVisualizer       },

  // Games & Data (3)
  { id: 'tictactoe',   cat: 'games-data',   title: 'Minimax Tic-Tac-Toe',   desc: 'Minimax + alpha-beta pruning · unbeatable AI · try to draw.',    tags: ['Minimax', 'Alpha-Beta'],               Comp: TicTacToe          },
  { id: 'sql',         cat: 'games-data',   title: 'SQL Playground',        desc: 'SELECT · JOIN · GROUP BY · in-browser SQL engine.',              tags: ['SELECT', 'JOIN', 'GROUP BY'],          Comp: SQLPlayground      },
  { id: 'code',        cat: 'games-data',   title: 'JavaScript REPL',       desc: 'Run JS · console.log · sandboxed · example snippets.',           tags: ['console.log', 'Sandbox'],              Comp: CodeRunner         },
]

/* ── Loader ── */
const Loader = () => (
  <div className='flex items-center justify-center py-24'>
    <div className='flex flex-col items-center gap-3'>
      <div className='w-10 h-10 border-2 border-accent border-t-transparent rounded-full animate-spin motion-reduce:animate-none' />
      <span className='text-ink-3 text-sm'>Loading demo…</span>
    </div>
  </div>
)

const Tag = ({ children }) => (
  <span className='px-2 py-0.5 bg-surface-2 text-ink-3 text-caption rounded-md font-mono border border-line'>
    {children}
  </span>
)

/* ── Full-view card (opens when a demo is clicked) ── */
const DemoFrame = ({ demo, onClose }) => {
  const Comp = demo.Comp
  const Customizer = CUSTOMIZERS[demo.id]
  const cat = CATEGORIES.find(c => c.id === demo.cat)
  return (
    <div className='rounded-card overflow-hidden border border-line bg-surface-1'>
      <div className='flex flex-wrap items-center gap-2 px-5 py-3 bg-surface-2 border-b border-line'>
        <span className='text-ink-1 font-semibold text-sm'>{demo.title}</span>
        <span className='inline-flex items-center gap-1.5 text-caption font-mono px-2 py-0.5 rounded-full border border-line text-ink-2'>
          <span aria-hidden className='w-1.5 h-1.5 rounded-full' style={{ background: cat?.hue }} />
          {cat?.label}
        </span>
        <div className='flex gap-1.5 flex-wrap ml-1'>
          {demo.tags.map(t => <Tag key={t}>{t}</Tag>)}
          {Customizer && (
            <span className='px-2 py-0.5 bg-accent/10 text-accent text-caption rounded-md font-mono border border-accent/30'>
              Exportable
            </span>
          )}
        </div>
        <button
          type='button'
          onClick={onClose}
          className='ml-auto inline-flex min-h-[44px] items-center rounded-full border border-line-strong px-4 text-xs font-semibold text-ink-2 transition-colors hover:border-accent hover:text-ink-1'
        >
          Close
        </button>
      </div>
      {/* Demos are drawn for a dark stage, so the body stays dark in both themes. */}
      <div className='p-4 bg-bg text-ink-1' data-theme='dark'>
        <Suspense fallback={<Loader />}>
          <Comp />
          {Customizer && <Customizer />}
        </Suspense>
      </div>
    </div>
  )
}

/* ── Preview tile (used as the card thumbnail) ──
 * Typographic/mono tile — hue comes from the category token so it
 * re-resolves on theme flips, never from a hardcoded gradient. */
const PreviewTile = ({ demo }) => {
  const cat = CATEGORIES.find(c => c.id === demo.cat)
  const hue = cat?.hue || 'var(--accent)'
  return (
    <div className='relative w-full h-28 rounded-[12px] overflow-hidden border border-line bg-surface-2'>
      <div
        aria-hidden
        className='absolute inset-0 pointer-events-none'
        style={{ background: `radial-gradient(130% 100% at 85% -15%, color-mix(in srgb, ${hue} 24%, transparent), transparent 62%)` }}
      />
      <span aria-hidden className='absolute top-2.5 left-3 font-mono text-[10px] uppercase tracking-[0.18em] text-ink-3'>
        ./{demo.id}
      </span>
      <span aria-hidden className='absolute -bottom-4 -right-1 select-none font-mono text-[68px] font-bold leading-none tracking-tighter text-ink-3/20'>
        {demo.id.slice(0, 2)}
      </span>
      <div className='absolute bottom-2 left-3 flex items-center gap-1.5'>
        <span aria-hidden className='w-1.5 h-1.5 rounded-full' style={{ background: hue }} />
        <span className='text-[10px] font-mono text-ink-2 uppercase tracking-[0.18em]'>
          {cat?.label}
        </span>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────────
 * Main Lab page
 * ─────────────────────────────────────────────────────────────── */
const Lab = () => {
  // Category filter + which demo is open both survive reload via ?cat=&exp=.
  // `query` is transient search-box text and stays local — no URL noise.
  const CAT_IDS  = useMemo(() => ['all', ...CATEGORIES.map(c => c.id)], [])
  const DEMO_IDS = useMemo(() => DEMOS.map(d => d.id), [])
  const [activeCat, setActiveCat] = useQueryState('cat', 'all', { allowed: CAT_IDS })
  const [query, setQuery]         = useState('')
  const [openId, setOpenId]       = useQueryState('exp', null, {
    allowed: DEMO_IDS,
    parse: (s) => s,
    serialize: (v) => v == null ? '' : String(v),
  })
  const contentRef = useRef(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return DEMOS.filter(d => {
      if (activeCat !== 'all' && d.cat !== activeCat) return false
      if (!q) return true
      return d.title.toLowerCase().includes(q) ||
             d.desc.toLowerCase().includes(q) ||
             d.tags.some(t => t.toLowerCase().includes(q))
    })
  }, [activeCat, query])

  const activeDemo = openId ? DEMOS.find(d => d.id === openId) : null

  const openDemo = (id) => {
    setOpenId(prev => prev === id ? null : id)
    setTimeout(() => {
      contentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 60)
  }

  // Count per category — used in the filter chips
  const catCounts = useMemo(() => {
    const map = { all: DEMOS.length }
    for (const c of CATEGORIES) map[c.id] = DEMOS.filter(d => d.cat === c.id).length
    return map
  }, [])

  return (
    <div className='relative isolate min-h-screen bg-bg text-ink-1'>
      <AmbientBackdrop hues={['var(--accent)', 'var(--cat-sim)', 'var(--cat-eng)']} />
      {/* ── Header ── */}
      <header className='relative isolate'>
        <div className='mx-auto max-w-container px-6 pt-28 sm:pt-32 pb-6'>
          <SplitHeading
            as='h1'
            className='text-h1 font-semibold tracking-tight text-ink-1'
            text='The interactive *lab*'
            animateOnMount
          />
          <Reveal>
            <p className='text-ink-2 mt-5 text-body max-w-2xl lg:max-w-lg xl:max-w-2xl leading-relaxed'>
              Every browser-native experiment on the site, one page. Motion, shaders, particles,
              physics, algorithms, games &amp; data — {DEMOS.length} hand-built demos, lazy-loaded on click,
              all rendered locally in your browser with zero server calls.
            </p>
          </Reveal>

          {/* Stats, with the shape cluster beside them (right of the whole intro on desktop) */}
          <div className='flex'>
            <Reveal delay={0.05}>
              <div className='flex flex-col lg:flex-row gap-x-10 gap-y-6 mt-8'>
                <div>
                  <div className='text-3xl font-semibold tabular-nums text-ink-1'>
                    <CountUp to={DEMOS.length} />
                  </div>
                  <div className='text-caption text-ink-3 mt-1 uppercase tracking-[0.18em] font-mono'>Demos</div>
                </div>
                <div>
                  <div className='text-3xl font-semibold tabular-nums text-ink-1'>
                    <CountUp to={CATEGORIES.length} />
                  </div>
                  <div className='text-caption text-ink-3 mt-1 uppercase tracking-[0.18em] font-mono'>Categories</div>
                </div>
              </div>
            </Reveal>
            <LabCluster
              focusIndex={CATEGORIES.findIndex(c => c.id === activeCat)}
              focusHue={CATEGORIES.find(c => c.id === activeCat)?.hue}
              className='relative -mr-6 h-[270px] min-w-0 flex-1 sm:h-[360px] lg:absolute lg:bottom-[150px] lg:right-[max(0px,calc(50%-760px))] lg:top-[76px] lg:mr-0 lg:h-auto lg:w-[min(43%,640px)]'
            />
          </div>

          {/* Search + filters */}
          <Reveal delay={0.1} className='mt-10 space-y-5'>
            {/* Search bar */}
            <div>
              <label htmlFor='lab-search' className='block text-xs font-semibold text-ink-2 mb-1.5'>
                Search demos
              </label>
              <input
                id='lab-search'
                type='search'
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder='Try "particles", "matrix", "sort"…'
                className='w-full sm:w-96 min-h-[44px] px-4 rounded-full bg-surface-1 border border-line text-ink-1 placeholder:text-ink-3 focus:outline-none focus:border-accent/60 focus:bg-surface-2 transition-colors text-sm'
              />
              <p className='text-caption text-ink-3 mt-1.5'>
                Filter by title, tag or description — instant, no submit.
              </p>
            </div>

            {/* Filter chips */}
            <div>
              <div className='block text-xs font-semibold text-ink-2 mb-1.5'>
                Category
              </div>
              <div className='flex flex-wrap gap-2'>
                {[{ id: 'all', label: 'All' }, ...CATEGORIES].map(c => {
                  const isActive = activeCat === c.id
                  return (
                    <button
                      key={c.id}
                      type='button'
                      onClick={() => setActiveCat(c.id)}
                      className={`inline-flex min-h-[44px] items-center gap-1.5 px-4 rounded-full text-xs font-semibold border transition-colors ${
                        isActive
                          ? 'bg-accent text-accent-ink border-transparent'
                          : 'bg-surface-1 text-ink-2 border-line hover:border-line-strong hover:text-ink-1'
                      }`}
                    >
                      {c.id !== 'all' && (
                        <span aria-hidden className='w-1.5 h-1.5 rounded-full' style={{ background: isActive ? 'var(--accent-ink)' : c.hue }} />
                      )}
                      {c.label}
                      <span className={`font-mono text-[10px] tabular-nums ${isActive ? 'text-accent-ink/70' : 'text-ink-3'}`}>
                        {catCounts[c.id]}
                      </span>
                    </button>
                  )
                })}
              </div>
              <p className='text-caption text-ink-3 mt-1.5'>
                Chips filter the grid in place. Combine with search for tight matches.
              </p>
            </div>
          </Reveal>
        </div>
      </header>

      {/* ── Grid ── */}
      <div className='cv-auto-lg mx-auto max-w-container px-6 pb-10'>
        {filtered.length === 0 ? (
          <div className='text-center py-16 rounded-card border border-line bg-surface-1 mt-6 p-8'>
            <p className='text-ink-1 font-semibold mb-1'>Nothing matches those filters</p>
            <p className='text-ink-3 text-sm mb-5'>Try a different category, or clear the search.</p>
            <button
              type='button'
              onClick={() => { setActiveCat('all'); setQuery('') }}
              className='inline-flex min-h-[44px] items-center rounded-full border border-line-strong px-5 text-sm font-semibold text-ink-1 transition-colors hover:border-accent'
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'>
            {filtered.map((d, i) => {
              const cat = CATEGORIES.find(c => c.id === d.cat)
              const isOpen = openId === d.id
              return (
                <Reveal key={d.id} delay={(i % 3) * 0.06} className='h-full'>
                  <GlassCard
                    as='button'
                    type='button'
                    onClick={() => openDemo(d.id)}
                    hue={cat?.hue}
                    className={`flex h-full w-full min-w-0 flex-col p-4 text-left ${
                      isOpen ? 'ring-1 ring-accent/60' : ''
                    }`}
                  >
                    <PreviewTile demo={d} />

                    <h3 className='mt-4 text-ink-1 font-semibold text-[15px] leading-snug break-words'>
                      {d.title}
                    </h3>

                    <p className='mt-1.5 text-ink-2 text-body leading-relaxed break-words'>
                      {d.desc}
                    </p>

                    <div className='mt-4 flex items-center justify-between gap-3 pt-3 border-t border-line'>
                      <div className='flex gap-1.5 flex-wrap min-w-0'>
                        {CUSTOMIZERS[d.id] && (
                          <span className='text-caption text-accent bg-accent/10 px-1.5 py-0.5 rounded-md border border-accent/30'>
                            Export
                          </span>
                        )}
                        {d.tags.slice(0, 2).map(t => (
                          <span key={t} className='text-caption text-ink-3 bg-surface-2 px-1.5 py-0.5 rounded-md border border-line'>
                            {t}
                          </span>
                        ))}
                      </div>
                      <span className={`shrink-0 text-xs font-semibold transition-colors ${
                        isOpen ? 'text-accent' : 'text-ink-3 group-hover:text-ink-1'
                      }`}>
                        {isOpen ? 'Close ←' : 'Open →'}
                      </span>
                    </div>
                  </GlassCard>
                </Reveal>
              )
            })}
          </div>
        )}

        {/* Cross-link to DSA tutorials — used to live here as a category */}
        <Reveal delay={0.1}>
          <div className='mt-8 rounded-card border border-line bg-surface-1 px-5 py-5 flex flex-col sm:flex-row items-start sm:items-center gap-4'>
            <div className='min-w-0 flex-1'>
              <p className='text-ink-1 font-semibold text-sm'>Looking for DSA tutorials?</p>
              <p className='text-ink-2 text-body mt-1 leading-relaxed'>
                30 scrubbable algorithm visualisers with KaTeX-typeset proofs and a real-world use case live on the Algorithms hub.
              </p>
            </div>
            <Link
              to='/algorithms'
              className='inline-flex min-h-[44px] items-center whitespace-nowrap rounded-full border border-line-strong px-5 text-sm font-semibold text-ink-1 transition-colors hover:border-accent'
            >
              Open Algorithms
            </Link>
          </div>
        </Reveal>
      </div>

      {/* ── Active demo view ── */}
      {activeDemo && (
        <div ref={contentRef} className='mx-auto max-w-container px-6 pb-24'>
          <div className='pt-8 pb-6'>
            <div className='flex items-center gap-3 mb-1'>
              <h2 className='text-2xl font-semibold tracking-tight text-ink-1'>
                {activeDemo.title}
              </h2>
              <button
                type='button'
                onClick={() => setOpenId(null)}
                className='ml-auto inline-flex min-h-[44px] items-center rounded-full border border-line-strong px-4 text-sm font-semibold text-ink-2 transition-colors hover:border-accent hover:text-ink-1'
              >
                Close section
              </button>
            </div>
            <p className='text-ink-2 text-body'>{activeDemo.desc}</p>
            <div className='mt-5 h-px bg-line' />
          </div>
          <DemoFrame demo={activeDemo} onClose={() => setOpenId(null)} />
        </div>
      )}

      {!activeDemo && <div className='pb-24' />}
    </div>
  )
}

export default Lab
