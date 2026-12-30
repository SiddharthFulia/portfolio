// Is there always a way out? What comes along is dealt by the engines
// themselves; this goes through everything a runner could do about it, with one
// key every 200 ms at most.
//
//   wayOut('subway' | 'temple', seed, cfg, { seconds, bonus, boost }) →
//     ok     somebody could have run on to the end
//     keys   how, as [step, key]; replay() presses them in the engine itself
//     lost   the longest time anybody stood on the ground in any lane, still
//            running, although nothing could save them any more, in seconds:
//            so early one has to act at the latest
import * as subway from '../arcade/subway-runner/engine.js'
import * as temple from '../arcade/temple-runner/run.js'

const STEP = 1 / 60, TICK = 12

// How high one is so many steps after the press.
const arc = (v) => { const out = [0]; let h = 0.001, fall = -v; do { fall += 17.5 * STEP; h -= fall * STEP; out.push(Math.max(0, h)) } while (h > 0); return out }
const HIGH = { subway: arc(subway.JUMP_V), temple: arc(7) }
const NEEDS = { low: 0.7, rock: 0.7, gap: 0.5 } // the others are slid under
const slides = (n) => n * STEP < subway.SLIDE_S - 1e-9

// What is at the runner in every step, lane by lane, and from when to when a corner can be answered.
function course(game, seed, cfg, seconds, bonus, boost) {
  const s = game === 'subway' ? subway.newRun(seed) : temple.newRun(seed, bonus), steps = Math.round(seconds / STEP)
  const at = [0, 1, 2].map(() => Array(steps).fill(null)), corners = []
  for (let f = 0; f < steps; f++) {
    if (game === 'temple' && s.turnDir && s.turnIn < temple.TURN_Z) { corners.push({ dir: s.turnDir, from: f, to: steps }); temple.steer(s, s.turnDir) }
    s.lane = -1 // nobody is there, so nothing is hit and nothing picked up
    if (boost) { s.power = 'boost'; s.powerT = 9 }
    for (const e of game === 'subway' ? subway.step(s, STEP, cfg) : (temple.step(s, STEP, cfg), s.events.splice(0))) if (e.type === 'corner' && corners.length) corners.at(-1).to = f
    for (const o of s.obstacles) if (o.z <= 0.6 && o.z >= -0.6) (at[o.lane][f] ??= []).push(o.type)
  }
  return { at, corners, steps }
}

// What one is doing at a tick: on the ground, so many ticks in the air, or so many into a slide.
const DOING = ['run', 'up1', 'up2', 'up3', 'up4', 'down1', 'down2']
const KEYS = [null, 'jump', 'slide', -1, 1]
const D = DOING.length

// For what one is doing and each key: how high one is and whether one slides in
// the steps of this tick, and what one is doing after it.
const movesOf = (high) => DOING.map((was) => KEYS.map((key) => {
  const up = key === 'jump' ? 0 : was.startsWith('up') ? +was.at(-1) : -1, down = key === 'slide' ? 0 : was.startsWith('down') ? +was.at(-1) : -1
  if ((key === 'jump' || key === 'slide') && was !== 'run') return null
  const n = Array.from({ length: TICK }, (_, i) => i + 1)
  const then = up >= 0 && high[(up + 1) * TICK] > 0 ? `up${up + 1}` : down >= 0 && slides((down + 1) * TICK) ? `down${down + 1}` : 'run'
  return { by: Number(key) || 0, h: n.map((i) => (up < 0 ? 0 : high[up * TICK + i] ?? 0)), under: n.map((i) => down >= 0 && slides(down * TICK + i)), then: DOING.indexOf(then) }
}))
const MOVES = { subway: movesOf(HIGH.subway), temple: movesOf(HIGH.temple) }

export function wayOut(game, seed, cfg, { seconds = 600, bonus = 0, boost = false } = {}) {
  const { at, corners, steps } = course(game, seed, cfg, seconds, bonus, boost), moves = MOVES[game]
  const ticks = Math.floor(steps / TICK), size = 3 * D * 2
  // next[state]: the last step somebody in this state can still reach
  let next = new Int32Array(size).fill(steps), c = corners.length - 1, lost = 0
  const chosen = new Uint8Array(ticks * size), leads = new Uint8Array(ticks * size)
  for (let k = ticks - 1; k >= 0; k--) {
    const f0 = k * TICK, now = new Int32Array(size)
    while (c > 0 && corners[c - 1].to >= f0) c--
    const corner = corners[c]?.to >= f0 && corners[c].from <= f0 + TICK ? corners[c] : null
    const quiet = at.map((lane) => { for (let n = 0; n < TICK; n++) if (lane[f0 + n]) return false; return true })
    for (let me = 0; me < size; me++) {
      const done = me & 1, d = (me >> 1) % D, lane = Math.floor((me >> 1) / D)
      let best = 0
      for (let i = 0; i < KEYS.length; i++) {
        const move = moves[d][i]
        if (!move) continue
        const l = Math.max(0, Math.min(2, lane + move.by))
        let answered = done
        if (move.by && corner && !done && corner.dir === move.by && f0 >= corner.from) answered = 1
        else if (move.by && l === lane) continue
        let end = -1
        if (corner || !quiet[l]) {
          for (let n = 0; n < TICK && end < 0; n++) {
            const f = f0 + n
            if (corner?.to === f) { if (!answered) end = f; answered = 0 }
            if (at[l][f]?.some((type) => (NEEDS[type] ? move.h[n] <= NEEDS[type] : !move.under[n]))) end = f
          }
        }
        const to = (l * D + move.then) * 2 + answered
        if (end < 0) end = next[to]
        if (end > best) { best = end; chosen[k * size + me] = i; leads[k * size + me] = to }
      }
      now[me] = best
      if (d === 0 && best < steps) lost = Math.max(lost, (best - f0) * STEP)
    }
    next = now
  }
  const start = D * 2, keys = []
  for (let k = 0, me = start; k < ticks; k++) { const i = k * size + me; if (chosen[i]) keys.push([k * TICK, KEYS[chosen[i]]]); me = leads[i] }
  return { ok: next[start] >= steps, lost, keys }
}

// The same keys in the engine itself: how many seconds that run lasts.
export function replay(game, seed, cfg, keys, { seconds = 600, bonus = 0 } = {}) {
  const s = game === 'subway' ? subway.newRun(seed) : temple.newRun(seed, bonus), steps = Math.floor(seconds / STEP / TICK) * TICK
  let i = 0, f = 0
  for (; f < steps && s.alive; f++) {
    for (; keys[i]?.[0] === f; i++) {
      const key = keys[i][1]
      if (game === 'subway') { if (key === 'jump') subway.jump(s); else if (key === 'slide') subway.slide(s); else subway.changeLane(s, key) } else if (key === 'jump') temple.jump(s); else if (key === 'slide') temple.slide(s); else temple.steer(s, key)
    }
    s.coins.length = 0; if (s.pickups) s.pickups.length = 0; else s.gems.length = s.charms.length = 0 // they would change the pace
    if (game === 'subway') subway.step(s, STEP, cfg); else { temple.step(s, STEP, cfg); s.events.length = 0; if (s.monkey) return f * STEP }
  }
  return s.alive ? seconds : f * STEP
}
