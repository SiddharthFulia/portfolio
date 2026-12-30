// Puts Peg Solitaire on the table of a pastry shop. One canvas over the whole
// stage; the plate lies where the board of the page is. No frame is drawn while
// nothing moves.
//
//   const painter = makePainter({ stage, canvas, board, card })
//   painter.show({ pegs, puzzle, goals, picked, near, cursor, lit, won, stuck })
//   painter.drag(p, x, y)      sweet p is held at x, y of the board, in holes
//   painter.drop(p)            and is let go
//   painter.stop()
import { glow } from '../../../components/arcade/canvasArt'
import makeFeel from '../../../components/arcade/feel'
import stageCanvas from '../../../components/arcade/stageCanvas'
import { CENTRE, HOLES } from './engine.js'
import makeSweets, { CRUMBS } from './sweets.js'
import { paintTable, spotOf } from './table.js'

const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const HOP = 250, BACK = 210, EAT = 270, COME = 220, RING = 200, LIT = 1300 // ms
export const EDGE = 0.32 // the rim of the plate around the seven by seven holes
const out = (t) => 1 - (1 - t) ** 3
const PLATE = 7 + EDGE * 2

export default function makePainter({ stage, canvas, board, card }) {
  const ctx = canvas.getContext('2d'), sweets = makeSweets(), feel = makeFeel()
  let at = null, key = '', raf = 0, last = 0, now = 0, seen = null, spots = [], held = null, won = 0
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop) } }
  const mark = { goals: new Map(), picked: 0 } // when a hole began to shine

  const measure = () => {
    const s = stage.getBoundingClientRect(), b = board.getBoundingClientRect(), c = card.getBoundingClientRect(), U = b.width / PLATE
    at = { w: view.w, h: view.h, x: b.left - s.left + EDGE * U, y: b.top - s.top + EDGE * U, U, card: { x: c.left - s.left, y: c.top - s.top, w: c.width, h: c.height } }
    canvas.dataset.k = canvas.width / view.w
    const next = [at.w, at.h, at.x, at.y, U, ...Object.values(at.card)].map((v) => v.toFixed(1)).join()
    if (next === key) return
    key = next
    for (const p of spots) p.move = null
  }
  const view = stageCanvas(canvas, 1, 1, { box: (w, h) => [0, 0, w, h], redraw: () => { measure(); if (seen) draw() } })
  measure()
  // The card grows when the result is in it, and the plate may move.
  const watch = new ResizeObserver(() => { const was = key; measure(); if (was !== key) wake() })
  watch.observe(board); watch.observe(card)

  const show = (next) => {
    const start = performance.now(), fresh = next.puzzle !== seen?.puzzle, was = seen
    seen = next
    if (fresh) {
      feel.clear(); won = 0; held = null
      spots = next.pegs.map((p) => { const [r, c] = HOLES[p.at]; return { hole: p.at, gone: p.gone, flavour: HOLES[p.home][0], move: calm.matches || p.gone ? null : { kind: 'come', at: start + Math.hypot(r - 3, c - 3) * 55, ms: COME } } })
    } else {
      next.pegs.forEach((p, i) => {
        const s = spots[i]
        if (p.gone !== s.gone) {
          s.gone = p.gone
          s.hole = p.at
          s.move = calm.matches ? null : p.gone ? { kind: 'eat', at: start + 70, ms: EAT, crumbs: 0 } : { kind: 'come', at: start + 60, ms: COME }
        } else if (p.at !== s.hole) {
          const from = held?.p === i ? held : { x: HOLES[s.hole][1] + 0.5, y: HOLES[s.hole][0] + 0.5 }, dragged = held?.p === i
          s.move = calm.matches ? null : { kind: 'hop', x: from.x, y: from.y, at: start, ms: dragged ? 110 : p.hops > (was.pegs[i]?.hops ?? 0) ? HOP : BACK, high: dragged ? 0.12 : 0.3 }
          s.hole = p.at
          if (dragged) held = null
        }
      })
    }
    for (const h of [...mark.goals.keys()]) if (!next.goals.includes(h)) mark.goals.delete(h)
    for (const h of next.goals) if (!mark.goals.has(h)) mark.goals.set(h, start)
    if (next.picked !== was?.picked) mark.picked = start
    if (next.won && !was?.won) won = start + (calm.matches ? 0 : HOP)
    if (!next.won) won = 0
    wake()
  }

  /* ── The picture ─────────────────────────────────── */
  const shade = (x, y, R, high) => { ctx.globalAlpha = 0.34 - high * 0.3; ctx.fillStyle = '#5c2a2e'; ctx.beginPath(); ctx.ellipse(x + R * (0.06 + high * 0.9), y + R * (0.24 + high * 1.5), R * (0.97 + high * 0.15), R * (0.92 + high * 0.15), 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1 }
  const sweet = (x, y, flavour, { scale = 1, high = 0, bites = 0, squash = 0 } = {}) => {
    const R = at.U * 0.375
    shade(x, y, R * scale, high)
    ctx.save(); ctx.translate(x, y - high * at.U * 0.55); ctx.scale(scale * (1 + squash), scale * (1 - squash)); sweets.draw(ctx, 0, 0, R, flavour, bites); ctx.restore()
  }
  const one = (s, i) => {
    const [x, y] = spotOf(at, s.hole), { U } = at, m = s.move, t = m ? (now - m.at) / m.ms : 1
    if (held?.p === i) { sweet(at.x + held.x * U, at.y + held.y * U, s.flavour, { scale: 1.12, high: 0.24 }); return }
    if (!m || t >= 1) {
      if (m) s.move = null
      if (s.gone) return
      const up = seen.picked === s.hole ? out(calm.matches ? 1 : Math.min(1, (now - mark.picked) / 110)) : 0
      sweet(x, y, s.flavour, { scale: 1 + up * 0.09, high: up * 0.16 })
      return
    }
    if (m.kind === 'come') { if (t > 0) { ctx.globalAlpha = Math.min(1, t * 2.5); sweet(x, y, s.flavour, { scale: 0.7 + 0.3 * out(t), high: (1 - out(t)) * 0.5 }); ctx.globalAlpha = 1 } return }
    if (m.kind === 'eat') {
      const bites = t < 0.12 ? 0 : t < 0.55 ? 1 : 2
      while (m.crumbs < bites) { m.crumbs++; feel.sparks(x + U * 0.2, y, { color: CRUMBS[s.flavour], n: 7, speed: U * 0.028, size: U * 0.075, fall: U * 0.0022, life: 26 }) }
      ctx.globalAlpha = t > 0.8 ? (1 - t) / 0.2 : 1; sweet(x + Math.sin(t * 25) * U * 0.012, y, s.flavour, { bites }); ctx.globalAlpha = 1
      return
    }
    const e = t < 0 ? 0 : 1 - (1 - t) ** 2, fx = at.x + m.x * U, fy = at.y + m.y * U, arc = Math.sin(Math.PI * Math.min(1, t * 1.08))
    sweet(fx + (x - fx) * e, fy + (y - fy) * e, s.flavour, { scale: 1 + Math.max(0, arc) * m.high * 0.5, high: Math.max(0, arc) * m.high, squash: t > 0.86 ? (t - 0.86) * 0.4 : 0 })
  }
  const ring = (h, r, colour, wide, dash) => { const [x, y] = spotOf(at, h); ctx.strokeStyle = colour; ctx.lineWidth = at.U * wide; ctx.setLineDash(dash ?? []); ctx.beginPath(); ctx.arc(x, y, at.U * r, 0, 7); ctx.stroke(); ctx.setLineDash([]) }

  const draw = () => {
    const { U } = at
    feel.before(ctx, view)
    view.stamp(ctx, 'table', key, (g) => paintTable(g, at))
    for (const [h, from] of mark.goals) {
      const t = calm.matches ? 1 : out(Math.min(1, (now - from) / RING)), [x, y] = spotOf(at, h), near = seen.near === h
      ctx.globalAlpha = t
      ctx.fillStyle = near ? '#ffd873' : '#ffe9b0'; ctx.beginPath(); ctx.arc(x, y, U * 0.385, 0, 7); ctx.fill()
      ring(h, 0.4, '#8c5a0e', 0.09); ring(h, 0.4, '#f3b52c', 0.055)
      ctx.fillStyle = '#8c5a0e'; ctx.beginPath(); ctx.arc(x, y, U * (near ? 0.17 : 0.1) * t, 0, 7); ctx.fill()
      ctx.globalAlpha = 1
    }
    if (won && now >= won) {
      const t = calm.matches ? 1 : Math.min(1, (now - won) / 700), [x, y] = spotOf(at, CENTRE)
      glow(ctx, x, y, U * (0.8 + out(t) * 0.7), '#ffd35c', 0.9)
      ctx.strokeStyle = '#d79a1e'; ctx.lineWidth = U * 0.035
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, d = U * 0.62 * out(t); ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, U * 0.1 * t, 0, 7); ctx.stroke() }
    }
    if (seen.cursor != null) { ring(seen.cursor, 0.47, '#ffffff', 0.1); ring(seen.cursor, 0.47, '#7a1f3d', 0.055, [U * 0.15, U * 0.08]) }
    const flying = (s, i) => held?.p === i || s.move?.kind === 'hop' || seen.picked === s.hole
    spots.forEach((s, i) => { if (!flying(s, i) || s.gone) one(s, i) })
    if (seen.stuck) { ctx.globalCompositeOperation = 'source-over'; for (const s of spots) if (!s.gone) { const [x, y] = spotOf(at, s.hole); ctx.fillStyle = 'rgba(240, 230, 226, 0.45)'; ctx.beginPath(); ctx.arc(x, y + U * 0.02, U * 0.38, 0, 7); ctx.fill() } }
    spots.forEach((s, i) => { if (flying(s, i) && !s.gone) one(s, i) })
    if (seen.lit) { const t = (now - seen.lit.at) / LIT; if (t < 1 || calm.matches) { ctx.globalAlpha = calm.matches ? 1 : Math.min(1, (1 - t) * 2.2); ring(seen.lit.h, 0.47 + (calm.matches ? 0 : Math.sin(Math.min(1, t) * 12) * 0.02), '#7a1f3d', 0.09); ring(seen.lit.h, 0.47, '#ffd35c', 0.045); ctx.globalAlpha = 1 } }
    feel.after(ctx)
  }

  let party = 0
  function loop(time) {
    raf = 0
    const passed = Math.min(50, time - last)
    last = time
    now = performance.now()
    if (won && now >= won && party !== won) { party = won; const [x, y] = spotOf(at, CENTRE); feel.ring(x, y, { color: '#f3b52c', r: at.U * 3.2, life: 40, width: at.U * 0.08 }); feel.sparks(x, y, { color: ['#ffe59a', '#f3b52c', '#fff7dc', '#e58fa0'], n: 46, speed: at.U * 0.075, size: at.U * 0.085, fall: at.U * 0.0009, life: 60 }) }
    feel.steps(passed / 16.7)
    draw()
    const busy = feel.busy || spots.some((s) => s.move) || (won && now - won < 750) || now - mark.picked < 130 || [...mark.goals.values()].some((v) => now - v < RING + 20) || (seen.lit && !calm.matches && now - seen.lit.at < LIT + 30)
    if (busy) raf = requestAnimationFrame(loop)
  }

  return {
    show,
    drag(p, x, y) { held = { p, x, y }; wake() },
    // Let go without a jump: it slides back into its hole.
    drop(p) { if (held?.p !== p) return; const s = spots[p]; s.move = calm.matches ? null : { kind: 'hop', x: held.x, y: held.y, at: performance.now(), ms: 130, high: 0.06 }; held = null; wake() },
    stop() { cancelAnimationFrame(raf); raf = -1; view.stop(); watch.disconnect() },
  }
}
