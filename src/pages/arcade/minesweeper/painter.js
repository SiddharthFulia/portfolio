// Puts a game of Minesweeper into the garden. Three canvases: `ground` with the
// garden, `bed` with the court, as large as the board and moved with it, and
// `air` over the whole stage for what is on its way. A cell is painted again
// only when it or its neighbours change, and no frame is drawn while all is still.
//
//   const painter = makePainter({ stage, ground, bed, air, frame })
//   painter.place({ w, h, cell })   the board has this size now
//   painter.show(game)              what changed moves, from `game.from` outwards
//   painter.press([i, …])           cells under a finger; painter.hover(i)
import { glow } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import { paintGarden, paintKerb } from './garden.js'
import makeStones, { BED, KINDS } from './stones.js'
import { PAD } from './view.js'

const MOST = 4.4e6, MOST_AIR = 2.2e6 // canvas pixels
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const AROUND = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]
const LIFT = 170, LAY = 130, PLANT = 210, PULL = 130 // ms
const PETALS = ['#ffe9ee', '#fbd3dc', '#fff7f4']

// What a cell shows: O open, C closed, F flag, Q question mark; after the end
// also W a wrong flag, B a flag among blossoms, M a mine, X the one that went up.
const faceOf = ({ board, open, flags, status, hit }, i) => {
  const mine = board?.[i] === -1
  if (i === hit) return 'X'
  if (status === 'over' && mine && flags[i] !== 1) return 'M'
  if (open[i]) return 'O'
  if (flags[i] === 1) return status === 'won' ? 'B' : status === 'over' && !mine ? 'W' : 'F'
  return flags[i] ? 'Q' : 'C'
}
const isSlab = (f) => f !== 'O' && f !== 'M' && f !== 'X'
const flagged = (f) => f === 'F' || f === 'B'

export default function makePainter({ stage, ground, bed, air, frame }) {
  const B = bed.getContext('2d'), A = air.getContext('2d'), feel = makeFeel()
  let w = 0, h = 0, C = 0, pad = 0, k = 1, art = null, garden = ''
  let game = null, face = [], raf = 0, last = 0, hovered = -1
  let later = [], moving = []
  const dirty = new Set(), away = new Set() // cells to paint, cells whose flag is in the air
  const pressed = new Set()
  const kindOf = (i) => { const x = i % w, y = (i / w) | 0; return ((Math.imul(x + 3, 73856093) ^ Math.imul(y + 7, 19349663)) >>> 7) % KINDS }

  /* ── The court ───────────────────────────────────── */
  const maskOf = (i, edge) => {
    const x = i % w, y = (i / w) | 0
    let mask = 0
    for (let n = 0; n < 8; n++) { const nx = x + AROUND[n][0], ny = y + AROUND[n][1]; if (nx >= 0 && nx < w && ny >= 0 && ny < h ? face[ny * w + nx] !== 'O' : edge) mask |= 1 << n }
    return mask
  }
  const paint = (i) => {
    const x = pad + (i % w) * C, y = pad + ((i / w) | 0) * C, f = face[i], put = (img) => B.drawImage(img, x, y)
    if (f === 'O') { put(art.gravel(maskOf(i))); const n = game.board?.[i]; if (n > 0) put(art.number(n)) }
    else if (f === 'M' || f === 'X') put(f === 'X' ? art.hit() : art.pit())
    else {
      // The moss joins it to the slabs beside it; towards open gravel it ends with the stone.
      const mask = maskOf(i, true), free = (n) => !(mask & (1 << n)), out = C * 0.018, r = C * 0.15
      put(art.gravel(255))
      const l = free(3) ? out : 0, t = free(1) ? out : 0, corner = (a, b, c) => (free(a) && free(b) && free(c) ? r : 0)
      B.fillStyle = BED; B.beginPath(); B.roundRect(x + l, y + t, C - l - (free(4) ? out : 0), C - t - (free(6) ? out : 0), [corner(0, 1, 3), corner(1, 2, 4), corner(4, 6, 7), corner(3, 5, 6)]); B.fill()
      put(art.slab(kindOf(i), pressed.has(i) ? 'down' : i === hovered ? 'lit' : undefined))
      if (f === 'B') put(art.bloom(kindOf(i)))
      if (flagged(f) && !away.has(i)) { put(art.shade()); put(art.flag()) }
      if (f === 'Q') put(art.ask())
      if (f === 'W') put(art.wrong())
    }
    if (game.hit >= 0 && i !== game.hit) {
      const dx = (i % w) - (game.hit % w) + 1, dy = ((i / w) | 0) - ((game.hit / w) | 0) + 1
      if (dx >= 0 && dx < 3 && dy >= 0 && dy < 3) B.drawImage(art.scorch(), dx * C, dy * C, C, C, x, y, C, C)
    }
  }
  const all = () => { dirty.clear(); for (let i = 0; i < w * h; i++) paint(i) }
  const mark = (i, near) => {
    dirty.add(i)
    if (near) for (const [dx, dy] of AROUND) { const x = (i % w) + dx, y = ((i / w) | 0) + dy; if (x >= 0 && x < w && y >= 0 && y < h) dirty.add(y * w + x) }
    wake()
  }

  /* ── Sizes ───────────────────────────────────────── */
  const sharp = (canvas, wide, high, most) => {
    const by = Math.min(window.devicePixelRatio || 1, 3, Math.sqrt(most / (wide * high))), cw = Math.round(wide * by), ch = Math.round(high * by)
    if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch }
    return by
  }
  const place = (at) => {
    const wide = at.w * at.cell + PAD * 2, high = at.h * at.cell + PAD * 2, by = Math.min(window.devicePixelRatio || 1, 3, Math.sqrt(MOST / (wide * high))), c = Math.max(8, Math.floor(at.cell * by + 0.01))
    if (c !== C) { C = c; art = makeStones(c) }
    k = c / at.cell; pad = Math.round(PAD * k)
    bed.width = at.w * C + pad * 2; bed.height = at.h * C + pad * 2
    B.save(); B.scale(k, k); paintKerb(B, bed.width / k, bed.height / k, PAD); B.restore()
    const other = at.w !== w || at.h !== h
    w = at.w; h = at.h
    const room = stage.getBoundingClientRect(), box = frame.getBoundingClientRect(), key = [room.width, room.height, box.left - room.left, box.top - room.top, box.width, box.height].map(Math.round).join()
    if (key !== garden && room.width && room.height) {
      garden = key
      const g = ground.getContext('2d'), s = sharp(ground, room.width, room.height, MOST_AIR)
      g.setTransform(s, 0, 0, s, 0, 0)
      paintGarden(g, room.width, room.height, { x: box.left - room.left, y: box.top - room.top, w: box.width, h: box.height })
      sharp(air, room.width, room.height, MOST_AIR)
    }
    if (game && !other && face.length === w * h) all()
  }

  /* ── What changes ────────────────────────────────── */
  const set = (i, f) => {
    const was = face[i]
    if (was === f) return
    face[i] = f
    mark(i, isSlab(was) !== isSlab(f))
    if (isSlab(was) && !isSlab(f)) {
      moving.push({ type: 'lift', i, kind: kindOf(i), t: 0, ms: LIFT })
      if (f === 'X') blast(i)
    }
    if (flagged(f) && !flagged(was)) { away.add(i); moving.push({ type: 'plant', i, t: 0, ms: PLANT }) }
    else if (was === 'F' && !flagged(f)) moving.push({ type: 'pull', i, t: 0, ms: PULL })
  }
  const show = (next) => {
    const cells = w * h, same = game?.size === next.size && face.length === cells
    if (cells !== next.open.length) return // its place comes first
    game = next
    const want = Array.from({ length: cells }, (_, i) => faceOf(next, i))
    later = []; hovered = -1; pressed.clear()
    if (!same || calm.matches) { face = want; moving = []; away.clear(); feel.clear(); all(); wake(); return }
    const from = next.from ?? cells >> 1, fx = from % w, fy = (from / w) | 0, far = (i) => Math.hypot((i % w) - fx, ((i / w) | 0) - fy), now = performance.now()
    const todo = want.flatMap((f, i) => (f === face[i] ? [] : [[i, f, far(i)]])), most = Math.max(1, ...todo.map((t) => t[2])), over = next.status === 'over' || next.status === 'won'
    // A big opening runs outwards like a wave, but never takes longer than a glance.
    const [wait, pace] = over ? [next.status === 'over' ? 240 : 60, Math.min(46, 620 / most)] : [0, Math.min(17, 230 / most)]
    for (const [i, f, d] of todo) {
      if (f === 'C' && !isSlab(face[i])) { later.push({ i, f, at: now + d * pace + LAY }); later.push({ i, lay: true, at: now + d * pace }) }
      else later.push({ i, f, at: d < 0.5 || !isSlab(f) && !over ? now + d * pace : now + (over ? wait : 0) + d * pace })
    }
    later.sort((a, b) => a.at - b.at)
    if (next.status === 'won') for (let n = 0; n < 34; n++) moving.push({ type: 'petal', t: -n * 55, ms: 2600 + (n % 5) * 240, x: ((n * 61) % 100) / 100, y: ((n * 37) % 70) / 100 - 0.2, size: 5 + (n % 4) * 1.6, turn: n, tone: PETALS[n % 3] })
    due(now); wake()
  }
  const due = (now) => { while (later.length && later[0].at <= now) { const { i, f, lay } = later.shift(); if (lay) moving.push({ type: 'lay', i, kind: kindOf(i), t: 0, ms: LAY }); else set(i, f) } }

  /* ── In the air ──────────────────────────────────── */
  const origin = () => { const a = air.getBoundingClientRect(), b = bed.getBoundingClientRect(), u = (b.width - PAD * 2) / w; return { x: b.left - a.left + PAD, y: b.top - a.top + PAD, u } }
  const spot = (i, o) => [o.x + ((i % w) + 0.5) * o.u, o.y + (((i / w) | 0) + 0.5) * o.u]
  const blast = (i) => {
    const o = origin(), [x, y] = spot(i, o), u = Math.max(o.u, 26)
    for (let n = 0; n < 9; n++) { const a = (n / 9) * Math.PI * 2 + 0.3, v = u * (1.2 + ((n * 7) % 5) * 0.34); moving.push({ type: 'shard', x, y, dx: Math.cos(a) * v, dy: Math.sin(a) * v, turn: n, size: u * (0.12 + (n % 3) * 0.05), t: 0, ms: 460 + (n % 4) * 60 }) }
    for (let n = 0; n < 7; n++) { const a = n * 0.9, v = u * (0.3 + (n % 3) * 0.34); moving.push({ type: 'smoke', x: x + Math.cos(a) * v * 0.4, y: y + Math.sin(a) * v * 0.4, dx: Math.cos(a) * v, dy: Math.sin(a) * v - u * 0.5, size: u * (0.7 + (n % 3) * 0.2), t: -n * 14, ms: 720 }) }
    feel.sparks(x, y, { color: ['#ffd27a', '#ff8a3c', '#ff5a2a'], n: 22, speed: 5, size: 3, life: 30, fall: 0.05 })
    frame.animate([{ transform: 'none' }, { transform: 'translate(3px, -2px)' }, { transform: 'translate(-3px, 2px)' }, { transform: 'translate(1px, 1px)' }, { transform: 'none' }], 190)
  }
  const draw = (m, o) => {
    const t = Math.max(0, m.t / m.ms), u = o.u
    if (m.type === 'petal') {
      const W = air.width / A.getTransform().a, H = air.height / A.getTransform().d
      A.globalAlpha = Math.min(1, t * 8, (1 - t) * 3)
      A.save(); A.translate(m.x * W + Math.sin(t * 5 + m.turn) * 22 + t * 40, (m.y + t * 0.75) * H); A.rotate(m.turn + t * 5); A.scale(1, 0.45 + 0.4 * Math.abs(Math.sin(t * 7 + m.turn)))
      A.fillStyle = m.tone; A.beginPath(); A.ellipse(0, 0, m.size, m.size * 0.7, 0, 0, 7); A.fill(); A.restore(); A.globalAlpha = 1
      return
    }
    if (m.type === 'shard') {
      const out = 1 - (1 - t) ** 2.4
      A.save(); A.globalAlpha = Math.min(1, (1 - t) * 2.4); A.translate(m.x + m.dx * out, m.y + m.dy * out); A.rotate(m.turn + out * 3); A.fillStyle = '#2b302d'; A.strokeStyle = '#8d958f'; A.lineWidth = 1.4
      A.beginPath(); A.moveTo(-m.size, -m.size * 0.5); A.lineTo(m.size * 0.5, -m.size * 0.8); A.lineTo(m.size, m.size * 0.6); A.lineTo(-m.size * 0.4, m.size * 0.8); A.closePath(); A.fill(); A.stroke(); A.restore()
      return
    }
    if (m.type === 'smoke') { if (m.t > 0) glow(A, m.x + m.dx * t, m.y + m.dy * t, m.size * (0.6 + t * 1.1), '#2a2420', (1 - t) * 0.85); return }
    const [x, y] = spot(m.i, o), copy = (img, by, up = 0) => A.drawImage(img, x - (u * by) / 2, y - (u * by) / 2 - up, u * by, u * by)
    if (m.type === 'lift') { A.globalAlpha = 1 - t * t; copy(art.slab(m.kind, t < 0.12 ? 'down' : undefined), 1 + t * 0.2, t * u * 0.16) }
    else if (m.type === 'lay') { A.globalAlpha = Math.min(1, t * 2); copy(art.slab(m.kind), 1.16 - 0.16 * t, (1 - t) * u * 0.14) }
    else if (m.type === 'pull') { A.globalAlpha = 1 - t; copy(art.flag(), 1, t * u * 0.4) }
    else if (m.type === 'plant') {
      // It comes down, stands, and sways once.
      const fall = Math.min(1, t / 0.4), sway = t < 0.4 ? -0.16 : Math.sin(((t - 0.4) / 0.6) * Math.PI * 2) * 0.13 * (1 - t), foot = y + u * 0.34
      A.globalAlpha = Math.min(1, t * 6); copy(art.shade(), 1)
      A.save(); A.translate(x - u * 0.14, foot - (1 - fall * fall) * u * 0.42); A.rotate(sway); A.drawImage(art.flag(), -u * 0.36, -u * 0.84, u, u); A.restore()
    }
    A.globalAlpha = 1
  }
  const tick = (now) => {
    const ms = Math.min(50, now - last)
    last = now; raf = 0
    due(now)
    for (const i of dirty) paint(i)
    dirty.clear()
    const by = air.clientWidth ? air.width / air.clientWidth : 1
    A.setTransform(1, 0, 0, 1, 0, 0); A.clearRect(0, 0, air.width, air.height); A.setTransform(by, 0, 0, by, 0, 0)
    for (const m of moving) m.t += ms
    for (const m of moving) if (m.t >= m.ms && m.type === 'plant') { away.delete(m.i); if (face[m.i]) paint(m.i) }
    moving = moving.filter((m) => m.t < m.ms)
    if (moving.length || feel.busy) {
      const o = origin(), a = air.getBoundingClientRect(), f = frame.getBoundingClientRect()
      A.save(); A.beginPath(); A.rect(f.left - a.left, f.top - a.top, f.width, f.height); A.clip()
      for (const m of moving) if (!/petal|shard|smoke/.test(m.type)) draw(m, o)
      A.restore()
      for (const m of moving) if (/petal|shard|smoke/.test(m.type)) draw(m, o)
      feel.steps(ms / 16.67); feel.after(A)
    }
    if (moving.length || later.length || feel.busy || dirty.size) wake()
  }
  const wake = () => { if (!raf) { if (!moving.length && !later.length) last = performance.now(); raf = requestAnimationFrame(tick) } }

  document.fonts?.load('800 40px Poppins', '12345678').then(() => { if (!art || !game) return; art.fresh(); if (face.length === w * h) all() }).catch(() => {})

  return {
    place, show,
    press(cells) {
      const closed = cells.filter((i) => face[i] === 'C' || face[i] === 'Q')
      if (!closed.length && !pressed.size) return
      for (const i of pressed) mark(i)
      pressed.clear()
      for (const i of closed) { pressed.add(i); mark(i) }
    },
    hover(i) { if (i === hovered) return; if (hovered >= 0) mark(hovered); hovered = i; if (i >= 0) mark(i) },
    stop() { cancelAnimationFrame(raf); raf = 1 },
  }
}
