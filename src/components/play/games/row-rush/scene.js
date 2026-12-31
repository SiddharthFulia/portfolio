// Row Rush drawn: the looms in a dark hall under a lamp, the pieces, and the rows that are
// pulled out and fly to the loom they are sent to.
//
//   const scene = makeScene(canvas, { live, me, colors, onPlan, onHud, want })
//   want(now, well, begun)   once for every picture, with the own well: sets what the player wants
//   scene.cell() px of a cell of the own loom, scene.dispose()
import plan from './plan'
import { makePatches, paintBoard } from './cloth'
import makeLoom from './looms'
import * as sounds from './sounds'

const TAU = Math.PI * 2, FLIGHT_MS = 620, FALL_MS = 700, LAG_MS = 17
// The next pieces, the first one larger: cells of plan's c from one to the next, and of the board they lie on.
const NEXT = { first: 1, later: 0.76, step: 2.65, rim: 0.55 }
const mix = (a, b, p) => a + (b - a) * p
const curve = (a, b, c, d, p) => { const q = 1 - p; return q * q * q * a + 3 * q * q * p * b + 3 * q * p * p * c + p * p * p * d }
const still = window.matchMedia('(prefers-reduced-motion: reduce)')
const calm = () => still.matches

export default function makeScene(canvas, { live, me, colors, onPlan, onHud, want }) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  let raf = 0, size = null, now = null, looms = [], back = null, patches = new Map(), dpr = 1
  let ribbons = [], lint = [], hud = '', aimAt = null, seen = null, own0 = null, begun = false, groundAt = 0, wool = null
  const piece = { n: -1, x: 0, y: 0 }

  const patchesOf = (c) => { if (!patches.has(c)) patches.set(c, makePatches(c)); return patches.get(c) }

  // The hall: a plum wall, the floor, and the light of a lamp above the own loom.
  function paintBack(w, h) {
    back = document.createElement('canvas'); back.width = w; back.height = h
    const g = back.getContext('2d'), floor = h * 0.86, own = now.own ?? { x: now.w / 2 - 80, c: 18 }, lx = (own.x + 4.5 * own.c) * dpr
    const wall = g.createLinearGradient(0, 0, 0, floor)
    wall.addColorStop(0, '#170f18'); wall.addColorStop(1, '#2c1a24')
    g.fillStyle = wall; g.fillRect(0, 0, w, floor)
    const ground = g.createLinearGradient(0, floor, 0, h)
    ground.addColorStop(0, '#3a2229'); ground.addColorStop(1, '#1d1118')
    g.fillStyle = ground; g.fillRect(0, floor, w, h - floor)
    g.fillStyle = 'rgb(255 190 140 / 0.12)'; g.fillRect(0, floor, w, Math.max(1, dpr))
    const light = g.createRadialGradient(lx, -h * 0.1, 0, lx, h * 0.25, Math.max(w * 0.42, h * 0.8))
    light.addColorStop(0, 'rgb(255 190 118 / 0.42)'); light.addColorStop(0.45, 'rgb(255 160 96 / 0.13)'); light.addColorStop(1, 'rgb(255 150 90 / 0)')
    g.fillStyle = light; g.fillRect(0, 0, w, h)
    if (now.next) { const { x, y, w: wide, h: tall, c } = now.next; paintBoard(g, x * dpr, y * dpr, wide * dpr, tall * dpr, c * dpr) }
    // Every small loom hangs on a cord.
    for (const o of now.others) {
      const x = (o.x + 4.5 * o.c) * dpr, y = o.y * dpr, c = o.c * dpr, nail = y - c * 1.6
      g.strokeStyle = 'rgb(222 186 140 / 0.55)'; g.lineWidth = Math.max(1, c * 0.1)
      for (const side of [-1, 1]) { g.beginPath(); g.moveTo(x, nail); g.lineTo(x + side * c * 2.6, y - c * 0.6); g.stroke() }
      g.fillStyle = '#e4b065'; g.beginPath(); g.arc(x, nail, Math.max(1.4, c * 0.2), 0, TAU); g.fill()
    }
  }

  function fit() {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h || !live.rules) return false
    const k = Math.min(2, window.devicePixelRatio || 1)
    if (size && size.w === w && size.h === h && dpr === k) return true
    dpr = k; size = { w, h }
    canvas.width = Math.round(w * k); canvas.height = Math.round(h * k)
    now = plan(w, h, live.seats, me)
    patches = new Map()
    // Whole px of the canvas for a cell, so that the threads stay sharp.
    looms = []
    for (const o of [now.own, ...now.others]) if (o) {
      const c = Math.max(2, Math.floor(o.c * k)), shift = (o.c * k - c) * 4.5
      looms[o.seat] = makeLoom({ rules: live.rules, seat: o.seat, x: Math.round(o.x * k + shift), y: Math.round(o.y * k), c, color: colors[o.seat], patch: patchesOf(c), calm })
    }
    paintBack(canvas.width, canvas.height)
    ribbons = []; lint = []; aimAt = null
    onPlan(now)
    return true
  }

  /** A row leaves its loom as one ribbon: to another one, or, when it sends nothing, down to the floor. */
  function fly(loom, row, cells, to, t, k) {
    const { W } = live.rules.look, side = !to && k % 2 ? -1 : 1, list = Array.from({ length: W }, (_, i) => (side > 0 ? W - 1 - i : i)) // what leaves first comes first
    ribbons.push({ loom, to, side, at: t + k * 70, ms: to ? FLIGHT_MS : FALL_MS, cells: list.map((x) => { const [px, py] = loom.at(x + 0.5, row + 0.5); return { v: cells[row * W + x], x: px, y: py } }), strikes: !!to && !k })
  }
  /** Where a cell of a ribbon is after a part p of its way, and how large. */
  function onWay(r, cell, p) {
    const { c } = r.loom, wide = c * 9
    if (!r.to) return [cell.x + r.side * wide * 0.9 * (1 - (1 - p) ** 2), cell.y + c * (12 * p * p - 0.6 * Math.sin(p * 9)), 1]
    // Out at the side, up along the post, and over: it is soon narrow, so that it hides little of the cloth.
    const q = p * p * (3 - 2 * p), tx = r.to.x + 4.5 * r.to.c, ty = r.to.y - r.to.c * 0.2, edge = r.loom.x + (r.side > 0 ? wide + c * 1.4 : -c * 1.4), far = Math.min(1, Math.max(0.36, r.to.c / c))
    return [curve(cell.x, edge + r.side * c * 2, edge + r.side * c, tx, q), curve(cell.y, cell.y, Math.min(cell.y, ty) - c * 2, ty, q), mix(1, far, Math.min(1, p * 2.4))]
  }
  function drawRibbons(t) {
    ribbons = ribbons.filter((r) => t < r.at + r.ms + 8 * LAG_MS)
    for (const r of ribbons) {
      const spots = r.cells.map((cell, i) => { const p = Math.max(0, Math.min(1, (t - r.at - i * LAG_MS) / r.ms)); return [...onWay(r, cell, p), p] }), patch = patchesOf(r.loom.c)
      if (r.strikes && spots[0][3] > 0.94) { r.strikes = false; r.to.strike(t) }
      for (let i = spots.length - 1; i >= 0; i--) {
        const [x, y, near, p] = spots[i], [ax, ay] = spots[Math.max(0, i - 1)], [bx, by] = spots[Math.min(spots.length - 1, i + 1)], s = r.loom.c * near
        if (p >= 1) continue
        // Pulled apart it stays one band: every cell reaches to its neighbours.
        const long = Math.max(s, Math.hypot(ax - bx, ay - by) / (i && i < spots.length - 1 ? 2 : 1)) * 1.05
        ctx.save(); ctx.globalAlpha = r.to || p < 0.6 ? 1 : (1 - p) / 0.4; ctx.translate(x, y); ctx.rotate(Math.atan2((ay - by) * r.side, (ax - bx) * r.side)); ctx.drawImage(patch(r.cells[i].v, 5), -long / 2, -s / 2, long, s); ctx.restore()
      }
    }
  }
  // Fibres that come off when a piece is beaten down.
  const fluff = (loom, w, t) => {
    if (calm()) return
    for (const [cx, cy] of live.rules.TURNS[w.kind][w.turn]) { const [x, y] = loom.at(w.x + cx + 0.5, w.y + live.rules.depth(w) + cy + 1); for (let i = 0; i < 2; i++) lint.push({ x: x + (Math.random() - 0.5) * loom.c, y, u: (Math.random() - 0.5) * loom.c * 0.006, v: -Math.random() * loom.c * 0.005, at: t }) }
  }
  function drawLint(t, dt, c) {
    lint = lint.filter((l) => t - l.at < 460)
    ctx.fillStyle = '#ffe9c8'
    for (const l of lint) { l.x += l.u * dt; l.y += l.v * dt; l.v += c * 0.000012 * dt; ctx.globalAlpha = 0.6 * (1 - (t - l.at) / 460); ctx.fillRect(l.x, l.y, Math.max(1, c * 0.07), Math.max(1, c * 0.05)) }
    ctx.globalAlpha = 1
  }

  /** A piece at a place in cells, may be between two; `hem` only: the mark where it will lie. */
  function drawPiece(loom, kind, turn, x, y, hem = false) {
    const cells = live.rules.TURNS[kind][turn], has = (a, b) => cells.some(([i, j]) => i === a && j === b), { c } = loom, patch = patchesOf(c)
    for (const [cx, cy] of cells) {
      const [px, py] = loom.at(x + cx, y + cy), e = (has(cx, cy - 1) ? 0 : 1) | (has(cx + 1, cy) ? 0 : 2) | (has(cx, cy + 1) ? 0 : 4) | (has(cx - 1, cy) ? 0 : 8)
      if (!hem) { ctx.drawImage(patch(kind + 1, e), px, py); continue }
      ctx.fillStyle = hem.fill; ctx.fillRect(px, py, c, c)
      ctx.strokeStyle = hem.line; ctx.lineWidth = Math.max(1, c * 0.06); ctx.setLineDash([c * 0.16, c * 0.12])
      const i = c * 0.07
      ctx.beginPath()
      if (e & 1) { ctx.moveTo(px, py + i); ctx.lineTo(px + c, py + i) }
      if (e & 2) { ctx.moveTo(px + c - i, py); ctx.lineTo(px + c - i, py + c) }
      if (e & 4) { ctx.moveTo(px, py + c - i); ctx.lineTo(px + c, py + c - i) }
      if (e & 8) { ctx.moveTo(px + i, py); ctx.lineTo(px + i, py + c) }
      ctx.stroke(); ctx.setLineDash([])
    }
  }

  function drawOwnPiece(loom, w, dt) {
    if (w.kind >= live.rules.look.NONE) return
    if (piece.n !== w.n) Object.assign(piece, { n: w.n, x: w.x, y: w.y })
    // The eye follows more easily when it glides a little; the piece itself is where the rules say.
    const near = calm() ? 1 : 1 - Math.exp(-dt / 20)
    piece.x = Math.abs(w.x - piece.x) > 3 ? w.x : piece.x + (w.x - piece.x) * near
    piece.y = w.y < piece.y ? w.y : piece.y + (w.y - piece.y) * near
    const deep = live.rules.depth(w)
    if (deep) drawPiece(loom, w.kind, w.turn, w.x, w.y + deep, w.place ? { fill: 'rgb(90 60 40 / 0.1)', line: 'rgb(90 60 40 / 0.6)' } : { fill: 'rgb(255 236 206 / 0.07)', line: 'rgb(255 236 206 / 0.55)' })
    ctx.globalAlpha = w.place ? 0.8 : 1
    drawPiece(loom, w.kind, w.turn, piece.x, piece.y)
    ctx.globalAlpha = 1
  }

  function drawNext(w) {
    const { x, y, c } = now.next, { TURNS } = live.rules
    let top = (y + NEXT.rim * c) * dpr
    w.next.slice(0, now.next.shows).forEach((kind, i) => {
      if (kind >= live.rules.look.NONE) return
      const s = Math.max(3, Math.floor(c * dpr * (i ? NEXT.later : NEXT.first))), cells = TURNS[kind][0], x0 = Math.min(...cells.map(([a]) => a)), y0 = Math.min(...cells.map(([, b]) => b)), wide = Math.max(...cells.map(([a]) => a)) - x0 + 1, tall = Math.max(...cells.map(([, b]) => b)) - y0 + 1
      const box = NEXT.step * s, left = Math.round((x + now.next.w / 2) * dpr - wide * s / 2), up = Math.round(top + (box - tall * s) / 2), has = (a, b) => cells.some(([p, q]) => p === a && q === b), patch = patchesOf(s)
      for (const [a, b] of cells) ctx.drawImage(patch(kind + 1, (has(a, b - 1) ? 0 : 1) | (has(a + 1, b) ? 0 : 2) | (has(a, b + 1) ? 0 : 4) | (has(a - 1, b) ? 0 : 8)), left + (a - x0) * s, up + (b - y0) * s)
      top += box
    })
  }

  // The thread from the own beam to the loom the next rows go to.
  function drawThread(from, to, t, dt) {
    const tx = now.upright ? to.x + 4.5 * to.c : to.x - to.c * 0.6, ty = now.upright ? to.y + 18.8 * to.c : to.y - to.c * 0.4
    if (!aimAt) aimAt = [tx, ty]
    const near = calm() ? 1 : 1 - Math.exp(-dt / 90)
    aimAt[0] += (tx - aimAt[0]) * near; aimAt[1] += (ty - aimAt[1]) * near
    const [sx, sy] = now.upright ? [from.x + from.c * 3.9, from.y - from.c * 0.72] : [from.x + 9.3 * from.c, from.y - from.c * 0.4], k = dpr
    const high = from.y - from.c * 0.98 - 46 * k       // over the words above the beam, not through them
    ctx.strokeStyle = 'rgb(10 4 8 / 0.5)'; ctx.lineWidth = 4 * k
    for (const pass of [0, 1]) {
      if (pass) { ctx.strokeStyle = from.color; ctx.lineWidth = 2 * k; ctx.setLineDash([7 * k, 4 * k]); ctx.lineDashOffset = calm() ? 0 : -t * 0.02 * k }
      ctx.beginPath(); ctx.moveTo(sx, sy)
      if (now.upright) ctx.bezierCurveTo(sx, high, aimAt[0], high, aimAt[0], aimAt[1]); else ctx.bezierCurveTo(sx + from.c * 1.6, sy - from.c * 1.1, aimAt[0] - from.c * 1.6, aimAt[1] - from.c * 1.1, aimAt[0], aimAt[1])
      ctx.stroke()
    }
    ctx.setLineDash([])
    ctx.strokeStyle = from.color; ctx.lineWidth = Math.max(2 * k, to.c * 0.16)
    ctx.beginPath(); ctx.roundRect(to.x - to.c * 0.72, to.y - to.c * 0.95, 9 * to.c + to.c * 1.44, 18 * to.c + to.c * 1.95, to.c * 0.4); ctx.stroke()
  }

  // What lies over the rim is in the way of the piece that comes in there.
  function covered(own) {
    const { TOP } = live.rules.look, xs = (live.rules.TURNS[own.kind]?.[own.turn] ?? []).filter(([, y]) => own.y + y < TOP).map(([x]) => own.x + x)
    return { to: xs.some((x) => x < 3), rows: xs.some((x) => x > 7) }
  }

  function tell(f, wells, t) {
    const own = me >= 0 ? wells[me] : null, { GROUND } = live.rules.look
    if (!groundAt && wells.some((w) => w.due.some((d) => d[2] >= GROUND))) groundAt = t   // it comes sooner when somebody is out
    const h = {
      left: wells.filter((w) => w.on && !w.place).length, time: Math.floor(Math.max(0, f.step) / 128), rises: groundAt > 0 && t - groundAt < 6000, wool: wool && t - wool.at < 2600 ? { from: wool.from, rows: wool.rows } : null,
      own: own && { first: own.n < 2, rows: own.rows, aim: own.aim === me ? -1 : own.aim, place: own.place, sweep: own.sweep, due: own.due.reduce((sum, d) => sum + d[0], 0), covered: covered(own) },
      others: wells.map((w) => ({ place: w.place, on: w.on, aim: w.aim })),
    }
    const text = JSON.stringify(h)
    if (text !== hud) { hud = text; onHud(h) }
  }

  let before = performance.now()
  function draw() {
    raf = requestAnimationFrame(draw)
    const t = performance.now(), dt = Math.min(60, t - before)
    before = t
    if (own0) want?.(t, own0.wells[me], begun)       // before the picture, so that a press is in it
    const f = live.frame(t)
    if (!f || !fit()) return
    own0 = f.mine; begun = f.step > 0
    // The own loom is where the page's own reckoning has it, the others where the server had them.
    const wells = f.next.wells.map((w, i) => (i === me && f.mine ? f.mine.wells[i] : w))
    ctx.drawImage(back, 0, 0)
    const own = looms[me], mine = wells[me], { NONE } = live.rules.look
    wells.forEach((w, i) => {
      const loom = looms[i]
      if (!loom) return
      const old = seen?.[i], said = loom.see(w, t)
      if (said.pulled && !calm()) { const aim = old?.aim, to = said.rows > 1 || w.streak > 2 ? looms[aim] : null; said.pulled.full.forEach((row, k) => fly(loom, row, said.pulled.cells, to !== loom && !w.place ? to : null, t, k)) }
      if (i === me) {
        if (said.rows) sounds.pulled(said.rows, w.streak)
        else if (said.laid) sounds.laid(old?.deep > 1)
        if (said.laid && old?.kind < NONE) fluff(loom, old, t)
        if (said.risen) sounds.risen(said.risen)
        if (said.out) sounds.out()
        if (old && w.due.length > old.due) sounds.coming()
        if (old && old.n === w.n && w.kind < NONE && old.kind === w.kind) { if (old.turn !== w.turn) sounds.turn(); else if (old.x !== w.x) sounds.move() }
      } else {
        if (said.out) sounds.otherOut()
        if (old && old.aim === me && w.sent > old.sent) wool = { from: i, rows: w.sent - old.sent, at: t }
      }
      loom.draw(ctx, w, t, { own: i === me, picture: i === me && f.mine ? f.mine.n : f.next.n })
      if (i !== me && w.kind < NONE && w.on) { ctx.save(); ctx.beginPath(); ctx.rect(loom.x, loom.y, 9 * loom.c, 18 * loom.c); ctx.clip(); ctx.globalAlpha = w.place ? 0.35 : 1; drawPiece(loom, w.kind, w.turn, w.x, w.y); ctx.restore() }
    })
    if (own && mine.on) {
      if (!mine.place && mine.aim !== me && looms[mine.aim]) drawThread(own, looms[mine.aim], t, dt); else aimAt = null
      drawOwnPiece(own, mine, dt)
      drawNext(mine)
      drawLint(t, dt, own.c)
    }
    drawRibbons(t)
    seen = wells.map((w) => ({ ...w, due: w.due.length, deep: w.kind < live.rules.look.NONE ? live.rules.depth(w) : 0 }))
    tell(f, wells, t)
  }
  const again = () => { size = null } // the browser lost all pictures: new ones
  canvas.addEventListener('contextrestored', again)
  raf = requestAnimationFrame(draw)
  return { cell: () => now?.own?.c ?? 30, dispose() { cancelAnimationFrame(raf); canvas.removeEventListener('contextrestored', again) } }
}
