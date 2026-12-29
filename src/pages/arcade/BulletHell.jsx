// /arcade/bullet-hell — Bullet Hell (danmaku).
//
// Canvas-rendered bullet-hell shooter. The player is a small plane with
// a tiny (2-pixel-radius) hitbox drawn inside a much larger visual sprite
// — classic danmaku convention. The whole point is threading through
// dense patterns; if the hitbox were as big as the sprite the game would
// be impossible.
//
// Boss patterns cycle through:
//   1. Spiral   — bullets radiate from the boss, rotating over time
//   2. Wave     — sinusoidal streams left-right
//   3. Aimed    — bullets fire directly at the player position
//   4. Beam     — a single wide beam sweeps across the field
//
// Player has:
//   • 3 lives
//   • 2 bombs — press X (or tap Bomb) to clear the screen. Bombs also add a
//     brief invincibility window.
//   • "Focus mode" via Shift (or the Focus button) — less than half the speed,
//     and the hitbox is drawn, so you can thread narrow gaps.
//
// Graze — a bullet that passes within 24 units without hitting scores +2 pts
// and adds one to the graze counter. Encourages risk.
//
// Perf: typed arrays back the bullet pool (x, y, vx, vy, r, tint, alive), so
// several hundred bullets make no garbage. Each kind of bullet is painted once
// with its glow and then copied, at most one copy per bullet and frame.

import { useEffect, useMemo, useRef, useState } from 'react'
import { Bomb, Heart, ScanEye } from 'lucide-react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import TouchPad from '../../components/arcade/TouchPad'
import { backdrop, burst, glow, say, seeded, stamps } from '../../components/arcade/canvasArt'
import { fitBoard } from '../../components/arcade/fitBoard'
import { fixedSteps } from '../../components/arcade/fixedSteps'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { getSfx } from '../../components/arcade/sfx'
import sharpCanvas from '../../components/arcade/sharpCanvas'

const BEST_KEY = 'sid-arcade-bullethell-best'

const RULES = [
  { heading: 'Goal', body: 'Survive dense boss bullet patterns. Score climbs from bullets grazed and from the boss shot down. Losing all lives ends the run.' },
  { heading: 'Controls', body: 'Arrow keys / WASD — move the plane. On a phone, drag anywhere: the plane follows your finger.\nSpace or Z — shoot (the gun also auto-fires).\nShift — focus mode (half speed, hitbox indicator becomes visible, letting you thread tight gaps).\nX or the Bomb button — smart bomb (clears the screen + gives brief invincibility).\nP pauses; R restarts.' },
  { heading: 'Hitbox convention', body: 'Your visual sprite is a plane, but the real hitbox is a tiny circle at the centre: 4 px on Easy, 3 px on Medium, 2 px on Hard. This is a classic danmaku trick — everything looks impossibly tight but is actually thread-able if you focus.' },
  { heading: 'Graze', body: 'Pass within ~24 px of a bullet without being hit and you score +2, once per bullet. Easy doubles it, Hard halves it. Weaving close pays more than hiding at the edge.' },
  { heading: 'Boss patterns', body: 'Spiral — bullets radiate from the boss and rotate over time.\nWave — sinusoidal streams sweep left-right.\nAimed — bullets fire directly at your current position.\nBeam — a wide beam sweeps across the field, forcing dodges.' },
  { heading: 'Difficulty', body: 'Easy = 4 px hitbox, 5 bombs, only spiral/wave patterns, 2× graze bonus. Hard = 2 px hitbox, 1 bomb, all 4 patterns unlocked, half graze bonus. Custom exposes hitbox size, bomb count, patterns unlocked, and graze multiplier.' },
]

const DIFFICULTIES = {
  Easy:   { hitboxR: 4, bombCount: 5, patternsUnlocked: 2, grazeMult: 2.0 },
  Medium: { hitboxR: 3, bombCount: 2, patternsUnlocked: 3, grazeMult: 1.0 },
  Hard:   { hitboxR: 2, bombCount: 1, patternsUnlocked: 4, grazeMult: 0.5 },
}

const CUSTOM_SCHEMA = {
  hitboxR:          { label: 'Hitbox radius',  min: 1,   max: 8,   step: 1,  default: 3 },
  bombCount:        { label: 'Bomb count',     min: 0,   max: 6,   step: 1,  default: 2 },
  patternsUnlocked: { label: 'Patterns (1-4)', min: 1,   max: 4,   step: 1,  default: 3 },
  grazeMult:        { label: 'Graze multiplier', min: 0.2, max: 3.0, step: 0.1, default: 1.0 },
}

const MAX_BULLETS = 1024   // typed-array pool size — engine ceiling
const FIELD_W = 480
const FIELD_H = 720
const GRAZE_R  = 24
const PLAYER_SPEED = 4.2
const PLAYER_FOCUS_SPEED = 1.8
const PLAYER_BULLET_SPEED = 8
const PLAYER_FIRE_COOLDOWN = 90
const START_LIVES = 3

// Bullet colours by tint id: rose (aimed), violet (spiral), cyan (wave), amber (beam)
const BULLET_TINTS = ['#ff4f78', '#9b6bff', '#1fc8ee', '#ffb21f']

// Storm clouds at dusk. The rain of light in front of it is drawn live.
const storm = backdrop((g) => {
  const sky = g.createLinearGradient(0, 0, 0, FIELD_H)
  sky.addColorStop(0, '#1d0b2e'); sky.addColorStop(0.4, '#120a24'); sky.addColorStop(1, '#070a18')
  g.fillStyle = sky; g.fillRect(0, 0, FIELD_W, FIELD_H)
  const next = seeded(12)
  for (let i = 0; i < 44; i++) {
    const y = next() * FIELD_H
    glow(g, next() * FIELD_W, y, 70 + next() * 130, y < 260 ? '#a21d5b' : y < 480 ? '#4c1d95' : '#164e8a', 0.13)
  }
  glow(g, FIELD_W / 2, 110, 270, '#f43f7a', 0.22)
})

const stamp = stamps()
const disc = (g, x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }

// White heart, coloured rim: the solid part is as wide as what hits you.
const paintBullet = (color, r) => (g) => {
  const m = r * 2.6
  glow(g, m, m, m, color, 0.75)
  disc(g, m, m, r, color)
  disc(g, m, m, r * 0.62, '#ffffff')
}

// The mark that turns behind the boss.
const SIGIL = 78
const paintSigil = (g) => {
  g.translate(SIGIL, SIGIL)
  g.strokeStyle = '#ff9ec4'
  g.globalAlpha = 0.5
  for (const [r, w] of [[75, 1.6], [69, 0.8], [50, 1]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke() }
  g.lineWidth = 1
  for (let k = 0; k < 2; k++) {
    g.beginPath()
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + k * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 69, Math.sin(a) * 69) }
    g.closePath(); g.stroke()
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, long = i % 2 ? 60 : 55
    g.beginPath(); g.moveTo(Math.cos(a) * long, Math.sin(a) * long); g.lineTo(Math.cos(a) * 66, Math.sin(a) * 66); g.stroke()
  }
}
// Eight blades round the boss, and the shell that carries its eye.
const paintBlades = (g) => {
  g.translate(40, 40)
  for (let i = 0; i < 8; i++) {
    g.rotate(Math.PI / 4)
    const steel = g.createLinearGradient(0, -38, 0, -12)
    steel.addColorStop(0, '#ffd3e4'); steel.addColorStop(0.5, '#d9467a'); steel.addColorStop(1, '#5b1040')
    g.fillStyle = steel
    g.beginPath(); g.moveTo(0, -38); g.quadraticCurveTo(10, -24, 6, -10); g.lineTo(-6, -10); g.quadraticCurveTo(-3, -24, 0, -38); g.fill()
  }
}
const paintShell = (g) => {
  const shell = g.createRadialGradient(18, 14, 2, 24, 24, 23)
  shell.addColorStop(0, '#7b3b78'); shell.addColorStop(0.55, '#3a1646'); shell.addColorStop(1, '#170722')
  disc(g, 24, 24, 22, shell)
  g.strokeStyle = '#ff8fb8'; g.lineWidth = 1.6; g.beginPath(); g.arc(24, 24, 22, 0, Math.PI * 2); g.stroke()
  disc(g, 24, 24, 13.5, '#12040f')
  const white = g.createRadialGradient(21, 20, 1, 24, 24, 12)
  white.addColorStop(0, '#ffffff'); white.addColorStop(1, '#ffc2d6')
  disc(g, 24, 24, 11.5, white)
}
// The plane: 34 wide, its hitbox sits at 0,0.
const paintPlane = (g) => {
  g.translate(18, 18)
  const wing = g.createLinearGradient(0, -8, 0, 10)
  wing.addColorStop(0, '#ffffff'); wing.addColorStop(1, '#8fa3d9')
  g.fillStyle = wing
  g.beginPath()
  g.moveTo(0, -9); g.lineTo(16, 5); g.lineTo(16, 9); g.lineTo(5, 7); g.lineTo(7, 13); g.lineTo(0, 11)
  g.lineTo(-7, 13); g.lineTo(-5, 7); g.lineTo(-16, 9); g.lineTo(-16, 5); g.closePath(); g.fill()
  g.fillStyle = '#f59e0b'
  g.beginPath(); g.moveTo(16, 5); g.lineTo(16, 9); g.lineTo(11, 8); g.lineTo(11, 0.6); g.closePath(); g.fill()
  g.beginPath(); g.moveTo(-16, 5); g.lineTo(-16, 9); g.lineTo(-11, 8); g.lineTo(-11, 0.6); g.closePath(); g.fill()
  const hull = g.createLinearGradient(-4, 0, 4, 0)
  hull.addColorStop(0, '#c7d4ff'); hull.addColorStop(0.5, '#ffffff'); hull.addColorStop(1, '#93a5e0')
  g.fillStyle = hull
  g.beginPath(); g.moveTo(0, -17); g.quadraticCurveTo(5, -6, 4, 10); g.lineTo(-4, 10); g.quadraticCurveTo(-5, -6, 0, -17); g.fill()
  g.fillStyle = '#0ea5e9'
  g.beginPath(); g.ellipse(0, -7, 2, 4.4, 0, 0, Math.PI * 2); g.fill()
}

export default function BulletHell() {
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('bullet-hell'))
  const [customValues, setCustomValues] = useState(() => savedCustom('bullet-hell', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])

  const sfx = useMemo(() => getSfx(), [])
  const [soundOn, setSoundOn] = useState(true)
  useEffect(() => { sfx.setEnabled(soundOn) }, [soundOn, sfx])

  const canvasRef = useRef(null)
  const wrapRef = useRef(null)

  // Reactive UI state
  const [status, setStatus] = useState('ready')  // ready | playing | paused | over
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY) || 0))
  const [lives, setLives] = useState(START_LIVES)
  const [bombs, setBombs] = useState(() => cfgRef.current.bombCount)
  const [graze, setGraze] = useState(0)
  const [wave, setWave] = useState(1)
  const [shake, setShake] = useState(0)

  // Non-reactive game state (mutated per-frame — kept out of React re-render)
  const g = useRef({
    // Bullet pool (typed arrays)
    bx: new Float32Array(MAX_BULLETS),
    by: new Float32Array(MAX_BULLETS),
    bvx: new Float32Array(MAX_BULLETS),
    bvy: new Float32Array(MAX_BULLETS),
    br:  new Float32Array(MAX_BULLETS),
    btint: new Uint8Array(MAX_BULLETS),
    balive: new Uint8Array(MAX_BULLETS),
    // Player bullets (separate small pool)
    pbx: new Float32Array(64),
    pby: new Float32Array(64),
    pbvy: new Float32Array(64),
    pbalive: new Uint8Array(64),
    // Boss
    boss: { x: FIELD_W / 2, y: 120, hp: 600, hpMax: 600, spinPhase: 0, pattern: 'spiral', patternT: 0, alive: true },
    // Beam pattern rects
    beam: { active: false, x: FIELD_W / 2, w: 40, phase: 0 },
    // Player
    px: FIELD_W / 2,
    py: FIELD_H - 90,
    invuln: 0,           // ms remaining
    fireCd: 0,
    // Input
    keys: new Set(),
    touch: { active: false, dx: 0, dy: 0, focus: false, fire: true, bomb: false },
    // Timing
    waveT: 0,
    running: false,
    bombs: 0,
    wave: 1,
    // Live stats
    liveBullets: 0,
    grazedIds: new Set(),
    grazeThisFrame: 0,
    scoreAcc: 0,
    // Only for the eye
    waveMark: 0,   // frames the "Wave 2" on the field still stands
    booms: [],     // {x, y, t, size, color}; `wave` for the ring of a bomb
  })

  const spawnBullet = (x, y, vx, vy, r = 5, tint = 0) => {
    const s = g.current
    for (let i = 0; i < MAX_BULLETS; i++) {
      if (!s.balive[i]) {
        s.bx[i] = x; s.by[i] = y
        s.bvx[i] = vx; s.bvy[i] = vy
        s.br[i] = r
        s.btint[i] = tint
        s.balive[i] = 1
        return
      }
    }
    // Pool exhausted — engine cap hit. Drop bullet silently.
  }

  const spawnPlayerBullet = (x, y) => {
    const s = g.current
    for (let i = 0; i < s.pbx.length; i++) {
      if (!s.pbalive[i]) {
        s.pbx[i] = x; s.pby[i] = y; s.pbvy[i] = -PLAYER_BULLET_SPEED
        s.pbalive[i] = 1
        return
      }
    }
  }

  const boom = (x, y, size, color) => g.current.booms.push({ x, y, t: 0, size, color })

  const clearAllEnemyBullets = () => {
    g.current.balive.fill(0)
    g.current.liveBullets = 0
    g.current.grazedIds.clear()
  }

  const bomb = () => {
    // Count on the ref: the key handler closes over the first render's state,
    // so the bomb supply never ran out and the HUD went negative (and crashed).
    if (status !== 'playing' || g.current.bombs <= 0) return
    g.current.bombs -= 1
    setBombs(g.current.bombs)
    // Clear all live bullets
    clearAllEnemyBullets()
    // Damage boss
    g.current.boss.hp = Math.max(0, g.current.boss.hp - 80)
    // Invuln + shake
    g.current.invuln = 1500
    g.current.booms.push({ x: g.current.px, y: g.current.py, t: 0, size: 760, color: '#ffd27a', wave: true })
    setShake(1)
    sfx.boom()
  }

  const clearField = () => {
    const s = g.current
    s.bx.fill(0); s.by.fill(0); s.balive.fill(0)
    s.pbx.fill(0); s.pby.fill(0); s.pbalive.fill(0)
    s.boss = { x: FIELD_W / 2, y: 120, hp: 600, hpMax: 600, spinPhase: 0, pattern: 'spiral', patternT: 0, alive: true }
    s.beam = { active: false, x: FIELD_W / 2, w: 40, phase: 0 }
    s.px = FIELD_W / 2; s.py = FIELD_H - 90
    s.invuln = 1000; s.fireCd = 0
    s.waveT = 0
    s.scoreAcc = 0
    s.grazedIds.clear()
    s.waveMark = 90; s.booms = []
    setScore(0); setLives(START_LIVES); s.bombs = cfgRef.current.bombCount; s.wave = 1; setBombs(s.bombs); setGraze(0); setWave(1)
  }

  const start = () => {
    clearField()
    setStatus('playing')
  }

  const backToReady = () => {
    g.current.running = false
    clearField()
    draw() // nothing is drawn while the game waits
    setStatus('ready')
  }

  // Runs after the final score has landed in state (the game loop only ever
  // sees the score from the render that started it).
  useEffect(() => {
    if (status !== 'over' || score <= best) return
    setBest(score)
    localStorage.setItem(BEST_KEY, String(score))
  }, [status, score, best])

  const gameOver = () => {
    setStatus('over')
    sfx.death()
  }

  // Boss AI — every couple seconds, rotate the pattern.
  const stepBoss = (dt) => {
    const s = g.current
    const b = s.boss
    if (!b.alive) return
    b.patternT += dt
    b.spinPhase += dt * 0.001

    // Move boss in a lazy figure-8
    const t = performance.now() * 0.0005
    b.x = FIELD_W / 2 + Math.sin(t) * 140
    b.y = 100 + Math.sin(t * 2) * 30

    if (b.patternT > 4000) {
      // Rotate pattern — pool limited by difficulty
      const allPatterns = ['spiral', 'wave', 'aimed', 'beam']
      const unlocked = Math.max(1, Math.min(4, cfgRef.current.patternsUnlocked))
      const patterns = allPatterns.slice(0, unlocked)
      const idx = patterns.indexOf(b.pattern)
      b.pattern = patterns[(idx + 1) % patterns.length]
      b.patternT = 0
      s.beam.active = b.pattern === 'beam'
    }

    // Fire cadence — every ~35ms
    if (!b._lastFire) b._lastFire = 0
    b._lastFire += dt
    if (b._lastFire < 35) return
    b._lastFire = 0

    if (b.pattern === 'spiral') {
      const arms = 6
      for (let a = 0; a < arms; a++) {
        const ang = b.spinPhase * 3 + (Math.PI * 2 / arms) * a
        spawnBullet(b.x, b.y, Math.cos(ang) * 2.2, Math.sin(ang) * 2.2, 5, 1)
      }
    } else if (b.pattern === 'wave') {
      const rows = 5
      for (let r = 0; r < rows; r++) {
        const off = (r / rows) * Math.PI * 2
        const vy = 2 + Math.sin(b.spinPhase * 4 + off) * 0.8
        const vx = Math.cos(b.spinPhase * 2 + off) * 2
        spawnBullet(b.x + Math.sin(b.spinPhase * 4 + off) * 40, b.y + 10, vx, vy, 4, 2)
      }
    } else if (b.pattern === 'aimed') {
      // Fire aimed bursts of 5 toward the player with slight spread
      const dx = s.px - b.x, dy = s.py - b.y
      const dist = Math.hypot(dx, dy) || 1
      const ux = dx / dist, uy = dy / dist
      const spread = 0.25
      for (let k = -2; k <= 2; k++) {
        const ang = Math.atan2(uy, ux) + k * spread
        spawnBullet(b.x, b.y + 10, Math.cos(ang) * 3.0, Math.sin(ang) * 3.0, 4, 0)
      }
    } else if (b.pattern === 'beam') {
      // Beam sweep — spawn small bullets across a line perpendicular
      // to a slowly-rotating beam angle.
      s.beam.phase += dt * 0.0006
      const beamAng = Math.sin(s.beam.phase) * 0.6
      s.beam.x = b.x + Math.sin(s.beam.phase) * 120
      s.beam.w = 60
      // Also emit tiny random bullets around the boss for pressure
      for (let k = 0; k < 3; k++) {
        const ang = beamAng + (Math.random() - 0.5) * 0.8
        spawnBullet(b.x + Math.sin(beamAng) * 30, b.y + 20, Math.sin(ang) * 3.2, Math.cos(ang) * 3.2, 3, 3)
      }
    }
  }

  // Physics + collision — called every frame.
  const stepFrame = (dt) => {
    const s = g.current
    if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt)
    if (s.waveMark > 0) s.waveMark--
    for (const m of s.booms) m.t += dt / 600
    s.booms = s.booms.filter((m) => m.t < 1)

    // Player input
    let dx = 0, dy = 0
    if (s.keys.has('arrowleft') || s.keys.has('a')) dx -= 1
    if (s.keys.has('arrowright') || s.keys.has('d')) dx += 1
    if (s.keys.has('arrowup') || s.keys.has('w'))    dy -= 1
    if (s.keys.has('arrowdown') || s.keys.has('s'))  dy += 1
    if (s.touch.active) { dx = s.touch.dx; dy = s.touch.dy }
    const focus = s.keys.has('shift') || s.touch.focus
    const spd = focus ? PLAYER_FOCUS_SPEED : PLAYER_SPEED
    // Normalize diagonal
    const mag = Math.hypot(dx, dy)
    if (mag > 1) { dx /= mag; dy /= mag }
    s.px = Math.max(12, Math.min(FIELD_W - 12, s.px + dx * spd))
    s.py = Math.max(20, Math.min(FIELD_H - 20, s.py + dy * spd))

    // Player firing
    s.fireCd -= dt
    if ((s.keys.has(' ') || s.keys.has('z') || s.touch.fire) && s.fireCd <= 0) {
      spawnPlayerBullet(s.px - 6, s.py - 4)
      spawnPlayerBullet(s.px + 6, s.py - 4)
      s.fireCd = PLAYER_FIRE_COOLDOWN
      sfx.laser()
    }

    // Boss step
    stepBoss(dt)

    // Update player bullets → collide w/ boss
    for (let i = 0; i < s.pbx.length; i++) {
      if (!s.pbalive[i]) continue
      s.pby[i] += s.pbvy[i]
      if (s.pby[i] < -10) { s.pbalive[i] = 0; continue }
      // Boss hit test
      if (s.boss.alive && Math.hypot(s.pbx[i] - s.boss.x, s.pby[i] - s.boss.y) < 34) {
        s.pbalive[i] = 0
        s.boss.hp -= 3
        s.scoreAcc += 5
        if (s.boss.hp <= 0) {
          s.boss.alive = false
          s.beam.active = false // the beam dies with its boss
          s.scoreAcc += 3000
          boom(s.boss.x, s.boss.y, 150, '#ff6a9c')
          sfx.boom()
          setTimeout(() => {
            // Respawn boss stronger — next wave
            if (s.boss.alive) return // restarted meanwhile
            s.wave += 1
            s.waveMark = 90
            setWave(s.wave)
            const hp = 400 + s.wave * 200
            s.boss = { x: FIELD_W / 2, y: 120, hp, hpMax: hp, spinPhase: 0, pattern: 'spiral', patternT: 0, alive: true, _lastFire: 0 }
          }, 800)
        }
      }
    }

    // Update enemy bullets → collide with player
    let live = 0
    s.grazeThisFrame = 0
    for (let i = 0; i < MAX_BULLETS; i++) {
      if (!s.balive[i]) continue
      s.bx[i] += s.bvx[i]
      s.by[i] += s.bvy[i]
      // Cull off-screen
      if (s.bx[i] < -20 || s.bx[i] > FIELD_W + 20 || s.by[i] > FIELD_H + 20 || s.by[i] < -40) {
        s.balive[i] = 0
        s.grazedIds.delete(i)
        continue
      }
      live++
      const d = Math.hypot(s.bx[i] - s.px, s.by[i] - s.py)
      if (d < s.br[i] + cfgRef.current.hitboxR && s.invuln <= 0) {
        // HIT!
        s.balive[i] = 0
        s.invuln = 2000
        boom(s.px, s.py, 90, '#7dd3fc')
        sfx.hit()
        setLives((n) => {
          const nn = n - 1
          if (nn <= 0) { setTimeout(gameOver, 100); return 0 }
          return nn
        })
        clearAllEnemyBullets()
        setShake(1)
      } else if (d < GRAZE_R && !s.grazedIds.has(i)) {
        s.grazedIds.add(i)
        s.grazeThisFrame += 1
      }
    }
    s.liveBullets = live

    if (s.grazeThisFrame > 0) {
      const grazed = s.grazeThisFrame
      setGraze((g0) => g0 + grazed)
      s.scoreAcc += s.grazeThisFrame * 2 * cfgRef.current.grazeMult
    }

    // Beam damage
    if (s.beam.active && s.invuln <= 0) {
      const bx = s.beam.x
      const inBeam = Math.abs(s.px - bx) < s.beam.w / 2 && s.py > s.boss.y
      if (inBeam) {
        s.invuln = 2000
        boom(s.px, s.py, 90, '#7dd3fc')
        sfx.hit()
        setLives((n) => {
          const nn = n - 1
          if (nn <= 0) { setTimeout(gameOver, 100); return 0 }
          return nn
        })
        setShake(1)
      }
    }

    // Wave time
    s.waveT += dt
  }

  const draw = () => {
    const cvs = canvasRef.current
    if (!cvs) return
    const ctx = cvs.getContext('2d')
    const s = g.current
    const now = performance.now()
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    storm(ctx, FIELD_W, FIELD_H)

    // Rain of light, three depths. Quiet, so that it never looks like a bullet.
    const t = calm ? 0 : now * 0.03
    ctx.fillStyle = '#c4b5fd'
    for (let i = 0; i < 48; i++) {
      const deep = 1 + (i % 3)
      ctx.globalAlpha = 0.05 + deep * 0.045
      ctx.fillRect((i * 97) % FIELD_W, (t * deep + i * 151) % (FIELD_H + 40) - 40, 1, 8 * deep)
    }
    ctx.globalAlpha = 1

    // Beam
    if (s.beam.active && s.boss.alive) {
      const left = s.beam.x - s.beam.w / 2
      const grad = ctx.createLinearGradient(left, 0, left + s.beam.w, 0)
      grad.addColorStop(0, '#ff2d6400'); grad.addColorStop(0.08, '#ff2d6499'); grad.addColorStop(0.35, '#ff7aa6cc')
      grad.addColorStop(0.5, '#ffffffee')
      grad.addColorStop(0.65, '#ff7aa6cc'); grad.addColorStop(0.92, '#ff2d6499'); grad.addColorStop(1, '#ff2d6400')
      ctx.fillStyle = grad
      ctx.fillRect(left, s.boss.y + 10, s.beam.w, FIELD_H)
    }

    if (s.boss.alive) {
      const { x, y, spinPhase } = s.boss
      const turned = (angle, key, half, paint) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate(angle)
        stamp(ctx, key, -half, -half, half * 2, half * 2, paint)
        ctx.restore()
      }
      glow(ctx, x, y, 105, '#ff3d7f', 0.45)
      turned(spinPhase * 0.5, 'sigil', SIGIL, paintSigil)
      turned(-spinPhase * 1.6, 'blades', 40, paintBlades)
      stamp(ctx, 'shell', x - 24, y - 24, 48, 48, paintShell)
      // It looks at you.
      const look = Math.atan2(s.py - y, s.px - x)
      const ex = x + Math.cos(look) * 4.5, ey = y + Math.sin(look) * 4.5
      disc(ctx, ex, ey, 5.6, '#e11d62')
      disc(ctx, ex, ey, 2.8, '#1a0410')
      disc(ctx, ex - 1.6, ey - 1.8, 1.2, '#ffffff')

      // What is left of the boss
      const wide = FIELD_W - 40
      ctx.fillStyle = 'rgba(8,4,16,0.6)'
      ctx.beginPath(); ctx.roundRect(19, 17, wide + 2, 9, 4.5); ctx.fill()
      const life = wide * Math.max(0, s.boss.hp / s.boss.hpMax)
      if (life > 1) {
        const bar = ctx.createLinearGradient(20, 0, FIELD_W - 20, 0)
        bar.addColorStop(0, '#ffb21f'); bar.addColorStop(1, '#ff3d7f')
        ctx.fillStyle = bar
        ctx.beginPath(); ctx.roundRect(20, 18, life, 7, 3.5); ctx.fill()
      }
    }

    // Player bullets: seen, but behind everything that can hit you.
    for (let i = 0; i < s.pbx.length; i++) {
      if (!s.pbalive[i]) continue
      stamp(ctx, 'shot', s.pbx[i] - 6, s.pby[i] - 12, 12, 22, (c) => {
        glow(c, 6, 11, 11, '#38bdf8', 0.5)
        c.fillStyle = '#bae6fd'
        c.beginPath(); c.roundRect(4.6, 4, 2.8, 13, 1.4); c.fill()
      })
    }

    for (const m of s.booms) {
      if (!m.wave) { burst(ctx, m.x, m.y, m.t, m.size, m.color, 16); continue }
      ctx.strokeStyle = m.color
      for (const [wide, seen] of [[60, 0.12], [26, 0.25], [5, 0.9]]) {
        ctx.globalAlpha = seen * (1 - m.t)
        ctx.lineWidth = wide
        ctx.beginPath(); ctx.arc(m.x, m.y, m.size * (1 - (1 - m.t) ** 2), 0, Math.PI * 2); ctx.stroke()
      }
      ctx.globalAlpha = 1
    }

    // The plane. It blinks while nothing can hit it.
    const blink = s.invuln > 0 && (calm || Math.floor(now / 60) % 2 === 0)
    ctx.globalAlpha = blink ? 0.4 : 1
    glow(ctx, s.px, s.py + 14, calm ? 11 : 10 + Math.sin(now * 0.05) * 2, '#ffb347', 0.9)
    stamp(ctx, 'plane', s.px - 18, s.py - 18, 36, 36, paintPlane)
    ctx.globalAlpha = 1

    // Enemy bullets
    for (let i = 0; i < MAX_BULLETS; i++) {
      if (!s.balive[i]) continue
      const r = s.br[i], color = BULLET_TINTS[s.btint[i]], half = r * 2.6
      stamp(ctx, color + r, s.bx[i] - half, s.by[i] - half, half * 2, half * 2, paintBullet(color, r))
    }

    // What counts, while you focus: the hitbox, and the reach of a graze.
    if (s.keys.has('shift') || s.touch.focus) {
      ctx.strokeStyle = 'rgba(253,224,132,0.6)'
      ctx.lineWidth = 1
      ctx.beginPath(); ctx.arc(s.px, s.py, GRAZE_R, 0, Math.PI * 2); ctx.stroke()
      disc(ctx, s.px, s.py, cfgRef.current.hitboxR + 1.4, '#e11d48')
      disc(ctx, s.px, s.py, cfgRef.current.hitboxR, '#ffffff')
    }

    if (s.waveMark > 0) {
      ctx.globalAlpha = Math.min(1, s.waveMark / 20)
      say(ctx, `Wave ${s.wave}`, FIELD_W / 2, FIELD_H * 0.42, '#ffd9a0', 38, 800)
      ctx.globalAlpha = 1
    }
  }

  // The loop below only draws while you play; a new size has to be painted too.
  useEffect(() => sharpCanvas(canvasRef.current, FIELD_W, FIELD_H, draw), []) // eslint-disable-line

  // rAF driver
  useEffect(() => {
    if (status !== 'playing') return
    const s = g.current
    s.running = true
    let raf = 0
    const steps = fixedSteps()
    const loop = (now) => {
      if (!s.running) return
      for (let n = steps(now); n > 0; n--) stepFrame(1000 / 60)
      draw()
      // Flush accumulated score
      if (s.scoreAcc > 0) {
        const gain = s.scoreAcc // the updater can run after the reset below
        setScore((old) => old + gain)
        s.scoreAcc = 0
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      s.running = false
      cancelAnimationFrame(raf)
    }
  }, [status]) // eslint-disable-line

  // Shake decay
  useEffect(() => {
    if (!shake) return
    const t = setTimeout(() => setShake(0), 260)
    return () => clearTimeout(t)
  }, [shake])

  // Keyboard input
  useEffect(() => {
    const s = g.current
    const down = (e) => {
      if (status !== 'playing') return
      s.keys.add(e.key.toLowerCase())
      if (e.key === 'x' || e.key === 'X') bomb()
      if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown',' '].includes(e.key)) e.preventDefault()
    }
    const up = (e) => { s.keys.delete(e.key.toLowerCase()) }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  }, [status]) // eslint-disable-line

  // Touch — drag anywhere on the stage; the plane goes where the finger is.
  useEffect(() => {
    const el = wrapRef.current
    const s = g.current
    const steer = (e) => {
      // Of the fingers, the one on the stage: the other may hold Focus.
      const p = e.targetTouches[0]
      const rect = canvasRef.current.getBoundingClientRect()
      s.px = Math.max(12, Math.min(FIELD_W - 12, ((p.clientX - rect.left) / rect.width) * FIELD_W))
      s.py = Math.max(20, Math.min(FIELD_H - 20, ((p.clientY - rect.top) / rect.height) * FIELD_H))
    }
    const onDown = (e) => {
      if (status !== 'playing') return
      s.touch.active = true
      s.touch.dx = 0; s.touch.dy = 0
      steer(e)
    }
    const onMove = (e) => { if (s.touch.active && status === 'playing') steer(e) }
    const onUp = () => { s.touch.active = false }
    el.addEventListener('touchstart', onDown, { passive: true })
    el.addEventListener('touchmove', onMove, { passive: true })
    el.addEventListener('touchend', onUp)
    el.addEventListener('touchcancel', onUp)
    return () => {
      el.removeEventListener('touchstart', onDown)
      el.removeEventListener('touchmove', onMove)
      el.removeEventListener('touchend', onUp)
      el.removeEventListener('touchcancel', onUp)
    }
  }, [status])

  const extraStats = (
    <>
      <div className="flex flex-col items-start">
        <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Lives</span>
        <span className="inline-flex items-center gap-1.5 text-xl font-bold tabular-nums text-rose-300"><Heart size={16} fill="currentColor" aria-hidden="true" />{lives}</span>
      </div>
      <div className="flex flex-col items-start">
        <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Bombs</span>
        <span className="inline-flex items-center gap-1.5 text-xl font-bold tabular-nums text-amber-300"><Bomb size={16} aria-hidden="true" />{bombs}</span>
      </div>
      <div className="flex flex-col items-start">
        <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Graze</span>
        <span className="text-xl sm:text-2xl font-bold tabular-nums text-fuchsia-300">{graze}</span>
      </div>
    </>
  )

  const overlay = status === 'ready' ? (
    <GameOverlay won title="Bullet Hell" text="A tiny ship and a lot of bullets. Slip between them, graze them for points, drop a bomb when it gets tight." action="Start" onAction={start} />
  ) : status === 'over' ? (
    <GameOverlay title="Shot down" stats={[['Score', score.toLocaleString()], ['Best', best.toLocaleString()], ['Wave', wave], ['Grazed', graze]]} action="Try again" onAction={start} />
  ) : null

  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const shakeStyle = shake && !reduced
    ? { transform: `translate3d(${(Math.random()-0.5)*10}px,${(Math.random()-0.5)*10}px,0)` }
    : undefined

  return (
    <GameShell
      title="Bullet Hell"
      category="Reflex"
      score={score}
      best={best}
      levelLabel="Wave"
      level={wave}
      status={status}
      extraStats={extraStats}
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn((v) => !v)}
      pauseKey="P"
      onPause={() => setStatus((s) => s === 'playing' ? 'paused' : s === 'paused' ? 'playing' : s)}
      onRestart={start}
      onModeRestart={backToReady}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      controls={[
        { key: '← ↑ → ↓', label: 'Move', touch: 'Drag' },
        { key: 'Space',   label: 'Fire' },
        { key: 'Shift',   label: 'Focus' },
        { key: 'X',       label: 'Bomb' },
        { key: 'P',       label: 'Pause' },
      ]}
      overlay={overlay}
      mobile={(
        // No arrows here, the finger steers: the two buttons take the whole row.
        <div className="contents [&_.touch-dirs]:hidden [&_.touch-pad]:grid-cols-1">
          <TouchPad
            actions={[
              { label: 'Focus', icon: ScanEye, onHold: (on) => { g.current.touch.focus = on } },
              { label: 'Bomb', icon: Bomb, tone: 'rare', onPress: bomb },
            ]}
          />
        </div>
      )}
    >
      <div ref={wrapRef} className="stage-board touch-none select-none">
        <canvas ref={canvasRef} className="transition-transform" style={{ ...fitBoard(FIELD_W, FIELD_H), ...shakeStyle }} />
      </div>
    </GameShell>
  )
}
