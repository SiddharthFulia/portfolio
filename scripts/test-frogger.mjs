// Can Frogger be won? Somebody with human limits (human-player.mjs) tries to
// bring five frogs home. No browser and no build.
//
//   node scripts/test-frogger.mjs [rounds]
import { human, table } from './human-player.mjs'
import { CELL, DIFFICULTIES, HOMES, W, WAY, depth, hop, newRun, step } from '../src/pages/arcade/frogger/rules.js'

const homeAt = (c) => c * CELL + CELL / 2

export function play(cfg, seed) {
  const who = human(seed), s = newRun(cfg, who.any)
  let now = 0, since = 0, last = 'none', log = [], judge = null
  const tell = (what, why) => { if (what === 'lost') log.push(`${why} in row ${Math.floor(s.y / CELL)} ${s.air > 0 ? 'after ' + last : 'standing'}`); if (what === 'next' || what === 'home') since = now }
  // What is on the screen, and how it moves.
  const picture = () => ({ lanes: s.lanes.map((l) => ({ row: l.row, kind: l.kind, v: l.dir * l.speed, items: l.items.map((it) => ({ x: it.x, w: it.w, phase: it.phase })) })) })

  for (let i = 0; !s.over && s.saved < HOMES.length && now < 900; i++) {
    const old = who.see(now, picture())
    now += 1 / 60
    // Looks twelve times a second, and takes a moment to find the new frog.
    if (i % 5 === 0 && s.air <= 0 && s.down <= 0 && now - since > 0.6) {
      // How well one judges it holds for this hop, and is looked at anew after a second.
      if (!judge || now > judge.until) judge = { off: who.off(5, 22), blind: who.forgets(), until: now + 1 }
      const dir = choose(s, old, who, judge)
      if (dir && who.press(now)) { last = dir; judge = null; hop(s, dir, tell) }
    }
    step(s, 1, tell)
  }
  return { won: s.saved >= HOMES.length, seconds: now, more: s.saved, log }
}

function choose(s, old, who, { off, blind }) {
  const row = Math.floor(s.y / CELL), late = 15 // frames the picture is old
  // Would the frog be well there, as far as one can judge? From one moment to another, in frames ahead.
  const fine = ([dx, dy], to = 26, from = 0) => {
    const r = row + dy, x = s.x + dx * CELL, lane = old.lanes.find((l) => l.row === r)
    if (x < CELL / 2 + 4 || x > W - CELL / 2 - 4) return false
    if (r === 1) return HOMES.some((c, i) => !s.homes[i] && Math.abs(x + off * 0.6 - homeAt(c)) < 12)
    if (!lane) return r > 1 && r < 15
    // Of what goes along there one watches the nearest three.
    const near = lane.items.map((it) => ({ ...it, at: it.x + lane.v * late })).sort((a, b) => Math.abs(a.at + a.w / 2 - x) - Math.abs(b.at + b.w / 2 - x)).slice(0, 3)
    if (lane.kind === 'log') return near.some((it) => x + off > it.at + lane.v * 8 + 6 && x + off < it.at + lane.v * 8 + it.w - 6)
    if (lane.kind === 'carp') return near.some((it) => [0, 1, 2].some((i) => Math.abs(x + off - it.at - lane.v * 8 - i * CELL - CELL / 2) < 15 && [0, 0.9, 1.8].every((a) => depth({ phase: it.phase + 0.9 + a }, i) > -0.6)))
    if (blind) return true
    return !near.some((it) => [from, (from + to) / 2, to].some((t) => x + off > it.at + lane.v * t - 12 && x + off < it.at + lane.v * t + it.w + 12))
  }
  // The raft before the arches drifts to the left: only an arch over there can still be reached.
  const free = HOMES.filter((c, i) => !s.homes[i]).map(homeAt), ahead = (x) => free.some((h) => h < x + 16)
  if (row === 3 ? ahead(s.x) && fine(WAY.up) : fine(WAY.up)) return 'up'
  // Too short to stand there, but long enough to run on over the next lane.
  if (row > 8 && row < 14 && fine(WAY.up, 14) && fine([0, -2], 38, 12)) return 'up'
  if (row >= 8 && row <= 12) { // on the road: only away if something comes
    if (fine([0, 0], 30)) return null
    return fine(WAY.down) ? 'down' : fine(WAY.left) ? 'left' : fine(WAY.right) ? 'right' : null
  }
  if (row >= 2 && row <= 6) {
    const lane = old.lanes.find((l) => l.row === row)
    if (row === 2 && !ahead(s.x)) return fine(WAY.down) ? 'down' : fine(WAY.right) ? 'right' : null
    if (s.x < 90 && lane.v < 0 && row > 2) return fine(WAY.right) ? 'right' : fine(WAY.down) ? 'down' : null
    if (s.x > W - 90 && lane.v > 0) return fine(WAY.left) ? 'left' : fine(WAY.down) ? 'down' : null
    // On a fish that is about to dive: anywhere else, also back.
    if (lane.kind === 'carp' && !fine([0, 0])) return fine(WAY.left) ? 'left' : fine(WAY.right) ? 'right' : fine(WAY.down) ? 'down' : null
  }
  return null
}

if (process.argv[1]?.endsWith('test-frogger.mjs')) {
  const won = table(play, DIFFICULTIES, Number(process.argv[2]) || 200)
  if (won.Easy < 80 || won.Medium < 30 || won.Medium > 70 || !won.Hard) { console.log('FAIL: Easy 80 % or more, Medium 30 to 70 %, Hard more than none'); process.exit(1) }
}
