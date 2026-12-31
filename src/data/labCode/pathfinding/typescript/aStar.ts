// A* on a grid: it tries the cell first for which the way so far plus a guess of the
// rest is smallest. The guess is never too long, so the way it finds is a shortest one.
// Time O(cells · log cells), memory O(cells).

// @include core/grid.ts

/** A binary heap: pop() gives the entry with the smallest rank. */
class Queue {
  heap: [rank: number, cell: number][] = []

  push(rank: number, cell: number): void {
    const heap = this.heap
    let i = heap.push([rank, cell]) - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (heap[parent][0] <= heap[i][0]) break
      ;[heap[parent], heap[i]] = [heap[i], heap[parent]]
      i = parent
    }
  }

  pop(): number {
    const heap = this.heap
    const top = heap[0]
    const last = heap.pop()!
    if (heap.length) heap[0] = last
    for (let i = 0; ;) {
      let least = i
      for (const child of [2 * i + 1, 2 * i + 2]) {
        if (child < heap.length && heap[child][0] < heap[least][0]) least = child
      }
      if (least === i) return top[1]
      ;[heap[least], heap[i]] = [heap[i], heap[least]]
      i = least
    }
  }
}

export function findPath(map: string[]): number[] | null {
  const cells = map.join('')
  const width = map[0].length
  const start = cells.indexOf('S')
  const goal = cells.indexOf('G')
  // Steps to the goal if there were no walls.
  const guess = (cell: number) => Math.abs((cell % width) - (goal % width)) + Math.abs(Math.floor(cell / width) - Math.floor(goal / width))

  const from = new Map<number, number | null>([[start, null]]) // cell → the cell it was reached from
  const cost = new Map([[start, 0]])    // cell → steps from the start
  const open = new Queue()
  open.push(guess(start), start)
  while (open.heap.length) {
    const cell = open.pop()
    if (cell === goal) return trace(from, goal)
    for (const next of neighbours(cells, width, cell)) {
      const steps = cost.get(cell)! + 1
      if (steps >= (cost.get(next) ?? Infinity)) continue
      cost.set(next, steps)
      from.set(next, cell)
      open.push(steps + guess(next), next)
    }
  }
  return null
}

// @include core/end.js
