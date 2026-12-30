// The tiles: bone on the front, bamboo at the sides, waves in gold on a dark blue
// back. Shading a number turns its tile over; in the end a gold branch grows from
// one turned tile to the next and flowers.
import { put, speck, sprite } from '../../../components/arcade/sprite.js'
import { cup, GOLD } from './room.js'

const TURN = 340, RING = 260, UP = 420 // ms
const part = (from, long, now) => Math.max(0, Math.min(1, (now - from) / long))
const soft = (t) => t * t * (3 - 2 * t)
const back = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2

const slab = (g, c, face) => {
  const s = c * 0.93, d = c * 0.075, r = c * 0.12, y = -s / 2 - d * 0.35
  // From below: bamboo, a thin line, bone.
  g.fillStyle = face.foot; g.beginPath(); g.roundRect(-s / 2, y + d, s, s, r); g.fill()
  g.fillStyle = face.side; g.beginPath(); g.roundRect(-s / 2, y + d * 0.48, s, s, r); g.fill()
  const top = g.createLinearGradient(-s / 2, y, s / 2, y + s); face.top.forEach((tone, k) => top.addColorStop(k / (face.top.length - 1), tone))
  g.fillStyle = top; g.beginPath(); g.roundRect(-s / 2, y, s, s, r); g.fill()
  return { s, r, y, mid: y + s / 2 }
}
const BONE = { foot: '#9a6a2c', side: '#d9c59a', top: ['#fffcf0', '#f8eed6', '#ebdcb8'] }
const HURT = { foot: '#8e3a2a', side: '#dca394', top: ['#fff3ee', '#fbd8cf', '#f0bcb0'] }
const NIGHT = { foot: '#9a6a2c', side: '#0d1636', top: ['#34489a', '#22316f', '#172350'] }

// The front of a tile. `tone` is the ink of its number.
function front(g, c, num, tone, hurt) {
  const { s, r, y, mid } = slab(g, c, hurt ? HURT : BONE)
  g.save()
  g.beginPath(); g.roundRect(-s / 2, y, s, s, r); g.clip()
  g.lineWidth = Math.max(0.5, c * 0.008) // the grain of bone
  for (let k = 0; k < 9; k++) { const q = y + s * (0.06 + k * 0.115 + speck(num, k) * 0.03); g.strokeStyle = `rgba(150,118,64,${0.08 + speck(num, k, 2) * 0.09})`; g.beginPath(); g.moveTo(-s / 2, q); g.bezierCurveTo(-s * 0.2, q - s * 0.03, s * 0.15, q + s * 0.035, s / 2, q - s * 0.01); g.stroke() }
  g.restore()
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = c * 0.02; g.beginPath(); g.roundRect(-s / 2 + c * 0.018, y + c * 0.018, s - c * 0.036, s - c * 0.036, r * 0.86); g.stroke()
  g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = `700 ${c * 0.54}px Poppins, sans-serif`
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillText(num, 0, mid + c * 0.052)
  g.fillStyle = tone; g.fillText(num, 0, mid + c * 0.034)
}

// Its back: waves, and the number once more, small, in a gold round.
function rear(g, c, num) {
  const { s, r, y, mid } = slab(g, c, NIGHT)
  g.save()
  g.beginPath(); g.roundRect(-s / 2, y, s, s, r); g.clip()
  const q = s / 5
  g.lineWidth = Math.max(0.6, c * 0.012)
  for (let row = -1; row < 12; row++) for (let k = -1; k < 7; k++) {
    const x = -s / 2 + (k + (row % 2 ? 0.5 : 0)) * q, w = y + row * q * 0.5
    g.fillStyle = '#22316f'; g.beginPath(); g.arc(x, w + q * 0.5, q * 0.5, Math.PI, 0); g.fill()
    for (const d of [0.47, 0.31, 0.15]) { g.strokeStyle = `rgba(226,184,96,${d === 0.47 ? 0.6 : 0.34})`; g.beginPath(); g.arc(x, w + q * 0.5, q * d, Math.PI, 0); g.stroke() }
  }
  const dusk = g.createLinearGradient(-s / 2, y, s / 2, y + s); dusk.addColorStop(0, 'rgba(120,150,255,0.2)'); dusk.addColorStop(0.5, 'rgba(10,16,48,0)'); dusk.addColorStop(1, 'rgba(6,10,34,0.5)')
  g.fillStyle = dusk; g.fillRect(-s / 2, y, s, s)
  g.restore()
  g.strokeStyle = GOLD[1]; g.lineWidth = Math.max(0.8, c * 0.017); g.beginPath(); g.roundRect(-s / 2 + c * 0.045, y + c * 0.045, s - c * 0.09, s - c * 0.09, r * 0.72); g.stroke()
  g.fillStyle = '#17204a'; g.beginPath(); g.arc(0, mid, c * 0.215, 0, 7); g.fill(); g.stroke()
  g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = `600 ${c * 0.27}px Poppins, sans-serif`
  g.fillStyle = '#f4d48a'; g.fillText(num, 0, mid + c * 0.017)
}

// A plum flower in gold and white, `r` from the middle to the tip of a petal.
function flower(g, r) {
  g.save(); g.shadowColor = 'rgba(4,6,24,0.8)'; g.shadowBlur = r * 0.3; g.shadowOffsetY = r * 0.1
  g.fillStyle = '#fff'; g.beginPath(); for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k / 5) * Math.PI * 2; g.moveTo(0, 0); g.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.45, 0, 7) } g.fill(); g.restore()
  for (let k = 0; k < 5; k++) {
    const a = -Math.PI / 2 + (k / 5) * Math.PI * 2, x = Math.cos(a) * r * 0.55, y = Math.sin(a) * r * 0.55, p = g.createRadialGradient(0, 0, r * 0.1, x, y, r * 0.52)
    p.addColorStop(0, '#f0566e'); p.addColorStop(0.45, '#ffb9c0'); p.addColorStop(1, '#fff4f0')
    g.fillStyle = p; g.beginPath(); g.arc(x, y, r * 0.44, 0, 7); g.fill()
    g.strokeStyle = 'rgba(214,92,110,0.45)'; g.lineWidth = r * 0.03; g.stroke()
  }
  g.strokeStyle = GOLD[1]; g.fillStyle = '#ffe08a'; g.lineWidth = r * 0.04
  for (let k = 0; k < 11; k++) { const a = (k / 11) * Math.PI * 2, d = r * (k % 2 ? 0.46 : 0.36); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); g.stroke(); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r * 0.055, 0, 7); g.fill() }
  g.fillStyle = '#c4364e'; g.beginPath(); g.arc(0, 0, r * 0.1, 0, 7); g.fill()
}

export default function makeTiles() {
  let puzzle = null, marks = [], cells = [], made = null, won = 0, twigs = [], steam = null

  const look = (s, now) => {
    if (s.puzzle !== puzzle) {
      puzzle = s.puzzle
      won = 0
      // A new tray is laid out tile by tile.
      const first = marks.length === 0
      cells = s.marks.map((m) => ({ turn: +(m === 1), ring: +(m === 2), was: m, at: -9999, come: first ? -9999 : now }))
      marks = s.marks
    }
    if (s.marks !== marks) {
      const changed = []
      s.marks.forEach((m, i) => { if (m !== cells[i].was) changed.push(i) })
      const gap = Math.min(40, 600 / changed.length)
      changed.forEach((i, k) => { const o = cells[i]; o.from = [o.turn, o.ring]; o.was = s.marks[i]; o.at = now + k * gap; o.moves = true })
      marks = s.marks
    }
    if (!s.won) won = 0
    else if (!won) { won = now + 380; twigs = branch(s.puzzle.n, s.marks) }
  }

  // Turned tiles only ever meet at their corners. From the middle of each group
  // the branch reaches one after the other; [from, to, when] in steps.
  const branch = (n, m) => {
    const out = [], met = new Set(), next = (i) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => [(i % n) + x, Math.floor(i / n) + y]).filter(([x, y]) => x >= 0 && y >= 0 && x < n && y < n).map(([x, y]) => y * n + x).filter((j) => m[j] === 1)
    m.forEach((v, i) => {
      if (v !== 1 || met.has(i)) return
      met.add(i)
      out.push([i, i, 0])
      const queue = [[i, 1]]
      for (const [a, d] of queue) for (const b of next(a)) if (!met.has(b)) { met.add(b); out.push([a, b, d]); queue.push([b, d + 1]) }
    })
    return out
  }

  const make = (v, n) => {
    const c = v.size / n, box = c * 1.1, unit = (draw, size = box) => sprite(v.k, size, size, draw), kept = {}
    return {
      key: `${v.size} ${v.k} ${v.faces} ${n}`, c,
      front: (num, tone) => (kept[num + tone] ??= unit((g) => front(g, c, num, { ink: '#1b1510', pale: '#73664f', hurt: '#a3101c' }[tone], tone === 'hurt'))),
      rear: (num) => (kept['-' + num] ??= unit((g) => rear(g, c, num))),
      shade: unit((g) => { g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = c * 0.09 * v.k; g.shadowOffsetX = 2000 * v.k; g.fillStyle = '#000'; g.beginPath(); g.roundRect(-c * 0.44 - 2000, -c * 0.42, c * 0.9, c * 0.92, c * 0.12); g.fill() }, c * 1.4),
      flower: unit((g) => flower(g, c * 0.33)), bud: unit((g) => flower(g, c * 0.13), c * 0.5),
      petal: unit((g) => { g.fillStyle = '#ffd9da'; g.beginPath(); g.ellipse(0, 0, c * 0.07, c * 0.045, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(240,110,130,0.5)'; g.beginPath(); g.ellipse(-c * 0.03, 0, c * 0.03, c * 0.025, 0, 0, 7); g.fill() }, c * 0.3),
    }
  }

  // A circle of ink in one stroke of the brush, `t` of it so far.
  const ink = (g, r, t, tone) => {
    g.strokeStyle = tone
    g.lineCap = 'round'
    const many = Math.max(6, Math.ceil(26 * t))
    for (let k = 0; k < many; k++) { const a = -1.9 + (k / 26) * 6.05, b = -1.9 + ((k + 1.15) / 26) * 6.05, thin = Math.sin(Math.min(1, (k + 3) / 24) * 2.7); g.lineWidth = r * (0.075 + thin * 0.1); g.beginPath(); g.arc(0, 0, r * (1 + Math.sin(k * 0.5) * 0.012), a, b); g.stroke() }
  }

  return function draw(g, v, now, s) {
    look(s, now)
    const n = s.puzzle.n, { x: x0, y: y0 } = v, c = v.size / n
    if (made?.key !== `${v.size} ${v.k} ${v.faces} ${n}`) made = make(v, n)
    let busy = false
    const at = (i) => [x0 + ((i % n) + 0.5) * c, y0 + (Math.floor(i / n) + 0.5) * c]
    const told = s.won ? null : s.note.cells.length ? s.note : s.lead, bad = new Set(s.won ? [] : s.view.faults.flatMap((f) => f.cells))
    const pulse = v.calm ? 0.5 : 0.5 + 0.5 * Math.sin(now / 320)

    // Tiles that lie still first, those in the air over them.
    const air = []
    const tile = (i) => {
      const o = cells[i], [x, y] = at(i), num = s.puzzle.nums[i]
      let turn = o.turn, up = 0, ringing = o.ring
      if (o.moves) {
        const t = v.calm ? 1 : part(o.at, TURN, now), to = o.was
        turn = o.from[0] + (+(to === 1) - o.from[0]) * soft(t)
        ringing = to === 2 ? (v.calm ? 1 : part(o.at + (o.from[0] ? TURN * 0.6 : 0), RING, now)) : o.from[1] * (1 - t)
        up = o.from[0] !== +(to === 1) ? Math.sin(t * Math.PI) : 0
        if (v.calm || now > o.at + TURN + RING) { o.moves = false; o.turn = +(to === 1); o.ring = +(to === 2) } else busy = true
      }
      let come = 1
      if (o.come > 0) { const t = v.calm ? 1 : part(o.come + ((i % n) + Math.floor(i / n)) * 26, 300, now); come = soft(t); if (t >= 1) o.come = -1; else busy = true }
      if (won && !v.calm && turn < 0.5) { const t = part(won + ((i % n) + Math.floor(i / n)) * 45, UP, now); up = Math.max(up, Math.sin(t * Math.PI) * 0.7) }
      if (s.hover.current === i && !s.won) up = Math.max(up, 0.22)
      if (told && !told.bad && told.cells.includes(i) && s.lead === told) up = Math.max(up, 0.12 + pulse * 0.2)
      if (come <= 0) return
      const flip = Math.cos(turn * Math.PI), size = (1 + up * 0.13) * (0.94 + come * 0.06), hurt = bad.has(i)
      g.globalAlpha = come
      g.save(); g.translate(x + up * c * 0.1, y + c * 0.04 + up * c * 0.17); g.scale(size, size * Math.max(0.2, Math.abs(flip))); put(g, made.shade, 0, 0); g.restore()
      g.save()
      g.translate(x, y - up * c * 0.13)
      g.scale(size, size * Math.max(0.03, Math.abs(flip)))
      put(g, flip > 0 ? made.front(num, hurt ? 'hurt' : s.won || s.view.again[i] ? 'ink' : 'pale') : made.rear(num), 0, 0)
      if (ringing > 0 && flip > 0) { g.globalAlpha = come * (s.won ? 1 - part(won, 300, now) * +!v.calm - +v.calm : 1); g.translate(0, -c * 0.02); ink(g, c * 0.365, ringing, hurt ? '#c01826' : '#22409c') }
      g.restore()
      g.globalAlpha = 1
    }
    for (let i = 0; i < n * n; i++) (cells[i].moves || s.hover.current === i ? air.push(i) : tile(i))
    air.forEach(tile)

    const frame = (i, tone, inset, dash) => {
      const [x, y] = at(i), q = c * 0.93 - inset * 2
      for (const [colour, wide] of [['rgba(24,8,8,0.7)', 5.5], [tone, 3]]) { g.strokeStyle = colour; g.lineWidth = Math.max(wide * 0.75, wide * c * 0.0125); g.setLineDash(dash ? [c * 0.1, c * 0.075] : []); g.beginPath(); g.roundRect(x - q / 2, y - q / 2 - c * 0.026, q, q, c * 0.11); g.stroke() }
      g.setLineDash([])
    }
    if (!s.won) {
      for (const i of bad) frame(i, '#ff4a57', c * 0.03)
      if (told) { for (const i of told.from ?? []) frame(i, '#f0c25a', c * 0.05, true); for (const i of told.cells) frame(i, told.bad ? '#ff4a57' : '#ffc93c', c * 0.02) }
      if (s.cursor.on) frame(s.cursor.i, '#4fb4ff', 0)
      if (s.lead && s.lead === told) busy = true
    }

    // Solved: the gold branch and its flowers.
    if (won) {
      const grown = v.calm ? 99 : (now - won - 520) / 190
      g.lineCap = 'round'
      const far = twigs.reduce((a, q) => Math.max(a, q[2]), 0)
      for (const [a, b, d] of twigs) {
        const t = Math.max(0, Math.min(1, grown - d + 1))
        if (a === b || t <= 0) continue
        const [ax, ay] = at(a), [bx, by] = at(b), side = (speck(a, b) - 0.5) * c * 0.5, mx = (ax + bx) / 2 - ((by - ay) / c) * side * 0.5, my = (ay + by) / 2 + ((bx - ax) / c) * side * 0.5
        for (const [tone, wide, off] of [['rgba(20,8,4,0.55)', 0.1, 0.03], [GOLD[2], 0.085, 0], [GOLD[1], 0.055, -0.006], [GOLD[0], 0.018, -0.02]]) {
          g.strokeStyle = tone; g.lineWidth = c * wide; g.beginPath()
          for (let k = 0; k <= 12 * t; k++) { const q = k / 12, u = 1 - q; g.lineTo(u * u * ax + 2 * u * q * mx + q * q * bx + off * c, u * u * ay + 2 * u * q * my + q * q * by + off * c) }
          g.stroke()
        }
        if (t >= 1) { const q = back(Math.min(1, grown - d)); if (q > 0) { g.save(); g.translate(mx + (ax + bx - 2 * mx) / 4, my + (ay + by - 2 * my) / 4); g.rotate(speck(a, b, 4) * 6); g.scale(q, q); put(g, made.bud, 0, 0); g.restore() } }
      }
      for (const [, b, d] of twigs) { const t = Math.max(0, Math.min(1, (grown - d) / 1.6)); if (t <= 0) continue; const [x, y] = at(b); g.save(); g.translate(x, y - c * 0.02); g.rotate((1 - t) * -1.2 + speck(b, 3)); g.scale(back(t), back(t)); put(g, made.flower, 0, 0); g.restore() }
      if (!v.calm) {
        const fall = 4200, start = won + 700
        for (let k = 0; k < 22; k++) { const t = (now - start - speck(k, 1) * 1800) / (fall * (0.7 + speck(k, 2) * 0.5)); if (t <= 0 || t >= 1) continue; const x = x0 + (speck(k, 3) * 1.1 - 0.1 + t * 0.16) * v.size + Math.sin(t * 9 + k) * c * 0.25, y = y0 + (t * 1.12 - 0.06) * v.size; g.save(); g.globalAlpha = Math.min(1, t * 8, (1 - t) * 6); g.translate(x, y); g.rotate(t * 7 + k); g.scale(1, 0.45 + 0.55 * Math.abs(Math.sin(t * 11 + k))); put(g, made.petal, 0, 0); g.restore() }
        if (now < start + 1800 + fall * 1.2 || grown < far + 3) busy = true
      }
    }

    // Steam over the tea.
    const bowl = v.calm ? null : cup(v)
    if (bowl) {
      const [bx, by, r] = bowl
      steam ??= sprite(1, 64, 64, (q) => { const f = q.createRadialGradient(0, 0, 0, 0, 0, 32); f.addColorStop(0, 'rgba(255,255,255,0.5)'); f.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = f; q.fillRect(-32, -32, 64, 64) })
      for (let k = 0; k < 9; k++) { const t = (now / 5200 + k / 9) % 1, q = r * (0.35 + t * 0.75); g.globalAlpha = Math.sin(t * Math.PI) * 0.34; g.drawImage(steam.img, bx + Math.sin(t * 5 + k * 2.1) * r * 0.32 - q / 2, by - t * r * 1.05 - q / 2, q, q) }
      g.globalAlpha = 1
    }
    return v.calm ? 0 : busy ? 1 : bowl ? 50 : 0
  }
}
