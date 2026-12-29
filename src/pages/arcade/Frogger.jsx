// Frogger — cross a 5-lane road (cars, trucks) and a 5-lane river
// (logs, turtles that sink). Reach one of five home slots to score.
// Timer per life, bonus for filling all 5 homes, escalating levels.
//
// Controls:
//   • ← → ↑ ↓ / WASD    — hop
//   • Tap or click        — hop toward that point (anywhere on the stage)
//   • Arrow pad           — on touch screens
//   • Space               — pause (shell)
//
// Rendering: everything is seen from above. The frog stretches when it
// hops, cars and trucks have windows and lights, logs have bark, turtles
// paddle and fade before they dive.

import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import GameShell from '../../components/arcade/GameShell'
import TouchPad from '../../components/arcade/TouchPad'
import { backdrop, boardFont, glow, say, seeded, stamps } from '../../components/arcade/canvasArt'
import { fitBoard } from '../../components/arcade/fitBoard'
import sharpCanvas from '../../components/arcade/sharpCanvas'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { getSfx } from '../../components/arcade/sfx'

const RULES = [
  { heading: 'Goal', body: 'Hop the frog from the bottom safe strip up to one of five home slots at the top of the screen. Fill all five slots to clear the level and roll over to a faster one.' },
  { heading: 'Controls', body: 'Arrow keys or WASD hop one cell in that direction. On touch, use the arrows under the board, or tap in front of, behind or beside the frog and it hops that way. Space pauses. Each hop counts — you cannot cancel one mid-air.' },
  { heading: 'Road (rows 8–12)', body: 'Five lanes of cars and trucks. Getting clipped kills you. Trucks are 2-wide and slower, cars are 1-wide and faster. Alternating lanes travel left and right.' },
  { heading: 'River (rows 2–6)', body: 'Water is death — you must ride logs or turtles across. Turtles blink for a moment, then dive: step off before they disappear or you drown.' },
  { heading: 'Scoring', body: 'Each hop forward onto a new row = 10 pts. Reaching a home slot = 100 pts + 10 for every second left on the timer. Filling all 5 homes = 1,000 pts on top.' },
  { heading: 'Timer & lives', body: 'Each attempt is on a countdown timer. Running it out costs a life. You start with 3 lives (4 on Easy); zero ends the game. Reaching a home resets the timer for the next attempt.' },
  { heading: 'Difficulty', body: 'Easy slows traffic and river, gives 90 s per frog and 4 lives. Hard has more traffic at 60% more speed, a 40% faster river and 40 s per frog. Custom exposes car density, car speed, river speed and timer length.' },
]

const DIFFICULTIES = {
  Easy:   { carSpeed: 0.7, carDensity: 0.7, riverSpeed: 0.8, timer: 90, lives: 4 },
  Medium: { carSpeed: 1.0, carDensity: 1.0, riverSpeed: 1.0, timer: 60 },
  Hard:   { carSpeed: 1.6, carDensity: 1.4, riverSpeed: 1.4, timer: 40 },
}

const CUSTOM_SCHEMA = {
  carSpeed:   { label: 'Car speed',   min: 0.4, max: 2.5, step: 0.1, default: 1.0 },
  carDensity: { label: 'Car density', min: 0.4, max: 2.0, step: 0.1, default: 1.0 },
  riverSpeed: { label: 'River speed', min: 0.4, max: 2.0, step: 0.1, default: 1.0 },
  timer:      { label: 'Timer (s)',   min: 20,  max: 120, step: 5,   default: 60 },
}

const W = 640
const H = 640
const CELL = 40 // 16 × 16 grid
const COLS = W / CELL   // 16
const ROWS = H / CELL   // 16

// Row types top→bottom on a 16-tall grid:
// 0     : score/homes strip
// 1     : home lane (5 slots)
// 2-6   : river (5 lanes)
// 7     : median (grass)
// 8-12  : road (5 lanes)
// 13-15 : start / bottom safe strip

const HOME_SLOT_X = [1, 4, 7, 10, 13] // column offsets for 5 homes across cols 1..14
const HOPS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }

const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }
const upDown = (g, y, h, ...colors) => {
  const l = g.createLinearGradient(0, y, 0, y + h)
  colors.forEach((c, i) => l.addColorStop(i / (colors.length - 1), c))
  return l
}

// The park, the road and the river, seen from above.
const park = backdrop((g) => {
  const next = seeded(19)
  const grass = (row, rows, light, dark) => {
    const y = row * CELL, h = rows * CELL
    g.fillStyle = upDown(g, y, h, light, dark)
    g.fillRect(0, y, W, h)
    for (let i = rows * 46; i > 0; i--) {
      const x = next() * W, gy = y + 5 + next() * (h - 8)
      g.strokeStyle = next() > 0.5 ? 'rgba(190,242,140,0.22)' : 'rgba(0,30,12,0.28)'
      g.lineWidth = 1.2
      g.beginPath(); g.moveTo(x - 2, gy); g.lineTo(x - 3, gy - 4); g.moveTo(x, gy); g.lineTo(x, gy - 5); g.moveTo(x + 2, gy); g.lineTo(x + 3.4, gy - 4); g.stroke()
    }
  }
  const flower = (x, y, color) => {
    g.fillStyle = color
    for (let i = 0; i < 5; i++) dot(g, x + Math.cos(i * 1.257) * 2.7, y + Math.sin(i * 1.257) * 2.7, 1.9)
    g.fillStyle = '#fde047'; dot(g, x, y, 1.5)
  }
  const bush = (x, y, r) => {
    g.fillStyle = 'rgba(0,20,10,0.35)'; dot(g, x + 2, y + 4, r)
    for (const [dx, dy, k, c] of [[0, 0, 1, '#14663a'], [-0.35, -0.2, 0.62, '#1f8248'], [0.38, -0.05, 0.55, '#1b7541'], [-0.1, -0.42, 0.42, '#35a35f']]) { g.fillStyle = c; dot(g, x + dx * r, y + dy * r, r * k) }
  }

  // Far bank: hedge, and five coves in it. The strip above holds the clock.
  grass(0, 2, '#0c2a1c', '#14532d')
  for (let x = 6; x < W + 20; x += 17) bush(x, 40 + next() * 5, 12 + next() * 5)
  g.fillStyle = upDown(g, 0, 36, 'rgba(6,18,14,0.96)', 'rgba(6,18,14,0.8)')
  g.fillRect(0, 0, W, 34)

  // River.
  g.fillStyle = upDown(g, 2 * CELL, 5 * CELL, '#0e5a86', '#0b4a78', '#0a3a66')
  g.fillRect(0, 2 * CELL, W, 5 * CELL)
  for (const c of HOME_SLOT_X) {
    const x = c * CELL
    g.fillStyle = '#c8a56a'
    box(g, x - 3, CELL - 1, CELL + 6, CELL + 4, [17, 17, 0, 0]); g.fill()
    g.fillStyle = upDown(g, CELL, CELL, '#0a4168', '#0e5a86')
    box(g, x, CELL + 2, CELL, CELL, [14, 14, 0, 0]); g.fill()
    g.fillStyle = '#2f9e57'
    g.beginPath(); g.moveTo(x + 20, CELL + 22); g.arc(x + 20, CELL + 22, 14, -0.9, Math.PI * 2 - 1.5); g.fill()
    g.strokeStyle = 'rgba(190,242,170,0.45)'; g.lineWidth = 1
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(x + 20, CELL + 22); g.lineTo(x + 20 + Math.cos(i * 0.85) * 12, CELL + 22 + Math.sin(i * 0.85) * 12); g.stroke() }
  }
  g.fillStyle = 'rgba(0,14,34,0.28)'
  g.fillRect(0, 2 * CELL, W, 5)
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(150,215,255,${0.04 + next() * 0.07})`
    box(g, next() * W, 2 * CELL + 6 + next() * (5 * CELL - 14), 20 + next() * 46, 2.4, 1.2); g.fill()
  }

  // Middle strip with a beach on the river side.
  grass(7, 1, '#1d7a3f', '#176434')
  g.fillStyle = upDown(g, 7 * CELL - 3, 11, '#d6b67c', '#a98a55')
  g.fillRect(0, 7 * CELL - 3, W, 9)
  for (let i = 0; i < 12; i++) flower(18 + i * 54 + next() * 18, 7 * CELL + 18 + next() * 12, ['#fda4af', '#ffffff', '#c4b5fd'][i % 3])

  // Road.
  g.fillStyle = upDown(g, 8 * CELL, 5 * CELL, '#363b47', '#2b2f3a')
  g.fillRect(0, 8 * CELL, W, 5 * CELL)
  for (let i = 0; i < 700; i++) { g.fillStyle = next() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.14)'; g.fillRect(next() * W, 8 * CELL + next() * 5 * CELL, 1.6, 1.6) }
  g.fillStyle = '#e8c15a'
  g.fillRect(0, 8 * CELL + 3, W, 2); g.fillRect(0, 13 * CELL - 5, W, 2)
  g.fillStyle = 'rgba(255,255,255,0.62)'
  for (let r = 9; r < 13; r++) for (let x = 8; x < W; x += 40) g.fillRect(x, r * CELL - 1, 20, 2)
  for (const y of [8 * CELL - 5, 13 * CELL - 1]) {
    for (let x = 0; x < W; x += 32) { g.fillStyle = upDown(g, y, 6, '#c9ced8', '#8a919f'); g.fillRect(x, y, 31, 6) }
  }

  // Start: lawn, path and flowers.
  grass(13, 3, '#1c7a3e', '#115030')
  g.fillStyle = 'rgba(0,20,10,0.3)'
  g.fillRect(0, 13 * CELL + 5, W, 4)
  g.fillStyle = '#b99a68'
  box(g, W / 2 - 62, 13 * CELL + 5, 84, 3 * CELL, [6, 6, 0, 0]); g.fill()
  for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? 'rgba(255,240,205,0.3)' : 'rgba(80,55,20,0.22)'; box(g, W / 2 - 58 + next() * 66, 13 * CELL + 10 + next() * 100, 9 + next() * 5, 6, 3); g.fill() }
  for (const [x, y, r] of [[28, 602, 26], [70, 624, 20], [612, 606, 28], [566, 626, 18], [150, 628, 14], [486, 630, 13]]) bush(x, y, r)
  for (let i = 0; i < 16; i++) { const x = next() * W; if (Math.abs(x - W / 2 + 20) > 60) flower(x, 13 * CELL + 20 + next() * 76, ['#fda4af', '#ffffff', '#fdba74', '#c4b5fd'][i % 4]) }
})

// Everything that moves is painted once, driving or swimming to the right.
const CARS = [['#fb923c', '#c2410c'], ['#f43f5e', '#9f1239'], ['#38bdf8', '#0369a1'], ['#facc15', '#a16207']]
const lamps = (g, x, top, bottom, color) => { g.fillStyle = color; box(g, x, top, 3, 5, 1.4); g.fill(); box(g, x, bottom - 5, 3, 5, 1.4); g.fill() }
const paintCar = ([light, dark]) => (g) => {
  g.fillStyle = 'rgba(0,0,0,0.35)'; box(g, 2, 10, 37, 26, 8); g.fill()
  g.fillStyle = '#10131b'
  for (const x of [6, 26]) { box(g, x, 5, 8, 30, 2.4); g.fill() }
  g.fillStyle = upDown(g, 7, 26, light, light, dark); box(g, 1, 7, 38, 26, 8); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.35)'; box(g, 5, 8.4, 30, 2.2, 1); g.fill()
  g.fillStyle = '#0f2338'; box(g, 9, 10, 20, 20, 5); g.fill()
  g.fillStyle = '#9fdcff'; g.beginPath(); g.moveTo(24, 11); g.quadraticCurveTo(29.5, 20, 24, 29); g.lineTo(28, 29); g.quadraticCurveTo(33, 20, 28, 11); g.fill()
  g.fillStyle = upDown(g, 11, 18, light, dark); box(g, 13, 12, 10, 16, 3.5); g.fill()
  lamps(g, 36, 9, 31, '#fff7c9'); lamps(g, 1, 9, 31, '#ff8080')
}
const paintTruck = (g) => {
  g.fillStyle = 'rgba(0,0,0,0.35)'; box(g, 3, 9, 76, 29, 5); g.fill()
  g.fillStyle = '#10131b'
  for (const x of [6, 17, 60]) { box(g, x, 3, 9, 34, 2.4); g.fill() }
  g.fillStyle = upDown(g, 5, 30, '#fffdf4', '#f3e6c4', '#c9b27c'); box(g, 1, 5, 51, 30, 3); g.fill()
  g.fillStyle = 'rgba(120,90,40,0.35)'
  for (let x = 9; x < 50; x += 8) g.fillRect(x, 6, 1.2, 28)
  g.fillStyle = '#e11d48'; g.fillRect(1, 17.5, 51, 5)
  g.fillStyle = '#3a3f4c'; g.fillRect(52, 14, 4, 12)
  g.fillStyle = upDown(g, 6, 28, '#fb7185', '#e11d48', '#9f1239'); box(g, 55, 6, 24, 28, 6); g.fill()
  g.fillStyle = '#9fdcff'; box(g, 68, 9, 6, 22, 2.4); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.35)'; box(g, 58, 7.4, 17, 2.2, 1); g.fill()
  lamps(g, 76.5, 8, 32, '#fff7c9'); lamps(g, 0.5, 7, 33, '#ff8080')
}
const paintLog = (w) => (g) => {
  const next = seeded(w)
  g.fillStyle = 'rgba(0,18,40,0.35)'; box(g, 2, 9, w - 3, 28, 13); g.fill()
  g.fillStyle = upDown(g, 6, 28, '#c98b4b', '#9a5f2a', '#5b3413'); box(g, 0, 6, w, 28, 13); g.fill()
  g.save(); box(g, 0, 6, w, 28, 13); g.clip()
  g.lineWidth = 1.5
  for (let i = 0; i < w / 5; i++) {
    const x = next() * w, y = 10 + next() * 21
    g.strokeStyle = next() > 0.45 ? 'rgba(60,30,8,0.5)' : 'rgba(255,215,160,0.28)'
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 9, y + (next() - 0.5) * 3, x + 14 + next() * 14, y); g.stroke()
  }
  g.fillStyle = 'rgba(88,160,70,0.55)'
  for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(24 + next() * (w - 56), 8, 9, 3.4, 0, 0, Math.PI * 2); g.fill() }
  g.restore()
  g.fillStyle = '#e2b27a'; g.beginPath(); g.ellipse(w - 7, 20, 6, 12.6, 0, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#8f5a29'; g.lineWidth = 1.2
  for (const k of [0.95, 0.62, 0.28]) { g.beginPath(); g.ellipse(w - 7, 20, 6 * k, 12.6 * k, 0, 0, Math.PI * 2); g.stroke() }
}
const paintTurtle = (stroke) => (g) => {
  g.translate(CELL / 2, CELL / 2)
  g.fillStyle = 'rgba(0,18,40,0.32)'; g.beginPath(); g.ellipse(1, 4, 16, 14, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#58b368'
  for (const [x, y, a] of [[8, -12, -0.7], [8, 12, 0.7], [-9, -11, 0.7], [-9, 11, -0.7]]) {
    g.save(); g.translate(x, y); g.rotate(a + (stroke ? 0.4 : -0.1) * Math.sign(a)); g.beginPath(); g.ellipse(0, 0, 7, 3.6, 0, 0, Math.PI * 2); g.fill(); g.restore()
  }
  g.beginPath(); g.ellipse(16.4, 0, 5, 4.2, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#0b1f16'; dot(g, 18, -2, 1); dot(g, 18, 2, 1)
  const shell = g.createRadialGradient(-3, -5, 1, 0, 0, 14)
  shell.addColorStop(0, '#e2a955'); shell.addColorStop(0.6, '#a8652b'); shell.addColorStop(1, '#5c3312')
  g.fillStyle = shell; g.beginPath(); g.ellipse(0, 0, 13.6, 12.2, 0, 0, Math.PI * 2); g.fill()
  g.strokeStyle = 'rgba(60,28,6,0.7)'; g.lineWidth = 1.2
  g.beginPath()
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, x = Math.cos(a) * 6, y = Math.sin(a) * 5.4
    if (i) g.lineTo(x, y); else g.moveTo(x, y)
  }
  g.closePath()
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.moveTo(Math.cos(a) * 6, Math.sin(a) * 5.4); g.lineTo(Math.cos(a) * 13, Math.sin(a) * 11.6) }
  g.stroke()
}
// Looks to the right. `air` runs 0..1 through a hop: the legs stretch out.
const paintFrog = (g, air) => {
  const far = 6 + air * 9
  g.lineCap = 'round'; g.lineJoin = 'round'
  g.strokeStyle = '#2b8a3a'; g.lineWidth = 5
  for (const side of [-1, 1]) {
    g.beginPath(); g.moveTo(-5, side * 7); g.lineTo(-6 - far * 0.7, side * (13 - air * 3)); g.lineTo(-2 - far, side * (15 - air * 5)); g.stroke()
    g.beginPath(); g.moveTo(5, side * 7); g.lineTo(8 + air * 5, side * (13 - air * 4)); g.stroke()
  }
  g.fillStyle = '#a7e36b'
  for (const side of [-1, 1]) { dot(g, -3 - far, side * (15 - air * 5), 3); dot(g, 9 + air * 5, side * (13.4 - air * 4), 2.6) }
  const skin = g.createRadialGradient(-2, -4, 1, 0, 0, 16)
  skin.addColorStop(0, '#c5f58a'); skin.addColorStop(0.55, '#5fc24a'); skin.addColorStop(1, '#237a35')
  g.fillStyle = skin
  g.beginPath(); g.ellipse(0, 0, 13.5, 10.4, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = 'rgba(20,90,40,0.55)'
  dot(g, -6, -3, 2.2); dot(g, -5, 4, 2.6); dot(g, -0.5, 0.6, 1.7)
  for (const side of [-1, 1]) {
    g.fillStyle = '#8bdc5e'; dot(g, 8, side * 6.2, 4.4)
    g.fillStyle = '#ffffff'; dot(g, 8.8, side * 6.6, 3)
    g.fillStyle = '#0b1f16'; dot(g, 9.8, side * 6.8, 1.6)
  }
}

export default function Frogger() {
  const canvasRef = useRef(null)
  const areaRef = useRef(null)
  const sfx = useRef(getSfx()).current

  const [score, setScore] = useState(0)
  const [level, setLevel] = useState(1)
  const [status, setStatus] = useState('playing')
  const [soundOn, setSoundOn] = useState(true)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('frogger'))
  const [customValues, setCustomValues] = useState(() => savedCustom('frogger', CUSTOM_SCHEMA))
  const cfg = useMemo(
    () => difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty] || DIFFICULTIES.Medium,
    [difficulty, customValues],
  )
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])
  const [lives, setLives] = useState(() => cfg.lives || 3)

  const stateRef = useRef({
    frog: { x: (COLS - 1) / 2 * CELL + CELL / 2, y: (ROWS - 2) * CELL + CELL / 2, dir: -Math.PI / 2, jumpT: 0, onCarrier: null, ridingVx: 0, furthest: ROWS - 2 },
    lanes: [], // array of { row, kind: 'car'|'truck'|'log'|'turtle', dir: -1|1, speed, spacing, offset, items: [{x, phase?}] }
    homes: HOME_SLOT_X.map(() => false),
    timer: 60,
    particles: [],
    popups: [],
    shake: 0,
    reduced: false,
    animT: 0,
    diedT: 0,
    keys: {},
  })

  useEffect(() => { sfx.setEnabled(soundOn) }, [soundOn, sfx])

  const buildLanes = useCallback((lv) => {
    const lanes = []
    const carMul = (cfgRef.current.carSpeed || 1) * (1 + (lv - 1) * 0.12)
    const riverMul = (cfgRef.current.riverSpeed || 1) * (1 + (lv - 1) * 0.12)
    const density = cfgRef.current.carDensity || 1
    // Road lanes rows 8-12.
    const roadCfg = [
      { row: 8,  kind: 'truck', dir:  1, speed: 0.8 * carMul, spacing: 5.5 / density, w: 2 },
      { row: 9,  kind: 'car',   dir: -1, speed: 1.4 * carMul, spacing: 4   / density, w: 1 },
      { row: 10, kind: 'car',   dir:  1, speed: 1.9 * carMul, spacing: 4.5 / density, w: 1 },
      { row: 11, kind: 'truck', dir: -1, speed: 1.0 * carMul, spacing: 6   / density, w: 2 },
      { row: 12, kind: 'car',   dir:  1, speed: 2.2 * carMul, spacing: 3.5 / density, w: 1 },
    ]
    // River lanes rows 2-6.
    const riverCfg = [
      { row: 2, kind: 'log',    dir: -1, speed: 1.0 * riverMul, spacing: 5, w: 3 },
      { row: 3, kind: 'turtle', dir:  1, speed: 0.9 * riverMul, spacing: 3.4, w: 1 },
      { row: 4, kind: 'log',    dir:  1, speed: 1.4 * riverMul, spacing: 5.5, w: 4 },
      { row: 5, kind: 'turtle', dir: -1, speed: 1.0 * riverMul, spacing: 3, w: 1 },
      { row: 6, kind: 'log',    dir: -1, speed: 1.2 * riverMul, spacing: 4.5, w: 3 },
    ]
    for (const c of [...roadCfg, ...riverCfg]) {
      const items = []
      const gap = c.spacing * CELL
      const count = Math.ceil(W / gap) + 2
      // Spread over the whole width: lanes used to start off screen, so every level began empty.
      const shift = Math.random() * gap
      for (let i = 0; i < count; i++) {
        items.push({
          x: c.dir === 1 ? W - shift - i * gap : shift + i * gap,
          w: c.w * CELL,
          phase: Math.random() * Math.PI * 2,
        })
      }
      lanes.push({ ...c, items })
    }
    stateRef.current.lanes = lanes
  }, [])

  const resetFrog = useCallback(() => {
    stateRef.current.frog = {
      x: (COLS - 1) / 2 * CELL + CELL / 2,
      y: (ROWS - 2) * CELL + CELL / 2,
      dir: -Math.PI / 2, jumpT: 0, onCarrier: null, ridingVx: 0, furthest: ROWS - 2,
    }
    stateRef.current.timer = cfgRef.current.timer || 60
  }, [])

  const reset = useCallback(() => {
    setScore(0); setLives(cfgRef.current.lives || 3); setLevel(1); setStatus('playing')
    stateRef.current.homes = HOME_SLOT_X.map(() => false)
    buildLanes(1)
    resetFrog()
  }, [buildLanes, resetFrog])

  useEffect(() => { buildLanes(1); resetFrog() }, [buildLanes, resetFrog])

  const live = useRef(true)
  live.current = status === 'playing' // a paused frog stays where it is
  const hop = useCallback((dx, dy) => {
    const s = stateRef.current
    if (!live.current || s.frog.jumpT > 0 || s.diedT > 0) return
    const nx = s.frog.x + dx * CELL
    const ny = s.frog.y + dy * CELL
    if (nx < CELL / 2 || nx > W - CELL / 2) return
    if (ny < CELL / 2 || ny > H - CELL / 2) return
    s.frog.x = nx; s.frog.y = ny
    s.frog.dir = dx === 1 ? 0 : dx === -1 ? Math.PI : dy === -1 ? -Math.PI / 2 : Math.PI / 2
    s.frog.jumpT = 8
    s.frog.onCarrier = null
    sfx.jump()
    // Score for forward.
    // Only new ground pays, so hopping back and forth earns nothing.
    const row = Math.floor(ny / CELL)
    if (row < s.frog.furthest) { s.frog.furthest = row; setScore((v) => v + 10) }
  }, [sfx])

  // Keyboard.
  useEffect(() => {
    const kd = (e) => {
      if (e.key === 'ArrowUp'    || e.key === 'w' || e.key === 'W') { hop(0, -1); e.preventDefault() }
      if (e.key === 'ArrowDown'  || e.key === 's' || e.key === 'S') { hop(0,  1); e.preventDefault() }
      if (e.key === 'ArrowLeft'  || e.key === 'a' || e.key === 'A') { hop(-1, 0); e.preventDefault() }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { hop( 1, 0); e.preventDefault() }
    }
    window.addEventListener('keydown', kd)
    return () => window.removeEventListener('keydown', kd)
  }, [hop])

  useEffect(() => sharpCanvas(canvasRef.current, W, H), [])

  // A tap or a click anywhere on the stage, also beside the board.
  useEffect(() => {
    const area = areaRef.current
    const tap = (e) => {
      const rect = canvasRef.current.getBoundingClientRect()
      const x = (e.clientX - rect.left) / rect.width * W
      const y = (e.clientY - rect.top) / rect.height * H
      const dx = x - stateRef.current.frog.x
      const dy = y - stateRef.current.frog.y
      if (Math.abs(dx) > Math.abs(dy)) hop(Math.sign(dx), 0)
      else hop(0, Math.sign(dy))
    }
    area.addEventListener('pointerdown', tap)
    return () => area.removeEventListener('pointerdown', tap)
  }, [hop])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const stamp = stamps()
    let raf = 0
    let last = performance.now()
    stateRef.current.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const spawnParticles = (x, y, color, n = 20, spd = 3) => {
      const s = stateRef.current
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2
        const v = 0.5 + Math.random() * spd
        s.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: 0.02 + Math.random() * 0.03, size: 1 + Math.random() * 2, color })
      }
    }
    const shake = (v) => {
      if (stateRef.current.reduced) return
      stateRef.current.shake = Math.min(20, stateRef.current.shake + v)
    }
    const popup = (x, y, text, color) => stateRef.current.popups.push({ x, y, t: 1, text, color: color || '#fef3c7' })

    const die = (reason) => {
      const s = stateRef.current
      if (s.diedT > 0) return
      s.diedT = 60
      s.wet = reason === 'water'
      spawnParticles(s.frog.x, s.frog.y, reason === 'water' ? '#38bdf8' : '#f43f5e', 30, 3)
      shake(6)
      sfx.death()
    }

    const tick = (now) => {
      let dt = (now - last) / 16.666; last = now
      if (dt > 3) dt = 3
      const s = stateRef.current

      if (status === 'playing') {
        s.animT += dt

        // Lanes update.
        for (const lane of s.lanes) {
          const dxTot = lane.dir * lane.speed * dt
          for (const it of lane.items) {
            it.x += dxTot
            if (it.phase !== undefined) it.phase += 0.06 * dt
            // Wrap.
            if (lane.dir > 0 && it.x > W + it.w) it.x -= (lane.items.length * lane.spacing * CELL)
            if (lane.dir < 0 && it.x + it.w < 0) it.x += (lane.items.length * lane.spacing * CELL)
          }
        }

        if (s.frog.jumpT > 0) s.frog.jumpT -= dt
        if (s.diedT > 0) {
          s.diedT -= dt
          if (s.diedT <= 0) {
            setLives((v) => {
              const nl = v - 1
              if (nl <= 0) setStatus('over')
              else resetFrog()
              return nl
            })
          }
        }

        // Collision + carrier detection.
        if (s.diedT <= 0) {
          const row = Math.floor(s.frog.y / CELL)
          const lane = s.lanes.find((l) => l.row === row)
          const inRiver = row >= 2 && row <= 6
          const inRoad  = row >= 8 && row <= 12
          const homeRow = row === 1

          s.frog.onCarrier = null
          s.frog.ridingVx = 0
          if (lane) {
            for (const it of lane.items) {
              if (lane.kind === 'turtle') {
                // Draw as 3 turtle heads horizontally. Sink when phase in a specific window.
                const heads = 3
                for (let h = 0; h < heads; h++) {
                  const hx = it.x + h * CELL
                  const sinking = Math.sin(it.phase - h * 0.5) < -0.7
                  if (!sinking && Math.abs(s.frog.x - (hx + CELL / 2)) < CELL / 2 && s.frog.jumpT <= 0) {
                    s.frog.onCarrier = { x: hx, w: CELL }
                    s.frog.ridingVx = lane.dir * lane.speed
                  }
                }
              } else {
                const rx = it.x
                const rw = it.w
                const overlap = s.frog.x > rx && s.frog.x < rx + rw
                if (overlap) {
                  if (lane.kind === 'log') {
                    s.frog.onCarrier = { x: rx, w: rw }
                    s.frog.ridingVx = lane.dir * lane.speed
                  } else if (inRoad) {
                    die('hit')
                    break
                  }
                }
              }
            }
          }
          if (inRiver && !s.frog.onCarrier && s.frog.jumpT <= 0) {
            die('water')
          }
          if (s.frog.onCarrier) {
            s.frog.x += s.frog.ridingVx * dt
            if (s.frog.x < CELL / 2 || s.frog.x > W - CELL / 2) die('water')
          }

          // Home row.
          if (homeRow) {
            let landed = -1
            for (let i = 0; i < HOME_SLOT_X.length; i++) {
              const sx = HOME_SLOT_X[i] * CELL + CELL / 2
              if (Math.abs(s.frog.x - sx) < CELL / 2 - 4 && !s.homes[i]) {
                landed = i; break
              }
            }
            if (landed >= 0) {
              s.homes[landed] = true
              const bonus = 100 + Math.floor(s.timer) * 10
              setScore((v) => v + bonus)
              popup(HOME_SLOT_X[landed] * CELL + CELL / 2, CELL + 20, `+${bonus}`, '#a3e635')
              sfx.win()
              spawnParticles(HOME_SLOT_X[landed] * CELL + CELL / 2, CELL + 20, '#4ade80', 24, 3)
              if (s.homes.every(Boolean)) {
                setScore((v) => v + 1000)
                popup(W / 2, H / 2, 'All homes +1000', '#fde68a')
                setLevel((l) => {
                  const nl = l + 1
                  buildLanes(nl)
                  return nl
                })
                s.homes = HOME_SLOT_X.map(() => false)
                sfx.win()
              }
              resetFrog()
            } else {
              // Landed on wall — dies.
              die('wall')
            }
          }
        }

        // Timer.
        s.timer -= dt / 60
        if (s.timer <= 0) die('time')

        s.particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.06 * dt; p.life -= p.decay * dt })
        s.particles = s.particles.filter((p) => p.life > 0)
        s.popups.forEach((p) => { p.y -= 0.6 * dt; p.t -= 0.014 * dt })
        s.popups = s.popups.filter((p) => p.t > 0)
        s.shake *= Math.pow(0.86, dt)
      }

      // ─── render ───
      park(ctx, W, H)

      const shakeX = s.shake ? (Math.random() - 0.5) * s.shake : 0
      const shakeY = s.shake ? (Math.random() - 0.5) * s.shake : 0
      ctx.save()
      ctx.translate(shakeX, shakeY)

      // The current: light streaks drifting with each lane of the river.
      ctx.fillStyle = 'rgba(200,238,255,0.22)'
      for (const lane of s.lanes) {
        if (lane.row > 6) continue
        for (let i = 0; i < 6; i++) {
          const long = 26 + (i * 13) % 22, span = W + 80
          const x = ((i * 131 + lane.row * 57 + s.animT * lane.speed * lane.dir * 0.8) % span + span) % span - 60
          ctx.fillRect(x, lane.row * CELL + 7 + (i * 11) % 27, long, 1.6)
        }
      }

      // Frogs that made it home.
      s.homes.forEach((home, i) => {
        if (!home) return
        const x = HOME_SLOT_X[i] * CELL + CELL / 2, y = CELL + CELL / 2 + 2
        glow(ctx, x, y, 30, '#a3e635', 0.5)
        ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 2); paintFrog(ctx, 0); ctx.restore()
      })

      // Lane items.
      const put = (lane, key, x, w, paint) => {
        ctx.save()
        ctx.translate(lane.dir > 0 ? x : x + w, lane.row * CELL)
        ctx.scale(lane.dir, 1)
        stamp(ctx, key, 0, 0, w, CELL, paint)
        ctx.restore()
      }
      for (const lane of s.lanes) {
        lane.items.forEach((it, n) => {
          if (it.x > W + 4 || it.x + Math.max(it.w, 3 * CELL) < -4) return
          if (lane.kind === 'car') {
            const c = (n + lane.row) % CARS.length
            put(lane, `car${c}`, it.x, it.w, paintCar(CARS[c]))
          } else if (lane.kind === 'truck') {
            put(lane, 'truck', it.x, it.w, paintTruck)
          } else if (lane.kind === 'log') {
            put(lane, `log${it.w}`, it.x, it.w, paintLog(it.w))
          } else {
            // Three turtles in a row. They fade for a moment before they dive.
            for (let h = 0; h < 3; h++) {
              const depth = Math.sin(it.phase - h * 0.5)
              if (depth < -0.7) continue
              if (depth < -0.4) ctx.globalAlpha = 0.5
              const paddle = Math.floor(s.animT / 14 + h) % 2
              put(lane, `turtle${paddle}`, it.x + h * CELL, CELL, paintTurtle(paddle))
              ctx.globalAlpha = 1
            }
          }
        })
      }

      // Frog.
      if (s.diedT <= 0) {
        const air = s.frog.jumpT > 0 ? Math.sin((1 - s.frog.jumpT / 8) * Math.PI) : 0
        ctx.fillStyle = 'rgba(0,16,10,0.35)'
        ctx.beginPath(); ctx.ellipse(s.frog.x + 1, s.frog.y + 4 + air * 7, 14, 11, 0, 0, Math.PI * 2); ctx.fill()
        ctx.save()
        ctx.translate(s.frog.x, s.frog.y - air * 5)
        ctx.rotate(s.frog.dir)
        ctx.scale(1 + air * 0.18, 1 + air * 0.08)
        paintFrog(ctx, air)
        ctx.restore()
      } else {
        // Rings on the water, or a star where it was hit.
        const t = 1 - s.diedT / 60
        ctx.globalAlpha = 1 - t
        ctx.strokeStyle = s.wet ? '#bae6fd' : '#fecdd3'
        ctx.lineWidth = 2.6
        ctx.beginPath()
        if (s.wet) {
          for (const k of [8, 17, 26]) { ctx.moveTo(s.frog.x + k * (0.4 + t), s.frog.y); ctx.arc(s.frog.x, s.frog.y, k * (0.4 + t), 0, Math.PI * 2) }
        } else {
          for (let i = 0; i < 8; i++) {
            const a = i / 8 * Math.PI * 2
            ctx.moveTo(s.frog.x + Math.cos(a) * (6 + t * 8), s.frog.y + Math.sin(a) * (6 + t * 8))
            ctx.lineTo(s.frog.x + Math.cos(a) * (12 + t * 20), s.frog.y + Math.sin(a) * (12 + t * 20))
          }
        }
        ctx.stroke()
        ctx.globalAlpha = 1
      }

      // Particles.
      for (const p of s.particles) {
        ctx.globalAlpha = Math.max(0, p.life)
        ctx.fillStyle = p.color
        ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size)
      }
      ctx.globalAlpha = 1

      // Popups.
      for (const pu of s.popups) {
        ctx.globalAlpha = Math.max(0, pu.t)
        say(ctx, pu.text, pu.x, pu.y, pu.color, 17)
      }
      ctx.globalAlpha = 1

      // The clock of this frog, over the hedge.
      const left = Math.max(0, s.timer), long = W - 146
      ctx.font = boardFont(ctx, 16, 600)
      ctx.textBaseline = 'middle'
      ctx.fillStyle = '#d3e8d8'
      ctx.textAlign = 'left'; ctx.fillText('Time', 14, 18)
      ctx.textAlign = 'right'; ctx.fillText(String(Math.ceil(left)), W - 14, 18)
      ctx.fillStyle = 'rgba(255,255,255,0.16)'
      box(ctx, 78, 11, long, 12, 6); ctx.fill()
      ctx.fillStyle = s.timer > 20 ? '#4ade80' : s.timer > 10 ? '#fbbf24' : '#fb7185'
      box(ctx, 78, 11, Math.max(12, long * Math.min(1, left / (cfgRef.current.timer || 60))), 12, 6); ctx.fill()

      ctx.restore()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [status, level, lives, buildLanes, resetFrog, sfx])

  return (
    <GameShell
      slug="frogger"
      title="Frogger"
      category="Arcade"
      score={score} level={level} status={status}
      extraStats={<div className="flex flex-col items-start"><span className="text-[10px] uppercase tracking-widest text-ink-1/40 font-mono">Lives</span><span className="font-poppins font-black tabular-nums text-lg sm:text-xl text-emerald-300">{lives}</span></div>}
      soundOn={soundOn} onSoundToggle={() => setSoundOn((v) => !v)}
      onRestart={reset}
      onPause={() => setStatus((v) => v === 'paused' ? 'playing' : (v === 'playing' ? 'paused' : v))}
      controls={[
        { key: '↑ ↓ ← →', label: 'Hop' },
        { key: 'Tap', label: 'Hop toward it' },
        { key: 'Space', label: 'Pause' },
      ]}
      mobile={<TouchPad dirs={['left', 'right', 'up', 'down']} onDir={(dir, down) => { if (down) hop(...HOPS[dir]) }} />}
      subtitle="Five road lanes, five river lanes, five homes. Turtles sink. Timer bar drains. Bonus for a full row of homes."
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      difficultyModes={['Easy', 'Medium', 'Hard', 'Custom']}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
    >
      <div ref={areaRef} className="stage-board touch-none">
        <canvas ref={canvasRef} style={fitBoard(W, H)} />
      </div>
    </GameShell>
  )
}
