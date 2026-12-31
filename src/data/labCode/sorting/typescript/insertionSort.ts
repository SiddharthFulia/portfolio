// Insertion sort: each value slides back to its place, as with cards in your hand.
// Time O(n²), but O(n) when the list is almost sorted. Memory O(1).
export function insertionSort(list: number[]): number[] {
  const a = [...list]
  for (let i = 1; i < a.length; i++) {
    const card = a[i]
    let gap = i
    while (gap > 0 && a[gap - 1] > card) {
      a[gap] = a[gap - 1] // larger ones move one place to the right
      gap--
    }
    a[gap] = card
  }
  return a
}

console.log(insertionSort([5, 2, 9, 1, 5, 6])) // [ 1, 2, 5, 5, 6, 9 ]
