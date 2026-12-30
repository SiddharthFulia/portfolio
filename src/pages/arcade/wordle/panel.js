// The moving part of the board: every flap falls forward from its middle, the
// way they do in a station. The game says what should be shown, and each flap
// that shows something else finds its own way there.
//
//   const panel = makePanel(canvas, { clack })
//   panel.fit(plan, dpr)              after the stage changed its size
//   panel.show({ rows, word, lamps }, calm)
//                                     rows: [[{ letter, mark }] …], word: the
//                                     five flaps of the hidden word, lamps: one
//                                     of off, now, used, won, lost per row
//   panel.rattle(row)                 a guess that is not taken
//   panel.cheer(row)                  the right word turns over once more
//   panel.stop()
//
// Frames are drawn only while a flap moves, and only the flaps that do.
import { COLS } from './engine.js'
import { makeFaces } from './flaps.js'

const FALL = 68, RATTLE = 460
const turnsOf = (c) => 5 + 3 * c // flaps a letter runs through before it stops
export const REVEAL_MS = turnsOf(COLS - 1) * FALL + 120

const LAMPS = { off: ['#33251c', null], now: ['#ffc65c', '#ffb02e'], used: ['#6b4a26', null], won: ['#6dffa8', '#1fd673'], lost: ['#ff7d66', '#f0341c'] }
const any = () => String.fromCharCode(65 + Math.floor(Math.random() * 26))
const same = (a, b) => a.letter === b.letter && a.mark === b.mark

export function makePanel(canvas, { clack }) {
  const g = canvas.getContext('2d'), flaps = new Map()
  let faces = null, plan = null, k = 1, frame = 0, lamps = [], shaken = null

  const flap = (name, face) => flaps.get(name) ?? flaps.set(name, { face, path: [] }).get(name)
  const rect = (name) => { const [r, c] = name.split(' '); return r === 'word' ? plan.small(+c) : plan.tile(+r, +c) }

  // One face, or one falling over another (p from 0 to 1).
  function draw({ x, y, w, h }, now, next, p) {
    const put = ({ letter, mark }, top, squash, dim) => {
      const face = faces(letter, mark, w, h, k), half = face.height / 2, high = (h / 2) * squash
      const at = top ? y + h / 2 - high : y + h / 2
      g.drawImage(face, 0, top ? 0 : half, face.width, half, x, at, w, high)
      if (dim) { g.fillStyle = `rgba(0,0,0,${dim})`; g.fillRect(x, at, w, high) }
    }
    g.clearRect(x - 1, y - 1, w + 2, h + 2)
    if (!next) { put(now, true, 1); put(now, false, 1); return }
    put(next, true, 1); put(now, false, 1, 0.42 * p)
    const turn = Math.cos(p * Math.PI)
    if (turn > 0) put(now, true, turn, 0.45 * (1 - turn))
    else put(next, false, -turn, 0.3 * (1 + turn))
  }

  function drawFlap(name, time) {
    const f = flaps.get(name)
    let landed = false
    while (f.path.length && time >= f.path[0].at + FALL) { f.face = f.path.shift().face; landed = true }
    const step = f.path[0], on = step && time > step.at
    draw(rect(name), f.face, on ? step.face : null, on ? ((time - step.at) / FALL) ** 1.35 : 0)
    return landed
  }

  function drawLamps() {
    const { side } = plan.board
    lamps.forEach((state, r) => {
      const t = plan.tile(r, COLS - 1), cx = t.x + t.w + side * 0.64, cy = t.y + t.h / 2, s = Math.min(side * 0.21, 8.5), [core, light] = LAMPS[state]
      g.clearRect(cx - side * 0.6, t.y, side * 1.1, t.h)
      if (light) { const l = g.createRadialGradient(cx, cy, 0, cx, cy, side * 0.6); l.addColorStop(0, `${light}cc`); l.addColorStop(1, `${light}00`); g.fillStyle = l; g.fillRect(cx - side * 0.6, cy - side * 0.6, side * 1.2, side * 1.2) }
      g.beginPath(); g.arc(cx, cy, s, 0, 7); g.fillStyle = core; g.fill()
      g.lineWidth = Math.max(1, s * 0.28); g.strokeStyle = '#b48a45'; g.stroke()
      if (light) { g.beginPath(); g.arc(cx - s * 0.25, cy - s * 0.3, s * 0.3, 0, 7); g.fillStyle = 'rgba(255,255,255,0.8)'; g.fill() }
    })
  }

  function tick(time) {
    frame = 0
    let landed = 0, busy = false
    for (const [name, f] of flaps) if (f.path.length) { if (drawFlap(name, time)) landed++; busy ||= f.path.length > 0 }
    if (shaken) {
      const t = (time - shaken.at) / RATTLE
      for (let c = 0; c < COLS; c++) {
        const f = flaps.get(`${shaken.row} ${c}`), swing = t < 1 ? Math.abs(Math.sin(t * 15 + c * 0.7)) * (1 - t) * 0.3 : 0
        if (f && !f.path.length) draw(rect(`${shaken.row} ${c}`), f.face, swing ? { letter: '', mark: '' } : null, swing)
      }
      if (t < 1) busy = true; else shaken = null
    }
    if (landed) clack(landed)
    if (busy) wake()
  }
  const wake = () => { frame ||= requestAnimationFrame(tick) }

  const all = () => { if (!plan) return; g.clearRect(0, 0, plan.w, plan.h); drawLamps(); const now = performance.now(); for (const name of flaps.keys()) drawFlap(name, now) }

  // The way to a new face: one flap for a letter that is typed or taken back,
  // a run through the alphabet for everything the board answers.
  const pathTo = (from, to, c, r, now) => {
    const run = r === 'word' ? 4 + 2 * c : to.mark && !from.mark ? turnsOf(c) : from.mark ? 2 + c : 1
    const wait = from.mark && !to.mark ? r * 34 : 0
    return Array.from({ length: run }, (_, i) => ({ face: i === run - 1 ? to : { letter: any(), mark: '' }, at: now + wait + i * FALL }))
  }

  return {
    fit(next, dpr) {
      plan = next; k = dpr; faces = makeFaces()
      canvas.width = Math.round(plan.w * k); canvas.height = Math.round(plan.h * k)
      g.setTransform(canvas.width / plan.w, 0, 0, canvas.height / plan.h, 0, 0)
      for (const name of flaps.keys()) { const r = parseInt(name, 10); if (r >= lamps.length) flaps.delete(name) }
      all()
    },
    show({ rows, word, lamps: lit }, calm) {
      const now = performance.now(), fewer = lit.length < lamps.length
      let turned = 0
      lamps = lit
      if (fewer) for (const name of [...flaps.keys()]) if (parseInt(name, 10) >= rows.length) flaps.delete(name)
      const aim = (r, c, face) => {
        const name = `${r} ${c}`, f = flap(name, face), last = f.path.at(-1)?.face ?? f.face
        if (same(last, face)) return
        if (f.path.length && now > f.path[0].at) f.face = f.path[0].face
        f.path = calm ? [] : pathTo(f.face, face, c, r, now)
        if (calm) { f.face = face; turned++ }
      }
      rows.forEach((row, r) => row.forEach((face, c) => aim(r, c, face)))
      word.forEach((face, c) => aim('word', c, face))
      all()
      if (turned) clack(turned)
      if (!calm) wake()
    },
    rattle(row) { shaken = { row, at: performance.now() }; wake() },
    cheer(row) {
      const now = performance.now()
      for (let c = 0; c < COLS; c++) { const f = flaps.get(`${row} ${c}`); for (let i = 0; i < 2; i++) f.path.push({ face: f.face, at: now + 260 + c * 90 + i * 560 }) }
      wake()
    },
    stop() { cancelAnimationFrame(frame) },
  }
}
