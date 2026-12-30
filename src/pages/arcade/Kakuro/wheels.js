// The number wheels behind their windows, the sums on enamel that turn to brass
// when their run adds up, the bell that rings for it, and the drawer that opens
// when all of them do.
import { put, speck, sprite } from '../../../components/arcade/sprite.js'
import { bellAt, brass, frame, GOLD, plate } from './till.js'

const ROLL = 210, RING = 900, OPEN = 620, WAVE = 60 // ms
const part = (from, long, now) => Math.max(0, Math.min(1, (now - from) / long))
const soft = (t) => t * t * (3 - 2 * t)
const back = (t) => 1 + 1.9 * (t - 1) ** 3 + 0.9 * (t - 1) ** 2
const FACE = 'Poppins, sans-serif'

function coin(g, r, [light, tone, dark]) {
  g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.arc(r * 0.1, r * 0.16, r, 0, 7); g.fill()
  const f = g.createLinearGradient(-r, -r, r, r); f.addColorStop(0, light); f.addColorStop(0.45, tone); f.addColorStop(1, dark)
  g.fillStyle = f; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill()
  g.strokeStyle = dark; g.lineWidth = r * 0.07; g.stroke()
  g.lineWidth = r * 0.05; for (let k = 0; k < 28; k++) { const a = (k / 28) * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86); g.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96); g.stroke() }
  g.strokeStyle = light; g.beginPath(); g.arc(-r * 0.02, -r * 0.03, r * 0.76, 0, 7); g.stroke()
  g.fillStyle = dark; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, d = r * (k % 2 ? 0.2 : 0.48); g.lineTo(Math.cos(a) * d + r * 0.03, Math.sin(a) * d + r * 0.04) } g.fill()
  g.fillStyle = light; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 - Math.PI / 2, d = r * (k % 2 ? 0.19 : 0.45); g.lineTo(Math.cos(a) * d, Math.sin(a) * d) } g.fill()
}
const METAL = [['#fff6c8', '#eab93f', '#8a5a10'], ['#ffffff', '#c3ccd4', '#66717c'], ['#ffdcc0', '#cf7d45', '#6f3513']]

function bill(g, w, h, tone) {
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(2, 3, w, h)
  g.fillStyle = tone; g.fillRect(0, 0, w, h)
  g.strokeStyle = 'rgba(30,60,44,0.75)'; g.lineWidth = 1.2; g.strokeRect(3, 3, w - 6, h - 6); g.lineWidth = 0.6; g.strokeRect(5.5, 5.5, w - 11, h - 11)
  g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.2, h * 0.32, 0, 0, 7); g.stroke(); g.fillStyle = 'rgba(30,60,44,0.35)'; g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.13, h * 0.24, 0, 0, 7); g.fill()
  for (const [x, y] of [[0.12, 0.22], [0.88, 0.22], [0.12, 0.78], [0.88, 0.78]]) { g.beginPath(); g.arc(w * x, h * y, h * 0.08, 0, 7); g.fill() }
}

// The drawer from above, w x h: felt, notes at the back, coins, a brass front.
function drawer(g, w, h) {
  g.translate(-w / 2, -h / 2)
  const front = Math.max(20, Math.min(40, h * 0.18)), inner = h - front, r = Math.min(13, inner * 0.13), tall = inner > 150
  g.fillStyle = '#4a2a12'; g.beginPath(); g.roundRect(0, 0, w, h, 8); g.fill()
  const bays = (y, high, many, fill) => { const gap = 5, bw = (w - gap * (many + 1)) / many; for (let k = 0; k < many; k++) { const x = gap + k * (bw + gap); g.save(); g.beginPath(); g.roundRect(x, y, bw, high, 5); g.clip(); const f = g.createLinearGradient(0, y, 0, y + high); f.addColorStop(0, '#062b1e'); f.addColorStop(0.3, '#12553d'); f.addColorStop(1, '#1a6b4d'); g.fillStyle = f; g.fillRect(x, y, bw, high); fill(x, y, bw, high, k); const s = g.createLinearGradient(0, y, 0, y + high * 0.3); s.addColorStop(0, 'rgba(0,8,4,0.75)'); s.addColorStop(1, 'rgba(0,8,4,0)'); g.fillStyle = s; g.fillRect(x, y, bw, high * 0.3); g.restore() } }
  const back1 = tall ? inner * 0.44 : 0
  if (tall) bays(5, back1 - 5, 3, (x, y, bw, bh, k) => { for (let j = 0; j < 3; j++) { g.save(); g.translate(x + bw * 0.1 + speck(k, j) * 4, y + bh * (0.16 + j * 0.05)); g.rotate((speck(k, j, 2) - 0.5) * 0.06); bill(g, bw * 0.8, bh * 0.72, ['#cfe3c2', '#e9dcc0', '#d6dcec'][k]); g.restore() } })
  bays(back1 + 5, inner - back1 - 10, tall ? 4 : 5, (x, y, bw, bh, k) => { for (let j = 0; j < 46; j++) { const down = Math.sqrt(speck(k, j, 5)), cx = x + r + speck(k, j, 1) * (bw - 2 * r), cy = y + r * 1.4 + down * (bh - r * 2.2); g.save(); g.translate(cx, cy); g.rotate(speck(k, j, 3) * 6); g.scale(1, 0.86 + speck(k, j, 7) * 0.14); coin(g, r * (0.86 + speck(k, j, 4) * 0.2), METAL[[0, 1, 0, 2, 1][k]]); g.restore() } })
  plate(g, 0, inner, w, front, 6, 8)
  g.fillStyle = 'rgba(52,29,5,0.85)'; g.beginPath(); g.roundRect(w * 0.36, inner + front * 0.22, w * 0.28, front * 0.56, front * 0.28); g.fill()
  g.fillStyle = brass(g, w * 0.38, inner, w * 0.62, inner + front, [0, 1, 2]); g.beginPath(); g.roundRect(w * 0.38, inner + front * 0.2, w * 0.24, front * 0.34, front * 0.17); g.fill()
}

export default function makeWheels(sfx) {
  let puzzle = null, marks = null, cells = [], sums = [], made = null, won = 0, rung = -9999
  let shown = {} // the sums of this round, painted: every round brings others

  const look = (s, now) => {
    if (s.puzzle !== puzzle) { puzzle = s.puzzle; shown = {}; marks = s.marks; won = 0; cells = s.marks.d.map((d) => ({ d, was: d, at: -9999 })); sums = s.read.map((r) => ({ done: r.done, at: -9999 })) }
    if (s.marks !== marks) {
      const changed = []
      s.marks.d.forEach((d, i) => { if (d !== cells[i].d) changed.push(i) })
      const gap = Math.min(45, 1100 / changed.length)
      changed.forEach((i, k) => { cells[i] = { d: s.marks.d[i], was: cells[i].d, at: now + k * gap } })
      marks = s.marks
      s.read.forEach((r, k) => { if (r.done !== sums[k].done) { sums[k] = { done: r.done, at: now + ROLL }; if (r.done) rung = now + ROLL } })
    }
    if (!s.won) won = 0
    else if (!won) {
      won = now + 420
      if (!s.calm) { const { w } = s.puzzle; for (let k = 0; k < 7; k++) sfx.beep({ freq: 420 + k * 60, type: 'triangle', dur: 0.03, gain: 0.03, delay: 0.42 + k * 0.1 * (w / 8) }); sfx.noise({ dur: 0.3, gain: 0.12, filterFreq: 500, sweep: 500, delay: 1.35 }); for (let k = 0; k < 9; k++) sfx.beep({ freq: 2400 + speck(k, 1) * 1500, type: 'sine', dur: 0.07, gain: 0.03, delay: 1.62 + k * 0.045 }) }
      rung = won + 900
    }
  }

  const make = (v, p) => {
    const { c } = frame(v, p), kept = {}, k = v.k, m = c * 0.04, q = c - 2 * m, r = c * 0.1, unit = (draw) => sprite(k, c, c, draw)
    const pane = (g) => { g.beginPath(); g.roundRect(-q / 2, -q / 2, q, q, r) }
    const wheel = (tones) => (g) => {
      const f = g.createLinearGradient(0, -q / 2, 0, q / 2); tones.forEach(([at, tone]) => f.addColorStop(at, tone))
      g.fillStyle = f; pane(g); g.fill()
    }
    return {
      key: `${v.size} ${v.k} ${v.faces} ${p.w} ${p.h}`, c, q, r, m,
      blank: unit(wheel([[0, '#cdbb92'], [0.16, '#f0e4c6'], [0.45, '#fffbef'], [0.8, '#f3e8cc'], [1, '#c2ae82']])),
      gold: unit(wheel([[0, '#b57d1f'], [0.18, '#f0c65c'], [0.45, '#fff3b8'], [0.8, '#f2c960'], [1, '#a87119']])),
      bad: unit(wheel([[0, '#d99a90'], [0.18, '#f8cfc7'], [0.45, '#ffe9e4'], [0.8, '#f7cdc4'], [1, '#cd8a80']])),
      // The rim of the window with its shadow on the wheel.
      rim: unit((g) => {
        g.save(); pane(g); g.clip()
        for (const [x0, y0, x1, y1, a] of [[0, -q / 2, 0, -q * 0.28, 0.5], [0, q / 2, 0, q * 0.34, 0.26], [-q / 2, 0, -q * 0.36, 0, 0.26]]) { const f = g.createLinearGradient(x0, y0, x1, y1); f.addColorStop(0, `rgba(40,22,2,${a})`); f.addColorStop(1, 'rgba(40,22,2,0)'); g.fillStyle = f; g.fillRect(-q / 2, -q / 2, q, q) }
        g.restore()
        g.strokeStyle = brass(g, -q / 2, -q / 2, q / 2, q / 2); g.lineWidth = c * 0.042; pane(g); g.stroke()
        g.strokeStyle = 'rgba(30,14,0,0.75)'; g.lineWidth = Math.max(0.6, c * 0.012); g.beginPath(); g.roundRect(-q / 2 + c * 0.024, -q / 2 + c * 0.024, q - c * 0.048, q - c * 0.048, r * 0.8); g.stroke()
      }),
      digit: (d, tone) => (kept[`${d}${tone}`] ??= unit((g) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${c * 0.6}px ${FACE}`; g.fillStyle = 'rgba(255,255,255,0.8)'; g.fillText(d, 0, c * 0.06); g.fillStyle = tone; g.fillText(d, 0, c * 0.04) })),
      // Up to two sums on one plate, either side of a line of brass.
      sum: (name, parts) => (shown[name] ??= unit((g) => {
        g.save(); pane(g); g.clip()
        for (const [down, one] of parts.entries()) {
          g.beginPath(); g.moveTo(-c, -c); g.lineTo(c, c); if (down) g.lineTo(-c, c); else g.lineTo(c, -c); g.closePath()
          const f = g.createLinearGradient(-q / 2, -q / 2, q / 2, q / 2), tones = !one ? ['#15402f', '#0e2f23'] : one.state === 'broken' ? ['#c62b33', '#8e141f'] : one.state === 'done' ? [GOLD[1], '#ffe9a0', GOLD[2]] : one.lit ? ['#3f9a70', '#256f50'] : ['#1c5641', '#113a2b']
          tones.forEach((t, j) => f.addColorStop(j / (tones.length - 1), t)); g.fillStyle = f; g.fill()
          if (one?.lit) { g.strokeStyle = one.state === 'done' ? '#fff7d0' : '#ffd66b'; g.lineWidth = c * 0.05; g.stroke() }
        }
        g.strokeStyle = '#2a1602'; g.lineWidth = c * 0.05; g.beginPath(); g.moveTo(-c, -c); g.lineTo(c, c); g.stroke(); g.strokeStyle = GOLD[1]; g.lineWidth = c * 0.024; g.stroke()
        g.restore()
        g.strokeStyle = brass(g, -q / 2, -q / 2, q / 2, q / 2); g.lineWidth = c * 0.026; pane(g); g.stroke()
        const tall = Math.max(11, c * 0.325), edge = c * (c < 30 ? 0.045 : 0.085) // two sums need all the room of a small plate
        g.textBaseline = 'alphabetic'; g.font = `700 ${tall}px ${FACE}`
        for (const [down, one] of parts.entries()) {
          if (!one) continue
          const tone = one.state === 'done' ? '#2c1802' : '#fffaf0', x = down ? -q / 2 + edge : q / 2 - edge, y = down ? q / 2 - edge : -q / 2 + tall * 0.72 + edge
          g.textAlign = down ? 'left' : 'right'
          if (one.state !== 'done') { g.fillStyle = 'rgba(0,14,8,0.8)'; g.fillText(one.sum, x, y + c * 0.02) }
          g.fillStyle = tone; g.fillText(one.sum, x, y)
        }
      })),
      star: sprite(k, c * 1.6, c * 1.6, (g) => { const f = g.createRadialGradient(0, 0, 0, 0, 0, c * 0.75); f.addColorStop(0, 'rgba(255,250,214,0.95)'); f.addColorStop(0.3, 'rgba(255,226,130,0.45)'); f.addColorStop(1, 'rgba(255,214,90,0)'); g.fillStyle = f; g.fillRect(-c, -c, 2 * c, 2 * c); g.fillStyle = '#fff'; for (const a of [0, Math.PI / 2]) { g.save(); g.rotate(a); g.beginPath(); g.moveTo(-c * 0.7, 0); g.quadraticCurveTo(0, c * 0.04, c * 0.7, 0); g.quadraticCurveTo(0, -c * 0.04, -c * 0.7, 0); g.fill(); g.restore() } }),
      drawer: v.tools && sprite(k, v.tools.w, v.tools.h, (g) => drawer(g, v.tools.w, v.tools.h)),
    }
  }

  // A bell on a stand, that swings for a while after `since` ms.
  const bell = (g, v, since) => {
    const at = bellAt(v)
    if (!at) return false
    const [x, y, s] = at, live = !v.calm && since >= 0 && since < RING * 1.6, a = live ? Math.sin(since / 46) * 0.2 * Math.exp(-since / 420) : 0
    g.save(); g.translate(x, y)
    if (live) for (let k = 0; k < 3; k++) { const t = (since / 620 - k * 0.22); if (t <= 0 || t >= 1) continue; g.strokeStyle = `rgba(255,232,160,${0.6 * (1 - t)})`; g.lineWidth = 2; for (const q of [-1, 1]) { g.beginPath(); g.arc(0, -s * 0.42, s * (0.62 + t * 0.7), q > 0 ? -0.6 : Math.PI - 0.6, q > 0 ? 0.6 : Math.PI + 0.6); g.stroke() } }
    g.translate(0, -s * 0.92); g.rotate(a); g.translate(0, s * 0.92)
    g.fillStyle = GOLD[3]; g.beginPath(); g.arc(-a * s * 1.1, -s * 0.05, s * 0.085, 0, 7); g.fill()
    const body = g.createLinearGradient(-s * 0.56, 0, s * 0.56, 0)
    ;[[0, GOLD[3]], [0.16, GOLD[1]], [0.3, GOLD[0]], [0.46, GOLD[1]], [0.74, GOLD[2]], [0.9, GOLD[3]], [1, GOLD[2]]].forEach(([t, tone]) => body.addColorStop(t, tone))
    g.fillStyle = body; g.strokeStyle = GOLD[4]; g.lineWidth = 1
    g.beginPath(); g.moveTo(-s * 0.56, -s * 0.1); g.bezierCurveTo(-s * 0.38, -s * 0.22, -s * 0.44, -s * 0.84, 0, -s * 0.86); g.bezierCurveTo(s * 0.44, -s * 0.84, s * 0.38, -s * 0.22, s * 0.56, -s * 0.1); g.closePath(); g.fill(); g.stroke()
    g.beginPath(); g.ellipse(0, -s * 0.1, s * 0.57, s * 0.065, 0, 0, 7); g.fill(); g.stroke()
    g.beginPath(); g.arc(0, -s * 0.92, s * 0.085, 0, 7); g.fill(); g.stroke()
    g.fillStyle = 'rgba(255,255,246,0.75)'; g.beginPath(); g.ellipse(-s * 0.2, -s * 0.52, s * 0.05, s * 0.2, 0.24, 0, 7); g.fill()
    g.restore()
    return live
  }

  return function draw(g, v, now, s) {
    s.calm = v.calm
    look(s, now)
    const { w } = s.puzzle, { grid } = s, { c, x: x0, y: y0 } = frame(v, s.puzzle)
    if (made?.key !== `${v.size} ${v.k} ${v.faces} ${w} ${s.puzzle.h}` || (v.tools && made.drawer && Math.abs(made.drawer.w - v.tools.w) > 1)) { made = make(v, s.puzzle); shown = {} }
    const at = (i) => [x0 + ((i % w) + 0.5) * c, y0 + (Math.floor(i / w) + 0.5) * c], { q, r } = made
    const pane = (x, y, inset = 0) => { g.beginPath(); g.roundRect(x - q / 2 + inset, y - q / 2 + inset, q - 2 * inset, q - 2 * inset, r) }
    const [across, down] = s.won ? [] : grid.runsAt[s.sel], first = s.down ? down : across, second = s.down ? across : down
    let busy = false

    // The sums.
    const plates = {}
    for (const run of grid.runs) (plates[run.at] ??= [null, null])[+run.down] = { sum: run.sum, state: sums[run.id].done && (v.calm || now >= sums[run.id].at) ? 'done' : s.read[run.id].broken ? 'broken' : 'open', lit: run === first || run === second }
    for (const [i, parts] of Object.entries(plates)) put(g, made.sum(parts.map((p) => (p ? `${p.sum}${p.state}${p.lit}` : '-')).join('|'), parts), ...at(+i))

    // The wheels.
    for (const i of grid.white) {
      const [x, y] = at(i), o = cells[i], t = v.calm ? 1 : part(o.at, ROLL, now), wave = won ? (v.calm ? 1 : part(won + ((i % w) + Math.floor(i / w)) * WAVE, ROLL, now)) : 0, bad = s.bad.has(i)
      put(g, wave >= 0.5 ? made.gold : bad ? made.bad : made.blank, x, y)
      if (!s.won) {
        const lead = s.lead?.i === i
        if (first?.cells.includes(i)) { g.fillStyle = bad ? 'rgba(255,170,60,0.3)' : 'rgba(255,178,44,0.52)'; pane(x, y); g.fill() } else if (second?.cells.includes(i)) { g.fillStyle = 'rgba(92,186,138,0.34)'; pane(x, y); g.fill() }
        if (s.hover.current === i && i !== s.sel) { g.fillStyle = 'rgba(255,255,255,0.4)'; pane(x, y); g.fill() }
        if (lead) { busy = true; g.fillStyle = `rgba(255,255,255,${v.calm ? 0.3 : 0.25 + 0.25 * Math.sin(now / 320)})`; pane(x, y); g.fill() }
      }
      const tone = wave >= 0.5 ? '#3a2000' : bad ? '#a30d1c' : '#22170b'
      if (t < 1 || (wave > 0 && wave < 1)) {
        busy = true
        const roll = wave > 0 && wave < 1 ? wave : t, from = wave > 0 && wave < 1 ? o.d : o.was, way = o.d || wave ? 1 : -1, e = soft(roll) * q
        g.save(); pane(x, y); g.clip()
        if (from) put(g, made.digit(from, tone), x, y - way * e)
        if (o.d) put(g, made.digit(o.d, tone), x, y + way * (q - e))
        g.restore()
      } else if (o.d) put(g, made.digit(o.d, tone), x, y)
      else if (s.lead?.i === i) { g.globalAlpha = 0.36; put(g, made.digit(s.lead.digit, tone), x, y); g.globalAlpha = 1 } // the first lesson shows what to press
      else if (s.marks.p[i]) {
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${Math.max(9, c * 0.24)}px ${FACE}`; g.fillStyle = '#4a3410'
        for (let d = 1; d < 10; d++) if (s.marks.p[i] & (1 << d)) g.fillText(d, x + (((d - 1) % 3) - 1) * q * 0.29, y + (Math.floor((d - 1) / 3) - 1) * q * 0.285 + c * 0.015)
      }
      put(g, made.rim, x, y)
    }

    if (!s.won) {
      for (const i of s.bad) { const [x, y] = at(i); g.strokeStyle = '#d3142a'; g.lineWidth = Math.max(2, c * 0.05); pane(x, y, c * 0.01); g.stroke() }
      const [x, y] = at(s.sel)
      for (const [tone, wide] of [['rgba(60,24,0,0.85)', 0.13], ['#ff9d1c', 0.085], ['#fff1c0', 0.028]]) { g.strokeStyle = tone; g.lineWidth = Math.max(1, c * wide); pane(x, y, -c * 0.006); g.stroke() }
    }
    // A run that has just added up.
    for (const run of grid.runs) {
      const t = part(sums[run.id].at, 620, now)
      if (!sums[run.id].done || v.calm || t <= 0 || t >= 1) continue
      const [x, y] = at(run.at), d = c * 0.2 * (run.down ? 1 : -1)
      busy = true
      g.save(); g.globalAlpha = Math.sin(t * Math.PI); g.translate(x - d, y + d); g.rotate(t * 0.8); g.scale(0.5 + t * 0.5, 0.5 + t * 0.5); put(g, made.star, 0, 0); g.restore()
    }
    if (now < rung + RING * 1.6) busy = true
    bell(g, v, now - rung)

    // Solved: the drawer slides out where the keys were.
    if (won && made.drawer) {
      const from = won + 760, t = v.calm ? 1 : part(from, OPEN, now)
      if (t > 0) {
        const { x, y, w: dw, h: dh } = v.tools, out = back(t), shake = v.calm || t >= 1 ? 0 : Math.sin(now / 16) * (1 - t)
        g.save(); g.beginPath(); g.rect(x - 8, y - 2, dw + 16, dh + 24); g.clip()
        g.fillStyle = 'rgba(0,8,5,0.55)'; g.beginPath(); g.roundRect(x + 4, y, dw, Math.max(0, dh * out) + 7, 8); g.fill()
        put(g, made.drawer, x + dw / 2 + shake, y + dh / 2 - (1 - out) * dh)
        const lid = g.createLinearGradient(0, y, 0, y + 16); lid.addColorStop(0, 'rgba(0,8,5,0.85)'); lid.addColorStop(1, 'rgba(0,8,5,0)'); g.fillStyle = lid; g.fillRect(x, y, dw, 16)
        g.restore()
        if (!v.calm) for (let k = 0; k < 7; k++) { const l = (now - from - 500 - k * 260) / 700; if (l > 0 && l < 1) { const z = Math.sin(l * Math.PI) * 0.5; g.save(); g.globalAlpha = z * 1.8 > 1 ? 1 : z * 1.8; g.translate(x + dw * (0.1 + speck(k, 8) * 0.8), y + dh * (0.35 + speck(k, 9) * 0.38)); g.scale(z, z); put(g, made.star, 0, 0); g.restore() } }
      }
      if (!v.calm && now < from + 3600) busy = true
    } else if (won) busy = true
    return v.calm ? 0 : busy ? 1 : 0
  }
}
