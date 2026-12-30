// The eater: a dust bunny. A ball of fluff with two long ears that come a
// little after it, and cheeks that fill with every crumb. A battery makes its
// hair stand on end.
const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
const INK = '#3d2b52', FUR = '#fbf4ff', SHADE = '#d3c2ee', EAR = '#ff9fbb'
const WAY = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }

export function makeFluff() {
  const f = { t: 0, fat: 0, vf: 0, lean: [0, 0], ear: [0, 0], ve: [0, 0], look: [0, 0], jaw: 0, wild: 0, blink: 100 }
  return Object.assign(f, {
    munch() { if (!calm.matches) f.vf += 0.035; f.jaw = 1 },
    jolt() { if (!calm.matches) f.vf += 0.16 },
    // dir: where it goes, runs: whether it moves, wild: charged
    move(n, dir, runs, wild) {
      const w = WAY[dir], soft = 1 - 0.78 ** n
      f.t += n
      f.vf = (f.vf - f.fat * 0.2 * n) * 0.78 ** n; f.fat += f.vf * n
      f.jaw = Math.max(0, f.jaw - 0.085 * n)
      f.wild += ((wild ? 1 : 0) - f.wild) * (1 - 0.8 ** n)
      for (const i of [0, 1]) {
        f.look[i] += (w[i] - f.look[i]) * soft
        f.lean[i] += ((runs ? w[i] : 0) - f.lean[i]) * soft
        f.ve[i] = (f.ve[i] - (f.ear[i] + (runs ? w[i] : 0)) * 0.12 * n) * 0.82 ** n
        f.ear[i] += f.ve[i] * n
      }
      if (f.t > f.blink + 7) f.blink = f.t + 60 + Math.random() * 190
    },
  })
}

// A ball of round tufts, or of spikes when the hair stands on end.
function ball(g, r, t, spiky) {
  const n = spiky > 0.4 ? 14 : 11, turn = Math.sin(t * 0.05) * 0.08
  g.beginPath()
  for (let i = 0; i <= n; i++) {
    const j = i % n, a = i / n * 6.2832 + turn, b = a - 3.1416 / n, wave = Math.sin(j * 2.4 + t * 0.11) * 0.05
    const [tip, dip] = spiky > 0.4 ? [r * (1.2 + spiky * 0.14 + 0.1 * Math.sin(t * 0.9 + j * 5)), r * 0.84] : [r * (0.93 + wave), r * (1.34 + wave)]
    if (i) g.quadraticCurveTo(Math.cos(b) * dip, Math.sin(b) * dip, Math.cos(a) * tip, Math.sin(a) * tip); else g.moveTo(Math.cos(a) * tip, Math.sin(a) * tip)
  }
  g.closePath()
}

// The middle on x, y. mood: calm, fear, brave, glad, flat (out of breath)
export function drawFluff(g, f, x, y, { size = 1, mood = 'calm', turn = 0, long = 0, still = false } = {}) {
  const t = calm.matches || still ? 0 : f.t, w = f.wild, [lx, ly] = f.look, r = 9.6 * (1 + f.fat * 0.6)
  const hop = Math.hypot(...f.lean) > 0.4 && !calm.matches ? Math.abs(Math.sin(t * 0.32)) : 0
  g.save(); g.translate(x, y - hop * 1.3 * size); g.rotate(turn)
  g.scale(size * (1 + Math.abs(f.lean[0]) * 0.07 - Math.abs(f.lean[1]) * 0.05 + long), size * (1 + Math.abs(f.lean[1]) * 0.07 - Math.abs(f.lean[0]) * 0.05 - long * 0.5))
  g.lineJoin = g.lineCap = 'round'
  // Two ears: from the head up, and bent against the way it goes.
  for (const d of [-1, 1]) {
    const bx = d * 4.2 + lx * 1.6, by = -7 + ly * 1.2, tx = d * (6.4 + w * 2.6) + f.ear[0] * 7.6, ty = -19 - w * 3 + Math.max(-1, Math.min(1.5, f.ear[1])) * 6 + Math.abs(f.ear[0]) * 3 + (mood === 'flat' ? 9 : mood === 'fear' ? 3 : 0)
    for (const [c, wide] of [[INK, 7.8], [FUR, 5.2], [EAR, 2]]) { g.strokeStyle = c; g.lineWidth = wide; g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(d * 5.4 + f.ear[0] * 1.4, -14, tx, ty); g.stroke() }
  }
  g.fillStyle = INK; ball(g, r + 1.5, t, w); g.fill()
  g.fillStyle = w > 0.05 ? '#fff3b0' : SHADE; ball(g, r, t, w); g.fill()
  g.save(); ball(g, r, t, w); g.clip(); g.fillStyle = w > 0.5 ? '#fffbe2' : FUR; g.beginPath(); g.arc(-r * 0.12, -r * 0.2, r * 0.98, 0, 7); g.fill(); g.restore()
  // The face looks where it goes.
  const fx = lx * 2.6, fy = ly * 2.2 - 0.6, shut = mood === 'glad' || f.t > f.blink
  g.fillStyle = 'rgba(255,120,160,0.5)'; for (const d of [-1, 1]) { g.beginPath(); g.ellipse(fx + d * 6.4, fy + 2.6, 2.1, 1.4, 0, 0, 7); g.fill() }
  for (const d of [-1, 1]) {
    const ex = fx + d * 3.5, ey = fy - 1.4, big = mood === 'fear' ? 3.3 : 2.7
    if (mood === 'flat') { g.strokeStyle = INK; g.lineWidth = 1.3; g.beginPath(); g.moveTo(ex - 1.8, ey - 1.8); g.lineTo(ex + 1.8, ey + 1.8); g.moveTo(ex + 1.8, ey - 1.8); g.lineTo(ex - 1.8, ey + 1.8); g.stroke(); continue }
    if (shut) { g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); g.arc(ex, ey + 0.8, 2, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); continue }
    g.fillStyle = mood === 'fear' ? '#ffffff' : INK
    g.beginPath(); g.ellipse(ex, ey, big * 0.82, big, 0, 0, 7); g.fill()
    if (mood === 'fear') { g.strokeStyle = INK; g.lineWidth = 1; g.stroke(); g.fillStyle = INK; g.beginPath(); g.arc(ex + lx * -0.8, ey + ly * -0.8, 1.2, 0, 7); g.fill() }
    else { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex - 0.8 + lx * 0.5, ey - 1 + ly * 0.4, 0.95, 0, 7); g.fill() }
    if (mood === 'brave') { g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.moveTo(ex - d * 2.6, ey - 2.4); g.lineTo(ex + d * 2.2, ey - 4.2); g.stroke() }
  }
  const open = mood === 'glad' ? 0.8 : mood === 'fear' ? 0.5 : f.jaw > 0 ? Math.sin(f.jaw * Math.PI) : 0
  if (open > 0.12) { g.fillStyle = '#8c2748'; g.beginPath(); g.ellipse(fx, fy + 3.6, 2.4, 0.6 + open * 2.5, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 0.9; g.stroke() }
  else { g.strokeStyle = INK; g.lineWidth = 1.2; g.beginPath(); g.moveTo(fx - 1.7, fy + 2.8); g.quadraticCurveTo(fx - 0.9, fy + 4.2, fx, fy + 3); g.quadraticCurveTo(fx + 0.9, fy + 4.2, fx + 1.7, fy + 2.8); g.stroke() }
  if (w > 0.4 && !calm.matches) { // small lightning around it
    g.strokeStyle = '#8fe4ff'; g.lineWidth = 1.3
    for (let i = 0; i < 3; i++) { const a = Math.floor(t / 5) * 2.4 + i * 2.1, q = r + 4.5; g.beginPath(); g.moveTo(Math.cos(a) * q, Math.sin(a) * q); g.lineTo(Math.cos(a + 0.16) * (q + 3.4), Math.sin(a + 0.16) * (q + 3.4)); g.lineTo(Math.cos(a + 0.05) * (q + 4.2), Math.sin(a + 0.05) * (q + 4.2)); g.lineTo(Math.cos(a + 0.2) * (q + 8), Math.sin(a + 0.2) * (q + 8)); g.stroke() }
  }
  g.restore()
}
