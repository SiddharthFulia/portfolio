// Binary heap: a queue that always gives the smallest value next, or the largest.
// The tree needs no pointers. It is a plain list, and the children of place i stand
// at 2i + 1 and 2i + 2. push and pop: O(log n), looking at the top: O(1).
export class Heap {
  items: number[] = []
  before: (a: number, b: number) => boolean

  constructor(largestFirst = false) {
    this.before = largestFirst ? (a, b) => a > b : (a, b) => a < b
  }

  get size(): number {
    return this.items.length
  }

  get top(): number | undefined {
    return this.items[0]
  }

  push(value: number): void {
    // It joins at the end and climbs while it comes before its parent.
    let i = this.items.push(value) - 1
    while (i > 0) {
      const parent = (i - 1) >> 1
      if (!this.before(this.items[i], this.items[parent])) break
      this.swap(i, parent)
      i = parent
    }
  }

  pop(): number | undefined {
    const top = this.items[0]
    const last = this.items.pop()!
    if (!this.items.length) return top
    // The last one fills the gap at the top and sinks below the better child.
    this.items[0] = last
    let i = 0
    while (true) {
      let first = i
      for (const child of [2 * i + 1, 2 * i + 2]) {
        if (child < this.items.length && this.before(this.items[child], this.items[first])) first = child
      }
      if (first === i) return top
      this.swap(i, first)
      i = first
    }
  }

  swap(i: number, j: number): void {
    [this.items[i], this.items[j]] = [this.items[j], this.items[i]]
  }
}

const largestFirst = false
const heap = new Heap(largestFirst)
for (const value of [10, 20, 15, 40, 30, 50, 25]) heap.push(value)
const order: number[] = []
while (heap.size) order.push(heap.pop()!)
console.log(...order) // taking everything out one by one is a sort: heapsort
