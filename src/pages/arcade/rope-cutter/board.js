// The greenhouse under the hands of the player: strokes, keys, loop, picture
// and sound.
//
//   const board = makeBoard(canvas, area, host)
//   host.current = { cfg, shut, got, onMode, onShow, onNote, onLevel, onClear, onAgain }
//   board.begin(level)   a new run · board.retry()   the same level once more
//   board.toggle()       pause, go on
//
// modes: playing, paused, over, won
import { glow, textSize } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { fixedSteps } from '../../../components/arcade/fixedSteps'
import strike from '../../../components/arcade/matter'
import { getSfx } from '../../../components/arcade/sfx'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { drawFlower, drawPot, hueOf } from './flowers.js'
import { BENCH, SILL, paintHouse, seasonOf } from './house.js'
import { drawBubble, drawBulb, drawHook, drawShears, drawSwipe, drawTwine, drawWater, motes } from './parts.js'
import { H, LEVELS, W, cut, holds, newLevel, pop, snip, step } from './rules.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)'), mouse = window.matchMedia('(hover: hover)'), coarse = window.matchMedia('(pointer: coarse)')
const TAU = Math.PI * 2
const mix = (a, b, t) => a + (b - a) * t
const NOTES = [523.25, 659.25, 783.99, 987.77, 1174.66, 1318.5]

export default function makeBoard(canvas, area, host) {
  const ctx = canvas.getContext('2d'), sfx = getSfx(), feel = makeFeel(), due = fixedSteps()
  const view = stageCanvas(canvas, W, H, { box: [44, 4, 512, 524], up: 0.55, redraw: () => { note(); draw(1) } })
  // The hint of the page stands where pot, drops and bubbles stay in sight: under
  // the bench, else on the wall beside the pot. Where neither is free there is none.
  const note = () => {
    if (!s) return
    const { dot } = view, [x] = s.pot, pot = Math.max(16, s.cfg.mouthWidth || 30) + 4, low = BENCH + 13, line = coarse.matches ? 192 : 370 // px in one line
    const things = [[x, 463, pot, 24], ...s.drops.map((d) => [d.x, d.y, 13, 15]), ...s.bubbles.map((b) => [b.x, b.y, b.r + 2, b.r + 2])]
    const beside = (side) => ({ x: x + side * (pot + 14), y: (SILL + BENCH) / 2 + 8, wide: (side < 0 ? x - view.left : view.right - x) / dot - (pot + 14) / dot - 8, shift: (side - 1) / 2 })
    const under = { x: view.left + view.w / 2, y: (low + Math.min(view.bottom, low + 90 * dot)) / 2, wide: view.w / dot - 16, shift: -0.5 }
    const at = [...((view.bottom - low) / dot >= 44 ? [under] : []), ...(x >= W / 2 ? [-1, 1] : [1, -1]).map(beside)].find((p) => {
      const w = Math.min(p.wide, line) * dot, h = (p.wide < line ? 30 : 20) * dot, mid = p.x + (p.shift + 0.5) * w
      return p.wide >= 132 && p.y + h <= view.bottom && things.every(([a, b, rx, ry]) => Math.abs(a - mid) > rx + w / 2 || Math.abs(b - p.y) > ry + h)
    })
    host.current.onNote(Boolean(at))
    if (at) for (const [k, v] of Object.entries({ x: `${(at.x - view.left) / dot}px`, y: `${(at.y - view.top) / dot}px`, wide: `${at.wide}px`, shift: `${at.shift * 100}%` })) area.style.setProperty(`--note-${k}`, v)
  }
  const creak = sfx.going({ filterFreq: 330, filterQ: 8 }), dust = motes(26)
  let s, look, mode = '', last = 0, ended = 0, raf = 0, shown = '', base = 0
  let finger = null // { id, at }
  let pointer = null // where the mouse is, for the shears

  const setMode = (m) => { if (m !== mode) { mode = m; area.style.cursor = m === 'playing' && mouse.matches ? 'none' : ''; host.current.onMode(m) } }
  const show = () => {
    const ui = { level: s.i, score: base + s.score, got: s.got, caught: s.caught, touched: look.touched }
    const text = JSON.stringify(ui)
    if (text !== shown) { shown = text; host.current.onShow(ui) }
  }
  const load = (level) => {
    s = newLevel(level, host.current.cfg)
    look = {
      t: 0, touched: look?.touched ?? false, trail: [], snips: [], turn: 0, grown: null, falls: 0, moved: false, took: 0, shook: 0, pick: null, light: calm.matches ? 0 : 1,
      sill: LEVELS.map((_, i) => (host.current.got[i] === undefined ? 0 : host.current.got[i] + 1)),
      sign: { t: 0, title: LEVELS[level].name, text: `Level ${level + 1}`, life: 110 },
    }
    note()
    host.current.onLevel(level)
    setMode('playing')
    show()
  }
  const begin = (level = 0) => { base = 0; feel.clear(); load(level) }
  const retry = () => { feel.clear(); load(s.i) }
  const knock = (power) => { feel.knock(power); look.shook = 30 }

  /* ── What happened: seen and heard ───────────────── */
  const on = {
    cut(l) {
      look.moved = true // from here on time counts
      const x = (l.a.x + l.b.x) / 2, y = (l.a.y + l.b.y) / 2, a = Math.atan2(l.b.y - l.a.y, l.b.x - l.a.x), pull = Math.hypot(s.bulb.x - s.bulb.px, s.bulb.y - s.bulb.py)
      strike('steel', 0.34, { size: 0.62 }); strike('steel', 0.2, { size: 0.9, delay: 0.035 })
      sfx.noise({ dur: 0.07, gain: 0.09, filterFreq: 2600, sweep: -1200, filter: 'bandpass' }); sfx.beep({ freq: 236 - l.k * 7, type: 'triangle', dur: 0.2, gain: 0.05 + Math.min(0.05, pull * 0.006), sweep: -90 }); sfx.buzz(14)
      feel.sparks(x, y, { color: ['#ecc98a', '#b5813f', '#7d5425'], n: 11, speed: 1.9, size: 1.5, life: 32, fall: 0.07 })
      look.snips.push({ x, y, a: a + Math.PI / 2, t: 0 })
    },
    pop(b) {
      look.moved = true
      sfx.noise({ dur: 0.05, gain: 0.08, filterFreq: 4200, filter: 'highpass' }); sfx.beep({ freq: 620, type: 'sine', dur: 0.09, gain: 0.08, sweep: 900 }); sfx.buzz(8)
      feel.ring(b.x, b.y, { color: '#ffffff', r: b.r * 1.5, life: 16, width: 2.6 }); feel.sparks(b.x, b.y, { color: ['#8fd6ef', '#d3a2e8', '#ffffff'], n: 16, speed: 2.6, size: 1.9, life: 24, fall: 0.08 })
    },
    held() { [392, 494, 587].forEach((freq, i) => sfx.beep({ freq, type: 'sine', dur: 0.16, gain: 0.05, sweep: 60, delay: i * 0.06 })) },
    drop(d) {
      sfx.beep({ freq: 1250, type: 'sine', dur: 0.07, gain: 0.1, sweep: -700 }); sfx.beep({ freq: 700, type: 'sine', dur: 0.12, gain: 0.08, sweep: 900, delay: 0.07 }); strike('bell', 0.4, { at: NOTES[1 + s.got], delay: 0.05 }); sfx.buzz(10)
      feel.ring(d.x, d.y, { color: '#3fa6e6', r: 40, life: 22, width: 3 }); feel.sparks(d.x, d.y, { color: ['#3fa6e6', '#bfe9ff', '#0f62ad'], n: 22, speed: 3, size: 2.2, life: 30, fall: 0.1 })
      feel.say(d.x, d.y - 18, '+500', { color: '#c9efff', size: Math.max(16, 15 * view.dot), life: 56 })
    },
    caught(got) {
      look.grown = { t: 0, from: [s.bulb.x, s.bulb.y], turn: look.turn, heads: got + 1 }
      strike('felt', 0.95); strike('stone', 0.42, { size: 1.5, delay: 0.02 }); sfx.noise({ dur: 0.16, gain: 0.09, filterFreq: 620 }); sfx.buzz([24, 30, 14])
      NOTES.slice(0, 3 + got).forEach((at, i) => strike('bell', 0.55, { at, delay: 0.42 + i * 0.11 }))
      knock(1.6); feel.sparks(s.pot[0], s.pot[1], { color: ['#5a3b22', '#8a6540', '#3a2415'], n: 26, speed: 3.2, size: 2.6, life: 34, fall: 0.14, dir: -Math.PI / 2, wide: 2.2 })
      feel.say(s.pot[0] + (s.pot[0] > 300 ? -96 : 96), s.pot[1] + 2, `+${(1000 + got * 500).toLocaleString()}`, { color: '#ffe7a3', size: Math.max(20, 18 * view.dot), life: 70 })
      look.sign = { t: calm.matches ? 0 : -36, title: `${LEVELS[s.i].name} in bloom`, text: got ? `With ${got} ${got === 1 ? 'drop' : 'drops'} of water` : 'It grew without a drop', more: host.current.onClear(s.i, got, (look.took * 1000) / 60).text, life: 200 }
    },
    over(how) {
      if (how === 'lost') { look.falls = 1; strike('felt', 0.8, { size: 1.3 }); strike('wood', 0.3, { size: 1.6 }); sfx.buzz(30); if (view.bottom > H + 50) feel.sparks(s.bulb.x, H + 72, { color: ['#d18a48', '#8f4c22', '#d9c39a'], n: 14, speed: 2.4, size: 2.2, life: 30, fall: 0.12, dir: -Math.PI / 2, wide: 2.4 }); return }
      if (s.i + 1 < LEVELS.length) { base += s.score; load(s.i + 1) } else { ended = last; setMode('won') }
    },
  }
  const tell = (what, ...more) => on[what](...more)

  /* ── One frame ───────────────────────────────────── */
  // What the keys can choose: every twine that holds and every bubble, from left to right.
  const targets = () => {
    const list = s.twines.map((chain, r) => ({ r, link: s.links.find((l) => l.twine === r && l.k === Math.ceil(chain.length * 0.55)) })).filter(({ r }) => holds(s, r)).map(({ r, link }) => ({ id: `t${r}`, link, x: (link.a.x + link.b.x) / 2, y: (link.a.y + link.b.y) / 2 }))
    s.bubbles.forEach((bubble, i) => { if (bubble.whole) list.push({ id: `b${i}`, bubble, x: bubble.x, y: bubble.y }) })
    return list.sort((a, b) => a.x - b.x)
  }
  const move = (n) => {
    look.t += n; look.sign.t += n; look.shook -= n
    if (look.light > 0) look.light = Math.max(0, look.light - n / 24)
    if (look.falls && mode === 'playing' && (look.falls += n) > 34) { ended = last; strike('bell', 0.35, { at: 392 }); strike('bell', 0.35, { at: 329.6, delay: 0.16 }); setMode('over') }
    look.trail = look.trail.filter((p) => (p.left -= n / 14) > 0); look.snips = look.snips.filter((p) => (p.t += n) < 20)
    if (look.grown) look.grown.t += n
    // The tip of the bulb looks to where it hangs; when it falls it tumbles.
    const { bulb } = s, up = s.twines.map((chain, r) => (holds(s, r) ? chain.at(-2) : null)).filter(Boolean)
    if (up.length) { const x = up.reduce((a, p) => a + p.x - bulb.x, 0), y = up.reduce((a, p) => a + p.y - bulb.y, 0), to = Math.atan2(x, -y); look.turn += Math.atan2(Math.sin(to - look.turn), Math.cos(to - look.turn)) * Math.min(1, 0.22 * n) } else look.turn += (bulb.x - bulb.px) * 0.016 * n
    const speed = Math.hypot(bulb.x - bulb.px, bulb.y - bulb.py)
    creak.to(up.length && speed > 1.2 && !s.caught && mode === 'playing' ? Math.min(0.05, speed * 0.0062) : 0, 250 + speed * 22)
  }
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const gone = Math.min(3, (now - last) / (1000 / 60)), steps = due(now)
    last = now
    if (mode === 'paused' || host.current.shut || !gone) { creak.to(0); return }
    if (s.cfg !== host.current.cfg) { s.cfg = host.current.cfg; note() }
    const free = feel.steps(gone), was = s
    if (mode === 'playing' && free) for (let i = 0; i < steps && s === was; i++) step(s, tell)
    if (mode === 'playing' && look.moved && !s.caught) look.took += gone
    move(gone)
    draw(mode === 'playing' && free && !s.over ? due.part : 1)
    show()
  }

  /* ── The picture ─────────────────────────────────── */
  const drawTwines = (part) => {
    s.twines.forEach((chain, r) => {
      const cuts = s.links.filter((l) => l.twine === r && l.cut).map((l) => l.k), whole = !cuts.length
      let from = 0
      for (const at of [...cuts, chain.length]) {
        const run = chain.slice(from, at)
        if (run.length > 1 || from === 0) {
          const line = run.map((p) => [mix(p.px, p.x, p.inv ? part : 1), mix(p.py, p.y, p.inv ? part : 1)])
          if (line.length === 1) line.push([line[0][0] + 1, line[0][1] + 9])
          if (!(s.caught && at === chain.length && !whole)) drawTwine(ctx, line, from > 0, at < chain.length, whole)
        }
        from = at
      }
    })
  }
  const drawGrowing = () => { // pot, bulb and flower, from back to front
    const [x, y] = s.pot, half = Math.max(16, s.cfg.mouthWidth || 30), g = look.grown
    ctx.fillStyle = 'rgba(44,30,14,0.32)'; ctx.beginPath(); ctx.ellipse(x - 12, BENCH - 1.5, half * 0.9 + 8, 4.4, 0, 0, TAU); ctx.fill()
    ctx.save(); ctx.translate(x, y); drawPot(ctx, half, true); ctx.restore()
    if (g) {
      const t = calm.matches ? 999 : g.t, q = Math.min(1, t / 11), hop = g.from[1] > y - 8 ? 34 : 8, sink = Math.max(0, Math.min(1, (t - 11) / 18))
      if (sink < 1) drawBulb(ctx, mix(g.from[0], x, q), mix(g.from[1], y - 4, q) - Math.sin(q * Math.PI) * hop + sink * 24, g.turn * (1 - q), false, 1 - sink * 0.35)
      const grow = Math.max(0, Math.min(1, (t - 14) / 46)), sway = calm.matches ? 0 : Math.sin(look.t * 0.05) * 0.014
      if (grow > 0) { glow(ctx, x, y - 50 * grow, 90 * grow, '#fff3b8', 0.55 * grow); ctx.save(); ctx.translate(x, y + 2); ctx.rotate(sway); ctx.scale(1.18, 1.18); drawFlower(ctx, s.i, grow, g.heads); ctx.restore() }
      if (g.t > 74 && !g.petals) { g.petals = true; feel.sparks(x, y - 74, { color: [hueOf(s.i), '#fff3b8', '#ffffff'], n: 26, speed: 2.4, size: 2.6, life: 46, fall: 0.03 }) }
    }
    ctx.save(); ctx.translate(x, y); drawPot(ctx, half); ctx.restore()
  }
  const drawSign = () => {
    const { t, title, text, more, life } = look.sign
    if (t < 0 || t > life) return
    const big = Math.min(34 * view.dot, view.w * 0.08, view.h * 0.07), x = view.left + view.w / 2, y = view.top + Math.max(view.h * 0.2, 98 * view.dot)
    ctx.save(); ctx.globalAlpha = Math.min(1, calm.matches ? 1 : t / 12, (life - t) / 20); ctx.textAlign = 'center'; ctx.lineJoin = 'round'
    for (const [words, size, dy, weight] of [[title, big, 0, 800], [text, Math.max(big * 0.5, 14 * view.dot), big * 0.86, 600], [more, Math.max(big * 0.5, 14 * view.dot), big * 0.86 + Math.max(big * 0.62, 18 * view.dot), 700]]) {
      if (!words) continue
      ctx.font = `${weight} ${textSize(ctx, size)}px Poppins, sans-serif`; ctx.lineWidth = size * 0.3; ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.strokeText(words, x, y + dy); ctx.fillStyle = '#12463a'; ctx.fillText(words, x, y + dy)
    }
    ctx.restore()
  }

  function draw(part) {
    if (!look) return
    const season = seasonOf(s.i), house = () => view.stamp(ctx, 'house', `${season} ${look.sill}`, (g) => paintHouse(g, view, season, look.sill)), t = calm.matches ? 0 : look.t
    house()
    feel.before(ctx, view)
    if (look.shook > 0) house() // the picture moves a little: what is behind its edge
    if (!calm.matches) for (const d of dust) { const x = view.left + ((d.x + look.t * 0.0004 * d.s) % 1) * view.w, y = view.top + ((d.y + look.t * 0.0003 * d.s) % 1) * (BENCH - view.top), a = 0.4 + 0.4 * Math.sin(look.t * 0.02 + d.a); ctx.fillStyle = `rgba(255,252,232,${a * 0.8})`; ctx.beginPath(); ctx.arc(x, y, 0.9 + d.s, 0, TAU); ctx.fill() }
    for (const { hook } of LEVELS[s.i].twines) drawHook(ctx, ...hook)
    s.drops.forEach((d, i) => { if (!d.taken && !s.caught) drawWater(ctx, d.x, d.y, t + i * 40) })
    const { bulb } = s, x = mix(bulb.px, bulb.x, part), y = mix(bulb.py, bulb.y, part), bound = s.twines.some((_, r) => holds(s, r))
    const falls = !bound && !s.caught && y > 300
    if (falls) { ctx.fillStyle = `rgba(44,30,14,${0.3 * Math.min(1, (y - 300) / 160)})`; ctx.beginPath(); ctx.ellipse(x - 8, BENCH - 2, 16, 3.4, 0, 0, TAU); ctx.fill() }
    drawGrowing()
    drawTwines(part)
    if (!s.caught && (y < H + 78 || view.bottom < H + 60)) drawBulb(ctx, x, Math.min(y, H + 66), look.turn, bound)
    for (const b of s.bubbles) if (b.whole) drawBubble(ctx, b, b.x, b.y, t)
    if (!(pointer && !look.pick && mouse.matches)) for (const c of look.snips) drawShears(ctx, c.x - Math.cos(c.a) * 12, c.y - Math.sin(c.a) * 12, c.a, Math.max(0, 1 - c.t / 5), 0.9 * Math.min(1, (20 - c.t) / 7))
    drawSwipe(ctx, look.trail, view.dot)
    if (mode === 'playing' && !s.caught && !look.falls) {
      const list = look.pick ? targets() : [], at = list.find((o) => o.id === look.pick)
      if (at) { const wait = calm.matches ? 0 : Math.sin(look.t * 0.12) * 2; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(at.x, at.y, at.bubble ? at.bubble.r + 6 : 13, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#c0332a'; ctx.lineWidth = 2; ctx.stroke(); drawShears(ctx, at.x - 24 + wait - (at.bubble ? at.bubble.r : 0), at.y, 0, 0.9, 1) }
      if (pointer && !look.pick && mouse.matches) { const a = -2.3, size = Math.max(1, view.dot * 1.3); drawShears(ctx, pointer[0] - Math.cos(a) * 19 * size, pointer[1] - Math.sin(a) * 19 * size, a, finger ? 0.12 : 0.8, size) }
    }
    feel.after(ctx)
    drawSign()
    if (look.light > 0) { ctx.fillStyle = `rgba(247,253,248,${look.light ** 1.4})`; ctx.fillRect(view.left, view.top, view.w, view.h) }
  }

  /* ── Hands ───────────────────────────────────────── */
  const press = (e) => {
    if (e.button || mode !== 'playing' || finger || host.current.shut || look.falls) return
    const at = view.at(e)
    finger = { id: e.pointerId, at }; look.touched = true; look.pick = null
    look.trail = [{ x: at[0], y: at[1], left: 1 }]
    if (!s.caught) pop(s, ...at, tell)
  }
  const drag = (e) => {
    if (e.pointerType === 'mouse') { pointer = view.at(e); if (e.target !== canvas && !area.contains(e.target)) pointer = null }
    if (finger?.id !== e.pointerId || mode !== 'playing') return
    // Every spot the browser has seen since the last event: a fast stroke bends.
    for (const p of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      const from = finger.at, to = view.at(p)
      if (from[0] === to[0] && from[1] === to[1]) continue
      finger.at = to
      look.trail.push({ x: to[0], y: to[1], left: 1 }); if (look.trail.length > 40) look.trail.shift()
      if (!s.caught) { cut(s, ...from, ...to, tell); pop(s, ...to, tell) }
    }
  }
  const lift = (e) => { if (finger?.id === e.pointerId) finger = null }
  const KEYS = { ArrowLeft: -1, KeyA: -1, ArrowUp: -1, ArrowRight: 1, KeyD: 1, ArrowDown: 1, Enter: 0, Space: 0, Escape: 9 }
  const key = (e) => {
    const what = KEYS[e.code]
    if (what === undefined || e.ctrlKey || e.metaKey || e.altKey || mode === 'paused' || host.current.shut || e.target.closest?.('button, a, input') || document.querySelector('[role="dialog"]')) return
    e.preventDefault()
    if (e.repeat) return
    if (mode !== 'playing') { if (what === 0 && last - ended > 700) host.current.onAgain(); return }
    if (what === 9) { look.pick = null; return }
    if (s.caught || look.falls) return
    look.touched = true
    const list = targets(), i = list.findIndex((o) => o.id === look.pick)
    if (!list.length) return
    if (i < 0) { look.pick = list[what < 0 ? list.length - 1 : 0].id; sfx.tick(); return } // the first press shows what is chosen
    if (what) { look.pick = list[(i + what + list.length) % list.length].id; sfx.tick(); return }
    const { link, bubble } = list[i]
    if (link) snip(link, tell); else pop(s, bubble.x, bubble.y, tell)
    look.pick = list[i + 1]?.id ?? list[i - 1]?.id ?? null
  }
  const still = (e) => e.preventDefault() // or Chrome swallows the tap that follows a flick
  const letGo = () => { finger = null }
  const pause = () => { if (mode === 'playing') { letGo(); setMode('paused') } }
  const away = () => { if (document.hidden) pause() }
  const wired = [[window, 'keydown', key], [area, 'pointerdown', press], [area, 'touchstart', still], [window, 'pointermove', drag], [window, 'pointerup', lift], [window, 'pointercancel', lift], [window, 'blur', letGo], [document, 'visibilitychange', away]]
  wired.forEach(([to, what, does]) => to.addEventListener(what, does, { passive: !/keydown|touchstart/.test(what) }))

  raf = requestAnimationFrame((now) => { last = now; if (look) frame(now) })
  return {
    begin,
    retry,
    pause,
    toggle: () => { if (mode === 'playing') pause(); else if (mode === 'paused') setMode('playing') },
    close() { cancelAnimationFrame(raf); creak.stop(); view.stop(); wired.forEach(([to, what, does]) => to.removeEventListener(what, does)) },
  }
}
