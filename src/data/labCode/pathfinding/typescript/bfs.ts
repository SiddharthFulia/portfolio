// Breadth-first search on a grid: it spreads out evenly like water, so the first
// way it finds is a shortest one. Time and memory O(cells).

// @include core/grid.ts

export function findPath(map: string[]): number[] | null {
  const cells = map.join('')
  const width = map[0].length
  const start = cells.indexOf('S')
  const goal = cells.indexOf('G')

  const from = new Map<number, number | null>([[start, null]]) // cell → the cell it was reached from
  const queue = [start]
  for (const cell of queue) { // the queue grows while it is read
    if (cell === goal) return trace(from, goal)
    for (const next of neighbours(cells, width, cell)) {
      if (from.has(next)) continue
      from.set(next, cell)
      queue.push(next)
    }
  }
  return null
}

// @include core/end.js
