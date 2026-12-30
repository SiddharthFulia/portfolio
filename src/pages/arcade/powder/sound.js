// What the tank sounds like: sand that hisses, water that runs, fire that crackles.
// Three sounds go on for as long as something moves; nothing before the first press.
import strike from '../../../components/arcade/matter'
import { getSfx } from '../../../components/arcade/sfx'
import { FIRE, OIL, PLANT, SALT, SAND, STEAM, WALL, WATER, WOOD } from './rules'

const sfx = getSfx()
let loops = null, near = { fire: 0, water: 0, grains: 0 }, lastPour = 0, lastHiss = 0

export function wake() { loops ??= { fire: sfx.going({ filterFreq: 420 }), water: sfx.going({ filterFreq: 900 }), grains: sfx.going({ filterFreq: 5200 }) } }
export function quiet() { if (loops) for (const k in loops) { near[k] = 0; loops[k]?.to(0) } }
export function close() { if (loops) for (const k in loops) loops[k]?.stop(); loops = null }

// After every picture: how much moved in the last step.
export function hear(did, now) {
  if (!loops || document.hidden) return
  const want = { fire: Math.min(1, did.fire / 260), water: Math.min(1, did.water / 170), grains: Math.min(1, did.grains / 260) }
  for (const k in near) near[k] += (want[k] - near[k]) * 0.12
  loops.fire?.to(near.fire * 0.085, 260 + near.fire * 420)
  loops.water?.to(near.water * 0.05, 700 + near.water * 900)
  loops.grains?.to(near.grains * 0.026, 4200 + near.grains * 2400)
  if (Math.random() < near.fire * 0.22) sfx.noise({ dur: 0.02 + Math.random() * 0.03, gain: 0.03 + Math.random() * 0.05, filterFreq: 1400 + Math.random() * 2600 })
  if (Math.random() < near.water * 0.16) sfx.beep({ freq: 420 + Math.random() * 700, type: 'sine', dur: 0.07, gain: 0.016, sweep: 260 })
  if (did.hiss > 2 && now - lastHiss > 260) { lastHiss = now; sfx.noise({ dur: 0.4, gain: Math.min(0.06, 0.012 + did.hiss * 0.004), filterFreq: 5200, sweep: 2200 }) }
}

// The hand that pours. A held button sounds again and again, softly.
export function pour(m, now) {
  if (now - lastPour < 110) return
  lastPour = now
  const v = 0.85 + Math.random() * 0.3
  if (m === SAND || m === SALT) sfx.noise({ dur: 0.12, gain: 0.03, filterFreq: (m === SALT ? 6800 : 4600) * v })
  else if (m === WATER || m === OIL) sfx.beep({ freq: (m === OIL ? 210 : 380) * v, type: 'sine', dur: 0.1, gain: 0.03, sweep: 180 })
  else if (m === FIRE) sfx.noise({ dur: 0.2, gain: 0.045, filterFreq: 700 * v, sweep: 1500 })
  else if (m === STEAM) sfx.noise({ dur: 0.2, gain: 0.02, filterFreq: 3600 * v })
  else if (m === PLANT) sfx.noise({ dur: 0.08, gain: 0.03, filterFreq: 2100 * v })
  else if (m === WALL) strike('stone', 0.22, { size: 0.6 })
  else if (m === WOOD) strike('wood', 0.25, { size: 0.7 })
  else sfx.noise({ dur: 0.09, gain: 0.03, filterFreq: 1700 * v })
}
export const task = () => { [1, 1.25, 1.5, 2].forEach((k, i) => { strike('glass', 0.4, { size: 1 / k, delay: i * 0.1 }); sfx.beep({ freq: 523.25 * k, type: 'sine', dur: 0.5, gain: 0.05, delay: i * 0.1 }) }); sfx.buzz(30) }
export const save = () => { strike('glass', 0.35, { size: 0.8 }); strike('glass', 0.3, { size: 0.6, delay: 0.09 }) }
export const load = () => { strike('glass', 0.35, { size: 0.6 }); strike('glass', 0.3, { size: 0.9, delay: 0.09 }) }
