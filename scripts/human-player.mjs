// Players for the tests that ask whether a game can be won: one like a person,
// and one who only hits the keys. The beginner
//   - sees everything a quarter of a second late, and guesses how things go on
//   - presses at most five keys a second, and lets go a little early or late
//   - looks at the next three dangers only, and one in twenty it never notices
//   - aims a little off, one time in ten far off
// Somebody with practice is quicker and steadier (DECENT).
//
//   const me = human(any, who)     any: its own dice, not those of the game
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

export const dice = (seed) => () => (seed = (seed * 48271) % 2147483647) / 2147483647
export const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1]
const bell = (any) => any() + any() + any() + any() - 2 // -2 to 2, mostly near 0

export function human(any, who = BEGINNER) {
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

// Five times a second some key, for some time. Whoever wins like this has not won anything.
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
