// Pinball.jsx — classic pinball table, hand-rolled 2D impulse-based physics.
//
// Physics approach (all from scratch, zero deps):
//   - Ball is a point-mass with position, velocity, angular velocity.
//   - Gravity is a constant vertical impulse per frame.
//   - Collisions are impulse-response: on contact, compute normal, project
//     velocity onto normal, reflect with restitution, apply tangential friction.
//   - Flippers are rotational rigid bodies. Their rotational velocity gets
//     imparted to the ball via v += omega * cross(r) at the contact point.
//   - Bumpers are static circles with strong outward impulse on contact.
//   - Slingshots are the slanted faces of the two triangles over the flippers;
//     they fling the ball away harder than it came.
//   - Multiball at the score set by the difficulty, then twice more.
//   - Tilt: too many nudges within 4 s disable the flippers for 5 s.
//
// One loop runs for as long as the page is open. The score and the balls left
// live in stateRef and are copied to React when they change; the loop reads
// everything else through `live`.
//
// The table stands in an arcade hall that fills the stage. Hall and table do
// not change, so they are painted once each (view.stamp).
//
// Effects: screen shake 40 ms on bumper hits, sparks on collisions, chromatic
// aberration burst on multiball spawn, 7-seg font score digits.

import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import { fixedSteps } from '../../components/arcade/fixedSteps'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { drawGlow, pick } from '../../components/arcade/scenery'
import stageCanvas, { fillStage } from '../../components/arcade/stageCanvas'

const RULES = [
  { heading: 'Goal', body: 'Score as many points as possible before you lose all your balls. The score is shown in classic seven-segment digits: the table tells you when you beat your best.' },
  { heading: 'Controls', body: '← or A actuates the left flipper. → or D actuates the right flipper. Hold Space or ↓ to pull the plunger back, release to launch. P pauses. Nudge the table with N — but nudge too many times in 4 seconds and the machine tilts and locks your flippers for 5 seconds.' },
  { heading: 'Table elements', body: '• Bumpers (round): +100 pts and a hard kick.\n• Slingshots (triangles above the flippers): +25 pts and a hard fling off their slanted side.\n• Drop targets (three blue bars): +250 pts each. Drop all three for +1,000 and they come back up.' },
  { heading: 'Multiball', body: 'At 20,000 points (15,000 on Easy, 30,000 on Hard) two extra balls drop onto the table, and twice more further up. You only lose a ball when the last one on the table drains.' },
  { heading: 'Tilt', body: 'Small nudges are legal but they add up. Three within 4 seconds (five on Easy, a single one on Hard) light TILT, and your flippers go dead for 5 seconds.' },
  { heading: 'Physics', body: 'The ball bounces off whatever it hits by impulse: a moving flipper adds its own swing, the more the closer to its tip, bumpers and slingshots kick outward. A little air friction slows long shots.' },
  { heading: 'Difficulty', body: 'Easy gives 5 balls, 20% stronger flippers, and a very forgiving tilt threshold. Hard gives 2 balls, weaker flippers, and 1-nudge tilt. Custom exposes ball count, flipper power, tilt threshold and multiball score threshold.' },
]

const DIFFICULTIES = {
  Easy:   { ballCount: 5, flipperPower: 1.2, tiltThreshold: 5, multiballScore: 15000 },
  Medium: { ballCount: 3, flipperPower: 1.0, tiltThreshold: 3, multiballScore: 20000 },
  Hard:   { ballCount: 2, flipperPower: 0.8, tiltThreshold: 1, multiballScore: 30000 },
}

const CUSTOM_SCHEMA = {
  ballCount:      { label: 'Ball count',       min: 1,    max: 8,    step: 1,    default: 3 },
  flipperPower:   { label: 'Flipper power ×',  min: 0.5,  max: 2,    step: 0.1,  default: 1.0 },
  tiltThreshold:  { label: 'Tilt threshold',   min: 1,    max: 8,    step: 1,    default: 3 },
  multiballScore: { label: 'Multiball at',     min: 5000, max: 50000, step: 5000, default: 20000 },
}

const W = 420
const H = 680
const GRAVITY = 0.32
const BALL_R = 9
const AIR = 0.9985

const len = (x, y) => Math.hypot(x, y)
const norm = (x, y) => { const l = len(x, y) || 1; return [x / l, y / l] }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

const SEG_ON = {
  0: [1,1,1,1,1,1,0], 1: [0,1,1,0,0,0,0], 2: [1,1,0,1,1,0,1],
  3: [1,1,1,1,0,0,1], 4: [0,1,1,0,0,1,1], 5: [1,0,1,1,0,1,1],
  6: [1,0,1,1,1,1,1], 7: [1,1,1,0,0,0,0], 8: [1,1,1,1,1,1,1],
  9: [1,1,1,1,0,1,1],
}
const drawDigit = (ctx, x, y, w, h, d, color) => {
  const on = SEG_ON[d] || SEG_ON[0]
  const t = Math.max(2, h * 0.08)
  ctx.fillStyle = color
  const segs = [
    [x + t, y, w - 2 * t, t],
    [x + w - t, y + t, t, h / 2 - t],
    [x + w - t, y + h / 2, t, h / 2 - t],
    [x + t, y + h - t, w - 2 * t, t],
    [x, y + h / 2, t, h / 2 - t],
    [x, y + t, t, h / 2 - t],
    [x + t, y + h / 2 - t / 2, w - 2 * t, t],
  ]
  segs.forEach((s, i) => { ctx.globalAlpha = on[i] ? 1 : 0.08; ctx.fillRect(...s) })
  ctx.globalAlpha = 1
}
const drawScore = (ctx, score, x, y, dw = 12, dh = 22) => {
  const str = String(score).padStart(7, '0')
  for (let i = 0; i < str.length; i++) drawDigit(ctx, x + i * (dw + 3), y, dw, dh, +str[i], '#fbbf24')
}

const WALLS = [
  [20, 60, 20, 560], [W - 20, 60, W - 20, 560],
  [20, 60, 60, 30], [60, 30, 130, 15], [130, 15, W - 130, 15],
  [W - 130, 15, W - 60, 30], [W - 60, 30, W - 20, 60],
  [80, 460, 80, 520], [80, 520, 150, 500],
  [W - 80, 460, W - 80, 520], [W - 80, 520, W - 150, 500],
  // Inlanes end on the flipper pivots. They used to stop 30px lower, so any
  // ball down the side slipped under the flipper and drained.
  [20, 560, 126, 602], [W - 20, 560, W - 126, 602],
  [180, 200, 180, 240], [W - 180, 200, W - 180, 240],
  [50, 200, 80, 160], [80, 160, 130, 140], [130, 140, 180, 150],
  [W - 50, 200, W - 80, 160], [W - 80, 160, W - 130, 140], [W - 130, 140, W - 180, 150],
]
// The sides of the two triangles that face the table.
const SLINGS = [[80, 460, 150, 500], [W - 80, 460, W - 150, 500]]
// Where a new ball sits in the launch lane: above the outlane wall, so it
// can't roll away before the plunger is pulled.
const REST = { x: W - 40, y: 535 }
const MAX_PLUNGE = 27 // enough to clear the top arch at full charge
const BUMPERS = [[W / 2, 130, 22, 100], [W / 2 - 70, 200, 20, 100], [W / 2 + 70, 200, 20, 100]]
const TARGETS_INIT = [
  { x: W / 2 - 50, y: 280, w: 30, h: 8, points: 250, hit: false, cooldown: 0 },
  { x: W / 2 - 15, y: 280, w: 30, h: 8, points: 250, hit: false, cooldown: 0 },
  { x: W / 2 + 20, y: 280, w: 30, h: 8, points: 250, hit: false, cooldown: 0 },
]

const FLIPPER_LEN = 74
const LEFT_FLIP  = { x: 130, y: 610, len: FLIPPER_LEN, rest: 0.5,  active: -0.7 }
const RIGHT_FLIP = { x: W-130, y: 610, len: FLIPPER_LEN, rest: Math.PI - 0.5, active: Math.PI + 0.7 }

// The hall behind the table: other machines, out of focus.
function drawHall(g, view) {
  const back = g.createLinearGradient(0, view.top, 0, view.bottom)
  back.addColorStop(0, '#241433'); back.addColorStop(0.62, '#170e26'); back.addColorStop(0.63, '#1d1220'); back.addColorStop(1, '#0a0710')
  g.fillStyle = back
  g.fillRect(view.left, view.top, view.w, view.h)
  if (view.left > -40) return
  const floor = view.top + view.h * 0.63
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) {
    const x = W / 2 + side * (318 + i * 128), tall = 262, wide = 92
    const [hue, rgb] = [['#f59e0b', '245, 158, 11'], ['#38bdf8', '56, 189, 248'], ['#f43f5e', '244, 63, 94'], ['#a3e635', '163, 230, 53']][Math.floor(pick(i * 2 + (side > 0 ? 1 : 0)) * 4)]
    const top = floor + 34 - tall
    drawGlow(g, x, top + 80, 170, rgb, 0.2)
    drawGlow(g, x, floor + 60, 120, rgb, 0.12)
    g.fillStyle = '#0d0916'
    g.beginPath(); g.moveTo(x - wide / 2, floor + 34); g.lineTo(x - wide / 2, top + 14); g.lineTo(x - wide / 2 + 8, top); g.lineTo(x + wide / 2 - 8, top); g.lineTo(x + wide / 2, top + 14); g.lineTo(x + wide / 2, floor + 34); g.fill()
    g.globalAlpha = 0.5
    g.fillStyle = hue
    g.beginPath(); g.roundRect(x - 36, top + 9, 72, 18, 4); g.fill()
    g.globalAlpha = 0.24
    g.beginPath(); g.roundRect(x - 35, top + 42, 70, 62, 6); g.fill()
    g.globalAlpha = 0.16
    g.beginPath(); g.moveTo(x - 42, top + 128); g.lineTo(x + 42, top + 128); g.lineTo(x + 46, top + 144); g.lineTo(x - 46, top + 144); g.fill()
    g.globalAlpha = 1
  }
  // the table's own light on the floor and its shadow
  drawGlow(g, W / 2, H * 0.55, 460, '251, 146, 60', 0.18)
}

// Everything on the table that never moves.
function drawTable(g) {
  // cabinet
  const wood = g.createLinearGradient(-6, 0, W + 6, 0)
  wood.addColorStop(0, '#7c2d12'); wood.addColorStop(0.025, '#c2410c'); wood.addColorStop(0.05, '#431407'); wood.addColorStop(0.95, '#431407'); wood.addColorStop(0.975, '#c2410c'); wood.addColorStop(1, '#7c2d12')
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(-20, -10, W + 40, H + 20)
  g.fillStyle = wood; g.fillRect(-6, -10, W + 12, H + 20)

  // playfield, inside the outer rails
  g.save()
  g.beginPath()
  g.moveTo(20, H); g.lineTo(20, 60); g.lineTo(60, 30); g.lineTo(130, 15); g.lineTo(W - 130, 15); g.lineTo(W - 60, 30); g.lineTo(W - 20, 60); g.lineTo(W - 20, H)
  g.clip()
  const field = g.createLinearGradient(0, 0, 0, H)
  field.addColorStop(0, '#0f3057'); field.addColorStop(0.5, '#1c2a63'); field.addColorStop(1, '#0b1030')
  g.fillStyle = field; g.fillRect(0, 0, W, H)
  // a sun with rays, and a planet, printed on the wood
  g.save()
  g.translate(W / 2, 430)
  for (let i = 0; i < 24; i++) {
    g.rotate(Math.PI / 12)
    g.fillStyle = i % 2 ? 'rgba(56,189,248,0.07)' : 'rgba(253,224,71,0.075)'
    g.beginPath(); g.moveTo(0, 0); g.lineTo(420, -28); g.lineTo(420, 28); g.fill()
  }
  g.restore()
  drawGlow(g, W / 2, 430, 190, '251, 191, 36', 0.3)
  const sun = g.createRadialGradient(W / 2 - 18, 408, 4, W / 2, 430, 58)
  sun.addColorStop(0, '#fde68a'); sun.addColorStop(0.6, '#f59e0b'); sun.addColorStop(1, '#b45309')
  g.globalAlpha = 0.75
  g.fillStyle = sun; g.beginPath(); g.arc(W / 2, 430, 54, 0, Math.PI * 2); g.fill()
  g.globalAlpha = 1
  g.strokeStyle = 'rgba(255,247,237,0.55)'; g.lineWidth = 3
  g.beginPath(); g.arc(W / 2, 430, 62, 0, Math.PI * 2); g.stroke()
  g.fillStyle = 'rgba(255,255,255,0.7)'
  for (let i = 0; i < 46; i++) { const r = 0.6 + pick(i + 30) * 1.1; g.beginPath(); g.arc(28 + pick(i) * (W - 56), 66 + pick(i + 90) * 330, r, 0, Math.PI * 2); g.fill() }
  // arrows that show the ways up
  for (const [x, y, turn, colour] of [[52, 330, 0, '#38bdf8'], [52, 362, 0, '#38bdf8'], [W - 52, 330, 0, '#38bdf8'], [W - 52, 362, 0, '#38bdf8'], [112, 318, 0.35, '#fb7185'], [W - 112, 318, -0.35, '#fb7185']]) {
    g.save(); g.translate(x, y); g.rotate(turn)
    g.fillStyle = colour; g.globalAlpha = 0.65
    g.beginPath(); g.moveTo(0, -12); g.lineTo(10, 8); g.lineTo(0, 3); g.lineTo(-10, 8); g.fill()
    g.restore()
  }
  // shadows of what stands on it
  g.strokeStyle = 'rgba(0,0,0,0.38)'; g.lineWidth = 7; g.lineCap = 'round'
  for (const [x1, y1, x2, y2] of WALLS) { g.beginPath(); g.moveTo(x1 + 4, y1 + 8); g.lineTo(x2 + 4, y2 + 8); g.stroke() }
  g.fillStyle = 'rgba(0,0,0,0.38)'
  for (const [x, y, r] of BUMPERS) { g.beginPath(); g.arc(x + 5, y + 10, r + 1, 0, Math.PI * 2); g.fill() }
  for (const [x1, y1, x2, y2] of SLINGS) { g.beginPath(); g.moveTo(x1 + 4, y1 + 8); g.lineTo(x2 + 4, y2 + 8); g.lineTo(x1 + 4, 528); g.fill() }
  // the way out, and the two plates beside it
  const out = g.createLinearGradient(0, 590, 0, H)
  out.addColorStop(0, 'rgba(0,0,0,0)'); out.addColorStop(1, 'rgba(0,0,0,0.85)')
  g.fillStyle = out; g.fillRect(20, 590, W - 40, H - 590)
  for (const side of [0, 1]) {
    g.save()
    if (side) { g.translate(W, 0); g.scale(-1, 1) }
    const plate = g.createLinearGradient(0, 560, 0, H)
    plate.addColorStop(0, '#9a3412'); plate.addColorStop(1, '#431407')
    g.fillStyle = plate
    g.beginPath(); g.moveTo(20, 562); g.lineTo(122, 603); g.lineTo(116, H); g.lineTo(20, H); g.fill()
    g.restore()
  }
  g.restore()

  // the score window
  g.fillStyle = '#0a0a12'; g.strokeStyle = '#d6b36a'; g.lineWidth = 1.5
  g.beginPath(); g.roundRect(W / 2 - 63, 20, 126, 32, 6); g.fill(); g.stroke()

  // steel rails
  const lines = () => { for (const [x1, y1, x2, y2] of WALLS) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke() } }
  g.lineCap = 'round'
  g.strokeStyle = '#1e293b'; g.lineWidth = 7; lines()
  g.strokeStyle = '#94a3b8'; g.lineWidth = 4.6; lines()
  g.strokeStyle = '#f8fafc'; g.lineWidth = 1.6; lines()
}

const segCircle = (x1, y1, x2, y2, cx, cy, r) => {
  const dx = x2 - x1, dy = y2 - y1
  const len2 = dx * dx + dy * dy
  const t = len2 > 0 ? clamp(((cx - x1) * dx + (cy - y1) * dy) / len2, 0, 1) : 0
  const px = x1 + t * dx, py = y1 + t * dy
  const nx = cx - px, ny = cy - py
  const d = Math.hypot(nx, ny)
  if (d < r) {
    const [ux, uy] = d > 0.0001 ? [nx / d, ny / d] : [0, -1]
    return [ux, uy, r - d, px, py]
  }
  return null
}

export default function Pinball() {
  const canvasRef = useRef(null)
  const stateRef = useRef({
    balls: [], flipL: LEFT_FLIP.rest, flipR: RIGHT_FLIP.rest, flipLvel: 0, flipRvel: 0,
    keys: { left: false, right: false, launch: false },
    plungerPower: 0, ballWaiting: true,
    targets: TARGETS_INIT.map(t => ({ ...t })),
    particles: [], shake: 0, chroma: 0,
    tiltNudges: [], tilted: 0, slingLit: [0, 0], bumperLit: [0, 0, 0],
    score: 0, ballsLeft: 3, oldBest: 0, newHigh: 0,
    nextMultiball: 20000, multiballLevel: 0,
    reduced: false,
  })
  const [shellDifficulty, setShellDifficulty] = useState(() => savedDifficulty('pinball'))
  const [customValues, setCustomValues] = useState(() => savedCustom('pinball', CUSTOM_SCHEMA))
  const cfg = useMemo(
    () => shellDifficulty === 'Custom' ? customValues : DIFFICULTIES[shellDifficulty] || DIFFICULTIES.Medium,
    [shellDifficulty, customValues],
  )
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])

  const [score, setScore] = useState(0)
  const [best, setBest] = useState(0)
  const [balls, setBalls] = useState(cfg.ballCount || 3)
  const [status, setStatus] = useState('ready')
  const [paused, setPaused] = useState(false)
  const [soundOn, setSoundOn] = useState(true)

  useEffect(() => {
    try { const b = +(localStorage.getItem('pinball-best') || 0); if (b > 0) { setBest(b); stateRef.current.oldBest = b } } catch {}
  }, [])

  const audioRef = useRef(null)
  const beep = useCallback((freq = 440, dur = 0.05, type = 'square', vol = 0.05) => {
    if (!soundOn) return
    try {
      if (!audioRef.current) audioRef.current = new (window.AudioContext || window.webkitAudioContext)()
      const ctx = audioRef.current
      const osc = ctx.createOscillator(); const gain = ctx.createGain()
      osc.type = type; osc.frequency.value = freq
      gain.gain.setValueAtTime(vol, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur)
      osc.connect(gain).connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + dur)
    } catch {}
  }, [soundOn])

  // What the loop needs from the latest render.
  const live = useRef(null)
  live.current = { paused, status, beep, best }

  const spawnBall = useCallback(() => {
    stateRef.current.balls.push({ ...REST, vx: 0, vy: 0, spin: 0 })
    stateRef.current.ballWaiting = true
  }, [])

  const reset = useCallback(() => {
    const s = stateRef.current
    s.balls = []; s.particles = []; s.plungerPower = 0
    s.tiltNudges = []; s.tilted = 0
    s.nextMultiball = cfgRef.current.multiballScore || 20000; s.multiballLevel = 0
    s.targets = TARGETS_INIT.map(t => ({ ...t }))
    s.ballsLeft = cfgRef.current.ballCount || 3
    s.score = 0; s.newHigh = 0; s.oldBest = live.current.best
    setScore(0); setBalls(s.ballsLeft); setStatus('ready')
    spawnBall()
  }, [spawnBall])

  useEffect(() => { reset() }, [reset])

  useEffect(() => {
    const s = stateRef.current
    const kd = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') s.keys.left = true
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') s.keys.right = true
      if (e.key === ' ' || e.key === 'ArrowDown') { s.keys.launch = true; e.preventDefault() }
      if (e.key === 'n' || e.key === 'N') {
        const now = Date.now()
        s.tiltNudges.push(now)
        s.tiltNudges = s.tiltNudges.filter(t => now - t < 4000)
        if (s.tiltNudges.length >= (cfgRef.current.tiltThreshold || 3)) { s.tilted = 5000; s.tiltNudges = []; live.current.beep(120, 0.4, 'sawtooth') }
        s.balls.forEach(b => { b.vx += (Math.random() - 0.5) * 3; b.vy -= 1 })
      }
    }
    const ku = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') s.keys.left = false
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') s.keys.right = false
      if (e.key === ' ' || e.key === 'ArrowDown') s.keys.launch = false
    }
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku)
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, [])

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const s = stateRef.current
    // Goes by the fingers still down, so one that slides across the middle
    // before it lifts cannot leave a flipper stuck up.
    const readTouches = (e) => {
      const rect = c.getBoundingClientRect()
      const left = Array.from(e.targetTouches, (t) => t.clientX < rect.left + rect.width / 2)
      s.keys.left = left.includes(true)
      s.keys.right = left.includes(false)
    }
    const touchStart = (e) => {
      e.preventDefault()
      readTouches(e)
      if (s.ballWaiting) s.keys.launch = true
    }
    const touchEnd = (e) => {
      readTouches(e)
      s.keys.launch = false
    }
    c.addEventListener('touchstart', touchStart, { passive: false })
    c.addEventListener('touchmove', readTouches, { passive: true })
    c.addEventListener('touchend', touchEnd)
    c.addEventListener('touchcancel', touchEnd)
    return () => {
      c.removeEventListener('touchstart', touchStart)
      c.removeEventListener('touchmove', readTouches)
      c.removeEventListener('touchend', touchEnd)
      c.removeEventListener('touchcancel', touchEnd)
    }
  }, [])

  useEffect(() => {
    let raf, lastTime = performance.now()
    const s = stateRef.current
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    s.reduced = mq.matches
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const view = stageCanvas(canvas, W, H, { box: [2, 4, 416, 670], redraw: () => draw() })
    const beep = (...a) => live.current.beep(...a)
    const add = (points) => {
      s.score += points
      if (s.oldBest > 0 && s.score > s.oldBest && !s.newHigh) s.newHigh = 1
    }

    const addParticles = (x, y, n, color) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2
        const sp = 1 + Math.random() * 4
        s.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 20 + Math.random() * 15, color })
      }
    }

    const collideBall = (ball) => {
      for (const [x1, y1, x2, y2] of WALLS) {
        const hit = segCircle(x1, y1, x2, y2, ball.x, ball.y, BALL_R)
        if (hit) {
          const [nx, ny, pen] = hit
          ball.x += nx * pen; ball.y += ny * pen
          const vdot = ball.vx * nx + ball.vy * ny
          if (vdot < 0) {
            ball.vx -= 1.4 * vdot * nx; ball.vy -= 1.4 * vdot * ny
            if (Math.hypot(ball.vx, ball.vy) > 4) addParticles(ball.x, ball.y, 3, '#fbbf24')
          }
        }
      }
      SLINGS.forEach(([x1, y1, x2, y2], i) => {
        const hit = segCircle(x1, y1, x2, y2, ball.x, ball.y, BALL_R)
        if (!hit) return
        const [nx, ny, pen] = hit
        ball.x += nx * pen; ball.y += ny * pen
        const into = -(ball.vx * nx + ball.vy * ny)
        if (into <= 0) return
        // A ball that only rolls down the side is let go gently.
        const kick = into > 1.5 ? into + 7 : into * 1.4
        ball.vx += kick * nx; ball.vy += kick * ny
        if (into <= 1.5) return
        add(25)
        s.slingLit[i] = 10
        addParticles(ball.x, ball.y, 6, '#a78bfa')
        beep(520, 0.05, 'square', 0.05)
      })
      BUMPERS.forEach(([bx, by, br, points], i) => {
        const dx = ball.x - bx, dy = ball.y - by
        const d = len(dx, dy)
        if (d < br + BALL_R) {
          const [nx, ny] = norm(dx, dy)
          const overlap = br + BALL_R - d
          ball.x += nx * overlap; ball.y += ny * overlap
          ball.vx = nx * 9 + ball.vx * 0.2
          ball.vy = ny * 9 + ball.vy * 0.2
          add(points)
          s.bumperLit[i] = 12
          addParticles(bx, by, 12, '#fda4af')
          if (!s.reduced) s.shake = Math.max(s.shake, 6)
          beep(660, 0.05, 'square', 0.06)
        }
      })
      s.targets.forEach(t => {
        if (t.hit || t.cooldown > 0) return
        if (ball.x + BALL_R > t.x && ball.x - BALL_R < t.x + t.w &&
            ball.y + BALL_R > t.y && ball.y - BALL_R < t.y + t.h) {
          t.hit = true; t.cooldown = 180
          ball.vy = -Math.abs(ball.vy) - 2
          add(t.points)
          addParticles(t.x + t.w / 2, t.y + t.h / 2, 8, '#22d3ee')
          beep(880, 0.08, 'triangle', 0.05)
        }
      })
      const flipperCollide = (fx, fy, ang, len_, omega) => {
        const tx = fx + Math.cos(ang) * len_
        const ty = fy + Math.sin(ang) * len_
        const hit = segCircle(fx, fy, tx, ty, ball.x, ball.y, BALL_R + 3)
        if (hit) {
          const [nx, ny, pen, px, py] = hit
          ball.x += nx * pen; ball.y += ny * pen
          const vdot = ball.vx * nx + ball.vy * ny
          if (vdot < 0) { ball.vx -= 1.5 * vdot * nx; ball.vy -= 1.5 * vdot * ny }
          const rx = px - fx, ry = py - fy
          const fp = cfgRef.current.flipperPower || 1
          ball.vx += -ry * omega * 0.9 * fp
          ball.vy +=  rx * omega * 0.9 * fp
          if (Math.abs(omega) > 0.05) { addParticles(px, py, 5, '#fef3c7'); beep(440, 0.03, 'sine', 0.04) }
        }
      }
      if (s.tilted <= 0) {
        flipperCollide(LEFT_FLIP.x, LEFT_FLIP.y, s.flipL, LEFT_FLIP.len, s.flipLvel)
        flipperCollide(RIGHT_FLIP.x, RIGHT_FLIP.y, s.flipR, RIGHT_FLIP.len, s.flipRvel)
      }
    }

    const step = (dt) => {
      const targetL = s.keys.left && s.tilted <= 0 ? LEFT_FLIP.active : LEFT_FLIP.rest
      const targetR = s.keys.right && s.tilted <= 0 ? RIGHT_FLIP.active : RIGHT_FLIP.rest
      s.flipLvel = (targetL - s.flipL) * 0.35
      s.flipRvel = (targetR - s.flipR) * 0.35
      s.flipL += s.flipLvel; s.flipR += s.flipRvel

      if (s.ballWaiting && s.balls.length > 0) {
        const b = s.balls[0]
        if (s.keys.launch) s.plungerPower = Math.min(MAX_PLUNGE, s.plungerPower + 0.6)
        else if (s.plungerPower > 0) {
          b.vy = -s.plungerPower; b.vx = (Math.random() - 0.5) * 1
          s.plungerPower = 0; s.ballWaiting = false
          setStatus('playing'); beep(220, 0.1, 'sawtooth', 0.05)
        }
      }

      for (let i = s.balls.length - 1; i >= 0; i--) {
        const ball = s.balls[i]
        if (s.ballWaiting && i === 0) { ball.x = REST.x; ball.y = REST.y + s.plungerPower * 0.8; continue }
        ball.vy += GRAVITY
        ball.vx *= AIR; ball.vy *= AIR
        const speed = len(ball.vx, ball.vy)
        const subs = speed > 8 ? 3 : (speed > 4 ? 2 : 1)
        for (let sub = 0; sub < subs; sub++) {
          ball.x += ball.vx / subs; ball.y += ball.vy / subs
          collideBall(ball)
        }
        if (ball.y > H + 30) {
          s.balls.splice(i, 1)
          if (s.balls.length === 0) {
            s.ballsLeft -= 1
            if (s.ballsLeft <= 0) setStatus('over')
            else spawnBall()
          }
        }
      }

      s.targets.forEach(t => { if (t.cooldown > 0) t.cooldown-- })
      if (s.targets.every(t => t.hit)) {
        s.targets.forEach(t => { t.hit = false })
        add(1000)
        if (!s.reduced) s.chroma = 30
      }

      if (s.score >= s.nextMultiball && s.multiballLevel < 3 && !s.ballWaiting) {
        s.multiballLevel++
        s.nextMultiball = s.score + (cfgRef.current.multiballScore || 20000) * 1.5 + s.multiballLevel * 15000
        for (let k = 0; k < 2; k++) {
          s.balls.push({ x: W / 2 + (Math.random() - 0.5) * 40, y: 170, vx: (Math.random() - 0.5) * 6, vy: 2 })
        }
        if (!s.reduced) { s.shake = 12; s.chroma = 40 }
        beep(1200, 0.3, 'square', 0.08)
      }

      if (s.tilted > 0) s.tilted -= dt
      if (s.newHigh > 0 && s.newHigh < 240) s.newHigh++
      s.slingLit = s.slingLit.map(v => Math.max(0, v - 1))
      s.bumperLit = s.bumperLit.map(v => Math.max(0, v - 1))

      s.particles = s.particles.filter(p => {
        p.x += p.vx; p.y += p.vy; p.vy += 0.1; p.life--
        return p.life > 0
      })
      if (s.shake > 0) s.shake *= 0.85
      if (s.chroma > 0) s.chroma--
    }

    const draw = () => {
      const shakeX = s.shake > 0.5 && !s.reduced ? (Math.random() - 0.5) * s.shake : 0
      const shakeY = s.shake > 0.5 && !s.reduced ? (Math.random() - 0.5) * s.shake : 0
      view.stamp(ctx, 'hall', '', (g) => drawHall(g, view))
      ctx.save(); ctx.translate(shakeX, shakeY)
      view.stamp(ctx, 'table', '', drawTable)

      drawScore(ctx, s.score, W / 2 - 55, 25, 13, 22)
      // Shown for four seconds after the old best is beaten.
      const news = s.newHigh > 0 && s.newHigh < 240 && (s.reduced || s.newHigh % 40 < 28) ? 'New high score' : s.tilted > 0 ? 'Tilt!' : ''
      if (news) {
        ctx.font = `800 ${Math.max(17, 14 * view.dot)}px Poppins, sans-serif`; ctx.textAlign = 'center'
        ctx.fillStyle = s.tilted > 0 ? '#fda4af' : '#86efac'
        ctx.fillText(news, W / 2, 74)
      }
      // How far the three multiballs have come
      for (let i = 0; i < 3; i++) {
        const lit = i < s.multiballLevel
        if (lit) drawGlow(ctx, W / 2 - 26 + i * 26, 352, 24, '253, 224, 71', 0.7)
        ctx.fillStyle = lit ? '#fde047' : '#4a4326'
        ctx.beginPath(); ctx.arc(W / 2 - 26 + i * 26, 352, 7, 0, Math.PI * 2); ctx.fill()
      }

      SLINGS.forEach(([x1, y1, x2, y2], i) => {
        const lit = s.slingLit[i] > 0, side = x1 < W / 2 ? 1 : -1
        ctx.beginPath(); ctx.moveTo(x1 + 4 * side, y1 + 9); ctx.lineTo(x2 - 5 * side, y2 + 1); ctx.lineTo(x1 + 4 * side, 514); ctx.closePath()
        const face = ctx.createLinearGradient(0, y1, 0, 520)
        face.addColorStop(0, lit ? '#fff7ed' : '#fb923c'); face.addColorStop(1, lit ? '#fdba74' : '#9a3412')
        ctx.fillStyle = face; ctx.fill()
        ctx.lineCap = 'round'
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2)
        ctx.strokeStyle = '#1c0f0a'; ctx.lineWidth = 7; ctx.stroke()
        ctx.strokeStyle = lit ? '#fff' : '#fecaca'; ctx.lineWidth = lit ? 5 : 3.5; ctx.stroke()
      })

      BUMPERS.forEach(([bx, by, br], i) => {
        const lit = s.bumperLit[i] / 12, r = br + lit * 2.5
        if (lit) drawGlow(ctx, bx, by, br * 3.2, '254, 205, 211', 0.75 * lit)
        ctx.fillStyle = '#f8fafc'
        ctx.beginPath(); ctx.arc(bx, by, r, 0, Math.PI * 2); ctx.fill()
        const cap = ctx.createRadialGradient(bx - br * 0.35, by - br * 0.4, 1, bx, by, r)
        cap.addColorStop(0, lit ? '#fff' : '#fda4af'); cap.addColorStop(0.45, '#e11d48'); cap.addColorStop(1, '#881337')
        ctx.fillStyle = cap
        ctx.beginPath(); ctx.arc(bx, by, r - 3.5, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = '#fff1f2'
        ctx.beginPath()
        for (let k = 0; k < 10; k++) {
          const a = k * Math.PI / 5 - Math.PI / 2, q = k % 2 ? br * 0.2 : br * 0.48
          ctx.lineTo(bx + Math.cos(a) * q, by + Math.sin(a) * q)
        }
        ctx.fill()
      })

      s.targets.forEach(t => {
        if (!t.hit) drawGlow(ctx, t.x + t.w / 2, t.y + 4, 30, '45, 212, 191', 0.35)
        ctx.fillStyle = t.hit ? '#0b1120' : '#0f766e'
        ctx.beginPath(); ctx.roundRect(t.x + 1, t.y, t.w - 2, t.h + 4, 2.5); ctx.fill()
        if (t.hit) return
        ctx.fillStyle = '#5eead4'
        ctx.beginPath(); ctx.roundRect(t.x + 1, t.y, t.w - 2, t.h, 2.5); ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(t.x + 4, t.y + 1.5, t.w - 8, 1.6)
      })

      // The plunger, and next to it how far it is pulled
      const pull = s.ballWaiting ? s.plungerPower : 0
      const head = REST.y + BALL_R + 2 + pull * 0.8
      ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2; ctx.lineCap = 'round'
      ctx.beginPath()
      for (let i = 0; i < 9; i++) { const y = head + 8 + i * (650 - head - 8) / 8; ctx.lineTo(REST.x + (i % 2 ? 6 : -6), y) }
      ctx.stroke()
      ctx.fillStyle = '#e2e8f0'; ctx.fillRect(REST.x - 2, head, 4, 676 - head)
      ctx.fillStyle = '#dc2626'
      ctx.beginPath(); ctx.roundRect(REST.x - 9, head, 18, 8, 3); ctx.fill()
      if (pull > 0) {
        const full = pull / MAX_PLUNGE
        ctx.fillStyle = '#0b0a14'
        ctx.beginPath(); ctx.roundRect(W - 14, 420, 9, 132, 4.5); ctx.fill()
        ctx.fillStyle = full > 0.8 ? '#f43f5e' : full > 0.45 ? '#fbbf24' : '#34d399'
        ctx.beginPath(); ctx.roundRect(W - 12, 422 + 128 * (1 - full), 5, 128 * full, 2.5); ctx.fill()
      }

      const drawFlipper = (fx, fy, ang, len_, active) => {
        const shape = (dx, dy, grow) => {
          ctx.save(); ctx.translate(fx + dx, fy + dy); ctx.rotate(ang)
          ctx.beginPath()
          ctx.arc(0, 0, 10 + grow, Math.PI / 2, -Math.PI / 2); ctx.arc(len_ - 2, 0, 4.5 + grow, -Math.PI / 2, Math.PI / 2); ctx.closePath()
          ctx.fill(); ctx.restore()
        }
        ctx.fillStyle = 'rgba(0,0,0,0.4)'; shape(3, 7, 0)
        ctx.fillStyle = active ? '#f43f5e' : '#b91c1c'; shape(0, 0, 0)
        ctx.fillStyle = '#fef9ee'; shape(0, 0, -2.6)
        ctx.fillStyle = '#b91c1c'; ctx.beginPath(); ctx.arc(fx, fy, 4.2, 0, Math.PI * 2); ctx.fill()
      }
      drawFlipper(LEFT_FLIP.x, LEFT_FLIP.y, s.flipL, LEFT_FLIP.len, s.keys.left)
      drawFlipper(RIGHT_FLIP.x, RIGHT_FLIP.y, s.flipR, RIGHT_FLIP.len, s.keys.right)

      const chromaOffset = s.chroma > 0 && !s.reduced ? s.chroma * 0.15 : 0
      s.balls.forEach(ball => {
        ctx.fillStyle = 'rgba(0,0,0,0.35)'
        ctx.beginPath(); ctx.arc(ball.x + 3, ball.y + 6, BALL_R, 0, Math.PI * 2); ctx.fill()
        const drawBall = (dx, dy, alpha, tint) => {
          const bg = ctx.createRadialGradient(
            ball.x + dx - BALL_R * 0.4, ball.y + dy - BALL_R * 0.4, BALL_R * 0.1,
            ball.x + dx, ball.y + dy, BALL_R
          )
          bg.addColorStop(0, tint || '#ffffff'); bg.addColorStop(0.4, tint || '#e2e8f0'); bg.addColorStop(1, '#334155')
          ctx.globalAlpha = alpha; ctx.fillStyle = bg
          ctx.beginPath(); ctx.arc(ball.x + dx, ball.y + dy, BALL_R, 0, Math.PI * 2); ctx.fill()
          ctx.fillStyle = tint || 'rgba(255,255,255,0.7)'
          ctx.beginPath(); ctx.arc(ball.x + dx - BALL_R * 0.35, ball.y + dy - BALL_R * 0.35, BALL_R * 0.3, 0, Math.PI * 2); ctx.fill()
        }
        if (chromaOffset > 0) {
          drawBall(-chromaOffset, 0, 0.5, '#ef4444')
          drawBall( chromaOffset, 0, 0.5, '#22d3ee')
        }
        drawBall(0, 0, 1)
      })
      ctx.globalAlpha = 1

      s.particles.forEach(p => {
        ctx.fillStyle = p.color; ctx.globalAlpha = clamp(p.life / 30, 0, 1)
        ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3)
      })
      ctx.globalAlpha = 1
      ctx.restore()
    }

    const due = fixedSteps()
    const loop = (now) => {
      const dt = Math.max(0, Math.min(50, now - lastTime)); lastTime = now
      const steps = due(now)
      if (!live.current.paused && live.current.status !== 'over') {
        for (let n = steps; n > 0 && s.ballsLeft > 0; n--) step(dt / steps)
        setScore(s.score); setBalls(s.ballsLeft)
      }
      draw()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); view.stop() }
  }, [spawnBall])

  useEffect(() => {
    if (score > best) { setBest(score); try { localStorage.setItem('pinball-best', String(score)) } catch {} }
  }, [score, best])

  return (
    <GameShell
      title="Pinball"
      category="Physics"
      score={score}
      best={best}
      levelLabel="Multiball"
      level={`${stateRef.current.multiballLevel}/3`}
      status={paused ? 'paused' : status}
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn(v => !v)}
      pauseKey="P"
      onPause={() => setPaused(p => !p)}
      onRestart={reset}
      extraStats={
        <div className="flex flex-col items-start">
          <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Balls</span>
          <span className="text-xl sm:text-2xl font-bold tabular-nums text-cyan-300">{balls}</span>
        </div>
      }
      controls={[
        { key: '← / A', label: 'Left flipper' },
        { key: '→ / D', label: 'Right flipper' },
        { key: 'Space', label: 'Plunger (hold to charge)' },
        { key: 'N', label: 'Nudge (careful — tilts)' },
        { key: 'P', label: 'Pause' },
        { key: 'Tap L/R', label: 'Flippers' },
      ]}
      rules={RULES}
      difficulty={shellDifficulty}
      onDifficultyChange={setShellDifficulty}
      difficultyModes={['Easy', 'Medium', 'Hard', 'Custom']}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      overlay={status === 'over' ? (
        <GameOverlay title="Game over" stats={[['Score', score.toLocaleString()], ['Best', best.toLocaleString()]]} action="Play again" onAction={reset} />
      ) : null}
    >
      <canvas ref={canvasRef} style={fillStage} />
      {status === 'ready' && <StartHint tap="Hold, then let go to launch" keys="Hold Space, then let go to launch" />}
    </GameShell>
  )
}
