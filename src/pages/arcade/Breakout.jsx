// Breakout — full brick breaker with power-ups, 20 levels, particles,
// screen shake, ball trail. The world is 800×600; sharpCanvas draws it at
// the size the board has on screen.
//
// Controls:
//   • ← → / A D           — move paddle
//   • Enter / ↑ / W       — launch ball / fire laser
//   • Drag anywhere on the stage — move paddle, tap to launch
//   • Space               — pause (handled by GameShell)
//
// Game-feel details beyond the base spec:
//   • Ball leaves a fading 14-position trail.
//   • Bricks are rounded, shaded and grow cracks at low HP.
//   • Power-ups fall as spinning capsules that must be caught with the
//     paddle. Types: MULTI, WIDE, LASER, SLOW, +1 LIFE, +500.
//   • Screen shake ramps with impact strength; killed by reduced-motion.
//   • Chromatic flash on level clear.

import { useEffect, useMemo, useRef, useState, useCallback } from 'react'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import { backdrop, boardFont, glow, say, stamps, textSize } from '../../components/arcade/canvasArt'
import { fitBoard } from '../../components/arcade/fitBoard'
import sharpCanvas from '../../components/arcade/sharpCanvas'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { getSfx } from '../../components/arcade/sfx'

const RULES = [
  { heading: 'Goal', body: 'Clear every brick on all 20 levels without letting the ball fall off the bottom. Beating level 20 wins the game.' },
  { heading: 'Controls', body: 'Arrow keys or A / D move the paddle. Enter, ↑ or W launches the ball from the paddle and fires lasers when the laser power-up is active. On touch devices, drag anywhere on the playfield to move the paddle and tap to launch.' },
  { heading: 'Scoring', body: 'Each brick is worth 20 × its starting HP (a 3-HP brick pays 60). The +500 power-up drops a flat bonus. Your best score is kept in this browser.' },
  { heading: 'Power-ups', body: 'Bricks have a 14% chance to drop a capsule (20% on Easy, 8% on Hard). Catch it with the paddle to trigger the effect:\n• MULTI (M) — split each ball into three, up to 6 new balls.\n• WIDE (W) — enlarges the paddle for ~12 s.\n• LASER (L) — fires paired lasers for ~10 s.\n• SLOW (S) — slows the ball to 60% for ~10 s.\n• +1 LIFE (+) — extra life, capped at 6.\n• +500 ($) — flat point bonus.' },
  { heading: 'Levels & bricks', body: 'Each level uses a hand-crafted layout (checker, pyramid, arches, boss wall, etc.). Higher-HP bricks glow different colours and crack visibly as you damage them.' },
  { heading: 'Lives', body: 'You start with 3 lives. You lose a life only when the last ball in play drops. Running out ends the game — surviving all 20 layouts wins.' },
  { heading: 'Difficulty', body: 'Easy widens the paddle to 140 px, lowers the top ball speed, removes one row of bricks and drops more power-ups. Hard shrinks the paddle to 70 px, raises the top speed, uses 8 rows and drops fewer power-ups. Custom sets paddle width, top speed, brick rows and power-up chance.' },
]

const DIFFICULTIES = {
  Easy:   { paddleW: 140, ballSpeedMax: 7,  brickRows: 5, powerChance: 0.20 },
  Medium: { paddleW: 100, ballSpeedMax: 9,  brickRows: 6, powerChance: 0.14 },
  Hard:   { paddleW: 70,  ballSpeedMax: 11, brickRows: 8, powerChance: 0.08 },
}

const CUSTOM_SCHEMA = {
  paddleW:      { label: 'Paddle width',    min: 40,  max: 200, step: 10,   default: 100 },
  ballSpeedMax: { label: 'Ball speed cap',  min: 4,   max: 14,  step: 1,    default: 9 },
  brickRows:    { label: 'Brick rows',      min: 3,   max: 10,  step: 1,    default: 6 },
  powerChance:  { label: 'Power-up chance', min: 0,   max: 0.5, step: 0.02, default: 0.14 },
}

const W = 800
const H = 600
const PADDLE_Y   = H - 40
const PADDLE_W   = 100 // baseline paddle used inside pre-computed level layouts
const PADDLE_H   = 14
const BALL_R     = 7
const BRICK_ROWS = 6
const BRICK_COLS = 12
const BRICK_W    = 58
const BRICK_H    = 22
const BRICK_TOP  = 70
const BRICK_GAP  = 4
const BRICK_LEFT = (W - (BRICK_COLS * (BRICK_W + BRICK_GAP) - BRICK_GAP)) / 2

const POWER_TYPES = ['multi', 'wide', 'laser', 'slow', 'life', 'points']

// Twenty distinct layouts.
const LEVELS = (() => {
  const out = []
  const empty = () => Array.from({ length: BRICK_ROWS }, () => Array(BRICK_COLS).fill(0))
  const fill = (fn) => {
    const g = empty()
    for (let r = 0; r < BRICK_ROWS; r++)
      for (let c = 0; c < BRICK_COLS; c++)
        g[r][c] = fn(r, c)
    return g
  }
  out.push(fill((r) => 1 + Math.floor(r / 2)))                                    // 1: full
  out.push(fill((r, c) => (r + c) % 2 === 0 ? 1 + (r % 3) : 0))                    // 2: checker
  out.push(fill((r, c) => (c >= r && c < BRICK_COLS - r) ? 1 + r : 0))             // 3: pyramid
  out.push(fill((r, c) => (c < r + 1 || c >= BRICK_COLS - r - 1) ? 0 : 1 + (BRICK_ROWS - r))) // 4: inv-pyramid
  out.push(fill((r) => r < 3 ? 2 + r : 0))                                         // 5: top-heavy
  out.push(fill((r, c) => (c === Math.floor(BRICK_COLS / 2) || c === Math.floor(BRICK_COLS / 2) - 1 || r === Math.floor(BRICK_ROWS / 2)) ? 2 : 0)) // 6: cross
  out.push(fill((r, c) => ((r + c) % 3 === 0) ? 1 + (r % 3) : 0))                  // 7: zigzag
  out.push(fill((r, c) => {                                                        // 8: arches
    const localC = c % (BRICK_COLS / 2)
    return ((BRICK_COLS / 2 - localC - 1 >= r) && (localC >= r)) ? 1 + r : 0
  }))
  out.push(fill((r, c) => {                                                        // 9: heart-ish
    const d = Math.abs(c - BRICK_COLS / 2 + 0.5)
    return (d + r * 0.8 < 5.5) ? 2 + Math.floor(r / 2) : 0
  }))
  out.push(fill((r, c) => 1 + ((c + r) % 4)))                                       // 10: hp waves
  out.push(fill((r, c) => c % 3 !== 0 ? 2 : 0))                                     // 11: gaps
  out.push(fill((r, c) => (Math.abs(r - (BRICK_ROWS / 2 - 0.5)) + Math.abs(c - (BRICK_COLS / 2 - 0.5)) * 0.6 < 3) ? 2 + r : 0)) // 12: diamond
  out.push(fill((r) => r % 2 === 0 ? 3 : 1))                                        // 13: stripes
  out.push(fill((r, c) => (r === 2 && c > 3 && c < 8) ? 0 : (2 + (r % 3))))          // 14: window
  out.push(fill((r, c) => (c + r) % 4 < 2 ? 2 : 0))                                  // 15: chevrons
  out.push(fill((r) => 3 + Math.floor(r / 2)))                                       // 16: wall
  out.push(fill((r, c) => r < 2 || r > 3 ? 3 : (c % 2 === 0 ? 3 : 0)))                // 17: banded
  out.push(fill((r, c) => ((r === 0 || r === BRICK_ROWS - 1) && c >= 1 && c <= 10) || (c === 1 && r > 0 && r < BRICK_ROWS - 1) ? 3 : 0)) // 18: B
  out.push(fill((r, c) => (r === c) || (r + c === BRICK_COLS - 1) || (r === 0) ? 4 : 0)) // 19: pinwheel
  out.push(fill(() => 5))                                                             // 20: boss
  return out
})()

// Light, middle and shade of a brick, by the hits it takes when new.
const HP_COLORS = {
  1: ['#f97316', '#ea580c', '#c2410c'],
  2: ['#f43f5e', '#e11d48', '#9f1239'],
  3: ['#d946ef', '#c026d3', '#86198f'],
  4: ['#22d3ee', '#0891b2', '#155e75'],
  5: ['#a3e635', '#65a30d', '#365314'],
  6: ['#fbbf24', '#d97706', '#78350f'],
  7: ['#e2e8f0', '#94a3b8', '#475569'],
}

const POWER_LOOKS = {
  multi:  { label: 'M', color: '#f0abfc' },
  wide:   { label: 'W', color: '#a3e635' },
  laser:  { label: 'L', color: '#22d3ee' },
  slow:   { label: 'S', color: '#93c5fd' },
  life:   { label: '+', color: '#4ade80' },
  points: { label: '$', color: '#fde68a' },
}

const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
const upDown = (g, y, h, ...colors) => {
  const l = g.createLinearGradient(0, y, 0, y + h)
  colors.forEach((c, i) => l.addColorStop(i / (colors.length - 1), c))
  return l
}

// The hall behind the bricks: warm light from above, a floor that glows red
// where the ball is lost, and a frame on the three sides it bounces off.
const hall = backdrop((g) => {
  g.fillStyle = upDown(g, 0, H, '#231238', '#130c26', '#090714')
  g.fillRect(0, 0, W, H)
  glow(g, W / 2, 40, 460, '#7c3aed', 0.34)
  glow(g, 60, 60, 330, '#e11d48', 0.3)
  glow(g, W - 60, 90, 330, '#0e7490', 0.36)
  g.fillStyle = '#ffffff'
  for (let y = 20; y < H; y += 40) {
    for (let x = 20; x < W; x += 40) {
      g.globalAlpha = 0.09 * (1 - y / H) + 0.02
      g.beginPath(); g.arc(x, y, 1.1, 0, Math.PI * 2); g.fill()
    }
  }
  g.globalAlpha = 1
  g.fillStyle = upDown(g, H - 60, 60, 'rgba(244,63,94,0)', 'rgba(244,63,94,0.26)')
  g.fillRect(0, H - 60, W, 60)
  g.strokeStyle = upDown(g, 0, H, 'rgba(240,171,252,0.6)', 'rgba(240,171,252,0.22)', 'rgba(240,171,252,0)')
  g.lineWidth = 3
  g.beginPath(); g.moveTo(1.5, H); g.lineTo(1.5, 1.5); g.lineTo(W - 1.5, 1.5); g.lineTo(W - 1.5, H); g.stroke()
})

const EDGE = 4 // room for the shadow around a brick
const paintBrick = ([light, mid, dark]) => (g) => {
  g.translate(EDGE, EDGE)
  g.fillStyle = 'rgba(0,0,0,0.4)'
  box(g, 1, 3, BRICK_W, BRICK_H, 5); g.fill()
  g.fillStyle = upDown(g, 0, BRICK_H, light, mid, dark)
  box(g, 0, 0, BRICK_W, BRICK_H, 5); g.fill()
  g.fillStyle = upDown(g, 0, BRICK_H * 0.5, 'rgba(255,255,255,0.5)', 'rgba(255,255,255,0.06)')
  box(g, 2, 1.6, BRICK_W - 4, BRICK_H * 0.46, 3.5); g.fill()
  g.lineWidth = 1
  g.strokeStyle = 'rgba(255,255,255,0.22)'
  box(g, 0.5, 0.5, BRICK_W - 1, BRICK_H - 1, 4.5); g.stroke()
}
const paintCracks = (deep) => (g) => {
  for (const [color, dx] of [['rgba(255,255,255,0.35)', 1], ['rgba(20,6,20,0.75)', 0]]) {
    g.strokeStyle = color
    g.lineWidth = 1.4
    g.lineJoin = 'round'
    g.beginPath()
    g.moveTo(12 + dx, 1.5); g.lineTo(19 + dx, 8); g.lineTo(27 + dx, 12); g.lineTo(33 + dx, 11); g.lineTo(46 + dx, BRICK_H - 1.5)
    g.moveTo(27 + dx, 12); g.lineTo(23 + dx, BRICK_H - 1.5)
    if (deep) {
      g.moveTo(33 + dx, 1.5); g.lineTo(33 + dx, 11); g.moveTo(1.5, 14 + dx); g.lineTo(19 + dx, 8)
      g.moveTo(39 + dx, 16); g.lineTo(BRICK_W - 1.5, 9 + dx)
    }
    g.stroke()
  }
}
const paintPaddle = (w, laser) => (g) => {
  g.fillStyle = 'rgba(0,0,0,0.45)'
  box(g, 1, 7, w - 2, PADDLE_H, 7); g.fill()
  g.fillStyle = upDown(g, 4, PADDLE_H, '#fde68a', '#f59e0b', '#92400e')
  box(g, 0, 4, w, PADDLE_H, 7); g.fill()
  // Ends of another metal, so its width is easy to see.
  g.save()
  box(g, 0, 4, w, PADDLE_H, 7); g.clip()
  g.fillStyle = upDown(g, 4, PADDLE_H, '#fecdd3', '#e11d48', '#7f1239')
  g.fillRect(0, 4, 13, PADDLE_H); g.fillRect(w - 13, 4, 13, PADDLE_H)
  g.fillStyle = 'rgba(0,0,0,0.35)'
  g.fillRect(13, 4, 1.4, PADDLE_H); g.fillRect(w - 14.4, 4, 1.4, PADDLE_H)
  g.restore()
  g.fillStyle = 'rgba(255,255,255,0.5)'
  box(g, 5, 5.6, w - 10, 3, 1.5); g.fill()
  if (!laser) return
  g.fillStyle = '#22d3ee'
  box(g, 7, 0, 6, 6, 2); g.fill()
  box(g, w - 13, 0, 6, 6, 2); g.fill()
}
const paintBall = (g) => {
  const l = g.createRadialGradient(BALL_R - 2.4, BALL_R - 2.6, 0.5, BALL_R, BALL_R, BALL_R)
  l.addColorStop(0, '#ffffff'); l.addColorStop(0.5, '#fef3c7'); l.addColorStop(1, '#f59e0b')
  g.fillStyle = l
  g.beginPath(); g.arc(BALL_R, BALL_R, BALL_R, 0, Math.PI * 2); g.fill()
}
const paintCapsule = (color) => (g) => {
  g.fillStyle = 'rgba(0,0,0,0.4)'
  box(g, 1, 2, 28, 16, 8); g.fill()
  g.fillStyle = color
  box(g, 0, 0, 28, 16, 8); g.fill()
  g.fillStyle = upDown(g, 0, 16, 'rgba(255,255,255,0.65)', 'rgba(255,255,255,0)', 'rgba(0,0,0,0.3)')
  box(g, 0, 0, 28, 16, 8); g.fill()
}

export default function Breakout() {
  const canvasRef = useRef(null)
  const areaRef = useRef(null)
  const sfx = useRef(getSfx()).current

  const [score, setScore] = useState(0)
  const [status, setStatus] = useState('ready') // ready | playing | paused | over | won
  const [level, setLevel] = useState(1)
  const [lives, setLives] = useState(3)
  const [soundOn, setSoundOn] = useState(true)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('breakout'))
  const [customValues, setCustomValues] = useState(() => savedCustom('breakout', CUSTOM_SCHEMA))
  const cfg = useMemo(
    () => difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty] || DIFFICULTIES.Medium,
    [difficulty, customValues],
  )
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])

  const stateRef = useRef({
    paddle: { x: W / 2 - PADDLE_W / 2, w: PADDLE_W, laserCd: 0, wideT: 0, laserT: 0 },
    balls: [],
    bricks: [],
    powers: [],
    lasers: [],
    particles: [],
    popups: [],
    shake: 0,
    keys: { left: false, right: false, fire: false },
    pointerX: null,
    slowT: 0,
    flashT: 0,
    started: false,
    reduced: false,
  })

  useEffect(() => { sfx.setEnabled(soundOn) }, [soundOn, sfx])

  const buildLevel = useCallback((lvIdx) => {
    const layout = LEVELS[lvIdx % LEVELS.length]
    const rows = Math.max(3, Math.min(10, Math.round(cfgRef.current.brickRows || BRICK_ROWS)))
    const bricks = []
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < BRICK_COLS; c++) {
        const hp = layout[r % BRICK_ROWS][c] // rows past the sixth repeat the layout
        if (!hp) continue
        bricks.push({
          x: BRICK_LEFT + c * (BRICK_W + BRICK_GAP),
          y: BRICK_TOP + r * (BRICK_H + BRICK_GAP),
          w: BRICK_W, h: BRICK_H,
          hp, maxHp: hp, alive: true,
        })
      }
    }
    return bricks
  }, [])

  const resetBallPaddle = useCallback((s) => {
    const pw = cfgRef.current.paddleW || PADDLE_W
    s.paddle = { x: W / 2 - pw / 2, w: pw, laserCd: 0, wideT: 0, laserT: 0 }
    s.balls = [{ x: W / 2, y: PADDLE_Y - BALL_R - 1, vx: 0, vy: 0, stuck: true, trail: [] }]
    s.powers = []
    s.lasers = []
    s.slowT = 0
    s.started = false
  }, [])

  const startLevel = useCallback((lvIdx) => {
    const s = stateRef.current
    s.bricks = buildLevel(lvIdx)
    resetBallPaddle(s)
    s.particles = []
    s.popups = []
    s.shake = 0
    s.flashT = 0
  }, [buildLevel, resetBallPaddle])

  const clearTimer = useRef(0)
  useEffect(() => () => clearTimeout(clearTimer.current), [])

  const reset = useCallback(() => {
    clearTimeout(clearTimer.current); clearTimer.current = 0
    setScore(0); setLevel(1); setLives(3); setStatus('ready')
    startLevel(0)
  }, [startLevel])

  useEffect(() => { startLevel(0) }, [startLevel])

  // Keyboard input.
  useEffect(() => {
    const s = stateRef.current
    const kd = (e) => {
      if (e.key === 'ArrowLeft'  || e.key === 'a' || e.key === 'A') s.keys.left  = true
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') s.keys.right = true
      // Keys take over from a resting mouse, which kept pulling the paddle back.
      if (s.keys.left || s.keys.right) s.pointerX = null
      // Enter / ↑ / W handle launch + laser fire. Space is left to the shell for pause.
      if (e.code === 'Enter' || e.code === 'ArrowUp' || e.code === 'KeyW') { s.keys.fire = true; e.preventDefault() }
    }
    const ku = (e) => {
      if (e.key === 'ArrowLeft'  || e.key === 'a' || e.key === 'A') s.keys.left  = false
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') s.keys.right = false
      if (e.code === 'Enter' || e.code === 'ArrowUp' || e.code === 'KeyW') s.keys.fire = false
    }
    window.addEventListener('keydown', kd)
    window.addEventListener('keyup', ku)
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku) }
  }, [])

  useEffect(() => sharpCanvas(canvasRef.current, W, H), [])

  // Pointer / touch: on the whole stage, so a finger can steer from below the
  // board and does not cover the ball.
  useEffect(() => {
    const canvas = canvasRef.current, area = areaRef.current
    const move = (e) => {
      const rect = canvas.getBoundingClientRect()
      const clientX = e.touches ? e.touches[0].clientX : e.clientX
      stateRef.current.pointerX = (clientX - rect.left) / rect.width * W
    }
    const tap = (e) => {
      move(e) // a finger that lands without sliding steers too
      const s = stateRef.current
      s.keys.fire = true
      setTimeout(() => { s.keys.fire = false }, 120)
    }
    area.addEventListener('mousemove', move)
    area.addEventListener('touchmove', move, { passive: true })
    area.addEventListener('mousedown', tap)
    area.addEventListener('touchstart', tap, { passive: true })
    return () => {
      area.removeEventListener('mousemove', move)
      area.removeEventListener('touchmove', move)
      area.removeEventListener('mousedown', tap)
      area.removeEventListener('touchstart', tap)
    }
  }, [])

  // Ready→Playing on first launch input.
  useEffect(() => {
    if (status !== 'ready') return
    const id = setInterval(() => {
      if (stateRef.current.keys.fire) setStatus('playing')
    }, 60)
    return () => clearInterval(id)
  }, [status])

  // Main loop.
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const stamp = stamps()
    const byTouch = window.matchMedia('(pointer: coarse)').matches
    let raf = 0
    let last = performance.now()

    stateRef.current.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const spawnPower = (x, y) => {
      const type = POWER_TYPES[Math.floor(Math.random() * POWER_TYPES.length)]
      stateRef.current.powers.push({ x, y, vy: 1.6, type, rot: 0 })
    }
    const spawnParticles = (x, y, color, n = 20, speed = 3) => {
      const s = stateRef.current
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2
        const v = 0.5 + Math.random() * speed
        s.particles.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
          life: 1, decay: 0.02 + Math.random() * 0.03,
          size: 1 + Math.random() * 2.5, color,
        })
      }
    }
    const popup = (x, y, text, color = '#fef3c7') => stateRef.current.popups.push({ x, y, t: 1, text, color })
    const shake = (v) => {
      if (stateRef.current.reduced) return
      stateRef.current.shake = Math.min(24, stateRef.current.shake + v)
    }

    const applyPower = (type) => {
      const s = stateRef.current
      if (type === 'multi') {
        const newBalls = []
        s.balls.forEach((b) => {
          if (b.stuck) return
          const speed = Math.hypot(b.vx, b.vy)
          for (const angle of [-0.4, 0.4]) {
            const a = Math.atan2(b.vy, b.vx) + angle
            newBalls.push({ x: b.x, y: b.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, trail: [] })
          }
        })
        s.balls.push(...newBalls.slice(0, 6))
        popup(s.paddle.x + s.paddle.w / 2, PADDLE_Y - 12, '+MULTI', '#f0abfc')
        sfx.chirp()
      } else if (type === 'wide') {
        s.paddle.w = (cfgRef.current.paddleW || PADDLE_W) * 1.7
        s.paddle.wideT = 12
        popup(s.paddle.x + s.paddle.w / 2, PADDLE_Y - 12, 'WIDE', '#a3e635')
        sfx.pop()
      } else if (type === 'laser') {
        s.paddle.laserT = 10
        popup(s.paddle.x + s.paddle.w / 2, PADDLE_Y - 12, 'LASER', '#22d3ee')
        sfx.pop()
      } else if (type === 'slow') {
        s.slowT = 10
        popup(s.paddle.x + s.paddle.w / 2, PADDLE_Y - 12, 'SLOW', '#93c5fd')
        sfx.pop()
      } else if (type === 'life') {
        setLives((v) => Math.min(v + 1, 6))
        popup(s.paddle.x + s.paddle.w / 2, PADDLE_Y - 12, '+1 LIFE', '#4ade80')
        sfx.coin()
      } else if (type === 'points') {
        setScore((v) => v + 500)
        popup(s.paddle.x + s.paddle.w / 2, PADDLE_Y - 12, '+500', '#fde68a')
        sfx.coin()
      }
    }

    const tick = (now) => {
      let dt = (now - last) / 16.666
      last = now
      if (dt > 3) dt = 3
      const s = stateRef.current

      if (status === 'playing') {
        const spd = 8 * dt
        if (s.keys.left)  s.paddle.x -= spd
        if (s.keys.right) s.paddle.x += spd
        if (s.pointerX != null) {
          const target = s.pointerX - s.paddle.w / 2
          s.paddle.x += (target - s.paddle.x) * Math.min(1, 0.3 * dt)
        }
        s.paddle.x = Math.max(0, Math.min(W - s.paddle.w, s.paddle.x))

        if (s.paddle.wideT > 0) { s.paddle.wideT -= dt / 60; if (s.paddle.wideT <= 0) s.paddle.w = cfgRef.current.paddleW || PADDLE_W }
        if (s.paddle.laserT > 0) s.paddle.laserT -= dt / 60
        if (s.slowT > 0)         s.slowT -= dt / 60
        if (s.paddle.laserCd > 0) s.paddle.laserCd -= dt

        if (s.paddle.laserT > 0 && s.keys.fire && s.paddle.laserCd <= 0) {
          s.lasers.push({ x: s.paddle.x + 10, y: PADDLE_Y - 10, vy: -9 })
          s.lasers.push({ x: s.paddle.x + s.paddle.w - 10, y: PADDLE_Y - 10, vy: -9 })
          s.paddle.laserCd = 8
          sfx.laser()
        }

        if (s.keys.fire) {
          s.balls.forEach((b) => {
            if (b.stuck) {
              b.stuck = false
              b.vx = (Math.random() - 0.5) * 3
              b.vy = -5
              s.started = true
              sfx.pop()
            }
          })
        }

        const speedMul = s.slowT > 0 ? 0.6 : 1
        for (const b of s.balls) {
          if (b.stuck) {
            b.x = s.paddle.x + s.paddle.w / 2
            b.y = PADDLE_Y - BALL_R - 1
            continue
          }
          b.trail.push({ x: b.x, y: b.y })
          if (b.trail.length > 14) b.trail.shift()

          b.x += b.vx * dt * speedMul
          b.y += b.vy * dt * speedMul

          if (b.x < BALL_R) { b.x = BALL_R; b.vx *= -1; sfx.hit() }
          if (b.x > W - BALL_R) { b.x = W - BALL_R; b.vx *= -1; sfx.hit() }
          if (b.y < BALL_R) { b.y = BALL_R; b.vy *= -1; sfx.hit() }

          if (b.vy > 0 &&
              b.y + BALL_R > PADDLE_Y && b.y - BALL_R < PADDLE_Y + PADDLE_H &&
              b.x > s.paddle.x - BALL_R && b.x < s.paddle.x + s.paddle.w + BALL_R) {
            const hit = (b.x - (s.paddle.x + s.paddle.w / 2)) / (s.paddle.w / 2)
            const speed = Math.min(cfgRef.current.ballSpeedMax || 9, Math.hypot(b.vx, b.vy) * 1.02)
            const angle = hit * 1.05 - Math.PI / 2
            b.vx = Math.cos(angle) * speed
            b.vy = Math.sin(angle) * speed
            b.y = PADDLE_Y - BALL_R - 1
            shake(2)
            sfx.pop()
          }

          for (const br of s.bricks) {
            if (!br.alive) continue
            if (b.x + BALL_R > br.x && b.x - BALL_R < br.x + br.w &&
                b.y + BALL_R > br.y && b.y - BALL_R < br.y + br.h) {
              const dx = Math.min(b.x - br.x, br.x + br.w - b.x)
              const dy = Math.min(b.y - br.y, br.y + br.h - b.y)
              if (dx < dy) b.vx *= -1
              else         b.vy *= -1
              br.hp -= 1
              if (br.hp <= 0) {
                br.alive = false
                setScore((v) => v + 20 * br.maxHp)
                const cx = br.x + br.w / 2, cy = br.y + br.h / 2
                spawnParticles(cx, cy, HP_COLORS[br.maxHp]?.[0] || '#f0abfc', 24, 3.5)
                if (Math.random() < (cfgRef.current.powerChance ?? 0.14)) spawnPower(cx, cy)
                sfx.boom(); shake(1.4)
              } else {
                sfx.hit()
                spawnParticles(b.x, b.y, '#fbbf24', 6, 1.5)
              }
              break
            }
          }
        }

        s.balls = s.balls.filter((b) => b.y < H + 40)
        if (s.balls.length === 0 && !clearTimer.current) {
          resetBallPaddle(s); sfx.death()
          setLives(lives - 1)
          if (lives <= 1) setStatus('over')
        }

        s.powers.forEach((p) => { p.y += p.vy * dt; p.rot += 0.1 * dt })
        s.powers = s.powers.filter((p) => {
          if (p.y > H + 20) return false
          if (p.y + 8 > PADDLE_Y && p.y - 8 < PADDLE_Y + PADDLE_H &&
              p.x > s.paddle.x && p.x < s.paddle.x + s.paddle.w) {
            applyPower(p.type)
            return false
          }
          return true
        })

        s.lasers.forEach((l) => { l.y += l.vy * dt })
        s.lasers = s.lasers.filter((l) => {
          if (l.y < 0) return false
          for (const br of s.bricks) {
            if (!br.alive) continue
            if (l.x > br.x && l.x < br.x + br.w && l.y > br.y && l.y < br.y + br.h) {
              br.hp -= 1
              if (br.hp <= 0) {
                br.alive = false
                setScore((v) => v + 20 * br.maxHp)
                spawnParticles(br.x + br.w / 2, br.y + br.h / 2, HP_COLORS[br.maxHp]?.[0] || '#f0abfc', 20, 3)
                if (Math.random() < ((cfgRef.current.powerChance ?? 0.14) * 0.6)) spawnPower(br.x + br.w / 2, br.y + br.h / 2)
                sfx.boom()
              } else {
                spawnParticles(l.x, l.y, '#22d3ee', 4, 1.5)
                sfx.hit()
              }
              return false
            }
          }
          return true
        })

        s.particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.06 * dt; p.life -= p.decay * dt })
        s.particles = s.particles.filter((p) => p.life > 0)
        s.popups.forEach((p) => { p.y -= 0.6 * dt; p.t -= 0.014 * dt })
        s.popups = s.popups.filter((p) => p.t > 0)
        s.shake *= Math.pow(0.86, dt)
        s.flashT *= Math.pow(0.92, dt)

        const remaining = s.bricks.some((b) => b.alive)
        // One timer per cleared level: this runs on every frame until it fires.
        if (!remaining && s.started && !clearTimer.current) {
          s.flashT = 1
          sfx.win()
          clearTimer.current = setTimeout(() => {
            clearTimer.current = 0
            if (level >= LEVELS.length) { setStatus('won'); return }
            startLevel(level)
            setLevel(level + 1)
          }, 700)
        }
      }

      // ─── render ───
      hall(ctx, W, H)
      ctx.save()

      const shakeX = s.shake ? (Math.random() - 0.5) * s.shake : 0
      const shakeY = s.shake ? (Math.random() - 0.5) * s.shake : 0
      ctx.translate(shakeX, shakeY)

      // Bricks.
      for (const br of s.bricks) {
        if (!br.alive) continue
        const hue = HP_COLORS[br.maxHp] ? br.maxHp : 1
        const at = [br.x - EDGE, br.y - EDGE, BRICK_W + EDGE * 2, BRICK_H + EDGE * 2]
        stamp(ctx, `brick${hue}`, ...at, paintBrick(HP_COLORS[hue]))
        if (br.hp < br.maxHp) {
          const deep = br.hp / br.maxHp < 0.5
          stamp(ctx, deep ? 'cracks2' : 'cracks1', br.x, br.y, BRICK_W, BRICK_H, paintCracks(deep))
        }
      }

      // Particles.
      for (const p of s.particles) {
        ctx.globalAlpha = Math.max(0, p.life)
        ctx.fillStyle = p.color
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill()
      }
      ctx.globalAlpha = 1

      // Balls with trail.
      for (const b of s.balls) {
        ctx.fillStyle = '#fbbf24'
        for (let i = 0; i < b.trail.length; i++) {
          const t = b.trail[i]
          const a = i / b.trail.length
          ctx.globalAlpha = a * 0.4
          ctx.beginPath(); ctx.arc(t.x, t.y, BALL_R * a, 0, Math.PI * 2); ctx.fill()
        }
        ctx.globalAlpha = 1
        glow(ctx, b.x, b.y, 26, '#fbbf24', 0.55)
        stamp(ctx, 'ball', b.x - BALL_R, b.y - BALL_R, BALL_R * 2, BALL_R * 2, paintBall)
      }

      // Power capsules: on a small board they grow with their letter.
      for (const p of s.powers) {
        const { label, color } = POWER_LOOKS[p.type]
        const k = textSize(ctx, 12) / 12
        ctx.save()
        ctx.translate(p.x, p.y)
        glow(ctx, 0, 0, 30 * k, color, 0.4)
        ctx.rotate(Math.sin(p.rot) * 0.4)
        ctx.scale(k, k)
        ctx.translate(-14, -8)
        stamp(ctx, p.type, 0, 0, 29, 18, paintCapsule(color))
        ctx.fillStyle = '#180a24'
        ctx.font = '800 12px Poppins, sans-serif'
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
        ctx.fillText(label, 14, 8.8)
        ctx.restore()
      }

      // Lasers.
      for (const l of s.lasers) {
        glow(ctx, l.x, l.y - 3, 12, '#22d3ee', 0.7)
        ctx.fillStyle = '#cffafe'
        ctx.fillRect(l.x - 1.5, l.y - 8, 3, 10)
      }

      // Paddle.
      const pd = s.paddle, laser = pd.laserT > 0
      glow(ctx, pd.x + pd.w / 2, PADDLE_Y + PADDLE_H / 2, pd.w * 0.75, laser ? '#22d3ee' : '#f59e0b', 0.3)
      stamp(ctx, `paddle${Math.round(pd.w)}${laser}`, pd.x, PADDLE_Y - 4, pd.w, PADDLE_H + 8, paintPaddle(pd.w, laser))

      for (const pu of s.popups) {
        ctx.globalAlpha = Math.max(0, pu.t)
        say(ctx, pu.text, pu.x, pu.y, pu.color, 16)
      }
      ctx.globalAlpha = 1

      if (s.flashT > 0.02 && !s.reduced) {
        ctx.globalAlpha = s.flashT * 0.35
        ctx.fillStyle = '#fef3c7'
        ctx.fillRect(0, 0, W, H)
        ctx.globalAlpha = 1
      }

      // The ball waits on the paddle: a new level, or a life was lost.
      if (status === 'playing' && s.balls[0]?.stuck) {
        say(ctx, `Level ${level}`, W / 2, 400, '#ffffff', 38, 800)
        ctx.font = boardFont(ctx, 17, 500)
        ctx.fillStyle = '#d8cfe8'
        ctx.fillText(byTouch ? 'Tap to launch' : 'Enter or click to launch', W / 2, 400 + textSize(ctx, 17) * 1.7)
      }

      ctx.restore()
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [status, level, lives, startLevel, resetBallPaddle, sfx])

  return (
    <GameShell
      slug="breakout"
      title="Breakout"
      category="Arcade"
      score={score}
      level={`${level}/${LEVELS.length}`}
      status={status}
      extraStats={<div className="flex flex-col items-start"><span className="text-[10px] uppercase tracking-widest text-ink-1/40 font-mono">Lives</span><span className="font-poppins font-black tabular-nums text-lg sm:text-xl text-emerald-300">{lives}</span></div>}
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn((v) => !v)}
      onRestart={reset}
      onPause={() => setStatus((v) => v === 'paused' ? 'playing' : (v === 'playing' ? 'paused' : v))}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      difficultyModes={['Easy', 'Medium', 'Hard', 'Custom']}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      controls={[
        { key: '← →', label: 'Move' },
        { key: 'Enter', label: 'Launch / Laser' },
        { key: 'Drag', label: 'Touch to move' },
        { key: 'Space', label: 'Pause' },
      ]}
      subtitle="Twenty layouts, six power-ups. Catch capsules to unlock lasers, split the ball, or widen the paddle."
    >
      <div ref={areaRef} className="stage-board touch-none">
        <canvas ref={canvasRef} style={fitBoard(W, H)} />
      </div>
      {status === 'ready' && <StartHint tap="Drag to steer, tap to launch" keys="Press Enter or click to launch" />}
    </GameShell>
  )
}
