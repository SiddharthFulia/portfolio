// Powder.jsx — Falling-Sand cellular automaton
//
// Sim game #2 of 5. Every cell in a 160×100 grid holds a "material" byte
// (0 = empty). A cellular-automata step advances all pixels once per frame
// with per-material rules and cross-material interactions.
//
// Materials (id → colour + rule set):
//   0 EMPTY   • never rendered
//   1 SAND    • gravity, piles at rest angle, displaces water
//   2 WATER   • gravity + spread sideways
//   3 FIRE    • rises, decays with age, ignites plant + powder, evaporates
//               water → steam
//   4 STEAM   • rises, condenses back to water at low chance
//   5 PLANT   • static, grows into adjacent damp cells
//   6 SALT    • gravity like sand, dissolves in water
//   7 WALL    • static, indestructible
//   8 POWDER  • lightweight sand — piles higher, ignites on contact with fire
//
// Iteration order:
//   Bottom-up, alternating left-first / right-first per row+tick so all sand
//   doesn't drift the same way. A per-tick "moved" bitmap prevents double-
//   processing cells that already stepped this frame.
//
// Rendering:
//   ImageData buffer at 1px-per-cell resolution, put into a small canvas once
//   per frame and drawn enlarged over a night sky, which is vastly cheaper than
//   16 000 fillRects. Fire is drawn once more, blurred, as the light it gives.
//   Deterministic per-cell noise gives a subtle grain; fire + steam
//   additionally shimmer per frame for animation.
//
// Persistence:
//   Save / load canvas as base64 to localStorage. Two slots.

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import ToolList from '../../components/arcade/ToolList'
import fillCanvas from '../../components/arcade/fillCanvas'
import { fitBoard } from '../../components/arcade/fitBoard'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { drawGlow, pick } from '../../components/arcade/scenery'
import { strokeCells } from '../../components/arcade/strokeCells'
import { useUpright } from '../../components/arcade/turnBoard'
import useWide from '../../components/arcade/useWide'
import { Button, Slider } from '../../components/ui'
import { getSfx } from '../../components/arcade/sfx'
import useSound from '../../components/arcade/useSound'
import './powder/powder.css'

const RULES = [
  { heading: 'What this is', body: 'A falling-sand cellular automaton. Every pixel in a 160×100 grid holds a material; a physics step moves them about 31 times a second (half that on Easy, double on Hard) according to per-material rules and cross-material interactions.' },
  { heading: 'Controls', body: 'Left-click / drag — paint the currently selected material.\nRight-click / drag — erase.\nMaterial palette in the panel — pick one.\nBrush slider — 1-12 px paint radius.\nSpace pauses; R clears the grid.' },
  { heading: 'Materials', body: 'Sand — falls, piles at rest angle, displaces water.\nWater — falls, spreads sideways.\nFire — rises, decays with age, ignites plants/powder, evaporates water into steam.\nSteam — rises, occasionally condenses back into water.\nPlant — static, grows into adjacent damp cells.\nSalt — falls like sand, dissolves when touching water.\nWall — indestructible.\nPowder — lightweight sand, ignites on contact with fire.' },
  { heading: 'Interactions', body: 'Fire + water → steam. Steam ceiling → drops back as water. Salt + water → the salt dissolves. Fire + plant → plant burns. Fire + powder → explosive burn (fast propagation).' },
  { heading: 'Saving', body: 'Save 1 and Save 2 keep two pictures in this browser. Build a scene of fire, water and plants once and load it whenever you like.' },
  { heading: 'Perf', body: 'The simulation writes to an ImageData buffer at 1 px-per-cell then blits once per frame with putImageData, scaled up by the browser for the visible view. That\'s vastly cheaper than 16,000 fillRect calls.' },
  { heading: 'Difficulty', body: 'Sim games don\'t really "get harder" — treat presets as sandbox modes. Easy = big brush, full palette, half-speed. Hard = tiny brush, small palette, 2× sim speed. Custom exposes brush size, gravity strength, palette breadth, and simulation speed.' },
]

const DIFFICULTIES = {
  Easy:   { brushSize: 8, gravity: 1.0, paletteWidth: 8, simSpeed: 0.5 },
  Medium: { brushSize: 4, gravity: 1.0, paletteWidth: 8, simSpeed: 1.0 },
  Hard:   { brushSize: 2, gravity: 1.5, paletteWidth: 5, simSpeed: 2.0 },
}

const CUSTOM_SCHEMA = {
  brushSize:    { label: 'Brush size',   min: 1,   max: 12,  step: 1,  default: 4 },
  gravity:      { label: 'Gravity',      min: 0.3, max: 2.0, step: 0.1, default: 1.0 },
  paletteWidth: { label: 'Palette size', min: 3,   max: 8,   step: 1,  default: 8 },
  simSpeed:     { label: 'Sim speed',    min: 0.3, max: 3.0, step: 0.1, default: 1.0 },
}

// The box is 160 x 100 grains, and on an upright phone 100 x 160: as many, so
// all else stays the same. shapeBox() is called before a box is filled anew.
let COLS = 160
let ROWS = 100
const SIZE = COLS * ROWS
const shapeBox = (tall) => { [COLS, ROWS] = tall ? [100, 160] : [160, 100] }

// Material ids
const EMPTY = 0, SAND = 1, WATER = 2, FIRE = 3, STEAM = 4, PLANT = 5, SALT = 6, WALL = 7, POWDER = 8

const MATERIALS = [
  { id: SAND,   name: 'Sand',   base: [239, 213, 141], density: 3 },
  { id: WATER,  name: 'Water',  base: [72, 145, 220],  density: 2 },
  { id: FIRE,   name: 'Fire',   base: [255, 120, 60],  density: 0 },
  { id: STEAM,  name: 'Steam',  base: [200, 210, 220], density: -1 },
  { id: PLANT,  name: 'Plant',  base: [72, 187, 100],  density: 99 },
  { id: SALT,   name: 'Salt',   base: [230, 230, 240], density: 3 },
  { id: WALL,   name: 'Wall',   base: [110, 110, 120], density: 99 },
  { id: POWDER, name: 'Powder', base: [220, 155, 90],  density: 2 },
]
const MAT_BY_ID = MATERIALS.reduce((m, x) => { m[x.id] = x; return m }, {})

const idx = (x, y) => y * COLS + x

// What a visitor finds: sand running out of a funnel beside a pond with plants.
function startScene(g) {
  g.fill(EMPTY)
  const put = (x0, y0, x1, y1, m) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g[idx(x, y)] = m }
  put(0, ROWS - 1, COLS - 1, ROWS - 1, WALL)
  const [left, right, high, water, plants, x0, x1, y0, deep] = COLS > ROWS
    ? [10, 74, 60, 74, [[24, 10], [27, 17], [31, 7], [54, 13], [58, 20], [61, 9]], 92, 152, 14, 26]
    : [4, 58, 118, 131, [[14, 10], [17, 17], [21, 7], [40, 13], [44, 20], [47, 9]], 50, 98, 42, 20]
  put(left, high, left + 2, ROWS - 1, WALL)
  put(right - 2, high, right, ROWS - 1, WALL)
  put(left + 3, water, right - 3, ROWS - 2, WATER)
  for (const [x, h] of plants) put(x, ROWS - 1 - h, x + 1, ROWS - 2, PLANT)
  for (let i = 0; i < deep; i++) {
    put(x0 + i, y0 + i, x0 + 2 + i, y0 + 1 + i, WALL)
    put(x1 - 2 - i, y0 + i, x1 - i, y0 + 1 + i, WALL)
    if (i > 3) put(x0 + 3 + i, y0 + i, x1 - 3 - i, y0 + i, SAND)
  }
}

// Colour of a cell. The seed keeps still cells from flickering; `lit` is for
// cells with air above them, which catch the light.
function shade(mat, i, tick, lit) {
  const { base } = MAT_BY_ID[mat]
  const shimmer = mat === FIRE || mat === STEAM
  const h = (((shimmer ? i * 2654435761 + tick * 374761393 : i * 2654435761) >>> 0) % 40) - 20 + (lit ? (mat === WATER ? 190 : 90) : 0)
  return [base[0] + h * (mat === FIRE ? 0.6 : 0.22), base[1] + h * (mat === FIRE ? 1.6 : 0.22), base[2] + h * 0.22, mat === WATER ? 225 : mat === STEAM ? 130 : 255]
}

const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })

// Night over the dunes, behind everything that is empty.
function paintNight(g, w, h) {
  const sky = g.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, '#0c1033')
  sky.addColorStop(0.6, '#2b2c69')
  sky.addColorStop(1, '#5a3f7c')
  g.fillStyle = sky
  g.fillRect(0, 0, w, h)
  g.fillStyle = '#ffffff'
  for (let i = 0; i < 90; i++) { g.globalAlpha = 0.2 + pick(i + 7) * 0.7; g.beginPath(); g.arc(pick(i) * w, pick(i + 200) * h * 0.6, 0.6 + pick(i + 90) * 1.1, 0, Math.PI * 2); g.fill() }
  g.globalAlpha = 1
  drawGlow(g, w * 0.13, h * 0.17, h * 0.3, '214, 222, 255', 0.5)
  g.fillStyle = '#eef0ff'
  g.beginPath(); g.arc(w * 0.13, h * 0.17, h * 0.045, 0, Math.PI * 2); g.fill()
  for (const [base, high, wide, shift, color] of [[0.8, 0.09, 0.19, 1, '#3d3068'], [0.9, 0.1, 0.27, 3, '#2a2350']]) {
    g.fillStyle = color
    g.beginPath(); g.moveTo(0, h)
    for (let x = 0; x <= w + 8; x += 8) g.lineTo(x, h * base - h * high * Math.sin(x / (w * wide) + shift))
    g.lineTo(w + 8, h); g.fill()
  }
}

export default function Powder() {
  const canvasRef = useRef(null)
  const gridRef   = useRef(new Uint8Array(SIZE))
  const ageRef    = useRef(new Uint8Array(SIZE))
  const drawRef   = useRef(null)
  const tickRef   = useRef(0)
  const rafRef    = useRef(0)
  const roomRef   = useRef(null)          // size on screen and the pictures to draw with
  const wide      = useWide()
  const upright   = useUpright()

  const [material, setMaterial] = useState(SAND)
  const [brush, setBrush]       = useState(4)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('powder'))
  const [customValues, setCustomValues] = useState(() => savedCustom('powder', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const cfgRef = useRef(cfg)
  useEffect(() => {
    cfgRef.current = cfg
    setBrush(cfg.brushSize)
  }, [cfg])
  const palette = MATERIALS.slice(0, cfg.paletteWidth)
  const [running, setRunning]   = useState(true)
  const [soundOn, toggleSound] = useSound()
  const [flash, setFlash]       = useState('')

  const sfx = useMemo(() => getSfx(), [])

  // The first scene follows a phone that is turned, until something is painted.
  const [tall, setTall] = useState(false)
  const touchedRef = useRef(false)
  const shape = (upright) => { shapeBox(upright); setTall(upright) }
  useEffect(() => {
    if (touchedRef.current) return
    shape(upright)
    startScene(gridRef.current)
  }, [upright])

  // ── Render ──
  const paint = useCallback(() => {
    const room = roomRef.current
    if (!room) return
    if (room.cells?.width !== COLS) Object.assign(room, { cells: sheet(COLS, ROWS), fire: sheet(COLS, ROWS), light: sheet(Math.round(COLS / 8), Math.round(ROWS / 8)), img: new ImageData(COLS, ROWS), hot: new ImageData(COLS, ROWS) })
    const { ctx, w, h, night, cells, fire, light, img, hot } = room
    const g = gridRef.current, tick = tickRef.current
    let burning = false
    for (let i = 0; i < SIZE; i++) {
      const m = g[i], j = i * 4
      hot.data[j + 3] = 0
      if (m === EMPTY) { img.data[j + 3] = 0; continue }
      const s = shade(m, i, tick, i >= COLS && g[i - COLS] === EMPTY && m !== FIRE && m !== STEAM)
      img.data[j] = s[0]; img.data[j + 1] = s[1]; img.data[j + 2] = s[2]; img.data[j + 3] = s[3]
      if (m !== FIRE) continue
      burning = true
      hot.data[j] = 255; hot.data[j + 1] = 130; hot.data[j + 2] = 40; hot.data[j + 3] = 255
    }
    cells.getContext('2d').putImageData(img, 0, 0)
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(night, 0, 0, w, h)
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(cells, 0, 0, w, h)
    if (!burning) return
    fire.getContext('2d').putImageData(hot, 0, 0)
    const small = light.getContext('2d')
    small.clearRect(0, 0, light.width, light.height)
    small.drawImage(fire, 0, 0, light.width, light.height)
    ctx.imageSmoothingEnabled = true
    ctx.globalCompositeOperation = 'lighter'
    ctx.drawImage(light, 0, 0, w, h)
    ctx.globalCompositeOperation = 'source-over'
  }, [])

  useEffect(() => fillCanvas(canvasRef.current, (w, h, k) => {
    const ctx = canvasRef.current.getContext('2d'), night = sheet(w * k, h * k)
    night.getContext('2d').scale(k, k)
    paintNight(night.getContext('2d'), w, h)
    roomRef.current = { ...roomRef.current, ctx, w, h, night }
    paint()
  }), [paint])

  // ── Simulation ──
  const step = useCallback(() => {
    const g = gridRef.current
    // Gravity under 1 makes grains hang back at random, over 1 lets them drop
    // two cells at a time. Returns the landing cell, or -1 when blocked.
    const { gravity } = cfgRef.current
    const fall = (x, y) => {
      if (y >= ROWS - 1 || g[idx(x, y + 1)] !== EMPTY) return -1
      return y < ROWS - 2 && Math.random() < gravity - 1 && g[idx(x, y + 2)] === EMPTY ? idx(x, y + 2) : idx(x, y + 1)
    }
    const age = ageRef.current
    tickRef.current++
    const tick = tickRef.current
    const moved = new Uint8Array(SIZE)

    for (let y = ROWS - 1; y >= 0; y--) {
      const ltr = (y + tick) & 1
      const xStart = ltr ? 0 : COLS - 1
      const xEnd = ltr ? COLS : -1
      const xStep = ltr ? 1 : -1
      for (let x = xStart; x !== xEnd; x += xStep) {
        const i = idx(x, y)
        const m = g[i]
        if (m === EMPTY || moved[i]) continue

        // WALL — never moves.
        if (m === WALL) continue

        // PLANT — grows into empty cell if adjacent to water.
        if (m === PLANT) {
          if ((tick & 15) === 0 && Math.random() < 0.35) {
            const nbrs = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]
            let hasWater = false, empt = -1
            for (const [nx, ny] of nbrs) {
              if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue
              const ni = idx(nx, ny)
              if (g[ni] === WATER) hasWater = true
              else if (g[ni] === EMPTY && empt < 0) empt = ni
            }
            if (hasWater && empt >= 0) {
              g[empt] = PLANT
              moved[empt] = 1
              age[empt] = 0
            }
          }
          continue
        }

        // FIRE — rises, decays, ignites plant/powder, evaporates water.
        if (m === FIRE) {
          age[i]++
          if (age[i] > 40) { g[i] = EMPTY; continue }
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              if (dx === 0 && dy === 0) continue
              const nx = x + dx, ny = y + dy
              if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue
              const ni = idx(nx, ny)
              const nm = g[ni]
              if (nm === PLANT && Math.random() < 0.28) { g[ni] = FIRE; age[ni] = 0; moved[ni] = 1 }
              else if (nm === POWDER && Math.random() < 0.35) { g[ni] = FIRE; age[ni] = 0; moved[ni] = 1 }
              else if (nm === WATER && Math.random() < 0.55) {
                g[ni] = STEAM; age[ni] = 0; moved[ni] = 1
                g[i] = EMPTY
              }
            }
          }
          if (g[i] !== FIRE) continue
          // Rise
          if (y > 0 && Math.random() < 0.85) {
            const dx = Math.random() < 0.4 ? (Math.random() < 0.5 ? -1 : 1) : 0
            const nx = x + dx
            if (nx >= 0 && nx < COLS) {
              const up = idx(nx, y - 1)
              if (g[up] === EMPTY) {
                g[up] = FIRE; age[up] = age[i]; g[i] = EMPTY; moved[up] = 1
                continue
              }
            }
          }
          moved[i] = 1
          continue
        }

        // STEAM — rises, condenses to water occasionally.
        if (m === STEAM) {
          age[i]++
          if (age[i] > 200 && Math.random() < 0.02) { g[i] = WATER; age[i] = 0; continue }
          if (y > 0) {
            const candidates = [
              idx(x, y - 1),
              idx(Math.max(0, x - 1), y - 1),
              idx(Math.min(COLS - 1, x + 1), y - 1),
            ]
            for (const c of candidates) {
              if (g[c] === EMPTY) {
                g[c] = STEAM; age[c] = age[i]; g[i] = EMPTY; moved[c] = 1
                break
              }
            }
          }
          continue
        }

        // WATER — falls, spreads.
        if (m === WATER) {
          if (Math.random() > gravity) continue
          if (y < ROWS - 1) {
            const below = idx(x, y + 1)
            const land = fall(x, y)
            if (land >= 0) { g[land] = WATER; g[i] = EMPTY; moved[land] = 1; continue }
            if (g[below] === SALT && Math.random() < 0.05) { g[below] = WATER; g[i] = EMPTY; moved[below] = 1; continue }
            const dl = x > 0 ? idx(x - 1, y + 1) : -1
            const dr = x < COLS - 1 ? idx(x + 1, y + 1) : -1
            const pick = Math.random() < 0.5 ? [dl, dr] : [dr, dl]
            for (const c of pick) {
              if (c < 0) continue
              if (g[c] === EMPTY) { g[c] = WATER; g[i] = EMPTY; moved[c] = 1; break }
            }
            if (g[i] !== WATER) continue
          }
          const dir = Math.random() < 0.5 ? -1 : 1
          for (const d of [dir, -dir]) {
            const nx = x + d
            if (nx < 0 || nx >= COLS) continue
            const ni = idx(nx, y)
            if (g[ni] === EMPTY) { g[ni] = WATER; g[i] = EMPTY; moved[ni] = 1; break }
          }
          continue
        }

        // SAND / SALT / POWDER — gravity + diagonal fall.
        if (m === SAND || m === SALT || m === POWDER) {
          const dropChance = (m === POWDER ? 0.75 : 1) * Math.min(1, gravity)
          if (y < ROWS - 1 && Math.random() < dropChance) {
            const below = idx(x, y + 1)
            const land = fall(x, y)
            if (land >= 0) { g[land] = m; g[i] = EMPTY; moved[land] = 1; continue }
            if (g[below] === WATER && MAT_BY_ID[m].density > MAT_BY_ID[WATER].density) {
              g[below] = m; g[i] = WATER; moved[below] = 1; continue
            }
            const dl = x > 0 ? idx(x - 1, y + 1) : -1
            const dr = x < COLS - 1 ? idx(x + 1, y + 1) : -1
            const pick = Math.random() < 0.5 ? [dl, dr] : [dr, dl]
            for (const c of pick) {
              if (c < 0) continue
              if (g[c] === EMPTY) { g[c] = m; g[i] = EMPTY; moved[c] = 1; break }
              if (g[c] === WATER && MAT_BY_ID[m].density > MAT_BY_ID[WATER].density) {
                g[c] = m; g[i] = WATER; moved[c] = 1; break
              }
            }
          }
          continue
        }
      }
    }
  }, [])

  // ── Loop ──
  useEffect(() => {
    let last = performance.now()
    let due = 0
    const loop = (t) => {
      if (running) due = Math.min(4, due + ((t - last) / 32) * cfgRef.current.simSpeed)
      last = t
      while (due >= 1) { step(); due-- }
      paint()
      rafRef.current = requestAnimationFrame(loop)
    }
    rafRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafRef.current)
  }, [running, step, paint])

  // ── Input ──
  const posFromEvent = (e) => {
    const c = canvasRef.current
    if (!c) return null
    const rect = c.getBoundingClientRect()
    const { clientX, clientY } = e
    const sx = COLS / rect.width
    const sy = ROWS / rect.height
    const x = Math.floor((clientX - rect.left) * sx)
    const y = Math.floor((clientY - rect.top) * sy)
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null
    return { x, y }
  }

  const paintBrush = (cx, cy, mat) => {
    const g = gridRef.current
    const age = ageRef.current
    const r = brush
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy > r * r) continue
        const x = cx + dx, y = cy + dy
        if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue
        const i = idx(x, y)
        if (mat === EMPTY) {
          g[i] = EMPTY; age[i] = 0
        } else if (g[i] === EMPTY || mat === WALL || Math.random() < 0.8) {
          g[i] = mat; age[i] = 0
        }
      }
    }
  }

  const onDown = (e) => {
    e.preventDefault()
    const p = posFromEvent(e); if (!p) return
    drawRef.current = { erase: e.button === 2 || e.ctrlKey, at: p }
    touchedRef.current = true
    paintBrush(p.x, p.y, drawRef.current.erase ? EMPTY : material)
  }
  const onMove = (e) => {
    if (!drawRef.current) return
    e.preventDefault()
    const p = posFromEvent(e); if (!p) return
    for (const c of strokeCells(drawRef.current.at, p)) paintBrush(c.x, c.y, drawRef.current.erase ? EMPTY : material)
    drawRef.current.at = p
  }
  const onUp = () => { drawRef.current = null }

  // ── Save / load / clear ──
  const clearAll = () => {
    shape(upright)
    touchedRef.current = true
    gridRef.current.fill(0)
    ageRef.current.fill(0)
    const g = gridRef.current
    for (let x = 0; x < COLS; x++) g[idx(x, ROWS - 1)] = WALL
    tickRef.current = 0
  }
  const restart = () => { clearAll(); startScene(gridRef.current); touchedRef.current = false }
  const saveCanvas = (slot = 1) => {
    try {
      const bin = String.fromCharCode.apply(null, gridRef.current)
      localStorage.setItem(`sid-powder-slot-${slot}`, (COLS < ROWS ? 'tall:' : '') + btoa(bin))
      setFlash(`Saved to slot ${slot}`)
      setTimeout(() => setFlash(''), 1500)
      sfx.coin()
    } catch { setFlash('Save failed'); setTimeout(() => setFlash(''), 1500) }
  }
  const loadCanvas = (slot = 1) => {
    const raw = localStorage.getItem(`sid-powder-slot-${slot}`)
    if (!raw) { setFlash(`Slot ${slot} empty`); setTimeout(() => setFlash(''), 1500); return }
    try {
      const bin = atob(raw.replace('tall:', ''))
      shape(raw.startsWith('tall:'))
      touchedRef.current = true
      const g = gridRef.current
      for (let i = 0; i < SIZE; i++) g[i] = bin.charCodeAt(i) || 0
      setFlash(`Loaded slot ${slot}`)
      setTimeout(() => setFlash(''), 1500)
      sfx.pop()
    } catch { setFlash('Load failed'); setTimeout(() => setFlash(''), 1500) }
  }

  const SIZES = [1, 2, 4, 8, 12]
  const materials = (
    <ToolList
      label="Materials" cols={5} pairs
      items={[
        ...palette.map((m) => ({ id: m.id, name: m.name, art: <span className="pw-swatch" style={{ '--c': `rgb(${m.base})` }} />, on: material === m.id, onPick: () => setMaterial(m.id) })),
        { id: 'eraser', name: 'Eraser', art: <span className="pw-swatch" data-none />, on: material === EMPTY, onPick: () => setMaterial(EMPTY) },
        ...(wide ? [{ id: 'clear', name: 'Clear all', art: <Trash2 size={20} aria-hidden="true" />, onPick: clearAll }] : []),
        ...(wide ? [] : [{ id: 'brush', name: `Brush ${brush}`, hint: 'Size of the brush', art: <span className="pw-brush"><i style={{ width: 4 + brush * 1.6, height: 4 + brush * 1.6 }} /></span>, onPick: () => setBrush(SIZES.find((n) => n > brush) ?? SIZES[0]) }]),
      ]}
    />
  )
  const pictures = (
    <>
      <div className="game-tools" style={{ '--cols': 2 }}>
        {[1, 2].map((n) => (
          <Fragment key={n}>
            <Button onClick={() => saveCanvas(n)}>Save {n}</Button>
            <Button onClick={() => loadCanvas(n)}>Load {n}</Button>
          </Fragment>
        ))}
      </div>
      {!wide && <div className="game-tools" style={{ '--cols': 1 }}><Button variant="danger" onClick={clearAll}>Clear all</Button></div>}
    </>
  )

  return (
    <GameShell
      title="Powder Game"
      goal="Pour sand, water and fire, and see what they do to each other."
      category="Sim"
      score={material === EMPTY ? 'Eraser' : MAT_BY_ID[material].name}
      best={`${cfg.simSpeed}×`}
      scoreLabel="Material"
      bestLabel="Sim speed"
      trackBest={false}
      pausedCover={false}
      status={running ? 'playing' : 'paused'}
      soundOn={soundOn}
      onSoundToggle={toggleSound}
      onPause={() => setRunning(r => !r)}
      onRestart={restart}
      onModeRestart={() => {
        // Presets apply live — keep the drawing, but not a material the palette no longer has.
        if (!palette.some((m) => m.id === material) && material !== EMPTY) setMaterial(SAND)
      }}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      controls={[
        { key: 'L-click', label: 'Paint material' },
        { key: 'R-click', label: 'Erase' },
        { key: 'Drag',    label: 'Continuous paint' },
        { key: 'Space',   label: 'Pause (you can keep painting)' },
      ]}
      footer={wide ? (
        <div className="tool-group pw-tools">
          {materials}
          <div className="tool-slider">
            <div><span>Brush</span><b>{brush}</b></div>
            <Slider min={1} max={12} value={brush} onChange={setBrush} accent="amber" ariaLabelForHandle="Size of the brush" />
          </div>
          {pictures}
        </div>
      ) : <div className="tool-group">{pictures}</div>}
    >
      <div className="stage-col tool-stage">
        <div className="stage-board">
          <canvas
            ref={canvasRef}
            aria-label="The box of sand"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onPointerLeave={onUp}
            style={{ ...(tall ? fitBoard(100, 160) : fitBoard(160, 100)), cursor: 'crosshair', touchAction: 'none' }}
          />
          {flash && <p className="board-note" role="status">{flash}</p>}
        </div>
        {!wide && <div className="tool-dock">{materials}</div>}
      </div>
    </GameShell>
  )
}
