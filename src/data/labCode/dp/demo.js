const KITS = ['javascript', 'typescript', 'python', 'java', 'cpp']
const FILES = {
  fib: ['javascript/fibonacci.js', 'typescript/fibonacci.ts', 'python/fibonacci.py', 'java/Fibonacci.java', 'cpp/fibonacci.cpp'],
  lcs: ['javascript/longestCommon.js', 'typescript/longestCommon.ts', 'python/longest_common.py', 'java/LongestCommon.java', 'cpp/longest_common.cpp'],
  knapsack: ['javascript/knapsack.js', 'typescript/knapsack.ts', 'python/knapsack.py', 'java/Knapsack.java', 'cpp/knapsack.cpp'],
}
const only = (problem) => (values) => values.problem === problem

export default {
  values: { problem: 'fib', n: 12, first: 'ABCBDAB', second: 'BDCAB', capacity: 8 },
  choices: { problem: Object.keys(FILES) },
  only: { n: only('fib'), first: only('lcs'), second: only('lcs'), capacity: only('knapsack') },
  files: ({ problem }) => Object.fromEntries(KITS.map((kit, i) => [kit, [FILES[problem][i]]])),
}
