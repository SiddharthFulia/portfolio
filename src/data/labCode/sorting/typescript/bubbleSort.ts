// Bubble sort: neighbours swap until nothing is out of place.
// Time O(n²), memory O(1). Good for learning and for lists that are almost sorted.
export function bubbleSort(list: number[]): number[] {
  const a = [...list]
  for (let end = a.length - 1; end > 0; end--) {
    let swapped = false
    for (let i = 0; i < end; i++) {
      if (a[i] > a[i + 1]) {
        [a[i], a[i + 1]] = [a[i + 1], a[i]]
        swapped = true
      }
    }
    // The largest one is at the end now. A round without a swap means all are in place.
    if (!swapped) break
  }
  return a
}

console.log(bubbleSort([5, 2, 9, 1, 5, 6])) // [ 1, 2, 5, 5, 6, 9 ]
