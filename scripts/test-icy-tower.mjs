// Can Icy Tower be won? Somebody with human limits (human-player.mjs) kicks up
// to the rim. No browser and no build.
//
//   node scripts/test-icy-tower.mjs [rounds]
import { LATE, human, table } from './human-player.mjs'
import { DIFFICULTIES, GOAL, HALF, W, WALL, newRun, step } from '../src/pages/arcade/icy-tower/rules.js'

const LEFT = WALL + HALF, RIGHT = W - WALL - HALF

export function play(cfg, seed, chance) {
  const who = human(seed), s = newRun(cfg, seed), log = []
  const hands = { left: false, right: true, up: true }, did = [] // which way it steered lately
  let now = 0, turnAt = Infinity, to = 1
  const tell = (what) => { if (what === 'end') log.push(`floor ${s.floor}`) }
  // Where the goat is by now: seen a quarter of a second ago, and since then one
  // knows which arrow was held. `more` frames further on with the arrow of now.
  const reckon = (old, more) => {
    let { x, vx } = old
    for (const way of [...did.slice(-Math.round(LATE * 60)), ...Array(more).fill(to)]) {
      vx += (way * 320 - vx) * 8 / 60
      x += vx / 60
      if (x <= LEFT || x >= RIGHT) { const side = x <= LEFT ? -1 : 1; x = side < 0 ? LEFT : RIGHT; vx = -side * cfg.wallKick }
    }
    return { x, vx }
  }
  while (!s.over && s.floor < GOAL && now < 600) {
    const old = who.see(now, { x: s.x, vx: s.vx })
    now += 1 / 60
    // Jump is held all the time. The arrows change just after the kick, because
    // too early means not to reach the wall: a little off each time, now and
    // then far off or a beat too late.
    if (chance) { if (who.press(now)) { to = Math.floor(who.any() * 3) - 1; hands.up = who.any() < 0.5 } } else if (turnAt === Infinity) {
      let n = 0
      while (n < 14 && (to > 0 ? reckon(old, n).x < RIGHT - 6 : reckon(old, n).x > LEFT + 6)) n++
      if (n < 14) turnAt = now + n / 60 + 0.08 + who.off(0.045, 0.12) + (who.forgets() ? 0.25 : 0)
    }
    if (!chance && now >= turnAt && who.press(now)) { to = -to; turnAt = Infinity }
    hands.left = to < 0; hands.right = to > 0
    did.push(to)
    step(s, 1 / 60, hands, tell)
  }
  return { won: s.floor >= GOAL, seconds: now, more: s.floor, log }
}

if (process.argv[1]?.endsWith('test-icy-tower.mjs')) table(play, DIFFICULTIES, Number(process.argv[2]) || 200)
