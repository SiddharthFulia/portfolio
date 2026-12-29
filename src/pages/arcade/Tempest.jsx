// Tempest — Atari 1981, vector graphics. The playfield is a circular
// tunnel viewed head-on: 16 rail segments arranged around a perimeter.
// The player (a "claw") sits on the rim and can slide between segments.
// Enemies spawn at the far end of the tunnel and climb up along the
// rails toward the rim.
//
// Enemy types:
//   • Flipper   — moves up its rail, occasionally hops sideways to a
//                 neighbouring rail. Deadly at the rim.
//   • Tanker    — slow tank that reaches the rim and splits into two
//                 flippers.
//   • Spiker    — plants an axial "spike" that grows outward and blocks
//                 the player's zap-line unless shot down.
//   • Fuseball  — bounces vertically along rails; wraps around and can
//                 kill the player if it reaches the rim.
//
// Player superzapper — one per level: annihilates all enemies on screen.
//
// Rendering: light on dark glass, like the vector tube of the original.
// Every line is drawn twice, wide and faint, then thin and bright. Depth
// z ∈ [0,1] scales the rail x/y toward the centre. No pixel art here.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Crosshair, Zap } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import TouchPad from '../../components/arcade/TouchPad'
import { backdrop, burst, glow, say, stars } from '../../components/arcade/canvasArt'
import { fitBoard } from '../../components/arcade/fitBoard'
import sharpCanvas from '../../components/arcade/sharpCanvas'
import { fixedSteps } from '../../components/arcade/fixedSteps'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { getSfx } from '../../components/arcade/sfx'

const RAILS = 16

const RULES = [
  { heading: 'Goal', body: 'Survive waves of enemies climbing up the tunnel toward you. Every level clears when the wave is empty. Enemies that reach the rim kill you on contact.' },
  { heading: 'Controls', body: '← → / A D — slide the claw around the rim.\nSpace / ↑ / W — fire down a rail (zap-line).\nShift / Z / ZAP button — superzapper: wipes every enemy on-screen. You start with 1 (3 on Easy) and earn one more with every level.' },
  { heading: 'Enemies', body: 'Flipper — climbs its rail, occasionally hops sideways to a neighbour. Deadly at the rim.\nTanker — slow-mover that splits into two flippers when shot or when it reaches the rim.\nSpiker — leaves a spike growing up its rail. Shoot it down: it stops your bullets, and near the rim it kills you.\nFuseball — climbs in jerks and jumps between rails. Deadly at the rim.' },
  { heading: 'Superzappers', body: 'Superzappers are your panic button — every cleared level gives you one more. A zap kills every enemy but leaves the spikes standing. Save them for fuseball swarms.' },
  { heading: 'Scoring', body: 'Flipper = 150, Tanker = 100, Spiker = 50, Fuseball = 250, each hit on a spike = 5. Extra life at 20,000.' },
  { heading: 'Perspective', body: 'You look straight down the tunnel: enemies start small at its far end and grow as they climb. Your shots run from the rim inward, down the lane that lights up.' },
  { heading: 'Difficulty', body: 'Easy = slow enemies, wide beam, extra superzappers. Hard = fast enemies, thin beam, long superzap cooldown. Custom exposes enemy speed multiplier, superzapper stock, superzap cooldown and beam width (a wider beam also catches enemies a little further off).' },
]

const DIFFICULTIES = {
  Easy:   { enemySpeed: 0.6, superzapCd: 0.5, beamWidth: 3.5, superzaps: 3 },
  Medium: { enemySpeed: 1.0, superzapCd: 1.0, beamWidth: 2.0, superzaps: 1 },
  Hard:   { enemySpeed: 1.5, superzapCd: 2.0, beamWidth: 1.2, superzaps: 1 },
}

const CUSTOM_SCHEMA = {
  enemySpeed:  { label: 'Enemy speed',    min: 0.4, max: 2.0, step: 0.1, default: 1.0 },
  superzapCd:  { label: 'Zap cooldown',   min: 0.2, max: 3.0, step: 0.1, default: 1.0 },
  beamWidth:   { label: 'Beam width',     min: 1.0, max: 5.0, step: 0.1, default: 2.0 },
  superzaps:   { label: 'Superzappers',   min: 0,   max: 5,   step: 1,   default: 1 },
}

const CANVAS_W = 640
const CANVAS_H = 480
const CX = CANVAS_W / 2
const CY = CANVAS_H / 2
const RIM_R = 220         // rim (near) radius in screen space
const CENTRE_R = 24       // far end (vanishing) radius

// Precompute the 16 rim points around a circle. Rail i sits between
// perimeter points i and i+1.
const RAIL_ANGLES = Array.from({ length: RAILS }, (_, i) => (i / RAILS) * Math.PI * 2 - Math.PI / 2)

// z: 0 = far, 1 = rim
const project = (rail, z) => {
  const a = RAIL_ANGLES[rail]
  const r = CENTRE_R + (RIM_R - CENTRE_R) * z
  return { x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r }
}

// The claw glides between rails; on a whole number it sits on that rail, where
// its shots and the enemies are.
const projectPlayer = (railPos, z) => {
  const a = (railPos / RAILS) * Math.PI * 2 - Math.PI / 2
  const r = CENTRE_R + (RIM_R - CENTRE_R) * z
  return { x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r, angle: a }
}

// A line of light: what `path` draws, in a wide faint pass and a thin one.
const beam = (ctx, color, width, path) => {
  ctx.strokeStyle = color
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.beginPath(); path(ctx)
  const was = ctx.globalAlpha
  ctx.globalAlpha = was * 0.16; ctx.lineWidth = width * 5; ctx.stroke()
  ctx.globalAlpha = was * 0.3; ctx.lineWidth = width * 2.6; ctx.stroke()
  ctx.globalAlpha = was; ctx.lineWidth = width; ctx.stroke()
}
const ring = (z) => (g) => {
  for (let i = 0; i < RAILS; i++) { const p = project(i, z); g[i ? 'lineTo' : 'moveTo'](p.x, p.y) }
  g.closePath()
}
// The strip from halfway to the rail before `i` to halfway to the one after it.
const lane = (g, i) => {
  const mid = (j, z) => { const p = project((j + RAILS) % RAILS, z), q = project((j + 1) % RAILS, z); g.lineTo((p.x + q.x) / 2, (p.y + q.y) / 2) }
  g.beginPath()
  mid(i - 1, 0); mid(i - 1, 1)
  const top = project(i, 1)
  g.lineTo(top.x, top.y)
  mid(i, 1); mid(i, 0)
  g.closePath()
}

const GLOW = { flipper: '#ff6ad5', tanker: '#ffc53d', spiker: '#a3ff9c', fuseball: '#ff5a70' }
const FUSE = ['#ff5a70', '#ffe066', '#7dd3fc', '#a3ff9c', '#f0abfc']

// The tube never moves, only its colour changes with the level.
const TUBES = ['#3b82f6', '#a855f7', '#14b8a6', '#f43f5e', '#eab308', '#22c55e']
const RIMS = ['#67e8f9', '#f0abfc', '#99f6e4', '#fda4af', '#fde68a', '#bbf7d0']
const tubes = TUBES.map((color, n) => backdrop((g) => {
  g.fillStyle = '#04040f'; g.fillRect(0, 0, CANVAS_W, CANVAS_H)
  stars(g, CANVAS_W, CANVAS_H, 90, 31 + n)
  glow(g, CX, CY, 330, color, 0.34)
  // Glass between the rails, darker toward the far end.
  const glass = g.createRadialGradient(CX, CY, CENTRE_R, CX, CY, RIM_R)
  glass.addColorStop(0, '#03030cf0'); glass.addColorStop(0.55, '#06061ad0'); glass.addColorStop(1, `${color}3a`)
  g.beginPath(); ring(1)(g)
  g.fillStyle = '#04040f'; g.fill() // no stars inside the tube
  g.fillStyle = glass; g.fill()
  for (let i = 0; i < RAILS; i += 2) { lane(g, i); g.fillStyle = `${color}14`; g.fill() }
  for (const z of [0.12, 0.28, 0.46, 0.68]) { g.globalAlpha = 0.2 + z * 0.35; beam(g, color, 0.9, ring(z)) }
  for (let i = 0; i < RAILS; i++) {
    const a = project(i, 0), b = project(i, 1)
    const fade = g.createLinearGradient(a.x, a.y, b.x, b.y)
    fade.addColorStop(0, `${color}30`); fade.addColorStop(1, color)
    g.globalAlpha = 0.85
    beam(g, fade, 1.1, (p) => { p.moveTo(a.x, a.y); p.lineTo(b.x, b.y) })
  }
  g.globalAlpha = 1
  beam(g, color, 1.2, ring(0.02))
  beam(g, RIMS[n], 2.2, ring(1))
}))

const spawnFlipper = (level) => ({
  type: 'flipper',
  rail: Math.floor(Math.random() * RAILS),
  z: 0.02,
  vz: 0.0018 + level * 0.00015,
  flipT: 0,
  flipDir: Math.random() < 0.5 ? -1 : 1,
})
const spawnTanker = (level) => ({
  type: 'tanker',
  rail: Math.floor(Math.random() * RAILS),
  z: 0.02,
  vz: 0.0012 + level * 0.0001,
})
const spawnSpiker = (level) => ({
  type: 'spiker',
  rail: Math.floor(Math.random() * RAILS),
  z: 0.02,
  vz: 0.0022 + level * 0.00018,
  spikeZ: 0,
  spiking: true,
})
const spawnFuseball = () => ({
  type: 'fuseball',
  rail: Math.floor(Math.random() * RAILS),
  z: 0.02,
  vz: 0.003,
  wobble: 0,
})

const enemyForLevel = (level) => {
  const r = Math.random()
  if (level >= 4 && r < 0.12) return spawnFuseball()
  if (level >= 3 && r < 0.28) return spawnSpiker(level)
  if (level >= 2 && r < 0.42) return spawnTanker(level)
  return spawnFlipper(level)
}

export default function Tempest() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('tempest'))
  const [customValues, setCustomValues] = useState(() => savedCustom('tempest', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])

  const canvasRef = useRef(null)
  const rafRef = useRef(0)

  useEffect(() => sharpCanvas(canvasRef.current, CANVAS_W, CANVAS_H), [])

  const [status, setStatus] = useState('ready')
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem('arcade.tempest.best') || 0))
  const [level, setLevel] = useState(1)
  const [lives, setLives] = useState(3)
  const [superzaps, setSuperzaps] = useState(() => cfgRef.current.superzaps)
  const [soundOn, setSoundOn] = useState(true)

  const state = useRef(null)
  const keys = useRef({})
  const sfx = useMemo(() => getSfx(), [])

  const reset = useCallback(() => {
    state.current = {
      playerRail: 0,
      enemies: [],
      bullets: [],           // {rail, z, vz}
      spikes: new Map(),     // rail -> z growth
      score: 0,
      lives: 3,
      level: 1,
      superzaps: cfgRef.current.superzaps,
      spawnTimer: 0,
      killsToWin: 15,
      kills: 0,
      shake: 0,
      chromatic: 0,
      popups: [],             // {rail, z, text, ttl, color}
      booms: [],              // {rail, z, t, color}
      cooldown: 0,
      startCountdown: 60,
    }
    setScore(0); setLevel(1); setLives(3); setSuperzaps(cfgRef.current.superzaps); setStatus('ready')
  }, [])

  useEffect(() => { reset() }, [reset])

  useEffect(() => {
    const down = (e) => {
      keys.current[e.key] = true
      if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) fire()
      if (['Shift', 'z', 'Z'].includes(e.key)) superzap()
      if (['ArrowLeft','ArrowRight','ArrowUp',' ','Shift'].includes(e.key)) e.preventDefault()
      if (status === 'ready') setStatus('playing')
    }
    const up = (e) => { keys.current[e.key] = false }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  const fire = useCallback(() => {
    if (status !== 'playing' && status !== 'ready') return
    const s = state.current; if (!s) return
    if (s.cooldown > 0) return
    s.bullets.push({ rail: Math.floor(s.playerRail + 0.5) % RAILS, z: 0.98, vz: -0.03 })
    s.cooldown = 6
    if (soundOn) sfx.laser()
    if (status === 'ready') setStatus('playing')
  }, [soundOn, sfx, status])

  const superzap = useCallback(() => {
    const s = state.current; if (!s) return
    if (s.superzaps <= 0 || status !== 'playing') return
    if ((s.superzapCd || 0) > 0) return
    s.superzapCd = cfgRef.current.superzapCd
    s.superzaps--
    setSuperzaps(s.superzaps)
    for (const e of s.enemies) {
      s.score += 100
      s.booms.push({ rail: e.rail, z: e.z, t: 0, color: '#37e0ff' })
      s.popups.push({ rail: e.rail, z: e.z, text: '+100', ttl: 30, color: '#37e0ff' })
    }
    s.enemies.length = 0
    s.shake = 12
    s.chromatic = 20
    if (soundOn) sfx.boom()
  }, [soundOn, sfx, status])

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return
    const ctx = canvas.getContext('2d')

    const steps = fixedSteps()
    let frame = 0

    const loop = (t) => {
      for (let n = steps(t); n > 0; n--) { frame++; if (status === 'playing') step(1 / 60) }
      draw(frame)
      rafRef.current = requestAnimationFrame(loop)
    }

    const killPlayer = () => {
      const s = state.current
      s.lives -= 1
      s.shake = 20
      s.chromatic = 30
      if (soundOn) sfx.death()
      if (s.lives <= 0) {
        setLives(0)
        setStatus('over')
        const prev = Number(localStorage.getItem('arcade.tempest.best') || 0)
        if (s.score > prev) {
          localStorage.setItem('arcade.tempest.best', String(s.score))
          setBest(s.score)
        }
      } else {
        setLives(s.lives)
        s.enemies.length = 0
        s.bullets.length = 0
        s.spikes.clear()
        s.startCountdown = 40
      }
    }

    const step = (dt) => {
      const s = state.current; if (!s) return
      for (const m of s.booms) m.t += dt * 2.6
      s.booms = s.booms.filter(m => m.t < 1)
      if (s.startCountdown > 0) { s.startCountdown--; return }

      s.cooldown = Math.max(0, s.cooldown - 1)
      s.superzapCd = Math.max(0, (s.superzapCd || 0) - dt)

      const railSpeed = 6 * dt
      if (keys.current.ArrowLeft || keys.current.a || keys.current.A) s.playerRail = (s.playerRail - railSpeed + RAILS) % RAILS
      if (keys.current.ArrowRight || keys.current.d || keys.current.D) s.playerRail = (s.playerRail + railSpeed) % RAILS

      // Bullets travel outward (z decreases from rim to far)
      for (const b of s.bullets) b.z += b.vz
      s.bullets = s.bullets.filter(b => b.z > 0)

      // Spikes grow outward from the far end
      for (const sp of s.spikes.values()) {
        if (sp.growing) sp.z = Math.min(sp.z + 0.002, 0.9)
      }

      // Bullet vs enemy
      for (const b of s.bullets) {
        for (const e of s.enemies) {
          if (e.rail === b.rail && Math.abs(e.z - b.z) < 0.025 * cfgRef.current.beamWidth + 0.01) {
            const pts = e.type === 'flipper' ? 150 : e.type === 'tanker' ? 100 : e.type === 'spiker' ? 50 : 250
            s.score += pts
            s.popups.push({ rail: e.rail, z: e.z, text: `+${pts}`, ttl: 30, color: '#ffb8de' })
            s.booms.push({ rail: e.rail, z: e.z, t: 0, color: GLOW[e.type] })
            e.dead = true
            b.dead = true
            s.kills++
            if (e.type === 'tanker') {
              // Split into two flippers
              s.enemies.push({ type: 'flipper', rail: e.rail, z: e.z, vz: 0.003, flipT: 0, flipDir: 1 })
              s.enemies.push({ type: 'flipper', rail: (e.rail + 1) % RAILS, z: e.z, vz: 0.003, flipT: 0, flipDir: -1 })
            }
            if (soundOn) sfx.hit()
            break
          }
        }
      }
      // Bullet vs spike
      for (const b of s.bullets) {
        const sp = s.spikes.get(b.rail)
        if (sp && b.z <= sp.z + 0.02) {
          sp.z = Math.max(0, sp.z - 0.08)
          if (sp.z <= 0.01) s.spikes.delete(b.rail)
          b.dead = true
          s.score += 5
          if (soundOn) sfx.pop()
        }
      }
      s.enemies = s.enemies.filter(e => !e.dead)
      s.bullets = s.bullets.filter(b => !b.dead)

      // Enemy updates
      const enemySpeedMult = cfgRef.current.enemySpeed
      for (const e of s.enemies) {
        if (e.type === 'flipper') {
          e.z += (e.vz + s.level * 0.00005) * enemySpeedMult
          e.flipT += dt
          if (e.flipT > 1.2) {
            e.flipT = 0
            e.rail = (e.rail + e.flipDir + RAILS) % RAILS
            if (Math.random() < 0.3) e.flipDir *= -1
          }
        } else if (e.type === 'tanker') {
          e.z += e.vz * enemySpeedMult
        } else if (e.type === 'spiker') {
          e.z += e.vz * enemySpeedMult
          if (e.spiking) {
            const sp = s.spikes.get(e.rail) || { z: 0, growing: true }
            sp.growing = true
            s.spikes.set(e.rail, sp)
          }
          if (e.z > 0.7) e.spiking = false
        } else if (e.type === 'fuseball') {
          e.wobble += dt
          e.z += e.vz * (0.5 + Math.abs(Math.sin(e.wobble * 3)) * 0.8) * enemySpeedMult
          if (Math.random() < 0.02) e.rail = (e.rail + (Math.random() < 0.5 ? -1 : 1) + RAILS) % RAILS
        }
        // Reached the rim?
        if (e.z >= 0.98) {
          if (e.type === 'flipper' || e.type === 'fuseball') {
            const dr = ((e.rail - s.playerRail + RAILS) % RAILS)
            if (dr < 0.7 || dr > RAILS - 0.7) {
              killPlayer()
              e.dead = true
            } else {
              e.dead = true
              // "Miss" — enemy still despawns but no damage
            }
          } else if (e.type === 'tanker') {
            // Tanker at rim splits into two flippers
            s.enemies.push({ type: 'flipper', rail: e.rail, z: 0.96, vz: 0.003, flipT: 0, flipDir: 1 })
            s.enemies.push({ type: 'flipper', rail: (e.rail + 1) % RAILS, z: 0.96, vz: 0.003, flipT: 0, flipDir: -1 })
            e.dead = true
          } else {
            e.dead = true
          }
        }
      }
      s.enemies = s.enemies.filter(e => !e.dead)

      // Spike-at-rim damage
      const playerRailInt = Math.floor(s.playerRail + 0.5) % RAILS
      for (const [rail, sp] of s.spikes) {
        if (sp.z > 0.85 && rail === playerRailInt) {
          killPlayer()
          break
        }
      }

      // Spawn enemies
      s.spawnTimer -= dt
      if (s.spawnTimer <= 0 && s.enemies.length < 6 + s.level && s.kills < s.killsToWin) {
        s.enemies.push(enemyForLevel(s.level))
        s.spawnTimer = Math.max(0.5, 2.0 - s.level * 0.12)
      }

      // Level clear
      if (s.kills >= s.killsToWin && s.enemies.length === 0) {
        s.level++
        setLevel(s.level)
        s.superzaps++
        setSuperzaps(s.superzaps)
        s.kills = 0
        s.killsToWin = 15 + s.level * 3
        s.spikes.clear()
        s.startCountdown = 60
        if (soundOn) sfx.win()
      }

      for (const p of s.popups) p.ttl--
      s.popups = s.popups.filter(p => p.ttl > 0)
      if (s.shake > 0) s.shake *= 0.9
      if (s.chromatic > 0) s.chromatic *= 0.92

      if (!s.extraLife && s.score >= 20000) {
        s.extraLife = true
        s.lives += 1
        setLives(s.lives)
        s.popups.push({ rail: Math.round(s.playerRail) % RAILS, z: 0.9, text: 'Extra life', ttl: 70, color: '#ffe066' })
        if (soundOn) sfx.win()
      }

      setScore(s.score)
    }

    const drawEnemyGlyph = (e, f) => {
      const p = project(e.rail, e.z)
      const size = 4 + e.z * 20
      const thin = 1.1 + e.z * 1.1
      const color = GLOW[e.type]
      glow(ctx, p.x, p.y, size * 2, color, 0.4)
      ctx.save()
      ctx.translate(p.x, p.y)
      if (e.type === 'flipper') {
        // A bow tie lying across its rail, beating.
        ctx.rotate(RAIL_ANGLES[e.rail] + Math.PI / 2)
        const wing = size * (Math.floor(f / 6) % 2 ? 1.2 : 0.9)
        beam(ctx, color, thin, (g) => {
          g.moveTo(-wing, -size * 0.6); g.lineTo(wing, size * 0.6); g.lineTo(wing * 0.7, 0); g.lineTo(wing, -size * 0.6)
          g.lineTo(-wing, size * 0.6); g.lineTo(-wing * 0.7, 0); g.closePath()
        })
      } else if (e.type === 'tanker') {
        ctx.rotate(RAIL_ANGLES[e.rail] + Math.PI / 2)
        beam(ctx, color, thin, (g) => {
          g.moveTo(-size, 0); g.lineTo(-size * 0.5, -size * 0.7); g.lineTo(size * 0.5, -size * 0.7); g.lineTo(size, 0)
          g.lineTo(size * 0.5, size * 0.7); g.lineTo(-size * 0.5, size * 0.7); g.closePath()
          // The two flippers it carries.
          g.moveTo(-size * 0.45, -size * 0.3); g.lineTo(size * 0.45, size * 0.3); g.moveTo(-size * 0.45, size * 0.3); g.lineTo(size * 0.45, -size * 0.3)
        })
      } else if (e.type === 'spiker') {
        ctx.rotate(f * 0.12)
        beam(ctx, color, thin, (g) => {
          for (let i = 0; i < 26; i++) {
            const a = i * 0.55, r = size * i / 26
            g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
          }
        })
      } else if (e.type === 'fuseball') {
        const rr = size * (0.6 + Math.abs(Math.sin(e.wobble * 6)) * 0.4)
        for (let k = 0; k < 5; k++) {
          const a = k / 5 * Math.PI * 2 + e.wobble * 2
          const bend = Math.sin(f * 0.3 + k * 2) * 0.7
          beam(ctx, FUSE[k], thin * 0.8, (g) => {
            g.moveTo(0, 0)
            g.lineTo(Math.cos(a + bend) * rr * 0.55, Math.sin(a + bend) * rr * 0.55)
            g.lineTo(Math.cos(a) * rr * 1.15, Math.sin(a) * rr * 1.15)
          })
        }
        ctx.fillStyle = '#fff'
        ctx.beginPath(); ctx.arc(0, 0, 1 + e.z * 2.4, 0, Math.PI * 2); ctx.fill()
      }
      ctx.restore()
    }

    const draw = (f) => {
      const s = state.current; if (!s) return
      ctx.save()
      const reducedEl = document.querySelector('[data-reduced-motion="true"]')
      if (!reducedEl && s.shake > 0.1) {
        ctx.translate((Math.random() - 0.5) * s.shake * 0.4, (Math.random() - 0.5) * s.shake * 0.4)
      }
      const n = (s.level - 1) % tubes.length
      tubes[n](ctx, CANVAS_W, CANVAS_H)

      // The lane the next shot runs down.
      const aim = Math.floor(s.playerRail + 0.5) % RAILS
      lane(ctx, aim)
      const lit = ctx.createRadialGradient(CX, CY, CENTRE_R, CX, CY, RIM_R)
      lit.addColorStop(0, 'rgba(255,224,102,0.05)'); lit.addColorStop(1, 'rgba(255,224,102,0.3)')
      ctx.fillStyle = lit; ctx.fill()

      // Spikes
      for (const [rail, sp] of s.spikes) {
        const from = project(rail, 0.02)
        const to = project(rail, Math.min(sp.z, 1))
        beam(ctx, GLOW.spiker, 1.8, (g) => { g.moveTo(from.x, from.y); g.lineTo(to.x, to.y) })
        glow(ctx, to.x, to.y, 9, GLOW.spiker, 0.9)
      }

      // Enemies
      for (const e of s.enemies) drawEnemyGlyph(e, f)

      // Bullets
      for (const b of s.bullets) {
        const p = project(b.rail, b.z)
        const r = Math.max(1.5, cfgRef.current.beamWidth) * (0.6 + b.z * 0.6)
        glow(ctx, p.x, p.y, r * 6, '#ffe066', 0.8)
        ctx.fillStyle = '#fffbe0'
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI*2); ctx.fill()
      }

      for (const m of s.booms) { const p = project(m.rail, m.z); burst(ctx, p.x, p.y, m.t, 14 + m.z * 34, m.color, 12) }

      // Player claw, gripping the rim
      const pl = projectPlayer(s.playerRail, 1)
      glow(ctx, pl.x, pl.y, 36, '#ffe066', 0.5)
      ctx.save()
      ctx.translate(pl.x, pl.y); ctx.rotate(pl.angle)
      beam(ctx, '#ffe066', 2.3, (g) => {
        g.moveTo(-9, -20); g.lineTo(-1, -30); g.lineTo(13, -13); g.lineTo(6, 0); g.lineTo(13, 13); g.lineTo(-1, 30); g.lineTo(-9, 20)
        g.lineTo(3, 11); g.lineTo(-3, 0); g.lineTo(3, -11); g.closePath()
      })
      ctx.restore()

      // Popups
      for (const p of s.popups) {
        const pp = project(p.rail, p.z)
        ctx.globalAlpha = Math.min(1, p.ttl / 20)
        say(ctx, p.text, pp.x, Math.max(20, pp.y - (30 - p.ttl)), p.color, 14)
      }
      ctx.globalAlpha = 1

      if (s.startCountdown > 0) say(ctx, `Level ${s.level}`, CX, CY - 40, '#ffe066', 34, 800)

      ctx.restore()

      if (!reducedEl && s.chromatic > 2) {
        ctx.save()
        ctx.globalCompositeOperation = 'screen'
        ctx.globalAlpha = 0.35
        ctx.drawImage(canvas, s.chromatic * 0.3, 0, CANVAS_W, CANVAS_H)
        ctx.restore()
      }
    }

    rafRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafRef.current)
  }, [status, soundOn, sfx])

  useEffect(() => { sfx.setEnabled(soundOn) }, [soundOn, sfx])

  const touchHold = (dir, v) => {
    keys.current[{ left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' }[dir]] = v
    if (v && status === 'ready') setStatus('playing')
  }

  return (
    <GameShell
      title="Tempest"
      category="Retro"
      score={score}
      best={best}
      level={level}
      status={status}
      extraStats={
        <>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Lives</span>
            <span className="text-xl sm:text-2xl font-bold tabular-nums text-yellow-300">{lives}</span>
          </div>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Zap</span>
            <span className="text-xl sm:text-2xl font-bold tabular-nums text-cyan-300">{superzaps}</span>
          </div>
        </>
      }
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn(v => !v)}
      pauseKey="P"
      onPause={() => setStatus(p => p === 'paused' ? 'playing' : p === 'playing' ? 'paused' : p)}
      onRestart={reset}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      mobile={(
        <TouchPad
          dirs={['left', 'right']} onDir={touchHold}
          actions={[
            { label: 'Fire', icon: Crosshair, tone: 'fire', repeat: true, onPress: fire },
            { label: 'Zap', icon: Zap, tone: 'rare', onPress: superzap },
          ]}
        />
      )}
      controls={[
        { key: '← →',   label: 'Rotate' },
        { key: 'Space', label: 'Fire' },
        { key: 'Shift', label: 'Superzap' },
        { key: 'P',     label: 'Pause' },
      ]}
    >
      <canvas ref={canvasRef} className="touch-none" style={fitBoard(CANVAS_W, CANVAS_H)} />
      {status === 'ready' && <StartHint low />}
    </GameShell>
  )
}
