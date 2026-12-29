// TempleRunner — forced-3D pseudo-perspective jungle run.
//
// Uses the same lane-projection trick as SubwayRunner but adds:
//   • corner turns (the path bends ahead of you; you must swipe/arrow at the
//     right time to stay on it — miss and you fall off the edge)
//   • gap jumps (long pits)
//   • vine ducks (slide under)
//   • proximity indicator for a chasing monkey — arrows glow red as
//     the monkey gets close, kills you if the meter tops out
//   • gems (rare, high-value) and coins (common)
//   • upgrade mission board with three procedurally-picked goals per
//     run; completing them awards permanent multipliers stored in
//     localStorage
//
// PRNG: mulberry32. Best score under `arcade.temple.best`. Upgrades
// under `arcade.temple.upgrades` (JSON).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Check, Circle } from 'lucide-react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import road, { drawCoin } from '../../components/arcade/road'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { blend, drawGlow, pick } from '../../components/arcade/scenery'
import { getSfx } from '../../components/arcade/sfx'
import stageCanvas, { fillStage } from '../../components/arcade/stageCanvas'
import { RULES, DIFFICULTIES, CUSTOM_SCHEMA, MAX_SPEED_BONUS, levelAt } from './temple-runner/rules'

const BEST_KEY = 'arcade.temple.best'
const UPG_KEY = 'arcade.temple.upgrades'
const mulberry32 = (a) => () => {
  a |= 0; a = (a + 0x6D2B79F5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const LOGICAL_W = 480
const LOGICAL_H = 700
const HORIZON_Y = 220
const GROUND_Y = LOGICAL_H - 88 // where the runner's feet are (z = 0)
const LANES = [-92, 0, 92]      // the middle of each lane at z = 0
const EDGE = 150                // half the width of the path
const PACE = 0.02               // z per metre

const readBest = () => { try { return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0 } catch { return 0 } }
const writeBest = (v) => { try { localStorage.setItem(BEST_KEY, String(v)) } catch {} }
const readUpg = () => {
  try {
    const up = JSON.parse(localStorage.getItem(UPG_KEY) || '{}') || {}
    return { ...up, speedBonus: Math.min(MAX_SPEED_BONUS, up.speedBonus || 0) }
  } catch { return {} }
}
const writeUpg = (v) => { try { localStorage.setItem(UPG_KEY, JSON.stringify(v)) } catch {} }

const track = road(LOGICAL_W / 2, HORIZON_Y, GROUND_Y)
const laneX = (lane) => track.at(LANES[lane], 0).x

const genMissions = (rand) => {
  const pool = [
    { id: 'run5000', label: 'Run 5,000m in one life', target: 5000, kind: 'distance' },
    { id: 'run10000', label: 'Run 10,000m in one life', target: 10000, kind: 'distance' },
    { id: 'coins50', label: 'Collect 50 coins', target: 50, kind: 'coins' },
    { id: 'coins120', label: 'Collect 120 coins', target: 120, kind: 'coins' },
    { id: 'gems3', label: 'Grab 3 gems in one run', target: 3, kind: 'gems' },
    { id: 'turn10', label: 'Nail 10 corners', target: 10, kind: 'turns' },
    { id: 'slide8', label: 'Slide under 8 vines', target: 8, kind: 'slides' },
    { id: 'jump12', label: 'Jump 12 gaps', target: 12, kind: 'jumps' },
  ]
  // pick 3 without repetition
  const out = []
  const used = new Set()
  while (out.length < 3) {
    const idx = (rand() * pool.length) | 0
    if (used.has(idx)) continue
    used.add(idx)
    out.push({ ...pool[idx], progress: 0, done: false })
  }
  return out
}

export default function TempleRunner() {
  const canvasRef = useRef(null)
  const stateRef = useRef(null)
  const rafRef = useRef(0)
  const sfx = useMemo(() => getSfx(), [])

  const [score, setScore] = useState(0)
  const [best, setBest] = useState(readBest())
  const [coins, setCoins] = useState(0)
  const [gems, setGems] = useState(0)
  const [monkey, setMonkey] = useState(0)     // 0..1 proximity
  const [status, setStatus] = useState('ready')
  const [soundOn, setSoundOn] = useState(true)
  const [gameOver, setGameOver] = useState(null)
  const [missions, setMissions] = useState([])
  const [upgrades, setUpgrades] = useState(readUpg())
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('temple-runner'))
  const [customValues, setCustomValues] = useState(() => savedCustom('temple-runner', CUSTOM_SCHEMA))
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
    const initialMissions = genMissions(rand)
    setMissions(initialMissions)
    stateRef.current = {
      rand, seed,
      lane: 1,
      laneT: 1,
      jumpH: 0,
      jumpVy: 0,
      slide: 0,
      obstacles: [],   // types: gap / vine / rock
      coins: [],
      gems: [],
      pathBend: 0,     // how far the path ahead curves, -1 (left) to 1 (right)
      turnAheadZ: 40 + rand() * 30,  // z distance to next required turn
      turnDir: 0,      // -1 or 1 (required swipe)
      distance: 0,
      speed: 260,
      score: 0,
      coinCount: 0,
      gemCount: 0,
      turnCount: 0,
      slideCount: 0,
      jumpCount: 0,
      monkeyProx: 0.2,
      sprint: false,   // Shift is held
      stamina: 1,
      shake: 0,
      alive: true,
      splat: null,
      level: 1,
      runFrame: 0,
      runTime: 0,
      spawnZ: 40,
      floaters: [],
      trail: [],
      missions: initialMissions,
    }
  }, [])

  useEffect(() => { initWorld() }, [initWorld])

  const reset = useCallback(() => {
    initWorld()
    setScore(0)
    setCoins(0)
    setGems(0)
    setMonkey(0)
    setGameOver(null)
    setStatus('ready')
  }, [initWorld])

  const changeLane = useCallback((delta) => {
    const s = stateRef.current
    if (!s || !s.alive) return
    s.lane = Math.max(0, Math.min(2, s.lane + delta))
    // Turn detection — if a corner is close and lane change matches direction
    if (s.turnDir !== 0 && s.turnAheadZ < 6 && Math.sign(delta) === s.turnDir) {
      s.turnCount += 1
      s.floaters.push({ x: LOGICAL_W / 2, y: 260, t: 0, text: 'Turn!' })
      s.turnDir = 0
      // Reset monkey proximity a bit — good turn buys you space.
      s.monkeyProx = Math.max(0, s.monkeyProx - 0.15)
      sfx.chirp()
    }
  }, [sfx])

  const doJump = useCallback(() => {
    const s = stateRef.current
    if (!s || !s.alive) return
    if (s.jumpH <= 0.01 && s.slide <= 0) {
      s.jumpVy = -7
      s.jumpH = 0.001
      s.jumpCount += 1
      sfx.jump()
    }
  }, [sfx])

  const doSlide = useCallback(() => {
    const s = stateRef.current
    if (!s || !s.alive) return
    if (s.jumpH <= 0.01 && s.slide <= 0) {
      s.slide = 0.6
      s.slideCount += 1
      sfx.thrust()
    }
  }, [sfx])

  const startIfReady = useCallback(() => {
    setStatus((p) => p === 'ready' ? 'playing' : p)
  }, [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); startIfReady(); changeLane(-1) }
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); startIfReady(); changeLane(1) }
      else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') { e.preventDefault(); startIfReady(); doJump() }
      else if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); startIfReady(); doSlide() }
      else if (e.key === 'Shift' && !e.repeat && stateRef.current) stateRef.current.sprint = true
    }
    const onKeyUp = (e) => { if (e.key === 'Shift' && stateRef.current) stateRef.current.sprint = false }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKeyUp)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKeyUp) }
  }, [changeLane, doJump, doSlide, startIfReady])

  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    let sx = 0, sy = 0, active = false
    const onDown = (e) => { sx = e.clientX; sy = e.clientY; active = true; startIfReady() }
    const onUp = (e) => {
      if (!active) return
      active = false
      const dx = e.clientX - sx, dy = e.clientY - sy
      if (Math.abs(dx) < 20 && Math.abs(dy) < 20) { doJump(); return }
      if (Math.abs(dx) > Math.abs(dy)) changeLane(dx > 0 ? 1 : -1)
      else if (dy < 0) doJump()
      else doSlide()
    }
    c.addEventListener('pointerdown', onDown)
    c.addEventListener('pointerup', onUp)
    return () => { c.removeEventListener('pointerdown', onDown); c.removeEventListener('pointerup', onUp) }
  }, [changeLane, doJump, doSlide, startIfReady])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    const paint = () => { if (stateRef.current) draw(ctx, view, stateRef.current, reducedRef.current) }
    const view = stageCanvas(canvas, LOGICAL_W, LOGICAL_H, { box: [44, 92, 392, 588], redraw: paint })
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
    if (s.runTime > 0.09) { s.runTime = 0; s.runFrame = (s.runFrame + 1) % 3 }

    // Distance
    const sprinting = s.sprint && s.stamina > 0
    s.stamina = sprinting ? Math.max(0, s.stamina - dt * 0.5) : Math.min(1, s.stamina + dt * 0.15)
    if (s.stamina === 0) s.sprint = false // let go and press again
    const speedMult = (1 + (upgrades.speedBonus || 0)) * (sprinting ? cfgRef.current.sprintBonus : 1)
    const speed = s.speed * speedMult
    s.distance += speed * dt
    // Move things toward player in z
    for (const o of s.obstacles) o.z -= speed * dt * PACE
    for (const c of s.coins) c.z -= speed * dt * PACE
    for (const g of s.gems) g.z -= speed * dt * PACE
    s.spawnZ -= speed * dt * PACE
    if (s.turnAheadZ > 0) s.turnAheadZ -= speed * dt * PACE

    if (s.spawnZ <= 0) {
      spawnPattern(s)
      s.spawnZ = cfgRef.current.obstacleInterval + s.rand() * 20 - Math.min(12, s.distance / 250)
    }

    // The path curves more and more towards a corner, and lies straight again after it.
    const curve = s.turnDir && s.turnAheadZ < 20 ? s.turnDir * (1 - s.turnAheadZ / 20) : 0
    s.pathBend += (curve - s.pathBend) * Math.min(1, dt * 6)

    // Turn management
    if (s.turnAheadZ <= 0) {
      // Missed the turn — the runner "falls off"
      if (s.turnDir !== 0) {
        onDeath(s, 'fell off the edge')
        return
      }
      // Otherwise, roll a new turn
      s.turnDir = s.rand() < 0.5 ? -1 : 1
      // Higher turnRate ⇒ shorter distance to next turn
      s.turnAheadZ = (30 + s.rand() * 25) / Math.max(0.2, cfgRef.current.turnRate)
      // Give a lookahead arrow (implicit via draw)
    }

    // Cull
    s.obstacles = s.obstacles.filter((o) => o.z > -3)
    s.coins = s.coins.filter((c) => c.z > -3 && !c.taken)
    s.gems = s.gems.filter((g) => g.z > -3 && !g.taken)

    // Collision at z ~ 0
    for (const o of s.obstacles) {
      if (o.z > 0.6 || o.z < -0.6 || o.lane !== s.lane) continue
      if (o.type === 'gap' && s.jumpH > 0.5) continue
      if (o.type === 'vine' && s.slide > 0) continue
      if (o.type === 'rock' && (s.jumpH > 0.7)) continue
      onDeath(s, 'faceplant')
      break
    }
    if (!s.alive) return // the score saved at the crash is the final one

    // Coins
    for (const c of s.coins) {
      if (c.taken) continue
      if (c.lane === s.lane && c.z > -0.5 && c.z < 0.7 && Math.abs(s.jumpH - c.h) < 0.6) {
        c.taken = true
        s.coinCount += 1
        s.monkeyProx -= 0.01
        setCoins(s.coinCount)
        s.floaters.push({ x: laneX(c.lane), y: LOGICAL_H * 0.6, t: 0, text: '+1' })
        sfx.coin()
      }
    }
    // Gems
    for (const g of s.gems) {
      if (g.taken) continue
      if (g.lane === s.lane && g.z > -0.5 && g.z < 0.7) {
        g.taken = true
        s.gemCount += 1
        s.monkeyProx -= 0.1
        setGems(s.gemCount)
        s.floaters.push({ x: laneX(g.lane), y: LOGICAL_H * 0.5, t: 0, text: 'Gem +25' })
        s.distance += 25   // bonus metres
        sfx.win()
      }
    }

    // Monkey proximity — climbs slowly; turns, coins, gems and sprinting push
    // it back. Tied to the turn rate: at a flat 0.06 it always caught you
    // within half a minute, because turns couldn't come often enough.
    s.monkeyProx = Math.max(0, Math.min(1, s.monkeyProx + dt * (sprinting ? -0.1 : 0.04 * cfgRef.current.turnRate)))
    setMonkey(s.monkeyProx)
    if (s.monkeyProx >= 0.999) onDeath(s, 'caught')

    // Update mission progress
    const m = s.missions
    for (const mi of m) {
      if (mi.done) continue
      let v = 0
      if (mi.kind === 'distance') v = s.distance
      else if (mi.kind === 'coins') v = s.coinCount
      else if (mi.kind === 'gems') v = s.gemCount
      else if (mi.kind === 'turns') v = s.turnCount
      else if (mi.kind === 'slides') v = s.slideCount
      else if (mi.kind === 'jumps') v = s.jumpCount
      mi.progress = v
      if (v >= mi.target) {
        mi.done = true
        s.floaters.push({ x: LOGICAL_W / 2, y: 250, t: 0, text: `Mission: ${mi.label}` })
        // Grant permanent bonus
        const up = readUpg()
        up.speedBonus = Math.min(MAX_SPEED_BONUS, (up.speedBonus || 0) + 0.02)
        up.gems = (up.gems || 0) + 1
        writeUpg(up)
        setUpgrades(up)
        sfx.win()
      }
    }
    setMissions([...m])

    // Speed ramp
    s.speed = Math.min(600, cfgRef.current.baseSpeed + s.distance * 0.14)

    // A new level is a new time of day
    const level = levelAt(s.distance)
    if (level > s.level) {
      s.level = level
      s.floaters.push({ x: LOGICAL_W / 2, y: 215, t: 0, text: `Level ${level}` })
      sfx.win()
    }

    // Score
    const newScore = Math.floor(s.distance)
    if (newScore > s.score) { s.score = newScore; setScore(newScore) }

    // Trail
    if (s.jumpH <= 0.05 && s.slide <= 0 && Math.random() < 0.6) {
      s.trail.push({ x: laneX(s.lane), y: LOGICAL_H - 110, vx: (Math.random() - 0.5) * 40, vy: 30 + Math.random() * 40, t: 0 })
    }
    for (const q of s.trail) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt }
    s.trail = s.trail.filter((q) => q.t < 0.6)

    // Floaters
    for (const fl of s.floaters) { fl.t += dt; fl.y -= 50 * dt }
    s.floaters = s.floaters.filter((fl) => fl.t < 1.4)

    s.shake = Math.max(0, s.shake - dt * 5)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sfx, upgrades.speedBonus])

  const onDeath = (s, cause = 'died') => {
    if (!s.alive) return
    s.alive = false
    s.shake = 4
    sfx.death()
    s.splat = Array.from({ length: 20 }, () => ({ x: laneX(s.lane), y: LOGICAL_H - 130, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 260, r: 3 + Math.random() * 3, c: ['#eab308', '#dc2626', '#fff'][(Math.random() * 3) | 0], t: 0 }))
    const final = s.score
    setStatus('over')
    setGameOver({ score: final, coins: s.coinCount, gems: s.gemCount, cause })
    setBest((prev) => { if (final > prev) { writeBest(final); return final } return prev })
  }

  const overlay = status === 'over' && gameOver ? (
    <GameOverlay
      title={`You ${gameOver.cause}`}
      text={`${gameOver.coins} coins and ${gameOver.gems} gems`}
      stats={[['Distance', `${gameOver.score.toLocaleString()} m`], ['Best', `${best.toLocaleString()} m`]]}
      action="Run again" onAction={reset}
    >
      <ul className="w-full max-w-xs space-y-1.5 text-left text-sm [@media(max-height:560px)]:hidden">
        {missions.map((mi) => (
          <li key={mi.id} className="flex items-center gap-2 text-ink-2">
            {mi.done ? <Check size={16} className="shrink-0 text-emerald-300" aria-label="Done" /> : <Circle size={16} className="shrink-0 text-ink-3" aria-hidden="true" />}
            <span className={mi.done ? 'text-emerald-300' : ''}>{mi.label}</span>
            <span className="ml-auto tabular-nums">{Math.min(mi.target, Math.floor(mi.progress))}/{mi.target}</span>
          </li>
        ))}
      </ul>
      {(upgrades.gems || 0) > 0 && (
        <p className="text-sm text-ink-2">
          {upgrades.gems} {upgrades.gems === 1 ? 'mission' : 'missions'} done so far: you run {Math.round((upgrades.speedBonus || 0) * 100)}% faster for good.
        </p>
      )}
    </GameOverlay>
  ) : null

  return (
    <GameShell
      title="Temple Runner"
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
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Gems</span>
            <span className="text-xl font-bold text-fuchsia-300 tabular-nums">{gems}</span>
          </div>
          <div className="flex flex-col items-start">
            <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Monkey</span>
            <div className="mb-1 h-2 w-full min-w-14 overflow-hidden rounded-full bg-white/10">
              <div className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500 transition-[width]"
                   style={{ width: `${Math.round(monkey * 100)}%` }} />
            </div>
          </div>
        </>
      }
      controls={[
        { key: '← / →', label: 'Turn / lane' },
        { key: '↑', label: 'Jump' },
        { key: '↓', label: 'Slide' },
        { key: 'Shift', label: 'Sprint' },
        { key: 'Swipe', label: 'Turn, change lane, jump or slide' },
        { key: 'P', label: 'Pause' },
        { key: 'R', label: 'Restart' },
      ]}
      footer={missions.length ? (
        <section className="rounded-2xl border border-line bg-surface-1/50 p-3">
          <h2 className="mb-2 text-sm font-semibold text-ink-1">Missions this run</h2>
          <ul className="grid gap-3 text-[13px] leading-snug sm:max-lg:grid-cols-3">
            {missions.map((mi) => (
              <li key={mi.id} className={mi.done ? 'text-emerald-300' : 'text-ink-2'}>
                <span className="flex items-start gap-1.5">
                  {mi.done ? <Check size={15} className="mt-0.5 shrink-0" role="img" aria-label="Done" /> : <Circle size={15} className="mt-0.5 shrink-0 text-ink-3" aria-hidden="true" />}
                  <span className="min-w-0">{mi.label}</span>
                </span>
                <span className="mt-1.5 flex items-center gap-2">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                    <span className={`block h-full rounded-full ${mi.done ? 'bg-emerald-400' : 'bg-accent'}`} style={{ width: `${Math.min(100, (mi.progress / mi.target) * 100)}%` }} />
                  </span>
                  <span className="text-xs tabular-nums">{Math.min(mi.target, Math.floor(mi.progress))}/{mi.target}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    >
      <canvas ref={canvasRef} style={fillStage} />
      {status === 'ready' && <StartHint title="Race the monkey" text="Turn at the corners, jump the gaps, slide under the vines." tap="Swipe to start" keys="Press an arrow key to start" />}
    </GameShell>
  )
}

// ── Spawn ──
function spawnPattern(s) {
  const r = s.rand()
  const z = 40
  if (r < 0.3) {
    // gap in one lane (must jump)
    const lane = (s.rand() * 3) | 0
    s.obstacles.push({ lane, z, type: 'gap' })
  } else if (r < 0.55) {
    // vine (must slide)
    const lane = (s.rand() * 3) | 0
    s.obstacles.push({ lane, z, type: 'vine' })
  } else if (r < 0.75) {
    // rock (must jump)
    const lane = (s.rand() * 3) | 0
    s.obstacles.push({ lane, z, type: 'rock' })
  } else if (r < 0.88) {
    // coin trail
    const lane = (s.rand() * 3) | 0
    const arc = s.rand() < 0.4
    for (let i = 0; i < 6; i++) {
      const h = arc ? Math.sin((i / 5) * Math.PI) * 1.4 : 0
      s.coins.push({ lane, z: z - i * 2, taken: false, h })
    }
  } else {
    // gem
    const lane = (s.rand() * 3) | 0
    s.gems.push({ lane, z, taken: false })
  }
}

// ── Draw ──
// Day, dusk, night. Colours go from near to far, so the distance fades into the sky.
const TIMES = [
  { sky: ['#1f8a8c', '#8fdcae', '#f7f7c0'], light: '255, 251, 214', disc: '#fffde8', leaf: ['#14532d', '#7cc48d'], floor: ['#1f4d2b', '#5f9d62'], stone: ['#b9b2a3', '#8d8678'], wall: '#5d584e', torch: 0.35 },
  { sky: ['#3b1a6e', '#d4577c', '#fdc07a'], light: '255, 196, 120', disc: '#ffe9b8', leaf: ['#2a2440', '#a85a72'], floor: ['#33263a', '#8a4d5c'], stone: ['#a98f8c', '#7d6670'], wall: '#4b3b4a', torch: 0.6 },
  { sky: ['#040816', '#10275a', '#2c5f94'], light: '150, 200, 255', disc: '#eaf3ff', leaf: ['#08201f', '#1d4a66'], floor: ['#0c1f26', '#1c4258'], stone: ['#6b7a92', '#495770'], wall: '#29344a', torch: 0.85, stars: true },
]
function draw(ctx, view, s, reduced) {
  ctx.save()
  const amp = reduced ? 0 : Math.min(6, s.shake * 2)
  const ox = amp * (Math.random() * 2 - 1), oy = amp * (Math.random() * 2 - 1)
  ctx.translate(ox, oy)

  track.bend = s.pathBend
  const time = TIMES[(s.level - 1) % TIMES.length]
  const gone = s.distance * PACE, near = track.near(view, EDGE)
  drawHorizon(ctx, view, time)
  drawPath(ctx, view, time, gone, near)
  drawJungle(ctx, time, gone, near, reduced)

  // Depth-sort items
  const items = []
  for (const o of s.obstacles) items.push({ kind: 'obstacle', z: o.z, obj: o })
  for (const c of s.coins) if (!c.taken) items.push({ kind: 'coin', z: c.z, obj: c })
  for (const g of s.gems) if (!g.taken) items.push({ kind: 'gem', z: g.z, obj: g })
  items.sort((a, b) => b.z - a.z)
  for (const it of items) {
    if (it.kind === 'obstacle') drawObstacle(ctx, it.obj, time)
    else if (it.kind === 'coin') drawCoin(ctx, track.at(LANES[it.obj.lane], it.z, 40 + it.obj.h * 60), it.z)
    else drawGem(ctx, it.obj)
  }

  // Trail
  for (const q of s.trail) {
    const a = Math.max(0, 1 - q.t / 0.6)
    ctx.globalAlpha = a
    ctx.fillStyle = 'rgba(150,120,80,0.5)'
    ctx.beginPath(); ctx.arc(q.x, q.y, 3, 0, Math.PI * 2); ctx.fill()
  }
  ctx.globalAlpha = 1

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

  view.stamp(ctx, 'leaves', s.level, (g) => drawLeaves(g, view, time))
  if (s.turnDir !== 0 && s.turnAheadZ < 20) drawTurnSign(ctx, view, s)

  // Stamina, while a sprint has used some
  if (s.stamina < 1) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)'
    ctx.beginPath(); ctx.roundRect(LOGICAL_W / 2 - 63, view.bottom - 24, 126, 12, 6); ctx.fill()
    ctx.fillStyle = '#22d3ee'
    ctx.beginPath(); ctx.roundRect(LOGICAL_W / 2 - 61, view.bottom - 22, Math.max(8, 122 * s.stamina), 8, 4); ctx.fill()
  }

  // Floaters
  ctx.textAlign = 'center'
  for (const fl of s.floaters) {
    const a = Math.max(0, 1 - fl.t / 1.4)
    ctx.globalAlpha = a
    ctx.font = `800 ${Math.max(21, 14 * view.dot)}px Poppins, sans-serif`
    ctx.fillStyle = '#fef3c7'
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'
    ctx.lineWidth = 3
    ctx.strokeText(fl.text, fl.x, fl.y)
    ctx.fillText(fl.text, fl.x, fl.y)
  }
  ctx.globalAlpha = 1

  ctx.restore()
}

function drawHorizon(ctx, view, time) {
  const sky = ctx.createLinearGradient(0, view.top, 0, HORIZON_Y)
  time.sky.forEach((c, i) => sky.addColorStop(i / 2, c))
  ctx.fillStyle = sky
  ctx.fillRect(view.left - 10, view.top - 10, view.w + 20, HORIZON_Y - view.top + 14)
  if (time.stars) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)'
    for (let i = 0; i < 70; i++) ctx.fillRect(view.left + pick(i) * view.w, view.top + pick(i + 90) * (HORIZON_Y - view.top), 1 + pick(i + 5), 1 + pick(i + 5))
  }
  const far = track.at(0, 1e4).x
  drawGlow(ctx, far + 60, HORIZON_Y - 78, 230, time.light, 0.8)
  ctx.fillStyle = time.disc
  ctx.beginPath(); ctx.arc(far + 60, HORIZON_Y - 78, 25, 0, Math.PI * 2); ctx.fill()
  // the temple the path leads to
  for (let i = 0; i < 6; i++) {
    const w = 250 - i * 37, y = HORIZON_Y - 17 - i * 17
    ctx.fillStyle = blend(time.stone[1], time.leaf[1], 0.5)
    ctx.fillRect(far - w / 2, y, w, 18)
    ctx.fillStyle = blend(time.stone[0], time.leaf[1], 0.4)
    ctx.fillRect(far - w / 2, y, w, 3.5)
  }
  ctx.fillStyle = blend(time.stone[1], time.leaf[0], 0.45)
  ctx.beginPath(); ctx.moveTo(far - 22, HORIZON_Y + 2); ctx.lineTo(far - 11, HORIZON_Y - 104); ctx.lineTo(far + 11, HORIZON_Y - 104); ctx.lineTo(far + 22, HORIZON_Y + 2); ctx.fill()
  // two rows of tree tops
  for (const [tone, size, up] of [[0.95, 30, 12], [0.72, 24, 0]]) {
    ctx.fillStyle = blend(time.leaf[0], time.leaf[1], tone)
    ctx.beginPath()
    for (let i = Math.floor((view.left - 40) / 26); i * 26 < view.right + 40; i++) {
      const x = i * 26 + far * 0.3, r = size * (0.7 + pick(i + size) * 0.7)
      if (Math.abs(x - far) < 58) continue
      ctx.moveTo(x + r, HORIZON_Y - up); ctx.arc(x, HORIZON_Y - up, r, 0, Math.PI * 2)
    }
    ctx.fill()
  }
  const floor = ctx.createLinearGradient(0, HORIZON_Y, 0, view.bottom)
  floor.addColorStop(0, time.floor[1]); floor.addColorStop(0.35, time.floor[0]); floor.addColorStop(1, time.floor[0])
  ctx.fillStyle = floor
  ctx.fillRect(view.left - 10, HORIZON_Y - 1, view.w + 20, view.bottom - HORIZON_Y + 12)
}

// Old slabs, laid like bricks, between two low walls.
function drawPath(ctx, view, time, gone, near) {
  const bed = ctx.createLinearGradient(0, HORIZON_Y, 0, view.bottom)
  bed.addColorStop(0, blend(time.stone[1], time.leaf[1], 0.5)); bed.addColorStop(0.4, time.wall); bed.addColorStop(1, time.wall)
  ctx.fillStyle = bed
  track.strip(ctx, -EDGE, EDGE, near, 400)
  track.along(2.1, gone, near - 2, 56, (z, n) => {
    const shift = n % 2 ? 0 : 50, fog = Math.min(0.55, z / 90)
    for (let i = -2; i < 2; i++) {
      const u0 = Math.max(-EDGE, i * 100 + shift), u1 = Math.min(EDGE, i * 100 + 100 + shift)
      if (u1 - u0 < 10) continue
      ctx.fillStyle = blend(blendHex(time, pick(n * 5 + i)), time.leaf[1], fog)
      track.strip(ctx, u0 + 2, u1 - 2, z + 0.1, z + 2)
    }
  })
  for (const side of [-1, 1]) {
    ctx.fillStyle = 'rgba(0,0,0,0.3)'
    track.strip(ctx, side * (EDGE - 16), side * EDGE, near, 400)
    ctx.fillStyle = time.wall
    track.wall(ctx, side * EDGE, near, 60, 0, 20)
    ctx.fillStyle = blend(time.stone[0], time.leaf[0], 0.25)
    track.strip(ctx, side * EDGE, side * (EDGE + 24), near, 400, 20)
  }
  // moss on the walls
  ctx.fillStyle = blend(time.leaf[0], time.leaf[1], 0.35)
  track.along(3.4, gone, near, 60, (z, n) => {
    const side = n % 2 ? 1 : -1
    track.strip(ctx, side * (EDGE + 2), side * (EDGE + 22), z, z + 0.6 + pick(n) * 1.4, 21)
  })
}
// One of three tones of stone, as '#rrggbb'.
const blendHex = (time, n) => (n < 0.36 ? time.stone[1] : n < 0.86 ? time.stone[0] : time.wall)

function drawJungle(ctx, time, gone, near, reduced) {
  const flicker = reduced ? 1 : 0.85 + Math.sin(performance.now() / 70) * 0.08 + Math.sin(performance.now() / 113) * 0.07
  track.along(4, gone, near, 110, (z, n) => {
    const tone = Math.min(0.92, Math.max(0, z / 75))
    for (const side of [-1, 1]) {
      const k = n * 2 + (side > 0 ? 1 : 0)
      const bush = track.at(side * (320 + pick(k) * 90), z)
      ctx.fillStyle = blend(time.leaf[0], time.leaf[1], Math.min(1, tone + 0.1))
      ctx.beginPath()
      for (let i = 0; i < 4; i++) {
        const x = bush.x + side * (i * 95 - 40) * bush.scale, r = (52 + pick(k * 7 + i) * 46) * bush.scale
        ctx.moveTo(x + r, bush.y - r * 0.4); ctx.arc(x, bush.y - r * 0.4, r, 0, Math.PI * 2)
      }
      ctx.fill()
      if (n % 2) continue
      const tree = track.at(side * (270 + pick(k + 60) * 210), z), t = tree.scale
      const tall = (470 + pick(k + 20) * 170) * t
      ctx.fillStyle = blend('#3b2a20', time.leaf[1], tone)
      ctx.beginPath()
      ctx.moveTo(tree.x - 30 * t, tree.y); ctx.quadraticCurveTo(tree.x - 13 * t, tree.y - 90 * t, tree.x - 12 * t, tree.y - tall)
      ctx.lineTo(tree.x + 12 * t, tree.y - tall); ctx.quadraticCurveTo(tree.x + 13 * t, tree.y - 90 * t, tree.x + 30 * t, tree.y); ctx.fill()
      for (const [lift, grow] of [[0, 1], [0.12, 0.74]]) {
        ctx.fillStyle = blend(time.leaf[0], time.leaf[1], Math.min(1, tone + lift))
        ctx.beginPath()
        for (let i = 0; i < 5; i++) {
          const a = i * 1.26 + pick(k) * 3, x = tree.x + Math.cos(a) * 74 * t * grow, y = tree.y - tall - Math.sin(a) * 42 * t * grow - lift * 160 * t, r = 74 * t * grow
          ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2)
        }
        ctx.fill()
      }
    }
    if (n % 12 === 0) drawGate(ctx, time, z)
    else if (n % 3 === 0) for (const side of [-1, 1]) { // torches
      const { x, y, scale: t } = track.at(side * (EDGE + 46), z)
      ctx.fillStyle = '#2b1c14'
      ctx.fillRect(x - 4 * t, y - 104 * t, 8 * t, 104 * t)
      ctx.beginPath(); ctx.moveTo(x - 13 * t, y - 116 * t); ctx.lineTo(x + 13 * t, y - 116 * t); ctx.lineTo(x + 7 * t, y - 100 * t); ctx.lineTo(x - 7 * t, y - 100 * t); ctx.fill()
      if (t > 0.16) drawGlow(ctx, x, y - 130 * t, 120 * t, '255, 160, 60', time.torch * flicker)
      for (const [colour, size] of [['#f97316', 1], ['#fde047', 0.55]]) {
        ctx.fillStyle = colour
        ctx.beginPath()
        ctx.moveTo(x - 10 * t * size, y - 115 * t)
        ctx.quadraticCurveTo(x - 12 * t * size, y - 134 * t * (0.6 + size * 0.4), x + 2 * t, y - 115 * t - 40 * t * size * flicker)
        ctx.quadraticCurveTo(x + 13 * t * size, y - 132 * t * (0.6 + size * 0.4), x + 10 * t * size, y - 115 * t)
        ctx.fill()
      }
    }
  })
}

// Two pillars and a lintel over the path.
function drawGate(ctx, time, z) {
  const fog = Math.min(0.8, Math.max(0, z / 90)), u0 = EDGE + 30, u1 = EDGE + 104
  const face = blend(time.stone[0], time.leaf[1], fog), dark = blend(time.wall, time.leaf[1], fog)
  for (const side of [-1, 1]) {
    ctx.fillStyle = dark
    track.wall(ctx, side * u0, z, z + 1.6, 0, 560)
    ctx.fillStyle = face
    track.front(ctx, side * u0, side * u1, z, 0, 560)
    ctx.fillStyle = dark
    for (const h of [40, 150, 260, 370, 480]) track.front(ctx, side * u0, side * u1, z, h, h + 7)
    track.front(ctx, side * (u0 - 12), side * (u1 + 12), z, 536, 560)
    track.front(ctx, side * (u0 - 8), side * (u1 + 8), z, 0, 24)
  }
  ctx.fillStyle = face
  track.front(ctx, -u1 - 22, u1 + 22, z, 560, 650)
  ctx.fillStyle = dark
  track.front(ctx, -u1 - 22, u1 + 22, z, 560, 572)
  for (let i = -3; i <= 3; i++) track.front(ctx, i * 66 - 20, i * 66 + 20, z, 590, 630)
}

// Big leaves in the upper corners, close to the eye.
function drawLeaves(g, view, time) {
  const size = Math.min(1, view.w / 700) * 150
  for (const side of [-1, 1]) {
    const x = side < 0 ? view.left - 14 : view.right + 14
    for (let i = 0; i < 6; i++) {
      const a = 0.12 + i * 0.27, long = size * (0.75 + pick(i + 3) * 0.5)
      g.save()
      g.translate(x, view.top - 16)
      g.scale(-side, 1)
      g.rotate(a)
      g.fillStyle = i % 2 ? time.leaf[0] : blend(time.leaf[0], '#000000', 0.35)
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(long * 0.5, -long * 0.24, long, 0); g.quadraticCurveTo(long * 0.5, long * 0.24, 0, 0); g.fill()
      g.strokeStyle = 'rgba(255,255,255,0.1)'; g.lineWidth = 1.5
      g.beginPath(); g.moveTo(0, 0); g.lineTo(long * 0.92, 0); g.stroke()
      g.restore()
    }
  }
}

// Which way the next corner goes, on a board over the path.
function drawTurnSign(ctx, view, s) {
  const now = s.turnAheadZ < 6
  const text = Math.max(16, 13 * view.dot), w = text * 9.4, h = text * 4.1, x = LOGICAL_W / 2, y = view.top + 16 + h / 2
  ctx.fillStyle = now ? '#fbbf24' : 'rgba(28,18,10,0.86)'
  ctx.strokeStyle = now ? '#fff7d6' : '#c08a3e'
  ctx.lineWidth = 2.5
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 12); ctx.fill(); ctx.stroke()
  ctx.fillStyle = now ? '#3b1d05' : '#fbbf24'
  ctx.save()
  ctx.translate(x, y - h * 0.17)
  ctx.scale(s.turnDir * text / 16, text / 16)
  ctx.beginPath()
  ctx.moveTo(-34, -5); ctx.lineTo(12, -5); ctx.lineTo(12, -15); ctx.lineTo(36, 0); ctx.lineTo(12, 15); ctx.lineTo(12, 5); ctx.lineTo(-34, 5)
  ctx.fill()
  ctx.restore()
  ctx.font = `700 ${text}px Poppins, sans-serif`
  ctx.textAlign = 'center'
  ctx.fillText(now ? 'Turn now!' : `Turn in ${Math.floor(s.turnAheadZ)} m`, x, y + h * 0.37)
}

function drawObstacle(ctx, o, time) {
  const u = LANES[o.lane]
  if (o.type === 'gap') {
    // slabs that have fallen in
    ctx.fillStyle = '#07060c'
    track.strip(ctx, u - 47, u + 47, o.z - 0.7, o.z + 1.1)
    ctx.fillStyle = time.wall
    track.front(ctx, u - 46, u + 46, o.z + 1.1, -26, 0)
    ctx.fillStyle = time.stone[0]
    track.strip(ctx, u - 50, u + 50, o.z + 1.1, o.z + 1.25)
    track.strip(ctx, u - 50, u + 50, o.z - 0.85, o.z - 0.7)
    return
  }
  const { x, y, scale } = track.at(u, o.z)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(scale, scale)
  ctx.fillStyle = 'rgba(0,0,0,0.32)'
  ctx.beginPath(); ctx.ellipse(0, 1, 52, 9, 0, 0, Math.PI * 2); ctx.fill()
  if (o.type === 'vine') {
    // a branch with vines down to the shoulders
    ctx.strokeStyle = '#4a2f1c'; ctx.lineWidth = 13; ctx.lineCap = 'round'
    ctx.beginPath(); ctx.moveTo(-54, -104); ctx.quadraticCurveTo(0, -118, 54, -102); ctx.stroke()
    ctx.strokeStyle = '#7a5231'; ctx.lineWidth = 4
    ctx.beginPath(); ctx.moveTo(-52, -108); ctx.quadraticCurveTo(0, -121, 52, -106); ctx.stroke()
    for (let i = 0; i < 6; i++) {
      const vx = -45 + i * 18, end = -44 - pick(i) * 18
      ctx.strokeStyle = '#15803d'; ctx.lineWidth = 4
      ctx.beginPath(); ctx.moveTo(vx, -108); ctx.quadraticCurveTo(vx + 6, -76, vx - 2, end); ctx.stroke()
      ctx.fillStyle = i % 2 ? '#22c55e' : '#4ade80'
      ctx.beginPath()
      for (let leaf = 0; leaf < 4; leaf++) {
        const ly = -96 + leaf * (end + 96) / 3
        ctx.moveTo(vx + 9, ly); ctx.ellipse(vx + (leaf % 2 ? -4 : 6), ly, 8, 4.5, leaf % 2 ? -0.5 : 0.5, 0, Math.PI * 2)
      }
      ctx.fill()
    }
  } else {
    // a boulder
    const rock = ctx.createLinearGradient(-20, -62, 24, 4)
    rock.addColorStop(0, '#a8a29e'); rock.addColorStop(0.5, '#6b655f'); rock.addColorStop(1, '#35302c')
    ctx.fillStyle = rock
    ctx.strokeStyle = '#211d1a'
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(-45, 0); ctx.lineTo(-48, -22); ctx.lineTo(-32, -47); ctx.lineTo(-8, -60); ctx.lineTo(22, -55); ctx.lineTo(42, -34); ctx.lineTo(47, -10); ctx.lineTo(40, 0); ctx.closePath()
    ctx.fill(); ctx.stroke()
    ctx.fillStyle = 'rgba(255,255,255,0.16)'
    ctx.beginPath(); ctx.moveTo(-32, -47); ctx.lineTo(-8, -60); ctx.lineTo(4, -40); ctx.lineTo(-18, -30); ctx.fill()
    ctx.fillStyle = '#3f7d3b'
    ctx.beginPath(); ctx.ellipse(16, -54, 20, 5.5, 0.1, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
}

function drawGem(ctx, g) {
  const { x, y, scale } = track.at(LANES[g.lane], g.z, 45)
  drawGlow(ctx, x, y, 60 * scale, '232, 121, 249', 0.7)
  ctx.save()
  ctx.translate(x, y)
  const size = 19 * scale
  ctx.fillStyle = '#c026d3'
  ctx.strokeStyle = '#701a75'
  ctx.lineWidth = 2 * scale
  ctx.beginPath()
  ctx.moveTo(0, -size)
  ctx.lineTo(size, 0)
  ctx.lineTo(0, size)
  ctx.lineTo(-size, 0)
  ctx.closePath()
  ctx.fill(); ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,0.5)'
  ctx.beginPath()
  ctx.moveTo(0, -size)
  ctx.lineTo(size * 0.5, -size * 0.3)
  ctx.lineTo(0, -size * 0.2)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function drawRunner(ctx, s) {
  const { x } = track.at(LANES[0] + (LANES[2] - LANES[0]) * (s.laneT / 2), 0)
  const groundY = LOGICAL_H - 110
  const y = groundY - s.jumpH * 80

  ctx.save()
  ctx.translate(x, y)
  // shadow
  ctx.globalAlpha = Math.max(0.15, 0.4 - s.jumpH * 0.2)
  ctx.fillStyle = '#000'
  ctx.beginPath(); ctx.ellipse(0, 22, 22, 6, 0, 0, Math.PI * 2); ctx.fill()
  ctx.globalAlpha = 1

  if (s.slide > 0) drawSlide(ctx)
  else if (s.jumpH > 0.1) drawJump(ctx)
  else drawRun(ctx, s.runFrame)
  ctx.restore()
}

function drawRun(ctx, frame) {
  // Explorer with hat + backpack, seen from behind
  ctx.fillStyle = '#84cc16'   // shirt
  ctx.strokeStyle = '#365314'
  ctx.lineWidth = 2
  roundRect(ctx, -10, -34, 20, 26, 4); ctx.fill(); ctx.stroke()

  // Backpack
  ctx.fillStyle = '#7c2d12'
  roundRect(ctx, -8, -30, 16, 18, 3); ctx.fill(); ctx.stroke()

  // Head
  ctx.fillStyle = '#fbcfa1'
  ctx.strokeStyle = '#7c2d12'
  ctx.beginPath(); ctx.arc(0, -44, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke()

  // Fedora
  ctx.fillStyle = '#78350f'
  ctx.strokeStyle = '#3f1d0a'
  ctx.beginPath()
  ctx.ellipse(0, -50, 14, 4, 0, 0, Math.PI * 2)
  ctx.fill(); ctx.stroke()
  ctx.beginPath()
  ctx.arc(0, -52, 8, Math.PI, 0)
  ctx.lineTo(-8, -52); ctx.closePath()
  ctx.fill(); ctx.stroke()

  // Legs
  ctx.fillStyle = '#1f2937'
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 1.5
  const legRot = frame === 0 ? -0.35 : frame === 1 ? 0 : 0.35
  ctx.save(); ctx.translate(-4, -6); ctx.rotate(legRot)
  roundRect(ctx, -3, 0, 6, 18, 2); ctx.fill(); ctx.stroke()
  ctx.restore()
  ctx.save(); ctx.translate(4, -6); ctx.rotate(-legRot)
  roundRect(ctx, -3, 0, 6, 18, 2); ctx.fill(); ctx.stroke()
  ctx.restore()

  // Arms
  ctx.fillStyle = '#fbcfa1'
  ctx.strokeStyle = '#7c2d12'
  const armSwing = frame === 0 ? 0.4 : frame === 1 ? 0 : -0.4
  ctx.save(); ctx.translate(-10, -28); ctx.rotate(armSwing)
  roundRect(ctx, -3, 0, 6, 16, 2); ctx.fill(); ctx.stroke()
  ctx.restore()
  ctx.save(); ctx.translate(10, -28); ctx.rotate(-armSwing)
  roundRect(ctx, -3, 0, 6, 16, 2); ctx.fill(); ctx.stroke()
  ctx.restore()
}

function drawJump(ctx) {
  ctx.fillStyle = '#84cc16'
  ctx.strokeStyle = '#365314'
  ctx.lineWidth = 2
  roundRect(ctx, -10, -30, 20, 22, 4); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#fbcfa1'
  ctx.strokeStyle = '#7c2d12'
  ctx.beginPath(); ctx.arc(0, -40, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#78350f'
  ctx.beginPath(); ctx.arc(0, -48, 10, Math.PI, 0); ctx.lineTo(-10, -48); ctx.closePath(); ctx.fill()
  ctx.fillStyle = '#7c2d12'
  roundRect(ctx, -8, -27, 16, 16, 3); ctx.fill(); ctx.stroke()

  ctx.fillStyle = '#1f2937'
  roundRect(ctx, -8, -10, 6, 14, 2); ctx.fill(); ctx.stroke()
  roundRect(ctx, 2, -10, 6, 14, 2); ctx.fill(); ctx.stroke()

  ctx.fillStyle = '#fbcfa1'
  ctx.save(); ctx.translate(-10, -26); ctx.rotate(-0.9)
  roundRect(ctx, -3, 0, 6, 16, 2); ctx.fill(); ctx.stroke()
  ctx.restore()
  ctx.save(); ctx.translate(10, -26); ctx.rotate(0.9)
  roundRect(ctx, -3, 0, 6, 16, 2); ctx.fill(); ctx.stroke()
  ctx.restore()
}

function drawSlide(ctx) {
  ctx.save()
  ctx.translate(0, 8); ctx.rotate(-0.2)
  ctx.fillStyle = '#84cc16'
  ctx.strokeStyle = '#365314'
  ctx.lineWidth = 2
  roundRect(ctx, -22, -14, 44, 14, 6); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#fbcfa1'
  ctx.strokeStyle = '#7c2d12'
  ctx.beginPath(); ctx.arc(-24, -8, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#78350f'
  ctx.beginPath(); ctx.arc(-24, -12, 8, Math.PI, 0); ctx.lineTo(-32, -12); ctx.closePath(); ctx.fill()
  ctx.fillStyle = '#fff'
  ctx.beginPath(); ctx.arc(-26, -9, 1.4, 0, Math.PI * 2); ctx.fill()

  ctx.strokeStyle = 'rgba(255,255,255,0.4)'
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
