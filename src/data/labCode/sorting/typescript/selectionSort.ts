// Selection sort: look for the smallest one that is left and put it in front.
// Time O(n²), memory O(1). It never needs more than n - 1 swaps.
export function selectionSort(list: number[]): number[] {
  const a = [...list]
  for (let start = 0; start < a.length - 1; start++) {
    let smallest = start
    for (let i = start + 1; i < a.length; i++) {
      if (a[i] < a[smallest]) smallest = i
    }
    [a[start], a[smallest]] = [a[smallest], a[start]]
  }
  return a
}

console.log(selectionSort([5, 2, 9, 1, 5, 6])) // [ 1, 2, 5, 5, 6, 9 ]
