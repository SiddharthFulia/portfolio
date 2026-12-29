// Defender — Williams 1980. Horizontal side-scroller on a wraparound
// planetary surface. Player flies a ship that can turn to face left or
// right, thrust forward, and fire. A radar mini-map at the top shows
// the whole world (~3600 units wide) — enemies + humans + ship.
//
// Enemies:
//   • Lander     — descends toward a human, grabs it, then climbs.
//                  If it reaches the top with a human → mutant (fast,
//                  aggressive).
//   • Mutant     — swarms the player, no grab behaviour.
//   • Human      — walks the surface. Falls if the carrying lander is
//                  shot (>3 tiles fall = dead).
//
// Player actions:
//   • Smart bomb — one-shot kills all enemies on screen.
//   • Hyperspace — teleport to a random location (chance to explode).
//
// The world wraps: positions are stored mod WORLD_W and rendered relative
// to the camera which tracks the player. The hills behind the surface move
// slower than it, and their pattern repeats exactly once per lap.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Bomb, Crosshair, Sparkles } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import TouchPad from '../../components/arcade/TouchPad'
import { backdrop, burst, glow, pixelArt, putPixels, say } from '../../components/arcade/canvasArt'
import { fitBoard } from '../../components/arcade/fitBoard'
import sharpCanvas from '../../components/arcade/sharpCanvas'
import { fixedSteps } from '../../components/arcade/fixedSteps'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { getSfx } from '../../components/arcade/sfx'

const CANVAS_W = 720
const CANVAS_H = 480
const WORLD_W = 3600

const RULES = [
  { heading: 'Goal', body: 'Defend the humans on the planet surface from descending landers. Each wave repopulates enemies; lose every human and mutants keep coming.' },
  { heading: 'Controls', body: '← → / A D — face and thrust.\n↑ / ↓ — climb / dive.\nSpace / Z — fire forward.\nB — smart bomb (kills every enemy on-screen; limited).\nH — hyperspace (jump to a random place; 3 per game, 15% chance to crash).' },
  { heading: 'Enemies', body: 'Lander — descends toward a human and grabs it. Carries the human up; if it reaches the top, the human is converted into a mutant.\nMutant — fast swarm enemy with no grab behaviour, aims straight at the player.\nHuman — walks the surface. Waves arms when abducted. Dies from a fall of more than 3 tiles if you shot the carrying lander mid-air.' },
  { heading: 'Radar', body: 'The strip at the top shows the entire world at reduced scale. Landers are red dots, mutants purple, humans amber, and your ship is the cyan square. Use it to spot abduction attempts far offscreen.' },
  { heading: 'Scoring', body: 'Lander = 150. Mutant = 250. Catch a falling human in mid-air = 500. Clearing a wave gives one extra smart bomb, up to 5.' },
  { heading: 'Wave loop', body: 'A wave ends when every lander is dead. If all humans are lost, a swarm of six mutants attacks, and another one each time you clear it, until the last lander is gone. New landers arrive at least half a screen away, and a new ship blinks and cannot be hit for its first second.' },
  { heading: 'Difficulty', body: 'Easy = only 6 humans (spare to lose), slow landers, 5 smart bombs, generous warp. Hard = 10 humans, fast landers, 1 bomb, long warp cooldown. Custom exposes human count, lander speed, smart-bomb count, and warp cooldown.' },
]

const DIFFICULTIES = {
  Easy:   { humanCount: 6,  landerSpeed: 0.3, smartBombs: 5, warpCd: 5 },
  Medium: { humanCount: 10, landerSpeed: 0.4, smartBombs: 3, warpCd: 8 },
  Hard:   { humanCount: 10, landerSpeed: 0.6, smartBombs: 1, warpCd: 15 },
}

const CUSTOM_SCHEMA = {
  humanCount:  { label: 'Humans',       min: 4,   max: 14,  step: 1,   default: 10 },
  landerSpeed: { label: 'Lander speed', min: 0.2, max: 0.9, step: 0.05, default: 0.4 },
  smartBombs:  { label: 'Smart bombs',  min: 0,   max: 8,   step: 1,   default: 3 },
  warpCd:      { label: 'Warp cooldown', min: 3,  max: 20,  step: 1,   default: 8 },
}
const GROUND_Y = 400
const RADAR_H = 44

// Sprites, PIXEL units per pixel. The ship looks right; the others are given
// as their left half.
const PIXEL = 2
const SHIP_ROWS = [
  'RR............',
  '.RWW..........',
  '.WWWWCCC......',
  'RWWWWWCCCWW...',
  'RWBBWWWWWWWWWY',
  '..BBBBWWWW....',
  '.RR...........',
]
const HULL = { W: '#eef4ff', C: '#38d6f5', B: '#6d86d6', R: '#ff4d6a', Y: '#ffd24a' }
const SHIP = {
  1: pixelArt(SHIP_ROWS, HULL, true),
  [-1]: pixelArt(SHIP_ROWS.map((r) => [...r].reverse().join('')), HULL, true),
}
const LANDER = pixelArt(
  ['...GGG', '..GLLL', '.GLYYE', 'GGLYEE', 'GGGGGG', '.gGgGg', '..g.gg', '.g..g.', 'g...g.'],
  { G: '#ff425c', L: '#ffb0a6', g: '#a3183d', Y: '#ffe066', E: '#2a0716' },
)
const MUTANT = [['#c93cff', '#7a16b0'], ['#ff6ad5', '#a01d86']].map(([M, m]) => pixelArt(
  ['.M..MM', 'MM.MMM', '.MMWWM', 'MMMWEM', 'mMMMMM', 'm.MMRR', '..mMMM', '.m.m.m', 'm..m..'],
  { M, m, W: '#ffffff', E: '#1c0428', R: '#ffe066' },
))
const HUMAN = [
  ['.HH', '.HH', 'BBB', 'B.B', '.BB', '.LL', '.L.', 'LL.'],
  ['.HH', '.HH', 'BBB', 'B.B', '.BB', '.LL', '.L.', '.L.'],
  ['BHH', 'BHH', 'BBB', '..B', '.BB', '.LL', '.L.', 'LL.'], // waving
].map((rows) => pixelArt(rows, { H: '#ffe0b8', B: '#ffc83d', L: '#d98a1f' }))

const STONES = 44 // craters on the plain, once round the planet

// Evening over the planet. Only the still part: stars and hills are drawn as
// the camera moves.
const evening = backdrop((g) => {
  const sky = g.createLinearGradient(0, 0, 0, GROUND_Y)
  sky.addColorStop(0, '#060a24'); sky.addColorStop(0.5, '#151046'); sky.addColorStop(0.82, '#45206b'); sky.addColorStop(1, '#8a3b74')
  g.fillStyle = sky; g.fillRect(0, 0, CANVAS_W, CANVAS_H)
  glow(g, 560, 330, 300, '#fb7185', 0.34)
  glow(g, 150, 160, 260, '#1d4ed8', 0.34)
  const sun = g.createLinearGradient(0, 210, 0, 330)
  sun.addColorStop(0, '#ffd9a0'); sun.addColorStop(1, '#f0567f')
  g.fillStyle = sun
  g.beginPath(); g.arc(560, 268, 46, 0, Math.PI * 2); g.fill()
})
// A ridge that repeats after `lap` units; `lap` is what the camera moves it by
// in one trip round the planet.
const ridge = (ctx, camX, lap, base, high, color) => {
  const off = camX * lap / WORLD_W, turn = Math.PI * 2 / lap
  ctx.fillStyle = color
  ctx.beginPath(); ctx.moveTo(0, CANVAS_H)
  for (let x = 0; x <= CANVAS_W; x += 12) {
    const a = (x + off) * turn
    ctx.lineTo(x, base - high * (0.5 + 0.22 * Math.sin(a * 2 + 1) + 0.16 * Math.sin(a * 5) + 0.12 * Math.sin(a * 11 + 2)))
  }
  ctx.lineTo(CANVAS_W, CANVAS_H); ctx.fill()
}

const wrap = (x) => ((x % WORLD_W) + WORLD_W) % WORLD_W
// A lander that is gone lets go of the human it was carrying.
const dropHuman = (l) => {
  const h = l.target
  if (!h || h.grabbedBy !== l) return
  h.grabbedBy = null
  h.falling = true
  h.fallStart = h.y
}
const wrapDelta = (a, b) => {
  let d = a - b
  if (d > WORLD_W / 2) d -= WORLD_W
  if (d < -WORLD_W / 2) d += WORLD_W
  return d
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

const buildTerrain = () => {
  const pts = []
  let y = GROUND_Y - 20
  for (let x = 0; x < WORLD_W; x += 16) {
    y += (Math.random() - 0.5) * 20
    y = clamp(y, GROUND_Y - 60, GROUND_Y - 4)
    pts.push({ x, y })
  }
  return pts
}

export default function Defender() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('defender'))
  const [customValues, setCustomValues] = useState(() => savedCustom('defender', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])

  const canvasRef = useRef(null)
  const rafRef = useRef(0)

  useEffect(() => sharpCanvas(canvasRef.current, CANVAS_W, CANVAS_H), [])

  const [status, setStatus] = useState('ready')
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem('arcade.defender.best') || 0))
  const [level, setLevel] = useState(1)
  const [lives, setLives] = useState(3)
  const [bombs, setBombs] = useState(() => cfgRef.current.smartBombs)
  const [warps, setWarps] = useState(3)
  const [soundOn, setSoundOn] = useState(true)

  const state = useRef(null)
  const keys = useRef({})
  const sfx = useMemo(() => getSfx(), [])

  const seedWave = useCallback((lvl) => {
    const s = state.current
    if (!s) return
    s.humans.length = 0
    s.landers.length = 0
    s.mutants.length = 0
    for (let i = 0; i < cfgRef.current.humanCount; i++)
      s.humans.push({ x: Math.random() * WORLD_W, y: GROUND_Y - 10, dir: Math.random() < 0.5 ? -1 : 1, alive: true, grabbedBy: null, falling: false, fallStart: 0, waveArms: false })
    // Never closer than half a screen, or the ship is hit before it can move.
    const near = CANVAS_W / 2 + 40
    for (let i = 0; i < 5 + lvl * 2; i++)
      s.landers.push({ x: wrap(s.player.x + near + Math.random() * (WORLD_W - near * 2)), y: 60 + Math.random() * 120, vx: 0, vy: cfgRef.current.landerSpeed, state: 'seek', target: null })
  }, [])

  const reset = useCallback(() => {
    state.current = {
      player: { x: WORLD_W / 2, y: 200, vx: 0, vy: 0, dir: 1, alive: true, deathT: 0 },
      camX: WORLD_W / 2 - CANVAS_W / 2,
      humans: [],
      landers: [],
      mutants: [],
      bullets: [],
      enemyBullets: [],
      terrain: buildTerrain(),
      bombs: cfgRef.current.smartBombs,
      hyperspace: 3,
      warpCd: 0,
      score: 0,
      lives: 3,
      level: 1,
      cooldown: 0,
      startT: 60,
      shake: 0,
      chromatic: 0,
      popups: [],
      booms: [], // {x, y, t, color} in the world
    }
    seedWave(1)
    setScore(0); setLives(3); setLevel(1); setBombs(cfgRef.current.smartBombs); setWarps(3); setStatus('ready')
  }, [seedWave])

  useEffect(() => { reset() }, [reset])

  const fire = useCallback(() => {
    if (status !== 'playing' && status !== 'ready') return
    const s = state.current; if (!s) return
    if (s.cooldown > 0 || !s.player.alive) return
    s.bullets.push({ x: s.player.x, y: s.player.y, vx: 10 * s.player.dir, ttl: 60 })
    s.cooldown = 5
    if (soundOn) sfx.laser()
    if (status === 'ready') setStatus('playing')
  }, [soundOn, sfx, status])

  const smartBomb = useCallback(() => {
    if (status !== 'playing' && status !== 'ready') return
    const s = state.current; if (!s) return
    if (s.bombs <= 0 || !s.player.alive) return
    s.bombs--
    setBombs(s.bombs)
    for (const l of s.landers) {
      const dx = wrapDelta(l.x, s.player.x)
      if (Math.abs(dx) < CANVAS_W / 2 + 100) {
        l.dead = true
        s.booms.push({ x: l.x, y: l.y, t: 0, color: '#ff425c' })
        s.score += 150
        dropHuman(l)
      }
    }
    for (const m of s.mutants) {
      const dx = wrapDelta(m.x, s.player.x)
      if (Math.abs(dx) < CANVAS_W / 2 + 100) {
        m.dead = true
        s.booms.push({ x: m.x, y: m.y, t: 0, color: '#c93cff' })
        s.score += 250
      }
    }
    s.shake = 18
    s.chromatic = 25
    if (soundOn) sfx.boom()
  }, [soundOn, sfx, status])

  const hyperspace = useCallback(() => {
    if (status !== 'playing' && status !== 'ready') return
    const s = state.current; if (!s) return
    if (s.hyperspace <= 0 || !s.player.alive) return
    if ((s.warpCd || 0) > 0) return
    s.warpCd = cfgRef.current.warpCd
    s.hyperspace--
    setWarps(s.hyperspace)
    if (Math.random() < 0.15) {
      s.player.alive = false
      s.player.deathT = 0
      s.shake = 25
      s.chromatic = 30
      if (soundOn) sfx.death()
    } else {
      s.player.x = wrap(Math.random() * WORLD_W)
      s.player.y = 80 + Math.random() * 200
      if (soundOn) sfx.pop()
    }
  }, [soundOn, sfx, status])

  useEffect(() => {
    const down = (e) => {
      keys.current[e.key] = true
      if (e.key === ' ' || e.key === 'z' || e.key === 'Z') fire()
      if (e.key === 'b' || e.key === 'B') smartBomb()
      if (e.key === 'h' || e.key === 'H') hyperspace()
      if (status === 'ready') setStatus('playing')
      if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key)) e.preventDefault()
    }
    const up = (e) => { keys.current[e.key] = false }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [status, fire, smartBomb, hyperspace])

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
      if (!s.player.alive || s.startT > 0) return // a new ship is safe for its first second
      s.player.alive = false
      s.player.deathT = 0
      s.shake = 22
      s.chromatic = 30
      if (soundOn) sfx.death()
    }

    const step = (dt) => {
      const s = state.current; if (!s) return
      s.startT = Math.max(0, s.startT - 1)
      for (const m of s.booms) m.t += dt * 2.2
      s.booms = s.booms.filter(m => m.t < 1)

      if (!s.player.alive) {
        s.player.deathT += dt
        if (s.player.deathT > 1.4) {
          if (s.lives <= 1) {
            s.lives = 0
            setLives(0)
            setStatus('over')
            const prev = Number(localStorage.getItem('arcade.defender.best') || 0)
            if (s.score > prev) {
              localStorage.setItem('arcade.defender.best', String(s.score))
              setBest(s.score)
            }
            return
          }
          s.lives--
          setLives(s.lives)
          s.player.alive = true
          s.player.deathT = 0
          s.player.vy = 0; s.player.vx = 0
          s.startT = 60
        }
        return
      }

      s.cooldown = Math.max(0, s.cooldown - 1)
      s.warpCd = Math.max(0, (s.warpCd || 0) - dt)

      const accel = 900
      if (keys.current.ArrowUp || keys.current.w || keys.current.W) s.player.vy -= accel * dt
      if (keys.current.ArrowDown || keys.current.s || keys.current.S) s.player.vy += accel * dt
      if (keys.current.ArrowLeft || keys.current.a || keys.current.A) {
        s.player.dir = -1
        s.player.vx -= accel * dt
      }
      if (keys.current.ArrowRight || keys.current.d || keys.current.D) {
        s.player.dir = 1
        s.player.vx += accel * dt
      }
      s.player.vx *= 0.94
      s.player.vy *= 0.9
      s.player.vx = clamp(s.player.vx, -400, 400)
      s.player.vy = clamp(s.player.vy, -260, 260)
      s.player.x = wrap(s.player.x + s.player.vx * dt)
      s.player.y = clamp(s.player.y + s.player.vy * dt, RADAR_H + 20, GROUND_Y - 20)

      const camTarget = s.player.x - (s.player.dir > 0 ? CANVAS_W * 0.35 : CANVAS_W * 0.55)
      s.camX = wrap(s.camX + wrapDelta(camTarget, s.camX) * 0.1)

      for (const b of s.bullets) { b.x = wrap(b.x + b.vx); b.ttl-- }
      s.bullets = s.bullets.filter(b => b.ttl > 0 && !b.dead)
      for (const b of s.enemyBullets) { b.x = wrap(b.x + b.vx); b.y += b.vy; b.ttl-- }
      s.enemyBullets = s.enemyBullets.filter(b => b.ttl > 0 && !b.dead)

      for (const h of s.humans) {
        if (!h.alive) continue
        if (h.grabbedBy) {
          h.x = h.grabbedBy.x
          h.y = h.grabbedBy.y + 18
          h.waveArms = true
        } else if (h.falling) {
          h.y += 3
          if (h.y >= GROUND_Y - 10) {
            h.y = GROUND_Y - 10
            if (h.fallStart && h.y - h.fallStart > 60) h.alive = false
            h.falling = false
            h.fallStart = 0
          }
        } else {
          h.waveArms = false
          if (Math.random() < 0.01) h.dir *= -1
          h.x = wrap(h.x + h.dir * 0.3)
        }
      }

      for (const l of s.landers) {
        if (l.dead) continue
        if (l.state === 'seek') {
          if (!l.target || !l.target.alive || l.target.grabbedBy) {
            l.target = s.humans.find(h => h.alive && !h.grabbedBy) || null
          }
          // Hover at grab height until a human is underneath. Without the cap
          // landers sank through the ground and the wave could never be cleared.
          l.y = Math.min(l.y + l.vy, GROUND_Y - 30)
          if (l.target) {
            const dx = wrapDelta(l.target.x, l.x)
            l.x = wrap(l.x + Math.sign(dx) * 0.4)
            if (Math.abs(dx) < 8 && Math.abs(l.y - (GROUND_Y - 30)) < 12) {
              l.state = 'lift'
              l.target.grabbedBy = l
            }
          }
        } else if (l.state === 'lift') {
          l.y -= 0.6
          if (l.y < RADAR_H + 10 && l.target) {
            s.mutants.push({ x: l.x, y: l.y, vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 2 })
            l.target.alive = false
            l.dead = true
          }
        }
        if (Math.random() < 0.002 && Math.abs(wrapDelta(l.x, s.player.x)) < CANVAS_W / 2) {
          const dx = wrapDelta(s.player.x, l.x)
          const dy = s.player.y - l.y
          const d = Math.hypot(dx, dy) || 1
          s.enemyBullets.push({ x: l.x, y: l.y, vx: dx/d * 4, vy: dy/d * 4, ttl: 80 })
        }
      }
      s.landers = s.landers.filter(l => !l.dead)

      for (const m of s.mutants) {
        if (m.dead) continue
        const dx = wrapDelta(s.player.x, m.x)
        const dy = s.player.y - m.y
        const d = Math.hypot(dx, dy) || 1
        m.vx = m.vx * 0.94 + (dx / d) * 0.4
        m.vy = m.vy * 0.94 + (dy / d) * 0.3
        m.x = wrap(m.x + m.vx)
        m.y = clamp(m.y + m.vy, RADAR_H + 10, GROUND_Y - 10)
        if (Math.random() < 0.006) {
          const dd = Math.hypot(dx, dy) || 1
          s.enemyBullets.push({ x: m.x, y: m.y, vx: dx/dd * 5, vy: dy/dd * 5, ttl: 80 })
        }
      }
      s.mutants = s.mutants.filter(m => !m.dead)

      for (const b of s.bullets) {
        for (const l of s.landers) {
          if (Math.abs(wrapDelta(l.x, b.x)) < 12 && Math.abs(l.y - b.y) < 12) {
            l.dead = true
            b.dead = true
            s.booms.push({ x: l.x, y: l.y, t: 0, color: '#ff425c' })
            s.score += 150
            s.popups.push({ x: l.x, y: l.y, text: '+150', ttl: 30, color: '#ffb8de', worldX: true })
            dropHuman(l)
            if (soundOn) sfx.hit()
            break
          }
        }
        if (b.dead) continue
        for (const m of s.mutants) {
          if (Math.abs(wrapDelta(m.x, b.x)) < 12 && Math.abs(m.y - b.y) < 12) {
            m.dead = true
            b.dead = true
            s.booms.push({ x: m.x, y: m.y, t: 0, color: '#c93cff' })
            s.score += 250
            s.popups.push({ x: m.x, y: m.y, text: '+250', ttl: 30, color: '#a3ff9c', worldX: true })
            if (soundOn) sfx.hit()
            break
          }
        }
      }
      s.bullets = s.bullets.filter(b => !b.dead)
      s.landers = s.landers.filter(l => !l.dead)
      s.mutants = s.mutants.filter(m => !m.dead)

      for (const b of s.enemyBullets) {
        if (Math.abs(wrapDelta(b.x, s.player.x)) < 12 && Math.abs(b.y - s.player.y) < 12) {
          killPlayer()
          b.dead = true
          break
        }
      }
      for (const l of s.landers) {
        if (Math.abs(wrapDelta(l.x, s.player.x)) < 14 && Math.abs(l.y - s.player.y) < 14) {
          killPlayer(); l.dead = true; dropHuman(l); break
        }
      }
      for (const m of s.mutants) {
        if (Math.abs(wrapDelta(m.x, s.player.x)) < 14 && Math.abs(m.y - s.player.y) < 14) {
          killPlayer(); m.dead = true; break
        }
      }

      for (const h of s.humans) {
        if (!h.alive || !h.falling) continue
        if (Math.abs(wrapDelta(h.x, s.player.x)) < 14 && Math.abs(h.y - s.player.y) < 14) {
          s.score += 500
          s.popups.push({ x: h.x, y: h.y, text: 'Rescued +500', ttl: 60, color: '#ffe066', worldX: true })
          h.falling = false
          h.fallStart = 0
          h.y = GROUND_Y - 10
          if (soundOn) sfx.win()
        }
      }

      for (const p of s.popups) p.ttl--
      s.popups = s.popups.filter(p => p.ttl > 0)
      if (s.shake > 0) s.shake *= 0.9
      if (s.chromatic > 0) s.chromatic *= 0.92

      setScore(s.score)

      if (s.landers.length === 0 && s.mutants.length === 0) {
        s.level++
        setLevel(s.level)
        s.bombs = Math.max(s.bombs, Math.min(s.bombs + 1, 5))
        setBombs(s.bombs)
        seedWave(s.level)
      }

      if (s.humans.filter(h => h.alive).length === 0 && s.mutants.length === 0) {
        for (let i = 0; i < 6; i++)
          s.mutants.push({ x: Math.random() * WORLD_W, y: 60 + Math.random() * 100, vx: 0, vy: 0 })
      }
    }

    const worldToScreen = (x, camX) => {
      let dx = x - camX
      if (dx > WORLD_W / 2) dx -= WORLD_W
      if (dx < -WORLD_W / 2) dx += WORLD_W
      return dx
    }

    const drawShip = (x, y, dir, flame) => {
      glow(ctx, x - 16 * dir, y, 10 + flame * 7 + Math.random() * 2, '#ff9f43', 0.85)
      putPixels(ctx, SHIP[dir], x, y, PIXEL)
    }

    const draw = (f) => {
      const s = state.current; if (!s) return
      ctx.save()
      const reducedEl = document.querySelector('[data-reduced-motion="true"]')
      if (!reducedEl && s.shake > 0.1) {
        ctx.translate((Math.random() - 0.5) * s.shake * 0.4, (Math.random() - 0.5) * s.shake * 0.4)
      }
      evening(ctx, CANVAS_W, CANVAS_H)

      // Star parallax
      ctx.fillStyle = '#dfe5ff'
      for (let i = 0; i < 60; i++) {
        const seed = i * 173
        const sx = ((seed - s.camX * 0.4) % CANVAS_W + CANVAS_W) % CANVAS_W
        const sy = ((i * 41) % (CANVAS_H - RADAR_H - 20)) + RADAR_H + 10
        ctx.globalAlpha = (0.25 + (i % 4) * 0.18) * Math.max(0.15, 1 - sy / GROUND_Y)
        ctx.fillRect(sx, sy, i % 5 ? 1.2 : 2, i % 5 ? 1.2 : 2)
      }
      ctx.globalAlpha = 1
      ridge(ctx, s.camX, WORLD_W / 4, 368, 130, '#33205f')
      ridge(ctx, s.camX, WORLD_W / 2, 386, 88, '#241a4c')

      // Radar strip
      const radarPad = 24
      ctx.fillStyle = 'rgba(5,9,32,0.82)'
      ctx.strokeStyle = 'rgba(125,160,255,0.75)'
      ctx.lineWidth = 1.2
      ctx.beginPath(); ctx.roundRect(radarPad, 6, CANVAS_W - radarPad*2, RADAR_H - 12, 7); ctx.fill(); ctx.stroke()
      ctx.fillStyle = 'rgba(156,245,200,0.35)'
      ctx.fillRect(radarPad + 6, RADAR_H - 11, CANVAS_W - radarPad*2 - 12, 1.2)
      const radarW = CANVAS_W - radarPad * 2
      const radarH = RADAR_H - 12
      const toRadar = (wx, wy) => ({
        x: radarPad + ((wx / WORLD_W) * radarW),
        y: 6 + (wy / CANVAS_H) * radarH,
      })
      // Camera window rectangle
      {
        const l = toRadar(wrap(s.camX), 0).x
        const w = (CANVAS_W / WORLD_W) * radarW
        // Cut at the side of the strip when the view runs over the seam.
        ctx.save()
        ctx.beginPath(); ctx.rect(radarPad, 6, radarW, radarH); ctx.clip()
        ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.strokeStyle = 'rgba(255,255,255,0.6)'
        for (const x of [l, l - radarW]) { ctx.beginPath(); ctx.roundRect(x, 8, w, radarH - 4, 4); ctx.fill(); ctx.stroke() }
        ctx.restore()
      }
      for (const h of s.humans) if (h.alive) {
        const r = toRadar(h.x, h.y)
        ctx.fillStyle = '#ffe066'
        ctx.fillRect(r.x - 1, r.y - 2, 2.4, 3.4)
      }
      for (const l of s.landers) if (!l.dead) {
        const r = toRadar(l.x, l.y)
        ctx.fillStyle = '#ff5a70'
        ctx.fillRect(r.x - 1.7, r.y - 1.7, 3.4, 3.4)
      }
      for (const m of s.mutants) if (!m.dead) {
        const r = toRadar(m.x, m.y)
        ctx.fillStyle = '#d86bff'
        ctx.fillRect(r.x - 1.7, r.y - 1.7, 3.4, 3.4)
      }
      {
        const r = toRadar(s.player.x, s.player.y)
        glow(ctx, r.x, r.y, 9, '#37e0ff', 0.8)
        ctx.fillStyle = '#c9f8ff'; ctx.fillRect(r.x - 2.4, r.y - 2.4, 4.8, 4.8)
      }

      // Terrain
      ctx.strokeStyle = '#8df5cf'
      ctx.lineWidth = 2.4
      ctx.lineJoin = 'round'
      ctx.beginPath()
      const camIdx = Math.floor(s.camX / 16)
      let started = false
      for (let i = -2; i < CANVAS_W / 16 + 4; i++) {
        const idx = ((camIdx + i) % s.terrain.length + s.terrain.length) % s.terrain.length
        const p = s.terrain[idx]
        const sx = i * 16 - (s.camX % 16)
        const sy = p.y
        if (!started) { ctx.moveTo(sx, sy); started = true }
        else ctx.lineTo(sx, sy)
      }
      ctx.stroke()
      const land = ctx.createLinearGradient(0, GROUND_Y - 60, 0, CANVAS_H)
      land.addColorStop(0, '#1f6a68'); land.addColorStop(0.45, '#143f55'); land.addColorStop(1, '#0a1730')
      ctx.lineTo(CANVAS_W + 80, CANVAS_H); ctx.lineTo(-80, CANVAS_H); ctx.closePath()
      ctx.fillStyle = land; ctx.fill()
      // The plain in front of the hills, where the humans walk.
      const plain = ctx.createLinearGradient(0, GROUND_Y - 6, 0, CANVAS_H)
      plain.addColorStop(0, '#3f9c7c'); plain.addColorStop(0.12, '#256b62'); plain.addColorStop(1, '#0c2236')
      ctx.fillStyle = plain
      ctx.fillRect(-20, GROUND_Y - 6, CANVAS_W + 40, CANVAS_H)
      for (let i = 0; i < STONES; i++) {
        const sx = worldToScreen(i * WORLD_W / STONES + (i * 37) % 50, s.camX), wide = 9 + (i * 7) % 16
        if (sx < -30 || sx > CANVAS_W + 30) continue
        const y = GROUND_Y + 8 + (i * 29) % 38
        ctx.fillStyle = 'rgba(4,16,32,0.4)'
        ctx.beginPath(); ctx.ellipse(sx, y, wide, wide * 0.28, 0, 0, Math.PI * 2); ctx.fill()
        ctx.fillStyle = 'rgba(160,245,210,0.16)'
        ctx.beginPath(); ctx.ellipse(sx, y + wide * 0.16, wide, wide * 0.24, 0, 0, Math.PI); ctx.fill()
      }

      // Humans
      for (const h of s.humans) {
        if (!h.alive) continue
        const sx = worldToScreen(h.x, s.camX)
        if (sx < -20 || sx > CANVAS_W + 20) continue
        glow(ctx, sx, h.y, 13, '#ffc83d', 0.4)
        putPixels(ctx, HUMAN[h.waveArms && f % 24 < 12 ? 2 : Math.floor(f / 14) % 2], sx, h.y - 2, 1.5)
      }

      for (const l of s.landers) {
        const sx = worldToScreen(l.x, s.camX)
        if (sx < -30 || sx > CANVAS_W + 30) continue
        if (l.state === 'lift') {
          const ray = ctx.createLinearGradient(0, l.y + 6, 0, l.y + 26)
          ray.addColorStop(0, 'rgba(255,176,166,0.75)'); ray.addColorStop(1, 'rgba(255,66,92,0)')
          ctx.fillStyle = ray
          ctx.beginPath(); ctx.moveTo(sx - 3, l.y + 6); ctx.lineTo(sx + 3, l.y + 6); ctx.lineTo(sx + 9, l.y + 26); ctx.lineTo(sx - 9, l.y + 26); ctx.fill()
        }
        glow(ctx, sx, l.y, 20, '#ff425c', 0.4)
        putPixels(ctx, LANDER, sx, l.y, PIXEL)
      }
      for (const m of s.mutants) {
        const sx = worldToScreen(m.x, s.camX)
        if (sx < -30 || sx > CANVAS_W + 30) continue
        glow(ctx, sx, m.y, 22, '#c93cff', 0.5)
        putPixels(ctx, MUTANT[Math.floor(f / 6) % 2], sx, m.y, PIXEL)
      }

      for (const b of s.bullets) {
        const sx = worldToScreen(b.x, s.camX)
        if (sx < -6 || sx > CANVAS_W + 6) continue
        const tail = sx - Math.sign(b.vx) * 34
        const beam = ctx.createLinearGradient(tail, 0, sx, 0)
        beam.addColorStop(0, 'rgba(56,214,245,0)'); beam.addColorStop(1, '#eafcff')
        ctx.fillStyle = beam
        ctx.fillRect(Math.min(sx, tail), b.y - 1.3, 34, 2.6)
        glow(ctx, sx, b.y, 9, '#38d6f5', 0.7)
      }
      for (const b of s.enemyBullets) {
        const sx = worldToScreen(b.x, s.camX)
        if (sx < -6 || sx > CANVAS_W + 6) continue
        glow(ctx, sx, b.y, 11, '#ff4d8d', 0.95)
        ctx.fillStyle = '#ffe3ee'
        ctx.beginPath(); ctx.arc(sx, b.y, 2.2, 0, Math.PI * 2); ctx.fill()
      }
      for (const m of s.booms) burst(ctx, worldToScreen(m.x, s.camX), m.y, m.t, 34, m.color)

      const psx = worldToScreen(s.player.x, s.camX)
      if (s.player.alive) {
        if (!s.startT || f % 8 < 5) drawShip(psx, s.player.y, s.player.dir, Math.min(1, Math.abs(s.player.vx) / 250))
      } else {
        burst(ctx, psx, s.player.y, s.player.deathT / 1.2, 74, '#ff8a4c', 20)
      }

      for (const p of s.popups) {
        const sx = p.worldX ? worldToScreen(p.x, s.camX) : p.x
        if (sx < -40 || sx > CANVAS_W + 40) continue
        ctx.globalAlpha = Math.min(1, p.ttl / 25)
        say(ctx, p.text, sx, p.y - 10 - (60 - p.ttl) * 0.4, p.color, 14)
      }
      ctx.globalAlpha = 1

      if (s.startT > 0) say(ctx, `Wave ${s.level}`, CANVAS_W / 2, 150, '#ffe066', 36, 800)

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
  }, [status, soundOn, sfx, seedWave])

  useEffect(() => { sfx.setEnabled(soundOn) }, [soundOn, sfx])

  const touchHold = (dir, v) => {
    keys.current[{ left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown' }[dir]] = v
    if (v && status === 'ready') setStatus('playing')
  }

  return (
    <GameShell
      title="Defender"
      category="Retro"
      score={score}
      best={best}
      level={level}
      status={status}
      extraStats={
        <>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Lives</span>
            <span className="text-xl sm:text-2xl font-bold tabular-nums text-cyan-300">{lives}</span>
          </div>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Bombs</span>
            <span className="text-xl sm:text-2xl font-bold tabular-nums text-rose-300">{bombs}</span>
          </div>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Warps</span>
            <span className="text-xl sm:text-2xl font-bold tabular-nums text-fuchsia-300">{warps}</span>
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
          dirs={['left', 'right', 'up', 'down']} onDir={touchHold}
          actions={[
            { label: 'Fire', icon: Crosshair, tone: 'fire', repeat: true, onPress: fire },
            { label: 'Bomb', icon: Bomb, tone: 'rare', onPress: smartBomb },
            { label: 'Warp', icon: Sparkles, tone: 'rare', onPress: hyperspace },
          ]}
        />
      )}
      controls={[
        { key: 'Arrows', label: 'Fly' },
        { key: 'Space',  label: 'Fire' },
        { key: 'B',      label: 'Smart Bomb' },
        { key: 'H',      label: 'Hyperspace' },
        { key: 'P',      label: 'Pause' },
      ]}
    >
      <canvas ref={canvasRef} className="touch-none" style={fitBoard(CANVAS_W, CANVAS_H)} />
      {status === 'ready' && <StartHint low />}
    </GameShell>
  )
}
