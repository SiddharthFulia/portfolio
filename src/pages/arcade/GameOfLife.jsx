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
import { Dropdown } from 'antd'
import { Pause, Play, Shapes, Shuffle, StepForward, Trash2 } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import fillCanvas from '../../components/arcade/fillCanvas'
import { fitBoard } from '../../components/arcade/fitBoard'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { strokeCells } from '../../components/arcade/strokeCells'
import { useUpright } from '../../components/arcade/turnBoard'
import useWide from '../../components/arcade/useWide'
import { Button, Slider } from '../../components/ui'
import CategoryRail from '../../components/redesign/ui/CategoryRail'
import { getSfx } from '../../components/arcade/sfx'
import '../../components/arcade/tools.css'
import './powder/powder.css'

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
const FADE = 8                     // generations until the trace of a dead cell is gone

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
  const fadeRef   = useRef(null)    // counts down from FADE where a cell died
  const roomRef   = useRef(null)    // the size on screen
  const wide      = useWide()
  const upright   = useUpright()    // an upright phone shows the grid on its side
  if (!aliveRef.current) {
    aliveRef.current = new Uint8Array(COLS * ROWS)
    ageRef.current   = new Uint16Array(COLS * ROWS)
    nextRef.current  = new Uint8Array(COLS * ROWS)
    fadeRef.current  = new Uint8Array(COLS * ROWS)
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
    const ctx = canvasRef.current?.getContext('2d'), room = roomRef.current
    if (!ctx || !room) return
    const { w, h } = room, u = (upright ? h : w) / COLS
    const night = ctx.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.5, w * 0.62)
    night.addColorStop(0, '#1d2340')
    night.addColorStop(1, '#0a0c18')
    ctx.fillStyle = night
    ctx.fillRect(0, 0, w, h)
    if (u > 6) {
      ctx.strokeStyle = 'rgba(255,255,255,0.045)'
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let x = u; x < w - 1; x += u) { ctx.moveTo(x, 0); ctx.lineTo(x, h) }
      for (let y = u; y < h - 1; y += u) { ctx.moveTo(0, y); ctx.lineTo(w, y) }
      ctx.stroke()
    }

    // All cells of one colour are one path: a full grid stays cheap.
    const alive = aliveRef.current, age = ageRef.current, fade = fadeRef.current
    const gap = u > 6 ? Math.max(0.5, u * 0.07) : 0, size = u - gap * 2, round = u > 6 ? u * 0.26 : 0
    const cells = (color, has) => {
      ctx.fillStyle = color
      ctx.beginPath()
      for (let i = 0; i < alive.length; i++) {
        if (!has(i)) continue
        const col = i % COLS, row = (i - col) / COLS
        const x = (upright ? row : col) * u + gap, y = (upright ? col : row) * u + gap
        if (round) ctx.roundRect(x, y, size, size, round); else ctx.rect(x, y, size, size)
      }
      ctx.fill()
    }
    for (let left = 2; left <= FADE; left += 3) cells(`rgba(139,92,246,${left / FADE * 0.34})`, (i) => !alive[i] && fade[i] > left - 3 && fade[i] <= left)
    cells('rgba(56,189,248,0.55)', (i) => !alive[i] && age[i])            // resting (Brain)
    cells('#ffc94d', (i) => alive[i] && age[i] <= 8)
    cells('#ff7a7f', (i) => alive[i] && age[i] > 8 && age[i] <= 30)
    cells('#ea7bff', (i) => alive[i] && age[i] > 30)

    // Ghost preview of armed pattern at hover cell.
    const hover = hoverRef.current
    if (hover && armedPattern) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)'
      for (const [dx, dy] of PATTERNS[armedPattern]) {
        let x = hover.x + dx, y = hover.y + dy
        if (wrap) {
          x = ((x % COLS) + COLS) % COLS
          y = ((y % ROWS) + ROWS) % ROWS
        } else if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue
        ctx.fillRect((upright ? y : x) * u + gap, (upright ? x : y) * u + gap, size, size)
      }
    }
  }, [armedPattern, wrap, COLS, ROWS, upright])

  const paintRef = useRef(paint)
  useEffect(() => { paintRef.current = paint }, [paint])
  useEffect(() => fillCanvas(canvasRef.current, (w, h) => { roomRef.current = { w, h }; paintRef.current() }), [])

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
    const fade  = fadeRef.current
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
          if (live) fade[i] = FADE; else if (fade[i]) fade[i]--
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
    const across = (e.clientX - rect.left) / rect.width, down = (e.clientY - rect.top) / rect.height
    const x = Math.floor((upright ? down : across) * COLS), y = Math.floor((upright ? across : down) * ROWS)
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
    drawingRef.current = { mode, at: p }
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
    const on = drawingRef.current.mode === 'add' ? 1 : 0
    const cells = strokeCells(drawingRef.current.at, p)
    if (!cells.length) return
    for (const c of cells) alive[c.y * COLS + c.x] = age[c.y * COLS + c.x] = on
    drawingRef.current.at = p
    setPop(countPop())
    paint()
  }
  const onPointerUp = () => { drawingRef.current = null }
  const onPointerLeave = () => { drawingRef.current = null; hoverRef.current = null; if (armedPattern) paint() }

  // ── Buttons ──
  const clearAll = () => {
    aliveRef.current.fill(0)
    fadeRef.current.fill(0)
    ageRef.current.fill(0)
    setPop(0)
    setGen(0)
    paint()
  }
  const randomise = () => {
    const a = aliveRef.current, age = ageRef.current
    fadeRef.current.fill(0)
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
    fadeRef.current  = new Uint8Array(n)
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

  const names = Object.keys(PATTERNS)
  const run = (
    <div className="game-tools" data-list style={{ '--cols': wide ? 2 : 5 }}>
      <Button variant="primary" icon={running ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />} onClick={() => setRunning(r => !r)}>{running ? 'Pause' : 'Play'}</Button>
      <Button icon={<StepForward size={16} aria-hidden="true" />} onClick={stepOnce} disabled={running}>Step</Button>
      <Button icon={wide && <Shuffle size={16} aria-hidden="true" />} onClick={randomise}>{wide ? 'Random' : 'Mix'}</Button>
      <Button icon={wide && <Trash2 size={16} aria-hidden="true" />} onClick={clearAll}>Clear</Button>
      {!wide && (
        <Dropdown trigger={['click']} placement="top" menu={{ items: names.map((p) => ({ key: p, label: p })), onClick: ({ key }) => setArmed(key) }}>
          <Button className="!w-full" aria-label="Patterns" icon={<Shapes size={18} aria-hidden="true" />} />
        </Dropdown>
      )}
    </div>
  )
  const more = (
    <>
      <div className="tool-slider">
        <div><span>Speed</span><b>{speed} a second</b></div>
        <Slider min={1} max={30} value={speed} onChange={setSpeed} accent="amber" ariaLabelForHandle="Generations a second" />
        <label className="flex min-h-11 cursor-pointer items-center gap-2 lg:min-h-0 lg:pb-1">
          <input type="checkbox" checked={wrap} onChange={e => setWrap(e.target.checked)} className="accent-amber-500" />
          <span>The edges are joined</span>
        </label>
      </div>
      <div className="game-tools" style={{ '--cols': 1 }}><Button onClick={saveState}>{copied ? 'Link copied' : 'Copy a link to this'}</Button></div>
    </>
  )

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
      status={running ? 'playing' : 'paused'}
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
      extraStats={(
        <div className="flex flex-col items-start">
          <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Density</span>
          <span className="text-xl font-bold tabular-nums text-emerald-300">{density}%</span>
        </div>
      )}
      footer={(
        <div className="tool-group">
          {wide && run}
          {wide && (
            <CategoryRail
              small label="Patterns" cell={52} value={armedPattern} onChange={(p) => setArmed(p === armedPattern ? null : p)}
              options={[...names.filter((p) => p.length < 11), ...names.filter((p) => p.length > 10)].map((p) => ({ key: p, label: p, wide: p.length > 10 }))}
            />
          )}
          {more}
        </div>
      )}
    >
      <div className="stage-col tool-stage">
        <div className="stage-board">
          <canvas
            ref={canvasRef}
            aria-label="The grid of cells"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onPointerLeave={onPointerLeave}
            style={{ ...(upright ? fitBoard(ROWS, COLS) : fitBoard(COLS, ROWS)), cursor: armedPattern ? 'crosshair' : 'cell', touchAction: 'none' }}
          />
          {armedPattern && (
            <p className="board-note" style={{ pointerEvents: 'auto' }}>
              {armedPattern}: pick a place
              <Button variant="subtle" className="!ml-2" onClick={() => setArmed(null)}>Cancel</Button>
            </p>
          )}
        </div>
        {!wide && <div className="tool-dock">{run}</div>}
      </div>
    </GameShell>
  )
}
