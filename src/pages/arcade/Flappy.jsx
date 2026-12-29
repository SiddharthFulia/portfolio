// Flappy — tap-to-flap endless runner.
//
// Bird has orange beak + goggles, three-frame wing flap animation, tail
// feathers, and a squash-stretch on hard landing. Pipes are seeded
// (mulberry32) so every reset is reproducible but the sequence never
// repeats in one session. Day / night gradient swaps every 100 points.
// Medals (bronze / silver / gold / platinum) unlock on death. Score
// popup "+1" floats up whenever a pipe is passed. Best score stored in
// localStorage under `arcade.flappy.best`.
//
// Rendered entirely to a single 2D canvas — no images, no SVG assets.
// Everything is drawn from primitives (arcs, rects, gradients) so the
// game is self-contained and cheap to boot. The landscape fills the whole
// stage; the pipes stay inside the world, which is 480 wide everywhere.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Star } from 'lucide-react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { getSfx } from '../../components/arcade/sfx'
import stageCanvas, { fillStage, shadeSides } from '../../components/arcade/stageCanvas'

const BEST_KEY = 'arcade.flappy.best'

const RULES = [
  { heading: 'Goal', body: 'Tap or press Space to flap; keep the bird alive by threading each pair of pipes. Every pipe passed scores +1. The run only ends when you hit a pipe, the ground, or the ceiling.' },
  { heading: 'Controls', body: 'Space / ↑ / W / left-click / touch — flap. Every flap sets vertical velocity to a fixed upward number; gravity pulls the bird down between flaps. P pauses. R restarts.' },
  { heading: 'Physics', body: 'Gravity accelerates you downward at ~1500 px/s². Each flap resets vertical velocity to a negative (upward) burst. Terminal fall speed is capped at 720 px/s so a long fall is still recoverable if you time the flap.' },
  { heading: 'Pipes', body: 'Pipes spawn on a timer and scroll left, up to 90% faster as your score climbs. Every pipe has an opening of fixed height; hitting the pipe body, its rim, the ground, or the ceiling ends the run.' },
  { heading: 'Scaling & phases', body: 'As your score climbs, pipes come faster (interval shrinks) and the gap tightens. The day / dusk / night / dawn palette also rotates every 100 pipes so long runs stay visually interesting.' },
  { heading: 'Medals', body: 'Bronze at 4, Silver at 12, Gold at 25, Platinum at 40. Beating your local best is celebrated with a "New high score" flag on the game-over screen.' },
  { heading: 'Difficulty', body: 'Easy widens the pipe gap to 210 px, thins pipes to one every 2 s, and softens both gravity and the flap. Hard tightens the gap to 130 px, spawns pipes every 1.2 s, and gives you a heavier bird. Custom exposes gap, spacing, gravity and flap strength directly.' },
]

const DIFFICULTIES = {
  Easy:   { pipeGap: 210, pipeInterval: 2.0, gravity: 1200, flap: -380 },
  Medium: { pipeGap: 165, pipeInterval: 1.55, gravity: 1500, flap: -420 },
  Hard:   { pipeGap: 130, pipeInterval: 1.2, gravity: 1800, flap: -450 },
}

const CUSTOM_SCHEMA = {
  pipeGap:      { label: 'Pipe gap (px)',       min: 100, max: 260, step: 5,  default: 165 },
  pipeInterval: { label: 'Pipe spacing (s)',    min: 0.9, max: 3.0, step: 0.1, default: 1.55 },
  gravity:      { label: 'Gravity (px/s²)',     min: 800, max: 2400, step: 50, default: 1500 },
  flap:         { label: 'Flap strength',       min: -600, max: -260, step: 10, default: -420 },
}

// Deterministic PRNG so `Restart` gets a NEW seed (Math.random) but the
// sequence THAT results is stable — helpful for debug replays.
const mulberry32 = (a) => () => {
  a |= 0; a = (a + 0x6D2B79F5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const LOGICAL_W = 480
const LOGICAL_H = 640

// What stays the same on every difficulty; gravity, flap and gap are in DIFFICULTIES.
const WORLD = {
  maxFall: 720,
  pipeSpeed: 190,
  pipeWidth: 68,
  groundH: 90,
  birdX: 130,
  birdR: 18,
}

// Colour palettes — one per day / night phase. Swap every 100 points.
const PALETTES = [
  { skyTop: '#7ec9ff', skyBot: '#c8ecff', sun: '#fef3c7', cloudA: '#ffffff', cloudB: '#e0f2ff',
    pipeLight: '#7dd47d', pipeDark: '#3fa03f', pipeRim: '#245f24',
    ground: '#e0c37a', groundLine: '#c69f4f', hillA: '#8fd08f', hillB: '#6fb46f' },
  { skyTop: '#f6b073', skyBot: '#fdd39a', sun: '#fef3c7', cloudA: '#ffe4c9', cloudB: '#f7cfa1',
    pipeLight: '#f39860', pipeDark: '#c85f2a', pipeRim: '#853c17',
    ground: '#a56b3c', groundLine: '#844d21', hillA: '#c47554', hillB: '#a05a3d' },
  { stars: true, skyTop: '#1b2a55', skyBot: '#2f3d75', sun: '#fef9c3', cloudA: '#3f4e88', cloudB: '#33427a',
    pipeLight: '#4a8fbd', pipeDark: '#1e5987', pipeRim: '#0f3457',
    ground: '#3b3450', groundLine: '#2a2338', hillA: '#43507a', hillB: '#2f395b' },
  { skyTop: '#f4a4c0', skyBot: '#ffd7dc', sun: '#fff5b7', cloudA: '#ffe0eb', cloudB: '#fbccd7',
    pipeLight: '#e07ab3', pipeDark: '#a3407b', pipeRim: '#63234a',
    ground: '#c69ab2', groundLine: '#a37690', hillA: '#dc8fb4', hillB: '#b26f92' },
]

const medalFor = (score) => {
  if (score >= 40) return { name: 'Platinum', tint: '#e5e4e2', ring: '#94a3b8' }
  if (score >= 25) return { name: 'Gold',     tint: '#fbbf24', ring: '#b45309' }
  if (score >= 12) return { name: 'Silver',   tint: '#e2e8f0', ring: '#64748b' }
  if (score >= 4)  return { name: 'Bronze',   tint: '#cd7f32', ring: '#7a4a1a' }
  return null
}

const readBest = () => { try { return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0 } catch { return 0 } }
const writeBest = (v) => { try { localStorage.setItem(BEST_KEY, String(v)) } catch {} }

export default function Flappy() {
  const canvasRef = useRef(null)
  const stateRef = useRef(null)
  const rafRef = useRef(0)
  const sfx = useMemo(() => getSfx(), [])

  const [score, setScore] = useState(0)
  const [best, setBest] = useState(readBest())
  const [status, setStatus] = useState('ready')
  const [soundOn, setSoundOn] = useState(true)
  const [gameOverInfo, setGameOverInfo] = useState(null)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('flappy'))
  const [customValues, setCustomValues] = useState(() => savedCustom('flappy', CUSTOM_SCHEMA))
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

  const initWorld = useCallback((seed = Date.now() & 0xffffffff) => {
    const rand = mulberry32(seed)
    stateRef.current = {
      seed, rand,
      bird: { x: WORLD.birdX, y: 240, vy: 0, rot: 0, wingFrame: 0, wingTime: 0, alive: true },
      pipes: [],
      pipeTimer: 0,
      travelled: 0, // how far the ground has moved, in px
      airtime: 0,   // seconds in flight: the clouds go by the clock
      score: 0,
      shake: 0,
      popups: [],
      phase: 0,
      splat: null,
      speedMult: 1,
      gapShrink: 0,
    }
  }, [])

  const reset = useCallback(() => {
    initWorld((Math.random() * 0xffffffff) >>> 0)
    setScore(0)
    setGameOverInfo(null)
    setStatus('ready')
  }, [initWorld])

  useEffect(() => { initWorld() }, [initWorld])

  const flap = useCallback(() => {
    const s = stateRef.current
    if (!s) return
    if (status === 'over') { reset(); return }
    if (status === 'ready') setStatus('playing')
    if (status === 'paused') return
    s.bird.vy = cfgRef.current.flap
    s.bird.wingTime = 0
    s.bird.wingFrame = 2
    sfx.pop()
  }, [status, reset, sfx])

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault(); flap()
      } else if (e.code === 'KeyR') {
        reset()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [flap, reset])

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const onPointer = (e) => { e.preventDefault(); flap() }
    c.addEventListener('pointerdown', onPointer)
    return () => c.removeEventListener('pointerdown', onPointer)
  }, [flap])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    // Spare height goes to the ground: above the picture the bird would crash
    // into a ceiling nobody can see.
    const view = stageCanvas(canvas, LOGICAL_W, LOGICAL_H, { box: [36, 0, 444, 604], up: 0, redraw: () => draw() })

    let last = performance.now()
    const step = (t) => {
      const dt = Math.min(0.033, (t - last) / 1000)
      last = t
      const s = stateRef.current
      if (!s) { rafRef.current = requestAnimationFrame(step); return }

      const paused = status === 'paused'
      const running = status === 'playing'
      const over = status === 'over'

      if (!paused) {
        s.bird.wingTime += dt
        if (s.bird.wingTime > 0.09) {
          s.bird.wingTime = 0
          s.bird.wingFrame = (s.bird.wingFrame + 1) % 4
        }

        if (running) {
          const c = cfgRef.current
          s.bird.vy = Math.min(WORLD.maxFall, s.bird.vy + c.gravity * dt)
          s.bird.y += s.bird.vy * dt
          s.bird.rot = Math.max(-0.6, Math.min(1.2, s.bird.vy * 0.0025))

          s.pipeTimer += dt
          const interval = Math.max(0.9, c.pipeInterval - s.score * 0.008)
          if (s.pipeTimer > interval) {
            s.pipeTimer = 0
            const gap = Math.max(90, c.pipeGap - s.gapShrink)
            const marginTop = 70, marginBot = WORLD.groundH + 60
            const gapY = marginTop + s.rand() * (LOGICAL_H - marginTop - marginBot - gap)
            s.pipes.push({ x: LOGICAL_W + 40, gapY, gap, passed: false })
          }

          const speed = WORLD.pipeSpeed * s.speedMult
          for (const p of s.pipes) p.x -= speed * dt
          s.pipes = s.pipes.filter((p) => p.x + WORLD.pipeWidth > -20)
          s.travelled += speed * dt
          s.airtime += dt

          const bx = s.bird.x, by = s.bird.y, br = WORLD.birdR
          for (const p of s.pipes) {
            const withinX = bx + br > p.x && bx - br < p.x + WORLD.pipeWidth
            if (withinX) {
              if (by - br < p.gapY || by + br > p.gapY + p.gap) {
                onDeath(s); break
              }
            }
            if (!p.passed && p.x + WORLD.pipeWidth < bx - br) {
              p.passed = true
              s.score += 1
              setScore(s.score)
              s.popups.push({ x: bx, y: by - 30, t: 0, text: '+1' })
              sfx.coin()
              s.speedMult = 1 + Math.min(0.9, s.score * 0.018)
              s.gapShrink = Math.min(50, s.score * 0.5)
              s.phase = Math.floor(s.score / 100) % PALETTES.length
            }
          }
          if (by + br > LOGICAL_H - WORLD.groundH) onDeath(s)
          if (by - br < -20) onDeath(s)

          for (const pop of s.popups) { pop.t += dt; pop.y -= 40 * dt }
          s.popups = s.popups.filter((p) => p.t < 0.9)
          s.shake = Math.max(0, s.shake - dt * 6)
        } else if (over) {
          s.shake = Math.max(0, s.shake - dt * 6)
          s.bird.vy = Math.min(WORLD.maxFall, s.bird.vy + cfgRef.current.gravity * dt)
          s.bird.y += s.bird.vy * dt
          if (s.bird.y + WORLD.birdR > LOGICAL_H - WORLD.groundH) {
            s.bird.y = LOGICAL_H - WORLD.groundH - WORLD.birdR
            s.bird.vy = 0
          }
          if (s.splat) {
            for (const q of s.splat) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 200 * dt; q.t += dt }
          }
        }
      }

      draw()
      rafRef.current = requestAnimationFrame(step)
    }

    const draw = () => {
      const s = stateRef.current
      if (!s) return
      ctx.save()
      const shakeAmp = reducedRef.current ? 0 : Math.min(8, s.shake * 2)
      const ox = shakeAmp * (Math.random() * 2 - 1)
      const oy = shakeAmp * (Math.random() * 2 - 1)
      ctx.translate(ox, oy)

      const pal = PALETTES[s.phase]
      drawSky(ctx, view, pal, s.airtime)
      drawHills(ctx, view, pal.hillB, s.travelled * 0.14, 190, 120)
      drawHills(ctx, view, pal.hillA, s.travelled * 0.35, 120, 62, pal.hillB)
      ctx.save()
      ctx.beginPath()
      ctx.rect(0, view.top, LOGICAL_W, view.h)
      ctx.clip()
      for (const p of s.pipes) drawPipe(ctx, p, LOGICAL_H, view.top, pal)
      ctx.restore()
      drawGround(ctx, view, s.travelled, pal)
      shadeSides(ctx, view, LOGICAL_W)
      // Before the first flap the bird hangs in the air, wings beating.
      const hover = status === 'ready' && !reducedRef.current ? Math.sin(performance.now() / 320) * 7 : 0
      drawBird(ctx, hover ? { ...s.bird, y: s.bird.y + hover } : s.bird)

      ctx.textAlign = 'center'
      ctx.font = `800 ${Math.max(24, 15 * view.dot)}px Poppins, sans-serif`
      for (const p of s.popups) {
        ctx.globalAlpha = Math.max(0, 1 - p.t / 0.9)
        ctx.fillStyle = '#fff'
        ctx.strokeStyle = '#ea580c'
        ctx.lineWidth = 3
        ctx.strokeText(p.text, p.x, p.y)
        ctx.fillText(p.text, p.x, p.y)
      }
      ctx.globalAlpha = 1

      if (s.splat) {
        for (const q of s.splat) {
          const a = Math.max(0, 1 - q.t / 1.2)
          ctx.globalAlpha = a
          ctx.fillStyle = q.c
          ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2); ctx.fill()
        }
        ctx.globalAlpha = 1
      }

      if (status !== 'over') {
        ctx.textAlign = 'center'
        ctx.font = '800 60px Poppins, sans-serif'
        ctx.fillStyle = 'rgba(255,255,255,0.9)'
        ctx.strokeStyle = 'rgba(8,20,40,0.45)'
        ctx.lineWidth = 7
        ctx.lineJoin = 'round'
        ctx.strokeText(String(s.score), LOGICAL_W / 2, 90)
        ctx.fillText(String(s.score), LOGICAL_W / 2, 90)
      }

      ctx.restore()
    }
    rafRef.current = requestAnimationFrame(step)
    return () => { cancelAnimationFrame(rafRef.current); view.stop() }
  }, [status, sfx])

  const onDeath = (s) => {
    if (!s.bird.alive) return
    s.bird.alive = false
    s.shake = 3
    sfx.death()
    s.splat = Array.from({ length: 22 }, () => ({
      x: s.bird.x, y: s.bird.y,
      vx: (Math.random() - 0.5) * 260,
      vy: -Math.random() * 260,
      r: 3 + Math.random() * 3,
      c: ['#fbbf24', '#ef4444', '#fff', '#f97316'][(Math.random() * 4) | 0],
      t: 0,
    }))
    const finalScore = s.score
    setStatus('over')
    setGameOverInfo({ score: finalScore, medal: medalFor(finalScore) })
    setBest((prev) => { if (finalScore > prev) { writeBest(finalScore); return finalScore } return prev })
  }

  const overlay = status === 'over' && gameOverInfo ? (
    <GameOverlay
      title="Game over"
      text={gameOverInfo.medal ? null : '4 pipes earn a bronze medal.'}
      stats={[['Score', gameOverInfo.score.toLocaleString()], ['Best', best.toLocaleString()]]}
      action="Play again" onAction={reset}
    >
      {gameOverInfo.medal && (
        <p className="flex items-center gap-2 font-semibold text-ink-1">
          <span className="grid h-8 w-8 place-items-center rounded-full border-[3px] text-slate-900" style={{ background: gameOverInfo.medal.tint, borderColor: gameOverInfo.medal.ring }}>
            <Star size={14} fill="currentColor" aria-hidden="true" />
          </span>
          {gameOverInfo.medal.name} medal
        </p>
      )}
    </GameOverlay>
  ) : null

  return (
    <GameShell
      title="Flappy"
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
      controls={[
        { key: 'Space', label: 'Flap' },
        { key: 'Tap',   label: 'Flap' },
        { key: 'P',     label: 'Pause' },
        { key: 'R',     label: 'Restart' },
      ]}
    >
      <canvas ref={canvasRef} style={fillStage} />
      {status === 'ready' && <StartHint low title="Mind the pipes" text="Every pair you pass is a point." tap="Tap to flap" keys="Press Space to flap" />}
    </GameShell>
  )
}

// ── Draw helpers ──
// The same "random" number for the same n, so scenery needs no memory.
const pick = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }
const wrap = (v, span) => ((v % span) + span) % span

function drawSky(ctx, view, pal, airtime) {
  const grd = ctx.createLinearGradient(0, view.top, 0, LOGICAL_H - WORLD.groundH)
  grd.addColorStop(0, pal.skyTop); grd.addColorStop(1, pal.skyBot)
  ctx.fillStyle = grd
  ctx.fillRect(view.left - 10, view.top - 10, view.w + 20, view.h + 20)

  if (pal.stars) {
    ctx.fillStyle = 'rgba(255,255,255,0.75)'
    for (let i = 0; i < 70; i++) {
      const size = 0.8 + pick(i + 300) * 1.6
      ctx.fillRect(view.left + pick(i) * view.w, view.top + pick(i + 90) * 340, size, size)
    }
  }

  const sunX = LOGICAL_W - 78, sunY = 96
  const glow = ctx.createRadialGradient(sunX, sunY, 24, sunX, sunY, 210)
  glow.addColorStop(0, pal.sun); glow.addColorStop(0.18, 'rgba(255,250,220,0.35)'); glow.addColorStop(1, 'rgba(255,250,220,0)')
  ctx.fillStyle = glow
  ctx.fillRect(sunX - 210, sunY - 210, 420, 420)
  ctx.fillStyle = pal.sun
  ctx.beginPath(); ctx.arc(sunX, sunY, 32, 0, Math.PI * 2); ctx.fill()

  const span = view.w + 260, count = Math.max(6, Math.round(span / 150))
  for (let i = 0; i < count; i++) {
    const w = 60 + pick(i + 40) * 46
    const x = view.left - 130 + wrap((i / count) * span + pick(i) * 60 - airtime * (10 + pick(i + 7) * 14), span)
    drawCloud(ctx, x, 40 + pick(i + 20) * 190, w, pal.cloudA, pal.cloudB)
  }
}

function drawCloud(ctx, x, y, w, ca, cb) {
  ctx.fillStyle = cb
  ctx.beginPath()
  ctx.arc(x + w * 0.1, y + 7, w * 0.3, 0, Math.PI * 2)
  ctx.arc(x + w * 0.42, y + 8, w * 0.3, 0, Math.PI * 2)
  ctx.arc(x + w * 0.74, y + 9, w * 0.24, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = ca
  ctx.beginPath()
  ctx.arc(x, y + 2, w * 0.27, 0, Math.PI * 2)
  ctx.arc(x + w * 0.4, y - 7, w * 0.34, 0, Math.PI * 2)
  ctx.arc(x + w * 0.76, y + 3, w * 0.25, 0, Math.PI * 2)
  ctx.fill()
}

// A row of hills that goes on for ever; `foot` shades them towards the ground.
function drawHills(ctx, view, colour, offset, wide, high, foot) {
  const base = LOGICAL_H - WORLD.groundH + 2
  const from = Math.floor((view.left + offset) / wide) - 1
  let fill = colour
  if (foot) {
    fill = ctx.createLinearGradient(0, base - high * 1.6, 0, base)
    fill.addColorStop(0, colour); fill.addColorStop(1, foot)
  }
  ctx.fillStyle = fill
  ctx.globalAlpha = foot ? 1 : 0.5
  for (let i = from; i * wide - offset < view.right; i++) {
    const x = i * wide - offset, h = high * (0.85 + pick(i + high) * 0.7)
    ctx.beginPath()
    ctx.moveTo(x - wide * 0.2, base)
    ctx.quadraticCurveTo(x + wide * 0.5, base - h * 2, x + wide * 1.2, base)
    ctx.fill()
  }
  ctx.globalAlpha = 1
}

function drawPipe(ctx, p, H, top, pal) {
  const w = WORLD.pipeWidth
  const rim = 22
  const low = p.gapY + p.gap, foot = H - WORLD.groundH
  const shaded = (x, wide) => {
    const g = ctx.createLinearGradient(x, 0, x + wide, 0)
    g.addColorStop(0, pal.pipeDark); g.addColorStop(0.18, pal.pipeLight); g.addColorStop(0.3, 'rgba(255,255,255,0.75)')
    g.addColorStop(0.4, pal.pipeLight); g.addColorStop(0.85, pal.pipeDark); g.addColorStop(1, pal.pipeRim)
    return g
  }
  ctx.strokeStyle = pal.pipeRim
  ctx.lineWidth = 2.5
  ctx.fillStyle = shaded(p.x, w)
  for (const [y, h] of [[top - 10, p.gapY - rim - top + 10], [low + rim, foot - low - rim]]) {
    if (h <= 0) continue
    ctx.fillRect(p.x, y, w, h)
    ctx.strokeRect(p.x, y, w, h)
  }
  // the shadow of each rim on its pipe
  ctx.fillStyle = 'rgba(0,0,0,0.22)'
  ctx.fillRect(p.x + 1, p.gapY - rim - 6, w - 2, 6)
  ctx.fillRect(p.x + 1, low + rim, w - 2, 6)
  ctx.fillStyle = shaded(p.x - 4, w + 8)
  for (const y of [p.gapY - rim, low]) {
    ctx.beginPath(); ctx.roundRect(p.x - 4, y, w + 8, rim, 4); ctx.fill(); ctx.stroke()
  }
}

function drawGround(ctx, view, travelled, pal) {
  const y = LOGICAL_H - WORLD.groundH, left = view.left - 10, wide = view.w + 20
  const soil = ctx.createLinearGradient(0, y, 0, y + 170)
  soil.addColorStop(0, pal.ground); soil.addColorStop(1, pal.groundLine)
  ctx.fillStyle = soil
  ctx.fillRect(left, y, wide, view.bottom - y + 10)
  // grass, cut in slanted stripes that show the speed
  ctx.fillStyle = pal.pipeLight
  ctx.fillRect(left, y, wide, 16)
  ctx.fillStyle = pal.pipeDark
  ctx.beginPath()
  for (let i = Math.floor((view.left + travelled) / 28) - 1; i * 28 - travelled < view.right + 10; i++) {
    const x = i * 28 - travelled
    ctx.moveTo(x + 8, y); ctx.lineTo(x + 22, y); ctx.lineTo(x + 14, y + 16); ctx.lineTo(x, y + 16)
  }
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,0.45)'
  ctx.fillRect(left, y, wide, 2.5)
  ctx.fillStyle = 'rgba(0,0,0,0.22)'
  ctx.fillRect(left, y + 16, wide, 4)
  // stones in the soil
  ctx.fillStyle = 'rgba(60,35,10,0.16)'
  for (let i = Math.floor((view.left + travelled) / 46) - 1; i * 46 - travelled < view.right + 10; i++) {
    for (let row = 0; y + 34 + row * 34 < view.bottom + 10; row++) {
      const n = i * 7 + row * 131
      ctx.beginPath()
      ctx.ellipse(i * 46 - travelled + pick(n) * 26, y + 36 + row * 34 + pick(n + 3) * 14, 5 + pick(n + 5) * 9, 3 + pick(n + 8) * 3, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

function drawBird(ctx, b) {
  ctx.save()
  ctx.translate(b.x, b.y)
  ctx.rotate(b.rot)
  const r = WORLD.birdR
  const bodyG = ctx.createLinearGradient(0, -r, 0, r)
  bodyG.addColorStop(0, '#fde68a'); bodyG.addColorStop(1, '#f59e0b')
  ctx.fillStyle = bodyG
  ctx.beginPath()
  ctx.ellipse(0, 0, r + 2, r, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2; ctx.stroke()

  ctx.fillStyle = '#c2410c'
  ctx.beginPath()
  ctx.moveTo(-r - 2, 0); ctx.lineTo(-r - 10, -4); ctx.lineTo(-r - 12, 3); ctx.lineTo(-r - 10, 7)
  ctx.closePath(); ctx.fill()

  ctx.fillStyle = '#fbbf24'
  ctx.strokeStyle = '#78350f'
  ctx.lineWidth = 1.5
  const frame = Math.min(2, b.wingFrame % 4 === 3 ? 1 : b.wingFrame)
  const wingY = frame === 0 ? -4 : frame === 1 ? 2 : 8
  const wingRot = frame === 0 ? -0.4 : frame === 1 ? 0 : 0.6
  ctx.save()
  ctx.translate(-2, wingY); ctx.rotate(wingRot)
  ctx.beginPath(); ctx.ellipse(0, 0, 10, 6, 0, 0, Math.PI * 2)
  ctx.fill(); ctx.stroke()
  ctx.restore()

  ctx.fillStyle = '#fff'
  ctx.beginPath(); ctx.arc(7, -5, 5, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#0f172a'
  ctx.beginPath(); ctx.arc(8, -5, 2.5, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.beginPath(); ctx.arc(8.7, -5.7, 0.9, 0, Math.PI * 2); ctx.fill()

  ctx.fillStyle = '#f97316'
  ctx.strokeStyle = '#7c2d12'
  ctx.beginPath()
  ctx.moveTo(r - 2, -2); ctx.lineTo(r + 10, 0); ctx.lineTo(r - 2, 3)
  ctx.closePath()
  ctx.fill(); ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(r - 1, 0.5); ctx.lineTo(r + 9, 0.5)
  ctx.stroke()

  ctx.restore()
}
