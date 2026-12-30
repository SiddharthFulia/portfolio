// The slab with its cells: painting with a finger, mouse or the arrow keys, laying
// patterns, and one generation after the other.
import fillCanvas from '../../../components/arcade/fillCanvas'
import { strokeCells } from '../../../components/arcade/strokeCells'
import { LIFE_RULES, advance, cellsOf, clear, decodeGrid, encodeGrid, newLife, put, scatter, sizeOf, solved } from './rules'
import * as sound from './sound'
import makeSlab, { paintPlain } from './stone'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

export default function makeBoard(canvas, host, scale) {
  const ctx = canvas.getContext('2d'), slab = makeSlab()
  let life = newLife(...sizeOf(scale)), raf = 0, last = 0, stepAt = 0, fresh = true, drawn = 0, before = 0, moved = true, used = 0 // moved: other cells than in the last picture
  let brush = null, over = null, keyed = false, ghost = new Set(), ghostFor = '', own = null
  const stop = fillCanvas(canvas, () => { fresh = true; if (raf) draw(performance.now()) })
  // The grid lies in the middle of the slab, as large as the stage lets it be.
  const place = () => {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1, edge = Math.max(6, Math.min(w, h) * 0.014), [a, b] = host.current.upright ? [life.rows, life.cols] : [life.cols, life.rows]
    const u = Math.min((w - edge * 2) / a, (h - edge * 2) / b)
    return [(w - u * a) / 2 / w, (h - u * b) / 2 / h, (u * a) / w, (u * b) / h]
  }
  const tell = () => { fresh = moved = true; used = performance.now(); host.current.onCount({ gen: life.gen, count: life.count }) }
  const rule = () => LIFE_RULES[host.current.rule] ?? LIFE_RULES[0]

  // Where an armed pattern would stand; before the pointer is there, in the middle.
  const aim = () => {
    const { armed, joined } = host.current, spot = over ?? { x: Math.floor(life.cols * 0.3), y: Math.floor(life.rows * 0.4) }, key = armed ? `${armed}/${spot.x}/${spot.y}/${joined}/${life.cols}` : ''
    if (key === ghostFor) return
    ghostFor = key
    ghost = new Set(armed ? cellsOf(life, armed, spot.x, spot.y, joined).map(([x, y]) => y * life.cols + x) : [])
    fresh = moved = true
  }
  // What was laid by hand since the stone was empty; null when something else grows there.
  const mine = () => { if (own || !life.count) own = { laid: life.count, steps: 0, changed: false } }
  const paint = (cells, on) => {
    let changed = 0
    for (const c of cells) { if (life.alive[c.y * life.cols + c.x] !== on) changed++; put(life, c.x, c.y, on) }
    if (changed) { mine(); sound.touch(on, cells.at(-1).y / life.rows); tell() }
  }
  function lay(spot) {
    for (const [x, y] of cellsOf(life, host.current.armed, spot.x, spot.y, host.current.joined)) put(life, x, y, 1)
    mine()
    sound.lay()
    host.current.onLaid()
    tell()
  }
  const step = () => {
    advance(life, rule(), host.current.joined)
    stepAt = performance.now()
    if (own) {
      own.steps++
      own.changed ||= life.born + life.died > 0
      for (const id of solved(life, own)) if (host.current.onTask(id)) sound.task()
    }
    tell()
  }

  // ── Pointer ──
  const cellAt = (e) => {
    const r = canvas.getBoundingClientRect(), [fx, fy, fw, fh] = place(), u = ((e.clientX - r.left) / r.width - fx) / fw, v = ((e.clientY - r.top) / r.height - fy) / fh, up = host.current.upright
    const x = Math.floor((up ? v : u) * life.cols), y = Math.floor((up ? u : v) * life.rows)
    return x < 0 || y < 0 || x >= life.cols || y >= life.rows ? null : { x, y }
  }
  const down = (e) => {
    const spot = cellAt(e)
    e.preventDefault()
    keyed = false
    canvas.focus({ preventScroll: true })
    if (!spot) return
    over = spot
    if (host.current.armed) { lay(spot); return }
    canvas.setPointerCapture?.(e.pointerId)
    brush = { on: e.button === 2 ? 0 : 1, at: spot }
    paint([spot], brush.on)
  }
  const move = (e) => {
    const spot = cellAt(e)
    if (!spot) return
    if (over?.x !== spot.x || over?.y !== spot.y || keyed) fresh = true
    over = spot
    used = performance.now()
    keyed = false
    if (!brush) return
    const cells = strokeCells(brush.at, spot)
    if (cells.length) paint(cells, brush.on)
    brush.at = spot
  }
  const up = () => { brush = null }
  const leave = () => { if (!keyed) { over = null; fresh = true } }
  // No menu, and a quick stroke is no swipe: the browser would swallow the next tap on a button.
  const ours = (e) => e.preventDefault()

  // ── Keys, while the slab has the focus ──
  const key = (e) => {
    const go = ARROWS[e.key]
    if (!go && e.key !== 'Enter') return
    e.preventDefault()
    if (go) {
      const [dx, dy] = host.current.upright ? [go[1], go[0]] : go
      over = over ? { x: (over.x + dx + life.cols) % life.cols, y: (over.y + dy + life.rows) % life.rows } : { x: life.cols >> 1, y: life.rows >> 1 }
      keyed = true
      fresh = true
      if (e.shiftKey && !host.current.armed) paint([over], 1)
    } else if (over && !e.repeat) {
      keyed = true
      if (host.current.armed) lay(over); else paint([over], life.alive[over.y * life.cols + over.x] ? 0 : 1)
    }
  }
  const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, pointerleave: leave, contextmenu: ours, touchstart: ours, keydown: key }
  for (const n in events) canvas.addEventListener(n, events[n])

  // ── Picture ──
  function draw(now) {
    const { upright, speed, running } = host.current, long = running ? Math.min(420, 800 / speed) : 260
    const grow = calm.matches ? 1 : Math.min(1, (now - stepAt) / long), all = { life, ghost, upright, grow: 1 - (1 - grow) ** 2, time: calm.matches ? 4 : now / 1000, field: place(), same: !moved }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    if (!slab?.paint(ctx, canvas.width, canvas.height, all)) paintPlain(ctx, canvas.width, canvas.height, all)
    drawn = now
    moved = false
    fresh = grow < 1
    if (!over || host.current.armed || (host.current.touch && !keyed)) return
    const [fx, fy, fw] = all.field, u = (canvas.width * fw) / (upright ? life.rows : life.cols), x = canvas.width * fx + (upright ? over.y : over.x) * u, y = canvas.height * fy + (upright ? over.x : over.y) * u
    ctx.lineWidth = Math.max(2, u * 0.09); ctx.strokeStyle = 'rgba(12,14,20,0.75)'; ctx.beginPath(); ctx.roundRect(x - u * 0.12, y - u * 0.12, u * 1.24, u * 1.24, u * 0.24); ctx.stroke()
    ctx.lineWidth *= 0.55; ctx.strokeStyle = '#ffffff'; ctx.stroke()
  }
  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    if (drawn === before) slab?.pace(now - before)
    before = now
    const { running, speed } = host.current, every = 1000 / speed
    if (!running) last = now
    else if (now - last >= every) {
      step()
      sound.generation(life, now)
      last = now - ((now - last) % every) // keep the remainder, or high speeds fall short
    }
    aim()
    // The leaves move slowly: a third of the pictures is enough while nothing else
    // does, and they come to rest when nobody has touched the stone for a while.
    if (fresh || (!calm.matches && now - drawn > 45 && now - used < 20000)) draw(now)
  }
  raf = requestAnimationFrame(frame)

  return {
    step,
    clear() { clear(life); own = null; mine(); tell() },
    scatter(density) { scatter(life, density); own = null; stepAt = performance.now(); tell() },
    resize(to) { life = newLife(...sizeOf(to)); over = null },
    load(text) {
      const bits = decodeGrid(text, life.alive.length)
      if (!bits) return
      clear(life)
      own = null
      bits.forEach((on, i) => { if (on) { life.alive[i] = life.before[i] = 1; life.age[i] = 20; life.count++ } })
      tell()
    },
    text: () => encodeGrid(life.alive),
    redraw() { fresh = true },
    close() { cancelAnimationFrame(raf); stop(); slab?.close(); for (const n in events) canvas.removeEventListener(n, events[n]) },
  }
}
