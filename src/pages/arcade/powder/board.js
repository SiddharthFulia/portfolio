// The tank in motion: the clock, the hand that pours for as long as it is held,
// and the ring that shows where and what.
import fillCanvas from '../../../components/arcade/fillCanvas'
import { strokeCells } from '../../../components/arcade/strokeCells'
import makePicture, { makePlain } from './picture'
import { EMPTY, MATERIALS, TASKS, WALL, brush, empty, newBox, startScene, step } from './rules'
import * as sound from './sound'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const ARROWS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
const STEP = 32 // ms between two steps at normal speed

export default function makeBoard(canvas, host) {
  const ctx = canvas.getContext('2d'), picture = makePicture()
  let box = null, plain = null, raf = 0, last = 0, due = 0, fresh = true, stirred = true // stirred: other grains than in the last picture
  let drew = false, hand = null, over = null, keyed = false, held = {}, touched = false // touched: no more a scene of ours
  let sums = {} // what has happened in this tank, for the tasks
  const stop = fillCanvas(canvas, () => { fresh = true; if (raf) draw(performance.now()) })
  // The tank stands on the sill, as large as the stage lets it be.
  const place = () => {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1, edge = Math.max(5, Math.min(w, h) * 0.013), sill = Math.max(9, h * 0.028)
    const u = Math.min((w - edge * 2) / box.cols, (h - edge - sill) / box.rows), wide = u * box.cols, high = u * box.rows
    return [(w - wide) / 2 / w, (edge + (h - edge - sill - high) * 0.45) / h, wide / w, high / h]
  }
  const shape = (tall) => { box = newBox(...(tall ? [100, 160] : [160, 100])); fresh = stirred = true; sums = {} }
  const scene = (tall) => { shape(tall); startScene(box); touched = false }
  scene(host.current.upright)

  const watch = () => {
    for (const { id, counts, many } of TASKS) {
      if (box.did[counts]) sums[id] = (sums[id] ?? 0) + box.did[counts]
      if (sums[id] >= many && host.current.onTask(id)) sound.task()
    }
  }
  const mat = () => (hand?.erase ? EMPTY : host.current.material)
  const pour = (cells) => {
    for (const c of cells) brush(box, c.x, c.y, host.current.brush, mat())
    touched = true
    fresh = stirred = true
  }
  const spotAt = (e) => {
    const r = canvas.getBoundingClientRect(), [fx, fy, fw, fh] = place(), x = Math.floor((((e.clientX - r.left) / r.width - fx) / fw) * box.cols), y = Math.floor((((e.clientY - r.top) / r.height - fy) / fh) * box.rows)
    return x < 0 || y < 0 || x >= box.cols || y >= box.rows ? null : { x, y }
  }
  const down = (e) => {
    e.preventDefault()
    canvas.focus({ preventScroll: true })
    sound.wake()
    const at = spotAt(e)
    if (!at) return
    canvas.setPointerCapture?.(e.pointerId)
    keyed = false
    over = at
    hand = { erase: e.button === 2 || e.ctrlKey, at }
    pour([at])
    sound.pour(mat(), performance.now())
  }
  const move = (e) => {
    const at = spotAt(e)
    if (!at) return
    keyed = false
    fresh = true
    over = at
    if (!hand) return
    pour(strokeCells(hand.at, at))
    hand.at = at
  }
  const up = () => { hand = null }
  const leave = () => { if (!keyed) { over = null; fresh = true } }

  // Keys while the tank has the focus: arrows move the hand, Enter pours, Delete
  // takes away. Both work for as long as they are held.
  const key = (e) => {
    if (!ARROWS[e.key] && !['Enter', 'Delete', 'Backspace'].includes(e.key)) return
    e.preventDefault()
    sound.wake()
    keyed = true
    over ??= { x: box.cols >> 1, y: Math.round(box.rows * 0.3) }
    held[e.key] = true
  }
  const keyUp = (e) => { delete held[e.key]; if (keyed && e.key !== 'Tab' && !ARROWS[e.key]) hand = null }
  const blur = () => { held = {}; hand = null }
  const byKeys = (gone) => {
    let [dx, dy] = [0, 0]
    for (const k in held) if (ARROWS[k]) { dx += ARROWS[k][0]; dy += ARROWS[k][1] }
    const erase = held.Delete || held.Backspace, far = gone * 0.055
    const x = Math.max(0, Math.min(box.cols - 1, (over.fx ?? over.x) + dx * far)), y = Math.max(0, Math.min(box.rows - 1, (over.fy ?? over.y) + dy * far))
    over = { x: Math.round(x), y: Math.round(y), fx: x, fy: y }
    if (held.Enter || erase) { const way = hand ? strokeCells(hand.at, over) : [over]; if (way.length) pour(way); hand = { erase, at: over } }
    if (dx || dy) fresh = true
  }
  // No menu, and a quick stroke is no swipe: the browser would swallow the next tap on a button.
  const ours = (e) => e.preventDefault()
  const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, pointerleave: leave, contextmenu: ours, touchstart: ours, keydown: key, keyup: keyUp, blur }
  for (const n in events) canvas.addEventListener(n, events[n])

  function draw(now) {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    const w = canvas.width, h = canvas.height, field = place()
    if (!picture?.paint(ctx, w, h, box, calm.matches ? 0 : (now / 1000) % 600, calm.matches ? 1 : 0, field, !stirred)) (plain ??= makePlain())(ctx, w, h, box, field)
    stirred = false
    if (!over || (host.current.touch && !hand && !keyed)) return
    // The ring is as large as the brush and wears the colour of what comes out.
    const u = (w * field[2]) / box.cols, r = (host.current.brush + 0.6) * u, x = w * field[0] + (over.x + 0.5) * u, y = h * field[1] + (over.y + 0.5) * u, m = MATERIALS.find((q) => q.id === mat()), k = w / canvas.clientWidth
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.lineWidth = 5 * k; ctx.strokeStyle = 'rgba(10,14,10,0.6)'; ctx.stroke()
    ctx.lineWidth = 3 * k; ctx.strokeStyle = m ? `rgb(${m.base.map((v) => Math.round(v + (255 - v) * 0.35))})` : '#ff8a80'; if (!m) ctx.setLineDash([5 * k, 4 * k]); ctx.stroke(); ctx.setLineDash([])
  }

  const frame = (now) => {
    raf = requestAnimationFrame(frame)
    const gone = Math.min(100, now - last), { running, speed, gravity } = host.current
    if (drew) picture?.pace(now - last)
    last = now
    if (keyed && over && Object.keys(held).length) byKeys(gone)
    if (hand) sound.pour(mat(), now)
    if (running) due = Math.min(4, due + (gone / STEP) * speed)
    while (running && due >= 1) {
      if (hand && mat() !== WALL) pour([hand.at, hand.at]) // held still it goes on pouring, on every screen as fast
      step(box, gravity); due--; fresh = stirred = true
      watch()
    }
    if (running) sound.hear(box.did, now); else sound.quiet()
    drew = fresh || (running && !calm.matches)
    if (drew) { draw(now); fresh = false }
  }
  raf = requestAnimationFrame(frame)
  // No picture is drawn in a hidden tab, so nobody would end the hiss of the fire.
  const away = () => { if (document.hidden) { blur(); sound.quiet() } }
  document.addEventListener('visibilitychange', away)

  return {
    samples: () => picture?.samples(56) ?? null,
    // The first scene follows a phone that is turned, until something is painted.
    turn(tall) { if (!touched && (box.rows > box.cols) !== tall) scene(tall) },
    restart() { scene(host.current.upright) },
    clear() { shape(host.current.upright); empty(box); touched = true },
    // A saved picture is one byte for every grain; upright ones carry a mark.
    text: () => { let s = ''; for (const m of box.grid) s += String.fromCharCode(m); return (box.rows > box.cols ? 'tall:' : '') + btoa(s) },
    load(text) {
      const s = atob(text.replace('tall:', ''))
      shape(text.startsWith('tall:'))
      touched = true
      for (let i = 0; i < box.grid.length; i++) { const m = s.charCodeAt(i) || 0; box.grid[i] = m <= MATERIALS.length ? m : 0 }
    },
    redraw() { fresh = true },
    close() { cancelAnimationFrame(raf); stop(); document.removeEventListener('visibilitychange', away); sound.close(); picture?.close(); for (const n in events) canvas.removeEventListener(n, events[n]) },
  }
}
