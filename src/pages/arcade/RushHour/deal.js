import pickFresh from '../../../components/arcade/puzzle/pickFresh.js'
import { kindOf } from './cars.js'
import { mirror, pack, unpack } from './engine.js'
import { LEVELS } from './levels.js'

// What the cars look like, and what the hints call them. The red one is car 0.
export const RED = '#dc1430'
export const PAINT = [['white', '#dde3ea'], ['blue', '#3f79e8'], ['yellow', '#f1c445'], ['green', '#42a564'], ['purple', '#8c68de'], ['orange', '#ef8a3a'], ['teal', '#2bb0aa'], ['pink', '#e583b4'], ['grey', '#8a94a3'], ['brown', '#93653f'], ['lime', '#a9cd49'], ['sky', '#8accf1'], ['navy', '#294391'], ['black', '#3c424f']]
export const paint = (puzzle, i) => PAINT[(i + (puzzle.shade ?? 0)) % PAINT.length]
export const nameOf = (puzzle, i) => (i ? `${paint(puzzle, i)[0]} ${puzzle.cars[i][1] === 3 ? 'truck' : 'car'}` : 'red car')
// How each one is built and which way it points: `turn` in radians, 0 to the right.
export const looksOf = (puzzle) => puzzle.cars.map(([across, long, line], i) => {
  const [name, colour] = i ? paint(puzzle, i) : ['red', RED], back = i > 0 && (i * 7 + line) % 3 === 0
  return { kind: kindOf(i, long, name), colour, long, back, turn: across ? (back ? Math.PI : 0) : (back ? -Math.PI / 2 : Math.PI / 2) }
})

let asked = null
// The next board is this one of its difficulty, chosen on the map. Without that
// it is one that has not come up yet.
export const ask = (level) => { asked = level }
export function deal(mode, random = Math.random) {
  const list = LEVELS[mode], level = asked ?? pickFresh('rush-hour', mode, list.length, random), { fewest, cars } = unpack(list[level])
  asked = null
  return { cars: random() < 0.5 ? mirror(cars) : cars, fewest, shade: Math.floor(random() * PAINT.length) }
}
// Which level a board is, also one that lies mirrored or was saved long ago; -1 if none.
export const levelOf = (mode, { cars, fewest }) => {
  const i = LEVELS[mode].indexOf(pack(cars, fewest))
  return i < 0 ? LEVELS[mode].indexOf(pack(mirror(cars), fewest)) : i
}
