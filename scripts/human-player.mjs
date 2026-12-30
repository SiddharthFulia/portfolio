// Players for the tests that ask whether a game can be won, with the limits of a
// person: they see everything a quarter of a second late, press at most five keys
// a second, are never exact, now and then far off, and overlook something one time
// in twenty. Beside them somebody who presses keys at random: whoever wins like
// that has not won anything.
//
//   human(seed) and table(…)   for games that go from one decision to the next
//   player(any, who), monkey(…) and fair(…)   for games in which keys are held
//
//   const who = human(seed)
//   who.see(now, picture)     the picture of 250 ms ago; `now` in seconds
//   who.off(few, many)        how far off, this time
//   who.forgets()             true one time in twenty
//   who.press(now)            false while the last key is less than 200 ms ago
//
//   table(play, modes, rounds)   play(cfg, seed, chance) → { won, seconds, more }
//       prints how often it was won, and beside it how far somebody gets who
//       presses keys at random (chance). Ends with 1 if Easy is won in less than
//       80 % of the rounds, Medium not in 30 to 70 %, Hard never, or if chance
//       does nearly as well as the player.
export const LATE = 0.25, APART = 0.2, FORGETS = 1 / 20

export const dice = (seed) => {
  let a = (Math.imul(seed + 1, 0x9E3779B1) ^ 0x5bd1e995) | 0
  return () => {
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1]

export function human(seed) {
  const any = dice(seed), seen = []
  let last = -1
  const bell = () => Math.sqrt(-2 * Math.log(1 - any())) * Math.cos(2 * Math.PI * any())
  return {
    any,
    see(now, picture) {
      seen.push([now, picture])
      while (seen.length > 1 && seen[1][0] <= now - LATE + 1e-9) seen.shift()
      return seen[0][1]
    },
    off: (few, many) => bell() * (any() < FORGETS ? many : few),
    forgets: () => any() < FORGETS,
    press(now) { if (now - last < APART) return false; last = now; return true },
  }
}

const share = (list) => list.filter((r) => r.won).length / list.length * 100
export function table(play, modes, rounds = 200) {
  const won = {}, wrong = []
  for (const [name, cfg] of Object.entries(modes)) {
    const all = Array.from({ length: rounds }, (_, i) => play(cfg, 7 + i * 13)), blind = Array.from({ length: rounds }, (_, i) => play(cfg, 7 + i * 13, true)), wins = all.filter((r) => r.won)
    won[name] = Math.round(share(all))
    if (share(blind) > won[name] / 4 || middle(blind.map((r) => r.more)) >= middle(all.map((r) => r.more))) wrong.push(`${name}: chance does nearly as well`)
    console.log(`${name.padEnd(8)} won ${String(won[name]).padStart(3)} % of ${rounds}   a win takes ${wins.length ? Math.round(middle(wins.map((r) => r.seconds))) : '-'} s, a round lost ${wins.length < rounds ? Math.round(middle(all.filter((r) => !r.won).map((r) => r.seconds))) : '-'} s   gets to ${middle(all.map((r) => r.more))}   by chance: won ${Math.round(share(blind))} %, gets to ${middle(blind.map((r) => r.more))}`)
  }
  if (won.Easy < 80 || won.Medium < 30 || won.Medium > 70 || won.Hard === 0) wrong.push('Easy 80 % or more, Medium 30 to 70 %, Hard more than none')
  if (wrong.length) { console.log(`FAIL: ${wrong.join(' · ')}`); process.exitCode = 1 }
}

// The beginner looks at the next three dangers only and aims a little off, one
// time in ten far off. Somebody with practice is quicker and steadier (DECENT).
//
//   const me = player(any, who)    any: its own dice, not those of the game
//   const seen = me.see(look)      once a step. look() copies what there is to
//                                  see; back comes the copy from 250 ms ago, or
//                                  null in the first moment
//   me.off(5)                      how far off it is when it means a spot
//   me.next(list, near)            the three dangers with the smallest near(o).
//                                  `of` in a copy says which thing it is
//   me.slips()                     one time in twenty: does nothing now
//   me.go(name, steps)             holds a key for so long; a key that is down
//                                  already only gets a new end
//   me.way(less, more, far, speed) one of two keys, for as long as that way takes
//   me.let(name) · me.tap(name)    lets go · a short press
//   me.down                        { name: true } for the keys that are down now
export const BEGINNER = { late: 15, gap: 12, miss: 0.05, off: 1 } // steps of 1/60 s
export const DECENT = { late: 12, gap: 8, miss: 0.01, off: 0.5 }
const bell = (any) => any() + any() + any() + any() - 2 // -2 to 2, mostly near 0

export function player(any, who = BEGINNER) {
  const pictures = [], known = new WeakMap(), until = {}, down = {}
  let now = 0, free = 0
  const me = {
    down, any, late: who.late,
    see(look) {
      now++
      for (const name in until) if (until[name] <= now) me.let(name)
      if (now % 3 === 1) pictures.push([now, look()])
      while (pictures.length > 1 && pictures[1][0] <= now - who.late) pictures.shift()
      return pictures[0][0] <= now - who.late ? pictures[0][1] : null
    },
    off: (far) => bell(any) * far * 1.5 * who.off * (any() < 0.1 ? 4 : 1),
    slips: () => any() < who.miss,
    next(list, near) {
      const there = list.filter((o) => {
        const key = o.of ?? o
        if (!known.has(key)) known.set(key, !me.slips())
        return known.get(key)
      })
      return there.map((o) => [near(o), o]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(([, o]) => o)
    },
    go(name, steps = Infinity) {
      if (!(steps > 0)) { me.let(name); return false }
      if (!down[name]) { if (now < free) return false; free = now + who.gap; down[name] = true }
      until[name] = now + Math.max(2, Math.round(steps + bell(any) * 2.5 * who.off))
      return true
    },
    let(name) { delete until[name]; down[name] = false },
    tap: (name) => me.go(name, 4),
    way(less, more, far, speed, enough = 4) {
      const [to, not] = far < 0 ? [less, more] : [more, less]
      if (down[not]) me.let(not)
      if (Math.abs(far) <= enough) me.let(to)
      else me.go(to, Math.abs(far) / speed)
    },
  }
  return me
}

// Five times a second some key, for some time.
export function monkey(any, names) {
  const until = {}, down = {}
  let now = 0
  return (hands) => {
    if (now % 12 === 0) { const name = names[Math.floor(any() * names.length)]; down[name] = true; until[name] = now + 4 + any() * 40 }
    now++
    for (const name of names) { if (until[name] <= now) down[name] = false; hands[name] = !!down[name] }
  }
}

// A hundred rounds for each player on each level, and what has to hold: a beginner
// wins on Easy, practice pays on Medium, nothing is hopeless, and luck is not enough.
//   play(cfg, seed, who)   who: BEGINNER, DECENT or null for random presses;
//                          gives { won, seconds }
// `level` sets another range for a game where a lost round costs little.
export const FAIR = { Easy: [80, 100], Medium: [30, 70], Hard: [1, 99] }
export function fair(ok, levels, play, { rounds = 100, luck = 10, level = {} } = {}) {
  for (const [mode, [least, most]] of Object.entries({ ...FAIR, ...level })) {
    const [beginner, decent, random] = [BEGINNER, DECENT, null].map((who) => Array.from({ length: rounds }, (_, k) => play(levels[mode], k + 1, who))), of = (all) => Math.round((all.filter((r) => r.won).length / rounds) * 100)
    const won = beginner.filter((r) => r.won), time = (all) => Math.round(middle(all.map((r) => r.seconds)))
    ok(`${mode}: ${{ Easy: 'a beginner wins', Medium: 'a beginner wins some and loses some', Hard: 'it can be won' }[mode]}`, of(beginner) >= least && of(beginner) <= most, `${of(beginner)} of 100, with practice ${of(decent)}; ${won.length ? `a win takes ${time(won)} s, ` : ''}a round lasts ${time(beginner)} s`)
    ok(`${mode}: luck is not enough, practice helps`, of(random) <= luck && of(random) < of(beginner) && of(decent) >= of(beginner) - 5, `${of(random)} of 100 with random presses`)
  }
}
