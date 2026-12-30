// What moves in the fjord: wooden bridges that are laid plank by plank, the ring
// of lamps round each island, windows that light up when its number is met, and
// at the end the beam of the lighthouse and the northern lights on the water.
import { put, speck, sprite } from '../../../components/arcade/sprite.js'
import { cabin, cabinAt, frame, lampAt, R, TOWN } from './fjord.js'

const BUILD = 260, LIGHT = 420, SWEEP = 2300, NORTH = 1500 // ms
const part = (from, long, now) => Math.max(0, Math.min(1, (now - from) / long))
const soft = (t) => t * t * (3 - 2 * t)
const FACE = 'Poppins, sans-serif'
const WOOD = { plain: ['#e6bd86', '#c4935a', '#9c6c3b'], wrong: ['#ff9a94', '#e8504f', '#a92530'], focus: ['#fff4d0', '#ffd98a', '#d99a3c'] }

// A bridge `long` pixels long and `wide` wide, lying from left to right.
function planks(g, long, wide, tone) {
  const [light, mid, dark] = WOOD[tone], step = Math.max(3, wide * 0.44), many = Math.max(3, Math.round(long / step)), one = long / many
  g.translate(-long / 2, 0)
  g.fillStyle = '#2b1a10'; g.fillRect(0, -wide * 0.42, long, wide * 0.84)
  for (let k = 0; k < many; k++) {
    const a = speck(k, long), y = -wide / 2 + (a - 0.5) * wide * 0.1
    g.fillStyle = a < 0.33 ? light : a < 0.72 ? mid : dark; g.fillRect(k * one + 0.4, y, one - 0.8, wide)
    g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(k * one + 0.4, y, one - 0.8, Math.max(0.6, wide * 0.08))
  }
  // Rails with snow on them.
  for (const s of [-1, 1]) { g.fillStyle = '#5a371c'; g.fillRect(0, (s * wide) / 2 - wide * 0.09, long, wide * 0.18); g.fillStyle = 'rgba(246,250,255,0.95)'; g.fillRect(0, (s * wide) / 2 - wide * 0.11, long, wide * 0.09) }
  const posts = Math.max(1, Math.round(long / (wide * 3.2)))
  for (let k = 0; k <= posts; k++) for (const s of [-1, 1]) { const x = Math.min(long - 1, Math.max(1, (long * k) / posts)); g.fillStyle = '#3a2111'; g.beginPath(); g.arc(x, (s * wide) / 2, wide * 0.15, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x - wide * 0.02, (s * wide) / 2 - wide * 0.05, wide * 0.09, 0, 7); g.fill() }
}

export default function makeLamps(sfx) {
  let puzzle = null, marks = null, lanes = [], isles = [], made = null, won = 0

  const look = (s, now) => {
    if (s.puzzle !== puzzle) { puzzle = s.puzzle; marks = s.marks; won = 0; lanes = s.marks.map((n) => ({ n, was: n, at: -9999, from: 0 })); isles = s.have.map((h, i) => ({ done: h === s.need[i], at: -9999 })) }
    if (s.marks !== marks) {
      const changed = s.marks.flatMap((n, e) => (n !== marks[e] ? [e] : [])), gap = Math.min(60, 900 / Math.max(1, changed.length))
      changed.forEach((e, k) => { lanes[e] = { n: s.marks[e], was: marks[e], at: now + k * gap, from: s.source === s.lanes[e].b ? 1 : 0 } })
      marks = s.marks
      s.have.forEach((h, i) => { const done = h === s.need[i]; if (done !== isles[i].done) isles[i] = { done, at: now + (done ? BUILD * 0.7 : 0) } })
    }
    if (!s.won) won = 0
    else if (!won) {
      won = now + 520
      if (!s.calm) { sfx.beep({ freq: 92, type: 'sine', dur: 1.5, gain: 0.1, delay: 0.5 }); sfx.beep({ freq: 138, type: 'sine', dur: 1.3, gain: 0.05, delay: 0.55 }); [523, 659, 784, 1047, 1319].forEach((freq, k) => sfx.beep({ freq, type: 'sine', dur: 0.9, gain: 0.035, delay: 0.9 + k * 0.36 })) }
    }
  }

  const make = (v, p) => {
    const { c } = frame(v, p), k = v.k, kept = {}, all = (name, w, h, draw) => (kept[name] ??= sprite(k, w, h, draw)), wide = c * 0.15
    return {
      key: `${v.size} ${v.k} ${v.faces} ${p.n}`, c, wide,
      bridge: (long, tone) => all(`${Math.round(long)}${tone}`, long + 4, wide * 1.6, (g) => planks(g, long, wide, tone)),
      shade: (long) => all(`shade${Math.round(long)}`, long + 4, wide * 1.6, (g) => { g.fillStyle = 'rgba(1,6,22,0.5)'; g.fillRect(-long / 2, -wide * 0.55, long, wide * 1.1) }),
      // The number, dark on snow; warm snow when it is met, red when there are too many.
      face: (n, state) => all(`n${n}${state}`, c, c, (g) => {
        if (state !== 'open') { const f = g.createRadialGradient(0, c * 0.04, 0, 0, c * 0.04, c * 0.36), tone = state === 'done' ? '255,206,96' : '255,120,120'; f.addColorStop(0, `rgba(${tone},0.95)`); f.addColorStop(0.6, `rgba(${tone},0.75)`); f.addColorStop(1, `rgba(${tone},0)`); g.fillStyle = f; g.beginPath(); g.arc(0, c * 0.02, c * 0.37, 0, 7); g.fill() }
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${c * 0.5}px ${FACE}`
        g.lineJoin = 'round'; g.lineWidth = c * 0.075; g.strokeStyle = state === 'done' ? 'rgba(255,240,196,0.9)' : state === 'over' ? 'rgba(255,226,226,0.9)' : 'rgba(255,255,255,0.92)'; g.strokeText(n, 0, c * 0.075)
        g.fillStyle = state === 'done' ? '#4a2500' : state === 'over' ? '#7c0a1a' : '#111d40'; g.fillText(n, 0, c * 0.075)
      }),
      // One piece of light for each bridge the island needs.
      ring: (need, have, tone) => all(`r${need} ${have} ${tone}`, c * 1.3, c * 1.3, (g) => {
        const r = c * (R + 0.045), gap = need > 1 ? 0.15 : 0
        g.lineCap = 'round'
        for (let j = 0; j < need; j++) {
          const a = -Math.PI / 2 + (j / need) * Math.PI * 2 + gap, b = -Math.PI / 2 + ((j + 1) / need) * Math.PI * 2 - gap, on = j < have
          const arc = (color, w) => { g.strokeStyle = color; g.lineWidth = Math.max(1, c * w); g.beginPath(); g.ellipse(0, c * 0.02, r, r, 0, a, b); g.stroke() }
          if (tone === 'red') { arc('rgba(255,70,90,0.35)', 0.13); arc('#ff5c70', 0.055) } else if (on) { arc('rgba(255,178,60,0.3)', 0.14); arc('#ffb53d', 0.06); arc('#fff0c0', 0.02) } else { arc('rgba(4,12,36,0.6)', 0.075); arc('#8fb2e2', 0.035) }
        }
      }),
      lit: all('lit', c * 0.5, c * 0.5, (g) => { g.translate(0, c * 0.1); cabin(g, c * 0.23, undefined, true) }),
      glow: all('glow', c * 2, c * 2, (g) => { const f = g.createRadialGradient(0, 0, c * 0.2, 0, 0, c); f.addColorStop(0, 'rgba(255,190,84,0.55)'); f.addColorStop(0.5, 'rgba(255,160,60,0.18)'); f.addColorStop(1, 'rgba(255,150,50,0)'); g.fillStyle = f; g.fillRect(-c, -c, 2 * c, 2 * c) }),
      lamp: all('lamp', c * 0.7, c * 0.7, (g) => { const f = g.createRadialGradient(0, 0, 0, 0, 0, c * 0.34); f.addColorStop(0, '#fffbe6'); f.addColorStop(0.16, '#ffd878'); f.addColorStop(0.36, 'rgba(255,176,64,0.45)'); f.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = f; g.fillRect(-c, -c, 2 * c, 2 * c) }),
    }
  }

  // Northern lights, mirrored in the sea: painted small, so that they are soft.
  const veil = document.createElement('canvas')
  veil.width = 72; veil.height = 48
  const north = (g, v, t, time) => {
    const m = veil.getContext('2d')
    m.clearRect(0, 0, 72, 48); m.globalCompositeOperation = 'lighter'
    for (let b = 0; b < 3; b++) for (let x = 0; x < 72; x++) {
      const k = x / 2.8, a = Math.sin(k * 0.42 + b * 2 + time * 0.55) * 0.5 + 0.5, y = 7 + b * 15 + Math.sin(k * 0.24 + b * 1.7 + time * 0.3) * 4, tall = 8 + a * 6, tone = ['70,255,176', '96,214,255', '176,122,255'][b], f = m.createLinearGradient(0, y - tall, 0, y + tall * 0.5)
      f.addColorStop(0, `rgba(${tone},0)`); f.addColorStop(0.7, `rgba(${tone},${0.16 + a * 0.24})`); f.addColorStop(1, `rgba(${tone},0)`)
      m.fillStyle = f; m.fillRect(x, y - tall, 1, tall * 1.5)
    }
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = t; g.imageSmoothingQuality = 'high'; g.drawImage(veil, -v.w * 0.02, 0, v.w * 1.04, v.h); g.restore()
  }

  return function draw(g, v, now, s) {
    s.calm = v.calm
    look(s, now)
    const { c, x: x0, y: y0 } = frame(v, s.puzzle), lamp = lampAt(v)
    if (made?.key !== `${v.size} ${v.k} ${v.faces} ${s.puzzle.n}`) made = make(v, s.puzzle)
    const at = (i) => [x0 + s.puzzle.isles[i][1] * c, y0 + s.puzzle.isles[i][0] * c], { wide } = made, edge = c * (R - 0.05)
    let busy = false
    const glory = won ? (v.calm ? 1 : part(won + SWEEP * 0.7, NORTH, now)) : 0
    if (glory > 0) north(g, v, soft(glory), v.calm ? 0 : Math.min(now - won, 9000) / 1000)

    // The ways one could build from here.
    const ends = (l) => { const [ax, ay] = at(l.a), [bx, by] = at(l.b); return l.across ? [ax + edge, ay, bx - edge, by] : [ax, ay + edge, bx, by - edge] }
    for (const e of s.shown) {
      const [ax, ay, bx, by] = ends(s.lanes[e])
      g.strokeStyle = s.barred === e ? '#ff7485' : '#d6e8ff'; g.lineWidth = Math.max(2, c * 0.055); g.lineCap = 'round'; g.setLineDash([0.1, c * 0.17]); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.setLineDash([])
    }

    // Bridges: shadows first, so that none falls on another bridge.
    const laid = []
    s.lanes.forEach((l, e) => {
      const o = lanes[e], t = v.calm ? 1 : part(o.at, BUILD, now), most = Math.max(o.n, t < 1 ? o.was : 0)
      if (t < 1) busy = true
      if (!most) return
      const [ax, ay, bx, by] = ends(l), long = Math.hypot(bx - ax, by - ay), side = soft(t) * (o.n === 2 ? 1 : 0) + (1 - soft(t)) * (o.was === 2 ? 1 : 0)
      const tone = s.wrong.includes(e) ? 'wrong' : s.focus === e ? 'focus' : 'plain'
      for (let j = 0; j < most; j++) {
        const grow = j < o.was ? (j < o.n ? 1 : 1 - soft(t)) : soft(t)
        if (grow > 0) laid.push({ l, x: (ax + bx) / 2, y: (ay + by) / 2, long, grow, from: o.from, tone, off: (j ? 1 : -1) * side * c * 0.108 })
      }
    })
    const lay = (b, what, dx, dy) => {
      g.save(); g.translate(b.x + dx, b.y + dy); if (!b.l.across) g.rotate(Math.PI / 2)
      if (b.grow < 1) { g.beginPath(); g.rect(b.from ? b.long / 2 - b.long * b.grow : -b.long / 2 - 2, -c * 0.4, b.long * b.grow + 2, c * 0.8); g.clip() }
      put(g, what, 0, b.l.across ? b.off : -b.off); g.restore()
    }
    for (const b of laid) lay(b, made.shade(b.long - c * 0.1), b.l.across ? 0 : c * 0.06, b.l.across ? c * 0.085 : 0)
    for (const b of laid) lay(b, made.bridge(b.long, b.tone), 0, 0)
    if (won) for (const b of laid) { // a lamp every half cell
      const t = v.calm ? 1 : part(won + 500 + (1 - b.x / v.w) * SWEEP * 0.6, 400, now), many = Math.max(1, Math.round(b.long / (c * 0.55)))
      if (t > 0 && b.off <= 0) for (let k = 0; k < many; k++) { const d = ((k + 0.5) / many - 0.5) * b.long; g.save(); g.globalAlpha = t; g.translate(b.x + (b.l.across ? d : 0), b.y + (b.l.across ? 0 : d)); g.scale(0.75, 0.75); put(g, made.lamp, 0, 0); g.restore() }
    }

    // A rope to the finger.
    const pull = s.pull.current
    if (pull && !s.won) {
      const [ax, ay] = at(pull.i), bx = x0 + pull.x * c, by = y0 + pull.y * c
      g.strokeStyle = 'rgba(255,236,190,0.85)'; g.lineWidth = Math.max(1.5, c * 0.04); g.lineCap = 'round'; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke()
      put(g, made.lamp, bx, by)
    }

    // Islands: their light, their number, their ring.
    s.puzzle.isles.forEach((_, i) => {
      const [x, y] = at(i), o = isles[i], have = s.have[i], need = s.need[i], ready = o.done ? (v.calm ? 1 : part(o.at, LIGHT, now)) : 0, state = have > need ? 'over' : ready > 0.4 ? 'done' : 'open', near = s.near.has(i), chosen = s.picked === i
      if (o.done && ready < 1) busy = true
      if (ready > 0) { g.save(); g.globalAlpha = ready * (won ? 1 : 0.85); g.globalCompositeOperation = 'lighter'; put(g, made.glow, x, y); g.restore() }
      if (chosen || near || s.lead?.at === i) { const f = chosen ? 0.95 : 0.6; g.strokeStyle = `rgba(255,255,255,${f})`; g.lineWidth = Math.max(2, c * (chosen ? 0.075 : 0.045)); g.beginPath(); g.arc(x, y + c * 0.02, c * (R + 0.125), 0, 7); g.stroke() }
      if (ready > 0) { g.save(); g.globalAlpha = ready; put(g, made.lit, x + cabinAt(i) * c * 0.265, y - c * 0.3); g.restore() }
      put(g, made.face(need, state), x, y)
      put(g, made.ring(need, Math.min(have, need), s.cut.includes(i) || have > need ? 'red' : ''), x, y)
      if (ready > 0 && ready < 1 && !v.calm) { g.strokeStyle = `rgba(255,222,140,${1 - ready})`; g.lineWidth = Math.max(1.5, c * 0.05); g.beginPath(); g.arc(x, y, c * (0.44 + ready * 0.3), 0, 7); g.stroke() }
      if (s.focusAt === i) { g.strokeStyle = '#ffe7a6'; g.lineWidth = Math.max(2, c * 0.05); g.beginPath(); g.arc(x, y + c * 0.02, c * (R + 0.13), 0, 7); g.stroke() }
      if (s.cursor === i) { g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(2, c * 0.05); g.setLineDash([c * 0.16, c * 0.1]); g.beginPath(); g.roundRect(x - c * 0.5, y - c * 0.48, c, c, c * 0.16); g.stroke(); g.setLineDash([]) }
    })

    // The harbour wakes up with the islands.
    if (lamp.s) {
      const share = s.won ? 1 : isles.filter((o) => o.done).length / isles.length, { s: big } = lamp
      TOWN.forEach(([tx, ty, ts, tone], k) => {
        if (share < (k + 1) / (TOWN.length + 0.5)) return
        const hx = lamp.x + big * tx, hy = lamp.y + big * (0.42 + ty)
        g.save(); g.translate(hx, hy); g.save(); g.globalCompositeOperation = 'lighter'; g.scale(big * ts * 0.018, big * ts * 0.014); const f = g.createRadialGradient(0, -12, 0, 0, -12, 60); f.addColorStop(0, 'rgba(255,190,84,0.42)'); f.addColorStop(1, 'rgba(255,170,64,0)'); g.fillStyle = f; g.fillRect(-60, -72, 120, 120); g.restore(); cabin(g, big * ts, tone, true); g.restore()
      })
      g.save(); g.globalCompositeOperation = 'lighter'; const f = g.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, big * (won ? 0.3 : 0.16)); f.addColorStop(0, 'rgba(255,240,196,0.95)'); f.addColorStop(0.2, 'rgba(255,206,110,0.5)'); f.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = f; g.fillRect(lamp.x - big * 0.3, lamp.y - big * 0.3, big * 0.6, big * 0.6); g.restore()
    }

    // Solved: the beam goes over the water once.
    if (won && !v.calm) {
      const t = part(won, SWEEP, now)
      if (t > 0 && t < 1) {
        const a = Math.PI * (0.42 + soft(t) * 0.86), far = Math.hypot(v.w, v.h) * 1.2, open = 0.15
        g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.sin(t * Math.PI) ** 0.5
        for (const [k, bright] of [[1, 0.22], [0.5, 0.26]]) { const f = g.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, far); f.addColorStop(0, `rgba(255,240,200,${bright * 2})`); f.addColorStop(0.35, `rgba(255,232,180,${bright})`); f.addColorStop(1, 'rgba(255,226,170,0.03)'); g.fillStyle = f; g.beginPath(); g.moveTo(lamp.x, lamp.y); g.arc(lamp.x, lamp.y, far, a - open * k, a + open * k); g.fill() }
        g.restore()
      }
      if (now < won + 9000) busy = true
    }
    if (s.lead && !v.calm) {
      const [ax, ay, bx, by] = ends(s.lanes[s.lead.e]), t = (now % 1500) / 1500, on = s.lead.at === s.lanes[s.lead.e].a ? t : 1 - t
      g.save(); g.globalAlpha = Math.sin(t * Math.PI); put(g, made.lamp, ax + (bx - ax) * on, ay + (by - ay) * on); g.restore(); busy = true
    }
    return busy ? (won && now > won + SWEEP + NORTH ? 33 : 1) : 0
  }
}
