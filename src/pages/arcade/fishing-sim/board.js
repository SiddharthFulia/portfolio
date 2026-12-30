// The fjord as one sees it: loop, picture, sound and hands around the rules.
//
//   const board = makeBoard(canvas, host)     host.current = { cfg, onMode, onShow }
//   onShow = { panel, words }                 each is called only when it has something new
//   down(side)  up()   from a button          lure(id)   back() reel in without a fish
//   begin() a new log   undo() the one before it   toggle()  hold(on)  close()
import { boardFont, glow, say } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { fixedSteps } from '../../../components/arcade/fixedSteps'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { cast, charge, HOOK_TIME, hook, keepCatch, LURES, newLog, newSea, reel, reelBack, SPECIES_BY_ID, step, whatBites, WIDE, ZONES } from './engine'
import { fishPicture, HIGH, LONG, swim } from './fish'
import { drawBoat, drawEdge, drawJelly, drawLure, drawRays, drawSky, drawSurface, drawWeed, drawWhale, hourOf, HUTS, lift, LIGHT, paintDepths, paintShore, planOf, SHORE, yOf } from './place'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const KEY = 'sid-fishing-sim-v1'
const DAY = 260          // seconds from one morning to the next
const FLY = 0.42         // seconds the lure is in the air
const TURN = 0.2         // a held side goes on turning, slower than two quick hands
const luck = (i, n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v) }
const ease = (u) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k) }
export const weightOf = (kg) => (kg < 1 ? `${(kg * 1000).toFixed(0)} g` : `${kg.toFixed(1)} kg`)

export default function makeBoard(canvas, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel(), steps = fixedSteps(), shown = {}
  let plan, view, box, scale = 1, still = null
  let log, was = null, fresh = false, sea = newSea(), mode = 'playing', held = false, t = 0, raf = 0, told = 0, awake = false
  let charging = null, press = null, keys = {}, turned = 0, crank = 0, tug = 0, near = 0, news = null, got = null, tune = 2, wet = false, creak = 0
  let pull = 0, boat = 100, tip = [0, 0], lx = 0, ly = 0, scare = [0, 0, -99], rise = 0, cardTop = null
  const veil = Object.fromEntries(ZONES.map((z) => [z.id, 1])), pictures = new Map(), bubbles = []

  const layout = () => {
    const next = planOf(canvas.clientWidth, canvas.clientHeight)
    if (next.kind !== plan?.kind) { plan = next; view?.stop(); view = stageCanvas(canvas, WIDE, 600, { box: plan.box, redraw: () => { layout(); draw() } }) }
    scale = canvas.width / view.w; canvas.dataset.k = scale; still = null; cardTop = null; pictures.clear()
    boat = Math.max(view.left + 84, plan.kind === 'tall' ? 0 : 96)
    box = [view.left, view.right]
  }
  const paper = (paint, y0, y1) => { const c = document.createElement('canvas'); c.width = canvas.width; c.height = Math.ceil((y1 - y0) * scale); const g = c.getContext('2d'); g.setTransform(scale, 0, 0, scale, -view.left * scale, -y0 * scale); paint(g); return { c, y0, h: c.height / scale } }
  const lay = (p) => ctx.drawImage(p.c, view.left, p.y0, view.w, p.h)
  const picture = (id, zone, k = 1.15) => { const key = `${id}-${k}-${zone}`; let p = pictures.get(key); if (!p) { p = fishPicture(id, scale * k, zone); pictures.set(key, p) } return p }

  /* ── Keeping it ──────────────────────────────────── */
  const read = () => { try { const raw = JSON.parse(localStorage.getItem(KEY)); return raw && typeof raw === 'object' && Number.isFinite(raw.xp ?? 0) ? newLog({ ...raw, encyclopedia: raw.encyclopedia && typeof raw.encyclopedia === 'object' ? raw.encyclopedia : {}, lure: LURES.some((l) => l.id === raw.lure) ? raw.lure : 'basic' }) : null } catch { return null } }
  const keep = () => { if (!fresh) try { localStorage.setItem(KEY, JSON.stringify(log)) } catch { /* private window */ } }
  const setMode = (m) => { if (m !== mode) { mode = m; host.current.onMode(m) } }
  const calmSea = () => { reelBack(sea); charging = null; got = null; wet = false; near = 0; crank = 0; keys = {}; press = null }
  const start = (l) => { log = l; calmSea(); news = null; feel.clear(); for (const z of ZONES) veil[z.id] = log.xp >= z.xp ? 0 : 1; setMode('playing'); show(true) }
  const begin = () => { was = fresh ? was : log; fresh = true; start(newLog()) }
  const undo = () => { if (!was) return; const l = was; was = null; fresh = false; start(l) }

  /* ── What the frame around the sea shows ─────────── */
  const words = () => {
    const { cfg } = host.current, { phase } = sea
    if (phase === 'aim') {
      if (charging) return { say: null }
      if (news && t < news.until) return { say: news.text, bad: news.bad }
      return { say: log.casts < 4 ? 'Hold on the water: the longer, the deeper. Let go to cast' : null }
    }
    if (phase === 'wait') {
      const { zone, open, kinds } = whatBites(sea.target, log, cfg)
      return { say: kinds.length ? (log.casts < 6 ? 'Wait. When a fish strikes, press at once' : null) : open ? `Nothing in ${zone.name} takes this lure. Try a better one, or another depth` : `${zone.name} opens at ${zone.xp} XP. Nothing bites here yet`, bad: !kinds.length, back: true }
    }
    if (phase === 'hook') return { strike: true }
    if (phase === 'reel') return { reel: { side: sea.side, tension: Math.round(sea.tension * 100), distance: sea.distance }, say: sea.distance > 84 && log.casts < 12 ? 'Left, right, left, right. Keep the line out of the red' : null }
    if (got) return { got: { ...got, name: SPECIES_BY_ID[got.species].name, weight: weightOf(got.weight) } }
    return {}
  }
  const tell = (what, now) => { const text = JSON.stringify(now); if (text !== shown[what]) { shown[what] = text; host.current.onShow[what]?.(now) } }
  const show = (now) => {
    const at = performance.now()
    if (!now && at - told < 90) return
    told = at
    tell('panel', { xp: log.xp, casts: log.casts, book: log.encyclopedia, lure: log.lure })
    tell('words', { ...(mode === 'playing' ? words() : {}), undo: Boolean(was) && fresh })
  }

  /* ── What one does ───────────────────────────────── */
  const swish = () => { sfx.noise({ dur: 0.34, gain: 0.09, filterFreq: 700, sweep: 1900, filter: 'bandpass', filterQ: 0.9 }); sfx.beep({ freq: 220, type: 'sine', dur: 0.24, gain: 0.04, sweep: 420 }) }
  const splash = (x, y, big) => {
    feel.sparks(x, y, { color: ['#ffffff', '#c9f4ea', '#8fdccf'], n: 8 + big * 16, speed: 2 + big * 2.4, size: 2.2 + big, fall: 0.15, dir: -1.57, wide: 1.5 })
    feel.ring(x, y, { color: '#e6fff6', r: 20 + big * 26 })
    sfx.noise({ dur: 0.14 + big * 0.2, gain: 0.07 + big * 0.07, filterFreq: 1500 - big * 500, sweep: -700 })
    if (!calm.matches) for (let i = 0; i < 7 + big * 8; i++) bubbles.push({ x: x + (luck(i, t) - 0.5) * 26, y: 14 + luck(i, t + 1) * 40, r: 1 + luck(i, 3) * 2.6, v: 16 + luck(i, 4) * 22 })
  }
  const throwLure = () => { if (!charging) return; charging = null; if (!cast(sea, log)) return; fresh = false; was = null; wet = false; news = null; swish(); feel.knock(0.3); keep(); show(true) }
  const wind = (side) => {
    const did = reel(sea, side)
    turned = t
    if (did === 'wrong') { sfx.beep({ freq: 150, type: 'square', dur: 0.09, gain: 0.05, sweep: -50 }); feel.knock(1.2); tug = 1 } else if (did) {
      crank += Math.PI
      sfx.noise({ dur: 0.03, gain: 0.1, filterFreq: 3200 }); sfx.beep({ freq: 300 + (100 - sea.distance) * 4, type: 'triangle', dur: 0.06, gain: 0.05 }); sfx.buzz(6)
      if (sea.distance < 26) feel.sparks(lx, 0, { color: ['#fff', '#c9f4ea'], n: 5, speed: 2, size: 2, fall: 0.14, dir: -1.57, wide: 1.8 })
    }
    if (did === 'landed') {
      got = keepCatch(sea, log); keep()
      picture(got.species, 'big', bigOf(got.species))
      splash(boat + 74, 0, 1); feel.knock(1.4)
      ;[523, 659, 784, 1047, ...(got.first ? [1319, 1568] : []), ...(got.full ? [2093, 1568, 2093] : [])].forEach((freq, i) => sfx.beep({ freq, type: 'triangle', dur: 0.22, gain: 0.07, delay: 0.12 + i * 0.08 }))
      sfx.buzz(30)
      if (got.full) {
        news = { text: 'The catch book is full: all ten kinds. You have made it, fish on for as long as you like', until: t + 12 }
        feel.sparks((view.left + view.right) / 2, view.top + view.h * 0.42, { color: ['#ffd65a', '#f2766b', '#8fdccf', '#ffffff'], n: 90, speed: 5, size: 3, fall: 0.05, life: 80 })
      }
    }
    show(true)
  }
  const strike = () => { if (!hook(sea)) return; near = 0; crank = 0; tug = 1; feel.ring(lx, ly, { color: '#ffe9a8', r: 60 }); sfx.beep({ freq: 520, type: 'triangle', dur: 0.16, gain: 0.09, sweep: 460 }); sfx.noise({ dur: 0.2, gain: 0.06, filterFreq: 2600, sweep: -1500 }); sfx.buzz(20); show(true) }
  // One press, whatever it is done with. `side` is where: L or R.
  const down = (side) => {
    awake = true
    if (mode !== 'playing' || held) return
    if (sea.phase === 'aim') { if (!charging) { sea.power = 0; sea.up = 1; charging = { at: t }; show(true) } } else if (sea.phase === 'hook') strike()
    else if (sea.phase === 'reel') wind(side)
    else if (sea.phase === 'done' && sea.clock > 0.7) { calmSea(); show(true) }
  }
  const back = () => { if (sea.phase !== 'wait') return; calmSea(); sfx.tick(); show(true) }
  const lure = (id) => { awake = true; const l = LURES.find((q) => q.id === id); if (log.xp < l.xp || log.lure === id) return; if (sea.phase === 'wait') calmSea(); log.lure = id; if (!fresh) keep(); sfx.tick(); show(true) }

  /* ── Time ────────────────────────────────────────── */
  const HAPPENED = {
    bite: () => { feel.ring(lx, ly, { color: '#ffd75e', r: 70, width: 5 }); feel.knock(1); tug = 1; [880, 1175].forEach((freq, i) => sfx.beep({ freq, type: 'square', dur: 0.09, gain: 0.06, delay: i * 0.08 })); sfx.buzz([20, 30, 20]) },
    missed: () => { news = { text: 'Too late, the fish got away', until: t + 3, bad: true }; sfx.beep({ freq: 240, type: 'sine', dur: 0.3, gain: 0.06, sweep: -120 }) },
    snapped: () => { news = { text: 'The line snapped. Turn faster, and never the same side twice', until: t + 4, bad: true }; feel.knock(2.4); feel.sparks((tip[0] + lx) / 2, (tip[1] + ly) / 2, { color: '#ffffff', n: 16, speed: 3, size: 1.8 }); sfx.beep({ freq: 1400, type: 'sawtooth', dur: 0.22, gain: 0.08, sweep: -1250 }) },
    slack: () => { news = { text: 'The line went slack and the fish got off', until: t + 4, bad: true }; sfx.beep({ freq: 300, type: 'sine', dur: 0.4, gain: 0.06, sweep: -200 }) },
  }
  const live = (dt) => {
    if (charging) charge(sea, host.current.cfg, dt)
    const did = step(sea, log, host.current.cfg, dt)
    if (did) { HAPPENED[did](); if (did !== 'bite') { wet = false; near = 0 } show(true) }
    if (sea.phase === 'aim' && got) { calmSea(); show(true) }
    if (sea.phase === 'wait' && !wet && sea.clock > FLY) { wet = true; splash(sea.x, 0, 0.2); scare = [sea.x, 40, t] }
    if (sea.phase !== 'reel') { rise = 0; cardTop = null } else {
      rise += (1 - rise) * Math.min(1, dt * 7)
      near += (1 - sea.distance / 100 - near) * Math.min(1, dt * 8)
      if ((press || keys.ArrowLeft || keys.ArrowRight || keys.a || keys.d) && t - turned > TURN && t - (press?.on ?? keys.on ?? 0) > 0.34) wind(sea.side)
      if (sea.tension > 0.78 && t > creak) { creak = t + 0.16; sfx.beep({ freq: 420 + sea.tension * 500, type: 'sawtooth', dur: 0.09, gain: 0.018, sweep: 60 }) }
    }
    const bend = sea.phase === 'reel' ? 0.35 + sea.tension * 0.65 : sea.phase === 'hook' ? 0.6 : charging ? -0.7 * sea.power : 0
    pull += (bend - pull) * Math.min(1, dt * 9); tug *= 0.9
    for (const z of ZONES) if (log.xp >= z.xp) veil[z.id] = Math.max(0, veil[z.id] - dt * 0.5)
    if (!calm.matches) {
      if (Math.random() < dt * 1.6) bubbles.push({ x: view.left + [0.2, 0.53, 0.9][Math.random() * 3 | 0] * view.w + (Math.random() - 0.5) * 8, y: yOf(plan, 0.97), r: 1 + Math.random() * 2.4, v: 20 + Math.random() * 20 })
      for (const b of bubbles) b.y -= b.v * dt
      for (let i = bubbles.length - 1; i >= 0; i--) if (bubbles[i].y < 5) bubbles.splice(i, 1)
    }
    tune -= dt
    if (tune < 0 && awake) { tune = 3 + Math.random() * 5; if (Math.random() < 0.72) sfx.noise({ dur: 1.6, gain: 0.014, filterFreq: 420, sweep: 260, filterQ: 0.5 }); else if (hourOf(t / DAY).night < 0.5) [0, 0.22, 0.4].forEach((delay, i) => sfx.beep({ freq: 1250 - i * 130, type: 'triangle', dur: 0.16, gain: 0.012, sweep: 320, delay })) }
  }
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    for (let n = Math.min(4, feel.steps(steps(now))); n > 0 && mode === 'playing' && !held; n--) { t += 1 / 60; live(1 / 60) }
    draw(); show()
  }

  /* ── The picture ─────────────────────────────────── */
  const at = (x, y, paint, k = 1, turn = 0) => { ctx.save(); ctx.translate(x, y); if (turn) ctx.rotate(turn); ctx.scale(k, k); paint(ctx); ctx.restore() }
  const above = (hour) => {
    const sun = drawSky(ctx, view, hour), run = calm.matches ? 0 : t
    ctx.fillStyle = `rgba(255,255,255,${0.42 - hour.night * 0.34})`
    for (let i = 0; i < 5; i++) { const span = view.w + 300, x = view.left - 150 + ((luck(i, 1) * span + run * (2 + i)) % span), y = view.top + 14 + luck(i, 2) * 40, w = 50 + luck(i, 3) * 70; ctx.beginPath(); ctx.ellipse(x, y, w, 3.4, 0, 0, 7); ctx.ellipse(x + w * 0.3, y - 4, w * 0.55, 3, 0, 0, 7); ctx.ellipse(x - w * 0.24, y + 3.4, w * 0.5, 2.2, 0, 0, 7); ctx.fill() }
    lay(still.shore)
    if (!calm.matches) for (const [n, [x, s]] of HUTS.entries()) if (n % 2 === 0) for (let k = 0; k < 4; k++) { const u = (run * 0.17 + k / 4 + n * 0.3) % 1; ctx.fillStyle = `rgba(244,246,244,${(1 - u) * 0.5})`; ctx.beginPath(); ctx.arc(x - 3.5 * s + u * u * 22, SHORE - 25 * s - u * 26, 1.4 + u * 5, 0, 7); ctx.fill() }
    const [r, g, b] = hour.land
    ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`; ctx.fillRect(view.left, SHORE - 108, view.w, 112); ctx.globalCompositeOperation = 'source-over'
    if (hour.night > 0.05) {
      ctx.globalCompositeOperation = 'lighter'
      for (const [x, s] of HUTS) for (const wx of [-7.8, 0.8]) { glow(ctx, x + wx * s, SHORE - 7.4 * s, 12 * s, '#ffc870', hour.night * 0.7); ctx.fillStyle = `rgba(255,214,120,${hour.night})`; ctx.fillRect(x + (wx - 1.6) * s, SHORE - 9.4 * s, 3.2 * s, 3.8 * s) }
      const a = calm.matches ? 2.6 : run * 0.7, reach = 40 + 190 * Math.abs(Math.cos(a)), dir = Math.sign(Math.cos(a)) || 1, y = LIGHT[1] - 37
      ctx.globalAlpha = hour.night * 0.4; const l = ctx.createLinearGradient(LIGHT[0], 0, LIGHT[0] + dir * reach, 0); l.addColorStop(0, '#fff0c0'); l.addColorStop(1, 'rgba(255,240,192,0)'); ctx.fillStyle = l; ctx.beginPath(); ctx.moveTo(LIGHT[0], y - 1); ctx.lineTo(LIGHT[0] + dir * reach, y - 13); ctx.lineTo(LIGHT[0] + dir * reach, y + 13); ctx.lineTo(LIGHT[0], y + 1); ctx.fill(); ctx.globalAlpha = 1
      glow(ctx, LIGHT[0], y, 20, '#ffe9a8', hour.night)
      ctx.globalCompositeOperation = 'source-over'
    }
    drawSurface(ctx, view, run, hour, sun)
    if (hour.night > 0.05) for (const [x, s] of HUTS) for (let k = 0; k < 4; k++) { ctx.fillStyle = `rgba(255,206,120,${hour.night * (0.5 - k * 0.1)})`; ctx.fillRect(x - 5 * s + Math.sin(run * 1.6 + k * 2 + x) * 2, SHORE + 4 + k * 5, 8 * s, 1.1) }
    const sx = view.right + 40 - ((run * 3.2 + view.w * 0.32) % (view.w + 120)), sy = SHORE + 10
    ctx.fillStyle = '#5c4636'; ctx.beginPath(); ctx.moveTo(sx - 11, sy); ctx.lineTo(sx + 12, sy); ctx.lineTo(sx + 8, sy + 3.6); ctx.lineTo(sx - 9, sy + 3.6); ctx.fill(); ctx.fillStyle = `rgb(${hour.land.map((v) => v | 0).join()})`; ctx.beginPath(); ctx.moveTo(sx - 1, sy - 1); ctx.lineTo(sx - 1, sy - 26); ctx.quadraticCurveTo(sx - 13, sy - 9, sx - 12, sy - 2); ctx.moveTo(sx + 1, sy - 1); ctx.lineTo(sx + 1, sy - 23); ctx.lineTo(sx + 10, sy - 2); ctx.fill()
    if (!calm.matches && hour.night < 0.6) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = run * (0.16 + i * 0.03) + i * 1.9, x = boat + 90 + Math.cos(a) * (130 + i * 34), y = SHORE - 46 + Math.sin(a * 1.4) * 22 - i * 5, f = Math.sin(run * 7 + i * 2) * 3; ctx.moveTo(x - 7, y - f); ctx.quadraticCurveTo(x - 3, y - 2, x, y); ctx.quadraticCurveTo(x + 3, y - 2, x + 7, y - f) } ctx.stroke() }
  }
  const strangers = (hour, run) => { // who only passes: far, pale, never takes a lure
    const w = view.w, wx = view.left - 200 + ((run * 11 + w * 0.7) % (w + 900)), wy = yOf(plan, 0.52) + Math.sin(run * 0.2) * 14
    if (wx < view.right + 200) at(wx, wy, (g) => drawWhale(g, run), plan.kind === 'low' ? 0.7 : 1)
    for (const [n, base, speed, deep, many, c] of [[0, 0.2, 13, 0.12, 22, '190,244,232'], [1, 0.75, -10, 0.24, 16, '150,224,220'], [2, 0.5, 8, 0.47, 14, '110,190,204']]) {
      const span = w + 260, cx = view.left - 130 + ((((base * span + run * speed) % span) + span) % span), cy = yOf(plan, deep), dir = Math.sign(speed)
      ctx.fillStyle = `rgba(${c},${0.62 - n * 0.12})`; ctx.beginPath()
      for (let i = 0; i < many; i++) {
        const a = i * 2.4 + n, d = Math.sqrt(i) * 11; let x = cx + Math.cos(a) * d * 1.5 + Math.sin(run * 0.9 + i) * 5, y = cy + Math.sin(a) * d * 0.62 + Math.cos(run * 1.1 + i * 1.7) * 4
        const late = t - scare[2], dx = x - scare[0], dy = y - scare[1], far = Math.hypot(dx, dy) || 1, push = late < 3 && far < 130 ? (1 - far / 130) * 60 * Math.sin(Math.min(1, late / 3) * Math.PI) : 0; x += (dx / far) * push; y += (dy / far) * push
        const s = 1 - n * 0.1, wag = Math.sin(run * 9 + i) * 1.4; ctx.moveTo(x + dir * 5.6 * s, y); ctx.quadraticCurveTo(x, y - 3 * s, x - dir * 5 * s, y); ctx.lineTo(x - dir * 8.4 * s, y - 2.6 * s + wag); ctx.lineTo(x - dir * 8.4 * s, y + 2.6 * s + wag); ctx.lineTo(x - dir * 5 * s, y); ctx.quadraticCurveTo(x, y + 3 * s, x + dir * 5.6 * s, y)
      }
      ctx.fill()
    }
    for (let i = 0; i < 4; i++) { const x = view.left + ((luck(i, 21) * w + run * (2 + i)) % w), y = yOf(plan, 0.36 + luck(i, 22) * 0.5) + Math.sin(run * 0.5 + i * 2) * 12; ctx.globalAlpha = 0.62; at(x, y, (g) => drawJelly(g, run + i * 2, ['#ffb7d2', '#a8f0e2', '#cfc0ff', '#ffd9a8'][i]), 0.75 + luck(i, 23) * 0.4); ctx.globalAlpha = 1 }
    ctx.fillStyle = `rgba(206,246,238,${0.34 - hour.night * 0.12})`; ctx.beginPath(); for (let i = 0; i < 46; i++) { const x = view.left + ((luck(i, 31) * w + run * (2 + luck(i, 32) * 4)) % w), y = 10 + ((luck(i, 33) * plan.deep + run * 3) % plan.deep), r = 0.5 + luck(i, 34); ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7) } ctx.fill()
    ctx.strokeStyle = 'rgba(226,255,248,0.75)'; ctx.lineWidth = 0.9; ctx.beginPath(); for (const b of bubbles) { const x = b.x + Math.sin(b.y / 9 + b.r) * 2.4; ctx.moveTo(x + b.r, b.y); ctx.arc(x, b.y, b.r, 0, 7) } ctx.stroke()
  }
  const write = (text, x, y, color, size, weight = 700) => { ctx.font = boardFont(ctx, size, weight); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = color; ctx.fillText(text, x, y) }
  const zones = () => {
    if (sea.phase === 'reel' || sea.phase === 'done') return
    const size = Math.max(13.5, 13.5 * view.dot), edge = view.right - 12 * view.dot
    ZONES.forEach((z, i) => {
      const y = yOf(plan, z.min), end = i === 3 ? view.bottom + 4 : yOf(plan, z.max), v = veil[z.id]
      if (v > 0) { const l = ctx.createLinearGradient(0, y, 0, y + 40); l.addColorStop(0, 'rgba(3,16,30,0)'); l.addColorStop(1, `rgba(3,16,30,${0.56 * v})`); ctx.fillStyle = l; ctx.fillRect(view.left, y, view.w, end - y + 0.5) }
      if (i) { ctx.strokeStyle = 'rgba(206,244,238,0.3)'; ctx.lineWidth = Math.max(1, view.dot); ctx.setLineDash([3, 7]); ctx.beginPath(); ctx.moveTo(view.left, y); ctx.lineTo(view.right, y); ctx.stroke(); ctx.setLineDash([]) }
      const open = v < 0.5, ty = Math.min(view.bottom - 8 * view.dot, y + size * 1.4), text = open ? z.name : `${z.name} opens at ${z.xp} XP`
      ctx.font = boardFont(ctx, size, 700); ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'
      ctx.strokeStyle = 'rgba(3,22,36,0.62)'; ctx.lineWidth = size * 0.26; ctx.strokeText(text, edge, ty); ctx.fillStyle = open ? '#f1fffb' : '#bcd9dc'; ctx.fillText(text, edge, ty)
      if (!open) { const x = edge - ctx.measureText(text).width - size * 0.95, s = size / 14; ctx.strokeStyle = '#bcd9dc'; ctx.lineWidth = 1.7 * s; ctx.beginPath(); ctx.arc(x, ty - 7.4 * s, 3 * s, Math.PI, 0); ctx.stroke(); ctx.fillStyle = '#bcd9dc'; ctx.beginPath(); ctx.roundRect(x - 4.8 * s, ty - 7 * s, 9.6 * s, 7.4 * s, 1.6 * s); ctx.fill() }
    })
  }
  const shoal = (run) => { // the fish that may take the lure
    for (const f of sea.fish) {
      if ((sea.phase === 'reel' || sea.phase === 'done') || (sea.phase === 'hook' && f === sea.biter)) continue
      const s = SPECIES_BY_ID[f.species], long = LONG[f.species], to = Math.sign(f.vx) || 1
      f.look = f.look === undefined ? to : f.look + (to - f.look) * 0.13
      const face = Math.abs(f.look) < 0.16 ? 0.16 * (Math.sign(f.look) || 1) : f.look, y = yOf(plan, f.depth) + Math.sin(run * 1.5 + f.n * 9) * 3
      ctx.globalAlpha = Math.max(0, Math.min(1, (f.x + 42) / 70, (WIDE + 42 - f.x) / 70))
      ctx.save(); ctx.translate(f.x - face * (long / 2 - 6), y); ctx.scale(face, 1); swim(ctx, picture(f.species, s.zone), run * (4 + s.speed / 14) + f.n * 40); ctx.restore(); ctx.globalAlpha = 1
    }
  }
  // While somebody reels, the whole fish stays above the card with the two hands, however deep it bit.
  const clearOfCard = (id) => {
    if (cardTop === null) { const q = canvas.parentElement.querySelector('.fj-reel'); if (!q) return ly; cardTop = view.top + (q.getBoundingClientRect().top - canvas.getBoundingClientRect().top - 10) * view.dot }
    let y = ly
    for (let i = 0; i < 4; i++) y = Math.min(ly, cardTop - 6 - Math.max(HIGH[id] / 2, Math.sin(Math.atan2(y - tip[1], lx - tip[0]) + 0.22) * LONG[id]))
    return Math.max(18, y)
  }
  const lineAndLure = (run) => {
    const { phase } = sea, out = phase === 'wait' || phase === 'hook' || phase === 'reel', bait = log.lure
    if (phase === 'aim') { lx = tip[0] + Math.sin(run * 1.4) * 3; ly = tip[1] + 24 } else if (phase === 'wait') {
      if (sea.clock < FLY) { const u = sea.clock / FLY; lx = tip[0] + (sea.x - tip[0]) * u; ly = tip[1] * (1 - u) - Math.sin(u * Math.PI) * 26 } else { lx = sea.x + Math.sin(run * 1.1) * 2; ly = Math.min(yOf(plan, sea.depth), 4 + (sea.clock - FLY) * 0.62 * plan.deep) + Math.sin(run * 2) * 1.6 }
    } else if (phase === 'hook') { lx = sea.x + Math.sin(run * 34) * 2.6; ly = yOf(plan, sea.depth) + 5 + Math.sin(run * 27) * 3 } else if (phase === 'reel') { const e = near, x1 = boat + 84, y1 = 30, fight = (1 - e * 0.5) * (6 + tug * 12); lx = sea.x + (x1 - sea.x) * e + Math.sin(run * 5.3) * fight; ly = yOf(plan, sea.depth) * (1 - e) + y1 * e + Math.sin(run * 7.1) * fight * 0.6; ly += (clearOfCard(sea.biter.species) - ly) * rise }
    if (phase === 'done') return
    const hot = phase === 'reel' ? sea.tension : 0
    ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.3, 1.3 * view.dot) * (1 + hot * 0.4); ctx.strokeStyle = hot > 0.8 ? '#ff6f61' : hot > 0.6 ? '#ffd166' : 'rgba(248,255,252,0.92)'
    ctx.beginPath(); ctx.moveTo(...tip)
    if (!out) ctx.lineTo(lx, ly - 6)
    else { const slack = phase === 'reel' ? 34 * (1 - hot) : phase === 'hook' ? 4 : 22, mx = (tip[0] + lx) / 2 + (phase === 'wait' ? (lx - tip[0]) * 0.32 : 0), my = (tip[1] + ly) / 2 + slack - (phase === 'wait' ? (ly - tip[1]) * 0.42 : 0); ctx.quadraticCurveTo(mx, my, lx, ly - 6) }
    ctx.stroke()
    if (phase === 'hook' || phase === 'reel') { // the fish pulls away from the boat
      const id = sea.biter.species, zone = SPECIES_BY_ID[id].zone, long = LONG[id], away = phase === 'reel' ? Math.atan2(ly - tip[1], lx - tip[0]) + Math.sin(run * 4.4) * 0.22 : (sea.biter.look ?? 1) > 0 ? Math.PI : 0
      ctx.save(); ctx.translate(lx, ly + 6); ctx.rotate(phase === 'reel' ? away - Math.PI : 0); if (phase === 'reel') ctx.scale(1, -1); else ctx.scale((sea.biter.look ?? 1) > 0 ? 1 : -1, 1)
      if (phase === 'reel' && Math.cos(away) > 0) ctx.scale(1, -1)
      ctx.translate(-long / 2 + 5, 0); swim(ctx, picture(id, zone), run * 15, 1.5); ctx.restore()
      if (phase === 'reel') return
    }
    at(lx, ly, (g) => drawLure(g, bait), 1.2)
    if (phase === 'hook') {
      const left = 1 - sea.clock / HOOK_TIME, r = 30 + left * 34
      ctx.strokeStyle = 'rgba(3,22,36,0.5)'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(lx, ly, r, 0, 7); ctx.stroke(); ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(lx, ly, r, -1.57, -1.57 + left * 6.283); ctx.stroke()
      say(ctx, '!', lx, ly - r - 26, '#ffd75e', 48, 900)
    }
  }
  const aiming = () => {
    if (sea.phase !== 'aim' || !charging) return
    const { cfg } = host.current, x = sea.x, y = yOf(plan, sea.power), d = Math.max(1, view.dot), { zone, open, kinds } = whatBites(sea.power, log, cfg)
    ctx.lineCap = 'round'; ctx.setLineDash([1, 9]); ctx.strokeStyle = 'rgba(240,255,250,0.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, 8); ctx.lineTo(x, yOf(plan, Math.min(1, cfg.castCeiling))); ctx.stroke(); ctx.setLineDash([])
    const l = ctx.createLinearGradient(0, 0, 0, y); l.addColorStop(0, 'rgba(255,232,160,0)'); l.addColorStop(1, '#ffe08a'); ctx.strokeStyle = l; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x, 6); ctx.lineTo(x, y); ctx.stroke()
    glow(ctx, x, y, 46, '#ffe9a8', 0.8); at(x, y, (g) => drawLure(g, log.lure), 1.7)
    // Beside it: how deep, and who takes this lure there.
    const w = Math.max((kinds.length ? 74 : 140) * d, 26 * d + kinds.length * 48 * d), h = 62 * d, cx = Math.min(view.right - w - 8 * d, x + 26), cy = Math.max(12, Math.min(view.bottom - h - 10 * d, y - h / 2))
    ctx.fillStyle = 'rgba(4,26,38,0.86)'; ctx.beginPath(); ctx.roundRect(cx, cy, w, h, 14 * d); ctx.fill(); ctx.strokeStyle = 'rgba(200,244,236,0.35)'; ctx.lineWidth = d; ctx.stroke()
    write(`${Math.round(sea.power * 100)} m`, cx + 13 * d, cy + 23 * d, '#ffe9a8', 19 * d, 800)
    if (kinds.length) kinds.forEach((s, i) => { const known = log.encyclopedia[s.id], p = known ? picture(s.id, 'card', 1.15) : shade(s.id), k = Math.min((40 * d) / LONG[s.id], (24 * d) / HIGH[s.id]); ctx.save(); ctx.translate(cx + (14 + 24 + i * 48) * d, cy + 42 * d); ctx.scale(k, k); ctx.drawImage(p.c, -p.w / 2, -p.h / 2, p.w, p.h); ctx.restore() })
    else { write(open ? 'No fish here takes' : `${zone.name} opens`, cx + 13 * d, cy + 39 * d, '#ffc4b2', 12.5 * d); write(open ? 'this lure' : `at ${zone.xp} XP`, cx + 13 * d, cy + 54 * d, '#ffc4b2', 12.5 * d) }
  }
  const shade = (id) => { const key = `shade-${id}`; let p = pictures.get(key); if (!p) { p = fishPicture(id, scale * 1.15); const g = p.c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#6fa3a8'; g.fillRect(0, 0, p.c.width, p.c.height); pictures.set(key, p) } return p }
  const bigOf = (id) => Math.min((view.w * 0.62) / LONG[id], (view.h * 0.42) / HIGH[id], 5.4)
  const theCatch = (run) => { // out of the water, over the boat, large in the middle
    if (sea.phase !== 'done' || !got) return
    const u = calm.matches ? 1 : ease(sea.clock / 0.55), id = got.species, mx = (view.left + view.right) / 2, my = view.top + view.h * 0.42, big = bigOf(id), x = (boat + 84) * (1 - u) + mx * u, y = 20 * (1 - u) + my * u - Math.sin(u * Math.PI) * 90, k = 1 + (big - 1) * u
    ctx.fillStyle = `rgba(3,20,32,${0.62 * u})`; ctx.fillRect(view.left - 10, view.top - 10, view.w + 20, view.h + 20)
    if (u > 0.4) { ctx.save(); ctx.translate(mx, my); ctx.rotate(calm.matches ? 0 : run * 0.16); ctx.fillStyle = 'rgba(255,232,170,0.13)'; ctx.beginPath(); for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; ctx.moveTo(0, 0); ctx.arc(0, 0, (view.w + view.h) * u, a, a + 0.22) } ctx.fill(); ctx.restore(); glow(ctx, mx, my, view.h * 0.46, '#ffe2a0', 0.75 * u) }
    ctx.save(); ctx.translate(x, y); ctx.rotate((1 - u) * -1.1 + Math.sin(run * 2) * 0.03); ctx.scale(k, k); swim(ctx, picture(id, 'big', big), run * 6, 0.5 + (1 - u)); ctx.restore()
  }
  function draw() {
    if (!log) return
    const run = calm.matches ? 2 : t, hour = hourOf(calm.matches ? 0.12 : t / DAY + 0.03)
    still ??= { shore: paper((g) => paintShore(g, view), view.top, 6), deep: paper((g) => paintDepths(g, view, plan), 0, view.bottom) }
    ctx.imageSmoothingQuality = 'high'
    feel.before(ctx, view)
    above(hour)
    lay(still.deep)
    if (hour.water < 1) { ctx.fillStyle = `rgba(2,14,40,${(1 - hour.water) * 0.95})`; ctx.fillRect(view.left, 0, view.w, view.bottom + 10) }
    drawRays(ctx, view, plan, run, hour)
    strangers(hour, run)
    drawWeed(ctx, view, plan, run)
    zones()
    shoal(run)
    const rock = lift(boat, run) * 0.9, roll = (Math.sin(run * 0.9) * 0.012 + pull * 0.03)
    ctx.save(); ctx.translate(boat, -5 + rock); ctx.rotate(roll); const [rx, ry] = drawBoat(ctx, hour, Math.max(-0.4, pull) + tug * 0.12, crank); ctx.restore(); tip = [boat + rx * Math.cos(roll) - ry * Math.sin(roll), -5 + rock + rx * Math.sin(roll) + ry * Math.cos(roll)]
    if (hour.night > 0.05) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, boat - 28, -42 + rock, 34, '#ffcf7a', hour.night * 0.7); glow(ctx, boat - 26, -92 + rock, 26, '#fff0c0', hour.night * 0.8); glow(ctx, boat - 28, 14, 90, '#ffcf7a', hour.night * 0.26); ctx.globalCompositeOperation = 'source-over' }
    drawEdge(ctx, view, run, hour)
    lineAndLure(run)
    aiming()
    theCatch(run)
    feel.after(ctx)
  }

  /* ── Hands ───────────────────────────────────────── */
  const sideOf = (e) => { const b = canvas.getBoundingClientRect(); return e.clientX - b.left < b.width / 2 ? 'L' : 'R' }
  const onDown = (e) => { if (e.button || press) return; press = { id: e.pointerId, on: t }; canvas.setPointerCapture?.(e.pointerId); down(sideOf(e)) }
  const onUp = (e) => { if (press?.id !== e.pointerId) return; press = null; throwLure() }
  const typing = (e) => e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target.closest?.('[role="slider"]') || document.querySelector('[role="dialog"]')
  const onKey = (e) => {
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
    if (e.type === 'keyup') { keys[key] = false; if (key === ' ' && charging && t - charging.at > 0.3) throwLure(); return }
    if (typing(e) || held) return
    awake = true
    const onButton = e.target.closest?.('button')
    if (/^Arrow/.test(key) || (key === ' ' && !onButton)) e.preventDefault()
    if (e.repeat || (onButton && (key === 'Enter' || key === ' ')) || mode !== 'playing') return
    keys[key] = true; keys.on = t
    // Space: held and let go like a finger, or pressed twice.
    if (key === ' ' || key === 'Enter') { if (sea.phase === 'reel') return; if (charging) throwLure(); else down('L') } else if (key === 'ArrowLeft' || key === 'a') { if (sea.phase === 'reel') wind('L') } else if (key === 'ArrowRight' || key === 'd') { if (sea.phase === 'reel') wind('R') } else if (key === 'ArrowUp') back()
    else if (key >= '1' && key <= '4') lure(LURES[key - 1].id)
  }
  const blur = () => { keys = {}; press = null }
  const hidden = () => { blur(); charging = null; if (document.hidden) { keep(); if (mode === 'playing') setMode('paused') } }
  const ears = [[window, 'keydown', onKey], [window, 'keyup', onKey], [window, 'blur', blur], [document, 'visibilitychange', hidden], [window, 'pagehide', keep], [canvas, 'pointerdown', onDown], [canvas, 'pointerup', onUp], [canvas, 'pointercancel', onUp]]
  ears.forEach(([on, what, does]) => on.addEventListener(what, does, { passive: what !== 'keydown' }))

  layout()
  const kept = read()
  fresh = !kept
  start(kept ?? newLog())
  raf = requestAnimationFrame(frame)
  return {
    begin, undo, back, lure,
    enter: () => { calmSea(); setMode('playing'); show(true) },
    down: (side) => { press = { on: t }; down(side) },
    up: () => { press = null; throwLure() },
    toggle: () => { if (mode === 'playing') { keep(); blur(); charging = null; setMode('paused') } else if (mode === 'paused') setMode('playing') },
    hold: (on) => { held = on; blur(); charging = null; show(true) },
    close() { keep(); cancelAnimationFrame(raf); view.stop(); ears.forEach(([on, what, does]) => on.removeEventListener(what, does)) },
  }
}
