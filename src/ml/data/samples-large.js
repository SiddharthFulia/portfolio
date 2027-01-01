// Large files to download and to try the reading in pieces with. Made from a seed, so everybody gets the same file, byte for byte.
//   large                            [{ id, file, title, about, rows, bytes, target }]
//   write(id, { control, onPart })   → Blob. Runs in pieces-worker.js, the page calls makeFile() of pieces-client.js
import { chance, exp } from './exact.js'

const about = 'Invented readings of forty machines, one every five seconds: time, eight measurements, and whether the machine is good or worn.'
export const large = [
  { id: 'machines-10', file: 'machine-readings-10-mb.csv', title: 'Machine readings, 10 MB', about, rows: 145000, bytes: 10479271, target: 'temperature' },
  { id: 'machines-100', file: 'machine-readings-100-mb.csv', title: 'Machine readings, 100 MB', about: `${about} Too large to be held at once, so it is read in pieces.`, rows: 1450000, bytes: 104785342, target: 'temperature' },
]
const HEAD = 'time,machine,speed,load,hours,temperature,vibration,pressure,current,noise,state\n', STEP = 20000, BEGIN = Date.parse('2026-01-01T00:00:00Z')

/** The rows from..to as text. Any of them can be made without the ones before. */
export function textOf(from, to) {
  const u = chance(41, 'machines'), list = []
  for (let i = from; i < to; i++) {
    const m = Math.floor(u.even(12 * i) * 40), speed = 600 + 2400 * u.even(12 * i + 1), load = 100 * u.even(12 * i + 2), hours = Math.floor(9000 * u.even(12 * i + 3))
    const warm = 21 + 0.011 * speed + 0.28 * load + 0.0016 * hours + 1.8 * u.normal(6 * i + 2), shake = 0.8 + 0.0005 * speed + 0.00022 * hours + 0.35 * u.normal(6 * i + 3)
    const press = 4.2 + 0.018 * load + 0.2 * u.normal(6 * i + 4), flow = 3 + 0.0021 * speed + 0.11 * load + 0.6 * u.normal(6 * i + 5)
    const worn = u.even(12 * i + 4) < 1 / (1 + exp(-(-9 + 1.9 * shake + 0.0006 * hours)))
    list.push(`${new Date(BEGIN + 5000 * i).toISOString().slice(0, 19).replace('T', ' ')},M${m + 11},${speed.toFixed(0)},${load.toFixed(1)},${hours},${warm.toFixed(2)},${i % 211 === 7 ? '' : shake.toFixed(3)},${i % 173 === 5 ? '' : press.toFixed(3)},${flow.toFixed(2)},${(52 + 0.006 * speed + 3 * shake).toFixed(1)},${worn ? 'worn' : 'good'}\n`)
  }
  return list.join('')
}

export async function write(id, { control = null, onPart = null } = {}) {
  const { rows } = large.find((f) => f.id === id), parts = [HEAD]
  for (let from = 0; from < rows; from += STEP) {
    parts.push(new Blob([textOf(from, Math.min(rows, from + STEP))]))
    onPart?.(Math.min(rows, from + STEP) / rows)
    await new Promise((go) => { setTimeout(go) })
    await control?.wait()
    if (control?.stopped) throw Object.assign(new Error('The file was not finished.'), { code: 'stopped' })
  }
  return new Blob(parts, { type: 'text/csv' })
}
