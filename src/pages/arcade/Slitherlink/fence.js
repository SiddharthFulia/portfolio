// The fence, the numbers and the sheep: everything on the meadow that moves.
import { CROSS, LINE } from '../../../components/arcade/puzzle/loop/grid.js'
import { put, speck, sprite } from '../../../components/arcade/sprite.js'
import { flower, FLOWERS, frame, SUN } from './meadow.js'
import makeFlock from './flock.js'

const LONG = 0.27 // how far the shadow of the fence reaches, in cells
const BUILD = 210, FALL = 130, LAP = 1150 // ms
const back = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2 // comes up a little too far, then settles
const soft = (t) => t * t * (3 - 2 * t)
const part = (from, long, now) => Math.max(0, Math.min(1, (now - from) / long))

// One piece of fence from above: a rail and the heads of its boards, `h` high,
// and only the part of it that is up already.
function beam(g, x, y, long, flat, w, tones) {
  const light = flat ? g.createLinearGradient(0, y - w / 2, 0, y + w / 2) : g.createLinearGradient(x - w / 2, 0, x + w / 2, 0)
  tones.forEach((t, k) => light.addColorStop(k / (tones.length - 1), t))
  g.fillStyle = light
  if (flat) g.fillRect(x, y - w / 2, long, w); else g.fillRect(x - w / 2, y, w, long)
}
function panel(g, x, y, c, flat, red, h = 1, from = 0, grow = 1) {
  const head = red ? ['#ffb9ac', '#e2483f', '#8f1f24'] : ['#ffffff', '#f3efe2', '#b9bda9']
  beam(g, x + (flat ? from * c : 0), y + (flat ? 0 : from * c), c * grow, flat, c * 0.066 * h, red ? ['#d2453c', '#a42a2c'] : ['#dcdccb', '#9ea48f'])
  for (let k = 1; k < 8; k++) if (k / 8 >= from && k / 8 <= from + grow) beam(g, x + (flat ? (k / 8 - 0.031) * c : 0), y + (flat ? 0 : (k / 8 - 0.031) * c), c * 0.062, flat, c * 0.118 * h, head)
}

export default function makeFence(sfx) {
  const flock = makeFlock(sfx)
  let puzzle = null, known = [], turns = [], won = 0, seeds = [], panels = null // pieces that stand are copied, not drawn

  // Each side that has just changed, with when: a hint or a solution goes up in
  // the order of the board, not all at once.
  const look = (s, now) => {
    if (s.puzzle !== puzzle) { puzzle = s.puzzle; known = s.marks; turns = []; won = 0; flock.graze() }
    if (s.marks !== known) {
      const changed = s.marks.flatMap((m, e) => (m !== known[e] ? [e] : [])), gap = Math.min(70, 900 / changed.length)
      if (!s.calm) changed.forEach((e, k) => { turns[e] = { from: known[e], at: now + k * gap, first: s.degree[s.g.ends[e][0]] >= s.degree[s.g.ends[e][1]] } })
      known = s.marks
    }
    if (!s.won) {
      if (won) flock.graze()
      won = 0
    } else if (!won) {
      won = now + 260
      seeds = s.inside.flatMap((on, i) => (on ? [i] : []))
      flock.gather(s, won + 500)
    }
  }

  // How far up the fence stands on a side: 0 lies on the grass, 1 is done.
  const height = (s, e, now) => {
    const t = turns[e], on = s.marks[e] === LINE
    if (!t) return on ? 1 : 0
    const p = part(t.at, on ? BUILD : FALL, now)
    if (p === 1) { turns[e] = null; return on ? 1 : 0 }
    return on ? back(p) * +(now >= t.at) : t.from === LINE ? 1 - p : 0
  }

  return function draw(g, v, now, s) {
    s.calm = v.calm
    look(s, now)
    const { n } = s.puzzle, { c, x: x0, y: y0 } = frame(v, n), cols = n + 1
    const at = (p) => [x0 + (p % cols) * c, y0 + Math.floor(p / cols) * c]
    const middle = (e) => { const [a, b] = s.g.ends[e].map(at); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[1] === b[1]] }
    const up = s.marks.map((_, e) => height(s, e, now)), pulse = v.calm ? 0.8 : 0.62 + 0.3 * Math.sin(now / 330)
    let busy = turns.some(Boolean)

    // The meadow inside the finished fence: more light, and flowers come up.
    if (won) {
      const lit = v.calm ? 1 : soft(part(won, 900, now))
      g.fillStyle = `rgba(255,226,120,${0.13 * lit})`
      for (const i of seeds) g.fillRect(x0 + (i % n) * c, y0 + Math.floor(i / n) * c, c, c)
      for (const i of seeds) for (let k = 0; k < 7; k++) {
        const a = speck(i, k) * Math.PI * 2, d = 0.3 + speck(i, k, 2) * 0.13, size = v.calm ? 1 : back(part(won + 200 + ((i * 67) % 23) * 45 + k * 40, 380, now))
        if (size > 0) flower(g, x0 + ((i % n) + 0.5 + Math.cos(a) * d) * c, y0 + (Math.floor(i / n) + 0.5 + Math.sin(a) * d) * c, c * (0.045 + speck(i, k, 3) * 0.03) * size, FLOWERS[Math.floor(speck(i, k, 4) * 5)], a)
      }
      if (now < won + 2600) busy = true
    }

    // Notes: two twigs laid across.
    for (const [layer, tone, wide] of [[0.02, 'rgba(12,32,12,0.6)', 0.05], [0, '#e8cf9a', 0.036]]) {
      g.strokeStyle = tone
      g.lineWidth = Math.max(1.6, c * wide)
      g.lineCap = 'round'
      g.beginPath()
      s.marks.forEach((m, e) => {
        if (m !== CROSS || s.won) return
        const [x, y] = middle(e), q = c * 0.072 * (turns[e] && !v.calm ? back(part(turns[e].at, 170, now)) : 1), o = layer * c
        g.moveTo(x - q + o, y - q + o); g.lineTo(x + q + o, y + q + o); g.moveTo(x + q + o, y - q * 0.9 + o); g.lineTo(x - q * 0.9 + o, y + q + o)
      })
      g.stroke()
    }

    // What a hint has just done, or a first move that is still to be made.
    const told = s.note?.edges ?? s.lead?.edges
    if (told) {
      g.strokeStyle = `rgba(255,248,214,${s.lead ? 0.24 + pulse * 0.2 : 0.26})`
      g.lineWidth = c * 0.3
      g.beginPath()
      for (const e of told) { const [a, b] = s.g.ends[e].map(at); g.moveTo(...a); g.lineTo(...b) }
      g.stroke()
      if (s.lead) busy = true
    }

    // All shadows as one shape, so that none is dark twice.
    g.fillStyle = 'rgba(10,30,12,0.47)'
    g.beginPath()
    const slab = (x, y, a, b, dx, dy) => { g.moveTo(x, y); g.lineTo(x + a, y + b); g.lineTo(x + a + dx, y + b + dy); g.lineTo(x + dx, y + dy); g.closePath() }
    const tall = new Float32Array(cols * cols)
    s.marks.forEach((_, e) => {
      if (up[e] <= 0) return
      const [p, q] = s.g.ends[e], [ax, ay] = at(p), flat = q === p + 1, h = up[e], dx = SUN[0] * LONG * c * h, dy = SUN[1] * LONG * c * h
      for (const w of [p, q]) tall[w] = Math.max(tall[w], h)
      for (let k = 1; k < 8; k++) { const o = (k / 8) * c - c * 0.027; if (flat) slab(ax + o, ay, c * 0.054, 0, dx, dy); else slab(ax, ay + o, 0, c * 0.054, dx, dy) }
      for (const [a, b] of [[0.3, 0.44], [0.72, 0.88]]) if (flat) slab(ax + dx * a, ay + dy * a, c, 0, dx * (b - a), dy * (b - a)); else slab(ax + dx * a, ay + dy * a, 0, c, dx * (b - a), dy * (b - a))
    })
    for (let p = 0; p < tall.length; p++) if (tall[p]) {
      const [x, y] = at(p), q = c * 0.075, far = LONG * 1.14 * c * tall[p], dx = SUN[0] * far, dy = SUN[1] * far
      g.moveTo(x - q, y + q); g.lineTo(x + q, y - q); g.lineTo(x + q + dx, y - q + dy); g.lineTo(x + q + dx, y + q + dy); g.lineTo(x - q + dx, y + q + dy); g.closePath()
    }
    g.fill()

    // Numbers, painted on the grass.
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    s.puzzle.clues.forEach((k, i) => {
      if (k < 0) return
      const x = x0 + ((i % n) + 0.5) * c, y = y0 + (Math.floor(i / n) + 0.5) * c, state = s.won ? 'met' : s.states[i]
      if (state === 'broken') {
        g.fillStyle = 'rgba(10,30,12,0.45)'; g.beginPath(); g.arc(x + c * 0.03, y + c * 0.035, c * 0.32, 0, 7); g.fill()
        g.fillStyle = '#b5202c'; g.beginPath(); g.arc(x, y, c * 0.31, 0, 7); g.fill()
        g.strokeStyle = '#ffe4dc'; g.lineWidth = c * 0.026; g.beginPath(); g.arc(x, y, c * 0.27, 0, 7); g.stroke()
      }
      // A number that has its fence steps back: smaller and green, on mown grass.
      const met = state === 'met'
      if (met && !s.won) { g.fillStyle = 'rgba(8,34,12,0.38)'; g.beginPath(); g.arc(x, y, c * 0.29, 0, 7); g.fill() }
      g.font = `700 ${c * (met ? 0.41 : 0.54)}px Poppins, sans-serif`
      if (state !== 'broken') { g.fillStyle = 'rgba(9,28,10,0.6)'; g.fillText(k, x + c * 0.018, y + c * 0.05) }
      g.fillStyle = met ? '#dcf2bd' : '#fffbee'
      g.fillText(k, x, y + c * 0.028)
    })

    // The fence itself: a rail, the heads of its boards, and posts with caps.
    const wrong = new Set(s.note?.wrong), bad = (e) => wrong.has(e) || s.g.ends[e].some((p) => s.degree[p] > 2 || s.loose.has(p))
    if (panels?.c !== c || panels.k !== v.k) panels = { c, k: v.k, all: [[true, false], [false, false], [true, true], [false, true]].map(([flat, red]) => sprite(v.k, flat ? c : c * 0.2, flat ? c * 0.2 : c, (to) => panel(to, flat ? -c / 2 : 0, flat ? 0 : -c / 2, c, flat, red))) }
    s.marks.forEach((m, e) => {
      if (up[e] <= 0) return
      const [p, q] = s.g.ends[e], [ax, ay] = at(p), flat = q === p + 1, h = Math.min(1.12, up[e]), t = turns[e], red = bad(e)
      if (h === 1 && !t) { const o = panels.all[(red ? 2 : 0) + (flat ? 0 : 1)]; put(g, o, ax + (flat ? c / 2 : 0), ay + (flat ? 0 : c / 2)); return }
      const grow = m === LINE && t && !v.calm ? soft(part(t.at, BUILD * 0.8, now)) : 1, from = t && !t.first ? 1 - grow : 0
      g.globalAlpha = m === LINE ? 1 : Math.max(0, h)
      panel(g, ax, ay, c, flat, red, h, from, grow)
      g.globalAlpha = 1
    })
    for (let p = 0; p < tall.length; p++) if (tall[p]) {
      const [x, y] = at(p), q = c * 0.092 * Math.min(1.15, 0.5 + tall[p] * 0.5), red = s.degree[p] > 2 || s.loose.has(p)
      const faces = red ? ['#ffc2b5', '#f0685a', '#a32a2b', '#7c1b20'] : ['#ffffff', '#fffdf4', '#c3c6b2', '#a3a993']
      g.fillStyle = 'rgba(16,34,16,0.35)'; g.fillRect(x - q - 0.8, y - q - 0.8, q * 2 + 2, q * 2 + 2)
      for (const [tone, a, b] of [[faces[0], [-1, -1], [1, -1]], [faces[1], [-1, -1], [-1, 1]], [faces[2], [1, -1], [1, 1]], [faces[3], [-1, 1], [1, 1]]]) {
        g.fillStyle = tone; g.beginPath(); g.moveTo(x, y); g.lineTo(x + a[0] * q, y + a[1] * q); g.lineTo(x + b[0] * q, y + b[1] * q); g.fill()
      }
    }
    // Marks that are not right, when they are notes.
    g.strokeStyle = '#ff6a5c'
    g.lineWidth = Math.max(2.4, c * 0.05)
    g.beginPath()
    for (const e of wrong) if (s.marks[e] === CROSS) { const [x, y] = middle(e), q = c * 0.085; g.moveTo(x - q, y - q); g.lineTo(x + q, y + q); g.moveTo(x + q, y - q); g.lineTo(x - q, y + q) }
    g.stroke()

    // Where a press would build, and where the keys are.
    const plan = (list, alpha) => {
      g.strokeStyle = `rgba(255,255,255,${alpha})`
      g.lineWidth = c * 0.085
      g.lineCap = 'butt'
      g.setLineDash([c * 0.082, c * 0.05])
      g.beginPath()
      for (const e of list) { const [x, y, flat] = middle(e), q = c * 0.38; if (flat) { g.moveTo(x - q, y); g.lineTo(x + q, y) } else { g.moveTo(x, y - q); g.lineTo(x, y + q) } }
      g.stroke()
      g.setLineDash([])
    }
    if (s.lead) plan(s.lead.edges, pulse)
    if (s.aim >= 0 && !s.won && !s.marks[s.aim]) plan([s.aim], 0.5)
    const ring = (x, y, r, tone = '#fff6cf') => { g.strokeStyle = 'rgba(10,28,10,0.5)'; g.lineWidth = c * 0.065; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.strokeStyle = tone; g.lineWidth = c * 0.034; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke() }
    const about = s.note ?? s.lead
    if (about?.dot !== undefined && !s.won) ring(...at(about.dot), c * 0.2)
    if (about?.cell !== undefined && !s.won) ring(x0 + ((about.cell % n) + 0.5) * c, y0 + (Math.floor(about.cell / n) + 0.5) * c, c * 0.35)
    if (s.cursor?.on && !s.won) ring(x0 + s.cursor.c * c, y0 + s.cursor.r * c, c * 0.16, '#ffffff')

    // Solved: light runs once around the fence.
    if (won && s.ring && !v.calm && now < won + LAP) {
      const t = part(won, LAP, now) * s.ring.length
      g.lineCap = 'round'
      for (let k = 0; k < 7; k++) {
        const j = t - k * 0.34
        if (j < 0) continue
        const [ax, ay] = at(s.ring[Math.floor(j) % s.ring.length]), [bx, by] = at(s.ring[(Math.floor(j) + 1) % s.ring.length]), f = j % 1, x = ax + (bx - ax) * f, y = ay + (by - ay) * f
        const glow = g.createRadialGradient(x, y, 0, x, y, c * 0.3)
        glow.addColorStop(0, `rgba(255,250,214,${0.9 - k * 0.12})`); glow.addColorStop(1, 'rgba(255,244,170,0)')
        g.fillStyle = glow; g.fillRect(x - c * 0.3, y - c * 0.3, c * 0.6, c * 0.6)
      }
    }
    const next = flock.draw(g, v, now, { c, x0, y0, n })
    return v.calm ? 0 : busy ? 1 : next
  }
}
