// SubwayRunner — 3-lane forward runner.
//
// Pseudo-3D projection: lanes converge to a horizon vanishing point,
// obstacles scale up as they approach. Runner has a 3-frame run cycle
// (leg L / mid / leg R) with matching arm swing, plus dedicated jump
// and slide poses. Coins spawn in arcs / lines you can grab by lane.
// Power-ups (magnet, shield, multiplier) each last 6s.
//
// Every level (LEVEL_M metres, about ten seconds at full speed) is another
// world, over the whole stage: subway (a city at dusk), bridge, tunnel.
// Best score (metres) stored under `arcade.subway.best`.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import road, { drawCoin } from '../../components/arcade/road'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { drawGlow, pick } from '../../components/arcade/scenery'
import { getSfx } from '../../components/arcade/sfx'
import stageCanvas, { fillStage } from '../../components/arcade/stageCanvas'
import { RULES, DIFFICULTIES, CUSTOM_SCHEMA, levelAt } from './subway-runner/rules'

const BEST_KEY = 'arcade.subway.best'
const mulberry32 = (a) => () => {
  a |= 0; a = (a + 0x6D2B79F5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const LOGICAL_W = 480
const LOGICAL_H = 700
const HORIZON_Y = 240
const GROUND_Y = LOGICAL_H - 82     // where the runner's feet are (z = 0)
const LANES = [-158, 0, 158]         // the middle of each lane at z = 0
const EDGE = 244                    // where the tracks end and the side begins
const PACE = 0.02                   // z per metre

const readBest = () => { try { return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0 } catch { return 0 } }
const writeBest = (v) => { try { localStorage.setItem(BEST_KEY, String(v)) } catch {} }

const track = road(LOGICAL_W / 2, HORIZON_Y, GROUND_Y)
const laneX = (lane) => track.at(LANES[lane], 0).x

const ENV_CYCLE = [
  { name: 'Subway', sky: ['#1e1b4b', '#6d28d9', '#f472b6'], ground: ['#3b3557', '#1c1b30'], accent: '#22d3ee', side: drawCity },
  { name: 'Bridge', sky: ['#0369a1', '#7dd3fc', '#fed7aa'], ground: ['#5b5a68', '#33333f'], accent: '#fb923c', side: drawBridge },
  { name: 'Tunnel', sky: ['#0b0f1a', '#0b0f1a', '#0b0f1a'], ground: ['#2b2f3d', '#161923'], accent: '#f472b6', side: drawTunnel },
]

export default function SubwayRunner() {
  const canvasRef = useRef(null)
  const stateRef = useRef(null)
  const rafRef = useRef(0)
  const sfx = useMemo(() => getSfx(), [])

  const [score, setScore] = useState(0)
  const [coins, setCoins] = useState(0)
  const [best, setBest] = useState(readBest())
  const [status, setStatus] = useState('ready')
  const [soundOn, setSoundOn] = useState(true)
  const [gameOver, setGameOver] = useState(null)
  const [powerup, setPowerup] = useState(null)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('subway-runner'))
  const [customValues, setCustomValues] = useState(() => savedCustom('subway-runner', CUSTOM_SCHEMA))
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
    stateRef.current = {
      rand, seed,
      lane: 1,           // 0/1/2
      laneT: 1,          // smooth interpolated lane (for animation)
      jumpH: 0,          // height in runner-sized units (drawn × 80 px)
      jumpVy: 0,
      slide: 0,          // seconds remaining
      obstacles: [],     // { lane, z, type }
      coins: [],         // { lane, z, taken }
      pickups: [],       // { lane, z, type }
      distance: 0,       // metres travelled
      speed: 220,        // z units per second — climbs with distance (init overwritten in loop)
      spawnZ: 60,        // when the next obstacle set spawns
      score: 0,
      coinCount: 0,
      shake: 0,
      alive: true,
      splat: null,
      runFrame: 0,
      runTime: 0,
      env: 0,
      level: 1,
      trail: [],
      powerup: null,
      powerT: 0,
      floaters: [],
    }
  }, [])

  useEffect(() => { initWorld() }, [initWorld])

  const reset = useCallback(() => {
    initWorld()
    setScore(0)
    setCoins(0)
    setPowerup(null)
    setGameOver(null)
    setStatus('ready')
  }, [initWorld])

  const startIfReady = useCallback(() => {
    setStatus((p) => p === 'ready' ? 'playing' : p)
  }, [])

  const changeLane = useCallback((delta) => {
    const s = stateRef.current
    if (!s || !s.alive) return
    s.lane = Math.max(0, Math.min(2, s.lane + delta))
  }, [])

  const doJump = useCallback(() => {
    const s = stateRef.current
    if (!s || !s.alive) return
    if (s.jumpH <= 0.01 && s.slide <= 0) {
      s.jumpH = 0.001
      s.jumpVy = -6.5
      sfx.jump()
    }
  }, [sfx])

  const doSlide = useCallback(() => {
    const s = stateRef.current
    if (!s || !s.alive) return
    if (s.jumpH <= 0.01) {
      s.slide = 0.6
      sfx.thrust()
    }
  }, [sfx])

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); startIfReady(); changeLane(-1) }
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); startIfReady(); changeLane(1) }
      else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') { e.preventDefault(); startIfReady(); doJump() }
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); startIfReady(); doSlide() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [changeLane, doJump, doSlide, startIfReady])

  // Swipe input on canvas
  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    let sx = 0, sy = 0, active = false
    const onDown = (e) => { sx = e.clientX; sy = e.clientY; active = true; startIfReady() }
    const onUp = (e) => {
      if (!active) return
      active = false
      const dx = e.clientX - sx, dy = e.clientY - sy
      if (Math.abs(dx) < 20 && Math.abs(dy) < 20) {
        doJump()
        return
      }
      if (Math.abs(dx) > Math.abs(dy)) changeLane(dx > 0 ? 1 : -1)
      else if (dy < 0) doJump()
      else doSlide()
    }
    c.addEventListener('pointerdown', onDown)
    c.addEventListener('pointerup', onUp)
    c.addEventListener('pointercancel', () => { active = false })
    return () => { c.removeEventListener('pointerdown', onDown); c.removeEventListener('pointerup', onUp) }
  }, [changeLane, doJump, doSlide, startIfReady])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const paint = () => { if (stateRef.current) draw(ctx, view, stateRef.current, reducedRef.current) }
    const view = stageCanvas(canvas, LOGICAL_W, LOGICAL_H, { box: [24, 96, 432, 584], redraw: paint })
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
    // Smooth lane interpolation
    s.laneT += (s.lane - s.laneT) * Math.min(1, dt * 12)

    // Jump physics
    if (s.jumpH > 0 || s.jumpVy !== 0) {
      s.jumpVy += 17.5 * dt
      s.jumpH -= s.jumpVy * dt
      if (s.jumpH < 0) { s.jumpH = 0; s.jumpVy = 0 }
    }

    if (s.slide > 0) s.slide = Math.max(0, s.slide - dt)

    // Run cycle
    s.runTime += dt
    if (s.runTime > 0.09) {
      s.runTime = 0
      s.runFrame = (s.runFrame + 1) % 3
    }

    // Forward motion — z units correspond loosely to metres
    const speedMult = s.powerup === 'multiplier' ? 1.25 : 1
    const speed = s.speed * speedMult
    s.distance += speed * dt

    // Update obstacles / coins / pickups
    for (const o of s.obstacles) o.z -= speed * dt * PACE
    for (const c of s.coins) c.z -= speed * dt * PACE
    for (const pu of s.pickups) pu.z -= speed * dt * PACE

    // Spawn a new lane pattern every so often (z units before player)
    s.spawnZ -= speed * dt * PACE
    if (s.spawnZ <= 0) {
      spawnPattern(s, cfgRef.current)
      s.spawnZ = cfgRef.current.spawnInterval + s.rand() * 20 - Math.min(15, s.distance / 200)
    }

    // Cull passed
    s.obstacles = s.obstacles.filter((o) => o.z > -3)
    s.coins = s.coins.filter((c) => c.z > -3 && !c.taken)
    s.pickups = s.pickups.filter((pu) => pu.z > -3 && !pu.taken)

    // Collision at z ~ 0
    const grounded = s.jumpH <= 0.05
    for (const o of s.obstacles) {
      if (o.z > 0.6 || o.z < -0.6 || o.lane !== s.lane) continue
      // Different obstacle heights
      if (o.type === 'low' && s.jumpH > 0.7) continue        // jumped over barrier
      if (o.type === 'high' && s.slide > 0) continue          // slid under vine / signal
      if (s.powerup === 'shield') {
        s.powerup = null
        setPowerup(null)
        s.floaters.push({ x: LOGICAL_W / 2, y: LOGICAL_H / 2, t: 0, text: 'Shield saved!' })
        sfx.hit()
        // knock the obstacle out
        o.z = -10
        continue
      }
      onDeath(s)
      break
    }
    if (!s.alive) return // the score saved at the crash is the final one

    // Coins
    for (const c of s.coins) {
      if (c.taken) continue
      const laneMatch = c.lane === s.lane
      const magnet = s.powerup === 'magnet'
      const closeZ = c.z > -0.5 && c.z < 0.7
      const heightOk = Math.abs(s.jumpH - c.h) < 0.6
      if (closeZ && (magnet ? true : laneMatch) && heightOk) {
        c.taken = true
        s.coinCount += 1
        setCoins(s.coinCount)
        s.floaters.push({ x: laneX(c.lane), y: LOGICAL_H * 0.6, t: 0, text: '+1' })
        sfx.coin()
      }
    }

    // Pickups
    for (const pu of s.pickups) {
      if (pu.taken) continue
      if (pu.z > -0.5 && pu.z < 0.7 && pu.lane === s.lane) {
        pu.taken = true
        s.powerup = pu.type
        s.powerT = 6
        setPowerup(pu.type)
        s.floaters.push({ x: LOGICAL_W / 2, y: LOGICAL_H * 0.5, t: 0, text: { multiplier: 'Boost', magnet: 'Magnet', shield: 'Shield' }[pu.type] })
        sfx.win()
      }
    }

    // Powerup timer
    if (s.powerup) {
      s.powerT -= dt
      if (s.powerT <= 0) { s.powerup = null; setPowerup(null) }
    }

    // Floaters
    for (const fl of s.floaters) { fl.t += dt; fl.y -= 50 * dt }
    s.floaters = s.floaters.filter((fl) => fl.t < 0.9)

    // Speed ramp
    s.speed = Math.min(520, cfgRef.current.baseSpeed + s.distance * 0.14)

    // Score update
    const newScore = Math.floor(s.distance)
    if (newScore > s.score) { s.score = newScore; setScore(newScore) }

    // A new level is a new world
    const level = levelAt(s.distance)
    if (level > s.level) {
      s.level = level
      s.floaters.push({ x: LOGICAL_W / 2, y: 200, t: -0.9, text: `Level ${level}` })
      sfx.win()
    }
    s.env = (level - 1) % ENV_CYCLE.length

    // Trail dust
    if (grounded && s.slide <= 0 && Math.random() < 0.6) {
      s.trail.push({ x: laneX(s.lane) + (Math.random() - 0.5) * 20, y: LOGICAL_H - 84, vx: (Math.random() - 0.5) * 40, vy: 30 + Math.random() * 40, t: 0, c: 'rgba(200,200,220,0.6)' })
    }
    for (const q of s.trail) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt }
    s.trail = s.trail.filter((q) => q.t < 0.6)

    s.shake = Math.max(0, s.shake - dt * 5)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sfx])

  const onDeath = (s) => {
    if (!s.alive) return
    s.alive = false
    s.shake = 4
    sfx.death()
    s.splat = Array.from({ length: 22 }, () => ({ x: laneX(s.lane), y: LOGICAL_H - 130, vx: (Math.random() - 0.5) * 300, vy: -Math.random() * 300, r: 3 + Math.random() * 3, c: ['#ef4444', '#fbbf24', '#fff'][(Math.random() * 3) | 0], t: 0 }))
    const final = s.score
    setStatus('over')
    setGameOver({ score: final, coins: s.coinCount })
    setBest((prev) => { if (final > prev) { writeBest(final); return final } return prev })
  }

  const overlay = status === 'over' && gameOver ? (
    <GameOverlay title="Crashed" stats={[['Distance', `${gameOver.score.toLocaleString()} m`], ['Best', `${best.toLocaleString()} m`], ['Coins', gameOver.coins]]} action="Run again" onAction={reset} />
  ) : null

  return (
    <GameShell
      title="Subway Runner"
      category="Runner"
      score={score}
      best={best}
      level={levelAt(score)}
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
      extraStats={
        <>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Coins</span>
            <span className="text-xl font-bold text-amber-300 tabular-nums">{coins}</span>
          </div>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Power-up</span>
            <span className={`text-sm font-semibold capitalize ${powerup ? 'text-cyan-300' : 'text-ink-2'}`}>{!powerup ? 'None' : powerup === 'multiplier' ? 'Boost' : powerup}</span>
          </div>
        </>
      }
      controls={[
        { key: '← / →', label: 'Switch lane' },
        { key: '↑ / Space', label: 'Jump' },
        { key: '↓', label: 'Slide' },
        { key: 'Swipe', label: 'Change lane, jump or slide' },
        { key: 'P', label: 'Pause' },
        { key: 'R', label: 'Restart' },
      ]}
    >
      <canvas ref={canvasRef} style={fillStage} />
      {status === 'ready' && <StartHint title="Keep running" text="Sideways changes lane, up jumps, down slides." tap="Swipe to start" keys="Press an arrow key to start" />}
    </GameShell>
  )
}

// ── Spawn helpers ──
function spawnPattern(s, cfg = { coinDensity: 1, powerupChance: 0.2 }) {
  const r = s.rand()
  const zStart = 40
  const coinCount5 = Math.max(1, Math.round(5 * cfg.coinDensity))
  const coinCount4 = Math.max(1, Math.round(4 * cfg.coinDensity))
  const coinCount7 = Math.max(1, Math.round(7 * cfg.coinDensity))
  // pattern types: single-obstacle-random, three-of-three-with-hole, coin-arc, pickup
  const pickupCutoff = 1 - cfg.powerupChance
  if (r < 0.35) {
    const lane = (s.rand() * 3) | 0
    const type = s.rand() < 0.5 ? 'low' : 'high'
    s.obstacles.push({ lane, z: zStart, type })
    const cLane = (s.rand() * 3) | 0
    for (let i = 0; i < coinCount5; i++) {
      s.coins.push({ lane: cLane, z: zStart - 10 - i * 2, taken: false, h: 0 })
    }
  } else if (r < 0.6) {
    const openLane = (s.rand() * 3) | 0
    for (let l = 0; l < 3; l++) {
      if (l === openLane) continue
      s.obstacles.push({ lane: l, z: zStart, type: s.rand() < 0.5 ? 'low' : 'high' })
    }
    for (let i = 0; i < coinCount4; i++) {
      s.coins.push({ lane: openLane, z: zStart - i * 2, taken: false, h: 0 })
    }
  } else if (r < pickupCutoff) {
    const lane = (s.rand() * 3) | 0
    for (let i = 0; i < coinCount7; i++) {
      const h = Math.sin((i / 6) * Math.PI) * 1.4
      s.coins.push({ lane, z: zStart - i * 1.5, taken: false, h })
    }
    s.obstacles.push({ lane, z: zStart - 4, type: 'low' })
  } else {
    const lane = (s.rand() * 3) | 0
    const type = ['magnet', 'shield', 'multiplier'][(s.rand() * 3) | 0]
    s.pickups.push({ lane, z: zStart, type, taken: false })
  }
}

// ── Draw ──
function draw(ctx, view, s, reduced) {
  ctx.save()
  const amp = reduced ? 0 : Math.min(6, s.shake * 2)
  const ox = amp * (Math.random() * 2 - 1), oy = amp * (Math.random() * 2 - 1)
  ctx.translate(ox, oy)

  const env = ENV_CYCLE[s.env]
  const gone = s.distance * PACE
  const near = track.near(view, EDGE)

  const sky = ctx.createLinearGradient(0, view.top, 0, HORIZON_Y)
  env.sky.forEach((c, i) => sky.addColorStop(i / 2, c))
  ctx.fillStyle = sky
  ctx.fillRect(view.left - 10, view.top - 10, view.w + 20, HORIZON_Y - view.top + 14)
  env.side(ctx, view, gone, near, env)
  drawRails(ctx, view, gone, near, env)

  // Depth-sort everything then draw far-to-near
  const items = []
  for (const o of s.obstacles) items.push({ kind: 'obstacle', z: o.z, obj: o })
  for (const c of s.coins) if (!c.taken) items.push({ kind: 'coin', z: c.z, obj: c })
  for (const pu of s.pickups) if (!pu.taken) items.push({ kind: 'pickup', z: pu.z, obj: pu })
  items.sort((a, b) => b.z - a.z)
  for (const it of items) {
    if (it.kind === 'obstacle') drawObstacle(ctx, it.obj, env)
    else if (it.kind === 'coin') drawCoin(ctx, track.at(LANES[it.obj.lane], it.z, 40 + it.obj.h * 60), it.z)
    else drawPickup(ctx, it.obj)
  }

  // Trail dust
  for (const q of s.trail) {
    const a = Math.max(0, 1 - q.t / 0.6)
    ctx.globalAlpha = a
    ctx.fillStyle = q.c
    ctx.beginPath(); ctx.arc(q.x, q.y, 3, 0, Math.PI * 2); ctx.fill()
  }
  ctx.globalAlpha = 1

  // Runner
  drawRunner(ctx, s)
  if (s.splat) {
    for (const q of s.splat) {
      q.t += 0.016; q.x += q.vx * 0.016; q.y += q.vy * 0.016; q.vy += 200 * 0.016
      ctx.globalAlpha = Math.max(0, 1 - q.t / 1.2)
      ctx.fillStyle = q.c
      ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2); ctx.fill()
    }
    ctx.globalAlpha = 1
  }

  // Floaters
  ctx.textAlign = 'center'
  for (const fl of s.floaters) {
    const a = Math.min(1, Math.max(0, 1 - fl.t / 0.9))
    ctx.globalAlpha = a
    ctx.font = `800 ${Math.max(24, 15 * view.dot)}px Poppins, sans-serif`
    ctx.fillStyle = env.accent
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'
    ctx.lineWidth = 3
    ctx.strokeText(fl.text, fl.x, fl.y)
    ctx.fillText(fl.text, fl.x, fl.y)
  }
  ctx.globalAlpha = 1

  // Which world this is
  ctx.textAlign = 'right'
  ctx.font = `700 ${14 * view.dot}px Poppins, sans-serif`
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.fillText(env.name, view.right - 16 * view.dot, view.top + 28 * view.dot)

  ctx.restore()
}

// Three tracks: gravel, sleepers and two rails each, moving towards you.
function drawRails(ctx, view, gone, near, env) {
  const bed = ctx.createLinearGradient(0, HORIZON_Y, 0, view.bottom)
  bed.addColorStop(0, env.ground[0]); bed.addColorStop(1, env.ground[1])
  ctx.fillStyle = bed
  track.strip(ctx, -EDGE, EDGE, near, 400)
  track.along(1.3, gone, near, 62, (z) => {
    ctx.globalAlpha = Math.min(1, track.at(0, z).scale * 1.9)
    ctx.fillStyle = '#5a4636'
    for (const u of LANES) track.strip(ctx, u - 66, u + 66, z, z + 0.42)
    ctx.fillStyle = 'rgba(255,225,190,0.16)'
    for (const u of LANES) track.strip(ctx, u - 66, u + 66, z, z + 0.08)
  })
  ctx.globalAlpha = 1
  for (const u of LANES) for (const side of [-42, 42]) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)'
    track.strip(ctx, u + side - 7, u + side + 8, near, 400)
    ctx.fillStyle = '#8e97ad'
    track.strip(ctx, u + side - 4, u + side + 4, near, 400)
    ctx.fillStyle = '#e6ecf8'
    track.strip(ctx, u + side - 1.5, u + side + 1.5, near, 400)
  }
}

// Subway: platforms with lamps, and the city behind them.
function drawCity(ctx, view, gone, near, env) {
  drawGlow(ctx, LOGICAL_W / 2, HORIZON_Y, 330, '244, 114, 182', 0.5)
  for (let i = Math.floor(view.left / 26); i * 26 < view.right; i++) { // the skyline far away
    const h = 16 + pick(i) * 66
    ctx.fillStyle = pick(i + 9) > 0.5 ? '#3b2a75' : '#4a2f86'
    ctx.fillRect(i * 26, HORIZON_Y - h, 27, h + 4)
  }
  ctx.fillStyle = '#1c1830'
  ctx.fillRect(view.left - 10, HORIZON_Y, view.w + 20, view.bottom - HORIZON_Y + 10)
  const back = EDGE + 178
  track.along(11, gone, near - 11, 190, (z, n) => {
    const front = Math.max(z, near)
    for (const side of [-1, 1]) {
      const k = n * 2 + (side > 0 ? 1 : 0), high = 420 + pick(k) * 420
      const hue = ['#3d3270', '#54307a', '#2f3a78', '#5b2f63'][Math.floor(pick(k + 40) * 4)]
      ctx.fillStyle = hue
      track.wall(ctx, side * back, front, z + 11, 0, high)
      ctx.fillStyle = 'rgba(10,8,30,0.35)'
      track.front(ctx, side * back, side * (back + 700), front, 0, high)
      if (z > 70) continue
      ctx.fillStyle = pick(k + 70) > 0.5 ? '#fde68a' : '#a5f3fc'
      for (let w = 0; w < 4; w++) for (let row = 1; row * 74 < high - 30; row++) {
        if (pick(k * 31 + w * 7 + row) < 0.45) continue
        const z0 = z + 1.2 + w * 2.5
        if (z0 > near) track.wall(ctx, side * back, z0, z0 + 1.2, row * 74, row * 74 + 34)
      }
    }
  })
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#2a2742'
    track.strip(ctx, side * EDGE, side * (back + 2), near, 400, 26)
    ctx.fillStyle = '#17152a'
    track.wall(ctx, side * EDGE, near, 400, 0, 26)
    ctx.fillStyle = '#fbbf24'
    track.strip(ctx, side * (EDGE + 6), side * (EDGE + 15), near, 400, 26)
  }
  track.along(9, gone, near, 120, (z) => {
    for (const side of [-1, 1]) {
      const { x, y, scale } = track.at(side * (EDGE + 62), z, 26)
      ctx.fillStyle = '#0f0d1f'
      ctx.fillRect(x - 3 * scale, y - 190 * scale, 6 * scale, 190 * scale)
      if (scale > 0.18) drawGlow(ctx, x, y - 192 * scale, 74 * scale, '34, 211, 238', 0.55)
      ctx.fillStyle = env.accent
      ctx.beginPath(); ctx.roundRect(x - 13 * scale, y - 200 * scale, 26 * scale, 12 * scale, 5 * scale); ctx.fill()
    }
  })
}

// Bridge: the sea, a low sun, and towers that carry the cables.
function drawBridge(ctx, view, gone, near) {
  drawGlow(ctx, LOGICAL_W / 2 + 70, HORIZON_Y - 26, 260, '255, 237, 190', 0.9)
  ctx.fillStyle = '#fffbeb'
  ctx.beginPath(); ctx.arc(LOGICAL_W / 2 + 70, HORIZON_Y - 26, 27, 0, Math.PI * 2); ctx.fill()
  const sea = ctx.createLinearGradient(0, HORIZON_Y, 0, view.bottom)
  sea.addColorStop(0, '#fdba74'); sea.addColorStop(0.12, '#38a3c9'); sea.addColorStop(1, '#0c4a6e')
  ctx.fillStyle = sea
  ctx.fillRect(view.left - 10, HORIZON_Y, view.w + 20, view.bottom - HORIZON_Y + 10)
  ctx.fillStyle = 'rgba(255,255,255,0.28)'
  track.along(2.6, gone * 0.6, near, 90, (z, n) => {
    for (const side of [-1, 1]) {
      const u = side * (EDGE + 90 + pick(n * 2 + side) * 900), { x, y, scale } = track.at(u, z)
      ctx.fillRect(x, y, 46 * scale, 2.6 * scale)
    }
  })
  // the edge of the deck
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#8c4a2a'
    track.strip(ctx, side * EDGE, side * (EDGE + 34), near, 400, 8)
  }
  const every = 46
  const cable = (z) => { const t = ((((z + gone) % every) + every) % every) / every - 0.5; return 90 + t * t * 4 * 560 }
  const step = 2.3
  track.along(step, gone, near, 140, (z) => {
    for (const side of [-1, 1]) {
      const foot = track.at(side * (EDGE + 18), z, 8), rail = track.at(side * (EDGE + 18), z, 52)
      const top = track.at(side * (EDGE + 18), z, cable(z)), next = track.at(side * (EDGE + 18), z + step, cable(z + step)), railNext = track.at(side * (EDGE + 18), z + step, 52)
      ctx.strokeStyle = '#b4532a'
      ctx.lineWidth = Math.max(0.7, 4 * foot.scale)
      ctx.beginPath(); ctx.moveTo(foot.x, foot.y); ctx.lineTo(rail.x, rail.y); ctx.lineTo(railNext.x, railNext.y); ctx.stroke()
      ctx.strokeStyle = 'rgba(80,30,15,0.7)'
      ctx.lineWidth = Math.max(0.5, 1.6 * foot.scale)
      ctx.beginPath(); ctx.moveTo(rail.x, rail.y); ctx.lineTo(top.x, top.y); ctx.stroke()
      ctx.strokeStyle = '#c2571f'
      ctx.lineWidth = Math.max(1, 9 * foot.scale)
      ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(next.x, next.y); ctx.stroke()
    }
  })
  track.along(every, gone, near, 190, (z) => {
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#d9622b'
      track.front(ctx, side * EDGE, side * (EDGE + 44), z, 0, 680)
      ctx.fillStyle = 'rgba(90,30,10,0.4)'
      track.front(ctx, side * (EDGE + 30), side * (EDGE + 44), z, 0, 680)
    }
    ctx.fillStyle = '#c2541f'
    track.front(ctx, -EDGE, EDGE, z, 600, 650)
    track.front(ctx, -EDGE, EDGE, z, 480, 505)
  })
}

// Tunnel: rings of concrete with light between them.
function drawTunnel(ctx, view, gone, near) {
  ctx.fillStyle = '#0b0f1a'
  ctx.fillRect(view.left - 10, view.top - 10, view.w + 20, view.h + 20)
  const wall = EDGE + 40, high = 640, every = 10
  const shade = ctx.createLinearGradient(view.left, 0, view.right, 0)
  shade.addColorStop(0, '#4a4f66'); shade.addColorStop(0.5, '#0d101c'); shade.addColorStop(1, '#4a4f66')
  ctx.fillStyle = shade
  for (const side of [-1, 1]) track.wall(ctx, side * wall, near, 400, 0, high)
  ctx.fillStyle = '#232737'
  track.strip(ctx, -wall, wall, near, 400, high)
  ctx.fillStyle = '#1d2130'
  track.strip(ctx, -wall, wall, near, 400)
  drawGlow(ctx, LOGICAL_W / 2, HORIZON_Y, 120, '244, 114, 182', 0.5)
  for (const side of [-1, 1]) { // a band of light along each wall
    ctx.fillStyle = 'rgba(244,114,182,0.8)'
    track.wall(ctx, side * (wall - 2), near, 400, 196, 206)
  }
  track.along(every, gone, near, 170, (z) => {
    const s = track.at(0, z).scale
    ctx.globalAlpha = Math.min(1, s * 2.4)
    ctx.fillStyle = '#5d6480'
    for (const side of [-1, 1]) track.front(ctx, side * wall, side * (wall - 24), z, 0, high)
    track.front(ctx, -wall, wall, z, high - 34, high)
    ctx.fillStyle = '#fce7f3'
    if (z + 4.4 < 170) track.strip(ctx, -70, 70, z + 3, z + 4.4, high - 2)
    ctx.globalAlpha = 1
  })
}

function drawObstacle(ctx, o, env) {
  const { x, y, scale } = track.at(LANES[o.lane], o.z)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.fillStyle = 'rgba(0,0,0,0.35)'
  ctx.beginPath(); ctx.ellipse(0, 2, 62, 9, 0, 0, Math.PI * 2); ctx.fill()
  if (o.type === 'low') {
    // a barrier to jump over
    ctx.fillStyle = '#475069'
    ctx.fillRect(-42, -12, 9, 13); ctx.fillRect(33, -12, 9, 13)
    ctx.fillStyle = '#fca5a5'
    ctx.beginPath(); ctx.moveTo(-52, -40); ctx.lineTo(-45, -47); ctx.lineTo(45, -47); ctx.lineTo(52, -40); ctx.fill()
    ctx.save()
    ctx.beginPath(); ctx.roundRect(-52, -40, 104, 30, 3); ctx.clip()
    ctx.fillStyle = '#e11d48'; ctx.fillRect(-52, -40, 104, 30)
    ctx.fillStyle = '#fff7ed'
    ctx.beginPath()
    for (let i = -60; i < 60; i += 28) { ctx.moveTo(i, -10); ctx.lineTo(i + 14, -10); ctx.lineTo(i + 30, -40); ctx.lineTo(i + 16, -40) }
    ctx.fill()
    ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-52, -17, 104, 7)
    ctx.restore()
    ctx.fillStyle = '#fbbf24'
    ctx.beginPath(); ctx.arc(-40, -50, 5, 0, Math.PI * 2); ctx.arc(40, -50, 5, 0, Math.PI * 2); ctx.fill()
  } else {
    // a sign to slide under
    ctx.fillStyle = '#59617a'
    ctx.fillRect(-58, -114, 7, 115); ctx.fillRect(51, -114, 7, 115)
    ctx.fillStyle = '#111827'
    ctx.strokeStyle = env.accent
    ctx.lineWidth = 3
    ctx.beginPath(); ctx.roundRect(-60, -114, 120, 42, 6); ctx.fill(); ctx.stroke()
    ctx.fillStyle = env.accent
    ctx.font = '800 21px Poppins, sans-serif'
    ctx.textAlign = 'center'
    ctx.fillText('SLIDE', 0, -85.5)
    ctx.beginPath()
    for (const u of [-26, 0, 26]) { ctx.moveTo(u - 8, -66); ctx.lineTo(u + 8, -66); ctx.lineTo(u, -57) }
    ctx.fill()
  }
  ctx.restore()
}

function drawPickup(ctx, pu) {
  const { x, y, scale } = track.at(LANES[pu.lane], pu.z, 44)
  const [colour, rgb] = { magnet: ['#ef4444', '239, 68, 68'], shield: ['#06b6d4', '34, 211, 238'], multiplier: ['#8b5cf6', '167, 139, 250'] }[pu.type]
  drawGlow(ctx, x, y, 58 * scale, rgb, 0.7)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.fillStyle = colour
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'
  ctx.lineWidth = 2.5
  ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.lineWidth = 5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  if (pu.type === 'magnet') { ctx.moveTo(-8, 9); ctx.lineTo(-8, -1); ctx.arc(0, -1, 8, Math.PI, 0); ctx.lineTo(8, 9); ctx.stroke() }
  else if (pu.type === 'shield') { ctx.fillStyle = '#fff'; ctx.moveTo(0, -11); ctx.lineTo(9, -7); ctx.lineTo(8, 3); ctx.lineTo(0, 11); ctx.lineTo(-8, 3); ctx.lineTo(-9, -7); ctx.fill() }
  else { ctx.moveTo(-8, -7); ctx.lineTo(-1, 0); ctx.lineTo(-8, 7); ctx.moveTo(2, -7); ctx.lineTo(9, 0); ctx.lineTo(2, 7); ctx.stroke() }
  ctx.restore()
}

function drawRunner(ctx, s) {
  const { x } = track.at(LANES[0] + (LANES[2] - LANES[0]) * (s.laneT / 2), 0)
  const groundY = LOGICAL_H - 100
  const y = groundY - s.jumpH * 80

  ctx.save()
  ctx.translate(x, y)

  // Shadow
  ctx.globalAlpha = Math.max(0.15, 0.4 - s.jumpH * 0.2)
  ctx.fillStyle = '#000'
  ctx.beginPath(); ctx.ellipse(0, 20, 20, 6, 0, 0, Math.PI * 2); ctx.fill()
  ctx.globalAlpha = 1

  // Shield ring
  if (s.powerup === 'shield') {
    ctx.strokeStyle = 'rgba(34,211,238,0.7)'
    ctx.lineWidth = 3
    ctx.beginPath(); ctx.arc(0, -20, 34, 0, Math.PI * 2); ctx.stroke()
  }

  const sliding = s.slide > 0
  if (sliding) drawRunnerSliding(ctx)
  else if (s.jumpH > 0.1) drawRunnerJumping(ctx)
  else drawRunnerRunning(ctx, s.runFrame)

  ctx.restore()
}

// He runs away from you, so this is his back: a bag, no face.
function drawBag(ctx, y) {
  ctx.fillStyle = '#fbbf24'
  ctx.strokeStyle = '#92400e'
  ctx.lineWidth = 1.5
  roundRect(ctx, -7.5, y, 15, 18, 4); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#92400e'
  ctx.fillRect(-4, y + 9, 8, 1.6)
}

function drawRunnerRunning(ctx, frame) {
  // Body torso
  ctx.fillStyle = '#dc2626'   // red hoodie
  ctx.strokeStyle = '#7f1d1d'
  ctx.lineWidth = 2
  roundRect(ctx, -10, -34, 20, 26, 4); ctx.fill(); ctx.stroke()
  drawBag(ctx, -30)
  // Head
  ctx.fillStyle = '#fbcfa1'
  ctx.strokeStyle = '#7c2d12'
  ctx.beginPath(); ctx.arc(0, -44, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  // Cap
  ctx.fillStyle = '#0369a1'
  ctx.strokeStyle = '#0f172a'
  ctx.beginPath()
  ctx.arc(0, -46, 10, Math.PI, 0)
  ctx.lineTo(-10, -46); ctx.closePath()
  ctx.fill(); ctx.stroke()
  // Legs — three-frame cycle
  ctx.fillStyle = '#1e40af'
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 1.5
  if (frame === 0) {
    // Left forward, right back
    ctx.save(); ctx.translate(-4, -6); ctx.rotate(-0.35)
    roundRect(ctx, -3, 0, 6, 18, 2); ctx.fill(); ctx.stroke(); ctx.restore()
    ctx.save(); ctx.translate(4, -6); ctx.rotate(0.35)
    roundRect(ctx, -3, 0, 6, 18, 2); ctx.fill(); ctx.stroke(); ctx.restore()
  } else if (frame === 1) {
    // mid
    ctx.save(); ctx.translate(-4, -6)
    roundRect(ctx, -3, 0, 6, 20, 2); ctx.fill(); ctx.stroke(); ctx.restore()
    ctx.save(); ctx.translate(4, -6)
    roundRect(ctx, -3, 0, 6, 20, 2); ctx.fill(); ctx.stroke(); ctx.restore()
  } else {
    ctx.save(); ctx.translate(-4, -6); ctx.rotate(0.35)
    roundRect(ctx, -3, 0, 6, 18, 2); ctx.fill(); ctx.stroke(); ctx.restore()
    ctx.save(); ctx.translate(4, -6); ctx.rotate(-0.35)
    roundRect(ctx, -3, 0, 6, 18, 2); ctx.fill(); ctx.stroke(); ctx.restore()
  }

  // Arms — opposite swing
  ctx.fillStyle = '#dc2626'
  ctx.strokeStyle = '#7f1d1d'
  const armSwing = frame === 0 ? 0.4 : frame === 1 ? 0 : -0.4
  ctx.save(); ctx.translate(-10, -28); ctx.rotate(armSwing)
  roundRect(ctx, -3, 0, 6, 16, 2); ctx.fill(); ctx.stroke()
  ctx.restore()
  ctx.save(); ctx.translate(10, -28); ctx.rotate(-armSwing)
  roundRect(ctx, -3, 0, 6, 16, 2); ctx.fill(); ctx.stroke()
  ctx.restore()
}

function drawRunnerJumping(ctx) {
  ctx.fillStyle = '#dc2626'
  ctx.strokeStyle = '#7f1d1d'
  ctx.lineWidth = 2
  roundRect(ctx, -10, -30, 20, 22, 4); ctx.fill(); ctx.stroke()
  drawBag(ctx, -28)
  ctx.fillStyle = '#fbcfa1'
  ctx.strokeStyle = '#7c2d12'
  ctx.beginPath(); ctx.arc(0, -40, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#0369a1'
  ctx.beginPath(); ctx.arc(0, -42, 10, Math.PI, 0); ctx.lineTo(-10, -42); ctx.closePath(); ctx.fill()
  // Tucked legs
  ctx.fillStyle = '#1e40af'
  ctx.strokeStyle = '#0f172a'
  roundRect(ctx, -8, -10, 6, 14, 2); ctx.fill(); ctx.stroke()
  roundRect(ctx, 2, -10, 6, 14, 2); ctx.fill(); ctx.stroke()

  // Arms up
  ctx.fillStyle = '#dc2626'
  ctx.strokeStyle = '#7f1d1d'
  ctx.save(); ctx.translate(-10, -26); ctx.rotate(-0.9)
  roundRect(ctx, -3, 0, 6, 16, 2); ctx.fill(); ctx.stroke()
  ctx.restore()
  ctx.save(); ctx.translate(10, -26); ctx.rotate(0.9)
  roundRect(ctx, -3, 0, 6, 16, 2); ctx.fill(); ctx.stroke()
  ctx.restore()
}

function drawRunnerSliding(ctx) {
  ctx.save()
  ctx.translate(0, 6)
  ctx.rotate(-0.15)
  ctx.fillStyle = '#dc2626'
  ctx.strokeStyle = '#7f1d1d'
  ctx.lineWidth = 2
  roundRect(ctx, -22, -14, 44, 14, 6); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#fbcfa1'
  ctx.strokeStyle = '#7c2d12'
  ctx.beginPath(); ctx.arc(-24, -8, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#0369a1'
  ctx.beginPath(); ctx.arc(-24, -8, 8, Math.PI, 0); ctx.lineTo(-32, -8); ctx.closePath(); ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.beginPath(); ctx.arc(-26, -9, 1.4, 0, Math.PI * 2); ctx.fill()
  // Motion lines
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'
  ctx.lineWidth = 2
  for (let i = 0; i < 4; i++) {
    ctx.beginPath()
    ctx.moveTo(22 + i * 6, -6 + i * 3)
    ctx.lineTo(34 + i * 6, -6 + i * 3)
    ctx.stroke()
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
