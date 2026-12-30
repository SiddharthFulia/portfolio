// Can people win the Hand Runner?   node scripts/test-hand-runner-people.mjs [rounds per level]
//
// Nobody here is perfect. Everybody sees what happens 0.25 s late, looks at the
// next three dangers only, moves a little too early or too late and one time in
// twelve by a lot, and now and then overlooks a danger altogether.
//   random   moves without looking, just as often. If this one wins, winning means nothing
//   person   has never played it: overlooks one danger in twenty
//   decent   has played for a while: overlooks one in sixty and is half as shaky
//
// Keys: at most five a second. The hand is slower: arm, camera and model take a
// third of a second together (measured 0.25, on a slow machine 0.35), at most two
// movements a second, one in thirty is not understood and one in sixty is taken for
// another. Twice a minute the hand is gone, for a moment or for seconds; after 1.1 s
// the run waits for it, as in the game.
//
// Whoever finds the game too hard changes the game, not these numbers.
import assert from 'node:assert/strict'
import { clear, goalOf, GRAVITY, goTo, jump, JUMP_V, LANE, LEVELS, metres, newRun, revive, slide, SLIDE_S, step, STEP } from '../src/components/runner/rules.js'

const ROUNDS = Number(process.argv[2]) || 100
const LATE = 0.25, LOOKS_AT = 3
const SKILL = { random: { forgets: 1, shaky: 1 }, person: { forgets: 1 / 20, shaky: 1 }, decent: { forgets: 1 / 60, shaky: 0.5 } }
const BY = {
  keys: { lag: 0, spread: 0, gap: 0.2, missed: 0, wrong: 0, lost: 0 },
  hand: { lag: 0.33, spread: 0.12, gap: 0.5, missed: 1 / 30, wrong: 1 / 60, lost: 2 },
}
const TOP = JUMP_V / GRAVITY    // seconds from the ground to the highest point of a jump

const dice = (a) => () => {
  a |= 0; a = (a + 0x6D2B79F5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export function play({ level, seed, who = 'person', by = 'keys', most = 400, again = false }) {
  const { forgets, shaky } = SKILL[who], arm = BY[by], rand = dice(seed * 7919 + 13), run = newRun(level, { seed, byHand: by === 'hand' })
  const seen = [], due = [], plans = new Map()
  let ready = 0, wish = 1, gone = 0, away = 0, back = 0, pace = 1, won = null, t = 0, into = null
  const off = () => shaky * (rand() + rand() + rand() - 1.5) * (rand() < 1 / 12 ? 0.27 : 0.07)
  const plan = (o) => { if (!plans.has(o)) plans.set(o, { blind: rand() < forgets, aside: rand() < 0.6, early: 0.5 + rand() * 0.8, off: off() }); return plans.get(o) }
  const move = (what, lane) => {
    ready = t + arm.gap
    if (what === 'lane') wish = lane
    if (rand() < arm.missed) return
    if (rand() < arm.wrong) { what = ['lane', 'jump', 'slide'][(rand() * 3) | 0]; lane = (rand() * 3) | 0 }
    due.push([t + arm.lag + (rand() - 0.5) * 2 * arm.spread, what, lane])
  }
  const does = ([, what, lane]) => (what === 'lane' ? goTo(run, lane) : what === 'jump' ? jump(run) : slide(run))

  for (let f = 0; f < most / STEP; f++) {
    t = f * STEP
    seen.push({ way: run.way, speed: run.speed, things: run.things.filter((o) => !o.gone).map((o) => ({ o, z: o.at - run.way })), gold: run.gold.filter((c) => !c.gone).map((c) => ({ lane: c.lane, z: c.at - run.way })) })
    const view = seen.length > LATE / STEP ? seen.shift() : null

    // the hand leaves the picture; after 1.1 s the world glides to a stop until it is back
    if (arm.lost && !gone && rand() < (arm.lost / 60) * STEP) { gone = t; back = t + (rand() < 0.7 ? 0.2 + rand() * 0.8 : 1.6 + rand() * 3); due.length = 0 }
    if (gone && t >= back) { if (away) { if (away === 1) { away = t; clear(run, 1.3) } if (t - away > 1.26) { away = 0; gone = 0 } } else gone = 0; wish = run.lane }
    else if (gone && t - gone > 1.1) away = 1
    pace = away ? Math.max(0, pace - STEP / 0.45) : Math.min(1, pace + STEP / 0.6)

    // a movement that was not understood is seen on the runner, and made again
    if (!due.length && t - ready > LATE - arm.gap + 0.1) wish = run.lane
    if (who === 'random') { if (!gone && t >= ready && rand() < 0.15) { const k = (rand() * 4) | 0; k < 2 ? move('lane', Math.max(0, Math.min(2, wish + (k ? 1 : -1)))) : move(k === 2 ? 'jump' : 'slide') } }
    else if (view && !gone && t >= ready) think(view)
    for (let i = due.length - 1; i >= 0; i--) if (due[i][0] <= t) does(due.splice(i, 1)[0])

    for (const e of step(run, pace)) if (e.type === 'crash') into = e.into
    if (won === null && run.won) won = t
    if (!run.alive) { if (!again || !revive(run)) break; clear(run, 0.8); due.length = 0; wish = run.lane; into = null }
  }
  return { won, seconds: t, metres: metres(run), coins: run.coins, into, run }

  // They know that they are late, and move for it.
  function think({ speed, things, gold }) {
    const until = (z) => z / speed - LATE - arm.lag
    const ahead = things.filter(({ o, z }) => z + o.reach > 0.4), next3 = ahead.slice(0, LOOKS_AT)
    const next = next3.find(({ o, z }) => o.lane === wish && until(z - o.reach) < 1.6 && !plan(o).blind)
    // nobody moves into what is beside them, and through the middle only while there is time
    const shut = (lane, to) => next3.some(({ o, z }) => !plan(o).blind && ((o.lane === lane && z - o.reach < to) || (Math.abs(lane - wish) > 1 && o.lane === 1 && until(z - o.reach) < 0.3)))
    if (next) {
      const p = plan(next.o), left = until(next.z - next.o.reach)
      const free = [0, 1, 2].filter((l) => l !== wish && !shut(l, next.z + 2.5)).sort((a, b) => Math.abs(a - wish) - Math.abs(b - wish))
      if ((p.aside || next.o.kind === 'wall') && free.length) { if (left < p.early) move('lane', free[free.length > 1 && Math.abs(free[1] - wish) === Math.abs(free[0] - wish) && rand() < 0.5 ? 1 : 0]); return }
      if (next.o.kind === 'wall') return
      const high = next.o.kind === 'high'
      if (until(next.z) <= (high ? SLIDE_S / 2 : TOP) + p.off) move(high ? 'slide' : 'jump')
      return
    }
    const coin = gold.find((c) => c.z > 1 && c.z < 14)
    if (!coin || coin.lane === wish || rand() > 0.05) return
    const to = wish + Math.sign(coin.lane - wish)
    if (!next3.some(({ o, z }) => o.lane === to && until(z - o.reach) < 0.9)) move('lane', to)
  }
}

const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1]
if (process.argv[1]?.endsWith('test-hand-runner-people.mjs')) {
  // of a hundred beginners so many have to win, and not more
  const WANTED = { easy: [80, 100], medium: [30, 70], hard: [1, 60], classic: [1, 100] }
  const wrong = []
  console.log(`${ROUNDS} rounds each: won, in brackets with going on once, and how long a middle round lasts`)
  for (const level in LEVELS) for (const by in BY) {
    const line = []
    for (const who in SKILL) {
      const one = [], two = []
      for (let seed = 1; seed <= ROUNDS; seed++) { one.push(play({ level, seed, who, by })); two.push(play({ level, seed, who, by, again: true })) }
      const of = (list) => Math.round((100 * list.filter((r) => r.won !== null).length) / ROUNDS), won = of(one), long = middle(one.map((r) => r.seconds))
      line.push(`${who} ${String(won).padStart(3)} % (${of(two)}), ${Math.round(long)} s`)
      const [least, most] = WANTED[level]
      if (who === 'person' && (won < least || won > most)) wrong.push(`${level} by ${by}: ${won} % win, wanted ${least} to ${most}`)
      if (who === 'person' && level === 'easy' && long < 120) wrong.push(`easy by ${by}: a middle round lasts ${Math.round(long)} s`)
      if (who === 'random' && won > 5) wrong.push(`${level} by ${by}: ${won} % win without looking`)
    }
    console.log(`${LEVELS[level].label.padEnd(8)}${by}, goal ${goalOf(level).toLocaleString('en')} m   ${line.join('   ')}`)
  }
  assert.deepEqual(wrong, [])
  console.log('all good')
}
