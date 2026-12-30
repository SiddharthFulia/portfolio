// The deck in motion: who looks out of which hatch, the mallet, the weather and
// the camera. The rules are in rules.js, React only hears what it has to show.
import fillCanvas from '../../../components/arcade/fillCanvas'
import makeFeel from '../../../components/arcade/feel'
import { pick } from '../../../components/arcade/scenery'
import { bunting, drawSea, holeAt, layDeck, lid, paintDeck } from './deck'
import mallet from './mallet'
import octopus, { COATS, GOLD, forgetPaints } from './octopus'
import { WIDE_AT, inWide, newRound, pass, strike } from './rules'
import * as sound from './sound'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const clamp = (v) => Math.max(0, Math.min(1, v))
const ease = (v) => { const t = clamp(v); return t * t * (3 - 2 * t) }
const spring = (v) => { const t = clamp(v) - 1; return 1 + 2.4 * t * t * t + 1.4 * t * t } // a little too far, then back
const FIRST = Array.from({ length: 9 }, (_, i) => inWide(i))
const KEYS = { q: 0, w: 1, e: 2, a: 3, s: 4, d: 5, z: 6, x: 7, c: 8, 7: 0, 8: 1, 9: 2, 4: 3, 5: 4, 6: 5, 1: 6, 2: 7, 3: 8 }
const PULL = 1150 // ms the camera takes to show the whole deck

export default function makeBoard(canvas, host) {
  const ctx = canvas.getContext('2d'), feel = makeFeel(), ambient = sound.sea()
  let lay = null, k = 1, near = null, far = null
  let mode = 'ready', run = null, ended = 0, wonAt = -1
  let clock = 0, last = 0, raf = 0, told = ''
  let cam = 0, camTo = 0, camAt = 0, rough = 0
  let figures = [], covers = [], rain = []
  const hand = { x: 0, y: 0, seen: false, mouse: false, hole: 2, keys: false, hitAt: -9999, at: [0, 0] }
  const held = {}

  // ── Size and still pictures ──
  const picture = (part, wide) => {
    const c = document.createElement('canvas'), g = c.getContext('2d'), z = (canvas.width / lay.w) * (wide ? 1 : lay.near.k)
    c.width = canvas.width
    c.height = canvas.height
    g.setTransform(z, 0, 0, z, -part.x * z, -part.y * z)
    paintDeck(g, lay, (i) => !wide && !FIRST.includes(i))
    return c
  }
  const whole = () => ({ x: 0, y: 0, w: lay.w, h: lay.h })
  const stop = fillCanvas(canvas, (w, h, sharp) => {
    lay = layDeck(w, h)
    k = sharp
    near = far = null
    forgetPaints(ctx)
    rain = Array.from({ length: 70 }, (_, i) => [pick(i) * w, pick(i + 100), 0.7 + pick(i + 200) * 0.6])
    if (raf) draw()
  })

  // ── Who looks out ──
  const show = (i, one, state = 'up') => {
    figures = figures.filter((f) => f.i !== i)
    const f = { i, one, state, from: clock, coat: one.golden ? GOLD : COATS[one.id % 4], hue: one.id }
    figures.push(f)
    return f
  }
  const at = (i) => lay.holes[i]
  const splash = (i, power = 1) => {
    const [x, y] = at(i), s = lay.s
    feel.sparks(x, y - 4 * s, { color: ['#e9fdff', '#9fe3ea', '#5fb9c6'], n: 9 * power, speed: 2.2 * s * (0.7 + power * 0.4), size: 4.4 * s, fall: 0.13 * s, life: 26, dir: -Math.PI / 2, wide: 1.9 })
  }

  const tell = (what, d) => {
    if (what === 'up') { const i = run.wide ? d.i : inWide(d.i); show(i, d.one); splash(i); sound.plop(d.one.golden) }
    if (what === 'gone') {
      const f = figures.find((f) => f.one === d.one)
      if (f) { f.state = 'duck'; f.from = clock }
      sound.duck()
    }
    if (what === 'level') {
      sound.watch()
      if (d >= 3) { spray(d); sound.wave(0.4 + d * 0.09) }
    }
    if (what === 'wide') { openAll(); sound.covers() }
    if (what === 'goal') {
      wonAt = clock
      sound.goal()
      const v = view()
      feel.say(v.x + lay.w / v.z / 2, v.y + (lay.h * 0.34) / v.z, 'Goal reached', { color: '#ffe066', size: Math.max(24, Math.min(lay.h * 0.1, lay.w * 0.085)) / v.z, life: 110 })
    }
    if (what === 'over') finish()
  }
  const spray = (level) => {
    const s = lay.s, part = cam > 0.5 ? whole() : lay.near
    for (let i = 0; i < 4; i++) feel.sparks(part.x + part.w * (0.12 + Math.random() * 0.76), lay.sea, { color: ['#ffffff', '#d8f5f7', '#a8dfe6'], n: 5 + level, speed: 5 * s, size: 5 * s, fall: 0.12 * s, life: 44, dir: -Math.PI / 2 + 0.3, wide: 1.5 })
  }
  const openAll = () => {
    covers = covers.filter((c) => !c.off)
    for (const c of covers) { c.off = clock + 60 + Math.random() * 420; c.spin = (Math.random() - 0.5) * 7; c.go = (Math.random() - 0.5) * 3 }
    camTo = 1
    camAt = clock
    if (calm.matches) { cam = 1; covers = [] }
  }
  const shut = () => { covers = lay.holes.map((_, i) => ({ i })).filter((c) => !FIRST.includes(c.i)) }

  // ── Round ──
  const set = (m) => { if (m !== mode) { mode = m; host.current.onMode(m) } }
  const count = () => {
    const left = Math.ceil((run ? run.end - run.t : 0) / 1000), now = run && `${run.score} ${run.combo} ${left} ${run.hits}`
    if (!run || now === told) return
    told = now
    host.current.onCount({ score: run.score, combo: run.combo, left, hits: run.hits })
  }
  function begin() {
    wonAt = -1
    run = newRound(host.current.cfg, tell)
    figures = figures.filter((f) => f.state === 'hit')
    if (camTo) { camTo = 0; camAt = clock }
    shut()
    feel.clear()
    set('playing')
    sound.watch()
    count()
  }
  function finish() {
    ended = clock
    count()
    host.current.onEnd({ won: run.won, short: run.goal - run.hits, hits: run.hits, misses: run.misses, gone: run.gone, most: run.most })
    set('over')
    sound.over()
    // They all come up once more: the round is over, nobody hits now.
    const there = run.wide ? lay.holes.map((_, i) => i) : FIRST
    there.forEach((i, n) => {
      const was = figures.find((f) => f.i === i && f.state !== 'duck' && f.state !== 'hit')
      if (was) { was.state = 'glad'; was.from = clock - 400; return }
      const f = show(i, { id: Math.floor(pick(i + 3) * 4), golden: false }, 'glad')
      f.from = clock + 250 + (n % 5) * 70 + Math.floor(n / 5) * 90
    })
  }
  const toReady = () => {
    run = null
    wonAt = -1
    figures = []
    show(FIRST[1], { id: 0, golden: false }, 'wait')
    if (camTo) { camTo = 0; camAt = clock }
    shut()
    feel.clear()
    set('ready')
  }

  // ── The mallet ──
  const land = (i, x, y) => { hand.hitAt = clock; hand.at = [x, y]; hand.hole = i }
  function hitHole(i, spot) {
    const [hx, hy] = at(i), s = lay.s
    if (mode === 'ready') {
      const f = figures.find((f) => f.i === FIRST[1])
      land(i, hx, hy - 60 * s)
      if (f && i === f.i) { f.state = 'hit'; f.from = clock; burst(hx, hy - 54 * s, ['#fff6d8', '#ffd98a']); sound.hit(1) } else sound.thud()
      begin()
      return
    }
    if (mode !== 'playing') return
    const at9 = run.wide ? i : FIRST.indexOf(i), got = strike(run, at9)
    count()
    if (!got) {
      land(i, ...(spot ?? [hx, hy - 4 * s]))
      const [x, y] = hand.at
      feel.sparks(x, y, { color: ['#d9b184', '#8c5c36'], n: 5, speed: 1.6 * s, size: 3.4 * s, fall: 0.1 * s, life: 18 })
      sound.thud()
      return
    }
    land(i, hx, hy - 58 * s)
    const f = figures.find((f) => f.one === got.one)
    if (f) { f.state = 'hit'; f.from = clock }
    const gold = got.one.golden, big = run.combo % 10 === 0
    burst(hx, hy - 56 * s, gold ? ['#fff3b0', '#ffc933', '#ff9f1c'] : ['#ffffff', '#bdeff3', '#6cc6d2'], gold ? 26 : 13)
    feel.ring(hx, hy - 50 * s, { color: gold ? '#ffd84a' : '#fff4d6', r: (gold ? 92 : 64) * s, width: 5 * s, life: 18 })
    feel.say(hx, hy - 92 * s, `+${got.pts}`, { color: gold ? '#ffe066' : '#fff6de', size: Math.max(15, (gold ? 34 : 26) * s), life: big ? 66 : 46 })
    if (big) feel.say(hx, hy - (gold ? 150 : 128) * s, `${run.combo} in a row`, { color: '#ffd27a', size: Math.max(15, 24 * s), life: 66 })
    feel.knock(gold ? 2.4 : 0.7)
    sound.hit(run.combo, gold)
  }
  const burst = (x, y, color, n = 13) => feel.sparks(x, y, { color, n, speed: 4.2 * lay.s, size: 5.4 * lay.s, fall: 0.1 * lay.s, life: 24 })

  // ── Mouse, fingers, keys ──
  const view = () => {
    const n = lay.near, p = ease(cam), z = Math.exp(Math.log(n.k) * (1 - p)), f = n.k > 1 ? (z - 1) / (n.k - 1) : 0
    return { z, x: n.x * n.k * f / z, y: n.y * n.k * f / z }
  }
  const spotOf = (e) => {
    const r = canvas.getBoundingClientRect(), v = view()
    return [((e.clientX - r.left) / r.width) * lay.w / v.z + v.x, ((e.clientY - r.top) / r.height) * lay.h / v.z + v.y]
  }
  const over = (e) => { hand.mouse = e.pointerType === 'mouse'; hand.keys = false; [hand.x, hand.y] = [e.clientX, e.clientY]; hand.seen = hand.mouse }
  const down = (e) => {
    if (e.button || mode === 'over' || mode === 'paused') return
    e.preventDefault()
    over(e)
    const [x, y] = spotOf(e)
    hitHole(holeAt(lay, x, y, run?.wide && mode === 'playing'), [x, y])
  }
  const leave = () => { hand.seen = false }
  const step = (key) => {
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key], wide = run?.wide
    const c = hand.hole % 5 + dx, r = Math.floor(hand.hole / 5) + dy, [a, b, low] = wide ? [0, 4, 4] : [1, 3, 2]
    hand.keys = true
    hand.hole = Math.max(0, Math.min(low, r)) * 5 + Math.max(a, Math.min(b, c))
  }

  // ── Picture ──
  const pose = (f) => {
    const a = clock - f.from, look = lookOf(f), p = { coat: f.coat, up: 1, squash: 0, look, blink: 0, mood: 'calm', wave: 0, t: clock + f.hue * 400 }
    const wink = (clock + f.hue * 731) % 2600
    p.blink = wink < 130 ? Math.sin((wink / 130) * Math.PI) : 0
    if (f.state === 'up') {
      p.up = calm.matches ? 1 : spring(a / 210)
      const left = f.one.until - run.t, all = f.one.until - f.one.from
      if (all > 600 && left < all * 0.3) { p.mood = 'sly'; p.wave = clamp((all * 0.3 - left) / 130) }
    } else if (f.state === 'wait') p.up = calm.matches ? 1 : spring(a / 260)
    else if (f.state === 'duck') p.up = 1 - ease(a / 165)
    else if (f.state === 'glad') { p.up = calm.matches ? 1 : a < 0 ? 0 : spring(a / 240); p.mood = 'glad'; p.wave = clamp((a - 150) / 200) }
    else { p.mood = 'hurt'; p.squash = a < 45 ? a / 45 : Math.max(0.35, 1 - (a - 45) / 260); p.up = 1 - ease((a - 130) / 170) }
    return p
  }
  const lookOf = (f) => {
    const [x, y] = at(f.i)
    if (!hand.seen) return [Math.sin(clock / 900 + f.hue) * 0.7, 0.15]
    const v = view(), r = canvas.getBoundingClientRect(), dx = (hand.x - r.left) / v.z + v.x - x, dy = (hand.y - r.top) / v.z + v.y - (y - 31 * lay.s), l = Math.hypot(dx, dy) || 1
    return [dx / l * Math.min(1, l / 40), dy / l * Math.min(1, l / 40)]
  }

  function draw() {
    if (!lay) return
    near ??= picture(lay.near, false)
    const v = view(), z = v.z, s = lay.s
    canvas.dataset.k = k * z
    ctx.setTransform(k * z, 0, 0, k * z, -v.x * k * z, -v.y * k * z)
    drawSea(ctx, lay, calm.matches ? 0 : clock, calm.matches ? 0 : Math.sin(clock / 1700) * (0.35 + rough * 0.65), rough)
    feel.before(ctx, { dot: 1 / z })
    if (cam > 0) {
      far ??= picture(whole(), true)
      ctx.drawImage(far, 0, 0, lay.w, lay.h)
      if (cam < 0.3) { ctx.globalAlpha = 1 - cam / 0.3; ctx.drawImage(near, lay.near.x, lay.near.y, lay.near.w, lay.near.h); ctx.globalAlpha = 1 }
    } else ctx.drawImage(near, lay.near.x, lay.near.y, lay.near.w, lay.near.h)
    if (rough > 0.02) weather()
    if (cam > 0) for (const c of covers) {
      const a = c.off ? clock - c.off : -1, [x, y] = at(c.i)
      if (a > 620) continue
      ctx.save()
      ctx.translate(x + (a > 0 ? c.go * a * 0.05 * s : 0), y + (a > 0 ? (-0.62 * a + 0.00105 * a * a) * s * 0.8 : 0))
      if (a > 0) { ctx.rotate(c.spin * a / 900); ctx.scale(1, 1 - 0.7 * Math.sin(a / 130) ** 2); ctx.globalAlpha = 1 - ease((a - 380) / 240) }
      ctx.scale(s, s)
      lid(ctx)
      ctx.restore()
    }
    if (hand.keys && (mode === 'playing' || mode === 'ready')) {
      const [x, y] = at(hand.hole)
      ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 3.4 * s
      ctx.beginPath(); ctx.ellipse(x, y, 62 * s, 23 * s, 0, 0, 7); ctx.stroke()
      ctx.strokeStyle = 'rgba(48,20,8,0.7)'; ctx.lineWidth = 1.4 * s
      ctx.beginPath(); ctx.ellipse(x, y, 65 * s, 25.4 * s, 0, 0, 7); ctx.stroke()
    }
    for (const f of figures.sort((a, b) => a.i - b.i)) {
      const p = pose(f), [x, y] = at(f.i)
      ctx.save()
      ctx.translate(x, y); ctx.scale(s, s)
      if (p.up > 0.05) {
        ctx.fillStyle = `rgba(34,12,20,${0.2 * Math.min(1, p.up)})`
        ctx.beginPath(); ctx.ellipse(46, 12, 46 * p.up, 13, 0.16, 0, 7); ctx.fill()
      }
      octopus(ctx, p)
      if (p.mood === 'hurt' && !calm.matches) stars(clock - f.from)
      ctx.restore()
    }
    drops()
    if (wonAt >= 0) {
      ctx.save()
      ctx.setTransform(k, 0, 0, k, 0, 0)
      bunting(ctx, lay.w, lay.h, calm.matches ? 1 : spring((clock - wonAt) / 700), calm.matches ? 0 : clock)
      ctx.restore()
    }
    if (mode !== 'over' && mode !== 'paused') drawMallet(v)
    feel.after(ctx)
    lastSeconds(v)
  }
  // The squall: blue shade over the deck, wet wood that shows the sky, and the
  // lanterns, which now make a difference.
  const weather = () => {
    const { w, h, sea, rail, s, posts } = lay
    ctx.globalCompositeOperation = 'multiply'
    const shade = ctx.createLinearGradient(0, sea, 0, h)
    shade.addColorStop(0, `rgba(84,124,190,${rough * 0.85})`)
    shade.addColorStop(1, `rgba(34,58,140,${rough * 0.88})`)
    ctx.fillStyle = shade
    ctx.fillRect(0, sea, w, h - sea)
    ctx.globalCompositeOperation = 'screen'
    const wet = ctx.createLinearGradient(0, rail, 0, h * 0.8)
    wet.addColorStop(0, `rgba(90,150,190,${rough * 0.2})`)
    wet.addColorStop(1, 'rgba(120,164,190,0)')
    ctx.fillStyle = wet
    ctx.fillRect(0, rail, w, h - rail)
    for (let i = 1; i < posts; i += 2) {
      const x = ((i + 0.5) / posts) * w, y = sea + rail * 0.26, r = 205 * s, flicker = 1 + Math.sin(clock / 130 + i) * 0.05 + Math.sin(clock / 47 + i * 3) * 0.03
      const light = ctx.createRadialGradient(x, y, 0, x, y, r)
      light.addColorStop(0, `rgba(255,190,96,${rough * 0.85 * flicker})`); light.addColorStop(0.3, `rgba(255,150,64,${rough * 0.34 * flicker})`); light.addColorStop(1, 'rgba(255,140,60,0)')
      ctx.fillStyle = light
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    ctx.globalCompositeOperation = 'source-over'
  }
  const stars = (a) => {
    ctx.globalAlpha = 1 - ease((a - 170) / 130)
    for (let i = 0; i < 4; i++) {
      const t = a / 150 + i * 1.57, x = Math.cos(t) * 41, y = -74 + Math.sin(t) * 9
      ctx.fillStyle = '#ffe066'; ctx.strokeStyle = '#a8620e'; ctx.lineWidth = 1.2; ctx.lineJoin = 'round'
      ctx.beginPath(); for (let j = 0; j < 10; j++) { const r = j % 2 ? 2.8 : 6.6, b = j * Math.PI / 5 + t; ctx.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r) } ctx.closePath(); ctx.fill(); ctx.stroke()
    }
    ctx.globalAlpha = 1
  }
  // Rain from the squall: thin, slanted, and rings where it meets the wood.
  const drops = () => {
    const some = Math.round(rain.length * clamp((rough - 0.45) * 2))
    if (!some || calm.matches) return
    const { w, h, s } = lay
    ctx.strokeStyle = 'rgba(214,238,255,0.5)'; ctx.lineWidth = 1.3 * s; ctx.lineCap = 'round'
    ctx.beginPath()
    for (let i = 0; i < some; i++) { const [x, f, fast] = rain[i], y = ((f + clock * 0.0016 * fast) % 1) * h * 1.1, X = (x + w - y * 0.24) % w; ctx.moveTo(X, y); ctx.lineTo(X + 7 * s, y - 30 * s) }
    ctx.stroke()
    ctx.lineWidth = s
    for (let i = 0; i < some; i += 2) { const t = (clock * 0.0021 + pick(i + 5)) % 1, n = Math.floor(clock * 0.0021 + pick(i + 5)); ctx.globalAlpha = (1 - t) * 0.5; ctx.beginPath(); ctx.ellipse(pick(i + n * 3) * w, lay.rail + pick(i + n * 7) * (h - lay.rail), 9 * t * s, 3 * t * s, 0, 0, 7); ctx.stroke() }
    ctx.globalAlpha = 1
  }
  const drawMallet = (v) => {
    const a = clock - hand.hitAt, r = canvas.getBoundingClientRect(), s = lay.s
    const back = calm.matches ? (a > 120 ? 1 : 0) : ease((a - 45) / 170)
    let [x, y] = hand.at, shown = 1 - ease((a - 190) / 120)
    if (hand.seen || hand.keys) {
      const [hx, hy] = hand.keys ? [at(hand.hole)[0] + 34 * s, at(hand.hole)[1] - 66 * s] : [(hand.x - r.left) / v.z + v.x, (hand.y - r.top) / v.z + v.y]
      const to = ease((a - 60) / 130)
      x += (hx - x) * to; y += (hy - y) * to
      shown = 1
    }
    if (shown <= 0) return
    ctx.save()
    ctx.globalAlpha = shown
    ctx.translate(x, y); ctx.scale(s * 1.05, s * 1.05)
    mallet(ctx, back)
    ctx.restore()
  }
  const lastSeconds = (v) => {
    const left = run && mode === 'playing' ? run.end - run.t : 0
    if (left <= 0 || left > 5000) return
    const n = Math.ceil(left / 1000), t = 1 - (left / 1000 - (n - 1)), size = Math.min(lay.h * 0.2, 120) / v.z * (calm.matches ? 1 : 1 + 0.25 * (1 - ease(t * 4)))
    ctx.save()
    ctx.globalAlpha = 0.92 * (1 - ease((t - 0.6) / 0.4) * 0.6)
    ctx.font = `900 ${size}px Poppins, sans-serif`
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'
    const x = v.x + lay.w / v.z / 2, y = v.y + Math.min(lay.h * 0.12, 80) / v.z
    ctx.strokeStyle = 'rgba(40,16,12,0.8)'; ctx.lineWidth = size * 0.12; ctx.strokeText(n, x, y)
    ctx.fillStyle = '#fff2cf'; ctx.fillText(n, x, y)
    ctx.restore()
  }

  // ── Clock ──
  let rang = 0
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const gone = Math.min(100, now - last)
    last = now
    if (mode === 'paused' || gone <= 0) return
    // Nothing moves any more a while after the end.
    if (mode === 'over' && clock - ended > 6000 && !feel.busy) return
    clock += gone
    feel.steps(gone / (1000 / 60))
    if (mode === 'playing') {
      for (const key in held) if (held[key] && clock > held[key]) { step(key); held[key] = clock + 95 }
      pass(run, gone)
      const left = Math.ceil((run.end - run.t) / 1000)
      if (left <= 5 && left > 0 && left !== rang) { rang = left; sound.second() } else if (left > 5) rang = 0
      count()
    }
    if (cam !== camTo) { const p = clamp((clock - camAt) / (camTo ? PULL : 650)); cam = calm.matches || p >= 1 ? camTo : camTo ? p : 1 - p }
    const wild = run && mode !== 'ready' ? (run.level - 1) / 8 : 0
    rough += (wild - rough) * Math.min(1, gone / 1400)
    ambient.to(mode === 'playing' ? 0.03 + rough * 0.035 + Math.sin(clock / 1700) * 0.012 : 0, 330 + rough * 260 + Math.sin(clock / 1700) * 90)
    figures = figures.filter((f) => !((f.state === 'duck' && clock - f.from > 170) || (f.state === 'hit' && clock - f.from > 305)))
    if (far === null && run && run.level === WIDE_AT - 2) far = picture(whole(), true) // before it is needed
    draw()
  }

  const heard = [[canvas, 'pointermove', over], [canvas, 'pointerdown', down], [canvas, 'pointerleave', leave]]
  heard.forEach(([on, what, does]) => on.addEventListener(what, does))
  const away = () => { if (document.hidden && mode === 'playing') api.pause() }
  document.addEventListener('visibilitychange', away)
  raf = requestAnimationFrame((now) => { last = now; toReady(); frame(now) })

  const api = {
    get mode() { return mode },
    begin, toReady,
    pause() { if (mode === 'playing') { ambient.to(0); set('paused') } else if (mode === 'paused') set('playing') },
    press(key) {
      if (mode === 'over') { if (key === 'Enter' && clock - ended > 700) host.current.onAgain(); return }
      if (mode === 'paused') return
      if (key.startsWith('Arrow')) { step(key); held[key] = clock + 230; return }
      const at9 = key === ' ' || key === 'Enter' ? hand.hole : FIRST[KEYS[key]]
      if (at9 === undefined) return
      hand.keys = true
      hand.hole = at9
      hitHole(at9)
    },
    release(key) { held[key] = 0 },
    close() {
      cancelAnimationFrame(raf)
      ambient.stop()
      stop()
      document.removeEventListener('visibilitychange', away)
      heard.forEach(([on, what, does]) => on.removeEventListener(what, does))
    },
  }
  return api
}
