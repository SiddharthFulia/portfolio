// Depth-first search on a grid: it follows one way to its end before it turns back.
// It gets there, but rarely by a short way. Time and memory O(cells).

// @include core/grid.ts

export function findPath(map: string[]): number[] | null {
  const cells = map.join('')
  const width = map[0].length
  const start = cells.indexOf('S')
  const goal = cells.indexOf('G')

  const from = new Map<number, number | null>() // cell → the cell it was reached from
  const stack: [cell: number, before: number | null][] = [[start, null]]
  while (stack.length) {
    const [cell, before] = stack.pop()! // the newest first: the only difference to breadth-first
    if (from.has(cell)) continue
    from.set(cell, before)
    if (cell === goal) return trace(from, goal)
    for (const next of neighbours(cells, width, cell)) {
      if (!from.has(next)) stack.push([next, cell])
    }
  }
  return null
}

// @include core/end.js
