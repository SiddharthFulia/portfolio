import pickFresh from '../../../components/arcade/puzzle/pickFresh'
import { AT, HOLES } from './engine'
import { LEVELS } from './levels'

// In order, so a level grows with the player, and turned or mirrored at random.
export function deal(mode, random = Math.random) {
  const list = LEVELS[mode], way = Math.floor(random() * 8)
  const shape = parseInt(list[pickFresh('peg-solitaire', mode, list.length, () => 0)], 36)
  const pegs = HOLES.flatMap(([r, c], h) => {
    if (!(Math.floor(shape / 2 ** h) % 2)) return []
    for (let t = way & 3; t; t--) [r, c] = [c, 6 - r]
    return [AT[`${r},${way & 4 ? 6 - c : c}`]]
  })
  return { pegs: pegs.sort((a, b) => a - b) }
}
