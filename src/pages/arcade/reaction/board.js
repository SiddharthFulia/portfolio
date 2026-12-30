// The studio in motion. A balloon hangs, the light goes red, and at a moment
// nobody knows a needle bursts it. The press takes a photo, and the photo shows
// the water exactly as many milliseconds after the burst as the player needed.
import fillCanvas from '../../../components/arcade/fillCanvas'
import { COLOURS, answer, arm, early, hit, limitOf, newRun, result } from './rules'
import * as sound from './sound'
import { LIGHTS, drawRag, drawRig, drawSkin, drawWord, layStudio, paintStudio } from './studio'
import { BOX, balloon, water } from './water'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const RED = COLOURS[0].rgb, GREY = [58, 58, 66]
const ease = (v) => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t) }
// The moments that are ready beforehand, the coarse ones first.
const MOMENTS = [...Array.from({ length: 31 }, (_, i) => i * 16), ...Array.from({ length: 15 }, (_, i) => 512 + i * 32)]
const ORDER = MOMENTS.map((_, i) => i).sort((a, b) => (a % 4 ? a % 2 ? 2 : 1 : 0) - (b % 4 ? b % 2 ? 2 : 1 : 0) || a - b)

export default function makeBoard(canvas, host) {
  const ctx = canvas.getContext('2d')
  let lay = null, k = 1, raf = 0, last = 0, rooms = {}, skins = {}, frames = [], fine = 0
  let state = 'idle', run = null, dueAt = 0, goAt = 0, since = 0, armedAt = -9999, next = 0, prints = [], won = false, shown = null, was = 'idle', hum = null

  const fit = () => { lay = layStudio(canvas.clientWidth, canvas.clientHeight); rooms = {}; skins = {}; const s = Math.min(140, lay.u * k); if (s !== fine) { fine = s; frames = [] } }
  const stop = fillCanvas(canvas, (w, h, sharp) => { k = sharp; fit(); if (raf) draw(performance.now()) })
  const room = (name) => rooms[name] ??= paintStudio(lay, k, LIGHTS[name], { idle: 0.8, wait: 0.22, go: 1 }[name])
  const skin = (tint, name) => skins[tint + name] ??= balloon(lay.u * k, tint, name === 'wait' ? LIGHTS.wait : LIGHTS[name], { idle: 0.8, wait: tint === GREY ? 0.14 : 0.3, go: 1 }[name])

  const set = (s) => {
    was = state
    state = s
    since = performance.now()
    host.current.onState({ state, times: run ? [...run.times] : [], ink: run?.ink?.name })
  }
  const quiet = () => { hum?.stop(); hum = null }

  // ── The test ──
  function armNow() {
    dueAt = performance.now() + arm(run)
    armedAt = performance.now()
    next = 0
    shown = null
    quiet()
    hum = sound.hum()
    set('waiting')
  }
  const limit = () => limitOf(host.current.mode, host.current.cfg)
  function start() {
    run = newRun(host.current.mode, host.current.cfg)
    won = false
    prints = []
    host.current.onStart()
    armNow()
  }
  // The photo is the scene itself, cut out around the balloon.
  const part = () => { const w = Math.min(2.75, lay.w / lay.u - 0.02) * lay.u; return { x: lay.x - w / 2, y: lay.y - 0.66 * lay.u, w, h: w * 0.72 } }
  function print(ms, name) {
    const f = part(), wide = Math.round(Math.min(f.w * k, run.goal > 1 ? 560 : 1400)), pic = document.createElement('canvas')
    pic.width = wide
    pic.height = Math.round(wide * 0.72)
    draw(performance.now(), true)
    pic.getContext('2d').drawImage(canvas, f.x * k, f.y * k, f.w * k, f.h * k, 0, 0, wide, pic.height)
    prints.push({ gold: ms > 0 && ms < limit(), text: ms ? `${Math.round(ms)} ms` : name ? `It was ${name.toLowerCase()}` : 'Still whole', at: performance.now(), pic })
  }
  function end(name) {
    quiet()
    set(name)
    if (name !== 'done') return
    won = result(run) < limit()
    host.current.onEnd(result(run), won)
  }
  function press(at = performance.now()) {
    if (state === 'idle') { start(); return }
    if (state === 'done' || state === 'failed') { if (performance.now() - since > 400) start(); return }
    if (run.mode === 'stroop') return
    if (state === 'waiting') {
      quiet()
      sound.early()
      if (early(run)) { set('early'); next = performance.now() + 900 } else { print(); end('failed') }
    } else if (state === 'ready') {
      const ms = Math.max(1, Math.min(performance.now(), at) - goAt)
      shown = ms
      sound.shutter()
      const over = hit(run, ms)
      print(run.times.at(-1))
      if (over) end('done')
      else { set('between'); next = performance.now() + 700 }
    }
  }
  function choose(name, at = performance.now()) {
    if (state !== 'ready' || run.mode !== 'stroop') return
    const ms = Math.max(1, Math.min(performance.now(), at) - goAt), got = answer(run, name, ms)
    print(got === 'wrong' ? null : ms, run.ink.name)
    if (got === 'wrong') { sound.early(); end('failed'); return }
    sound.shutter()
    sound.bang()
    goAt = performance.now()
    if (got === 'done') end('done')
    else { set('between'); next = performance.now() + 700 }
  }
  function toReady() {
    quiet()
    run = null
    prints = []
    won = false
    shown = null
    set('idle')
  }

  // ── Where the photos lie ──
  // A print: the photo and below it a strip for the time, which stays readable on a
  // small one. A tiny one has only an edge there. `across` is the width for a height.
  const NAMED = 48, strip = (w) => (w < NAMED ? w * 0.04 : Math.max(15, w * 0.19)), card = (w) => ({ w, h: w * 0.7024 + strip(w) })
  const across = (h) => { const w = Math.min(h / 0.8924, (h - 15) / 0.7024); return w < NAMED ? Math.min(NAMED - 0.1, h / 0.7424) : w }
  function slot(i) {
    const n = Math.max(1, run?.goal ?? 1), low = lay.h - lay.table, rows = lay.tall && n > 5 ? 2 : 1, each = Math.ceil(n / rows)
    const w = Math.min((lay.w * 0.94) / each - 6, across((low * (lay.tall ? 0.66 : 0.58)) / rows - 6), 150), h = card(w).h
    return { x: lay.w / 2 + (i % each - (Math.min(each, n - Math.floor(i / each) * each) - 1) / 2) * (w + 6), y: lay.h - 6 - (rows - 1 - Math.floor(i / each) + 0.5) * (h + 6), w, turn: ((i * 37) % 7 - 3) * 0.008 }
  }
  const wide = () => lay.w > lay.h * 1.3
  // Where the photos lie at the end: beside the result, on an upright stage above it.
  function spread() {
    const top = lay.h < 420 || !wide() ? 72 : 0 // the switch of the tests stands there
    if (!wide()) { const h = Math.max(50, lay.h * 0.965 - host.current.resultHeight() - 10 - top); return { x: lay.w / 2, y: top + h / 2, w: lay.w * 0.92, h } }
    const w = Math.min(lay.w * 0.56, (lay.h - top) * 1.02)
    return { x: lay.w * 0.33, y: (lay.h + top) / 2, w, h: card(w).h }
  }
  function big() {
    const { x, y, w, h } = spread()
    return { x, y, w: Math.min(w, across(h)), turn: -0.022 }
  }
  // At the end of many tries they all lie side by side.
  function sheet(i) {
    const { x, y, w: W, h: H } = spread(), n = prints.length
    let cols = 1, size = 0
    for (let c = 1; c <= n; c++) { const s = Math.min(W / c - 8, across(H / Math.ceil(n / c) - 8)); if (s > size) { size = s; cols = c } }
    const rows = Math.ceil(n / cols), row = Math.floor(i / cols), inRow = Math.min(cols, n - row * cols), h = card(size).h
    return { x: x + (i % cols - (inRow - 1) / 2) * (size + 8), y: y + (row - (rows - 1) / 2) * (h + 8), w: size, turn: ((i * 37) % 7 - 3) * 0.007 }
  }

  // ── Picture ──
  const moment = (t) => {
    let i = 0
    while (i < MOMENTS.length - 1 && MOMENTS[i + 1] <= t) i++
    for (let d = 0; d < MOMENTS.length; d++) { if (frames[i - d]) return frames[i - d]; if (frames[i + d]) return frames[i + d] }
    return frames[i] = water(MOMENTS[i], fine, LIGHTS.go)
  }
  const blit = (pic, a = 1) => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = a; ctx.drawImage(pic, 0, 0); ctx.globalAlpha = 1; ctx.setTransform(k, 0, 0, k, 0, 0) }

  // `bare`: the scene for a photo, without words and prints.
  function draw(now, bare = false) {
    if (!lay) return
    const { u, x, y } = lay, still = calm.matches, stroop = host.current.mode === 'stroop'
    const lit = state === 'ready' || state === 'between' || state === 'done' || (state === 'failed' && stroop), dark = state === 'waiting' || state === 'early' || (state === 'failed' && !stroop)
    const name = lit ? 'go' : dark ? 'wait' : 'idle', mix = dark ? ease((now - armedAt) / 240) : 1
    if (mix < 1) blit(room(was === 'between' ? 'go' : 'idle'))
    blit(room(name), mix)

    const burst = !stroop ? (state === 'ready' ? shown ?? now - goAt : state === 'between' || state === 'done' ? shown : null) : state === 'between' || state === 'done' ? now - goAt : null
    const tint = stroop ? (lit ? run.ink.rgb : state === 'idle' ? RED : GREY) : RED
    if (burst === null || burst === undefined) {
      // A new balloon comes down from above, swings a little, and trembles.
      const come = state === 'waiting' && !still ? 1 - ease((now - armedAt) / 380) : 0, dy = -come * u * 1.75, wait = state === 'waiting' ? Math.min(1, (now - armedAt) / 1600) : 0
      const dx = still ? 0 : Math.sin(now / 1300) * u * 0.006 + (come ? 0 : Math.sin(now / 17) * wait * u * 0.0032)
      drawRig(ctx, lay, dy, 0, true, name === 'wait' ? 0.25 : 0.9)
      const pic = skin(tint, name)
      ctx.save(); ctx.translate(dx, 0)
      ctx.drawImage(pic, x - pic.width / k / 2, y - u * 0.5 + dy, pic.width / k, pic.height / k)
      if (stroop && state === 'ready') drawWord(ctx, lay, dy, run.word.name)
      if (stroop && state === 'failed') drawWord(ctx, lay, dy, run.word.name)
      ctx.restore()
      mirror(pic, dy)
    } else {
      drawRig(ctx, lay, 0, Math.min(1, burst / 12), false, 1)
      if (!still || bare) {
        ctx.drawImage(bare ? water(burst, Math.min(260, u * k), LIGHTS.go) : moment(burst), x + BOX.x * u, y + BOX.y * u, BOX.w * u, BOX.h * u)
        drawSkin(ctx, lay, skin(tint, 'go'), burst)
      }
      drawRag(ctx, lay, tint, still && !bare ? 900 : burst)
    }
    if (bare) return
    if (state === 'waiting' || (state === 'ready' && stroop)) focus(now)
    words(now)
    cards(now)
  }
  const mirror = (pic, dy) => {
    const { u, x, y, table } = lay, H = pic.height / k, top = 2 * table - (y - u * 0.5 + dy) - H
    if (top > lay.h) return
    ctx.save(); ctx.beginPath(); ctx.rect(0, table, lay.w, lay.h - table); ctx.clip()
    ctx.globalAlpha = 0.16; ctx.translate(0, 2 * table); ctx.scale(1, -1); ctx.drawImage(pic, x - pic.width / k / 2, y - u * 0.5 + dy, pic.width / k, H)
    ctx.restore()
  }
  // The marks of a viewfinder draw close.
  const focus = (now) => {
    const { u, x, y } = lay, t = calm.matches ? 1 : ease((now - armedAt - 260) / 700), r = u * (0.98 - t * 0.3), arm2 = u * 0.13
    ctx.strokeStyle = `rgba(255,255,255,${0.25 + t * 0.5})`; ctx.lineWidth = Math.max(2, u * 0.012); ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    for (const a of [-1, 1]) for (const b of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + a * (r - arm2), y + b * r); ctx.lineTo(x + a * r, y + b * r); ctx.lineTo(x + a * r, y + b * (r - arm2)); ctx.stroke() }
  }
  const words = (now) => {
    const owed = host.current.cfg.falseStartPenalty, stroop = host.current.mode === 'stroop'
    const text = state === 'idle' ? 'Press to start' : state === 'waiting' ? 'Wait' : state === 'early' ? (owed ? `Too early, ${owed} ms more` : 'Too early') : state === 'ready' ? (stroop ? 'Which colour?' : 'Now') : ''
    if (!text) return
    const low = lay.h - lay.table, many = (run?.goal ?? (host.current.mode === 'single' ? 1 : 2)) > 1, size = Math.min(low * (many ? 0.24 : 0.34), lay.w * 0.085, 60)
    ctx.font = `800 ${size}px Poppins, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    const fits = Math.min(1, (lay.w * 0.92) / ctx.measureText(text).width)
    if (fits < 1) ctx.font = `800 ${size * fits}px Poppins, sans-serif`
    ctx.globalAlpha = Math.min(1, (now - since) / 90 + 0.3)
    ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 14 * k
    ctx.fillStyle = state === 'early' ? '#ffb36b' : state === 'ready' ? '#c9ffe2' : '#f3f5fa'
    ctx.fillText(text, lay.w / 2, lay.table + low * (many ? 0.21 : 0.48))
    ctx.shadowBlur = 0; ctx.globalAlpha = 1
  }
  const cards = (now) => {
    const over = state === 'done' || state === 'failed'
    if (over) { ctx.fillStyle = `rgba(5,6,10,${0.72 * ease((now - since - 120) / 300)})`; ctx.fillRect(0, 0, lay.w, lay.h) }
    if (won && !calm.matches) scraps((now - since - 300) / 1000)
    prints.forEach((p, i) => {
      const own = over ? (prints.length > 1 ? sheet(i) : big()) : slot(i), newest = i === prints.length - 1
      // The newest starts right over the scene it shows; the others leave their place on the table.
      const f = part(), from = newest ? { x: lay.x, y: f.y + f.h / 2 + f.w * 0.082, w: f.w / 0.92, turn: 0 } : over ? slot(i) : own
      const t = calm.matches ? 1 : newest ? ease((now - p.at - 110) / 460) : over ? ease((now - since - 160 - i * 25) / 420) : 1, at = (key) => from[key] + (own[key] - from[key]) * t
      paper(p, at('x'), at('y'), at('w'), at('turn'))
    })
  }
  // In time: scraps of the balloon and gold paper come down once.
  const SCRAPS = ['#ffd45e', '#e82834', '#fff1c4', '#f0a92c']
  const scraps = (t) => {
    if (t < 0 || t > 5) return
    const size = Math.max(5, lay.u * 0.045)
    for (let i = 0; i < 54; i++) {
      const a = (i * 0.618) % 1, b = (i * 0.377) % 1, y = (t - b * 1.1) * lay.h * (0.34 + a * 0.22) - size, x = ((i * 0.7548) % 1) * lay.w + Math.sin(t * 2.1 + i) * size * 1.6
      if (y < -size || y > lay.h + size) continue
      ctx.save(); ctx.translate(x, y); ctx.rotate(t * (1 + a * 2) + i); ctx.scale(1, 0.25 + 0.75 * Math.abs(Math.sin(t * 3.2 + i)))
      ctx.fillStyle = SCRAPS[i % 4]; ctx.fillRect(-size / 2, -size * 0.35, size, size * 0.7)
      ctx.restore()
    }
  }
  // A photo taken in time has a golden edge.
  const gold = (h) => { const g = ctx.createLinearGradient(0, -h / 2, h * 0.3, h / 2); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.45, '#ffd45e'); g.addColorStop(1, '#eea92a'); return g }
  const paper = (p, x, y, w, turn) => {
    const { h } = card(w), m = w * 0.04, inner = w * 0.92
    ctx.save(); ctx.translate(x, y); ctx.rotate(turn)
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = Math.min(26, w * 0.08) * k; ctx.shadowOffsetY = w * 0.02 * k
    ctx.fillStyle = p.gold ? gold(h) : '#f6f4ee'; ctx.fillRect(-w / 2, -h / 2, w, h)
    ctx.shadowColor = 'transparent'
    ctx.drawImage(p.pic, -inner / 2, -h / 2 + m, inner, inner * 0.72)
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = Math.max(0.5, w * 0.002); ctx.strokeRect(-inner / 2, -h / 2 + m, inner, inner * 0.72)
    if (w >= NAMED) { const size = Math.max(12, w * (w > 200 ? 0.082 : 0.13)); ctx.fillStyle = '#23262e'; ctx.font = `700 ${size}px Poppins, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.text, 0, h / 2 - strip(w) / 2 + size * 0.08) }
    ctx.restore()
  }

  // ── Clock ──
  const frame = () => {
    raf = requestAnimationFrame(frame)
    const now = performance.now()
    if (document.hidden) return
    if (state === 'waiting' && now >= dueAt) {
      // The clock starts with the picture that shows the burst.
      goAt = performance.now()
      quiet()
      if (run.mode === 'stroop') sound.shutter(); else { sound.bang(); sound.splash(0.17) }
      set('ready')
    } else if ((state === 'between' || state === 'early') && now >= next) armNow()
    if (state === 'waiting') hum?.to(0.05 * Math.min(1, (now - armedAt) / 1400), 120 + Math.min(1, (now - armedAt) / 1600) * 90)
    draw(now)
    // Whatever time is left paints the water for the next burst.
    if (state !== 'ready' && lay && !calm.matches) { const i = ORDER.find((i) => !frames[i]); if (i !== undefined && now - last < 40) frames[i] = water(MOMENTS[i], fine, LIGHTS.go) }
    last = now
  }
  const down = (e) => { if (!e.button) { e.preventDefault(); press(e.timeStamp) } }
  // A try nobody could see is made again.
  const seen = () => { if (document.hidden) quiet(); else if (state === 'waiting' || state === 'ready') armNow() }
  canvas.addEventListener('pointerdown', down)
  document.addEventListener('visibilitychange', seen)
  raf = requestAnimationFrame(() => { for (const n of ['idle', 'wait', 'go']) { room(n); skin(RED, n) } frame() })

  return {
    press, choose, start, toReady,
    close() { cancelAnimationFrame(raf); quiet(); stop(); canvas.removeEventListener('pointerdown', down); document.removeEventListener('visibilitychange', seen) },
  }
}
