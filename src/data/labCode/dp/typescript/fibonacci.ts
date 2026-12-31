// Fibonacci with a table: each number is the sum of the two before it, and both are
// already worked out. The plain recursion asks for the same numbers again and again
// and needs about 1.6ⁿ calls. This needs n steps.
export function fibonacci(n: number): number {
  const table = [0, 1]
  for (let i = 2; i <= n; i++) table[i] = table[i - 1] + table[i - 2]
  return table[n]
}

// Only the last two entries are ever read, so two variables are enough. Memory O(1).
export function fibonacciSmall(n: number): number {
  let [a, b] = [0, 1]
  for (let i = 0; i < n; i++) [a, b] = [b, a + b]
  return a
}

const n = 12
console.log(fibonacci(n), fibonacciSmall(n))
