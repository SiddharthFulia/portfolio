// IcyTower — climb-the-tower runner.
//
// The character wall-jumps between the left and right icy walls. Chain
// wall-touches in a short window to build a combo. Screen scrolls up
// with a floor-of-fire that speeds up over time — miss a jump and the
// fire eats you. Blocks are colour-coded by tier so you can tell how
// high you climbed: cyan → violet → magenta → orange → gold.
//
// Character sprite: chunky pixel-art shape rendered from primitives.
// Directional facing based on last jump direction, plus a squish on
// landing / stretch during airtime. Combo counter floats over head.
//
// Procedural seed via mulberry32. Best score (highest floor) stored
// under `arcade.icy.best`.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import GameOverlay from '../../components/arcade/GameOverlay'
import GameShell from '../../components/arcade/GameShell'
import StartHint from '../../components/arcade/StartHint'
import { savedCustom, savedDifficulty } from '../../components/arcade/savedMode'
import { drawGlow, pick, wrap } from '../../components/arcade/scenery'
import { getSfx } from '../../components/arcade/sfx'
import stageCanvas, { fillStage, shadeSides } from '../../components/arcade/stageCanvas'

const BEST_KEY = 'arcade.icy.best'

const RULES = [
  { heading: 'Goal', body: 'Climb the tower as high as you can by wall-jumping between the two icy walls. Your score is the highest floor reached; the fire crawling up from below ends the run if it catches you.' },
  { heading: 'Controls', body: '← → / A D — steer.\n↑ / W / Space / tap — jump when touching a wall.\nP pauses; R restarts. On touch screens, hold the left or right side to move and tap the top third to jump.' },
  { heading: 'Wall-jumping', body: 'Every wall touch registers as a kick — a horizontal shove away from the wall plus vertical lift. Alternating walls (left → right → left …) inside 1.2 s (1.5 on Easy, 1.1 on Hard) builds combo. The same wall twice in a row only gives a small hop. Missing the timing resets combo to 0.' },
  { heading: 'Combos', body: 'Every alternating kick in a row lifts you higher, up to 40% at a 5-combo. That is the fastest way up. Landing on a block ends the chain.' },
  { heading: 'Rising fire', body: 'The fire rises at 30 px/s (20 on Easy, 45 on Hard) and speeds up by about 1.2 px/s with every floor you climb. You can outrun it by chaining wall-kicks — a slow, careful climb will always lose.' },
  { heading: 'Tiers', body: 'The blocks change colour as you climb: cyan → violet → magenta → orange → gold.' },
  { heading: 'Difficulty', body: 'Easy = slow fire, strong wall kicks, a 1.5 s combo window and a high jump. Hard = fast fire, weak wall kicks, a 1.1 s combo window and a lower jump. Custom sets fire speed, wall-kick strength, jump power and combo window.' },
]

const DIFFICULTIES = {
  Easy:   { scrollBase: 20, wallKick: 300, jump: -750, comboTimeout: 1.5 },
  Medium: { scrollBase: 30, wallKick: 260, jump: -680, comboTimeout: 1.2 },
  Hard:   { scrollBase: 45, wallKick: 210, jump: -620, comboTimeout: 1.1 },
}

const CUSTOM_SCHEMA = {
  scrollBase:   { label: 'Scroll speed', min: 15, max: 80,  step: 1,  default: 30 },
  wallKick:     { label: 'Wall-kick strength', min: 150, max: 400, step: 10, default: 260 },
  jump:         { label: 'Jump power',   min: -800, max: -500, step: 10, default: -680 },
  comboTimeout: { label: 'Combo window (s)', min: 0.5, max: 2.0, step: 0.1, default: 1.2 },
}
const mulberry32 = (a) => () => {
  a |= 0; a = (a + 0x6D2B79F5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const LOGICAL_W = 400
const LOGICAL_H = 640
const WALL_W = 30
const GRAV = 1200
const RUN_SPEED = 320
const FIRE_LAG = 100 // the fire trails the bottom edge by this much at most

const readBest = () => { try { return parseInt(localStorage.getItem(BEST_KEY) || '0', 10) || 0 } catch { return 0 } }
const writeBest = (v) => { try { localStorage.setItem(BEST_KEY, String(v)) } catch {} }

// Block tint by floor height. Sparse platforms in the middle come from
// these tiers. Every 40 floors we shift into the next hue.
const tierColor = (floor) => {
  const t = Math.floor(floor / 40) % 5
  return ['#38bdf8', '#a78bfa', '#f472b6', '#fb923c', '#fbbf24'][t]
}

export default function IcyTower() {
  const canvasRef = useRef(null)
  const stateRef = useRef(null)
  const rafRef = useRef(0)
  const keysRef = useRef({ left: false, right: false, up: false })
  const sfx = useMemo(() => getSfx(), [])

  const [score, setScore] = useState(0)
  const [combo, setCombo] = useState(0)
  const [best, setBest] = useState(readBest())
  const [status, setStatus] = useState('ready')
  const [soundOn, setSoundOn] = useState(true)
  const [gameOver, setGameOver] = useState(null)
  const [difficulty, setDifficulty] = useState(() => savedDifficulty('icy-tower'))
  const [customValues, setCustomValues] = useState(() => savedCustom('icy-tower', CUSTOM_SCHEMA))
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
    const blocks = []
    // Sparse middle platforms — 1 in every ~3 floor bands.
    let y = LOGICAL_H - 60
    blocks.push({ x: WALL_W, y, w: LOGICAL_W - 2 * WALL_W, h: 12 }) // ground floor
    y -= 90
    for (let i = 1; i < 40; i++) {
      if (rand() < 0.55) {
        const wide = 60 + rand() * 90
        const x = 40 + rand() * (LOGICAL_W - 80 - wide)
        blocks.push({ x, y, w: wide, h: 12 })
      }
      y -= 90
    }
    stateRef.current = {
      rand, seed,
      player: { x: LOGICAL_W / 2, y: LOGICAL_H - 60, vx: 0, vy: 0, dir: 1, onGround: true, squash: 1, stretch: 1, lastWall: 0 },
      blocks,
      fireY: LOGICAL_H + FIRE_LAG, // screen Y the fire has climbed to
      camY: 0,                     // total world scroll up
      lastBlockY: y,
      floor: 0,
      score: 0,
      combo: 0,
      comboT: 0,                   // seconds since last wall-jump
      shake: 0,
      splat: null,
      alive: true,
      scrollSpeed: 30,             // px / s (base). Ramps up with score.
      particles: [],
      floaters: [],                // combo popups
    }
    setCombo(0)
  }, [])

  useEffect(() => { initWorld() }, [initWorld])

  const reset = useCallback(() => {
    initWorld()
    setScore(0)
    setCombo(0)
    setGameOver(null)
    setStatus('ready')
  }, [initWorld])

  useEffect(() => {
    const set = (e, down) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { keysRef.current.left = down; e.preventDefault() }
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') { keysRef.current.right = down; e.preventDefault() }
      else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault()
        keysRef.current.up = down
        if (down) setStatus((p) => p === 'ready' ? 'playing' : p)
      }
    }
    const dn = (e) => set(e, true)
    const up = (e) => set(e, false)
    window.addEventListener('keydown', dn)
    window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', dn); window.removeEventListener('keyup', up) }
  }, [])

  // Touch — left half moves left, right half moves right, tap top for jump.
  useEffect(() => {
    const c = canvasRef.current
    if (!c) return
    const held = new Map() // per finger: one can steer while another jumps
    const sync = () => { for (const k of ['left', 'right', 'up']) keysRef.current[k] = [...held.values()].includes(k) }
    const onDown = (e) => {
      const rect = c.getBoundingClientRect()
      const x = (e.clientX - rect.left) / rect.width
      const y = (e.clientY - rect.top) / rect.height
      held.set(e.pointerId, y < 0.35 ? 'up' : x < 0.5 ? 'left' : 'right')
      sync()
      setStatus((p) => p === 'ready' ? 'playing' : p)
    }
    const onUp = (e) => { held.delete(e.pointerId); sync() }
    c.addEventListener('pointerdown', onDown)
    c.addEventListener('pointerup', onUp)
    c.addEventListener('pointerleave', onUp)
    return () => { c.removeEventListener('pointerdown', onDown); c.removeEventListener('pointerup', onUp); c.removeEventListener('pointerleave', onUp) }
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
      else if (s.shake) s.shake = Math.max(0, s.shake - dt * 6)
      paint()
      rafRef.current = requestAnimationFrame(step)
    }
    rafRef.current = requestAnimationFrame(step)
    return () => { cancelAnimationFrame(rafRef.current); view.stop() }
  }, [status])

  const update = useCallback((s, dt) => {
    const p = s.player
    const kb = keysRef.current
    // Horizontal input — capped so it feels tight.
    const horiz = (kb.left ? -1 : 0) + (kb.right ? 1 : 0)
    // Eased, so the sideways shove of a wall kick is felt before you steer.
    p.vx += (horiz * RUN_SPEED - p.vx) * Math.min(1, dt * 8)

    p.vy = Math.min(1400, p.vy + GRAV * dt)
    p.x += p.vx * dt
    p.y += p.vy * dt

    // Wall bounce — kick off when hitting a wall AND holding jump / up.
    let hitWall = 0
    if (p.x - 14 <= WALL_W) {
      p.x = WALL_W + 14
      hitWall = -1
    } else if (p.x + 14 >= LOGICAL_W - WALL_W) {
      p.x = LOGICAL_W - WALL_W - 14
      hitWall = 1
    }
    if (hitWall && (kb.up || p.vy > 60)) {
      // wall-jump: kick off horizontally + upward burst
      p.vx = -hitWall * cfgRef.current.wallKick
      p.dir = -hitWall
      p.squash = 0.55
      // combo — chain if within 1.2s AND on the OPPOSITE wall
      if (p.lastWall === -hitWall && s.comboT < cfgRef.current.comboTimeout) {
        s.combo += 1
      } else {
        s.combo = 1
      }
      // Alternating walls lifts more with every kick; the same wall twice in
      // a row is only a hop (holding one side used to climb forever).
      p.vy = cfgRef.current.jump * (p.lastWall === hitWall ? 0.35 : 1 + Math.min(5, s.combo) * 0.08)
      s.comboT = 0
      p.lastWall = hitWall
      setCombo(s.combo)
      if (s.combo > 3) s.floaters.push({ x: p.x, y: p.y - 20, t: 0, text: `x${s.combo}!` })
      sfx.jump()
    }

    // Block landing — only when falling.
    if (p.vy > 0) {
      for (const b of s.blocks) {
        if (p.x > b.x - 12 && p.x < b.x + b.w + 12 && p.y > b.y - 4 && p.y < b.y + b.h + 4) {
          if (p.y - p.vy * dt <= b.y) {
            if (p.vy > 60) p.squash = 0.6
            p.y = b.y
            p.vy = 0
            p.onGround = true
            p.lastWall = 0
            // Jump on landing if holding up
            if (kb.up) {
              p.vy = cfgRef.current.jump * 0.9
              sfx.pop()
            }
          }
        }
      }
    }
    // Ground jump
    if (p.onGround && kb.up && p.vy >= 0) {
      p.vy = cfgRef.current.jump
      p.onGround = false
      sfx.jump()
    }
    if (p.vy < 0) p.onGround = false

    if (horiz > 0) p.dir = 1
    else if (horiz < 0) p.dir = -1
    p.squash = Math.min(1, p.squash + dt * 5)

    // Scroll camera so player stays around 45% of view
    const scrollTarget = LOGICAL_H * 0.45
    let scrollDelta = 0
    if (p.y < scrollTarget) {
      scrollDelta = scrollTarget - p.y
      p.y = scrollTarget
    }

    if (scrollDelta > 0) {
      s.camY += scrollDelta
      for (const b of s.blocks) b.y += scrollDelta
      for (const q of s.particles) q.y += scrollDelta
      for (const fl of s.floaters) fl.y += scrollDelta
      s.lastBlockY += scrollDelta
    }
    // The fire climbs at its own pace; your climb pushes it back down, but
    // never further than FIRE_LAG below the screen.
    s.fireY = Math.min(LOGICAL_H + FIRE_LAG, s.fireY + scrollDelta - s.scrollSpeed * dt)

    // Increase difficulty
    s.floor = Math.floor(s.camY / 90)
    if (s.floor > s.score) { s.score = s.floor; setScore(s.floor) }
    s.scrollSpeed = cfgRef.current.scrollBase + Math.min(140, s.floor * 1.2)

    // Fire death
    if (p.y > s.fireY) onDeath(s)

    // Spawn new blocks upward
    while (s.lastBlockY > -80) {
      s.lastBlockY -= 90
      if (s.rand() < 0.6) {
        const wide = 55 + s.rand() * 100
        const x = 40 + s.rand() * (LOGICAL_W - 80 - wide)
        s.blocks.push({ x, y: s.lastBlockY, w: wide, h: 12 })
      }
    }
    // Cull below screen
    s.blocks = s.blocks.filter((b) => b.y < LOGICAL_H + 40)

    // Combo decay
    s.comboT += dt
    if (s.comboT > cfgRef.current.comboTimeout && s.combo > 0) { s.combo = 0; setCombo(0) }

    // Floaters
    for (const fl of s.floaters) { fl.t += dt; fl.y -= 30 * dt }
    s.floaters = s.floaters.filter((fl) => fl.t < 1.2)

    // Frost particles from wall (ambient)
    if (Math.random() < 0.6) {
      const side = Math.random() < 0.5 ? WALL_W : LOGICAL_W - WALL_W
      s.particles.push({ x: side + (Math.random() - 0.5) * 4, y: Math.random() * LOGICAL_H, vx: (Math.random() - 0.5) * 20, vy: 30 + Math.random() * 40, t: 0, r: 1 + Math.random() * 1.5, c: 'rgba(255,255,255,0.7)' })
    }
    for (const q of s.particles) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt }
    s.particles = s.particles.filter((q) => q.t < 2 && q.y < LOGICAL_H + 10)

    s.shake = Math.max(0, s.shake - dt * 5)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sfx])

  const onDeath = (s) => {
    if (!s.alive) return
    s.alive = false
    s.shake = 3
    sfx.death()
    s.splat = Array.from({ length: 20 }, () => ({ x: s.player.x, y: s.player.y, vx: (Math.random() - 0.5) * 260, vy: -Math.random() * 260, r: 3 + Math.random() * 3, c: ['#f97316', '#fbbf24', '#fff'][(Math.random() * 3) | 0], t: 0 }))
    const final = s.score
    setStatus('over')
    setGameOver({ score: final, combo: s.combo })
    setBest((prev) => { if (final > prev) { writeBest(final); return final } return prev })
  }

  const overlay = status === 'over' && gameOver ? (
    <GameOverlay title="Toasted" stats={[['Floor', gameOver.score.toLocaleString()], ['Best floor', best.toLocaleString()]]} action="Climb again" onAction={reset} />
  ) : null

  return (
    <GameShell
      title="Icy Tower"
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
      extraStats={combo > 1 ? (
        <div className="flex flex-col items-start">
          <span className="text-[10px] uppercase tracking-widest text-ink-1/40">Combo</span>
          <span className="text-xl font-bold text-fuchsia-300 tabular-nums">x{combo}</span>
        </div>
      ) : null}
      controls={[
        { key: '←/→', label: 'Move' },
        { key: 'Space / ↑', label: 'Jump / wall-jump' },
        { key: 'Tap L/R', label: 'Move' },
        { key: 'Tap top', label: 'Jump' },
        { key: 'P', label: 'Pause' },
        { key: 'R', label: 'Restart' },
      ]}
    >
      <canvas ref={canvasRef} style={fillStage} />
      {status === 'ready' && <StartHint title="Wall-jump to climb" text="Jump from wall to wall for combos. The fire is right behind you." tap="Tap the top to jump, a side to move" keys="Press Space to jump" />}
    </GameShell>
  )
}

// ── Draw ──
function draw(ctx, view, s, reduced) {
  ctx.save()
  const amp = reduced ? 0 : Math.min(6, s.shake * 2)
  const ox = amp * (Math.random() * 2 - 1), oy = amp * (Math.random() * 2 - 1)
  ctx.translate(ox, oy)
  drawTower(ctx, view, s.camY)

  // Frost particles
  for (const q of s.particles) {
    ctx.globalAlpha = Math.max(0, 1 - q.t / 2)
    ctx.fillStyle = q.c
    ctx.beginPath(); ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2); ctx.fill()
  }
  ctx.globalAlpha = 1

  // Middle blocks — tinted by tier
  for (const b of s.blocks) {
    drawBlock(ctx, b, tierColor(Math.max(0, Math.floor((s.camY + (LOGICAL_H - b.y)) / 90) - 1)))
  }

  // Player
  drawPlayer(ctx, s.player)

  drawWalls(ctx, view, s.camY)
  drawFire(ctx, view, s.fireY, reduced ? 0 : performance.now() / 1000)
  shadeSides(ctx, view, LOGICAL_W, '7, 8, 28')

  // Death particles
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
    const a = Math.max(0, 1 - fl.t / 1.2)
    ctx.globalAlpha = a
    ctx.font = '800 26px Poppins, sans-serif'
    ctx.fillStyle = '#f472b6'
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'
    ctx.lineWidth = 3
    const x = Math.max(74, Math.min(LOGICAL_W - 74, fl.x)) // clear of the walls
    ctx.strokeText(fl.text, x, fl.y)
    ctx.fillText(fl.text, x, fl.y)
  }
  ctx.globalAlpha = 1

  // HUD floor
  ctx.textAlign = 'left'
  ctx.font = `700 ${Math.max(18, 13 * view.dot)}px Poppins, sans-serif`
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'
  ctx.lineWidth = 3
  ctx.strokeText(`Floor ${s.floor}`, 44, 34)
  ctx.fillText(`Floor ${s.floor}`, 44, 34)

  ctx.restore()
}

// The inside of the tower: stone, and arched windows that let the night in.
// It passes at half the speed of the blocks, which puts it behind them.
function drawTower(ctx, view, camY) {
  const back = ctx.createLinearGradient(0, view.top, 0, view.bottom)
  back.addColorStop(0, '#1b2f63'); back.addColorStop(1, '#241447')
  ctx.fillStyle = back
  ctx.fillRect(view.left - 10, view.top - 10, view.w + 20, view.h + 20)
  const y = camY * 0.5
  ctx.save()
  ctx.translate(0, y)
  ctx.fillStyle = view.tile('bricks', 96, 64, (g) => {
    for (const [bx, by] of [[0, 0], [48, 0], [-24, 32], [24, 32], [72, 32]]) {
      g.fillStyle = 'rgba(150,190,255,0.07)'
      g.beginPath(); g.roundRect(bx + 1.5, by + 1.5, 45, 29, 4); g.fill()
      g.fillStyle = 'rgba(190,220,255,0.1)'
      g.fillRect(bx + 4, by + 2, 40, 1.5)
      g.fillStyle = 'rgba(2,6,23,0.35)'
      g.fillRect(bx + 3, by + 29, 42, 1.5)
    }
  })
  ctx.fillRect(view.left - 10, view.top - 10 - y, view.w + 20, view.h + 20)
  ctx.restore()

  const every = 330
  for (let i = Math.floor((view.top - y) / every) - 1; i * every + y < view.bottom; i++) {
    const wx = i % 2 ? 122 : 278, wy = i * every + y + 60
    drawGlow(ctx, wx, wy + 60, 150, '125, 190, 255', 0.26)
    ctx.beginPath()
    ctx.moveTo(wx - 34, wy + 120); ctx.lineTo(wx - 34, wy + 34); ctx.arc(wx, wy + 34, 34, Math.PI, 0); ctx.lineTo(wx + 34, wy + 120); ctx.closePath()
    const night = ctx.createLinearGradient(0, wy, 0, wy + 120)
    night.addColorStop(0, '#0c1838'); night.addColorStop(1, '#3b6ea8')
    ctx.fillStyle = night; ctx.fill()
    ctx.fillStyle = 'rgba(255,255,255,0.85)'
    for (let n = 0; n < 9; n++) ctx.fillRect(wx - 26 + pick(n + i * 9) * 52, wy + 14 + pick(n + i * 9 + 50) * 80, 1.6, 1.6)
    ctx.strokeStyle = '#6f8fc4'; ctx.lineWidth = 5; ctx.stroke()
    ctx.lineWidth = 2.5
    ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx, wy + 120); ctx.moveTo(wx - 34, wy + 62); ctx.lineTo(wx + 34, wy + 62); ctx.stroke()
    ctx.fillStyle = '#eaf4ff'
    ctx.beginPath(); ctx.roundRect(wx - 42, wy + 114, 84, 9, 4.5); ctx.fill()
  }
}

// The two walls of ice, and the stone they stand in.
function drawWalls(ctx, view, camY) {
  const y = wrap(camY, 128)
  ctx.save()
  ctx.translate(0, y)
  if (view.left < 0) {
    ctx.fillStyle = view.tile('stone', 128, 128, (g) => {
      g.fillStyle = '#22305c'; g.fillRect(0, 0, 128, 128)
      for (const [bx, by] of [[0, 0], [64, 0], [-32, 64], [32, 64], [96, 64]]) {
        const s = g.createLinearGradient(0, by, 0, by + 64)
        s.addColorStop(0, '#4a639f'); s.addColorStop(1, '#2b3d70')
        g.fillStyle = s
        g.beginPath(); g.roundRect(bx + 2, by + 2, 60, 60, 7); g.fill()
        g.fillStyle = 'rgba(225,240,255,0.5)'
        g.beginPath(); g.roundRect(bx + 6, by + 3, 52, 5, 2.5); g.fill()
      }
    })
    ctx.fillRect(view.left - 10, view.top - y - 10, -view.left + 10, view.h + 20)
    ctx.fillRect(LOGICAL_W, view.top - y - 10, view.right - LOGICAL_W + 10, view.h + 20)
  }
  for (const side of [0, 1]) {
    ctx.save()
    if (side) { ctx.translate(LOGICAL_W, 0); ctx.scale(-1, 1) }
    ctx.fillStyle = view.tile('ice', WALL_W, 128, (g) => {
      const ice = g.createLinearGradient(0, 0, WALL_W, 0)
      ice.addColorStop(0, '#2563a8'); ice.addColorStop(0.55, '#7cc4f8'); ice.addColorStop(0.85, '#d9f1ff'); ice.addColorStop(1, '#8fd0fb')
      g.fillStyle = ice; g.fillRect(0, 0, WALL_W, 128)
      g.fillStyle = 'rgba(15,50,110,0.35)'
      g.fillRect(0, 0, WALL_W, 2); g.fillRect(0, 64, WALL_W, 2)
      g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1.5
      g.beginPath()
      g.moveTo(5, 22); g.lineTo(14, 12); g.lineTo(18, 17)
      g.moveTo(8, 98); g.lineTo(18, 84); g.moveTo(14, 104); g.lineTo(21, 94)
      g.stroke()
    })
    ctx.fillRect(0, view.top - y - 10, WALL_W, view.h + 20)
    ctx.restore()
  }
  ctx.restore()
}

// A slab of ice with snow on it.
function drawBlock(ctx, b, colour) {
  ctx.fillStyle = colour
  ctx.beginPath()
  for (let x = b.x + 12, n = 0; x < b.x + b.w - 8; x += 19, n++) { // icicles
    const long = 5 + pick(Math.round(b.w * 7) + n) * 9
    ctx.moveTo(x - 4, b.y + b.h - 1); ctx.lineTo(x, b.y + b.h + long); ctx.lineTo(x + 4, b.y + b.h - 1)
  }
  ctx.globalAlpha = 0.75
  ctx.fill()
  ctx.globalAlpha = 1
  ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 5); ctx.fill()
  ctx.fillStyle = 'rgba(8,15,45,0.32)'
  ctx.beginPath(); ctx.roundRect(b.x, b.y + b.h - 5, b.w, 5, [0, 0, 5, 5]); ctx.fill()
  ctx.fillStyle = '#f4faff'
  ctx.beginPath(); ctx.roundRect(b.x - 2, b.y - 3, b.w + 4, 6.5, 3.2); ctx.fill()
}

function drawPlayer(ctx, p) {
  ctx.save()
  ctx.translate(p.x, p.y) // the feet: p.y is the top of the block it stands on
  ctx.scale(p.dir * p.squash, 2 - p.squash)
  ctx.translate(0, -21)

  // Pixel-art rectangle body
  const bodyG = ctx.createLinearGradient(0, -18, 0, 12)
  bodyG.addColorStop(0, '#fde68a')
  bodyG.addColorStop(1, '#f59e0b')
  ctx.fillStyle = bodyG
  ctx.strokeStyle = '#78350f'
  ctx.lineWidth = 2
  roundRect(ctx, -10, -18, 20, 30, 4)
  ctx.fill(); ctx.stroke()

  // Cap
  ctx.fillStyle = '#dc2626'
  ctx.strokeStyle = '#7f1d1d'
  roundRect(ctx, -11, -24, 22, 8, 3)
  ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#fff'
  ctx.beginPath(); ctx.arc(8, -20, 3, 0, Math.PI * 2); ctx.fill()

  // Eyes
  ctx.fillStyle = '#fff'
  ctx.strokeStyle = '#0f172a'
  ctx.lineWidth = 1
  ctx.beginPath(); ctx.arc(-2, -10, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.beginPath(); ctx.arc(6, -10, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#0f172a'
  ctx.beginPath(); ctx.arc(-1, -10, 1.2, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.arc(7, -10, 1.2, 0, Math.PI * 2); ctx.fill()
  // Mouth
  ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.5
  ctx.beginPath(); ctx.moveTo(-2, -3); ctx.lineTo(6, -3); ctx.stroke()

  // Legs
  ctx.fillStyle = '#1e40af'
  ctx.fillRect(-8, 12, 6, 8)
  ctx.fillRect(2, 12, 6, 8)
  ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1
  ctx.strokeRect(-8, 12, 6, 8)
  ctx.strokeRect(2, 12, 6, 8)

  // Arms
  ctx.fillStyle = '#fde68a'
  ctx.strokeStyle = '#78350f'
  ctx.lineWidth = 1
  ctx.fillRect(-14, -12, 4, 10)
  ctx.fillRect(10, -12, 4, 10)
  ctx.strokeRect(-14, -12, 4, 10)
  ctx.strokeRect(10, -12, 4, 10)

  ctx.restore()
}

// Fire from fireY down: its light first, then three rows of flames.
function drawFire(ctx, view, fireY, time) {
  const y = Math.max(view.top - 20, fireY)
  if (y - 160 > view.bottom) return
  const light = ctx.createLinearGradient(0, y - 160, 0, y)
  light.addColorStop(0, 'rgba(249,115,22,0)'); light.addColorStop(1, 'rgba(249,115,22,0.4)')
  ctx.fillStyle = light
  ctx.fillRect(view.left - 10, y - 160, view.w + 20, 160)
  const foot = Math.max(view.bottom, y) + 10
  for (const [colour, high, wide, pace] of [['#b91c1c', 40, 46, 1.4], ['#f97316', 27, 34, 2.1], ['#fcd34d', 13, 24, 3]]) {
    ctx.fillStyle = colour
    ctx.beginPath()
    ctx.moveTo(view.left - 10, foot)
    const top = y + 24 - high * 0.6
    for (let i = Math.floor((view.left - 10) / wide); i * wide < view.right + 10; i++) {
      const x = i * wide, lick = high * (0.65 + 0.35 * Math.sin(time * pace * 2 + i * 2.4))
      ctx.lineTo(x, top)
      ctx.quadraticCurveTo(x + wide * 0.3, top - lick * 0.35, x + wide * (0.5 + 0.14 * Math.sin(time * pace + i)), top - lick)
      ctx.quadraticCurveTo(x + wide * 0.75, top - lick * 0.35, x + wide, top)
    }
    ctx.lineTo(view.right + 10, foot)
    ctx.fill()
  }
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
