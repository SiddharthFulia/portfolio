// What is strung on the velvet: gold chain from cell to cell, pearls that are set
// in gold once the chain passes them as it should, pins as notes, and the light
// that runs around when the necklace is closed.
import { CROSS, LINE } from '../../../components/arcade/puzzle/loop/grid.js'
import { put, speck, sprite } from '../../../components/arcade/sprite.js'
import { frame, GOLD, pearl, pearlShade } from './salon.js'

const LAY = 230, LIFT = 150, SET = 360, LAP = 2100 // ms
const part = (from, long, now) => Math.max(0, Math.min(1, (now - from) / long))
const soft = (t) => t * t * (3 - 2 * t)
const back = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2
const NOTES = [523.25, 587.33, 659.25, 783.99, 880]

// A piece of chain c long, lying from left to right: links seen from the front
// and links seen from the side in turn.
function chain(g, c, tones) {
  const [light, gold, dark, edge] = tones, many = 5, step = c / many
  for (const [dx, dy, tone, wide] of [[c * 0.022, c * 0.034, 'rgba(48,2,28,0.55)', 0.052], [0, 0, edge, 0.05], [0, 0, dark, 0.034], [-c * 0.003, -c * 0.005, gold, 0.022], [-c * 0.006, -c * 0.011, light, 0.009]]) {
    g.strokeStyle = tone; g.lineWidth = c * wide; g.lineCap = 'round'
    for (let k = 0; k <= many; k++) {
      const x = -c / 2 + k * step
      if (k < many) { g.beginPath(); g.ellipse(x + step / 2 + dx, dy, step * 0.33, c * 0.047, 0, 0, 7); g.stroke() }
      g.beginPath(); g.moveTo(Math.max(-c / 2, x - step * 0.24) + dx, dy); g.lineTo(Math.min(c / 2, x + step * 0.24) + dx, dy); g.stroke()
    }
  }
}
const RED = ['#ffd9d2', '#ff4a4f', '#b3101f', '#4a0010']

// Light around the closed chain, painted small so that it is soft when enlarged.
function glow(ring, n) {
  const q = 10, img = document.createElement('canvas'), g = img.getContext('2d')
  img.width = img.height = n * q
  g.beginPath(); for (const p of ring) g.lineTo((p % n + 0.5) * q, (Math.floor(p / n) + 0.5) * q); g.closePath()
  g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,190,170,0.06)'
  for (let k = 0; k < 10; k++) { g.lineWidth = q * (1.15 - k * 0.11); g.stroke() }
  return img
}

export default function makeNecklace(sfx) {
  let puzzle = null, known = [], turns = [], won = 0, made = null, set = [], stops = [], halo = null

  const look = (s, now) => {
    if (s.puzzle !== puzzle) { puzzle = s.puzzle; known = s.marks; turns = []; won = 0; set = s.states.map((x) => (x === 'met' ? -9999 : 0)) }
    if (s.marks !== known) {
      const changed = s.marks.flatMap((m, e) => (m !== known[e] ? [e] : [])), gap = Math.min(70, 900 / changed.length)
      changed.forEach((e, k) => { turns[e] = { from: known[e], at: now + k * gap, first: s.degree[s.g.ends[e][0]] >= s.degree[s.g.ends[e][1]] } })
      known = s.marks
      s.states.forEach((x, i) => { if (x !== 'met') set[i] = 0; else if (!set[i]) set[i] = now + 120 + changed.length * gap })
    }
    if (!s.won) won = 0
    else if (!won) {
      won = now + 420
      // The light starts at a pearl, and every pearl rings when it passes.
      const at = Math.max(0, s.ring.findIndex((p) => s.puzzle.clues[p]))
      halo = glow(s.ring, s.puzzle.n)
      stops = s.ring.map((_, k) => s.ring[(at + k) % s.ring.length])
      let k = 0
      if (!s.calm) stops.forEach((p, j) => { if (s.puzzle.clues[p]) { sfx.beep({ freq: NOTES[k % 5] * 2 ** (1 + Math.floor(k / 5) * 0.5), type: 'sine', dur: 0.32, gain: 0.035, delay: 0.42 + (LAP / 1000) * soft(j / stops.length) }); k++ } })
    }
  }

  const make = (v, n) => {
    const { c } = frame(v, n), k = v.k, r = c * 0.29, unit = (w, h, draw) => sprite(k, w, h, draw), turned = (tones, q = 1) => [unit(c * 1.1, c * 0.24, (g) => { g.globalAlpha = q; chain(g, c, tones) }), unit(c * 0.24, c * 1.1, (g) => { g.globalAlpha = q; g.rotate(Math.PI / 2); g.scale(1, -1); chain(g, c, tones) })]
    const ring = (g, d, wide, tones) => { const f = g.createLinearGradient(-d, -d, d, d); tones.forEach((t, j) => f.addColorStop(j / (tones.length - 1), t)); g.strokeStyle = f; g.lineWidth = wide; g.beginPath(); g.arc(0, 0, d, 0, 7); g.stroke() }
    return {
      key: `${v.size} ${v.k} ${n}`, r, gold: turned(GOLD), red: turned(RED),
      pearls: [null, unit(c, c, (g) => pearl(g, r, false)), unit(c, c, (g) => pearl(g, r, true))],
      shade: unit(c * 1.2, c * 1.2, (g) => pearlShade(g, r)),
      // Four claws and a ring of gold: this pearl is as it should be.
      setting: unit(c, c, (g) => { ring(g, r * 1.13, c * 0.062, [GOLD[3], GOLD[3]]); ring(g, r * 1.13, c * 0.046, [GOLD[0], GOLD[1], GOLD[2], GOLD[1], GOLD[2]]); for (let j = 0; j < 4; j++) { const a = Math.PI / 4 + j * Math.PI / 2, x = Math.cos(a) * r * 1.02, y = Math.sin(a) * r * 1.02; g.fillStyle = GOLD[3]; g.beginPath(); g.arc(x, y, c * 0.05, 0, 7); g.fill(); g.fillStyle = GOLD[1]; g.beginPath(); g.arc(x, y, c * 0.038, 0, 7); g.fill(); g.fillStyle = GOLD[0]; g.beginPath(); g.arc(x - c * 0.01, y - c * 0.012, c * 0.015, 0, 7); g.fill() } }),
      broken: unit(c, c, (g) => { ring(g, r * 1.2, c * 0.1, ['#fff2ee', '#ffe1dc']); ring(g, r * 1.2, c * 0.062, ['#ff3b46', '#c30d22']) }),
      bead: unit(c * 0.3, c * 0.3, (g) => { g.fillStyle = 'rgba(48,2,28,0.55)'; g.beginPath(); g.arc(c * 0.02, c * 0.032, c * 0.066, 0, 7); g.fill(); g.fillStyle = GOLD[3]; g.beginPath(); g.arc(0, 0, c * 0.066, 0, 7); g.fill(); const f = g.createRadialGradient(-c * 0.02, -c * 0.024, 0, 0, 0, c * 0.058); f.addColorStop(0, '#fffbe2'); f.addColorStop(0.4, GOLD[1]); f.addColorStop(1, GOLD[2]); g.fillStyle = f; g.beginPath(); g.arc(0, 0, c * 0.056, 0, 7); g.fill() }),
      pins: unit(c * 0.5, c * 0.5, (g) => { const q = c * 0.085; for (const [dx, dy, tone, wide] of [[c * 0.012, c * 0.022, 'rgba(48,2,28,0.7)', 0.04], [0, 0, '#5d5468', 0.034], [-c * 0.003, -c * 0.005, '#f6f1fb', 0.02]]) { g.strokeStyle = tone; g.lineWidth = Math.max(1.4, c * wide); g.lineCap = 'round'; g.beginPath(); g.moveTo(-q + dx, -q + dy); g.lineTo(q + dx, q + dy); g.moveTo(q + dx, -q + dy); g.lineTo(-q + dx, q + dy); g.stroke() } for (const x of [-q, q]) { g.save(); g.translate(x, -q); pearl(g, c * 0.034, false); g.restore() } }),
      star: unit(c * 1.6, c * 1.6, (g) => { const f = g.createRadialGradient(0, 0, 0, 0, 0, c * 0.42); f.addColorStop(0, 'rgba(255,255,255,0.95)'); f.addColorStop(0.3, 'rgba(255,240,206,0.4)'); f.addColorStop(1, 'rgba(255,226,170,0)'); g.fillStyle = f; g.fillRect(-c, -c, 2 * c, 2 * c); g.fillStyle = '#fff'; for (const [a, l] of [[0, 0.74], [Math.PI / 2, 0.74], [Math.PI / 4, 0.34], [-Math.PI / 4, 0.34]]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(-c * l, 0); g.quadraticCurveTo(0, c * 0.018, c * l, 0); g.quadraticCurveTo(0, -c * 0.018, -c * l, 0); g.moveTo(-c * l * 0.5, 0); g.quadraticCurveTo(0, c * 0.05, c * l * 0.5, 0); g.quadraticCurveTo(0, -c * 0.05, -c * l * 0.5, 0); g.fill(); g.restore() } }),
    }
  }

  return function draw(g, v, now, s) {
    s.calm = v.calm
    look(s, now)
    const { n, clues } = s.puzzle, { c, x: x0, y: y0 } = frame(v, n)
    if (made?.key !== `${v.size} ${v.k} ${n}`) made = make(v, n)
    const at = (p) => [x0 + (p % n) * c, y0 + Math.floor(p / n) * c], middle = (e) => { const [a, b] = s.g.ends[e].map(at); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, s.g.ends[e][1] === s.g.ends[e][0] + 1] }
    const pulse = v.calm ? 0.8 : 0.62 + 0.3 * Math.sin(now / 330), told = s.won ? null : s.note?.edges ?? s.lead?.edges
    let busy = !!s.lead && !s.won

    // The velvet goes dark around the closed chain, which has a glow of its own.
    if (won) {
      const dim = v.calm ? 1 : soft(part(won, 900, now))
      g.fillStyle = `rgba(44,4,30,${0.5 * dim})`
      g.fillRect(x0 - c * 0.5, y0 - c * 0.5, n * c, n * c)
      g.globalAlpha = dim; g.imageSmoothingQuality = 'high'
      g.drawImage(halo, x0 - c * 0.5, y0 - c * 0.5, n * c, n * c)
      g.globalAlpha = 1
      if (dim < 1) busy = true
    }
    if (told) {
      g.lineCap = 'round'
      for (const [tone, wide] of [[`rgba(255,240,214,${s.note?.edges ? 0.34 : 0.2 + pulse * 0.16})`, 0.34]]) { g.strokeStyle = tone; g.lineWidth = c * wide; g.beginPath(); for (const e of told) { const [a, b] = s.g.ends[e].map(at); g.moveTo(...a); g.lineTo(...b) } g.stroke() }
    }

    // Pins.
    s.marks.forEach((m, e) => {
      const t = turns[e]
      if (m !== CROSS || s.won) { if (t && t.from === CROSS && m !== LINE) { if (now > t.at + LIFT || v.calm) turns[e] = null; else busy = true } return }
      const [x, y] = middle(e), size = t && !v.calm ? back(part(t.at, 170, now)) : 1
      if (size > 0) { g.save(); g.translate(x, y); g.scale(size, size); put(g, made.pins, 0, 0); g.restore() }
      if (t) { if (v.calm || now > t.at + 170) turns[e] = null; else busy = true }
    })

    // Pearls lie on the velvet, the chain goes through them.
    clues.forEach((kind, i) => { if (kind) put(g, made.shade, ...at(i)) })
    const wrong = new Set(s.note?.wrong), bad = (e) => wrong.has(e) || s.g.ends[e].some((p) => s.degree[p] > 2 || s.loose.has(p))
    const lay = (e, red, from, to, alpha = 1) => {
      const [x, y, flat] = middle(e), o = (red ? made.red : made.gold)[flat ? 0 : 1], long = to - from
      if (long <= 0) return
      g.globalAlpha = alpha
      // Only the part of it that lies there already.
      const f = (0.05 + from) / 1.1, q = Math.min(1, long / 1.1), a = from <= 0 ? 0 : f, b = from <= 0 ? (to >= 1 ? 1 : 0.05 / 1.1 + q) : (to >= 1 ? 1 : f + q)
      if (flat) g.drawImage(o.img, o.img.width * a, 0, o.img.width * (b - a), o.img.height, x - o.w / 2 + o.w * a, y - o.h / 2, o.w * (b - a), o.h)
      else g.drawImage(o.img, 0, o.img.height * a, o.img.width, o.img.height * (b - a), x - o.w / 2, y - o.h / 2 + o.h * a, o.w, o.h * (b - a))
      g.globalAlpha = 1
    }
    // Where a press would lay chain.
    if (s.lead && !s.won && !s.note) for (const e of s.lead.edges) if (!s.marks[e]) lay(e, false, 0, 1, 0.3 + pulse * 0.5)
    if (s.aim >= 0 && !s.won && !s.marks[s.aim]) lay(s.aim, false, 0, 1, 0.5)
    s.marks.forEach((m, e) => {
      const t = turns[e]
      if (m === LINE) {
        const p = t && !v.calm ? soft(part(t.at, LAY, now)) : 1
        if (p > 0) lay(e, bad(e), t && !t.first ? 1 - p : 0, t && t.first ? p : 1)
        if (t) { if (p === 1) turns[e] = null; else busy = true }
      } else if (t?.from === LINE) {
        const p = v.calm ? 1 : part(t.at, LIFT, now)
        if (p < 1) { lay(e, false, 0, 1, 1 - p); busy = true } else if (m !== CROSS) turns[e] = null
      }
    })
    for (let p = 0; p < n * n; p++) if (s.degree[p] && !clues[p]) put(g, made.bead, ...at(p))
    clues.forEach((kind, i) => {
      if (!kind) return
      const [x, y] = at(i), state = s.won ? 'met' : s.states[i], t = v.calm ? 1 : part(set[i], SET, now)
      if (state === 'broken') put(g, made.broken, x, y)
      if (state === 'met' && set[i] && t > 0) { const q = 1.5 - 0.5 * back(t); g.save(); g.globalAlpha = Math.min(1, t * 3); g.translate(x, y); g.rotate((1 - t) * 0.8); g.scale(q, q); put(g, made.setting, 0, 0); g.restore() }
      if (state === 'met' && set[i] && t < 1) busy = true
      put(g, made.pearls[kind], x, y)
      if (state === 'met' && set[i] && t > 0 && t < 1) { g.globalAlpha = Math.sin(t * Math.PI) * 0.9; put(g, made.star, x - c * 0.1, y - c * 0.12); g.globalAlpha = 1 }
    })
    g.strokeStyle = '#fff2ee'
    for (const e of wrong) if (s.marks[e] === CROSS) { const [x, y] = middle(e); g.strokeStyle = '#fff2ee'; g.lineWidth = c * 0.07; g.beginPath(); g.arc(x, y, c * 0.17, 0, 7); g.stroke(); g.strokeStyle = '#d3142a'; g.lineWidth = c * 0.045; g.beginPath(); g.arc(x, y, c * 0.17, 0, 7); g.stroke() }

    // Where the keys are.
    const ring = (x, y, r, tone) => { for (const [colour, wide] of [['rgba(58,4,34,0.8)', 0.07], [tone, 0.036]]) { g.strokeStyle = colour; g.lineWidth = Math.max(1.5, c * wide); g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke() } }
    const about = s.note ?? s.lead
    if (about && !s.won) for (const p of [about.dot, about.cell]) if (p !== undefined) ring(...at(p), c * 0.43, '#fff6dc')
    if (s.cursor?.on && !s.won) { const [x, y] = [x0 + s.cursor.c * c, y0 + s.cursor.r * c]; for (const [colour, wide] of [['rgba(58,4,34,0.8)', 0.08], ['#ffffff', 0.042]]) { g.strokeStyle = colour; g.lineWidth = Math.max(1.8, c * wide); g.beginPath(); g.roundRect(x - c * 0.45, y - c * 0.45, c * 0.9, c * 0.9, c * 0.16); g.stroke() } }

    // Closed: light runs along the gold, and each pearl keeps a spark of it.
    if (won && !v.calm && now > won) {
      const t = part(won, LAP, now), head = soft(t) * stops.length
      if (t < 1) for (let k = 0; k < 11; k++) {
        const j = head - k * 0.2
        if (j < 0) continue
        const [ax, ay] = at(stops[Math.floor(j) % stops.length]), [bx, by] = at(stops[(Math.floor(j) + 1) % stops.length]), f = j % 1, size = (1 - k * 0.075) * 0.8
        g.save(); g.globalAlpha = 0.85 - k * 0.07; g.translate(ax + (bx - ax) * f, ay + (by - ay) * f); g.scale(size, size); put(g, made.star, 0, 0); g.restore()
      }
      stops.forEach((p, j) => {
        if (!clues[p] || j > head) return
        const since = now - won - LAP * invert(j / stops.length), burst = Math.max(0, 1 - since / 620), calmly = 0.5 + 0.5 * Math.sin(now / 520 + speck(p, 1) * 9), size = Math.max(burst * 1.2, 0.42 * calmly * calmly * (now < won + 7000 ? 1 : Math.max(0, 1 - (now - won - 7000) / 900)))
        if (size < 0.03) return
        const [x, y] = at(p)
        g.save(); g.globalAlpha = Math.min(1, size * 2); g.translate(x - made.r * 0.34, y - made.r * 0.4); g.rotate(since / 2600); g.scale(size, size); put(g, made.star, 0, 0); g.restore()
      })
      if (now < won + 8000) busy = true
    } else if (won && !v.calm) busy = true
    return v.calm ? 0 : busy || turns.some(Boolean) ? 1 : 0
  }
}

// When the light, which starts and ends softly, has come so far.
function invert(y) {
  let a = 0, b = 1
  for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (soft(m) < y) a = m; else b = m }
  return a
}
