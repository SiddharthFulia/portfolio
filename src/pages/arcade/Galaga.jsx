// Galaga — Namco 1981, vertical shooter. Enemies enter the screen along
// bezier flight paths, take up a slot in a formation grid, and then
// break out one at a time to dive-attack the player also along beziers.
//
// Formation:
//   5 rows × 10 columns near the top. Row 0 = bosses (2 slots), rows 1-4
//   = fighters. Formation gently sways left/right.
//
// Bezier attack paths:
//   Each enemy stores a list of cubic bezier control points. A phase
//   variable 0..1 walks the current segment. When phase hits 1 we advance
//   to the next segment. Cubics give the classic loop-de-loop dive.
//
// Boss tractor beam:
//   When a boss dives directly overhead of the player without firing,
//   it may activate a "tractor beam" cone. If the beam catches the
//   player fighter, the player loses a life but the fighter is
//   *captured* and displayed next to the boss. Shooting the captor
//   frees the fighter and it docks onto the surviving player,
//   producing a dual-fighter (double firepower for a while).
//
// Challenge stages:
//   Every 4th stage is a "challenging stage" — enemies fly formations
//   without firing. Bonus score for every hit; extra bonus for full
//   sweep.
//
// Rendering: chunky pixel sprites with a 2-frame wing beat over a nebula
// and three layers of moving stars.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Crosshair } from 'lucide-react'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import TouchPad from '../../components/arcade/TouchPad'
import { backdrop, burst, glow, pixelArt, putPixels, say, seeded } from '../../components/arcade/canvasArt'
import { fitBoard } from '../../components/arcade/fitBoard'
import sharpCanvas from '../../components/arcade/sharpCanvas'
import { fixedSteps } from '../../components/arcade/fixedSteps'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { getSfx } from '../../components/arcade/sfx'

const CANVAS_W = 480
const CANVAS_H = 640
const FORMATION_COLS = 10
const FORMATION_ROWS = 5

const RULES = [
  { heading: 'Goal', body: 'Shoot down every enemy in the formation before they wipe you out. Each stage refills the grid with a mix of bosses, fighters and drones.' },
  { heading: 'Controls', body: '← → / A D — move the fighter left/right along the bottom of the screen.\nSpace / ↑ / W — fire (hold back between shots; the dual fighter fires two at once).\nP pauses; R restarts.' },
  { heading: 'Formation', body: 'Enemies enter along cubic bezier paths and settle into a 5×10 grid: row 0 mixes bosses (worth more, take 2 hits) with fighters, rows 1-4 are fighters. The grid sways left/right hypnotically.' },
  { heading: 'Dive attacks', body: 'From formation, enemies periodically break out and dive at you along a looping bezier trajectory. Diving enemies also drop bullets. Higher stages send more divers at once.' },
  { heading: 'Tractor beam', body: 'A boss diving directly overhead may unfurl a pink tractor beam. Getting caught costs a life, and the boss carries your fighter off. Shoot that boss to free it: for 20 seconds you fly a "dual fighter" that fires two shots at once.' },
  { heading: 'Challenging stages', body: 'Every few stages (3, 4 or 8, by difficulty) there is a bonus round. Enemies fly the formation paths without firing. Each hit scores double and clearing the entire wave grants a big sweep bonus.' },
  { heading: 'Difficulty', body: 'Easy = few dives, rare tractor beams, challenge stage every 3 rounds. Hard = frequent dives, common tractor beams, challenge stage every 8. Custom exposes dive frequency, tractor-beam chance, challenge cadence, and attack complexity (how often a wingman joins a dive).' },
]

const DIFFICULTIES = {
  Easy:   { diveChance: 0.003, dualChance: 0.004, challengeEvery: 3, attackComplex: 0.7 },
  Medium: { diveChance: 0.005, dualChance: 0.008, challengeEvery: 4, attackComplex: 1.0 },
  Hard:   { diveChance: 0.008, dualChance: 0.02, challengeEvery: 8, attackComplex: 1.5 },
}

const CUSTOM_SCHEMA = {
  diveChance:     { label: 'Dive frequency',   min: 0.001, max: 0.015, step: 0.001, default: 0.005 },
  dualChance:     { label: 'Tractor-beam chance', min: 0.001, max: 0.05, step: 0.001, default: 0.008 },
  challengeEvery: { label: 'Challenge every',  min: 2,   max: 10,  step: 1, default: 4 },
  attackComplex:  { label: 'Attack complexity', min: 0.5, max: 2.0, step: 0.1, default: 1.0 },
}
const FORMATION_TOP = 90
const FORMATION_LEFT = 60
const CELL_W = 36
const CELL_H = 32

// Sprites: left halves, mirrored by pixelArt(), PIXEL units per pixel. Enemies
// look down, the way they dive. Two frames each: wings out and wings back.
const PIXEL = 2
const both = (frames, colours) => frames.map((rows) => pixelArt(rows, colours))
const BOSS = [
  ['......gg', '.....gGG', '...YYGGG', '..YYgGGG', 'P..YgGRG', 'PP..gGRW', 'PPp.gGGG', 'pPPpGGGG', 'pPPPpGGg', '.pPPPpGg', '..pPP.pG', '...pP..G', '....p..g'],
  ['......gg', '.....gGG', '...YYGGG', '..YYgGGG', '.P.YgGRG', '.PP.gGRW', '.PPpgGGG', '.pPPGGGG', '.pPPpGGg', '..pPPpGg', '..pPPpG.', '...pP.G.', '...p..g.'],
]
const MOTH = [
  ['.....RR', '.B..RRR', 'BBB.RWE', 'BBBBRWE', 'bBBBRRR', 'bBWBBRR', '.BWBBRR', '.bBBbRR', '..bBbrR', '...bb.r', '....b.r'],
  ['.....RR', '....RRR', '.B..RWE', '.BB.RWE', '.BBBRRR', '.BWBBRR', '.BWBBRR', '..BBbRR', '..bBbrR', '...bb.r', '...b..r'],
]
const BEE = [
  ['....YY', '.C.YYY', 'CCCYWE', 'cCCDDD', '.cCYYY', '..CDDD', '...YYY', '...DDD', '....YY', '.....D'],
  ['....YY', '...YYY', '.C.YWE', '.CCDDD', '.CCYYY', '.cCDDD', '..cYYY', '...DDD', '....YY', '.....D'],
]
const FIGHTER = ['....W', '....W', '...WW', '...WC', 'R..WC', 'W.WWC', 'W.WWW', 'WWWBW', 'WWBBR', 'WB.RR', 'W..rR', '...r.']
const ART = {
  boss: both(BOSS, { G: '#6ee787', g: '#1d8a52', Y: '#ffd24a', P: '#c084fc', p: '#6d28d9', R: '#ff4d6a', W: '#ffffff' }),
  // Hit once: it turns blue, the next shot takes it.
  hurt: both(BOSS, { G: '#7cc4ff', g: '#2158b8', Y: '#ff9ad5', P: '#818cf8', p: '#3730a3', R: '#ff4d6a', W: '#ffffff' }),
  moth: both(MOTH, { R: '#ff5f73', r: '#a51236', B: '#6bb8ff', b: '#1f4fb8', W: '#ffffff', E: '#10122e' }),
  bee: both(BEE, { Y: '#ffd24a', D: '#c2571a', C: '#4fe3d6', c: '#0c7f86', W: '#ffffff', E: '#10122e' }),
  fighter: pixelArt(FIGHTER, { W: '#f1f5ff', C: '#38d6f5', B: '#5b7bff', R: '#ff4d6a', r: '#ffb14a' }),
  captive: pixelArt(FIGHTER, { W: '#ff9aa8', C: '#7a1030', B: '#c01f45', R: '#ff4d6a', r: '#7a1030' }),
}

// A far nebula; the stars in front of it move.
const nebula = backdrop((g) => {
  const sky = g.createLinearGradient(0, 0, 0, CANVAS_H)
  sky.addColorStop(0, '#0a0b2a'); sky.addColorStop(0.55, '#070718'); sky.addColorStop(1, '#0d0a26')
  g.fillStyle = sky; g.fillRect(0, 0, CANVAS_W, CANVAS_H)
  // Clouds along a band from the lower left to the upper right.
  const next = seeded(5)
  for (let i = 0; i < 46; i++) {
    const along = next(), off = (next() - 0.5) * 260
    glow(g, along * CANVAS_W + off * 0.6, CANVAS_H * (1 - along) + off, 60 + next() * 120, ['#4338ca', '#9d174d', '#1d4ed8', '#6d28d9'][i % 4], 0.14)
  }
})

const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

// Cubic bezier helper: p0 + 3(1-t)²t·p1 + 3(1-t)t²·p2 + t³·p3
const bezier = (t, p0, p1, p2, p3) => {
  const u = 1 - t
  return {
    x: u*u*u*p0.x + 3*u*u*t*p1.x + 3*u*t*t*p2.x + t*t*t*p3.x,
    y: u*u*u*p0.y + 3*u*u*t*p1.y + 3*u*t*t*p2.y + t*t*t*p3.y,
  }
}

// Compute the formation slot's screen position, factoring in sway.
const formationPos = (row, col, swayT) => ({
  x: FORMATION_LEFT + col * CELL_W + Math.sin(swayT + row * 0.4) * 20,
  y: FORMATION_TOP + row * CELL_H,
})

// Build the entry path for a wave. Enemies stream in from the left or
// right, loop, then settle into their formation slot. `slot` is
// { row, col }. Returns [segments] where each segment is 4 bezier points.
const entryPathTo = (slot, side, swayT) => {
  const target = formationPos(slot.row, slot.col, swayT)
  const startX = side === 'left' ? -30 : CANVAS_W + 30
  const startY = 40 + Math.random() * 100
  const midX1 = side === 'left' ? 60 : CANVAS_W - 60
  const midY1 = 100
  const midX2 = side === 'left' ? CANVAS_W * 0.75 : CANVAS_W * 0.25
  const midY2 = 240
  return [
    // Big swoop
    [
      { x: startX, y: startY },
      { x: midX1, y: midY1 },
      { x: midX2, y: midY2 - 60 },
      { x: midX2, y: midY2 },
    ],
    // Loop to formation
    [
      { x: midX2, y: midY2 },
      { x: target.x + (side === 'left' ? 80 : -80), y: 120 },
      { x: target.x + (side === 'left' ? -40 : 40), y: 90 },
      { x: target.x, y: target.y },
    ],
  ]
}

// Attack dive: enemy leaves formation and swoops toward the bottom half,
// looping past the player's approximate x.
const attackPath = (from, playerX) => [
  [
    { x: from.x, y: from.y },
    { x: from.x + (Math.random() - 0.5) * 200, y: from.y + 100 },
    { x: playerX + (Math.random() - 0.5) * 120, y: 340 },
    { x: playerX + (Math.random() - 0.5) * 60,  y: 460 },
  ],
  [
    { x: playerX + (Math.random() - 0.5) * 60,  y: 460 },
    { x: playerX - 180, y: 640 },
    { x: from.x - 40,   y: 520 },
    { x: from.x,        y: from.y }, // returns to slot
  ],
]

const newEnemy = (row, col, side, swayT) => ({
  row, col,
  slot: { row, col },
  x: side === 'left' ? -30 : CANVAS_W + 30,
  y: 40,
  state: 'entering',       // entering | formation | attacking | captured
  path: entryPathTo({ row, col }, side, swayT),
  seg: 0,
  t: 0,
  speed: 0.008 + Math.random() * 0.004,
  boss: row === 0,
  angle: 0,
  captiveOfBoss: null,
  hasCaptive: false,
  cooldown: Math.random() * 2 + 1,
})

export default function Galaga() {
  const canvasRef = useRef(null)
  const rafRef = useRef(0)

  useEffect(() => sharpCanvas(canvasRef.current, CANVAS_W, CANVAS_H), [])

  const [status, setStatus] = useState('ready')
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem('arcade.galaga.best') || 0))
  const [stage, setStage] = useState(1)
  const [lives, setLives] = useState(3)
  const [soundOn, setSoundOn] = useState(true)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('galaga'))
  const [customValues, setCustomValues] = useState(() => savedCustom('galaga', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])

  const state = useRef(null)
  const keys = useRef({})
  const sfx = useMemo(() => getSfx(), [])

  const reset = useCallback(() => {
    state.current = {
      player: { x: CANVAS_W / 2, y: CANVAS_H - 60, dual: false, dualTimer: 0, alive: true, deathT: 0, captured: false, capturedByBoss: null },
      bullets: [],
      enemyBullets: [],
      enemies: [],
      stars: Array.from({ length: 70 }, () => ({ x: Math.random() * CANVAS_W, y: Math.random() * CANVAS_H, s: Math.random() * 2 + 0.5, layer: Math.floor(Math.random()*3) })),
      score: 0,
      stage: 1,
      lives: 3,
      swayT: 0,
      spawnQueue: [],
      spawnDelay: 0,
      stageIntroT: 90,
      isChallenging: false,
      challengeHits: 0,
      challengeMax: 0,
      shake: 0,
      chromatic: 0,
      popups: [],
      booms: [],              // {x, y, t, color}: enemies flying apart
      cooldown: 0,
      beam: null,             // { boss: enemyRef, alpha }
    }
    setScore(0); setStage(1); setLives(3); setStatus('ready')
    queueStage(1)
  }, [])

  const queueStage = (stg) => {
    const s = state.current
    s.stage = stg
    s.isChallenging = stg % cfgRef.current.challengeEvery === 0
    s.challengeHits = 0
    s.stageIntroT = 90
    // Fill queue with { row, col, side }
    const q = []
    for (let row = 0; row < FORMATION_ROWS; row++) {
      for (let col = 0; col < FORMATION_COLS; col++) {
        // Row 0 gets fewer bosses
        if (row === 0 && (col < 4 || col >= 6)) continue
        q.push({ row, col, side: col < FORMATION_COLS / 2 ? 'left' : 'right' })
      }
    }
    // Shuffle for variety
    q.sort(() => Math.random() - 0.5)
    s.spawnQueue = q
    s.challengeMax = q.length
  }

  useEffect(() => { reset() }, [reset])

  useEffect(() => {
    const down = (e) => {
      keys.current[e.key] = true
      if ([' ', 'ArrowUp', 'w', 'W'].includes(e.key)) fire()
      if (['ArrowLeft','ArrowRight','ArrowUp',' '].includes(e.key)) e.preventDefault()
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
    if (s.cooldown > 0 || !s.player.alive) return
    s.bullets.push({ x: s.player.x, y: s.player.y - 20, vy: -9 })
    if (s.player.dual) s.bullets.push({ x: s.player.x + 20, y: s.player.y - 20, vy: -9 })
    s.cooldown = 8
    if (soundOn) sfx.laser()
    if (status === 'ready') setStatus('playing')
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
      if (!s.player.alive) return
      s.player.alive = false
      s.player.deathT = 0
      s.shake = 22
      s.chromatic = 30
      if (soundOn) sfx.death()
    }

    const step = (dt) => {
      const s = state.current; if (!s) return
      s.stageIntroT = Math.max(0, s.stageIntroT - 1)
      s.swayT += dt * 0.6

      // Player death animation
      if (!s.player.alive) {
        s.player.deathT += dt
        if (s.player.deathT > 1.2) {
          if (s.lives <= 1) {
            s.lives = 0
            setLives(0)
            setStatus('over')
            const prev = Number(localStorage.getItem('arcade.galaga.best') || 0)
            if (s.score > prev) {
              localStorage.setItem('arcade.galaga.best', String(s.score))
              setBest(s.score)
            }
            return
          }
          s.lives--
          setLives(s.lives)
          s.player.alive = true
          s.player.deathT = 0
          s.player.dual = false
          s.player.captured = false
          s.player.x = CANVAS_W / 2
        }
        return
      }

      s.cooldown = Math.max(0, s.cooldown - 1)

      // Player movement
      const spd = 240
      if (keys.current.ArrowLeft || keys.current.a || keys.current.A) s.player.x -= spd * dt
      if (keys.current.ArrowRight || keys.current.d || keys.current.D) s.player.x += spd * dt
      s.player.x = clamp(s.player.x, 24, CANVAS_W - 24 - (s.player.dual ? 20 : 0))

      // Dual timer
      if (s.player.dual) {
        s.player.dualTimer -= dt
        if (s.player.dualTimer <= 0) s.player.dual = false
      }

      // Stars
      for (const st of s.stars) {
        st.y += (st.layer + 1) * 0.4
        if (st.y > CANVAS_H) { st.y = 0; st.x = Math.random() * CANVAS_W }
      }

      // Spawn enemies from queue
      if (s.spawnQueue.length && s.stageIntroT === 0) {
        s.spawnDelay -= dt
        if (s.spawnDelay <= 0) {
          const spec = s.spawnQueue.shift()
          s.enemies.push(newEnemy(spec.row, spec.col, spec.side, s.swayT))
          s.spawnDelay = 0.35
        }
      }

      // Enemy bullets
      for (const b of s.enemyBullets) b.y += b.vy
      s.enemyBullets = s.enemyBullets.filter(b => b.y < CANVAS_H + 10 && !b.dead)

      // Player bullets
      for (const b of s.bullets) b.y += b.vy
      s.bullets = s.bullets.filter(b => b.y > -10 && !b.dead)

      // Enemy updates
      for (const e of s.enemies) {
        if (e.state === 'entering' || e.state === 'attacking') {
          e.t += e.speed
          const seg = e.path[e.seg]
          if (seg) {
            const p = bezier(Math.min(1, e.t), seg[0], seg[1], seg[2], seg[3])
            const pd = bezier(Math.min(1, e.t + 0.02), seg[0], seg[1], seg[2], seg[3])
            e.x = p.x; e.y = p.y
            e.angle = Math.atan2(pd.y - p.y, pd.x - p.x)
          }
          if (e.t >= 1) {
            e.t = 0
            e.seg++
            if (e.seg >= e.path.length) {
              if (e.state === 'entering') {
                e.state = 'formation'
              } else {
                e.state = 'formation'
              }
            }
          }
          // Bosses may fire tractor beam during attack (once)
          if (e.state === 'attacking' && e.boss && !e.hasCaptive &&
              Math.abs(e.x - s.player.x) < 30 && e.y < s.player.y - 40 && !s.beam) {
            if (Math.random() < cfgRef.current.dualChance) {
              s.beam = { boss: e, alpha: 0 }
            }
          }
        } else if (e.state === 'formation') {
          const fp = formationPos(e.slot.row, e.slot.col, s.swayT)
          e.x = fp.x; e.y = fp.y
          e.angle = Math.PI / 2 // point down
          e.cooldown -= dt
          if (!s.isChallenging && e.cooldown <= 0 && Math.random() < cfgRef.current.diveChance + s.stage * 0.001) {
            // Break out
            e.state = 'attacking'
            e.path = attackPath({ x: e.x, y: e.y }, s.player.x)
            e.seg = 0
            e.t = 0
            e.cooldown = 3 + Math.random() * 3
            const wingman = s.enemies.find((o) => o !== e && o.state === 'formation' && Math.abs(o.slot.col - e.slot.col) <= 1 && Math.abs(o.slot.row - e.slot.row) <= 1)
            if (wingman && Math.random() < 0.3 * cfgRef.current.attackComplex) {
              wingman.state = 'attacking'
              wingman.path = attackPath({ x: wingman.x, y: wingman.y }, s.player.x)
              wingman.seg = 0
              wingman.t = 0
              wingman.cooldown = 3 + Math.random() * 3
            }
          }
        }
        // Random shot, much more often from a diver
        if (!s.isChallenging && e.state !== 'entering' && Math.random() < (e.state === 'attacking' ? 0.008 : 0.0015) + s.stage * 0.0003) {
          s.enemyBullets.push({ x: e.x, y: e.y + 12, vy: 4 + Math.random() * 2 })
        }
        // Off-screen recovery
        if (e.y > CANVAS_H + 30) {
          e.y = -20
          e.x = CANVAS_W / 2 + (Math.random() - 0.5) * 100
          e.t = 0
          e.seg = 1
          e.state = 'entering'
          e.path = entryPathTo(e.slot, e.x < CANVAS_W / 2 ? 'left' : 'right', s.swayT)
        }
      }

      // Beam tractoring the player
      if (s.beam) {
        s.beam.alpha = Math.min(1, s.beam.alpha + dt * 2)
        const boss = s.beam.boss
        if (boss.dead || boss.state !== 'attacking' || Math.hypot(boss.x - s.player.x, boss.y - s.player.y) > 400) {
          s.beam = null
        } else if (s.beam.alpha >= 0.5 && Math.abs(boss.x - s.player.x) < 22 && boss.y < s.player.y - 30) {
          // Player captured
          if (!s.player.captured && s.player.alive) {
            s.player.captured = true
            s.player.capturedByBoss = boss
            boss.hasCaptive = true
            s.player.alive = false
            s.player.deathT = 0.6 // shorter penalty
            s.popups.push({ x: s.player.x, y: s.player.y, text: 'Captured!', ttl: 60, color: '#ff425c' })
            s.shake = 15
            if (soundOn) sfx.hit()
            s.beam = null
          }
        }
      }

      // Bullet vs enemy
      for (const b of s.bullets) {
        for (const e of s.enemies) {
          if (Math.abs(e.x - b.x) < 14 && Math.abs(e.y - b.y) < 14) {
            if (e.boss && !e.hurt) { // bosses take two hits
              e.hurt = true
              b.dead = true
              if (soundOn) sfx.hit()
              break
            }
            const pts = (e.boss ? (e.state === 'attacking' ? 400 : 150) : (e.state === 'attacking' ? 100 : 50)) * (s.isChallenging ? 2 : 1)
            s.score += pts
            s.popups.push({ x: e.x, y: e.y, text: `+${pts}`, ttl: 30, color: e.boss ? '#ffb8de' : '#37e0ff' })
            s.booms.push({ x: e.x, y: e.y, t: 0, color: e.boss ? '#c084fc' : e.row < 3 ? '#ff5f73' : '#ffd24a' })
            e.dead = true
            b.dead = true
            s.challengeHits++
            // The captive outlives the respawn that follows its capture.
            if (e.hasCaptive && s.player.alive) {
              // Free the fighter, dual mode!
              s.player.dual = true
              s.player.dualTimer = 20
              s.popups.push({ x: s.player.x, y: s.player.y - 30, text: 'Dual fighter!', ttl: 60, color: '#a3ff9c' })
              if (soundOn) sfx.win()
            }
            if (soundOn) sfx.hit()
            break
          }
        }
      }
      s.enemies = s.enemies.filter(e => !e.dead)
      s.bullets = s.bullets.filter(b => !b.dead)

      // Enemy bullet vs player
      if (s.player.alive) {
        for (const b of s.enemyBullets) {
          if (Math.abs(b.x - s.player.x) < 12 && Math.abs(b.y - s.player.y) < 14) {
            killPlayer()
            b.dead = true
            break
          }
        }
        // Enemy body vs player (kamikaze)
        for (const e of s.enemies) {
          if (e.state === 'attacking' && Math.abs(e.x - s.player.x) < 16 && Math.abs(e.y - s.player.y) < 16) {
            killPlayer()
            e.dead = true
            break
          }
        }
        s.enemies = s.enemies.filter(e => !e.dead)
      }

      // Popups + decay
      for (const p of s.popups) p.ttl--
      s.popups = s.popups.filter(p => p.ttl > 0)
      for (const m of s.booms) m.t += dt * 2.4
      s.booms = s.booms.filter(m => m.t < 1)
      if (s.shake > 0) s.shake *= 0.9
      if (s.chromatic > 0) s.chromatic *= 0.92

      setScore(s.score)

      // Stage clear
      if (s.spawnQueue.length === 0 && s.enemies.length === 0 && !s.beam) {
        if (s.isChallenging) {
          if (s.challengeHits === s.challengeMax) {
            s.score += 10000
            s.popups.push({ x: CANVAS_W / 2, y: CANVAS_H / 2, text: 'Perfect +10,000', ttl: 90, color: '#a3ff9c' })
          }
        }
        queueStage(s.stage + 1)
        setStage(s.stage)
        if (soundOn) sfx.win()
      }
    }

    const drawSprite = (e, f) => {
      const wing = Math.floor(f / 8) % 2 === 0
      ctx.save()
      ctx.translate(e.x, e.y)
      // rotate a bit if attacking
      if (e.state === 'attacking' || e.state === 'entering') {
        ctx.rotate(e.angle - Math.PI / 2)
      }
      if (e.hasCaptive) putPixels(ctx, ART.captive, 0, -28, PIXEL)
      const kind = e.boss ? (e.hurt ? 'hurt' : 'boss') : e.row < 3 ? 'moth' : 'bee'
      putPixels(ctx, ART[kind][wing ? 0 : 1], 0, 0, PIXEL)
      ctx.restore()
    }

    const draw = (f) => {
      const s = state.current; if (!s) return
      ctx.save()
      const reducedEl = document.querySelector('[data-reduced-motion="true"]')
      if (!reducedEl && s.shake > 0.1) {
        ctx.translate((Math.random() - 0.5) * s.shake * 0.4, (Math.random() - 0.5) * s.shake * 0.4)
      }
      nebula(ctx, CANVAS_W, CANVAS_H)
      // Stars: the nearer the layer, the faster, larger and brighter.
      for (const st of s.stars) {
        ctx.fillStyle = st.layer === 0 ? '#5a6bd8' : st.layer === 1 ? '#a9b6ff' : '#ffffff'
        ctx.fillRect(st.x, st.y, st.s * 0.8, st.s * (0.8 + st.layer * 0.5))
      }

      // Beam
      if (s.beam) {
        const boss = s.beam.boss
        ctx.save()
        ctx.globalAlpha = s.beam.alpha * 0.5
        const grd = ctx.createLinearGradient(boss.x, boss.y, boss.x, CANVAS_H)
        grd.addColorStop(0, 'rgba(245,190,255,0.95)')
        grd.addColorStop(1, 'rgba(192,132,252,0.1)')
        ctx.fillStyle = grd
        ctx.beginPath()
        ctx.moveTo(boss.x, boss.y + 8)
        ctx.lineTo(boss.x - 60, CANVAS_H)
        ctx.lineTo(boss.x + 60, CANVAS_H)
        ctx.closePath()
        ctx.fill()
        // Rings running down the cone.
        ctx.strokeStyle = '#ffffff'
        ctx.lineWidth = 2.4
        const long = CANVAS_H - boss.y
        for (let i = 0; i < 7; i++) {
          const k = ((f / 70 + i / 7) % 1)
          ctx.globalAlpha = s.beam.alpha * 0.55 * (1 - k)
          ctx.beginPath(); ctx.ellipse(boss.x, boss.y + 8 + long * k, 4 + 56 * k, 1.5 + 5 * k, 0, 0, Math.PI); ctx.stroke()
        }
        ctx.restore()
      }

      // Enemies
      for (const e of s.enemies) drawSprite(e, f)
      for (const m of s.booms) burst(ctx, m.x, m.y, m.t, 30, m.color)

      // Bullets
      for (const b of s.bullets) {
        glow(ctx, b.x, b.y + 4, 13, '#38d6f5', 0.75)
        ctx.fillStyle = '#eafcff'
        ctx.fillRect(b.x - 1.4, b.y - 2, 2.8, 12)
      }
      for (const b of s.enemyBullets) {
        glow(ctx, b.x, b.y + 3, 14, '#ff4d8d', 0.9)
        ctx.fillStyle = '#ffe3ee'
        ctx.fillRect(b.x - 1.6, b.y - 1, 3.2, 8)
      }

      // Player
      if (s.player.alive) {
        drawPlayerAt(ctx, s.player.x, s.player.y)
        if (s.player.dual) drawPlayerAt(ctx, s.player.x + 20, s.player.y)
      } else if (!s.player.captured) {
        burst(ctx, s.player.x, s.player.y, s.player.deathT / 1.1, 62, '#ff8a4c', 18)
      }

      // Popups
      for (const p of s.popups) {
        ctx.globalAlpha = Math.min(1, p.ttl / 30)
        say(ctx, p.text, p.x, p.y - (60 - p.ttl) * 0.4, p.color, 14)
      }
      ctx.globalAlpha = 1

      // Stage intro
      if (s.stageIntroT > 0) {
        say(ctx, s.isChallenging ? 'Challenging stage' : `Stage ${s.stage}`, CANVAS_W / 2, CANVAS_H / 2, s.isChallenging ? '#a3ff9c' : '#ffe066', 34, 800)
      }

      ctx.restore()

      if (!reducedEl && s.chromatic > 2) {
        ctx.save()
        ctx.globalCompositeOperation = 'screen'
        ctx.globalAlpha = 0.35
        ctx.drawImage(canvas, s.chromatic * 0.3, 0, CANVAS_W, CANVAS_H)
        ctx.restore()
      }
    }

    const drawPlayerAt = (ctx, x, y) => {
      glow(ctx, x, y + 14, 15 + Math.random() * 3, '#ffb14a', 0.8)
      putPixels(ctx, ART.fighter, x, y, PIXEL)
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
      title="Galaga"
      category="Retro"
      score={score}
      best={best}
      levelLabel="Stage"
      level={stage}
      status={status}
      extraStats={
        <div className="flex flex-col items-start">
          <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Lives</span>
          <span className="text-xl sm:text-2xl font-bold tabular-nums text-cyan-300">{lives}</span>
        </div>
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
        <TouchPad dirs={['left', 'right']} onDir={touchHold} actions={[{ label: 'Fire', icon: Crosshair, tone: 'fire', repeat: true, onPress: fire }]} />
      )}
      controls={[
        { key: '← →',   label: 'Move' },
        { key: 'Space', label: 'Fire' },
        { key: 'P',     label: 'Pause' },
      ]}
    >
      <canvas ref={canvasRef} className="touch-none" style={fitBoard(CANVAS_W, CANVAS_H)} />
      {status === 'ready' && <StartHint low />}
    </GameShell>
  )
}
