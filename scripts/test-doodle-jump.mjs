// Can Doodle Jump be won? Somebody with human limits (human-player.mjs) steers
// the radish up to the stars. No browser and no build.
//
//   node scripts/test-doodle-jump.mjs [rounds]
import { human, table } from './human-player.mjs'
import { DIFFICULTIES, GOAL, H, LEAF_W, W, newRun, step } from '../src/pages/arcade/doodle-jump/rules.js'

const SPEED = 280, FAST = 1 / 60

export function play(cfg, seed) {
  const who = human(seed), s = newRun(cfg, seed), log = []
  let now = 0, steer = 0, plan = null, judge = null
  let stood = null
  const tell = (what, why) => { if (what === 'end') log.push(why); if (what === 'land') stood = why }
  while (!s.over && s.score < GOAL && now < 900) {
    // Heights count from the ground here, so that an old picture still fits.
    const old = who.see(now, { up: s.up, y: s.y, vy: s.vy, leaves: s.leaves, bugs: s.bugs.map((m) => ({ x: m.x, y: m.y - s.up, dir: m.dir })) })
    now += FAST
    if (!judge || now > judge.until) judge = { off: who.off(7, 30), blind: who.forgets(), until: now + 0.8 }
    if (Math.round(now * 60) % 4 === 0) {
      const way = aim(s, old, judge)
      if (way !== steer && who.press(now)) steer = way
    }
    step(s, FAST, steer, tell)
  }
  return { won: s.score >= GOAL, seconds: now, more: s.score, log }

  function aim(s, old, { off, blind }) {
    const { gravity } = cfg
    // A high leaf, but one that is reached with time to spare, and without a beetle on it.
    const peak = s.vy < 0 ? s.y - s.vy * s.vy / (2 * gravity) : s.y
    const reach = (l) => { // seconds until the feet are at its height, falling
      const deep = l.y - peak
      return deep < 14 ? null : (s.vy < 0 ? -s.vy / gravity : 0) + Math.sqrt(2 * deep / gravity)
    }
    const bugs = blind ? [] : old.bugs.map((m) => ({ x: m.x + m.dir * 40 * 0.25, y: m.y + s.up })).filter((m) => m.y > -40 && m.y < H).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y)).slice(0, 2)
    let best = null, most = -1e9
    for (const l of s.leaves) {
      if (!l.alive || l.type === 'breakable' || l.y < 0 || l.y > H - 6) continue
      const t = reach(l)
      if (t === null) continue
      const mid = l.x + LEAF_W / 2 + (l.dx || 0) * Math.min(t, 0.6)
      let far = mid - s.x
      if (Math.abs(far) > W / 2 + 20) far -= Math.sign(far) * (W + 40) // out on one side, in on the other
      const spare = t - Math.abs(far) / SPEED
      if (spare < 0.04) continue
      const bad = bugs.some((m) => Math.abs(m.x - mid) < 48 && m.y < l.y + 8 && l.y - m.y < 90)
      const v = -l.y - Math.abs(far) * 0.1 - (bad ? 260 : 0) - Math.max(0, 0.2 - spare) * 900 + (l === plan && l !== stood ? 45 : 0) - (l === stood ? 60 : 0) + (l.type === 'spring' ? 60 : 0)
      if (v > most) { most = v; best = [l, far] }
    }
    plan = best?.[0] ?? null
    let far = best ? best[1] + off : 0
    // A beetle in the way, on the way up from further off: around it first.
    const near = bugs.find((m) => m.y > s.y - (s.vy < -120 ? 230 : 95) && m.y < s.y + 95 && Math.abs(m.x - s.x) < 52 && !(s.vy > 0 && s.y < m.y - 24))
    if (near) far = near.x > s.x ? -60 : 60
    return far > 14 ? 1 : far < -14 ? -1 : 0
  }
}

if (process.argv[1]?.endsWith('test-doodle-jump.mjs')) {
  const won = table(play, DIFFICULTIES, Number(process.argv[2]) || 200)
  if (won.Easy < 80 || won.Medium < 30 || won.Medium > 70 || !won.Hard) { console.log('FAIL: Easy 80 % or more, Medium 30 to 70 %, Hard more than none'); process.exit(1) }
}
