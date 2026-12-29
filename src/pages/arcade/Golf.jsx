// Golf.jsx — Mini golf, 9 unique holes, hand-rolled 2D physics.
//
// Physics approach:
//   - Ball is a point-mass on a top-down 2D plane (no gravity — friction only).
//   - Rolling friction as per-frame velocity multiplier (0.985 grass / 0.90 sand).
//   - Water hazards reset the ball to last-shot origin with +1 stroke.
//   - Walls are line segments, ball reflects with 0.85 restitution.
//   - Boulders are static circles.
//   - Wind is a constant vector per hole; adds small impulse each frame.
//
// Drag-to-aim UI: drag back to set direction + power. Release to strike. The
// drag counts from where it began, so the ball needs no room behind it.
//
// The course fills the stage; on an upright phone it lies on its side, tee at
// the bottom. What never moves on a hole is painted once (view.stamp).

import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import { fixedSteps } from '../../components/arcade/fixedSteps'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { drawGlow, pick } from '../../components/arcade/scenery'
import stageCanvas, { fillStage } from '../../components/arcade/stageCanvas'

const RULES = [
  { heading: 'Goal', body: 'Sink your ball in each of the 9 holes using as few strokes as possible. Your score is the stroke total over the round, and the lowest round is kept as your best.' },
  { heading: 'Controls', body: 'Drag back and let go: the ball flies the opposite way, like a slingshot. The drag can start on the ball or anywhere else on the course. The further you pull, the harder the shot, up to a limit: the ring around the ball shows how hard. The next hole loads by itself once you\'ve holed out.' },
  { heading: 'Terrain', body: '• Fairway: rolling friction 0.985 — smooth glide.\n• Sand: slows the ball fast (0.94 on Easy, 0.90 on Medium, 0.82 on Hard).\n• Water: ball goes back to where you hit it from, plus a penalty stroke (none on Easy, 1 on Medium, 2 on Hard).\n• Boulders and walls: the ball bounces off, a bit slower.' },
  { heading: 'Wind', body: 'Some holes have a constant wind vector. It pushes the ball while it rolls, harder the faster it goes — the arrow on the grass of a windy hole points the way it blows. Aim into or against wind accordingly.' },
  { heading: 'Par', body: 'Each hole has a stated par (2 to 5). Beat par → birdie (-1), eagle (-2), etc. Exceed par → bogey (+1), double bogey (+2). Final match score is total strokes across all 9 holes.' },
  { heading: 'Difficulty', body: 'Easy has no wind, forgiving sand and no water penalty. Hard doubles the wind, has sand that grabs the ball, a two-stroke water penalty, and moves each hole a little every round. Custom exposes wind strength, water penalty, sand friction and hole positioning.' },
]

const DIFFICULTIES = {
  Easy:   { windMul: 0, sandFriction: 0.94, waterPenalty: 0, holeOffset: 0.0 },
  Medium: { windMul: 1, sandFriction: 0.90, waterPenalty: 1, holeOffset: 0.0 },
  Hard:   { windMul: 2, sandFriction: 0.82, waterPenalty: 2, holeOffset: 0.15 },
}

const CUSTOM_SCHEMA = {
  windMul:      { label: 'Wind strength ×', min: 0, max: 3,    step: 0.1,  default: 1.0 },
  sandFriction: { label: 'Sand friction',   min: 0.6, max: 0.99, step: 0.02, default: 0.90 },
  waterPenalty: { label: 'Water penalty',   min: 0, max: 3,    step: 1,    default: 1 },
  holeOffset:   { label: 'Hole jitter ×',   min: 0, max: 0.3,  step: 0.02, default: 0 },
}

const W = 640
const H = 420
const BALL_R = 7
const HOLE_R = 12
const FRICTION = 0.985
const SAND_FRICTION = 0.90
const MAX_POWER = 22

const HOLES = [
  {
    name: 'Fairway', par: 2,
    start: [80, H / 2], hole: [W - 80, H / 2],
    walls: [[40, 40, W - 40, 40], [40, H - 40, W - 40, H - 40], [40, 40, 40, H - 40], [W - 40, 40, W - 40, H - 40]],
    sand: [], water: [], wind: [0, 0],
  },
  {
    name: 'Dogleg', par: 3,
    start: [80, H - 100], hole: [W - 80, 100],
    walls: [
      [40, 40, W - 40, 40], [40, H - 40, W - 40, H - 40], [40, 40, 40, H - 40], [W - 40, 40, W - 40, H - 40],
      [200, 40, 200, 250], [200, 250, 325, 250], [400, 250, 400, H - 40],
    ],
    sand: [{ x: 300, y: 300, r: 40 }], water: [], wind: [0, 0],
  },
  {
    name: 'Sand Bar', par: 3,
    start: [70, H / 2], hole: [W - 80, H / 2],
    walls: [[40, 40, W - 40, 40], [40, H - 40, W - 40, H - 40], [40, 40, 40, H - 40], [W - 40, 40, W - 40, H - 40]],
    sand: [{ x: 300, y: H / 2, r: 60 }, { x: 200, y: 120, r: 40 }, { x: 450, y: 300, r: 40 }],
    water: [], wind: [0, 0],
  },
  {
    name: 'Water Crossing', par: 3,
    start: [80, H / 2], hole: [W - 80, H / 2],
    walls: [[40, 40, W - 40, 40], [40, H - 40, W - 40, H - 40], [40, 40, 40, H - 40], [W - 40, 40, W - 40, H - 40]],
    // a dry crossing below the middle: with water edge to edge the hole could not be reached
    sand: [], water: [{ x: 240, y: 40, w: 160, h: 200 }, { x: 240, y: 310, w: 160, h: H - 350 }], wind: [0, 0],
  },
  {
    name: 'Windy Coast', par: 4,
    start: [80, 100], hole: [W - 80, H - 100],
    walls: [[40, 40, W - 40, 40], [40, H - 40, W - 40, H - 40], [40, 40, 40, H - 40], [W - 40, 40, W - 40, H - 40]],
    sand: [{ x: 350, y: 200, r: 55 }],
    water: [{ x: 40, y: H - 100, w: 200, h: 60 }],
    wind: [-0.03, 0.01],
  },
  {
    name: 'Zigzag', par: 4,
    start: [80, H - 80], hole: [W - 80, 80],
    walls: [
      [40, 40, W - 40, 40], [40, H - 40, W - 40, H - 40], [40, 40, 40, H - 40], [W - 40, 40, W - 40, H - 40],
      [150, 40, 150, 260], [280, H - 40, 280, 160], [420, 40, 420, 260], [520, H - 40, 520, 160],
    ],
    sand: [], water: [], wind: [0, 0],
  },
  {
    name: 'Island Green', par: 3,
    start: [80, H / 2], hole: [W - 100, H / 2],
    walls: [[40, 40, W - 40, 40], [40, H - 40, W - 40, H - 40], [40, 40, 40, H - 40], [W - 40, 40, W - 40, H - 40]],
    sand: [],
    water: [{ x: 250, y: 40, w: 250, h: 130 }, { x: 250, y: H - 170, w: 250, h: 130 }],
    wind: [0.02, 0],
  },
  {
    name: 'Boulder Alley', par: 4,
    start: [80, H / 2], hole: [W - 80, H / 2],
    walls: [[40, 40, W - 40, 40], [40, H - 40, W - 40, H - 40], [40, 40, 40, H - 40], [W - 40, 40, W - 40, H - 40]],
    sand: [{ x: 500, y: 100, r: 30 }, { x: 500, y: H - 100, r: 30 }],
    water: [], wind: [0, 0],
    boulders: [
      { x: 220, y: 180, r: 22 }, { x: 330, y: 240, r: 22 }, { x: 440, y: 180, r: 22 },
      { x: 280, y: 100, r: 18 }, { x: 400, y: H - 100, r: 18 },
    ],
  },
  {
    name: 'Final Green', par: 5,
    start: [80, H - 80], hole: [W - 100, 80],
    walls: [
      [40, 40, W - 40, 40], [40, H - 40, W - 40, H - 40], [40, 40, 40, H - 40], [W - 40, 40, W - 40, H - 40],
      [200, 100, 200, 300], [400, 100, 400, 300],
    ],
    sand: [{ x: 300, y: 200, r: 45 }, { x: W - 130, y: 160, r: 30 }],
    water: [{ x: 100, y: 100, w: 60, h: 200 }, { x: W - 200, y: 200, w: 60, h: 150 }],
    wind: [-0.02, -0.02],
  },
]

// What the strokes on a hole are called.
const called = (strokes, par) => strokes === 1 ? 'Hole in one' : { '-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Double bogey' }[strokes - par] ?? `${strokes - par} over par`

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

const segCircle = (x1, y1, x2, y2, cx, cy, r) => {
  const dx = x2 - x1, dy = y2 - y1
  const len2 = dx * dx + dy * dy
  const t = len2 > 0 ? clamp(((cx - x1) * dx + (cy - y1) * dy) / len2, 0, 1) : 0
  const px = x1 + t * dx, py = y1 + t * dy
  const nx = cx - px, ny = cy - py
  const d = Math.hypot(nx, ny)
  if (d < r) { const l = d || 0.0001; return [nx / l, ny / l, r - d] }
  return null
}

function drawBush(g, x, y, r, seed, [sx, sy]) {
  g.fillStyle = 'rgba(2,20,8,0.35)'
  g.beginPath(); g.arc(x + sx, y + sy, r * 1.05, 0, Math.PI * 2); g.fill()
  for (const [colour, size, lift] of [['#0f5a2c', 1, 0], ['#1d7a3c', 0.72, 0.16], ['#37a353', 0.4, 0.34]]) {
    g.fillStyle = colour
    g.beginPath()
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + seed, q = r * size * 0.55, cx = x + Math.cos(a) * q - sx * lift, cy = y + Math.sin(a) * q - sy * lift
      g.moveTo(cx + r * size * 0.5, cy); g.arc(cx, cy, r * size * 0.5, 0, Math.PI * 2)
    }
    g.fill()
  }
}

// Everything on a hole that never moves. `area` is the part of the world that
// the stage shows, `shade` where shadows fall.
function drawCourse(g, hole, area, shade) {
  const [sx, sy] = shade
  g.fillStyle = '#1b6b34'
  g.fillRect(area.left, area.top, area.w, area.h)
  for (let i = 0; i < 900; i++) { // rough grass
    const x = area.left + pick(i) * area.w, y = area.top + pick(i + 2000) * area.h
    g.fillStyle = i % 2 ? 'rgba(134,239,172,0.13)' : 'rgba(2,44,18,0.22)'
    g.fillRect(x, y, 1.4, 3 + pick(i + 5) * 3)
  }
  for (let i = 0; i < 90; i++) { // flowers and bushes round the course
    const x = area.left + pick(i + 300) * area.w, y = area.top + pick(i + 700) * area.h
    const off = Math.max(24 - x, x - W + 24, 24 - y, y - H + 24)
    if (off < 0) continue
    if (off > 20) { drawBush(g, x, y, 13 + pick(i) * 13, i, shade); continue }
    g.fillStyle = ['#fde68a', '#fbcfe8', '#fff'][i % 3]
    for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + k * 4 - 4, y + (k % 2) * 4, 1.5, 0, Math.PI * 2); g.fill() }
  }

  g.save()
  g.beginPath(); g.rect(40, 40, W - 80, H - 80); g.clip()
  for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#43b862' : '#3aab58'; g.fillRect(40 + i * 40, 40, 40, H - 80) }
  drawGlow(g, W / 2, H / 2, 420, '236, 252, 203', 0.2)

  for (const sa of hole.sand) {
    g.fillStyle = '#8a6a2c'
    g.beginPath(); g.arc(sa.x, sa.y, sa.r, 0, Math.PI * 2); g.fill()
    const sand = g.createRadialGradient(sa.x + sx, sa.y + sy, sa.r * 0.2, sa.x, sa.y, sa.r)
    sand.addColorStop(0, '#fff1c4'); sand.addColorStop(1, '#ecc874')
    g.fillStyle = sand
    g.beginPath(); g.arc(sa.x + sx * 0.4, sa.y + sy * 0.4, sa.r - 2.5, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(146,104,32,0.35)'
    for (let i = 0; i < sa.r * 1.4; i++) {
      const a = pick(i + sa.x) * Math.PI * 2, r = Math.sqrt(pick(i + 70)) * (sa.r - 7)
      g.fillRect(sa.x + Math.cos(a) * r, sa.y + Math.sin(a) * r, 1.4, 1.4)
    }
  }
  for (const w of hole.water) {
    g.fillStyle = '#e7dcc0'
    g.beginPath(); g.roundRect(w.x - 4, w.y - 4, w.w + 8, w.h + 8, 9); g.fill()
    g.save()
    g.beginPath(); g.roundRect(w.x, w.y, w.w, w.h, 6); g.clip()
    const water = g.createLinearGradient(w.x, w.y, w.x + w.w * 0.4, w.y + w.h)
    water.addColorStop(0, '#4cc3ee'); water.addColorStop(1, '#0a6ea8')
    g.fillStyle = water; g.fillRect(w.x, w.y, w.w, w.h)
    g.strokeStyle = 'rgba(3,40,70,0.4)'; g.lineWidth = 9
    g.beginPath(); g.roundRect(w.x - 5 + sx, w.y - 5 + sy, w.w + 10, w.h + 10, 8); g.stroke()
    g.restore()
  }
  for (const b of hole.boulders || []) {
    g.fillStyle = 'rgba(2,30,10,0.38)'
    g.beginPath(); g.ellipse(b.x + sx * 1.3, b.y + sy * 1.3, b.r, b.r, 0, 0, Math.PI * 2); g.fill()
    const rock = g.createRadialGradient(b.x - sx, b.y - sy, b.r * 0.1, b.x, b.y, b.r)
    rock.addColorStop(0, '#e2e4ea'); rock.addColorStop(0.55, '#9aa0ac'); rock.addColorStop(1, '#565c69')
    g.fillStyle = rock
    g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.fill()
    g.strokeStyle = 'rgba(50,55,66,0.45)'; g.lineWidth = 1.4
    g.beginPath(); g.moveTo(b.x - b.r * 0.5, b.y + b.r * 0.1); g.lineTo(b.x + b.r * 0.05, b.y + b.r * 0.25); g.lineTo(b.x + b.r * 0.3, b.y + b.r * 0.75); g.moveTo(b.x + b.r * 0.05, b.y + b.r * 0.25); g.lineTo(b.x + b.r * 0.6, b.y - b.r * 0.1); g.stroke()
  }
  g.restore()

  // wooden kerbs
  const kerbs = (dx, dy) => { for (const [x1, y1, x2, y2] of hole.walls) { g.beginPath(); g.moveTo(x1 + dx, y1 + dy); g.lineTo(x2 + dx, y2 + dy); g.stroke() } }
  g.lineCap = 'round'
  g.strokeStyle = 'rgba(2,30,10,0.4)'; g.lineWidth = 11; kerbs(sx, sy)
  g.strokeStyle = '#6b3d18'; g.lineWidth = 11; kerbs(0, 0)
  g.strokeStyle = '#c98a48'; g.lineWidth = 7.5; kerbs(0, 0)
  g.strokeStyle = '#efc58c'; g.lineWidth = 2; kerbs(-sx * 0.35, -sy * 0.35)
}

export default function Golf() {
  const [shellDifficulty, setShellDifficulty] = useState(() => savedDifficulty('golf'))
  const [customValues, setCustomValues] = useState(() => savedCustom('golf', CUSTOM_SCHEMA))
  const cfg = useMemo(
    () => shellDifficulty === 'Custom' ? customValues : DIFFICULTIES[shellDifficulty] || DIFFICULTIES.Medium,
    [shellDifficulty, customValues],
  )
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])
  const canvasRef = useRef(null)
  const viewRef = useRef(null)
  const nextHoleTimer = useRef(0)
  const stateRef = useRef({
    holeIndex: 0,
    ball: { x: 0, y: 0, vx: 0, vy: 0 },
    lastShot: { x: 0, y: 0 },
    aiming: false, aimStart: [0, 0], aimEnd: [0, 0],
    banner: 0, // steps for which the name of the hole still shows
    strokes: 0, totalStrokes: 0,
    reduced: false, particles: [], shake: 0,
    holed: false, flagWave: 0,
  })

  const [holeIdx, setHoleIdx] = useState(0)
  const [strokes, setStrokes] = useState(0)
  const [touched, setTouched] = useState(false) // the first drag of the round
  const [totalStrokes, setTotalStrokes] = useState(0)
  const [status, setStatus] = useState('playing')
  const [paused, setPaused] = useState(false)
  const [soundOn, setSoundOn] = useState(true)
  const [best, setBest] = useState(999)
  const [record, setRecord] = useState(null)

  const audioRef = useRef(null)
  const beep = useCallback((f, d, t = 'sine', v = 0.05) => {
    if (!soundOn) return
    try {
      if (!audioRef.current) audioRef.current = new (window.AudioContext || window.webkitAudioContext)()
      const ctx = audioRef.current
      const osc = ctx.createOscillator(); const g = ctx.createGain()
      osc.type = t; osc.frequency.value = f
      g.gain.setValueAtTime(v, ctx.currentTime)
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + d)
      osc.connect(g).connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + d)
    } catch {}
  }, [soundOn])

  const loadHole = useCallback((idx) => {
    const s = stateRef.current
    const h = HOLES[idx]
    s.holeIndex = idx
    s.ball = { x: h.start[0], y: h.start[1], vx: 0, vy: 0 }
    s.lastShot = { x: h.start[0], y: h.start[1] }
    s.strokes = 0; s.holed = false; s.aiming = false; s.banner = 150
    // Hole jitter: nudge the cup, but only to a spot clear of walls and hazards.
    s.hole = h.hole
    const jitter = (cfgRef.current.holeOffset || 0) * 200
    for (let i = 0; jitter && i < 30; i++) {
      const x = h.hole[0] + (Math.random() * 2 - 1) * jitter, y = h.hole[1] + (Math.random() * 2 - 1) * jitter
      const clear = !h.walls.some((wl) => segCircle(...wl, x, y, HOLE_R + 14))
        && !h.water.some((q) => x > q.x - 20 && x < q.x + q.w + 20 && y > q.y - 20 && y < q.y + q.h + 20)
        && !h.sand.some((q) => Math.hypot(x - q.x, y - q.y) < q.r + 14)
        && !(h.boulders || []).some((q) => Math.hypot(x - q.x, y - q.y) < q.r + 24)
      if (clear) { s.hole = [x, y]; break }
    }
    setHoleIdx(idx); setStrokes(0)
  }, [])

  const reset = useCallback(() => {
    clearTimeout(nextHoleTimer.current)
    stateRef.current.totalStrokes = 0
    setTotalStrokes(0); setStatus('playing'); setRecord(null); setTouched(false)
    loadHole(0)
  }, [loadHole])

  useEffect(() => {
    reset()
    return () => clearTimeout(nextHoleTimer.current)
  }, [reset])

  useEffect(() => {
    try { const b = +(localStorage.getItem('golf-best') || 999); if (b < 999) setBest(b) } catch {}
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const s = stateRef.current
    const isBallMoving = () => Math.hypot(s.ball.vx, s.ball.vy) > 0.1
    const down = (e) => {
      if (isBallMoving() || s.holed) return
      e.preventDefault()
      s.aiming = true
      s.aimStart = s.aimEnd = viewRef.current.at(e)
      setTouched(true)
    }
    const move = (e) => {
      if (!s.aiming) return
      e.preventDefault()
      s.aimEnd = viewRef.current.at(e)
    }
    const up = () => {
      if (!s.aiming) return
      s.aiming = false
      const dx = s.aimStart[0] - s.aimEnd[0]
      const dy = s.aimStart[1] - s.aimEnd[1]
      const power = clamp(Math.hypot(dx, dy) / 8, 0, MAX_POWER)
      if (power < 1) return
      const ang = Math.atan2(dy, dx)
      s.ball.vx = Math.cos(ang) * power
      s.ball.vy = Math.sin(ang) * power
      s.lastShot = { x: s.ball.x, y: s.ball.y }
      s.strokes++
      setStrokes(s.strokes)
      beep(300, 0.05, 'square', 0.05)
    }
    canvas.addEventListener('mousedown', down)
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
    canvas.addEventListener('touchstart', down, { passive: false })
    canvas.addEventListener('touchmove', move, { passive: false })
    canvas.addEventListener('touchend', up)
    return () => {
      canvas.removeEventListener('mousedown', down)
      window.removeEventListener('mousemove', move)
      window.removeEventListener('mouseup', up)
      canvas.removeEventListener('touchstart', down)
      canvas.removeEventListener('touchmove', move)
      canvas.removeEventListener('touchend', up)
    }
  }, [beep])

  useEffect(() => {
    let raf
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const s = stateRef.current
    const view = viewRef.current = stageCanvas(canvas, W, H, { box: [30, 30, W - 60, H - 60], turn: true, redraw: () => draw() })
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    s.reduced = mq.matches

    const addParticles = (x, y, n, color) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2
        const sp = 1 + Math.random() * 3
        s.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 25, color })
      }
    }

    const dimples = []
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      dimples.push([Math.cos(a) * BALL_R * 0.5, Math.sin(a) * BALL_R * 0.5])
    }

    const step = () => {
      const hole = HOLES[s.holeIndex]
      const ball = s.ball
      const wm = cfgRef.current.windMul ?? 1
      // Scaled by speed: a constant push kept the ball drifting forever, and you
      // can only shoot once it has stopped.
      const push = Math.min(1, Math.hypot(ball.vx, ball.vy) / 8) * wm
      ball.vx += hole.wind[0] * push; ball.vy += hole.wind[1] * push
      let inSand = false
      for (const sa of hole.sand) if (Math.hypot(ball.x - sa.x, ball.y - sa.y) < sa.r) { inSand = true; break }
      const fric = inSand ? (cfgRef.current.sandFriction ?? SAND_FRICTION) : FRICTION
      ball.vx *= fric; ball.vy *= fric
      const speed = Math.hypot(ball.vx, ball.vy)
      if (speed < 0.05) { ball.vx = 0; ball.vy = 0 }
      const subs = speed > 6 ? 3 : (speed > 2 ? 2 : 1)
      for (let sub = 0; sub < subs; sub++) {
        ball.x += ball.vx / subs; ball.y += ball.vy / subs
        for (const [x1, y1, x2, y2] of hole.walls) {
          const hit = segCircle(x1, y1, x2, y2, ball.x, ball.y, BALL_R)
          if (hit) {
            const [nx, ny, pen] = hit
            ball.x += nx * pen; ball.y += ny * pen
            const vdot = ball.vx * nx + ball.vy * ny
            if (vdot < 0) {
              ball.vx -= 1.7 * vdot * nx; ball.vy -= 1.7 * vdot * ny
              ball.vx *= 0.85; ball.vy *= 0.85
              addParticles(ball.x, ball.y, 3, '#a3e635')
              if (!s.reduced) s.shake = Math.min(s.shake + 2, 5)
              beep(200, 0.04, 'triangle', 0.04)
            }
          }
        }
        if (hole.boulders) {
          for (const b of hole.boulders) {
            const dx = ball.x - b.x, dy = ball.y - b.y
            const d = Math.hypot(dx, dy)
            if (d < b.r + BALL_R) {
              const nx = dx / (d || 1), ny = dy / (d || 1)
              const pen = b.r + BALL_R - d
              ball.x += nx * pen; ball.y += ny * pen
              const vdot = ball.vx * nx + ball.vy * ny
              if (vdot < 0) { ball.vx -= 1.7 * vdot * nx; ball.vy -= 1.7 * vdot * ny; ball.vx *= 0.85; ball.vy *= 0.85 }
              addParticles(ball.x, ball.y, 4, '#94a3b8')
            }
          }
        }
      }

      for (const w of hole.water) {
        if (ball.x > w.x && ball.x < w.x + w.w && ball.y > w.y && ball.y < w.y + w.h) {
          addParticles(ball.x, ball.y, 20, '#38bdf8')
          if (!s.reduced) s.shake = 8
          ball.x = s.lastShot.x; ball.y = s.lastShot.y
          ball.vx = 0; ball.vy = 0
          s.strokes += cfgRef.current.waterPenalty ?? 1; setStrokes(s.strokes)
          beep(150, 0.3, 'sine', 0.06)
          break
        }
      }

      const dh = Math.hypot(ball.x - s.hole[0], ball.y - s.hole[1])
      if (dh < HOLE_R && speed < 6 && !s.holed) {
        s.holed = true
        ball.x = s.hole[0]; ball.y = s.hole[1]
        ball.vx = 0; ball.vy = 0
        s.banner = 90
        s.totalStrokes += s.strokes
        setTotalStrokes(s.totalStrokes)
        addParticles(s.hole[0], s.hole[1], 30, '#fbbf24')
        if (!s.reduced) s.shake = 10
        beep(880, 0.2, 'triangle', 0.08)
        setTimeout(() => beep(1200, 0.15, 'triangle', 0.08), 150)
        nextHoleTimer.current = setTimeout(() => {
          if (s.holeIndex < HOLES.length - 1) loadHole(s.holeIndex + 1)
          else {
            setStatus('won')
            if (s.totalStrokes < best) {
              setBest(s.totalStrokes)
              setRecord({ label: 'New best round', was: best === 999 ? null : `${best} strokes` })
              try { localStorage.setItem('golf-best', String(s.totalStrokes)) } catch {}
            }
          }
        }, 1200)
      }

      s.flagWave += 0.08
      if (s.banner > 0) s.banner--
      s.particles = s.particles.filter(p => {
        p.x += p.vx; p.y += p.vy; p.vx *= 0.94; p.vy *= 0.94; p.life--
        return p.life > 0
      })
      if (s.shake > 0) s.shake *= 0.88
    }

    const draw = () => {
      const shakeX = s.shake > 0.5 && !s.reduced ? (Math.random() - 0.5) * s.shake : 0
      const shakeY = s.shake > 0.5 && !s.reduced ? (Math.random() - 0.5) * s.shake : 0
      ctx.save(); ctx.translate(shakeX, shakeY)
      const hole = HOLES[s.holeIndex]
      const shade = view.turned ? [-5, 3] : [3, 5]
      view.stamp(ctx, 'course', s.holeIndex, (g) => {
        view.lay(g)
        const area = view.turned ? { left: W - view.bottom, top: view.left, w: view.h, h: view.w } : view
        drawCourse(g, hole, area, shade)
      })

      // Which way the wind blows, painted on the grass where no hole has its tee or cup
      const wind = (cfgRef.current.windMul ?? 1) > 0 && (hole.wind[0] || hole.wind[1]) ? hole.wind : null
      if (wind) {
        const text = Math.max(11, 12 * view.dot), [wx, wy] = view.place(300, 62)
        ctx.save(); ctx.translate(wx, wy)
        ctx.fillStyle = 'rgba(4,47,21,0.5)'
        ctx.beginPath(); ctx.roundRect(-text * 3.1, -text, text * 6.2, text * 2, text); ctx.fill()
        ctx.fillStyle = '#ecfccb'
        ctx.font = `600 ${text}px Poppins, sans-serif`; ctx.textAlign = 'left'
        ctx.fillText('Wind', -text * 0.5, text * 0.36)
        ctx.translate(-text * 1.7, 0)
        ctx.rotate(Math.atan2(wind[1], wind[0]) - (view.turned ? Math.PI / 2 : 0))
        ctx.scale(text / 12, text / 12)
        ctx.beginPath(); ctx.moveTo(-10, -1.6); ctx.lineTo(1, -1.6); ctx.lineTo(1, -6); ctx.lineTo(10, 0); ctx.lineTo(1, 6); ctx.lineTo(1, 1.6); ctx.lineTo(-10, 1.6); ctx.fill()
        ctx.restore()
      }

      ctx.save()
      view.lay(ctx)
      ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round'
      ctx.beginPath()
      for (const w of hole.water) for (let i = 0, n = Math.floor(w.w * w.h / 900); i < n; i++) {
        const x = w.x + 10 + pick(i + w.x) * (w.w - 34) + Math.sin(s.flagWave * 0.4 + i) * 3, y = w.y + 10 + pick(i + w.y + 40) * (w.h - 20)
        ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 4, y - 3, x + 8, y); ctx.quadraticCurveTo(x + 12, y + 3, x + 16, y)
      }
      ctx.stroke()
      const cup = ctx.createLinearGradient(s.hole[0], s.hole[1] - HOLE_R, s.hole[0], s.hole[1] + HOLE_R)
      cup.addColorStop(0, '#010403'); cup.addColorStop(1, '#1f3a2a')
      ctx.fillStyle = cup
      ctx.beginPath(); ctx.arc(s.hole[0], s.hole[1], HOLE_R, 0, Math.PI * 2); ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 1.6; ctx.stroke()
      ctx.restore()

      const [fx, fy] = view.place(...s.hole)
      const lean = Math.sin(s.flagWave) * 1.2
      ctx.strokeStyle = 'rgba(2,30,10,0.35)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + 18, fy + 12); ctx.stroke()
      ctx.strokeStyle = '#f8fafc'
      ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + lean, fy - 44); ctx.stroke()
      const flap = Math.sin(s.flagWave * 1.6) * 2.5
      ctx.fillStyle = '#ef4444'
      ctx.beginPath(); ctx.moveTo(fx + lean, fy - 45); ctx.quadraticCurveTo(fx + 12, fy - 45 + flap, fx + 25, fy - 37 + flap); ctx.quadraticCurveTo(fx + 12, fy - 33 + flap, fx + lean * 0.7, fy - 29); ctx.fill()

      ctx.save()
      view.lay(ctx)
      if (s.aiming) {
        const dx = s.aimStart[0] - s.aimEnd[0], dy = s.aimStart[1] - s.aimEnd[1]
        const pct = clamp(Math.hypot(dx, dy) / 8, 0, MAX_POWER) / MAX_POWER
        const colour = pct > 0.7 ? '#f43f5e' : pct > 0.4 ? '#fbbf24' : '#f7fee7'
        ctx.lineCap = 'round'
        if (pct * MAX_POWER >= 1) {
          ctx.strokeStyle = colour; ctx.lineWidth = 3.4
          ctx.setLineDash([0.1, 9])
          ctx.beginPath(); ctx.moveTo(s.ball.x, s.ball.y); ctx.lineTo(s.ball.x + dx * 2, s.ball.y + dy * 2); ctx.stroke()
          ctx.setLineDash([])
        }
        const top = view.turned ? 0 : -Math.PI / 2
        ctx.strokeStyle = 'rgba(2,30,10,0.45)'; ctx.lineWidth = 6
        ctx.beginPath(); ctx.arc(s.ball.x, s.ball.y, 19, 0, Math.PI * 2); ctx.stroke()
        ctx.strokeStyle = colour; ctx.lineWidth = 4
        ctx.beginPath(); ctx.arc(s.ball.x, s.ball.y, 19, top, top + Math.PI * 2 * pct); ctx.stroke()
      }

      const bx = s.ball.x, by = s.ball.y
      ctx.fillStyle = 'rgba(2,30,10,0.4)'
      ctx.beginPath(); ctx.arc(bx + shade[0] * 0.8, by + shade[1] * 0.8, BALL_R, 0, Math.PI * 2); ctx.fill()
      const grad = ctx.createRadialGradient(bx - 2, by - 2, 1, bx, by, BALL_R)
      grad.addColorStop(0, '#ffffff'); grad.addColorStop(1, '#cbd5e1')
      ctx.fillStyle = grad
      ctx.beginPath(); ctx.arc(bx, by, BALL_R, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = 'rgba(0,0,0,0.15)'
      dimples.forEach(([dx, dy]) => {
        ctx.beginPath(); ctx.arc(bx + dx * 0.7, by + dy * 0.7, 1.2, 0, Math.PI * 2); ctx.fill()
      })

      s.particles.forEach(p => {
        ctx.fillStyle = p.color; ctx.globalAlpha = clamp(p.life / 25, 0, 1)
        ctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3)
      })
      ctx.globalAlpha = 1

      ctx.restore()

      // The name of the hole as you come to it, and how you did when the ball is in
      if (s.banner > 0) {
        const big = Math.min(34 * view.dot, view.w * 0.085), x = view.left + view.w / 2, y = view.top + view.h * 0.36
        const title = s.holed ? called(s.strokes, hole.par) : hole.name
        const text = s.holed ? `${s.strokes} ${s.strokes === 1 ? 'stroke' : 'strokes'}, par ${hole.par}` : `Hole ${s.holeIndex + 1}, par ${hole.par}`
        ctx.globalAlpha = Math.min(1, s.banner / 25)
        ctx.textAlign = 'center'
        ctx.font = `800 ${big}px Poppins, sans-serif`
        const wide = Math.max(ctx.measureText(title).width + big * 1.6, big * 6)
        ctx.fillStyle = 'rgba(3,30,14,0.82)'
        ctx.beginPath(); ctx.roundRect(x - wide / 2, y - big * 1.35, wide, big * 2.5, big * 0.5); ctx.fill()
        ctx.fillStyle = s.holed ? '#fde047' : '#fff'
        ctx.fillText(title, x, y - big * 0.1)
        ctx.font = `600 ${big * 0.5}px Poppins, sans-serif`
        ctx.fillStyle = '#d9f99d'
        ctx.fillText(text, x, y + big * 0.72)
        ctx.globalAlpha = 1
      }
      ctx.restore()
    }

    const steps = fixedSteps()
    const loop = (now) => {
      for (let n = steps(now); n > 0; n--) if (!paused && status === 'playing') step()
      draw()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { cancelAnimationFrame(raf); view.stop() }
  }, [paused, status, best, loadHole, beep])

  return (
    <GameShell
      title="Mini Golf"
      category="Physics"
      score={totalStrokes + (stateRef.current.holed ? 0 : strokes)}
      best={best === 999 ? '—' : best}
      scoreLabel="Strokes"
      bestLabel="Best round"
      trackBest={false}
      newBest={record}
      levelLabel="Hole"
      level={`${holeIdx + 1}/${HOLES.length}`}
      status={paused ? 'paused' : status}
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn(v => !v)}
      onPause={() => setPaused(p => !p)}
      onRestart={reset}
      extraStats={
        <>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Par</span>
            <span className="text-xl sm:text-2xl font-bold tabular-nums text-emerald-300">{HOLES[holeIdx].par}</span>
          </div>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">This hole</span>
            <span className="text-xl sm:text-2xl font-bold tabular-nums text-amber-300">{strokes}</span>
          </div>
        </>
      }
      controls={[
        { key: 'Drag', label: 'Pull back to aim + power' },
        { key: 'Release', label: 'Strike ball' },
      ]}
      rules={RULES}
      difficulty={shellDifficulty}
      onDifficultyChange={setShellDifficulty}
      difficultyModes={['Easy', 'Medium', 'Hard', 'Custom']}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      overlay={status === 'won' ? (
        <GameOverlay won title="All nine holes played" stats={[['Strokes', totalStrokes], ['Best round', best === 999 ? '—' : best]]} action="Play again" onAction={reset} />
      ) : null}
    >
      <canvas ref={canvasRef} style={fillStage} />
      {status === 'playing' && !touched && holeIdx === 0 && <StartHint low tap="Drag back and let go" keys="Drag back and let go" />}
    </GameShell>
  )
}
