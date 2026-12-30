// Puts a game of Sudoku on the wall. One canvas over the whole stage; the cells,
// the shelf and the buttons over it are plain elements without a look, laid out
// by the same plan. No frame is drawn while nothing moves.
//
//   const painter = makePainter(canvas, onPlan)     onPlan(plan) when the stage has a new size
//   painter.show({ game, chosen, notes, blank, won })
//   painter.press(n)       a finger is on tile n of the shelf, 0 for none
//   painter.stop()
import { glow, stamps } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { CELLS, PEERS, UNITS, clashes, finished } from './engine.js'
import makeTiles from './tiles.js'
import { layOut, paintMural, paintWall } from './wall.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)'), finger = window.matchMedia('(pointer: coarse)')
const FLY = 170, LIFT = 130, DROP = 210, CRACK = 170, SHINE = 420, BLOOM = 380, MURAL = 900 // ms, the last one is the wait for the picture
const out = (t) => 1 - (1 - t) ** 3
const over = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2 // a little too far, and back
const EMPTY = { game: null, chosen: -1, notes: false, blank: false, won: false }

export default function makePainter(canvas, onPlan) {
  const ctx = canvas.getContext('2d'), tiles = makeTiles(), stamp = stamps(), feel = makeFeel()
  let pen = ctx // the canvas, or the layer that is being painted
  let plan = null, raf = 0, last = 0, now = 0, shown = 0, seen = EMPTY, faces = [], done = new Set(), pressed = 0, wonAt = 0
  const moves = new Map()           // cell: how its tile comes, { kind, from, at, ms }
  const gone = [], shines = []      // tiles being taken out, light that runs over a cell
  const blooms = new Map()          // flower: when it opened
  const frame = { x: 0, y: 0, fx: 0, fy: 0, at: -1e9 }, press = Array(10).fill(0)

  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop) } }

  const view = stageCanvas(canvas, 1, 1, { box: (w, h) => { plan = layOut(w, h, finger.matches); return [0, 0, w, h] }, redraw: () => { settle(); onPlan(plan); draw() } })
  const settle = () => { canvas.dataset.k = canvas.width / view.w; if (seen.chosen >= 0) { [frame.x, frame.y] = plan.at(seen.chosen); frame.at = -1e9 } }
  settle()
  onPlan(plan)

  const faceOf = ({ game, chosen }, i) => {
    const n = game.board[i]
    return n ? { n, kind: game.puzzle[i] ? 'given' : i !== chosen && n !== game.solution[i] ? 'wrong' : 'own' } : null
  }
  // Four flowers for a box that is done, one for every crossing at the end.
  const flowersOf = (b) => { const r = Math.floor(b / 3) * 3, c = (b % 3) * 3; return [[0, 0], [0, 1], [1, 0], [1, 1]].map(([y, x]) => (r + y) * 9 + c + x) }

  const show = (next) => {
    const was = seen, start = performance.now(), fresh = next.game?.puzzle !== was.game?.puzzle
    seen = { ...next }
    shown++
    if (!next.game) { faces = []; done = new Set(); moves.clear(); blooms.clear(); gone.length = shines.length = 0; feel.clear(); wake(); return }
    const before = faces
    faces = Array.from({ length: CELLS }, (_, i) => faceOf(next, i))
    const has = finished(next.game.board, next.game.solution)
    if (fresh) {
      done = has; moves.clear(); blooms.clear(); gone.length = shines.length = 0; feel.clear()
      for (const key of has) if (key[0] === 'b') for (const f of flowersOf(+key[1])) blooms.set(f, start - BLOOM)
      if (!calm.matches) faces.forEach((f, i) => { if (f) moves.set(i, { kind: 'drop', at: start + (Math.floor(i / 9) + (i % 9)) * 22, ms: DROP }) })
    } else if (!calm.matches) {
      faces.forEach((f, i) => {
        const b = before[i]
        if (f?.n === b?.n) { if (f?.kind === 'wrong' && b.kind !== 'wrong') moves.set(i, { kind: 'crack', at: start, ms: CRACK }); return }
        if (b) gone.push({ i, face: b, at: start })
        if (f && f.kind !== 'given') moves.set(i, { kind: 'fly', from: plan.tilesAt[f.n - 1], at: start, ms: FLY })
        else moves.delete(i)
      })
    }
    if (!fresh) {
      const lately = (key) => has.has(key) && !done.has(key), wait = calm.matches ? 0 : FLY
      for (const { key, cells } of UNITS) {
        if (!lately(key)) continue
        if (!calm.matches) cells.forEach((i, n) => shines.push({ i, at: start + wait + n * 28 }))
        if (key[0] === 'b') flowersOf(+key[1]).forEach((f, n) => blooms.set(f, start + wait + n * 60 - (calm.matches ? BLOOM : 0)))
      }
      for (let b = 0; b < 9; b++) if (!has.has(`b${b}`)) for (const f of flowersOf(b)) blooms.delete(f)
      done = has
    }
    if (next.won && !was.won) {
      wonAt = calm.matches ? -1e9 : start
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (!blooms.has(r * 9 + c)) blooms.set(r * 9 + c, calm.matches ? start - BLOOM : start + 350 + (r + c) * 60)
      if (!calm.matches) for (let i = 0; i < CELLS; i++) shines.push({ i, at: start + 300 + (Math.floor(i / 9) + (i % 9)) * 55 })
    }
    if (next.chosen !== was.chosen || fresh) {
      if (next.chosen >= 0) {
        const still = calm.matches || was.chosen < 0 || fresh, t = Math.min(1, (start - frame.at) / 80)
        const x = frame.fx + (frame.x - frame.fx) * out(t), y = frame.fy + (frame.y - frame.fy) * out(t)
        ;[frame.x, frame.y] = plan.at(next.chosen)
        frame.fx = still ? frame.x : x; frame.fy = still ? frame.y : y
        frame.at = start
      }
    }
    wake()
  }

  /* ── The picture ─────────────────────────────────── */
  const put = (x, y, scale, C, paint) => { pen.save(); pen.translate(x + C / 2, y + C / 2); pen.scale(scale, scale); pen.translate(-C / 2, -C / 2); paint(); pen.restore() }
  // On a tile the colour goes under the paint of the digit, on mortar over it.
  const wash = (i, colour) => { const [x, y] = plan.at(i), m = plan.C * 0.022; pen.globalCompositeOperation = faces[i] ? 'multiply' : 'source-over'; pen.fillStyle = colour; pen.beginPath(); pen.roundRect(x + m, y + m, plan.C - m * 2, plan.C - m * 2, plan.C * 0.05); pen.fill(); pen.globalCompositeOperation = 'source-over' }

  const drawTile = (i, f) => {
    const { C } = plan, [x, y] = plan.at(i), m = moves.get(i), t = m ? Math.min(1, (now - m.at) / m.ms) : 1, n = seen.blank ? 0 : f.n
    const paint = (kind = f.kind) => tiles.tile(pen, 0, 0, C, n, seen.blank && kind === 'wrong' ? 'own' : kind)
    if (!m || t >= 1) { if (m) landed(i, m); put(x, y, 1, C, paint); return }
    if (t < 0) return
    if (m.kind === 'drop') { pen.globalAlpha = Math.min(1, t * 3); put(x, y, 1.35 - 0.35 * out(t), C, paint); pen.globalAlpha = 1 }
    if (m.kind === 'crack') put(x + Math.sin(t * 19) * C * 0.03 * (1 - t), y, 1, C, () => paint(t < 0.25 ? 'own' : 'wrong'))
  }
  const landed = (i, m) => {
    moves.delete(i)
    if (m.kind !== 'fly') return
    const { C } = plan, [x, y] = plan.at(i)
    feel.sparks(x + C / 2, y + C * 0.96, { color: ['#e9c9a4', '#b98663', '#fff3dc'], n: 7, speed: C * 0.022, size: C * 0.05, fall: C * 0.0016, life: 20, dir: -Math.PI / 2, wide: 2.8 })
  }

  const marked = () => seen.chosen >= 0 && !seen.blank && !seen.won

  const drawCells = () => {
    const { C, at } = plan, { game, chosen, blank } = seen, mark = marked(), value = mark ? game?.board[chosen] : 0
    view.stamp(pen, 'wall', 'wall', (g) => paintWall(g, plan))
    for (let i = 0; i < CELLS; i++) {
      const f = faces[i], [x, y] = at(i), m = f && moves.get(i)
      if (!f || m) { tiles.clay(pen, x, y, C, i * 7 + Math.floor(i / 9)); if (!f && game && !blank && game.notes[i]) tiles.notes(pen, x, y, C, game.notes[i]) }
      if (f && m?.kind !== 'fly') drawTile(i, f)
    }
    if (mark) {
      const clash = value ? new Set(clashes(game.board, chosen)) : null
      for (const i of PEERS[chosen]) wash(i, faces[i] ? '#ffedb4' : 'rgba(255, 190, 96, 0.2)')
      if (value) for (let i = 0; i < CELLS; i++) {
        if (i === chosen || game.board[i] !== value) continue
        const bad = clash.has(i), [x, y] = at(i), w = Math.max(2, C * 0.055)
        wash(i, bad ? '#ffb8a6' : '#ffd968')
        pen.strokeStyle = bad ? '#c22a14' : '#c98400'; pen.lineWidth = w; pen.setLineDash(bad ? [C * 0.14, C * 0.07] : [])
        pen.beginPath(); pen.roundRect(x + w * 0.9, y + w * 0.9, C - w * 1.8, C - w * 1.8, C * 0.05); pen.stroke(); pen.setLineDash([])
      }
    }
  }

  // What comes, goes and shines over the cells.
  const drawChanges = () => {
    const { C, at } = plan, { game, chosen } = seen
    for (const g of gone) { const t = (now - g.at) / LIFT, [x, y] = at(g.i); if (t < 1) { ctx.globalAlpha = 1 - t; put(x, y - C * 0.16 * out(t), 1 + 0.12 * t, C, () => tiles.tile(ctx, 0, 0, C, g.face.n, g.face.kind)); ctx.globalAlpha = 1 } }
    for (const [f, start] of blooms) {
      const t = Math.min(1, (now - start) / BLOOM), [x, y] = at(f), next = at(f + 10)
      if (t > 0) { ctx.save(); ctx.translate((x + C + next[0]) / 2, (y + C + next[1]) / 2); ctx.rotate((1 - out(t)) * -0.9); const s = over(t); ctx.scale(s, s); tiles.flower(ctx, 0, 0, C); ctx.restore() }
    }
    for (const s of shines) {
      const t = (now - s.at) / SHINE
      if (t <= 0 || t >= 1) continue
      const [x, y] = at(s.i), a = x - C + t * C * 2.2
      ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, C, C, C * 0.05); ctx.clip()
      const light = ctx.createLinearGradient(a, y, a + C * 0.7, y + C * 0.3)
      light.addColorStop(0, 'rgba(255, 240, 170, 0)'); light.addColorStop(0.5, 'rgba(255, 246, 200, 0.85)'); light.addColorStop(1, 'rgba(255, 240, 170, 0)')
      ctx.fillStyle = light; ctx.fillRect(x, y, C, C); ctx.restore()
    }
    if (marked()) {
      const t = calm.matches ? 1 : Math.min(1, (now - frame.at) / 80), x = frame.fx + (frame.x - frame.fx) * out(t), y = frame.fy + (frame.y - frame.fy) * out(t), w = Math.max(3, C * 0.085)
      if (!game.board[chosen]) glow(ctx, x + C / 2, y + C / 2, C * 0.75, '#ffcf6a', 0.5)
      for (const [colour, wide] of [['#4b2600', w + 3], ['#ffd043', w]]) { ctx.strokeStyle = colour; ctx.lineWidth = wide; ctx.beginPath(); ctx.roundRect(x, y, C, C, C * 0.09); ctx.stroke() }
    }
  }

  // The shelf: behind each tile stand the others that are still to come.
  const drawShelf = () => {
    const { tilesAt } = plan, { game, notes, blank, won } = seen
    if (won) return
    const left = Array(10).fill(9)
    if (game) for (const v of game.board) left[v]--
    for (let n = 1; n <= 9; n++) {
      const { x, y, size } = tilesAt[n - 1], many = Math.max(0, left[n]), step = Math.max(1.4, size * 0.032), down = press[n] * size * 0.05
      if (!many) { pen.globalAlpha = 0.5; pen.fillStyle = '#7a4a14'; pen.beginPath(); pen.ellipse(x + size / 2, y + size * 0.97, size * 0.4, size * 0.035, 0, 0, 7); pen.fill(); pen.globalAlpha = 1; continue }
      pen.fillStyle = 'rgba(80, 38, 6, 0.32)'; pen.fillRect(x + size * 0.1, y - many * step + size * 0.12, size + many * step, size * 0.88 + many * step)
      for (let k = many - 1; k > 0; k--) {
        const a = x + k * step, b = y - k * step
        pen.fillStyle = '#7d766a'; pen.beginPath(); pen.roundRect(a + size * 0.02, b + size * 0.02, size * 0.97, size * 0.97, size * 0.06); pen.fill()
        pen.fillStyle = k % 2 ? '#e6e0d0' : '#f4f0e4'; pen.beginPath(); pen.roundRect(a + size * 0.02, b + size * 0.02, size * 0.95, size * 0.95, size * 0.06); pen.fill()
      }
      put(x, y + down, 1 - press[n] * 0.03, size, () => {
        if (notes && !blank) { tiles.clay(pen, 0, 0, size, n); tiles.chalk(pen, 0, 0, size, n) } else tiles.tile(pen, 0, 0, size, blank ? 0 : n, 'own')
      })
    }
  }

  // Tile by tile, from the upper left corner.
  const drawMural = () => {
    const { mural } = plan
    if (!seen.won || !mural) return
    const { x, y, w, h, T, tall } = mural
    ctx.globalAlpha = Math.max(0, Math.min(1, (now - wonAt - MURAL) / 200)); ctx.fillStyle = 'rgba(74, 34, 4, 0.34)'; ctx.fillRect(x + 5, y + 7, w, h); ctx.globalAlpha = 1
    for (let i = 0; i < tall * 3; i++) {
      const a = (i % 3) * T, b = Math.floor(i / 3) * T, t = Math.min(1, (now - wonAt - MURAL / 2 - i * 45) / DROP)
      if (t <= 0) continue
      ctx.save(); ctx.globalAlpha = Math.min(1, t * 3); ctx.translate(x + a + T / 2, y + b + T / 2); const s = 1.25 - 0.25 * out(t); ctx.scale(s, s); ctx.translate(-T / 2, -T / 2)
      ctx.beginPath(); ctx.rect(0, 0, T, T); ctx.clip(); stamp(ctx, `mural-${w}-${tall}`, -a, -b, w, h, (g) => paintMural(g, mural)); ctx.restore()
    }
  }

  const drawFlights = () => {
    const { C } = plan
    for (const [i, m] of moves) {
      if (m.kind !== 'fly') continue
      const t = Math.min(1, (now - m.at) / m.ms), f = faces[i], [x, y] = plan.at(i), e = out(t), big = m.from.size / C
      if (t >= 1 || !f) { landed(i, m); if (f) drawTile(i, f); continue }
      const s = big + (1 - big) * e + Math.sin(t * Math.PI) * 0.16, a = m.from.x + (big - 1) * C / 2 + (x - m.from.x - (big - 1) * C / 2) * e, b = m.from.y + (big - 1) * C / 2 + (y - m.from.y - (big - 1) * C / 2) * e
      ctx.fillStyle = 'rgba(50, 22, 6, 0.28)'; ctx.fillRect(a + C * 0.12, b + C * 0.16, C * s, C * s)
      put(a, b, s, C, () => tiles.tile(ctx, 0, 0, C, f.n, f.kind))
    }
  }

  const draw = () => {
    feel.before(ctx, view)
    // Nearly always everything but a tile or two rests: that is one picture then.
    const rests = [...moves.values()].every((m) => m.kind === 'fly'), shelf = press.every((p) => p === 0 || p === 1)
    if (rests) view.stamp(ctx, 'rest', `${shown} ${[...moves.keys()]} ${shelf && press}`, (g) => { pen = g; g.canvas.dataset.k = canvas.dataset.k; drawCells(); if (shelf) drawShelf(); pen = ctx })
    else drawCells()
    drawChanges()
    if (!rests || !shelf) drawShelf()
    drawMural()
    drawFlights()
    feel.after(ctx)
  }

  function loop(time) {
    raf = 0
    const passed = Math.min(50, time - last)
    last = time
    now = performance.now()
    let busy = false
    for (let n = 1; n <= 9; n++) { const to = n === pressed ? 1 : 0; if (press[n] !== to) { press[n] = calm.matches ? to : to > press[n] ? Math.min(1, press[n] + passed / 45) : Math.max(0, press[n] - passed / 110); busy ||= press[n] !== to } }
    feel.steps(passed / 16.7)
    draw()
    for (const list of [[gone, LIFT], [shines, SHINE]]) for (let i = list[0].length - 1; i >= 0; i--) if (now - list[0][i].at > list[1]) list[0].splice(i, 1)
    busy ||= moves.size > 0 || gone.length > 0 || shines.length > 0 || feel.busy || now - frame.at < 100 || (seen.won && now - wonAt < MURAL * 2)
    for (const start of blooms.values()) if (now - start < BLOOM + 40) busy = true
    if (busy) raf = requestAnimationFrame(loop)
  }

  return {
    show,
    press(n) { if (pressed !== n) { pressed = n; wake() } },
    stop() { cancelAnimationFrame(raf); raf = -1; view.stop() },
  }
}
