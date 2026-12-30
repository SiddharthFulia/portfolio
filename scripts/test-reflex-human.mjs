// Can a person win the reflex games? A player with a person's faults plays every
// level many times: sees things about 250 ms late, presses at most five times a
// second, looks at three things at once, sometimes aims beside and forgets one
// thing in twenty. Easy has to be won in 80 % of the rounds or more, Medium in
// 30 to 70 %, Hard sometimes.
//
//   node scripts/test-reflex-human.mjs            every game
//   node scripts/test-reflex-human.mjs whack      one of them

const LATE = 250, FORGETS = 0.05, BETWEEN = 200, ROUNDS = 300
const WANTED = { Easy: [80, 100], Medium: [30, 70], Hard: [1, 100] }

const chance = (a) => () => {
  a = (a + 0x6D2B79F5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const GAMES = {
  // Goes for the nearest of the three octopuses it has seen first.
  async whack() {
    const { DIFFICULTIES, newRound, pass, strike } = await import('../src/pages/arcade/whack/rules.js')
    return Object.entries(DIFFICULTIES).map(([level, cfg]) => [level, (seed) => {
      const me = chance(seed + 777)
      let seen = [], hand = [2, 1], pressed = 0, aim = null
      const run = newRound(cfg, (what, d) => { if (what === 'up' && me() > FORGETS) seen.push({ i: d.i, one: d.one, at: run.t + LATE }) }, chance(seed))
      const place = (i) => (run.wide ? [i % 5, Math.floor(i / 5)] : [i % 3 + 1, Math.floor(i / 3)])
      while (!run.over) {
        pass(run, 10)
        if (aim && run.t >= aim.at) {
          const there = run.holes.indexOf(aim.one), beside = me() < 0.04, i = there < 0 ? aim.i : there
          strike(run, beside ? (i + 1) % (run.wide ? 25 : 9) : i)
          hand = place(aim.i)
          pressed = run.t
          aim = null
        }
        if (aim) continue
        seen = seen.filter((l) => run.t < l.one.until + LATE)
        const next = seen.filter((l) => l.at <= run.t).slice(0, 3).map((l) => ({ ...l, far: Math.hypot(place(l.i)[0] - hand[0], place(l.i)[1] - hand[1]) })).sort((a, b) => a.far - b.far)[0]
        if (!next) continue
        seen = seen.filter((l) => l.one !== next.one)
        aim = { ...next, at: Math.max(pressed + BETWEEN, run.t + 170 + 120 * Math.log2(1 + next.far) + me() * 90) }
      }
      return { won: run.won, got: run.hits, of: run.goal }
    }])
  },
  // Seven notes stay in anybody's head. With each one more it gets likelier that one is mixed up.
  async simon() {
    const { DIFFICULTIES, grow, newGame, press } = await import('../src/pages/arcade/simon/rules.js')
    return Object.entries(DIFFICULTIES).map(([level, cfg]) => [level, (seed) => {
      const me = chance(seed + 777), game = newGame(cfg, cfg.padCount, chance(seed))
      let got = ''
      while (got !== 'wrong' && got !== 'whole') {
        const n = game.notes.length, slips = me() < FORGETS * Math.max(1, n - 6), where = slips ? Math.floor(me() * n) : -1
        for (let i = 0; i < n; i++) if ((got = press(game, i === where ? (game.notes[i] + 1) % game.count : game.notes[i])) !== 'right') break
        if (got === 'round') grow(game)
      }
      return { won: game.won, got: game.notes.length, of: game.goal }
    }])
  },
  // Presses about 275 ms after the burst, now and then without thinking before it.
  // Six colours to choose from take almost half a second more, and the word misleads.
  async reaction() {
    const { DIFFICULTIES, MODES, answer, arm, early, hit, limitOf, newRun, result } = await import('../src/pages/arcade/reaction/rules.js')
    return Object.entries(DIFFICULTIES).flatMap(([level, cfg]) => Object.keys(MODES).map((mode) => [`${level} ${MODES[mode]}`, (seed) => {
      const me = chance(seed + 777), run = newRun(mode, cfg, chance(seed)), about = () => (me() + me() + me() + me() - 2) * 1.73
      const time = () => Math.max(170, LATE + 25 + 34 * about() + (me() < FORGETS ? 120 : 0)), choose = () => time() + 430 + 110 * about() + (me() < FORGETS ? 400 : 0)
      for (let done = false; !done;) {
        arm(run)
        if (mode === 'stroop') {
          const misled = me() < FORGETS * 0.6, got = answer(run, misled ? run.word.name : run.ink.name, choose())
          if (got === 'wrong') return { won: false, got: 9999, of: limitOf(mode, cfg) }
          done = got === 'done'
        } else {
          if (me() < 0.04 && !early(run)) return { won: false, got: 9999, of: limitOf(mode, cfg) }
          done = hit(run, time())
        }
      }
      return { won: result(run) < limitOf(mode, cfg), got: result(run), of: limitOf(mode, cfg) }
    }]))
  },
  // Knows the beat, so nothing is late, but every hit is off by some hundredths of a
  // second. What comes quicker than five drums a second is let go.
  async 'rhythm-tap'() {
    const { DIFFICULTIES, TRACKS, fitTrack, hitsOf, newRun, pass, tap } = await import('../src/pages/arcade/rhythm/rules.js')
    return Object.entries(DIFFICULTIES).flatMap(([level, cfg]) => TRACKS.map((song) => [`${level} ${song.name}`, (seed) => {
      const me = chance(seed + 777), track = fitTrack(song, cfg), run = newRun(track, cfg), presses = []
      let free = 0, was = -99
      for (const n of run.notes) {
        const want = n.t + 8 + 42 * (me() + me() + me() + me() - 2) * 1.73
        if (me() < FORGETS || free - n.t > cfg.hitTolerance * 0.8) continue
        const at = Math.max(want, free)
        presses.push([at, me() < 0.02 ? (n.lane + 1) % cfg.laneCount : n.lane])
        free = (at - was < 40 ? free : at) + BETWEEN
        was = at
      }
      for (const [at, lane] of presses.sort((a, b) => a[0] - b[0])) { pass(run, at); tap(run, lane, at) }
      pass(run, Infinity)
      return { won: hitsOf(run) >= run.goal, got: hitsOf(run), of: `${run.goal} of ${run.notes.length}` }
    }]))
  },
}

let bad = 0
for (const [game, make] of Object.entries(GAMES)) {
  if (process.argv[2] && process.argv[2] !== game) continue
  for (const [level, play] of await make()) {
    const runs = Array.from({ length: ROUNDS }, (_, i) => play(i + 1)), won = (runs.filter((r) => r.won).length / ROUNDS) * 100
    const got = runs.map((r) => r.got).sort((a, b) => a - b), [low, high] = WANTED[level.split(' ')[0]], ok = won >= low && won <= high
    if (!ok) bad++
    console.log(`${ok ? 'ok ' : 'BAD'} ${game.padEnd(11)} ${level.padEnd(20)} won ${won.toFixed(0).padStart(3)} %   a middle round ${Math.round(got[ROUNDS / 2])}, the goal ${runs[0].of}`)
  }
}
process.exitCode = bad ? 1 : 0
