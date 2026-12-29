import pickFresh from '../../../components/arcade/puzzle/pickFresh'
import { mirror, unpack } from './engine'
import { LEVELS } from './levels'

// What the cars look like, and what the hints call them. The red one is car 0.
export const PAINT = [['white', '#dde3ea'], ['blue', '#4a84ee'], ['yellow', '#f1c445'], ['green', '#4aa869'], ['purple', '#8c68de'], ['orange', '#ef8a3a'], ['teal', '#2bb0aa'], ['pink', '#e583b4'], ['grey', '#8a94a3'], ['brown', '#a2764f'], ['lime', '#a9cd49'], ['sky', '#8accf1'], ['navy', '#3d579f'], ['black', '#454b59']]
export const paint = (puzzle, i) => PAINT[(i + puzzle.shade) % PAINT.length]
export const nameOf = (puzzle, i) => (i ? `${paint(puzzle, i)[0]} ${puzzle.cars[i][1] === 3 ? 'truck' : 'car'}` : 'red car')

export function deal(mode, random = Math.random) {
  const list = LEVELS[mode], { fewest, cars } = unpack(list[pickFresh('rush-hour', mode, list.length, random)])
  return { cars: random() < 0.5 ? mirror(cars) : cars, fewest, shade: Math.floor(random() * PAINT.length) }
}
