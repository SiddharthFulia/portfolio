// A person at Angry Slings: looks where the dots would lead, takes the throw
// that seems best, and lets go a little beside it. Nobody works out how a tower
// will fall, so what counts is the first thing the stone meets.
//
//   const { won, left } = play(rules, level, cfg, dice(seed))
export const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647
const OFF = 2.2, FORCE = 0.04, WILD = 3 // degrees, part of the pull; one throw in twenty is that much worse
const pull = (a, p) => [-Math.cos(a) * p, Math.sin(a) * p]

const touches = (x, y, r, b) => {
  const c = Math.cos(-b.rot), s = Math.sin(-b.rot), dx = x - b.x, dy = y - b.y, lx = dx * c - dy * s, ly = dx * s + dy * c
  return Math.hypot(Math.max(0, Math.abs(lx) - b.w / 2), Math.max(0, Math.abs(ly) - b.h / 2)) < r
}
function look({ GROUND_Y, SLING_X, SLING_Y, STONES, W }, s, a, p) {
  const { r, mass, speed = 1 } = STONES[s.ready], g = s.cfg.gravity, [px, py] = pull(a, p)
  let x = SLING_X + px, y = SLING_Y + py, vx = -px * 0.22 * speed, vy = -py * 0.22 * speed
  for (let n = 0; n < 200 && x < W && y < GROUND_Y - r; n++) {
    vy += g; vx *= 0.999; x += vx; y += vy
    for (const j of s.jars) if (j.whole && Math.hypot(x - j.x, y - j.y) < r + j.r) return { jar: true }
    if (x > 380) for (const b of s.blocks) if (touches(x, y, r, b)) return { x, y, force: Math.hypot(vx, vy) * mass }
  }
  return null
}

export function play(rules, i, cfg, any) {
  const { PULL, left, newLevel, shoot, step } = rules, s = newLevel(i, cfg), bell = () => (any() + any() + any() + any() - 2) * 1.7, quiet = () => {}
  let waits = 0
  for (let n = 0; !s.over && n < 20000; n++) {
    if (s.ready && !s.flying && !s.done && (waits++ > 90 || !s.blocks.some((b) => Math.hypot(b.vx, b.vy) > 0.6))) {
      waits = 0
      const jars = s.jars.filter((j) => j.whole)
      let best = -1, take = [0.3, PULL]
      for (let a = -0.1; a < 1.3; a += 0.05) for (const p of [80, 66, 52]) {
        const met = look(rules, s, a, p); if (!met) continue
        const worth = (met.jar ? 1.4 : Math.exp(-Math.min(...jars.map((j) => Math.hypot(j.x - met.x, j.y - met.y))) / 90) * Math.min(1, met.force / 16)) + any() * 0.35
        if (worth > best) { best = worth; take = [a, p] }
      }
      const k = any() < 0.05 ? WILD : 1
      shoot(s, ...pull(take[0] + (bell() * OFF * k * Math.PI) / 180, take[1] * (1 + bell() * FORCE * k)))
    }
    step(s, quiet)
  }
  return { won: s.over === 'cleared', left: left(s) }
}
