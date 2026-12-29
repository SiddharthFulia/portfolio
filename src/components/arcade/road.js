// The road of the runner games, seen from behind the runner. A place on it is
// u (sideways, in px where the runner stands), z (how far ahead, 0 at the
// runner) and `up` (px above the ground).
//
//   const track = road(cx, horizon, ground)
//   const { x, y, scale } = track.at(u, z, up)
//
// `track.bend` curves everything ahead to one side, -1 to 1.

export const sizeAt = (z) => 1 / (1 + z * 0.08)

export default function road(cx, horizon, ground) {
  const deep = ground - horizon
  const track = {
    bend: 0,
    at(u, z, up = 0) {
      const scale = sizeAt(z), far = Math.max(0, 1 - scale)
      return { x: cx + u * scale + track.bend * far * far * 320, y: horizon + (deep - up) * scale, scale }
    },
    // The z from which on everything at u and beyond is out of the picture.
    near: (view, u) => (1 / Math.max((view.bottom + 60 - horizon) / deep, (view.w / 2 + 20) / u) - 1) / 0.08,
    // A strip of ground from z0 to z1, or a flat top `up` above it.
    strip(ctx, u0, u1, z0, z1, up = 0) {
      const s0 = sizeAt(z0), s1 = sizeAt(z1)
      const parts = track.bend && s0 - s1 > 0.05 ? 16 : 1
      const z = (i) => (1 / (s0 + (s1 - s0) * (i / parts)) - 1) / 0.08
      ctx.beginPath()
      for (let i = 0; i <= parts; i++) { const p = track.at(u0, z(i), up); ctx.lineTo(p.x, p.y) }
      for (let i = parts; i >= 0; i--) { const p = track.at(u1, z(i), up); ctx.lineTo(p.x, p.y) }
      ctx.fill()
    },
    // A wall along the road at u, from z0 to z1 and `low` to `high` above the ground.
    wall(ctx, u, z0, z1, low, high) {
      const a = track.at(u, z0, low), b = track.at(u, z0, high), c = track.at(u, z1, high), d = track.at(u, z1, low)
      ctx.beginPath()
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y)
      ctx.fill()
    },
    // A flat piece that faces the runner, at one z.
    front(ctx, u0, u1, z, low, high) {
      const a = track.at(u0, z, low), b = track.at(u1, z, high)
      ctx.fillRect(Math.min(a.x, b.x), b.y, Math.abs(b.x - a.x), a.y - b.y)
    },
    // Calls draw(z, i) for things that stand every `gap` along the road, the
    // farthest first. `gone` is how far the runner has come, in z.
    along(gap, gone, near, far, draw) {
      const shift = gone % gap, turn = Math.floor(gone / gap)
      for (let i = Math.floor(far / gap); i * gap - shift > near; i--) draw(i * gap - shift, i + turn)
    },
  }
  return track
}

export function drawCoin(ctx, { x, y, scale }, z) {
  const spin = (Date.now() / 200 + z * 0.3) % (Math.PI * 2)
  const w = 14 * scale * Math.abs(Math.cos(spin))
  ctx.fillStyle = '#fbbf24'
  ctx.strokeStyle = '#b45309'
  ctx.lineWidth = 2 * scale
  ctx.beginPath()
  ctx.ellipse(x, y, w + 2, 14 * scale, 0, 0, Math.PI * 2)
  ctx.fill(); ctx.stroke()
  ctx.fillStyle = '#fef3c7'
  ctx.beginPath()
  ctx.ellipse(x - 2 * scale, y - 2 * scale, Math.max(1, w * 0.4), 6 * scale, 0, 0, Math.PI * 2)
  ctx.fill()
}
