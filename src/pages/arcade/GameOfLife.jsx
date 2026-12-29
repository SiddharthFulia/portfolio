// GameOfLife.jsx — Conway's Game of Life
//
// Sim game #1 of 5 in the /arcade "Sim Pack".
//
// What ships here:
//   • 80×50 cell grid rendered on a <canvas> with generation-based age heatmap
//     (younger = amber, older = rose → fuchsia)
//   • Click / drag paint to spawn cells; right-click erases; touch-drag paints
//     on mobile
//   • Play / pause / step-once / clear / randomise controls
//   • Speed slider (1..30 gens/sec), wrap-around toggle
//   • Pattern library (6 classic patterns) — arm a pattern, then click the
//     grid to stamp it at the cursor
//   • Live stats: generation counter, live-cell count, cell density %
//   • Save state as URL — base64-packed bits appended as ?s=… so the URL
//     becomes a shareable snapshot
//
// Rendering strategy:
//   Two Uint8Arrays (alive / next) + Uint16Array (age). Simulation step iterates
//   in a toroidal (wrap) or clipped fashion depending on toggle. Age drives the
//   colour in the paint pass — younger = amber, older = rose → fuchsia — so
//   long-lived colonies visibly saturate over time.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import GameShell from '../../components/arcade/GameShell'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { Slider } from '../../components/ui'
import { getSfx } from '../../components/arcade/sfx'

const RULES = [
  { heading: 'What this is', body: 'Conway\'s Game of Life is a zero-player cellular automaton. You seed a starting configuration, and every generation the cells live, die, or spawn according to fixed rules. This is a sim — there\'s no winning or losing.' },
  { heading: 'Controls', body: 'Click / drag on the grid to paint cells. Right-click erases. Touch-drag paints on mobile.\nPlay / pause with the button (or space).\n"Step" advances one generation.\n"Clear" wipes the grid.\n"Random" fills the grid at the preset\'s density; Restart does the same for the chosen preset.' },
  { heading: 'Conway rules', body: 'Any live cell with 2 or 3 neighbours stays alive.\nAny dead cell with exactly 3 neighbours becomes alive.\nAll other cells die (of loneliness or overcrowding).\nThis is the "B3/S23" rule — the classic.' },
  { heading: 'Rule variants', body: 'Highlife (B36/S23) — adds birth on 6 neighbours; supports the replicator pattern.\nSeeds (B2/S) — everything dies each generation; only births matter; explosive.\nBrian\'s Brain — 3-state cellular automaton (dead/alive/refractory); creates travelling waves.' },
  { heading: 'Patterns', body: 'Arm a pattern (Glider, Glider Gun, Pulsar, Pentadecathlon, Acorn, R-pentomino) and click on the grid to stamp it. Great for exploring behaviours you couldn\'t draw by hand.' },
  { heading: 'Sharing', body: 'Every visible state can be saved as a URL — the grid gets base64-packed into ?s= and appended. Copy the URL and any visitor lands on the same starting board.' },
  { heading: 'Difficulty', body: 'Sim games don\'t have a fixed difficulty — treat these as presets. Easy = sparse initial density on 40×25 grid, Conway rules. Hard = dense fill on 120×75 grid, Highlife rules. Custom exposes initial density, rule variant, grid size and wrap-around toggle.' },
]

const DIFFICULTIES = {
  Easy:   { initialDensity: 0.15, ruleVariant: 0, gridScale: 0.5, wrapToroidal: 1 },
  Medium: { initialDensity: 0.30, ruleVariant: 0, gridScale: 1.0, wrapToroidal: 1 },
  Hard:   { initialDensity: 0.45, ruleVariant: 1, gridScale: 1.5, wrapToroidal: 0 },
}

const CUSTOM_SCHEMA = {
  initialDensity: { label: 'Initial density', min: 0.05, max: 0.80, step: 0.05, default: 0.30 },
  ruleVariant:    { label: 'Conway / Highlife / Seeds / Brain',      min: 0,   max: 3,   step: 1,  default: 0 },
  gridScale:      { label: 'Grid scale',      min: 0.5, max: 2.0, step: 0.1, default: 1.0 },
  wrapToroidal:   { label: 'Wrap (0/1)',      min: 0,   max: 1,   step: 1,  default: 1 },
}

const BASE_COLS = 80               // × the preset's grid scale
const BASE_ROWS = 50

// birth / survive neighbour counts. `dying`: a dead cell sits out one
// generation before it can be born again (Brian's Brain).
const LIFE_RULES = [
  { name: 'Conway B3/S23',     birth: [3],    survive: [2, 3] },
  { name: 'Highlife B36/S23',  birth: [3, 6], survive: [2, 3] },
  { name: 'Seeds B2/S',        birth: [2],    survive: [] },
  { name: "Brian's Brain B2/S/3", birth: [2], survive: [], dying: true },
]
const CELL = 12                    // canvas cell size in CSS pixels

// ── Pattern library ── (dx, dy offsets from the anchor click)
const PATTERNS = {
  Glider: [
    [1,0],[2,1],[0,2],[1,2],[2,2],
  ],
  'Glider Gun': [
    [24,0],[22,1],[24,1],[12,2],[13,2],[20,2],[21,2],[34,2],[35,2],
    [11,3],[15,3],[20,3],[21,3],[34,3],[35,3],
    [0,4],[1,4],[10,4],[16,4],[20,4],[21,4],
    [0,5],[1,5],[10,5],[14,5],[16,5],[17,5],[22,5],[24,5],
    [10,6],[16,6],[24,6],
    [11,7],[15,7],
    [12,8],[13,8],
  ],
  Pulsar: [
    [2,0],[3,0],[4,0],[8,0],[9,0],[10,0],
    [0,2],[5,2],[7,2],[12,2],
    [0,3],[5,3],[7,3],[12,3],
    [0,4],[5,4],[7,4],[12,4],
    [2,5],[3,5],[4,5],[8,5],[9,5],[10,5],
    [2,7],[3,7],[4,7],[8,7],[9,7],[10,7],
    [0,8],[5,8],[7,8],[12,8],
    [0,9],[5,9],[7,9],[12,9],
    [0,10],[5,10],[7,10],[12,10],
    [2,12],[3,12],[4,12],[8,12],[9,12],[10,12],
  ],
  Pentadecathlon: [
    [0,0],[1,0],[2,-1],[2,1],[3,0],[4,0],[5,0],[6,0],[7,-1],[7,1],[8,0],[9,0],
  ],
  Acorn: [
    [1,0],[3,1],[0,2],[1,2],[4,2],[5,2],[6,2],
  ],
  'R-pentomino': [
    [1,0],[2,0],[0,1],[1,1],[1,2],
  ],
}

function encodeGrid(alive) {
  const bytes = new Uint8Array(Math.ceil(alive.length / 8))
  for (let i = 0; i < alive.length; i++) {
    if (alive[i]) bytes[i >> 3] |= (1 << (i & 7))
  }
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin)
}
function decodeGrid(b64, len) {
  try {
    const bin = atob(b64)
    const out = new Uint8Array(len)
    for (let i = 0; i < len; i++) {
      const b = bin.charCodeAt(i >> 3) || 0
      out[i] = (b >> (i & 7)) & 1
    }
    return out
  } catch { return null }
}

export default function GameOfLife() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('game-of-life'))
  const [customValues, setCustomValues] = useState(() => savedCustom('game-of-life', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const cfgRef = useRef(cfg)
  useEffect(() => {
    cfgRef.current = cfg
    setWrap(!!cfg.wrapToroidal)
  }, [cfg])

  // A shared URL carries its own grid size and rule; otherwise the preset decides.
  const shared = useMemo(() => {
    const p = new URLSearchParams(window.location.search)
    if (!p.get('s')) return null
    return {
      s: p.get('s').replace(/ /g, '+'),   // older links left the "+" unescaped
      scale: Math.min(2, Math.max(0.5, Number(p.get('g')) || 1)),
      rule: Number(p.get('r')) || 0,
    }
  }, [])
  const [scale, setScale] = useState(() => shared ? shared.scale : cfg.gridScale)
  const [ruleId, setRuleId] = useState(() => shared ? shared.rule : cfg.ruleVariant)
  const COLS = Math.round(BASE_COLS * scale)
  const ROWS = Math.round(BASE_ROWS * scale)
  const lifeRule = LIFE_RULES[ruleId] || LIFE_RULES[0]

  const canvasRef = useRef(null)
  const aliveRef  = useRef(null)
  const ageRef    = useRef(null)
  const nextRef   = useRef(null)
  if (!aliveRef.current) {
    aliveRef.current = new Uint8Array(COLS * ROWS)
    ageRef.current   = new Uint16Array(COLS * ROWS)
    nextRef.current  = new Uint8Array(COLS * ROWS)
  }
  const drawingRef = useRef(null)   // 'add' | 'erase' | null
  // Cached mouse-over cell — used only for the ghost preview.
  const hoverRef  = useRef(null)

  const [running, setRunning] = useState(false)
  const [gen, setGen]         = useState(0)
  const [population, setPop]  = useState(0)
  const [speed, setSpeed]     = useState(10)   // gens per second
  const [wrap, setWrap]       = useState(true)
  const [soundOn, setSoundOn] = useState(true)
  const [armedPattern, setArmed] = useState(null)
  const [copied, setCopied]   = useState(false)

  const sfx = useMemo(() => getSfx(), [])
  useEffect(() => sfx.setEnabled(soundOn), [soundOn, sfx])

  // ── Draw pass ──
  const paint = useCallback(() => {
    const c = canvasRef.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const w = c.width, h = c.height
    ctx.fillStyle = '#0b0b12'
    ctx.fillRect(0, 0, w, h)

    // faint grid lines
    ctx.strokeStyle = 'rgba(255,255,255,0.04)'
    ctx.lineWidth = 1
    for (let x = 0; x <= COLS; x++) {
      ctx.beginPath(); ctx.moveTo(x * CELL + 0.5, 0); ctx.lineTo(x * CELL + 0.5, h); ctx.stroke()
    }
    for (let y = 0; y <= ROWS; y++) {
      ctx.beginPath(); ctx.moveTo(0, y * CELL + 0.5); ctx.lineTo(w, y * CELL + 0.5); ctx.stroke()
    }

    const alive = aliveRef.current
    const age   = ageRef.current
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const i = y * COLS + x
        if (!alive[i]) {
          if (age[i]) { ctx.fillStyle = 'rgba(56, 189, 248, 0.45)'; ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2) } // resting (Brain)
          continue
        }
        const a = age[i]
        let fill = '#fbbf24'                // <9  gens
        if (a > 30)      fill = '#e879f9'    // >30 gens
        else if (a > 8)  fill = '#fb7185'    // 9-30 gens
        ctx.fillStyle = fill
        ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2)
      }
    }

    // Ghost preview of armed pattern at hover cell.
    const hover = hoverRef.current
    if (hover && armedPattern) {
      ctx.fillStyle = 'rgba(232, 121, 249, 0.35)'
      for (const [dx, dy] of PATTERNS[armedPattern]) {
        let x = hover.x + dx, y = hover.y + dy
        if (wrap) {
          x = ((x % COLS) + COLS) % COLS
          y = ((y % ROWS) + ROWS) % ROWS
        } else if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue
        ctx.fillRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2)
      }
    }
  }, [armedPattern, wrap, COLS, ROWS])

  // ── Load from ?s= on mount ──
  useEffect(() => {
    if (shared) {
      const g = decodeGrid(shared.s, COLS * ROWS)
      if (g) {
        aliveRef.current = g
        const age = new Uint16Array(COLS * ROWS)
        for (let i = 0; i < g.length; i++) if (g[i]) age[i] = 20
        ageRef.current = age
        let pop = 0
        for (let i = 0; i < g.length; i++) pop += g[i]
        setPop(pop)
        paint()
      }
    } else {
      randomise()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Simulation step ──
  const step = useCallback(() => {
    const alive = aliveRef.current
    const age   = ageRef.current
    const next  = nextRef.current
    let pop = 0
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        let n = 0
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue
            let nx = x + dx, ny = y + dy
            if (wrap) {
              if (nx < 0) nx = COLS - 1; else if (nx >= COLS) nx = 0
              if (ny < 0) ny = ROWS - 1; else if (ny >= ROWS) ny = 0
            } else if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue
            n += alive[ny * COLS + nx]
          }
        }
        const i = y * COLS + x
        const live = alive[i]
        let nv = 0
        if (live) nv = lifeRule.survive.includes(n) ? 1 : 0
        else if (!age[i]) nv = lifeRule.birth.includes(n) ? 1 : 0
        next[i] = nv
        if (nv) {
          age[i] = live ? Math.min(age[i] + 1, 65535) : 1
          pop++
        } else {
          age[i] = live && lifeRule.dying ? 1 : 0
        }
      }
    }
    alive.set(next)
    setPop(pop)
    setGen(g => g + 1)
  }, [wrap, lifeRule, COLS, ROWS])

  // ── Loop ──
  useEffect(() => {
    if (!running) return
    let raf = 0
    let last = performance.now()
    const interval = 1000 / speed
    const loop = (t) => {
      if (t - last >= interval) {
        step()
        paint()
        last = t - ((t - last) % interval) // keep the remainder, or high speeds fall short
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [running, speed, step, paint])

  useEffect(() => { paint() }, [paint])

  // ── Space to play/pause ──

  // ── Grid input ──
  const cellFromEvent = (e) => {
    const c = canvasRef.current
    if (!c) return null
    const rect = c.getBoundingClientRect()
    const { clientX, clientY } = e
    const sx = c.width / rect.width
    const sy = c.height / rect.height
    const x = Math.floor(((clientX - rect.left) * sx) / CELL)
    const y = Math.floor(((clientY - rect.top) * sy) / CELL)
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null
    return { x, y }
  }

  const stamp = (cx, cy) => {
    const pts = PATTERNS[armedPattern]
    if (!pts) return
    const alive = aliveRef.current, age = ageRef.current
    for (const [dx, dy] of pts) {
      let x = cx + dx, y = cy + dy
      if (wrap) {
        x = ((x % COLS) + COLS) % COLS
        y = ((y % ROWS) + ROWS) % ROWS
      } else if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue
      const i = y * COLS + x
      alive[i] = 1
      age[i] = 1
    }
    let pop = 0
    for (let i = 0; i < alive.length; i++) pop += alive[i]
    setPop(pop)
    setArmed(null)
    sfx.chirp()
    paint()
  }

  const countPop = () => {
    const a = aliveRef.current
    let pop = 0
    for (let i = 0; i < a.length; i++) pop += a[i]
    return pop
  }

  const onPointerDown = (e) => {
    e.preventDefault()
    const p = cellFromEvent(e); if (!p) return
    if (armedPattern) { stamp(p.x, p.y); return }
    const alive = aliveRef.current, age = ageRef.current
    const i = p.y * COLS + p.x
    const mode = e.button === 2 ? 'erase' : 'add'
    drawingRef.current = mode
    alive[i] = mode === 'add' ? 1 : 0
    age[i]   = mode === 'add' ? 1 : 0
    setPop(countPop())
    paint()
  }
  const onPointerMove = (e) => {
    const p = cellFromEvent(e)
    if (p) hoverRef.current = p
    if (!drawingRef.current) {
      if (armedPattern) paint()   // update ghost preview
      return
    }
    e.preventDefault()
    if (!p) return
    const alive = aliveRef.current, age = ageRef.current
    const i = p.y * COLS + p.x
    const on = drawingRef.current === 'add'
    if (!!alive[i] === on) return
    alive[i] = on ? 1 : 0
    age[i]   = on ? 1 : 0
    setPop(countPop())
    paint()
  }
  const onPointerUp = () => { drawingRef.current = null }
  const onPointerLeave = () => { drawingRef.current = null; hoverRef.current = null; if (armedPattern) paint() }

  // ── Buttons ──
  const clearAll = () => {
    aliveRef.current.fill(0)
    ageRef.current.fill(0)
    setPop(0)
    setGen(0)
    paint()
  }
  const randomise = () => {
    const a = aliveRef.current, age = ageRef.current
    for (let i = 0; i < a.length; i++) {
      a[i] = Math.random() < cfgRef.current.initialDensity ? 1 : 0
      age[i] = a[i] ? 1 : 0
    }
    setPop(countPop())
    setGen(0)
    paint()
  }
  // New preset (or Restart): fresh grid at that size, filled at its density.
  const reseed = () => {
    const { gridScale, ruleVariant } = cfgRef.current
    const n = Math.round(BASE_COLS * gridScale) * Math.round(BASE_ROWS * gridScale)
    aliveRef.current = new Uint8Array(n)
    ageRef.current   = new Uint16Array(n)
    nextRef.current  = new Uint8Array(n)
    setScale(gridScale)
    setRuleId(ruleVariant)
    randomise()
  }
  const stepOnce = () => {
    if (!running) { step(); paint() }
  }
  const saveState = () => {
    // base64 has "+" and "/", which must be escaped to survive a query string
    const query = `?s=${encodeURIComponent(encodeGrid(aliveRef.current))}&g=${scale}&r=${ruleId}`
    const url = `${window.location.origin}${window.location.pathname}${query}`
    try {
      history.replaceState(history.state, '', query)
      navigator.clipboard?.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch { /* clipboard may be denied */ }
    sfx.coin()
  }

  const density = ((population / (COLS * ROWS)) * 100).toFixed(1)

  return (
    <GameShell
      title="Game of Life"
      category="Sim"
      score={gen}
      best={population}
      scoreLabel="Generation"
      bestLabel="Population"
      trackBest={false}
      pausedCover={false}
      status={running ? 'playing' : gen > 0 ? 'paused' : 'ready'}
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn(v => !v)}
      onPause={() => setRunning(r => !r)}
      onRestart={reseed}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      controls={[
        { key: 'L-click', label: 'Paint cell' },
        { key: 'R-click', label: 'Erase' },
        { key: 'Drag',    label: 'Paint / erase multiple' },
        { key: 'Space',   label: 'Play / pause' },
      ]}
    >
      <div className="p-3 sm:p-4 flex flex-col gap-3 lg:flex-row">
        {/* Grid */}
        <div className="flex-1 min-w-0">
          <div className="relative rounded-xl overflow-hidden border border-line bg-[#0b0b12]">
            <canvas
              ref={canvasRef}
              width={COLS * CELL}
              height={ROWS * CELL}
              onContextMenu={(e) => e.preventDefault()}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onPointerLeave={onPointerLeave}
              style={{
                width: '100%',
                height: 'auto',
                display: 'block',
                cursor: armedPattern ? 'crosshair' : 'cell',
                touchAction: 'none',
              }}
            />
            {armedPattern && (
              <div className="absolute top-2 left-2 px-2 py-1 rounded-md bg-fuchsia-500/20 border border-fuchsia-400/40 text-fuchsia-100 text-xs flex items-center gap-2">
                <span>Armed: <span className="font-semibold">{armedPattern}</span> — click to stamp</span>
                <button
                  type="button"
                  className="text-ink-1/60 hover:text-ink-1 text-base leading-none"
                  onClick={() => setArmed(null)}
                >×</button>
              </div>
            )}
          </div>

          {/* Speed + toggles */}
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-white/5 border border-line">
              <div className="flex justify-between text-xs text-ink-1/60 mb-1">
                <span>Speed</span>
                <span className="text-amber-300 font-mono">{speed} gen/s</span>
              </div>
              <Slider min={1} max={30} value={speed} onChange={setSpeed} accent="amber" />
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-line flex items-center gap-3 text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={wrap} onChange={e => setWrap(e.target.checked)} className="accent-fuchsia-500" />
                <span>Wraparound edges</span>
              </label>
              <div className="ml-auto text-xs text-ink-1/50">Density <span className="text-emerald-300 font-mono">{density}%</span></div>
            </div>
          </div>
        </div>

        {/* Side panel */}
        <div className="w-full lg:w-72 shrink-0 space-y-3">
          <div className="p-3 rounded-xl bg-white/5 border border-line">
            <div className="text-[11px] uppercase tracking-widest text-ink-1/40 mb-2">Simulation</div>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setRunning(r => !r)}
                className={`px-3 py-2 rounded-lg font-semibold border transition-colors text-sm ${running ? 'bg-rose-500/20 border-rose-400/40 text-rose-100 hover:bg-rose-500/30' : 'bg-emerald-500/20 border-emerald-400/40 text-emerald-100 hover:bg-emerald-500/30'}`}>
                {running ? 'Pause' : 'Play'}
              </button>
              <button type="button" onClick={stepOnce}
                className="px-3 py-2 rounded-lg font-semibold border border-white/15 bg-white/5 hover:bg-white/10 text-sm">
                Step
              </button>
              <button type="button" onClick={randomise}
                className="px-3 py-2 rounded-lg font-semibold border border-fuchsia-400/40 bg-fuchsia-500/15 text-fuchsia-100 hover:bg-fuchsia-500/25 text-sm">
                Random
              </button>
              <button type="button" onClick={clearAll}
                className="px-3 py-2 rounded-lg font-semibold border border-white/15 bg-white/5 hover:bg-white/10 text-sm">
                Clear
              </button>
              <button type="button" onClick={saveState}
                className="col-span-2 px-3 py-2 rounded-lg font-semibold border border-amber-400/40 bg-amber-500/15 text-amber-100 hover:bg-amber-500/25 text-sm">
                Save state → copy URL
              </button>
            </div>
            {copied && (
              <div className="mt-2 text-[11px] text-emerald-300">
                URL copied to clipboard.
              </div>
            )}
          </div>

          <div className="p-3 rounded-xl bg-white/5 border border-line">
            <div className="text-[11px] uppercase tracking-widest text-ink-1/40 mb-2">Pattern library</div>
            <div className="grid grid-cols-2 gap-2">
              {Object.keys(PATTERNS).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setArmed(p === armedPattern ? null : p)}
                  className={`px-2.5 py-2 text-xs rounded-lg border text-left ${armedPattern === p ? 'bg-fuchsia-500/25 border-fuchsia-400/50 text-ink-1' : 'bg-white/5 border-line hover:border-white/25 text-ink-1/80'}`}
                >
                  {p}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-ink-1/50 leading-relaxed">
              Pick a pattern, then click the grid to stamp it at the cursor.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-white/5 border border-line text-xs text-ink-1/60 leading-relaxed">
            <div className="text-[11px] uppercase tracking-widest text-ink-1/40 mb-2">About</div>
            Rule in play: <span className="text-amber-300">{lifeRule.name}</span> — B is the neighbour count that brings a cell to life, S the counts that keep it alive.
            Older colonies redden then turn fuchsia as their ages accrue.
          </div>
        </div>
      </div>
    </GameShell>
  )
}
