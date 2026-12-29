// Pac-Man — full 28x31 maze, 4 ghosts with distinct target-tile AI,
// power pellets, fruit bonus, extra life at 10k, level progression.
//
// AI reference (Iwatani/Iwaya arcade behaviour):
//   Blinky (red)    → chase mode: target = Pac-Man's current tile.
//   Pinky  (pink)   → target = 4 tiles ahead of Pac-Man's facing direction.
//   Inky   (cyan)   → 2 tiles ahead of Pac-Man is the "pivot". Vector
//                     from Blinky to pivot, doubled, gives Inky's target.
//   Clyde  (orange) → chase target when > 8 tiles away; scatter to bottom
//                     left corner when ≤ 8 tiles from Pac-Man.
//
// Scatter mode flips targets to the four board corners at intervals.
// Frightened mode reverses direction, ghosts flee (edible, 200/400/800/1600
// per chain), eyes route back to the ghost house then respawn.
//
// The maze is a 28-col × 31-row grid stored as a string per row:
//   # wall, . dot, o power pellet, - door, ' ' empty
//
// Rendering: cells of 16 units. Neighbouring wall tiles melt into one block
// with a bright rounded edge (painted once per board size); Pac-Man and the
// ghosts are a little wider than a tile, as on the old machine.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import TouchPad from '../../components/arcade/TouchPad'
import { backdrop, glow, say } from '../../components/arcade/canvasArt'
import { fitBoard } from '../../components/arcade/fitBoard'
import sharpCanvas from '../../components/arcade/sharpCanvas'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { getSfx } from '../../components/arcade/sfx'

const COLS = 28
const ROWS = 31
const CELL = 16
const W = COLS * CELL
const H = ROWS * CELL

const RULES = [
  { heading: 'Goal', body: 'Eat every dot and power pellet on the maze without being caught by a ghost. Clearing all dots advances to the next, faster level.' },
  { heading: 'Controls', body: 'Arrow keys / WASD move Pac-Man. On mobile, use the arrows or swipe anywhere on the board in the direction you want to travel. Pac-Man queues your next turn — pressing early is safe. Space pauses; R restarts.' },
  { heading: 'Scoring', body: 'Dot = 10. Power pellet = 50. Fruit bonus = 100–500 depending on level. Eating ghosts while a power pellet is active pays 200 → 400 → 800 → 1600, so chaining all four is worth 3000 total.' },
  { heading: 'Ghost AI', body: 'Blinky (red) chases Pac-Man\'s current tile.\nPinky (pink) targets 4 tiles ahead of your facing direction.\nInky (cyan) uses Blinky + a pivot 2 tiles in front of you to plot a mirror.\nClyde (orange) chases when far, scatters to bottom-left when within 8 tiles.' },
  { heading: 'Modes', body: 'Ghosts scatter to their corners for 7 s, chase you for 20 s, scatter once more for 7 s, then chase until the level ends. Eating a power pellet flips them to Frightened — they reverse and turn edible for a shrinking window. Eaten ghosts revert to eye-only and route back to the house.' },
  { heading: 'Extras', body: 'Row 14 has tunnels — leaving one side brings you in on the other. Extra life at 10,000 points. Everyone gets faster and power pellets get shorter every level.' },
  { heading: 'Difficulty', body: 'Easy slows ghosts, extends power-mode to 12 s, and releases the ghost house one at a time. Hard speeds ghosts, shortens power-mode to 4 s, and releases everyone almost immediately. Custom tunes ghost speed, pellet duration, and release delay.' },
]

const DIFFICULTIES = {
  Easy:   { ghostSpeed: 5.2, powerDuration: 12, houseRelease: 60 },
  Medium: { ghostSpeed: 6.5, powerDuration: 8,  houseRelease: 30 },
  Hard:   { ghostSpeed: 7.8, powerDuration: 4,  houseRelease: 10 },
}

const CUSTOM_SCHEMA = {
  ghostSpeed:    { label: 'Ghost speed',      min: 3.5, max: 9.0, step: 0.1, default: 6.5 },
  powerDuration: { label: 'Power mode (s)',   min: 2,   max: 20,  step: 1,   default: 8 },
  houseRelease: { label: 'House release (dots)', min: 0,  max: 100, step: 5,  default: 30 },
}

// Hand-authored maze. Symmetrical, with tunnels on row 14 (0-indexed).
// #   = wall
// .   = pellet
// o   = power pellet
// -   = ghost house door
// ' ' = empty (ghost house interior / tunnels)
const MAZE = [
  '############################',
  '#............##............#',
  '#.####.#####.##.#####.####.#',
  '#o####.#####.##.#####.####o#',
  '#.####.#####.##.#####.####.#',
  '#..........................#',
  '#.####.##.########.##.####.#',
  '#.####.##.########.##.####.#',
  '#......##....##....##......#',
  '######.##### ## #####.######',
  '     #.##### ## #####.#     ',
  '     #.##          ##.#     ',
  '     #.## ###--### ##.#     ',
  '######.## #      # ##.######',
  '      .   #      #   .      ',
  '######.## #      # ##.######',
  '     #.## ######## ##.#     ',
  '     #.##          ##.#     ',
  '     #.## ######## ##.#     ',
  '######.## ######## ##.######',
  '#............##............#',
  '#.####.#####.##.#####.####.#',
  '#.####.#####.##.#####.####.#',
  '#o..##................##..o#',
  '###.##.##.########.##.##.###',
  '###.##.##.########.##.##.###',
  '#......##....##....##......#',
  '#.##########.##.##########.#',
  '#.##########.##.##########.#',
  '#..........................#',
  '############################',
]

const TILE = { WALL: '#', DOT: '.', POWER: 'o', DOOR: '-', EMPTY: ' ' }

const DIRS = {
  up:    { dx:  0, dy: -1, ang: -Math.PI / 2 },
  down:  { dx:  0, dy:  1, ang:  Math.PI / 2 },
  left:  { dx: -1, dy:  0, ang:  Math.PI },
  right: { dx:  1, dy:  0, ang:  0 },
}
const DIR_KEYS = ['up', 'down', 'left', 'right']
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' }

const HOUSE_DOOR = { x: 13.5, y: 11 } // corridor tile above the door
const SCATTER_CORNERS = {
  blinky: { x: 25, y: 0 },
  pinky:  { x: 2,  y: 0 },
  inky:   { x: 27, y: 30 },
  clyde:  { x: 0,  y: 30 },
}
const GHOST_COLORS = {
  blinky: '#ff3b3b',
  pinky:  '#ff9ed2',
  inky:   '#37e0ff',
  clyde:  '#ff9d3a',
}
const GHOST_SPAWN = {
  blinky: { x: 13.5, y: 11 },
  pinky:  { x: 13.5, y: 14 },
  inky:   { x: 11.5, y: 14 },
  clyde:  { x: 15.5, y: 14 },
}
const FRIGHT_COLOR = '#2033ff'
const FRIGHT_END_COLOR = '#ffffff'

// All walls as one shape: a bar of `thick` along every row and column of wall
// tiles, and full blocks where four of them meet.
const wallShape = (g, thick) => {
  const at = (x, y) => MAZE[y]?.[x] === TILE.WALL
  g.beginPath()
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (!at(x, y)) continue
      const cx = x * CELL + CELL / 2, cy = y * CELL + CELL / 2
      g.moveTo(cx + thick / 2, cy)
      g.arc(cx, cy, thick / 2, 0, Math.PI * 2)
      if (at(x + 1, y)) g.rect(cx, cy - thick / 2, CELL, thick)
      if (at(x, y + 1)) g.rect(cx - thick / 2, cy, thick, CELL)
      if (at(x + 1, y) && at(x, y + 1) && at(x + 1, y + 1)) g.rect(cx, cy, CELL, CELL)
    }
  }
  g.fill()
}
const mazeWalls = backdrop((g) => {
  const floor = g.createLinearGradient(0, 0, 0, H)
  floor.addColorStop(0, '#070817'); floor.addColorStop(1, '#0a0720')
  g.fillStyle = floor; g.fillRect(0, 0, W, H)
  glow(g, W / 2, H * 0.46, 250, '#3b2fb0', 0.4)
  const lit = g.createLinearGradient(0, 0, W, H)
  lit.addColorStop(0, '#5aa2ff'); lit.addColorStop(0.5, '#6f6bff'); lit.addColorStop(1, '#b06bff')
  g.shadowColor = '#4f6bff'
  g.shadowBlur = 7 * g.canvas.width / W
  g.fillStyle = lit
  wallShape(g, 10)
  g.shadowBlur = 0
  const inner = g.createLinearGradient(0, 0, 0, H)
  inner.addColorStop(0, '#151c58'); inner.addColorStop(1, '#1d1350')
  g.fillStyle = inner
  wallShape(g, 7)
  // The door of the ghost house.
  g.fillStyle = '#ffb8de'
  MAZE.forEach((row, y) => [...row].forEach((c, x) => { if (c === TILE.DOOR) g.fillRect(x * CELL - 0.5, y * CELL + CELL / 2 - 1.4, CELL + 1, 2.8) }))
})

// Radius of Pac-Man and the ghosts: the lanes are wider than their tile.
const BODY = 9
const drawPac = (ctx, x, y, from, to) => {
  glow(ctx, x, y, 24, '#ffd23f', 0.32)
  const skin = ctx.createRadialGradient(x - 3, y - 4, 1, x, y, BODY)
  skin.addColorStop(0, '#fff6b8'); skin.addColorStop(0.55, '#ffdb3d'); skin.addColorStop(1, '#f2a30f')
  ctx.fillStyle = skin
  ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, BODY, from, to); ctx.closePath(); ctx.fill()
}
const drawGhost = (ctx, g, x, y, color) => {
  if (color) {
    glow(ctx, x, y, 22, color, 0.35)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y - 0.5, BODY, Math.PI, 0)
    const foot = y + BODY
    ctx.lineTo(x + BODY, foot)
    // Three feet, waving.
    const wave = Math.sin(g.wobble * 2) * 1.2
    for (let i = 0; i < 6; i++) ctx.lineTo(x + BODY - (i + 1) * 3 + (i < 5 ? wave * 0.5 : 0), foot - (i % 2 ? 0 : 3.4))
    ctx.closePath(); ctx.fill()
    const sheen = ctx.createLinearGradient(x - BODY, y - BODY, x + BODY, y + BODY)
    sheen.addColorStop(0, 'rgba(255,255,255,0.42)'); sheen.addColorStop(0.45, 'rgba(255,255,255,0)'); sheen.addColorStop(1, 'rgba(0,0,30,0.28)')
    ctx.fillStyle = sheen; ctx.fill()
  }
  if (g.mode === 'frightened') {
    ctx.fillStyle = ctx.strokeStyle = color === FRIGHT_END_COLOR ? '#ff425c' : '#ffd9c2'
    ctx.beginPath(); ctx.arc(x - 3, y - 2, 1.5, 0, Math.PI * 2); ctx.arc(x + 3, y - 2, 1.5, 0, Math.PI * 2); ctx.fill()
    ctx.lineWidth = 1.2
    ctx.beginPath(); ctx.moveTo(x - 5, y + 4)
    for (let i = 1; i <= 5; i++) ctx.lineTo(x - 5 + i * 2, y + (i % 2 ? 2.4 : 4))
    ctx.stroke()
    return
  }
  const { dx, dy } = DIRS[g.dir]
  for (const side of [-3.6, 3.6]) {
    ctx.fillStyle = '#ffffff'
    ctx.beginPath(); ctx.ellipse(x + side + dx, y - 2 + dy, 2.8, 3.5, 0, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = '#1b2bb8'
    ctx.beginPath(); ctx.arc(x + side + dx * 2.4, y - 2 + dy * 2.8, 1.7, 0, Math.PI * 2); ctx.fill()
  }
}
const drawCherries = (ctx, x, y) => {
  glow(ctx, x, y, 22, '#ff425c', 0.4)
  ctx.strokeStyle = '#7ed957'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(x - 3.6, y + 2); ctx.quadraticCurveTo(x - 2, y - 5, x + 4, y - 8); ctx.quadraticCurveTo(x + 2.4, y - 3, x + 4, y + 3); ctx.stroke()
  for (const [cx, cy] of [[x - 4, y + 4], [x + 4, y + 5]]) {
    ctx.fillStyle = '#e11d48'
    ctx.beginPath(); ctx.arc(cx, cy, 4.2, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.65)'
    ctx.beginPath(); ctx.arc(cx - 1.4, cy - 1.5, 1.1, 0, Math.PI * 2); ctx.fill()
  }
}

const parseMaze = () => MAZE.map((row) => row.split(''))

const isWall = (grid, x, y) => {
  if (y < 0 || y >= ROWS) return true
  if (x < 0 || x >= COLS) return false
  return grid[y][x] === TILE.WALL
}
const isDoor = (grid, x, y) => y >= 0 && y < ROWS && x >= 0 && x < COLS && grid[y][x] === TILE.DOOR

const countPellets = (grid) => {
  let n = 0
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++)
      if (grid[y][x] === TILE.DOT || grid[y][x] === TILE.POWER) n++
  return n
}

const dist2 = (a, b) => {
  const dx = a.x - b.x, dy = a.y - b.y
  return dx * dx + dy * dy
}

const chooseGhostDir = (ghost, target, grid, canReverse = false) => {
  const cx = Math.round(ghost.x), cy = Math.round(ghost.y)
  const opts = []
  for (const k of ['up', 'left', 'down', 'right']) {
    if (!canReverse && k === OPPOSITE[ghost.dir]) continue
    const d = DIRS[k]
    const nx = cx + d.dx, ny = cy + d.dy
    const blocked = isWall(grid, nx, ny) ||
      (isDoor(grid, nx, ny) && ghost.mode !== 'eyes' && !ghost.inHouse)
    if (!blocked) opts.push({ k, d: dist2({ x: nx, y: ny }, target) })
  }
  if (opts.length === 0) return ghost.dir
  opts.sort((a, b) => a.d - b.d)
  return opts[0].k
}

// `cell` is the tile a ghost last chose a direction in (one choice per tile).
const turnBack = (g) => { g.dir = OPPOSITE[g.dir]; g.cell = null }

// Out of the door, onto the corridor above the house.
const leaveHouse = (g) => {
  g.inHouse = false; g.mode = 'normal'
  g.x = 13.5; g.y = 11; g.dir = 'left'; g.cell = null
}

const targetForGhost = (ghost, pac, blinky, mode) => {
  if (mode === 'scatter' && ghost.mode !== 'eyes')
    return SCATTER_CORNERS[ghost.name]
  if (ghost.mode === 'eyes') return HOUSE_DOOR
  const pd = DIRS[pac.dir]

  if (ghost.name === 'blinky') return { x: pac.x, y: pac.y }
  if (ghost.name === 'pinky')
    return { x: pac.x + pd.dx * 4, y: pac.y + pd.dy * 4 }
  if (ghost.name === 'inky') {
    const pivot = { x: pac.x + pd.dx * 2, y: pac.y + pd.dy * 2 }
    return { x: pivot.x + (pivot.x - blinky.x), y: pivot.y + (pivot.y - blinky.y) }
  }
  if (ghost.name === 'clyde') {
    const d = Math.hypot(ghost.x - pac.x, ghost.y - pac.y)
    return d > 8 ? { x: pac.x, y: pac.y } : SCATTER_CORNERS.clyde
  }
  return { x: pac.x, y: pac.y }
}

const initialPac = () => ({
  x: 13.5, y: 23,
  dir: 'left',
  next: 'left',
  mouth: 0,
  alive: true,
  deathT: 0,
})

const newGhost = (name, baseRelease = 30) => ({
  name,
  x: GHOST_SPAWN[name].x,
  y: GHOST_SPAWN[name].y,
  dir: name === 'blinky' ? 'left' : 'up',
  mode: 'normal',
  inHouse: name !== 'blinky',
  // Pinky always leaves immediately; inky at 1×base; clyde at 2×base.
  releaseAt: name === 'pinky' ? 0 : name === 'inky' ? baseRelease : name === 'clyde' ? baseRelease * 2 : 0,
  wobble: 0,
  cell: null,
})

export default function Pacman() {
  const canvasRef = useRef(null)
  const areaRef = useRef(null)
  const rafRef = useRef(0)

  const [status, setStatus] = useState('ready')
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem('arcade.pacman.best') || 0))
  const [level, setLevel] = useState(1)
  const [lives, setLives] = useState(3)
  const [soundOn, setSoundOn] = useState(true)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('pacman'))
  const [customValues, setCustomValues] = useState(() => savedCustom('pacman', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])

  const state = useRef(null)
  const nextTimer = useRef(0)
  useEffect(() => () => clearTimeout(nextTimer.current), [])
  const sfx = useMemo(() => getSfx(), [])

  const reset = useCallback((keepLevel = false) => {
    clearTimeout(nextTimer.current); nextTimer.current = 0
    const grid = parseMaze()
    const totalPellets = countPellets(grid)
    state.current = {
      grid,
      totalPellets,
      pelletsLeft: totalPellets,
      pac: initialPac(),
      ghosts: ['blinky', 'pinky', 'inky', 'clyde'].map((n) => newGhost(n, cfgRef.current.houseRelease)),
      mode: 'chase',
      modeTimer: 0,
      frightTimer: 0,
      chainMul: 1,
      dotsEatenThisLife: 0,
      score: 0,
      level: keepLevel ? state.current?.level ?? 1 : 1,
      lives: keepLevel ? state.current?.lives ?? 3 : 3,
      fruit: null,
      fruitTimer: 0,
      shake: 0,
      chromatic: 0,
      popups: [],
      extraLifeAwarded: false,
      startCountdown: 90,
    }
    if (!keepLevel) {
      setScore(0)
      setLevel(1)
      setLives(3)
    }
    setStatus('ready')
  }, [])

  const nextLevel = useCallback(() => {
    clearTimeout(nextTimer.current); nextTimer.current = 0
    const grid = parseMaze()
    const s = state.current
    s.grid = grid
    s.pelletsLeft = countPellets(grid)
    s.totalPellets = s.pelletsLeft
    s.pac = initialPac()
    s.ghosts = ['blinky', 'pinky', 'inky', 'clyde'].map((n) => newGhost(n, cfgRef.current.houseRelease))
    s.mode = 'chase'
    s.modeTimer = 0
    s.frightTimer = 0
    s.fruit = null
    s.fruitAt = 0
    s.fruitTimer = 0
    s.level += 1
    s.startCountdown = 90
    s.dotsEatenThisLife = 0
    setLevel(s.level)
    setStatus('ready')
  }, [])

  useEffect(() => { reset(false) }, [reset])

  useEffect(() => {
    const onKey = (e) => {
      const s = state.current; if (!s) return
      if (e.key === 'p' || e.key === 'P') {
        setStatus((prev) => prev === 'paused' ? 'playing' : prev === 'playing' ? 'paused' : prev)
        return
      }
      const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
                    w: 'up', s: 'down', a: 'left', d: 'right',
                    W: 'up', S: 'down', A: 'left', D: 'right' }
      const dir = map[e.key]; if (!dir) return
      e.preventDefault()
      s.pac.next = dir
      if (status === 'ready') setStatus('playing')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [status])

  const nudge = useCallback((dir) => {
    const s = state.current; if (!s) return
    s.pac.next = dir
    if (status === 'ready') setStatus('playing')
  }, [status])

  useEffect(() => sharpCanvas(canvasRef.current, W, H), [])

  // Swipe anywhere on the stage — the arrow pad below it only shows on phones.
  useEffect(() => {
    const area = areaRef.current
    let from = null
    const down = (e) => { from = [e.clientX, e.clientY] }
    const move = (e) => {
      if (!from) return
      const dx = e.clientX - from[0], dy = e.clientY - from[1]
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return
      nudge(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'))
      from = [e.clientX, e.clientY]
    }
    const up = () => { from = null }
    area.addEventListener('pointerdown', down)
    area.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    return () => {
      area.removeEventListener('pointerdown', down)
      area.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
  }, [nudge])

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return
    const ctx = canvas.getContext('2d')

    let last = performance.now()
    let frame = 0

    const loop = (t) => {
      const dt = Math.max(0, Math.min(0.05, (t - last) / 1000)); last = t
      frame++
      const reduced = document.querySelector('[data-reduced-motion="true"]') != null
      // Slow frames are cut up, so nobody skips a tile centre and leaves the maze.
      const parts = Math.max(1, Math.ceil(dt / 0.018))
      for (let i = 0; i < parts && status === 'playing'; i++) step(dt / parts, frame)
      draw(ctx, frame, reduced)
      rafRef.current = requestAnimationFrame(loop)
    }

    const step = (dt, f) => {
      const s = state.current; if (!s) return
      if (s.startCountdown > 0) { s.startCountdown--; return }

      s.modeTimer += dt
      if (s.mode === 'frightened') {
        s.frightTimer -= dt
        if (s.frightTimer <= 0) {
          s.mode = 'chase'
          s.chainMul = 1
          for (const g of s.ghosts) if (g.mode === 'frightened') g.mode = 'normal'
        }
      } else {
        const t = s.modeTimer
        const target = t < 7 ? 'scatter' : t < 27 ? 'chase' : t < 34 ? 'scatter' : 'chase'
        if (s.mode !== target) {
          s.mode = target
          for (const g of s.ghosts) if (g.mode === 'normal') turnBack(g)
        }
      }

      const pacSpeed = 8 + s.level * 0.15
      const pac = s.pac
      if (!pac.alive) {
        pac.deathT += dt
        if (pac.deathT > 1.4) {
          if (s.lives <= 1) {
            s.lives = 0
            setLives(0)
            setStatus('over')
            const bestPrev = Number(localStorage.getItem('arcade.pacman.best') || 0)
            if (s.score > bestPrev) {
              localStorage.setItem('arcade.pacman.best', String(s.score))
              setBest(s.score)
            }
          } else {
            s.lives -= 1
            setLives(s.lives)
            s.pac = initialPac()
            s.ghosts = ['blinky','pinky','inky','clyde'].map((n) => newGhost(n, cfgRef.current.houseRelease))
            s.startCountdown = 60
            s.mode = 'chase'
            s.modeTimer = 0
            s.dotsEatenThisLife = 0
          }
        }
        return
      }
      pac.mouth = (pac.mouth + dt * 8) % 1

      const nearCentreX = Math.abs(pac.x - Math.round(pac.x)) < 0.15
      const nearCentreY = Math.abs(pac.y - Math.round(pac.y)) < 0.15
      // Only when he actually turns — re-centring on every frame held him in
      // place, because one frame's step is shorter than the 0.15 tolerance.
      if (pac.next !== pac.dir && nearCentreX && nearCentreY) {
        const cx = Math.round(pac.x), cy = Math.round(pac.y)
        const nd = DIRS[pac.next]
        if (!isWall(s.grid, cx + nd.dx, cy + nd.dy)) {
          pac.dir = pac.next
          pac.x = cx; pac.y = cy
        }
      }
      const d = DIRS[pac.dir]
      const nx = pac.x + d.dx * pacSpeed * dt
      const ny = pac.y + d.dy * pacSpeed * dt
      const leadX = Math.round(nx + d.dx * 0.4)
      const leadY = Math.round(ny + d.dy * 0.4)
      if (!isWall(s.grid, leadX, leadY)) {
        pac.x = nx; pac.y = ny
      } else {
        pac.x = Math.round(pac.x)
        pac.y = Math.round(pac.y)
      }
      if (pac.x < -0.5) pac.x = COLS - 0.5
      if (pac.x > COLS - 0.5) pac.x = -0.5

      const tx = Math.round(pac.x), ty = Math.round(pac.y)
      if (ty >= 0 && ty < ROWS && tx >= 0 && tx < COLS) {
        const cell = s.grid[ty][tx]
        if (cell === TILE.DOT) {
          s.grid[ty][tx] = TILE.EMPTY
          s.pelletsLeft--
          s.score += 10
          s.dotsEatenThisLife++
          if (soundOn && (f % 4 === 0)) sfx.chirp()
        } else if (cell === TILE.POWER) {
          s.grid[ty][tx] = TILE.EMPTY
          s.pelletsLeft--
          s.score += 50
          s.mode = 'frightened'
          s.frightTimer = Math.max(2, cfgRef.current.powerDuration - (s.level - 1) * 0.5)
          s.chainMul = 1
          for (const g of s.ghosts) if (g.mode === 'normal') {
            g.mode = 'frightened'
            turnBack(g)
          }
          if (soundOn) sfx.pop()
        }
        const eaten = s.totalPellets - s.pelletsLeft
        if ((eaten === 70 || eaten === 170) && !s.fruit && s.fruitAt !== eaten) {
          s.fruitAt = eaten // once each, not again while he stands still
          s.fruit = { x: 13.5, y: 17, value: Math.min(500, 100 * s.level) }
          s.fruitTimer = 10
        }
      }

      if (s.fruit) {
        s.fruitTimer -= dt
        if (s.fruitTimer <= 0) s.fruit = null
        else if (Math.hypot(pac.x - s.fruit.x, pac.y - s.fruit.y) < 0.7) {
          s.score += s.fruit.value
          s.popups.push({ x: s.fruit.x, y: s.fruit.y, text: `+${s.fruit.value}`, ttl: 40, color: '#ff6b9a' })
          s.fruit = null
          if (soundOn) sfx.coin()
        }
      }

      if (!s.extraLifeAwarded && s.score >= 10000) {
        s.extraLifeAwarded = true
        s.lives += 1
        setLives(s.lives)
        s.popups.push({ x: 13.5, y: 15, text: '+1 LIFE', ttl: 90, color: '#ffe066' })
        if (soundOn) sfx.win()
      }

      for (const g of s.ghosts) {
        if (g.inHouse) {
          if (s.dotsEatenThisLife < g.releaseAt) continue // waits inside
          leaveHouse(g)
        }
        const baseSpeed = g.mode === 'frightened' ? Math.max(3, cfgRef.current.ghostSpeed * 0.65) :
                          g.mode === 'eyes' ? 12 :
                          cfgRef.current.ghostSpeed + s.level * 0.12
        const gd = DIRS[g.dir]
        g.x += gd.dx * baseSpeed * dt
        g.y += gd.dy * baseSpeed * dt
        if (g.x < -0.5) g.x = COLS - 0.5
        if (g.x > COLS - 0.5) g.x = -0.5
        g.wobble = (g.wobble + dt * 6) % (Math.PI * 2)

        const centred = Math.abs(g.x - Math.round(g.x)) < 0.12 &&
                        Math.abs(g.y - Math.round(g.y)) < 0.12
        const cell = `${Math.round(g.x)},${Math.round(g.y)}`
        if (centred && cell !== g.cell) {
          g.cell = cell
          g.x = Math.round(g.x); g.y = Math.round(g.y)
          const blinky = s.ghosts.find(x => x.name === 'blinky')
          if (g.mode === 'frightened') {
            const opts = DIR_KEYS.filter(k => {
              if (k === OPPOSITE[g.dir]) return false
              const dd = DIRS[k]
              return !isWall(s.grid, g.x + dd.dx, g.y + dd.dy) &&
                     !isDoor(s.grid, g.x + dd.dx, g.y + dd.dy)
            })
            if (opts.length) g.dir = opts[Math.floor(Math.random() * opts.length)]
          } else if (g.mode === 'eyes') {
            g.dir = chooseGhostDir(g, HOUSE_DOOR, s.grid, false)
            if (Math.hypot(g.x - HOUSE_DOOR.x, g.y - HOUSE_DOOR.y) < 0.6) leaveHouse(g)
          } else {
            const target = targetForGhost(g, pac, blinky, s.mode)
            g.dir = chooseGhostDir(g, target, s.grid, false)
          }
        }

        if (Math.hypot(g.x - pac.x, g.y - pac.y) < 0.7) {
          if (g.mode === 'frightened') {
            const pts = 200 * s.chainMul
            s.score += pts
            s.popups.push({ x: g.x, y: g.y, text: `+${pts}`, ttl: 40, color: '#37e0ff' })
            s.chainMul = Math.min(8, s.chainMul * 2)
            g.mode = 'eyes'
            if (soundOn) sfx.hit()
          } else if (g.mode === 'normal') {
            pac.alive = false
            pac.deathT = 0
            s.shake = 20
            s.chromatic = 20
            if (soundOn) sfx.death()
          }
        }
      }

      for (const p of s.popups) p.ttl--
      s.popups = s.popups.filter(p => p.ttl > 0)
      if (s.shake > 0) s.shake *= 0.9
      if (s.chromatic > 0) s.chromatic *= 0.92

      setScore(s.score)

      if (s.pelletsLeft === 0 && !nextTimer.current) {
        if (soundOn) sfx.win()
        setStatus('won')
        nextTimer.current = setTimeout(nextLevel, 1600)
      }
    }

    const draw = (ctx, f, reduced) => {
      const s = state.current; if (!s) return
      ctx.save()
      if (!reduced && s.shake > 0.1) {
        ctx.translate((Math.random() - 0.5) * s.shake * 0.4, (Math.random() - 0.5) * s.shake * 0.4)
      }
      mazeWalls(ctx, W, H)

      ctx.fillStyle = '#ffe7b5'
      ctx.beginPath()
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          if (s.grid[y][x] !== TILE.DOT) continue
          const cx = x * CELL + CELL / 2, cy = y * CELL + CELL / 2
          ctx.moveTo(cx + 1.7, cy)
          ctx.arc(cx, cy, 1.7, 0, Math.PI * 2)
        }
      }
      ctx.fill()
      const pulse = reduced ? 5 : 4.6 + Math.sin(f * 0.12) * 1.1
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          if (s.grid[y][x] !== TILE.POWER) continue
          const cx = x * CELL + CELL / 2, cy = y * CELL + CELL / 2
          glow(ctx, cx, cy, pulse * 3, '#ffc84a', 0.6)
          ctx.fillStyle = '#fff0c4'
          ctx.beginPath(); ctx.arc(cx, cy, pulse, 0, Math.PI * 2); ctx.fill()
        }
      }

      if (s.fruit) drawCherries(ctx, s.fruit.x * CELL + CELL / 2, s.fruit.y * CELL + CELL / 2)

      const pac = s.pac
      const px = pac.x * CELL + CELL/2
      const py = pac.y * CELL + CELL/2
      const ang = DIRS[pac.dir].ang
      if (pac.alive) {
        const open = Math.abs(Math.sin(pac.mouth * Math.PI)) * 0.72
        drawPac(ctx, px, py, ang + open, ang - open + Math.PI * 2)
      } else if (pac.deathT < 1.2) {
        const t = pac.deathT / 1.2
        drawPac(ctx, px, py, -Math.PI / 2 + t * Math.PI, -Math.PI / 2 - t * Math.PI + Math.PI * 2)
      }

      for (const g of s.ghosts) {
        const gx = g.x * CELL + CELL/2
        const gy = g.y * CELL + CELL/2
        const body = g.mode === 'eyes' ? null :
                     g.mode === 'frightened'
                       ? (s.frightTimer < 2 && Math.floor(f/6) % 2 ? FRIGHT_END_COLOR : FRIGHT_COLOR)
                       : GHOST_COLORS[g.name]
        drawGhost(ctx, g, gx, gy, body)
      }

      for (const p of s.popups) {
        ctx.globalAlpha = Math.min(1, p.ttl / 25)
        say(ctx, p.text, p.x * CELL + CELL/2, p.y * CELL - (40 - p.ttl) * 0.4, p.color, 13)
      }
      ctx.globalAlpha = 1

      if (s.startCountdown > 0) say(ctx, 'Ready!', W / 2, 17.5 * CELL + 6, '#ffe066', 19, 800)

      ctx.restore()

      if (!reduced && s.chromatic > 1) {
        ctx.save()
        ctx.globalCompositeOperation = 'screen'
        ctx.globalAlpha = 0.35
        ctx.drawImage(canvas, s.chromatic * 0.3, 0, W, H)
        ctx.fillStyle = '#ff2244'
        ctx.globalAlpha = 0.15
        ctx.fillRect(0, 0, W, H)
        ctx.restore()
      }
    }

    rafRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafRef.current)
  }, [status, soundOn, sfx, nextLevel])

  useEffect(() => { sfx.setEnabled(soundOn) }, [soundOn, sfx])

  return (
    <GameShell
      title="Pac-Man"
      category="Retro"
      score={score}
      best={best}
      level={level}
      status={status}
      extraStats={
        <div className="flex flex-col items-start">
          <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Lives</span>
          <span className="text-xl sm:text-2xl font-bold tabular-nums text-yellow-300">{lives}</span>
        </div>
      }
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn((v) => !v)}
      onPause={() => setStatus((prev) => prev === 'paused' ? 'playing' : prev === 'playing' ? 'paused' : prev)}
      onRestart={() => reset(false)}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      mobile={(
        <TouchPad dirs={['left', 'right', 'up', 'down']} onDir={(dir, down) => { if (down) nudge(dir) }} />
      )}
      controls={[
        { key: 'Arrows', label: 'Move' },
        { key: 'WASD',   label: 'Move' },
        { key: 'Space',  label: 'Pause' },
      ]}
    >
      <div ref={areaRef} className="stage-board touch-none">
        <canvas ref={canvasRef} style={fitBoard(W, H)} />
      </div>
      {status === 'ready' && <StartHint low tap="Press an arrow to start" keys="Press an arrow key to start" />}
    </GameShell>
  )
}
