// A person at Rope Cutter: has found out what to cut in which order, and does it
// by eye, a little too early or too late. findPlan() looks for the plan that
// forgives most, play() lets the person carry it out.
//
//   const plan = findPlan(rules, level, cfg, dice(seed))    [[what, steps after the last one, link], …] or null
//   play(rules, level, cfg, plan, dice(seed))               true when the bulb lands in the pot
export const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647
const OFF = 5, WILD = 4 // steps, about 80 ms; one time in twenty it is four times as much
const quiet = () => {}

export function play({ newLevel, pop, snip, step }, i, cfg, plan, any, off = OFF) {
  const s = newLevel(i, cfg), bell = () => (any() + any() + any() + any() - 2) * 1.7
  let next = 0, wait = 0
  const due = () => { if (next < plan.length) wait = Math.max(1, Math.round(plan[next][1] + bell() * off * (any() < 0.05 ? WILD : 1))) }
  due()
  for (let n = 0; !s.over && !s.caught && n < 3000; n++) {
    if (next < plan.length && --wait <= 0) {
      const [what, , at] = plan[next++]
      if (what < s.twines.length) { const mine = s.links.filter((l) => l.twine === what); snip(mine[Math.max(0, Math.min(mine.length - 1, Math.round(at * (mine.length - 1) + (off ? bell() : 0))))], quiet) } else { const b = s.bubbles[what - s.twines.length]; if (b.whole) pop(s, b.x, b.y, quiet) }
      due()
    }
    step(s, quiet)
  }
  return s.caught
}

export function findPlan(rules, i, cfg, any, tries = 600) {
  const level = rules.LEVELS[i], twines = level.twines.map((_, r) => r), bubbles = level.bubbles.map((_, r) => twines.length + r)
  let best = null, most = 0
  for (let g = 0; g < tries && most < 24; g++) {
    // Every twine once, in some order; perhaps a bubble or two in between.
    const order = [...twines].sort(() => any() - 0.5)
    for (const b of bubbles) if (any() < 0.45) order.splice(Math.floor(any() * (order.length + 1)), 0, b)
    const plan = order.map((what, k) => [what, k ? 4 + Math.floor(any() ** 2 * 240) : any() < 0.6 ? 420 : 20 + Math.floor(any() * 160), 0.2 + any() * 0.7])
    if (!play(rules, i, cfg, plan, any, 0)) continue
    let good = 0; for (let k = 0; k < 24; k++) good += play(rules, i, cfg, plan, any)
    if (good > most) { most = good; best = plan }
  }
  return best
}
