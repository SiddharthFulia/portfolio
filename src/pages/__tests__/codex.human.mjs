// Somebody who plays the way people do. The tests of the runners let them run:
// whether a game can be won is decided by this player, never by a perfect one.
//
//   sees everything 250 ms late · presses at most five keys a second · looks at
//   the next three dangers only · presses a little too early or too late, and one
//   time in twelve by a lot · overlooks one danger in twenty altogether
//
// Whoever finds a game too hard changes the game, not these numbers.
//
// `who` is 'person', or 'decent' for somebody who has played for a while, or
// 'random' for one who only hits the keys, just as fast. If that one wins as
// well, winning means nothing.
import * as subway from '../arcade/subway-runner/engine.js'
import * as temple from '../arcade/temple-runner/run.js'

export const LATE = 0.25, KEY_GAP = 0.2, LOOKS_AT = 3
const SKILL = { person: { forgets: 1 / 20, shaky: 1 }, decent: { forgets: 1 / 60, shaky: 0.5 }, random: {} }
const STEP = 1 / 60, RISE = 0.131, FALL = 0.612 // of a jump: high enough from here to there, in seconds

const dice = (a) => () => {
  a |= 0; a = (a + 0x6D2B79F5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

function person(seed, who) {
  const { forgets, shaky } = SKILL[who], rand = dice(seed * 7919 + 13), past = [], plans = new Map()
  let pressed = -1
  const off = () => shaky * (rand() + rand() + rand() - 1.5) * (rand() < 1 / 12 ? 0.27 : 0.07) // seconds
  const blind = () => rand() < forgets
  return {
    rand, off, blind,
    see(now) { past.push(now); return past.length > LATE / STEP ? past.shift() : null },
    may: (t) => t - pressed >= KEY_GAP,
    did(t) { pressed = t },
    // What they mean to do about a danger, made up once when they notice it.
    plan(of) {
      if (!plans.has(of)) plans.set(of, { blind: blind(), aside: rand() < 0.6, early: 0.5 + rand() * 0.8, off: off() })
      return plans.get(of)
    },
  }
}

// Lanes, things in the way and gold: what both runners have in common.
function dodge(me, t, lane, view, pace, duck, does) {
  const ahead = view.dangers.filter((o) => o.z > 0.4).sort((a, b) => a.z - b.z).slice(0, LOOKS_AT)
  const until = (z) => z / pace - LATE // they know they are late, and press for it
  const next = ahead.find((o) => o.lane === lane && until(o.z - 0.6) < 1.4 && !me.plan(o.of).blind)
  if (next) {
    const plan = me.plan(next.of), left = until(next.z - 0.6)
    const free = [lane - 1, lane + 1].filter((l) => l >= 0 && l <= 2 && !ahead.some((o) => o.lane === l && !me.plan(o.of).blind && o.z < next.z + 2.5))
    if (plan.aside && free.length && left > 0.05) { if (left < plan.early) does.change(free[free.length > 1 && me.rand() < 0.5 ? 1 : 0] - lane); return }
    const best = duck(next) ? (0.6 - 1.2 / pace) / 2 : (RISE + FALL - 1.2 / pace) / 2
    if (left <= best + plan.off) (duck(next) ? does.slide : does.jump)()
    return
  }
  const gold = view.gold.filter((c) => c.z > 1 && c.z < 14).sort((a, b) => a.z - b.z)[0]
  if (!gold || gold.lane === lane || me.rand() > 0.05) return
  const by = Math.sign(gold.lane - lane)
  if (!ahead.some((o) => o.lane === lane + by && until(o.z) < 0.9)) does.change(by)
}

// Three and a half keys a second on average, never more than five.
function hit(me, t, keys) { if (me.may(t) && me.rand() < 0.15) { keys[(me.rand() * keys.length) | 0](); me.did(t) } }

const look = (list) => list.map((of) => ({ of, lane: of.lane, z: of.z, type: of.type }))

// → { s, seconds, won: at which second }
export function runSubway(seed, cfg, { most = 600, who = 'person' } = {}) {
  const s = subway.newRun(seed), me = person(seed, who)
  let won = null, f = 0
  for (; f < most / STEP && s.alive; f++) {
    const t = f * STEP, view = me.see({ dangers: look(s.obstacles), gold: look([...s.pickups, ...s.coins]) })
    if (who === 'random') hit(me, t, [() => subway.changeLane(s, -1), () => subway.changeLane(s, 1), () => subway.jump(s), () => subway.slide(s)])
    else if (view && me.may(t)) {
      const press = (done) => { if (done) me.did(t) }
      dodge(me, t, s.lane, view, subway.pace(s) * subway.AHEAD, (o) => o.type === 'high', { change: (by) => press(subway.changeLane(s, by)), jump: () => press(subway.jump(s)), slide: () => press(subway.slide(s)) })
    }
    for (const e of subway.step(s, STEP, cfg)) if (e.type === 'won') won = t
  }
  return { s, seconds: f * STEP, won }
}

export function runTemple(seed, cfg, { most = 600, who = 'person', bonus = 0 } = {}) {
  const s = temple.newRun(seed, bonus), me = person(seed, who)
  const helped = { taken: 0, held: 0, both: 0 } // power-ups, what a shield has held off, seconds with both kinds
  let won = null, f = 0, corner = null
  for (; f < most / STEP && s.alive; f++) {
    const t = f * STEP, view = me.see({ dangers: look(s.obstacles), gold: look([...s.charms, ...s.gems, ...s.coins]), turn: s.turnDir ? s.turnCount + 1 : 0, dir: s.turnDir, turnIn: s.turnIn })
    if (who === 'random') hit(me, t, [() => temple.steer(s, -1), () => temple.steer(s, 1), () => temple.jump(s), () => temple.slide(s)])
    else if (view && me.may(t)) {
      if (view.turn && corner?.n !== view.turn) corner = { n: view.turn, blind: me.blind(), wait: Math.abs(me.off()) }
      const lit = view.turn > s.turnCount && view.turnIn < temple.TURN_Z
      if (lit && !corner.blind) {
        corner.since ??= t
        if (t - corner.since >= corner.wait) { temple.steer(s, view.dir); me.did(t) }
      } else dodge(me, t, s.lane, view, Math.max(1, s.pace), (o) => o.type === 'vine', { change: (by) => { temple.steer(s, by); me.did(t) }, jump: () => { temple.jump(s); me.did(t) }, slide: () => { temple.slide(s); me.did(t) } })
    }
    temple.step(s, STEP, cfg)
    if (s.powers.magnet && s.powers.shield) helped.both += STEP
    for (const e of s.events.splice(0)) {
      if (e.type === 'won') won = t
      if (e.type === 'power') helped.taken += 1
      if (e.type === 'saved' || e.type === 'carried') helped.held += 1
    }
  }
  return { s, seconds: f * STEP, won, helped }
}
