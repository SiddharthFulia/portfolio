// The board of Flappy: hands, loop, picture and sound around the rules.
//
//   const board = makeBoard(canvas, host)
//   host.current = { cfg, onMode, onScore, onEnd }
//   board.begin()  a new round · board.toggle()  pause, go on
//
// modes: ready (it sits on its post), playing, falling, paused, over
import { glow, say, stamps, textSize } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { pick } from '../../../components/arcade/scenery'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { drawBird, makeBird, makeFeathers } from './bird.js'
import { FRONT, HOURS, drawLeaf, drawRing, hourOf, makeLake } from './lake.js'
import { drawGate, drawPost } from './lanterns.js'
import { BIRD, GATE_W, GOAL, MEDALS, W, WATER, flap, newRun, step } from './rules.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const FIRST = 20, AGAIN = 17 // frames a key is held before the wings beat on, and between two beats

export default function makeBoard(canvas, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel(), stamp = stamps(), feathers = makeFeathers()
  const view = stageCanvas(canvas, W, 640, { box: [36, 0, 444, 604], up: 0, redraw: () => draw() })
  const lake = makeLake(view, canvas)
  let s, bird, mode = 'ready', now = 0, raf = 0, last = 0
  let hour = 0, next = 0, turn = 0  // the hour it is, the one that comes, and how far that has come
  let wait = 30, pop = 0, medal = null, rings = [], bursts = [], fall = null, held = null

  const setMode = (m) => { if (m !== mode) { mode = m; host.current.onMode(m) } }
  const ahead = () => view.right - W
  const begin = () => {
    s = newRun(host.current.cfg, (Math.random() * 0xffffffff) >>> 0)
    bird = makeBird()
    feel.clear(); feathers.clear()
    hour = next = turn = pop = 0
    medal = fall = held = null
    rings = []; bursts = []
    setMode('ready')
    host.current.onScore(0)
  }

  /* ── What happened: seen and heard ───────────────── */
  const ring = (x, y, r = 34, life = 46) => { if (rings.length < 24) rings.push({ x, y, r, life, t: 0 }) }
  const beat = () => {
    flap(s)
    bird.flap()
    sfx.noise({ dur: 0.09, gain: 0.09, filterFreq: 900, sweep: -620, filter: 'bandpass', filterQ: 0.8 })
    sfx.beep({ freq: 330, type: 'sine', dur: 0.08, gain: 0.05, sweep: 130 })
    feel.sparks(BIRD.x - 8, s.y + 16, { color: '#ffffff', n: 3, speed: 1.6, size: 2, dir: Math.PI * 0.62, wide: 0.9, life: 14, fall: 0 })
    if (s.y > WATER - 92) ring(BIRD.x - 6, FRONT + 8, 26, 34)
  }
  const splash = () => {
    sfx.noise({ dur: 0.34, gain: 0.16, filterFreq: 1700, sweep: -1350 })
    sfx.beep({ freq: 190, type: 'sine', dur: 0.22, gain: 0.12, sweep: -120 })
    sfx.beep({ freq: 520, type: 'sine', dur: 0.09, gain: 0.05, sweep: 380, delay: 0.24 })
    ring(fall.x, FRONT + 4, 78, 70); ring(fall.x, FRONT + 4, 48, 56)
    feel.sparks(fall.x, WATER, { color: ['#ffffff', '#cfeaf2', HOURS[hour].water[0]], n: 26, speed: 6.2, size: 3.4, dir: -Math.PI / 2, wide: 1.7, fall: 0.24, life: 46 })
    feel.knock(1.4)
  }
  const tell = (what, a, gate) => {
    if (what === 'pass') {
      const x = a.at - s.far
      pop = 1
      bird.glad = 16
      sfx.climb((s.score - 1) % 10)
      sfx.noise({ dur: 0.22, gain: 0.03, filterFreq: 500, sweep: 1400 })
      feel.ring(x + GATE_W / 2, a.top - 20, { color: '#ffd98a', r: 60, life: 26 }); feel.ring(x + GATE_W / 2, a.low + 20, { color: '#ffd98a', r: 60, life: 26 })
      if (a.near < 7) { feathers.add(BIRD.x - 10, s.y + (a.near === s.y - BIRD.r - a.top ? -14 : 14), 2, 0.6); feel.say(BIRD.x + 4, s.y - 34, 'Close', { color: '#ffe0a3', size: 17 }) }
      const won = MEDALS.find((m) => m.at === s.score)
      if (won) {
        medal = { ...won, t: 0 }
        bird.glad = 60
        sfx.win()
        if (s.score === GOAL) sfx.level()
        for (let i = 0; i < (s.score === GOAL ? 12 : 5); i++) bursts.push({ x: view.left + view.w * (0.22 + pick(i + s.score) * 0.62), y: 90 + pick(i * 3 + s.score) * 150, t: -i * 14, color: ['#ffd36b', '#ff7d9c', '#7fe3ff', '#c79bff', '#8df0b2'][i % 5] })
      }
      if (hourOf(s.score) !== next) { next = hourOf(s.score); turn = 0 }
      host.current.onScore(s.score)
      return
    }
    // The end: against wood it bounces off, and always it lands in the water.
    const x = gate ? gate.at - s.far : 0, front = BIRD.x < x + GATE_W * 0.45
    fall = { x: BIRD.x, y: s.y, vx: a === 'gate' ? (front ? -2.6 : 2.4) : 0.4, vy: a === 'gate' ? Math.min(-3.4, -s.vy / 260) : Math.max(1, s.vy / 60), spin: a === 'gate' ? (front ? -0.2 : 0.2) : 0.1, t: 0, wet: 0, why: a, gate: gate?.n }
    bird.spin = bird.lean
    if (a !== 'water') {
      sfx.place(); sfx.noise({ dur: 0.12, gain: 0.12, filterFreq: 900, sweep: -500 }); sfx.beep({ freq: 620, type: 'triangle', dur: 0.24, gain: 0.07, sweep: -430, delay: 0.03 }); sfx.buzz(45)
      feathers.add(BIRD.x, s.y, 11)
      feel.sparks(BIRD.x + 14, s.y, { color: ['#ffffff', '#ffd98a'], n: 12, speed: 4 })
      feel.knock(2.2); feel.hold(90)
    }
    setMode('falling')
  }

  /* ── One frame ───────────────────────────────────── */
  const drop = (n) => {
    const f = fall
    f.t += n
    if (!f.wet) {
      f.vy = Math.min(12, f.vy + 0.42 * n)
      f.x += f.vx * n; f.y += f.vy * n
      if (!calm.matches) bird.spin += f.spin * n
      if (f.y < WATER - 8) return
      f.wet = 0.01
      splash()
      return
    }
    f.wet += n
    f.y = WATER + 2 - (f.wet < 16 ? -26 * Math.sin(f.wet / 16 * Math.PI) : calm.matches ? 0 : Math.sin((f.wet - 16) * 0.075) * 2.4 + Math.max(0, 1 - (f.wet - 16) / 14) * 9)
    if (f.wet > 40 && Math.floor(f.wet / 60) !== Math.floor((f.wet - n) / 60)) ring(f.x, FRONT + 4, 40, 80)
    if (mode === 'falling' && f.wet > 42) { setMode('over'); host.current.onEnd({ why: f.why, score: s.score }) }
  }
  const frame = (at) => {
    raf = requestAnimationFrame(frame)
    const gone = Math.min(2, (at - last) / (1000 / 60))
    last = at
    if (mode === 'paused' || !(gone > 0)) return
    const n = feel.steps(gone)
    now += gone
    if (n) {
      if (mode === 'playing') {
        if (held !== null && (held -= n) <= 0) { held = AGAIN; beat() }
        step(s, n / 60, ahead(), tell)
        // They catch the light while the bird is still between them.
        for (const g of s.gates) if (g.lit === undefined && g.at - s.far + GATE_W / 2 < BIRD.x) g.lit = now
      }
      if (fall) drop(n)
      const goal = s.gates.find((g) => !g.passed), to = goal ? (goal.top + goal.low) / 2 - s.y : 0
      bird.move(n, s.vy, mode === 'ready' ? Math.sin(now / 70) * 60 : to, mode === 'ready' ? 'sit' : 'fly')
      feathers.move(n, mode === 'playing' ? 1.2 : 0)
      pop = Math.max(0, pop - 0.055 * n)
    }
    for (const r of rings) r.t += gone
    rings = rings.filter((r) => r.t < r.life)
    for (const b of bursts) { if (b.t < 0 && b.t + gone >= 0) { sfx.noise({ dur: 0.4, gain: 0.05, filterFreq: 1400, sweep: -1000 }) } b.t += gone }
    bursts = bursts.filter((b) => b.t < 60)
    if (medal) medal.t += gone
    if (next !== hour) { turn = Math.min(1, turn + gone / 200); if (turn >= 1) { hour = next; turn = 0 } }
    else if ((wait -= gone) < 0) { wait = 12; lake.prepare(ctx, (hour + 1) % HOURS.length) }
    s.gates = s.gates.filter((g) => g.at - s.far > view.left - 170)
    draw()
  }

  /* ── The picture ─────────────────────────────────── */
  const disc = (x, y, r, m) => {
    ctx.fillStyle = m.dark; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill()
    const c = ctx.createLinearGradient(x - r, y - r, x + r, y + r)
    c.addColorStop(0, '#ffffff'); c.addColorStop(0.35, m.tint); c.addColorStop(1, m.dark)
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r * 0.86, 0, 7); ctx.fill()
    ctx.fillStyle = m.tint; ctx.beginPath(); ctx.arc(x, y, r * 0.66, 0, 7); ctx.fill()
    ctx.fillStyle = m.dark // a lantern on it
    ctx.fillRect(x - r * 0.28, y - r * 0.3, r * 0.56, r * 0.6); ctx.fillRect(x - r * 0.38, y - r * 0.42, r * 0.76, r * 0.13); ctx.fillRect(x - r * 0.38, y + r * 0.28, r * 0.76, r * 0.13)
    ctx.fillStyle = '#fff6cf'; ctx.fillRect(x - r * 0.17, y - r * 0.2, r * 0.34, r * 0.4)
  }
  const numbers = () => {
    const x = view.left + view.w / 2, size = Math.max(56, 34 * view.dot), y = view.top + size * 1.28
    if (mode === 'over' || mode === 'ready') return
    const grow = calm.matches ? 1 : 1 + 0.32 * Math.sin(pop * Math.PI) * pop
    const m = medal && medal.t > 105 ? medal : null
    ctx.save(); ctx.translate(x, y); ctx.scale(grow, grow)
    ctx.font = `800 ${size}px Poppins, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'
    const half = ctx.measureText(s.score).width / 2
    ctx.save(); ctx.scale(1 + half / size, 1); glow(ctx, 0, -size * 0.36, size * 1.05, '#100c2c', 0.8); ctx.restore() // the lanterns behind it can be as light as the number
    ctx.strokeStyle = 'rgba(16,12,44,0.72)'; ctx.lineWidth = size / 6
    ctx.strokeText(s.score, 0, 0); ctx.fillStyle = pop > 0.3 ? '#fff0c4' : '#ffffff'; ctx.fillText(s.score, 0, 0)
    ctx.restore()
    if (m) disc(x + half + size * 0.52, y - size * 0.36, size * 0.3, m)
    const dawn = medal?.at === GOAL // the win: its words stay longer than the medal, which must not hide a gap
    if (!medal || medal.t > (dawn ? 200 : 130)) return
    // A medal is shown large, then it goes to its place beside the number.
    const t = medal.t, come = calm.matches ? 1 : Math.min(1, t / 12), go = Math.max(0, Math.min(1, (t - 80) / 25)), ease = go * go * (3 - 2 * go)
    const r = (size * 0.86 * (1 - ease) + size * 0.3 * ease) * (1 + 0.5 * (1 - come) ** 2), my = y + size * 1.35
    glow(ctx, x, my, r * 2.6, medal.tint, 0.7 * (1 - ease))
    ctx.globalAlpha = come
    disc(x + ease * (half + size * 0.52), my + (y - size * 0.36 - my) * ease, r, medal)
    if (dawn) ctx.globalAlpha = Math.min(come, (200 - t) / 20)
    if (!go || dawn) say(ctx, dawn ? 'The day breaks. You won' : `${medal.name} medal`, x, my + size * 0.86 * (1 - ease) + textSize(ctx, 22) * 1.2, '#ffffff', 22, 800)
    ctx.globalAlpha = 1
  }
  const burst = (b) => {
    if (b.t < 0) return
    const t = b.t / 60, out = 1 - (1 - t) ** 3, r = 58 * out
    ctx.globalCompositeOperation = 'lighter'
    glow(ctx, b.x, b.y, 90 * (0.5 + out), b.color, (1 - t) * 0.5)
    if (!calm.matches) for (let i = 0; i < 26; i++) {
      const a = i * 2.4, q = r * (0.45 + 0.55 * pick(i)), x = b.x + Math.cos(a) * q, y = b.y + Math.sin(a) * q + t * t * 34
      ctx.globalAlpha = (1 - t) * (i % 3 ? 1 : 0.6)
      ctx.strokeStyle = b.color; ctx.lineWidth = 1.8; ctx.lineCap = 'round'
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(a) * 7 * (1 - t), y - Math.sin(a) * 7 * (1 - t)); ctx.stroke()
    }
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = 'source-over'
  }
  // Leaves and little lights on the water, nearer than the lanterns.
  const floating = () => {
    const each = 214, deep = view.bottom - FRONT - 26
    if (deep < 8) return
    const way = s.far * 1.25
    for (let i = Math.floor((view.left + way - 60) / each); i * each - way < view.right + 60; i++) {
      const p = pick(i + 400), x = i * each - way + pick(i + 210) * 90, y = FRONT + 24 + p * Math.min(deep, 170), size = 13 + p * 13
      if (pick(i + 77) < 0.42) {
        const bob = calm.matches ? 0 : Math.sin(now / 26 + i) * 1.2
        ctx.globalCompositeOperation = 'lighter'
        glow(ctx, x, y - 8 + bob, 46, '#ffad4d', 0.6)
        ctx.globalAlpha = 0.4; ctx.fillStyle = '#ffab4a'; ctx.beginPath(); ctx.ellipse(x, y + 8, 7, 3, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1
        ctx.globalCompositeOperation = 'source-over'
        ctx.fillStyle = '#5a2140'; ctx.beginPath(); ctx.moveTo(x - 13, y - 3 + bob); ctx.lineTo(x + 13, y - 3 + bob); ctx.lineTo(x + 8, y + 4 + bob); ctx.lineTo(x - 8, y + 4 + bob); ctx.fill()
        ctx.fillStyle = '#ffcf70'; ctx.fillRect(x - 6.5, y - 17 + bob, 13, 14)
        ctx.fillStyle = '#fff8d6'; ctx.fillRect(x - 3, y - 13 + bob, 6, 9)
      } else { drawLeaf(ctx, x, y, size, pick(i + 9) > 0.55); if (p > 0.4) drawLeaf(ctx, x + size * 1.7, y + 6, size * 0.7, false) }
    }
  }
  function draw() {
    if (!s) return
    const k = canvas.width / view.w
    if (+canvas.dataset.k !== k) canvas.dataset.k = k
    lake.draw(ctx, hour, next, turn, s.far, now / 60)
    for (const b of bursts) burst(b)
    feel.before(ctx, view)
    const post = BIRD.x - s.far
    if (post > view.left - 60) { drawPost(ctx, post, BIRD.y + 20, 0); ctx.globalCompositeOperation = 'lighter'; glow(ctx, post + 30, BIRD.y + 114, 60, '#ffb45c', 0.6); ctx.globalCompositeOperation = 'source-over' }
    for (const g of s.gates) {
      const x = g.at - s.far
      if (x > view.right + 80) continue
      g.dress ??= { n: hourOf(g.n), kind: g.n % 4 }
      drawGate(ctx, view, stamp, g, x, now)
      drawRing(ctx, x + GATE_W / 2, FRONT + 4, 46 + (calm.matches ? 0 : Math.sin(now / 24 + g.n) * 3), 0.3)
    }
    for (const r of rings) drawRing(ctx, r.x, r.y, 6 + r.r * (1 - (1 - r.t / r.life) ** 2), 0.75 * (1 - r.t / r.life), 2)
    floating()
    if (fall) {
      ctx.save()
      if (fall.wet) { ctx.beginPath(); ctx.rect(view.left, view.top, view.w, WATER + 9 - view.top); ctx.clip() }
      drawBird(ctx, bird, fall.x, fall.y, 0, fall.wet ? 'swim' : 'hit')
      ctx.restore()
      if (fall.wet > 16) drawRing(ctx, fall.x, WATER + 9, 26, 0.8, 2)
    } else drawBird(ctx, bird, BIRD.x, s.y, s.vy, mode === 'ready' ? 'sit' : 'fly')
    feathers.draw(ctx)
    feel.after(ctx)
    numbers()
  }

  /* ── Hands ───────────────────────────────────────── */
  const press = () => {
    if (mode === 'over') { if (fall.wet > 66) begin(); return }
    if (mode !== 'ready' && mode !== 'playing') return
    if (mode === 'ready') { setMode('playing'); feel.ring(BIRD.x, BIRD.y + 20, { color: '#ffd98a', r: 30 }) }
    held = FIRST
    beat()
  }
  const release = () => { held = null }
  const isFlap = (e) => e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW'
  const key = (e) => {
    if (!isFlap(e) || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('button, a, input') || document.querySelector('[role="dialog"]')) return
    e.preventDefault()
    if (!e.repeat) press()
  }
  const keyUp = (e) => { if (isFlap(e)) release() }
  const point = (e) => { if (e.button) return; e.preventDefault(); press() }
  const away = () => { release(); if (document.hidden && mode === 'playing') setMode('paused') }
  const heard = [[window, 'keydown', key], [window, 'keyup', keyUp], [canvas, 'pointerdown', point], [window, 'pointerup', release], [window, 'pointercancel', release], [window, 'blur', release], [document, 'visibilitychange', away]]
  heard.forEach(([on, what, does]) => on.addEventListener(what, does, { passive: false }))

  begin()
  raf = requestAnimationFrame((at) => { last = at; frame(at); draw() })
  return {
    begin,
    toggle: () => { release(); if (mode === 'playing') setMode('paused'); else if (mode === 'paused') setMode('playing') },
    close() { cancelAnimationFrame(raf); view.stop(); heard.forEach(([on, what, does]) => on.removeEventListener(what, does)) },
  }
}
