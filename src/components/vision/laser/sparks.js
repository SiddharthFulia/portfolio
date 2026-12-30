// The dust of light: it leaves the fingertips and the narrow places between two
// fingers. Positions in CSS pixels, everything by time, never by frames.
const MOST = 420

export function makeDust() {
  const x = new Float32Array(MOST), y = new Float32Array(MOST), vx = new Float32Array(MOST), vy = new Float32Array(MOST)
  const left = new Float32Array(MOST), life = new Float32Array(MOST), size = new Float32Array(MOST), tint = new Uint8Array(MOST)
  let next = 0, owed = 0, share = 1, kind = null, moved = 0
  const add = (px, py, dir, speed, last, s, c) => {
    const i = next; next = (next + 1) % Math.max(40, Math.round(MOST * share))
    x[i] = px; y[i] = py; vx[i] = Math.cos(dir) * speed; vy[i] = Math.sin(dir) * speed; life[i] = left[i] = last; size[i] = s; tint[i] = c
  }
  return {
    /** How many a slow machine still gets, 0 to 1. */
    limit(k) { share = k },
    step(scene, look, dt) {
      const d = look.dust, turn = () => Math.random() * Math.PI * 2, near = () => 0.35 + Math.random() * 0.9
      kind = d; moved = dt
      for (const b of scene.beams) {
        const u = b.size / 150
        // A little from both ends, much from the gap when it gets narrow.
        owed = d.rate * share * dt * b.power
        for (const [p, dir] of [[b.a, Math.atan2(b.ca.y - b.a.y, b.ca.x - b.a.x)], [b.b, Math.atan2(b.cb.y - b.b.y, b.cb.x - b.b.x)]])
          if (Math.random() < owed * 0.5) add(p.x, p.y, dir + (Math.random() - 0.5) * 1.6, d.speed * u * near(), d.life * near(), d.size * u * near(), b.finger)
        const tight = Math.max(0, 1 - b.far / 1.3)
        if (tight && Math.random() < d.near * share * tight * dt * b.power) {
          const k = Math.random(), across = Math.atan2(b.b.y - b.a.y, b.b.x - b.a.x) + (Math.random() < 0.5 ? 1 : -1) * (Math.PI / 2 + (Math.random() - 0.5) * 1.2)
          add(b.a.x + (b.b.x - b.a.x) * k, b.a.y + (b.b.y - b.a.y) * k, across, d.speed * u * (0.8 + 1.8 * tight) * near(), d.life * near(), d.size * u * near(), b.finger)
        }
      }
      // A charge draws the dust in.
      for (const c of scene.charges) if (Math.random() < 70 * share * dt * (0.4 + c.level)) {
        const a = turn(), r = c.size * (0.8 + Math.random() * 0.7), last = 0.42
        add(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, a + Math.PI + 0.35, (r / last) * 1.05, last, 1.1 * (c.size / 150), Math.floor(Math.random() * 5))
      }
      for (const e of scene.events) {
        const n = e.kind === 'release' ? 46 * (0.4 + e.strength) : e.kind === 'touch' ? 20 : 0
        for (let i = 0; i < n * share; i++) add(e.x, e.y, turn(), (e.kind === 'touch' ? 150 : 130 + 420 * e.strength) * near(), d.life * near(), d.size * 1.2 * near(), e.finger ?? i % 5)
      }
      const drag = Math.exp(-d.drag * dt)
      for (let i = 0; i < MOST; i++) if (left[i] > 0) {
        left[i] -= dt
        vx[i] *= drag; vy[i] = vy[i] * drag + d.fall * dt
        x[i] += vx[i] * dt; y[i] += vy[i] * dt
      }
    },
    each(put) {
      if (!kind || !moved) return
      for (let i = 0; i < MOST; i++) if (left[i] > 0) { const k = left[i] / life[i]; put(x[i], y[i], vx[i] * 0.016, vy[i] * 0.016, size[i] * (0.5 + 0.5 * k), tint[i], k * k * 1.5) }
    },
    clear() { left.fill(0) },
  }
}
