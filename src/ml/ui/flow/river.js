// The picture of a large file on its way through a model (Flow.jsx). Every tile is a real
// piece of this run: it leaves its place in the file, waits, lies in the one slot while the
// model learns from it, and is let go. The cells of the file fill as the pass goes on.
//
//   const river = makeRiver(canvas)     river.set(report)   river.loss([…])   river.look(on, still)   river.rest(yes)   river.size()   river.end()
import { readTheme } from '../../stage/theme.js'

const TILE = { w: 50, h: 34 }, FLY = 190, FADE = 260 // size of a piece, ms of a flight and of letting go
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const round = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)) }

/** Where everything stands: from left to right, or from top to bottom where it is narrow. */
function plan(w, h) {
  const tall = w < 560
  if (tall) {
    const file = { x: 2, y: 28, w: w - 4, h: h * 0.36 }
    return { tall, file, slot: { x: w * 0.24, y: h - 78 }, model: { x: w - clamp(w * 0.13, 36, 52) - 10, y: h - 78, r: clamp(w * 0.13, 36, 52) }, wait: { dx: 0, dy: -1, gap: 9 } }
  }
  const file = { x: 2, y: 28, w: w * 0.44, h: h - 34 }
  return { tall, file, slot: { x: w * 0.63, y: h * 0.53 }, model: { x: w - clamp(h * 0.24, 56, 84) - 18, y: h * 0.53, r: clamp(h * 0.24, 56, 84) }, wait: { dx: -1, dy: 0, gap: 10 } }
}

/** The file as a field of cells, each one piece, or several where there are very many. */
function cells(box, pieces, middle) {
  const most = Math.floor((box.w * box.h) / 62), per = Math.max(1, Math.ceil(pieces / most)), n = Math.max(1, Math.ceil(pieces / per))
  let cols = Math.max(1, Math.round(Math.sqrt((n * box.w) / box.h * 0.72)))
  cols = Math.min(cols, n)
  const rows = Math.ceil(n / cols), cw = Math.min(box.w / cols, 76), ch = Math.min(box.h / rows, 44), gap = clamp(Math.min(cw, ch) * 0.18, 1.2, 4)
  const top = box.y + (middle ? Math.max(0, Math.min(box.h - rows * ch, middle - box.y - (rows * ch) / 2)) : 0) // a small file stands level with the slot
  return { n, per, cols, rows, top, right: box.x + cols * cw - gap, at: (i) => ({ x: box.x + (i % cols) * cw, y: top + Math.floor(i / cols) * ch, w: cw - gap, h: ch - gap }) }
}

export function makeRiver(canvas) {
  const c = canvas.getContext('2d')
  let theme = readTheme(canvas), w = 0, h = 0, at = null, grid = null, report = null, frame = 0, last = 0, on = false, still = false, rests = false
  let losses = [], pulse = 0, share = 0
  const tiles = new Map()

  function size() {
    const box = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1)
    if (!box.width) return
    w = box.width; h = box.height
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    at = plan(w, h); grid = null
    if (report) set(report)
    draw()
  }
  const total = () => report?.pieces || Math.max(1, Math.round((report?.bytesAll || 1) / Math.max(1, (report?.bytes || 1) / Math.max(1, report?.piece || 1))))

  function set(next) {
    report = next
    if (!at) return
    const n = total()
    if (!grid || grid.of !== n) grid = { ...cells(at.file, n, at.tall ? 0 : at.slot.y), of: n }
    const seen = new Set()
    for (const p of next.piecesNow ?? []) {
      const key = `${p.pass}/${p.number}`
      seen.add(key)
      let t = tiles.get(key)
      if (!t) {
        if (p.state === 'released') continue // it came and went between two reports: its cell says so
        const from = grid.at(Math.min(grid.n - 1, Math.floor(p.number / grid.per)))
        tiles.set(key, t = { key, number: p.number, x: from.x + from.w / 2, y: from.y + from.h / 2, s: from.w / TILE.w, a: 0, gone: 0, hold: 0 })
      }
      t.state = p.state
    }
    for (const t of tiles.values()) if (!seen.has(t.key)) t.state = 'released'
    wake()
  }

  /** Where each tile wants to be: in the slot, or in the row that waits in front of it. */
  function goals() {
    let row = 0
    const list = [...tiles.values()].sort((a, b) => a.key.localeCompare(b.key, 'en', { numeric: true }))
    for (const t of list) {
      if (t.state === 'learning' || t.state === 'sending') Object.assign(t, { tx: at.slot.x, ty: at.slot.y, ts: 1, ta: 1, row: 0 })
      else if (t.state === 'released') Object.assign(t, { tx: t.x, ty: t.y, ts: t.s * 0.9, ta: 0 })
      else {
        row += 1
        const away = (at.tall ? TILE.h : TILE.w) * 0.5 + 24 + (row - 1) * (at.wait.gap + 2)
        Object.assign(t, { tx: at.slot.x + at.wait.dx * (away + (at.tall ? 0 : TILE.w / 2)), ty: at.slot.y + at.wait.dy * (away + (at.tall ? TILE.h / 2 : 0)), ts: 0.92 - Math.min(row, 4) * 0.04, ta: t.state === 'reading' ? 0.55 : Math.max(0.3, 1 - (row - 1) * 0.16), row })
      }
    }
    return list.sort((a, b) => (b.row ?? 9) - (a.row ?? 9))
  }

  function tile(t, now) {
    const k = t.s, tw = TILE.w * k, th = TILE.h * k, x = t.x - tw / 2, y = t.y - th / 2
    c.globalAlpha = t.a
    round(c, x, y, tw, th, 6 * k)
    c.fillStyle = theme.css(theme.ground); c.fill()
    c.fillStyle = theme.css('main', theme.dark ? 0.2 : 0.16); c.fill()
    c.strokeStyle = theme.css('main', 0.95); c.lineWidth = 1.2; c.stroke()
    if (k > 0.45) {
      // its rows; while it is learned they go over to the model
      for (let i = 0; i < 4; i++) {
        const ly = y + th * (0.44 + i * 0.145), busy = t.state === 'learning' && !still && !rests
        const run = busy ? 0.5 + 0.5 * Math.sin(now / 170 - i * 0.9) : 0.6
        c.strokeStyle = theme.css('main', 0.35 + 0.5 * run); c.lineWidth = 1.5 * k
        c.beginPath(); c.moveTo(x + tw * 0.14, ly); c.lineTo(x + tw * (0.14 + 0.72 * (0.55 + 0.45 * run)), ly); c.stroke()
      }
      c.fillStyle = theme.css('ink1', 0.95); c.font = `500 ${10.5 * k}px ${theme.mono}`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'
      c.fillText((t.number + 1).toLocaleString('en-US'), x + tw * 0.14, y + th * 0.33)
    }
    c.globalAlpha = 1
  }

  function draw(now = performance.now()) {
    if (!at) return
    c.clearRect(0, 0, w, h)
    const { slot, model, file, tall } = at
    c.font = `500 14px ${theme.font}`; c.textBaseline = 'alphabetic'; c.fillStyle = theme.css('ink2')
    c.textAlign = 'left'; c.fillText(grid?.per > 1 ? `The file, one cell is ${grid.per} pieces` : 'The file, piece by piece', file.x, (grid?.top ?? file.y) - 14)
    if (!report || !grid) return

    // the file
    const done = report.piece ?? 0, learning = (report.piecesNow ?? []).filter((p) => p.state !== 'released')
    for (let i = 0; i < grid.n; i++) {
      const q = grid.at(i), full = clamp((done - i * grid.per) / grid.per, 0, 1)
      round(c, q.x, q.y, q.w, q.h, Math.min(3, q.h * 0.3))
      c.fillStyle = theme.css('ink1', theme.dark ? 0.09 : 0.08); c.fill()
      if (report.pass > 0) { c.fillStyle = theme.css('main', 0.16); c.fill() } // it was all read once before
      // the newest shine, and calm down behind the place where the reading is
      if (full > 0) { const ago = (done - i * grid.per) / grid.per; c.fillStyle = theme.css('main', full * (0.34 + 0.6 * Math.exp(-Math.max(0, ago - 1) / 5))); c.fill() }
    }
    for (const p of learning) {
      const q = grid.at(Math.min(grid.n - 1, Math.floor(p.number / grid.per)))
      round(c, q.x - 0.5, q.y - 0.5, q.w + 1, q.h + 1, Math.min(3.5, q.h * 0.3))
      c.strokeStyle = theme.css('ink1', 0.9); c.lineWidth = 1.2; c.stroke()
    }

    // the way: from the file to the slot, from the slot to the model
    c.strokeStyle = theme.css('ink1', 0.16); c.lineWidth = 1.2
    c.beginPath()
    if (tall) { c.moveTo(slot.x, file.y + file.h + 14); c.lineTo(slot.x, slot.y - 30) } else { c.moveTo(grid.right + 14, slot.y); c.lineTo(slot.x - 40, slot.y) }
    c.moveTo(slot.x + 40, slot.y); c.lineTo(model.x - model.r - 12, model.y); c.stroke()

    // rows that the model takes in right now
    const inSlot = [...tiles.values()].find((t) => t.state === 'learning' && Math.abs(t.x - slot.x) < 30 && Math.abs(t.y - slot.y) < 30)
    if (inSlot && !still && !rests) {
      const a = slot.x + 36, b = model.x - model.r - 4
      for (let i = 0; i < 7; i++) {
        const k = ((now / 900 + i / 7) % 1), x = a + (b - a) * k, y = slot.y + (i % 2 ? 1 : -1) * 5 * (1 - k) * ((i % 3) + 0.4)
        c.strokeStyle = theme.css('main', Math.sin(k * Math.PI) * 0.9); c.lineWidth = 2
        c.beginPath(); c.moveTo(x, y); c.lineTo(Math.min(b + 4, x + 9), y); c.stroke()
      }
    }

    // the slot
    round(c, slot.x - TILE.w / 2 - 8, slot.y - TILE.h / 2 - 8, TILE.w + 16, TILE.h + 16, 12)
    c.strokeStyle = theme.css('ink1', 0.5); c.lineWidth = 1.5; c.stroke()
    c.fillStyle = theme.css('ink2'); c.textAlign = 'center'
    c.fillText('One slot', slot.x, slot.y + TILE.h / 2 + 30)

    // the model: a ring for this pass, and what it has learned so far
    const r = model.r
    c.lineWidth = tall ? 4 : 5; c.strokeStyle = theme.css('ink1', 0.1)
    c.beginPath(); c.arc(model.x, model.y, r, 0, Math.PI * 2); c.stroke()
    c.strokeStyle = theme.css('main'); c.lineCap = 'round'
    if (share > 0.002) { c.beginPath(); c.arc(model.x, model.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * share); c.stroke() }
    c.lineCap = 'butt'
    if (pulse > 0) { c.strokeStyle = theme.css('main', pulse * 0.5); c.lineWidth = 1.5; c.beginPath(); c.arc(model.x, model.y, r + 5 + (1 - pulse) * 10, 0, Math.PI * 2); c.stroke() }
    if (losses.length > 1) {
      const lo = Math.min(...losses), hi = Math.max(...losses), span = hi - lo || 1, W = r * 1.16, H = r * 0.62
      c.strokeStyle = theme.css('ink1', 0.9); c.lineWidth = 1.8; c.lineJoin = 'round'; c.beginPath()
      losses.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](model.x - W / 2 + (W * i) / (losses.length - 1), model.y - H / 2 + H * (1 - (v - lo) / span)))
      c.stroke()
    }
    c.fillStyle = theme.css('ink2'); c.textAlign = 'center'; c.fillText('The model', model.x, model.y + r + 26)

    for (const t of goals()) tile(t, now)
  }

  function beat(now) {
    frame = 0
    const dt = Math.min(64, now - (last || now)); last = now
    const near = 1 - Math.exp(-dt / FLY), slow = 1 - Math.exp(-dt / (FLY * 1.5))
    let moves = false
    goals()
    for (const t of tiles.values()) {
      if (t.state === 'released') {
        t.a -= dt / FADE; t.s *= 1 - dt / 1600
        if (t.a <= 0) { tiles.delete(t.key); pulse = 1 }
        moves = true; continue
      }
      t.x += (t.tx - t.x) * near; t.y += (t.ty - t.y) * slow; t.s += (t.ts - t.s) * near; t.a += (t.ta - t.a) * near
      if ((t.state === 'learning' && !rests) || Math.abs(t.tx - t.x) + Math.abs(t.ty - t.y) > 0.4 || Math.abs(t.ta - t.a) > 0.01) moves = true
    }
    const to = wanted()
    share = to < share - 0.5 ? to : share + (to - share) * near
    if (Math.abs(to - share) > 0.001) moves = true
    if (pulse > 0) { pulse = Math.max(0, pulse - dt / 520); moves = true }
    draw(now)
    if (moves) wake(); else last = 0
  }
  const wanted = () => clamp(report?.pieces ? (report.piece ?? 0) / report.pieces : report?.bytesAll ? report.bytes / report.bytesAll : 0, 0, 1)
  function wake() {
    if (still) { // everything is where it belongs at once, and nothing glides
      goals()
      for (const t of [...tiles.values()]) { if (t.state === 'released') tiles.delete(t.key); else Object.assign(t, { x: t.tx, y: t.ty, s: t.ts, a: t.ta }) }
      share = wanted(); pulse = 0
      if (on) draw()
      return
    }
    if (on && !frame) frame = requestAnimationFrame(beat)
  }
  return {
    set, size,
    loss(list) { const every = Math.ceil(list.length / 90); losses = every > 1 ? list.filter((_, i) => i % every === 0 || i === list.length - 1) : list },
    look(seen, calm) { on = seen; still = calm; if (on) { last = 0; draw(); wake() } else { cancelAnimationFrame(frame); frame = 0 } },
    /** A run that rests keeps its pieces where they are, and no row moves. */
    rest(yes) { rests = yes; wake() },
    paint() { theme = readTheme(canvas); draw() },
    clear() { tiles.clear(); report = null; grid = null; losses = []; share = 0; pulse = 0; draw() },
    end() { cancelAnimationFrame(frame); frame = 0; on = false },
  }
}
