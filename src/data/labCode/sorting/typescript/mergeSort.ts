// Merge sort: cut the list in half, sort both halves, then zip them together.
// Time O(n log n), always. Memory O(n). Equal values keep their order.
export function mergeSort(list: number[]): number[] {
  if (list.length < 2) return [...list]
  const middle = list.length >> 1
  return merge(mergeSort(list.slice(0, middle)), mergeSort(list.slice(middle)))
}

function merge(left: number[], right: number[]): number[] {
  const out: number[] = []
  let i = 0
  let j = 0
  while (i < left.length && j < right.length) {
    // <= and not <: that is what keeps equal values in their order.
    out.push(left[i] <= right[j] ? left[i++] : right[j++])
  }
  return [...out, ...left.slice(i), ...right.slice(j)] // one of the two still has a rest
}

console.log(mergeSort([5, 2, 9, 1, 5, 6])) // [ 1, 2, 5, 5, 6, 9 ]
