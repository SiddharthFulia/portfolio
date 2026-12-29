// DoodleJump — auto-jump vertical runner.
//
// Doodle is a green humanoid with big goggle eyes and a squash / stretch
// on jump apex. Platforms come in five flavours: static (green), moving
// (blue, ping-pong), breakable (grey, one-hit), spring (yellow, boost),
// cloud (white, disappears after one landing). Power-ups: rocket,
// propeller hat, jetpack — each different duration. Monster obstacles
// wander on some platforms; jump on the head to kill (bonus points),
// touch from side / below and you die.
//
// World is procedurally seeded (mulberry32) with progressive difficulty:
// platforms sparser and higher gaps as height climbs. Best score
// (max height in metres) stored under `arcade.doodle.best`.
//
// The sky fills the whole stage. Platforms and doodle stay in the 400 units
// of the world, where leaving on one side brings you back on the other.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { drawCloud, pick, wrap } from '../../components/arcade/scenery'
import { getSfx } from '../../components/arcade/sfx'
import stageCanvas, { fillStage, shadeSides } from '../../components/arcade/stageCanvas'

const BEST_KEY = 'arcade.doodle.best'

const RULES = [
  { heading: 'Goal', body: 'Climb as high as you can by bouncing on platforms. Score = highest point reached + 20 for every monster you land on. Falling off the bottom of the screen ends the run.' },
  { heading: 'Controls', body: '← → or A / D — steer horizontally in mid-air. Jumping is automatic each time the doodle touches a platform from above. Wrap around the edges — leaving the left side puts you on the right. P pauses, R restarts.' },
  { heading: 'Platforms', body: 'Green — static, always safe.\nBlue — moving, ping-pongs left/right.\nGrey — cracked, breaks under you without a bounce.\nYellow — spring, launches you much higher than a normal jump.\nWhite — cloud, gives one bounce and is gone.' },
  { heading: 'Enemies', body: 'Monsters wander on some platforms. Jumping on the head kills them and pays a small point bonus. Touching them from the side or below is game over.' },
  { heading: 'Power-ups', body: 'Rocket — fast launch for about 2 s.\nPropeller — gentle ascent for about 3 s.\nJetpack — the fastest climb, for about 4 s. All three make you invulnerable to monsters while active.' },
  { heading: 'Scaling', body: 'Platforms get sparser and monsters more common as you climb. The gap between platforms grows with height, so mid-air steering becomes essential.' },
  { heading: 'Difficulty', body: 'Easy = tighter platform spacing, rare monsters, softer gravity, bigger jump. Hard = wider spacing, common monsters, heavy gravity, low jump. Custom exposes density, monster rate, gravity, and jump velocity directly.' },
]

const DIFFICULTIES = {
  Easy:   { platGap: 40, monsterChance: 0.03, gravity: 700,  jump: -600 },
  Medium: { platGap: 55, monsterChance: 0.05, gravity: 900,  jump: -560 },
  Hard:   { platGap: 75, monsterChance: 0.10, gravity: 1100, jump: -520 },
}

const CUSTOM_SCHEMA = {
  platGap:       { label: 'Platform gap (px)', min: 30,  max: 100, step: 5,  default: 55 },
  monsterChance: { label: 'Monster chance',    min: 0,   max: 0.25, step: 0.01, default: 0.05 },
  gravity:       { label: 'Gravity',           min: 500, max: 1400, step: 25, default: 900 },
  jump:          { label: 'Jump (lower = higher)', min: -720, max: -420, step: 10, default: -560 },
}
const mulberry32 = (a) => () => {
  a |= 0; a = (a + 0x6D2B79F5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const LOGICAL_W = 400
const LOGICAL_H = 600
const SPRING_V = -960
const ROCKET_V = -720
const MOVE_SPEED = 280
const PLAT_W = 68
const PLAT_H = 14

const readBest = () => { try { return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0 } catch { return 0 } }
const writeBest = (v) => { try { localStorage.setItem(BEST_KEY, String(v)) } catch {} }

export default function DoodleJump() {
  const canvasRef = useRef(null)
  const stateRef = useRef(null)
  const rafRef = useRef(0)
  const keysRef = useRef({ left: false, right: false })
  const tiltRef = useRef(0)
  const sfx = useMemo(() => getSfx(), [])

  const [score, setScore] = useState(0)
  const [best, setBest] = useState(readBest())
  const [status, setStatus] = useState('ready')
  const [soundOn, setSoundOn] = useState(true)
  const [gameOver, setGameOver] = useState(null)
  const [powerup, setPowerup] = useState(null)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('doodle-jump'))
  const [customValues, setCustomValues] = useState(() => savedCustom('doodle-jump', CUSTOM_SCHEMA))
  const cfg = difficulty === 'Custom' ? customValues : DIFFICULTIES[difficulty]
  const cfgRef = useRef(cfg)
  useEffect(() => { cfgRef.current = cfg }, [cfg])

  const reducedRef = useRef(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedRef.current = mq.matches
    const sync = () => { reducedRef.current = mq.matches }
    mq.addEventListener?.('change', sync)
    return () => mq.removeEventListener?.('change', sync)
  }, [])

  useEffect(() => { sfx.setEnabled(soundOn) }, [soundOn, sfx])

  const initWorld = useCallback((seed = (Math.random() * 0xffffffff) >>> 0) => {
    const rand = mulberry32(seed)
    const platforms = []
    platforms.push({ x: LOGICAL_W / 2 - PLAT_W / 2, y: LOGICAL_H - 80, type: 'static', dx: 0, alive: true, hit: false })
    let y = LOGICAL_H - 130
    for (let i = 0; i < 30; i++) {
      platforms.push(makePlatform(rand, y, 0))
      y -= cfgRef.current.platGap + rand() * 30
    }
    stateRef.current = {
      rand, seed,
      // Starts on the way up, so a held arrow can't walk it off the first platform.
      doodle: { x: LOGICAL_W / 2, y: LOGICAL_H - 100, vx: 0, vy: cfgRef.current.jump, dir: 1, squash: 1, powerup: null, powerT: 0 },
      platforms,
      monsters: [],
      pickups: [],
      particles: [],
      camY: 0,
      maxHeight: 0,
      bonus: 0,
      score: 0,
      shake: 0,
      lastPlatY: platforms[platforms.length - 1].y,
      solidY: platforms[platforms.length - 1].y, // last platform that holds
      splat: null,
      alive: true,
    }
  }, [])

  useEffect(() => { initWorld() }, [initWorld])

  const reset = useCallback(() => {
    initWorld()
    setScore(0)
    setPowerup(null)
    setGameOver(null)
    setStatus('ready')
  }, [initWorld])

  useEffect(() => {
    const onKey = (e, down) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { keysRef.current.left = down; e.preventDefault() }
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') { keysRef.current.right = down; e.preventDefault() }
      else if (e.code === 'Space' || e.code === 'ArrowUp') e.preventDefault()
      else return
      if (down) setStatus((p) => p === 'ready' ? 'playing' : p)
    }
    const dn = (e) => onKey(e, true)
    const up = (e) => onKey(e, false)
    window.addEventListener('keydown', dn)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up) }
  }, [])

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const onDown = (e) => {
      const rect = c.getBoundingClientRect()
      const x = (e.clientX - rect.left) / rect.width
      if (x < 0.5) keysRef.current.left = true
      else keysRef.current.right = true
      setStatus((p) => p === 'ready' ? 'playing' : p)
    }
    const onUp = () => { keysRef.current.left = false; keysRef.current.right = false }
    c.addEventListener('pointerdown', onDown)
    c.addEventListener('pointerup', onUp)
    c.addEventListener('pointerleave', onUp)
    return () => { c.removeEventListener('pointerdown', onDown); c.removeEventListener('pointerup', onUp); c.removeEventListener('pointerleave', onUp) }
  }, [])

  useEffect(() => {
    const onTilt = (e) => { tiltRef.current = Math.max(-1, Math.min(1, (e.gamma || 0) / 30)) }
    window.addEventListener('deviceorientation', onTilt)
    return () => window.removeEventListener('deviceorientation', onTilt)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const paint = () => { if (stateRef.current) draw(ctx, view, stateRef.current, reducedRef.current) }
    const view = stageCanvas(canvas, LOGICAL_W, LOGICAL_H, { redraw: paint })
    let last = performance.now()

    const step = (t) => {
      const dt = Math.max(0, Math.min(0.033, (t - last) / 1000)); last = t // the first frame can predate `last`
      const s = stateRef.current
      if (!s) { rafRef.current = requestAnimationFrame(step); return }
      if (status === 'playing') update(s, dt)
      paint()
      rafRef.current = requestAnimationFrame(step)
    }
    rafRef.current = requestAnimationFrame(step)
    return () => { cancelAnimationFrame(rafRef.current); view.stop() }
  }, [status])

  const update = useCallback((s, dt) => {
    const d = s.doodle
    const kb = keysRef.current
    const targetVx = ((kb.left ? -1 : 0) + (kb.right ? 1 : 0) + tiltRef.current) * MOVE_SPEED
    d.vx = targetVx

    if (d.powerup === 'rocket')        d.vy = ROCKET_V
    else if (d.powerup === 'jetpack')  d.vy = -900
    else if (d.powerup === 'propeller') d.vy = Math.min(d.vy, -400)
    else d.vy = Math.min(1400, d.vy + cfgRef.current.gravity * dt)

    d.x += d.vx * dt
    d.y += d.vy * dt

    if (d.x < -20) d.x = LOGICAL_W + 20
    if (d.x > LOGICAL_W + 20) d.x = -20
    if (d.vx > 5) d.dir = 1
    else if (d.vx < -5) d.dir = -1

    const threshold = LOGICAL_H * 0.4
    if (d.y < threshold) {
      const delta = threshold - d.y
      d.y = threshold
      s.camY += delta
      s.maxHeight = Math.max(s.maxHeight, s.camY)
      const newScore = Math.floor(s.maxHeight / 10) + s.bonus
      if (newScore > s.score) { s.score = newScore; setScore(newScore) }
      for (const p of s.platforms) p.y += delta
      for (const m of s.monsters) m.y += delta
      for (const pu of s.pickups) pu.y += delta
      for (const q of s.particles) q.y += delta
      s.lastPlatY += delta
      s.solidY += delta
    }

    while (s.lastPlatY > -80) {
      const c = cfgRef.current
      const gap = c.platGap + s.rand() * (30 + Math.min(60, s.score * 0.5))
      // Always within one jump of the last platform that holds — otherwise
      // the climb simply ended where a wide gap came up.
      const reach = 0.85 * c.jump * c.jump / (2 * c.gravity)
      s.lastPlatY = Math.max(s.lastPlatY - gap, s.solidY - reach)
      const plat = makePlatform(s.rand, s.lastPlatY, s.score)
      s.platforms.push(plat)
      if (plat.type !== 'breakable') s.solidY = s.lastPlatY
      if (s.rand() < c.monsterChance + Math.min(0.15, s.score * 0.002)) {
        s.monsters.push({ x: 40 + s.rand() * (LOGICAL_W - 80), y: s.lastPlatY - 24, r: 16, dir: s.rand() > 0.5 ? 1 : -1, phase: s.rand() * 6.28, alive: true })
      }
      if (s.rand() < 0.06) {
        const type = ['rocket', 'propeller', 'jetpack'][(s.rand() * 3) | 0]
        s.pickups.push({ x: 30 + s.rand() * (LOGICAL_W - 60), y: s.lastPlatY - 20, type, alive: true })
      }
    }

    for (const p of s.platforms) {
      if (p.type === 'moving') {
        p.x += p.dx * dt
        if (p.x < 10) { p.x = 10; p.dx = Math.abs(p.dx) }
        if (p.x + PLAT_W > LOGICAL_W - 10) { p.x = LOGICAL_W - 10 - PLAT_W; p.dx = -Math.abs(p.dx) }
      }
    }

    for (const m of s.monsters) {
      m.phase += dt * 3
      m.x += m.dir * 40 * dt
      m.y += Math.sin(m.phase) * 0.4
      if (m.x < 20 || m.x > LOGICAL_W - 20) m.dir *= -1
    }

    if (d.vy > 0 && !d.powerup) {
      for (const p of s.platforms) {
        if (!p.alive) continue
        const px = p.x, py = p.y
        if (d.x > px - 6 && d.x < px + PLAT_W + 6 && d.y > py - 6 && d.y < py + PLAT_H + 6) {
          if (p.type === 'spring') { d.vy = SPRING_V; sfx.chirp() }
          else if (p.type === 'breakable') { p.alive = false; sfx.hit() }
          else { d.vy = cfgRef.current.jump; sfx.jump() }
          if (p.type === 'cloud') p.alive = false
          d.squash = 0.55
        }
      }
    }
    d.squash = Math.min(1, d.squash + dt * 4)

    for (const m of s.monsters) {
      if (!m.alive) continue
      const dx = d.x - m.x, dy = d.y - m.y
      if (dx * dx + dy * dy < (m.r + 14) * (m.r + 14)) {
        if (d.vy > 40 && d.y < m.y - 4) {
          m.alive = false
          d.vy = cfgRef.current.jump
          s.bonus += 20
          s.score += 20
          setScore(s.score)
          for (let k = 0; k < 8; k++) s.particles.push({ x: m.x, y: m.y, vx: (s.rand() - 0.5) * 200, vy: -100 - s.rand() * 100, t: 0, c: '#ef4444' })
          sfx.boom()
        } else if (!d.powerup) {
          onDeath(s)
        }
      }
    }

    for (const pu of s.pickups) {
      if (!pu.alive) continue
      const dx = d.x - pu.x, dy = d.y - pu.y
      if (dx * dx + dy * dy < 26 * 26) {
        pu.alive = false
        d.powerup = pu.type
        d.powerT = pu.type === 'rocket' ? 1.8 : pu.type === 'propeller' ? 3.0 : 4.0
        setPowerup(pu.type)
        sfx.coin()
      }
    }

    if (d.powerup) {
      d.powerT -= dt
      s.particles.push({ x: d.x, y: d.y + 12, vx: (s.rand() - 0.5) * 30, vy: 60 + s.rand() * 40, t: 0, c: d.powerup === 'rocket' ? '#f97316' : d.powerup === 'jetpack' ? '#22d3ee' : '#a78bfa' })
      if (d.powerT <= 0) { d.powerup = null; setPowerup(null) }
    }

    for (const q of s.particles) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 200 * dt }
    s.particles = s.particles.filter((q) => q.t < 0.7)
    s.platforms = s.platforms.filter((p) => p.y < LOGICAL_H + 20)
    s.monsters  = s.monsters.filter((m) => m.alive && m.y < LOGICAL_H + 40)
    s.pickups   = s.pickups.filter((pu) => pu.alive && pu.y < LOGICAL_H + 40)

    if (d.y > LOGICAL_H + 40) onDeath(s)
    s.shake = Math.max(0, s.shake - dt * 5)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sfx])

  const onDeath = (s) => {
    if (!s.alive) return
    s.alive = false
    s.shake = 2
    sfx.death()
    s.splat = Array.from({ length: 18 }, () => ({ x: s.doodle.x, y: s.doodle.y, vx: (Math.random() - 0.5) * 220, vy: -Math.random() * 220, r: 3 + Math.random() * 3, c: '#22c55e', t: 0 }))
    const final = s.score
    setStatus('over')
    setGameOver({ score: final })
    setBest((prev) => { if (final > prev) { writeBest(final); return final } return prev })
  }

  const overlay = status === 'over' && gameOver ? (
    <GameOverlay title="You fell" stats={[['Score', gameOver.score.toLocaleString()], ['Best', best.toLocaleString()]]} action="Play again" onAction={reset} />
  ) : null

  return (
    <GameShell
      title="Doodle Jump"
      category="Runner"
      score={score}
      best={best}
      status={status}
      soundOn={soundOn}
      onSoundToggle={() => setSoundOn((v) => !v)}
      pauseKey="P"
      onPause={() => setStatus((p) => p === 'paused' ? 'playing' : p === 'playing' ? 'paused' : p)}
      onRestart={reset}
      rules={RULES}
      difficulty={difficulty}
      onDifficultyChange={setDifficulty}
      customSchema={CUSTOM_SCHEMA}
      customValues={customValues}
      onCustomChange={setCustomValues}
      overlay={overlay}
      extraStats={powerup ? (
        <div className="flex flex-col items-start">
          <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Power</span>
          <span className="text-sm font-semibold text-cyan-300 uppercase">{powerup}</span>
        </div>
      ) : null}
      controls={[
        { key: '←/→', label: 'Move' },
        { key: 'Tap L/R', label: 'Move' },
        { key: 'Tilt', label: 'Move (device)' },
        { key: 'P', label: 'Pause' },
        { key: 'R', label: 'Restart' },
      ]}
    >
      <canvas ref={canvasRef} style={fillStage} />
      {status === 'ready' && <StartHint title="Up and up" text="Springs throw you higher, clouds vanish. Land on monsters to beat them." tap="Tap left or right to start" keys="Press ← or → to start" />}
    </GameShell>
  )
}

function makePlatform(rand, y, score) {
  const r = rand()
  const x = 15 + rand() * (LOGICAL_W - PLAT_W - 30)
  let type = 'static'
  const roll = rand()
  if (score > 5   && roll < 0.14) type = 'moving'
  else if (score > 10 && roll < 0.24) type = 'breakable'
  else if (roll < 0.29 && score > 3) type = 'cloud'
  if (roll > 0.94) type = 'spring'
  const dx = type === 'moving' ? (r > 0.5 ? 60 : -60) : 0
  return { x, y, type, dx, alive: true, hit: false }
}

function draw(ctx, view, s, reduced) {
  ctx.save()
  const amp = reduced ? 0 : Math.min(8, s.shake * 2)
  const ox = amp * (Math.random() * 2 - 1), oy = amp * (Math.random() * 2 - 1)
  ctx.translate(ox, oy)
  drawSky(ctx, view, s.camY, Math.min(1, s.maxHeight / 6000))
  shadeSides(ctx, view, LOGICAL_W)

  ctx.save()
  ctx.beginPath()
  ctx.rect(0, view.top - 10, LOGICAL_W, view.h + 20)
  ctx.clip()
  for (const p of s.platforms) { if (p.alive) drawPlatform(ctx, p) }
  for (const m of s.monsters) if (m.alive) drawMonster(ctx, m)
  for (const pu of s.pickups) if (pu.alive) drawPickup(ctx, pu)
  for (const q of s.particles) {
    const a = Math.max(0, 1 - q.t / 0.7)
    ctx.globalAlpha = a
    ctx.fillStyle = q.c
    ctx.beginPath(); ctx.arc(q.x, q.y, 3, 0, Math.PI * 2); ctx.fill()
  }
  ctx.globalAlpha = 1

  drawDoodle(ctx, s.doodle)
  ctx.restore()
  if (s.splat) {
    for (const q of s.splat) {
      q.t += 0.016; q.x += q.vx * 0.016; q.y += q.vy * 0.016; q.vy += 200 * 0.016
      const a = Math.max(0, 1 - q.t / 1.2)
      ctx.globalAlpha = a
      ctx.fillStyle = q.c
      ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2); ctx.fill()
    }
    ctx.globalAlpha = 1
  }
  ctx.restore()
}

// From a morning over the hills up into the night: `high` goes from 0 to 1.
function drawSky(ctx, view, camY, high) {
  const grd = ctx.createLinearGradient(0, view.top, 0, view.bottom)
  grd.addColorStop(0, lerpColor('#6bb8f5', '#1e1b4b', high))
  grd.addColorStop(1, lerpColor('#e4f4ff', '#312e81', high))
  ctx.fillStyle = grd
  ctx.fillRect(view.left - 10, view.top - 10, view.w + 20, view.h + 20)

  if (high > 0.15) {
    ctx.globalAlpha = Math.min(1, (high - 0.15) * 2)
    ctx.fillStyle = '#ffffff'
    for (let i = 0; i < 90; i++) {
      const size = 0.8 + pick(i + 300) * 1.8
      ctx.fillRect(view.left + pick(i) * view.w, view.top + wrap(pick(i + 90) * view.h + camY * 0.06, view.h), size, size)
    }
  }
  const span = view.h + 160, count = Math.round((view.w * span) / 42000)
  ctx.globalAlpha = 0.9 - high * 0.7
  for (let i = 0; i < count; i++) {
    const w = 46 + pick(i + 40) * 54
    drawCloud(ctx, view.left - 40 + pick(i + 60) * (view.w + 40), view.top - 80 + wrap((i / count) * span + camY * (0.18 + pick(i) * 0.14), span), w, '#ffffff', '#d5e9fa')
  }
  ctx.globalAlpha = 1

  // the hills you leave behind
  for (const [colour, wide, tall, pace] of [['#9fd8b4', 230, 150, 0.16], ['#5fbf83', 170, 84, 0.3]]) {
    const base = LOGICAL_H + 24 + camY * pace
    if (base - tall * 1.4 > view.bottom) continue
    ctx.fillStyle = colour
    for (let i = Math.floor(view.left / wide) - 1; i * wide < view.right; i++) {
      const h = tall * (0.8 + pick(i + tall) * 0.6)
      ctx.beginPath()
      ctx.moveTo((i - 0.25) * wide, base)
      ctx.quadraticCurveTo((i + 0.5) * wide, base - h * 2, (i + 1.25) * wide, base)
      ctx.fill()
    }
    ctx.fillRect(view.left - 10, base - 1, view.w + 20, Math.max(0, view.bottom - base + 11))
  }
}

const PLATFORM = {
  static:    { top: '#4ade80', bot: '#15803d', rim: '#14532d' },
  moving:    { top: '#7dd3fc', bot: '#0369a1', rim: '#0c4a6e' },
  breakable: { top: '#cbd5e1', bot: '#64748b', rim: '#334155' },
  spring:    { top: '#fcd34d', bot: '#d97706', rim: '#78350f' },
  cloud:     { top: '#ffffff', bot: '#cfe3f5', rim: '#8fb0cc' },
}
function drawPlatform(ctx, p) {
  const { x, y, type } = p
  const c = PLATFORM[type]
  if (type === 'spring') {
    ctx.strokeStyle = '#e2e8f0'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    for (let i = 0; i < 4; i++) { ctx.moveTo(x + PLAT_W / 2 - 8, y - 2 - i * 3); ctx.lineTo(x + PLAT_W / 2 + 8, y - 4 - i * 3) }
    ctx.stroke()
    ctx.fillStyle = '#ef4444'
    ctx.beginPath(); ctx.roundRect(x + PLAT_W / 2 - 12, y - 17, 24, 5, 2.5); ctx.fill()
  }
  const grd = ctx.createLinearGradient(0, y, 0, y + PLAT_H)
  grd.addColorStop(0, c.top); grd.addColorStop(1, c.bot)
  ctx.fillStyle = grd
  ctx.strokeStyle = c.rim
  ctx.lineWidth = 2
  ctx.beginPath(); ctx.roundRect(x, y, PLAT_W, PLAT_H, 7); ctx.fill(); ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.45)'
  ctx.beginPath(); ctx.roundRect(x + 5, y + 2.5, PLAT_W - 10, 2.5, 1.5); ctx.fill()

  if (type === 'moving') { // arrows: this one goes left and right
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'
    ctx.beginPath()
    for (const [at, dir] of [[14, -1], [PLAT_W - 14, 1]]) {
      ctx.moveTo(x + at - dir * 3, y + 6); ctx.lineTo(x + at + dir, y + 9); ctx.lineTo(x + at - dir * 3, y + 12)
    }
    ctx.stroke()
  }
  if (type === 'breakable') { // cracks
    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(x + 20, y); ctx.lineTo(x + 25, y + 6); ctx.lineTo(x + 21, y + 9); ctx.lineTo(x + 26, y + PLAT_H)
    ctx.moveTo(x + 46, y); ctx.lineTo(x + 41, y + 5); ctx.lineTo(x + 47, y + 10); ctx.lineTo(x + 43, y + PLAT_H)
    ctx.stroke()
  }
}

function drawMonster(ctx, m) {
  ctx.save()
  ctx.translate(m.x, m.y)
  ctx.fillStyle = '#a855f7'
  ctx.strokeStyle = '#4c1d95'
  ctx.lineWidth = 2
  ctx.beginPath(); ctx.arc(0, 0, m.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(-8, -m.r + 2); ctx.lineTo(-4, -m.r - 6); ctx.lineTo(-2, -m.r + 2); ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(2, -m.r + 2); ctx.lineTo(6, -m.r - 6); ctx.lineTo(9, -m.r + 2); ctx.closePath(); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#fff'
  ctx.beginPath(); ctx.arc(-5, -2, 4, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(6, -2, 4, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#0f172a'
  ctx.beginPath(); ctx.arc(-4, -1, 2, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(7, -1, 2, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  ctx.moveTo(-3, 6); ctx.lineTo(-1, 12); ctx.lineTo(1, 6); ctx.closePath(); ctx.fill()
  ctx.beginPath()
  ctx.moveTo(3, 6); ctx.lineTo(5, 12); ctx.lineTo(7, 6); ctx.closePath(); ctx.fill()
  ctx.restore()
}

function drawPickup(ctx, pu) {
  ctx.save()
  ctx.translate(pu.x, pu.y)
  if (pu.type === 'rocket') {
    ctx.fillStyle = '#f97316'; ctx.strokeStyle = '#7c2d12'
    ctx.beginPath()
    ctx.moveTo(0, -14); ctx.lineTo(-6, 6); ctx.lineTo(6, 6); ctx.closePath()
    ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#fbbf24'
    ctx.beginPath(); ctx.moveTo(-4, 6); ctx.lineTo(0, 14); ctx.lineTo(4, 6); ctx.closePath(); ctx.fill()
  } else if (pu.type === 'propeller') {
    ctx.fillStyle = '#a78bfa'; ctx.strokeStyle = '#4c1d95'
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
    ctx.strokeStyle = '#e0e7ff'; ctx.lineWidth = 3
    ctx.beginPath(); ctx.moveTo(-14, -8); ctx.lineTo(14, -8); ctx.stroke()
  } else {
    ctx.fillStyle = '#22d3ee'; ctx.strokeStyle = '#155e75'
    roundRect(ctx, -8, -10, 16, 20, 3); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#f97316'
    ctx.beginPath(); ctx.moveTo(-4, 10); ctx.lineTo(0, 16); ctx.lineTo(4, 10); ctx.closePath(); ctx.fill()
  }
  ctx.restore()
}

function drawDoodle(ctx, d) {
  ctx.save()
  ctx.translate(d.x, d.y - 8) // d.y is where it bounces, near the feet
  ctx.scale(d.dir, 1)
  const sq = d.squash
  ctx.scale(sq, 2 - sq)

  ctx.fillStyle = 'rgba(0,0,0,0.15)'
  ctx.beginPath(); ctx.ellipse(0, 16, 12, 3, 0, 0, Math.PI * 2); ctx.fill()

  const bodyG = ctx.createRadialGradient(-4, -4, 3, 0, 0, 16)
  bodyG.addColorStop(0, '#bbf7d0')
  bodyG.addColorStop(1, '#22c55e')
  ctx.fillStyle = bodyG
  ctx.strokeStyle = '#14532d'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(-12, 8)
  ctx.quadraticCurveTo(-16, -8, -4, -14)
  ctx.quadraticCurveTo(4, -18, 12, -10)
  ctx.quadraticCurveTo(16, 6, 8, 14)
  ctx.quadraticCurveTo(-2, 18, -12, 8)
  ctx.closePath()
  ctx.fill(); ctx.stroke()

  ctx.fillStyle = '#166534'
  ctx.beginPath(); ctx.ellipse(-6, 14, 4, 3, 0, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.ellipse(6, 14, 4, 3, 0, 0, Math.PI * 2); ctx.fill()

  ctx.fillStyle = '#fff'
  ctx.strokeStyle = '#052e16'
  ctx.lineWidth = 1.5
  ctx.beginPath(); ctx.arc(3, -4, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#0f172a'
  ctx.beginPath(); ctx.arc(5, -4, 3, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.beginPath(); ctx.arc(6, -5.5, 1.2, 0, Math.PI * 2); ctx.fill()

  if (d.powerup === 'propeller') {
    ctx.strokeStyle = '#e0e7ff'; ctx.lineWidth = 3
    ctx.beginPath(); ctx.moveTo(-14, -18); ctx.lineTo(14, -18); ctx.stroke()
    ctx.fillStyle = '#a78bfa'
    ctx.beginPath(); ctx.arc(0, -16, 3, 0, Math.PI * 2); ctx.fill()
  } else if (d.powerup === 'rocket') {
    ctx.fillStyle = '#f97316'; ctx.strokeStyle = '#7c2d12'
    ctx.beginPath()
    ctx.moveTo(0, -22); ctx.lineTo(-5, -10); ctx.lineTo(5, -10); ctx.closePath()
    ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#fde68a'
    ctx.beginPath(); ctx.arc(0, 18, 4, 0, Math.PI * 2); ctx.fill()
  } else if (d.powerup === 'jetpack') {
    ctx.fillStyle = '#22d3ee'; ctx.strokeStyle = '#155e75'
    roundRect(ctx, -14, -6, 6, 14, 2); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#f59e0b'
    ctx.beginPath(); ctx.arc(-11, 12, 3, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y,     x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x,     y + h, r)
  ctx.arcTo(x,     y + h, x,     y,     r)
  ctx.arcTo(x,     y,     x + w, y,     r)
  ctx.closePath()
}

function lerpColor(a, b, t) {
  const pa = hexToRgb(a), pb = hexToRgb(b)
  const r = Math.round(pa.r + (pb.r - pa.r) * t)
  const g = Math.round(pa.g + (pb.g - pa.g) * t)
  const bl = Math.round(pa.b + (pb.b - pa.b) * t)
  return `rgb(${r},${g},${bl})`
}
function hexToRgb(h) {
  const s = h.replace('#', '')
  return { r: parseInt(s.slice(0, 2), 16), g: parseInt(s.slice(2, 4), 16), b: parseInt(s.slice(4, 6), 16) }
}
