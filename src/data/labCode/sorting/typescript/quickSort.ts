// Quicksort: split the list around one value, then do the same with both sides.
// Time O(n log n) on average, O(n²) in the worst case. Memory O(log n) for the calls.
export function quickSort(list: number[]): number[] {
  const a = [...list]
  sort(a, 0, a.length - 1)
  return a
}

function sort(a: number[], low: number, high: number): void {
  if (low >= high) return
  const middle = split(a, low, high)
  sort(a, low, middle - 1)
  sort(a, middle + 1, high)
}

// Moves everything up to the pivot to the left and returns the pivot's final place.
function split(a: number[], low: number, high: number): number {
  // A random pivot: with the last value, a sorted list would be the worst case.
  swap(a, low + Math.floor(Math.random() * (high - low + 1)), high)
  const pivot = a[high]
  let next = low
  for (let i = low; i < high; i++) {
    if (a[i] <= pivot) swap(a, i, next++)
  }
  swap(a, next, high)
  return next
}

function swap(a: number[], i: number, j: number): void {
  [a[i], a[j]] = [a[j], a[i]]
}

console.log(quickSort([5, 2, 9, 1, 5, 6])) // [ 1, 2, 5, 5, 6, 9 ]
