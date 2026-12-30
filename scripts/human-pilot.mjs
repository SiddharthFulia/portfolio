// A person at Bullet Hell, not a machine: sees the paper late, presses at most
// so many keys a second, looks at the next few dangers only, misjudges where
// they are, and now and then forgets to react at all.
//
//   const flight = fly(rules, cfg, dice(seed), PERSON)
//   → { won, wave, minutes, lives, splashes, score }
export const PERSON = { late: 15, every: 12, sees: 3, off: 5, wild: 30, forgets: 0.05 }   // 250 ms, five keys a second
export const BEGINNER = { late: 24, every: 20, sees: 2, off: 8, wild: 40, forgets: 0.1 }  // 400 ms, three keys a second
export const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647

const WAYS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]

export function fly({ BEAM_W, FAST, H, MOST, W, newRun, splash, step }, cfg, any, who, tell = () => {}, most = 60 * 60 * 12) {
  const s = newRun(cfg), hands = { left: 0, right: 0, up: 0, down: 0, focus: false, to: null, drag: null }, seen = [], say = (what, ...more) => tell(s, what, ...more)
  const bell = () => (any() + any() + any() + any() - 2) * 1.7, clampX = (x) => Math.max(12, Math.min(W - 12, x)), clampY = (y) => Math.max(20, Math.min(H - 20, y))
  const look = () => { // what is on the paper now, seen a little beside where it is
    const wide = any() < 0.05 ? who.wild : who.off, drops = []
    for (let i = 0; i < MOST; i++) if (s.live[i] && Math.hypot(s.x[i] - s.px, s.y[i] - s.py) < 260) drops.push([s.x[i] + bell() * wide, s.y[i] + bell() * wide, s.vx[i], s.vy[i], s.r[i]])
    return { px: s.px, py: s.py, boss: s.boss.x, alive: s.boss.alive, rain: s.rain && [s.rain.x, s.rain.y], lane: s.beam.on || s.beam.soon ? s.beam.x : null, drops }
  }
  const decide = (v) => {
    if (any() < who.forgets) return
    const dx = hands.right - hands.left, dy = hands.down - hands.up, k = (dx && dy ? Math.SQRT1_2 : 1) * FAST
    const x0 = clampX(v.px + dx * k * who.late), y0 = clampY(v.py + dy * k * who.late) // by now the plane is here
    const near = (d, x, y, t) => Math.hypot(d[0] + d[2] * t - x, d[1] + d[3] * t - y)
    const dangers = v.drops.map((d) => { let least = Infinity, when = 0; for (let t = who.late; t < who.late + 60; t += 5) { const q = near(d, x0, y0, t); if (q < least) { least = q; when = t } } return { d, least, when } }).filter((q) => q.least < 60).sort((a, b) => a.when - b.when).slice(0, who.sees)
    let best = -Infinity, way = WAYS[0]
    for (const [wx, wy] of WAYS) {
      const m = (wx && wy ? Math.SQRT1_2 : 1) * FAST
      let worth = 0
      for (const { d } of dangers) for (let t = 0; t <= 45; t += 5) { const go = Math.min(t, who.every + 4), q = near(d, clampX(x0 + wx * m * go), clampY(y0 + wy * m * go), who.late + t) - d[4]; if (q < 34) worth -= ((34 - q) / 34) ** 2 * 10 }
      const x = clampX(x0 + wx * m * who.every), y = clampY(y0 + wy * m * who.every)
      if (v.lane !== null) { const q = Math.abs(x - v.lane); if (q < BEAM_W / 2 + 55) worth -= 30 - q * 0.3 } // nobody hugs a marked lane
      const [tx, ty] = v.rain && v.rain[1] > 60 ? [v.rain[0], Math.max(v.rain[1] + 40, 420)] : [v.alive ? v.boss : W / 2, H - 130]
      worth -= Math.abs(x - tx) * 0.02 + Math.abs(y - ty) * 0.012
      if (worth > best) { best = worth; way = [wx, wy] }
    }
    // In a tight spot the water, if the hand thinks of it. On the last planes it does so sooner.
    if (s.bombs > 0 && dangers.filter((q) => q.least < 16 && q.when < who.late + 25).length > (s.lives > 2) && any() < 0.5) { splash(s, say); return }
    const want = { left: +(way[0] < 0), right: +(way[0] > 0), up: +(way[1] < 0), down: +(way[1] > 0) }
    let pressed = 0
    for (const key in want) if (!want[key]) hands[key] = 0; else if (!hands[key] && !pressed) { hands[key] = 1; pressed = 1 } // one new key at a time
  }
  let n = 0
  for (; !s.over && !s.won && n < most; n++) {
    if (n % who.every === 0) seen.push([n + who.late, look()])
    if (seen[0]?.[0] === n) decide(seen.shift()[1])
    step(s, hands, say, any)
  }
  return { won: s.won, wave: s.wave, minutes: n / 3600, lives: s.lives, splashes: s.bombs, score: s.score }
}
