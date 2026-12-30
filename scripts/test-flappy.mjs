// Can Flappy be won? Somebody with human limits (human-player.mjs) flies
// through the night until the day breaks. No browser and no build.
//
//   node scripts/test-flappy.mjs [rounds]
import { human, table } from './human-player.mjs'
import { BIRD, DIFFICULTIES, GATE_W, GOAL, flap, newRun, step } from '../src/pages/arcade/flappy/rules.js'

const FAST = 1 / 60

export function play(cfg, seed) {
  const who = human(seed), s = newRun(cfg, seed), log = [], beats = []
  let now = 0, gate = null, off = 0, blind = false
  const tell = (what, why, g) => { if (what === 'end') log.push(why === 'gate' ? (s.y < (g.top + g.low) / 2 ? 'upper lantern' : 'lower lantern') : why) }
  // How high the bird is by now, and a little later: seen a quarter of a second
  // ago, and since then one knows when one beat the wings.
  const reckon = (old, more) => {
    let { y, vy, at } = old
    for (; at < now + more - 1e-9; at += FAST) {
      if (beats.some((b) => b > at - 1e-9 && b < at + FAST - 1e-9)) vy = cfg.flap
      vy += cfg.gravity * FAST
      y += vy * FAST
    }
    return y
  }
  while (!s.over && s.score < GOAL && now < 600) {
    const old = who.see(now, { y: s.y, vy: s.vy, at: now })
    // The next pair, and how well one judges it; now and then it is noticed only at half the distance.
    const next = s.gates.find((g) => g.at - s.far + GATE_W > BIRD.x - BIRD.r)
    if (next !== gate) { gate = next; off = who.off(6, 20); blind = who.forgets() }
    const near = gate && gate.at - s.far - BIRD.x < (blind ? 165 : 330)
    // One beats whenever the bird would sink below a line in the lower half of the gap.
    const lift = cfg.flap * cfg.flap / (2 * cfg.gravity), line = near ? Math.min(gate.low - BIRD.r - 12, (gate.top + gate.low) / 2 + lift / 2) : 300
    if (now > 0.1 && reckon(old, 0.05) + off > line && who.press(now)) { beats.push(now); flap(s); if (beats.length > 9) beats.shift(); off += who.off(2, 6) }
    now += FAST
    step(s, FAST, 0, tell)
  }
  return { won: s.score >= GOAL, seconds: now, more: s.score, log }
}

if (process.argv[1]?.endsWith('test-flappy.mjs')) {
  const won = table(play, DIFFICULTIES, Number(process.argv[2]) || 200)
  if (won.Easy < 80 || won.Medium < 30 || won.Medium > 70 || !won.Hard) { console.log('FAIL: Easy 80 % or more, Medium 30 to 70 %, Hard more than none'); process.exit(1) }
}
