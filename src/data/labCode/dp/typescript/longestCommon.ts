// Longest common subsequence: the most letters two words share in the same order, not
// necessarily side by side. It is how diff tools find what stayed the same.
// length[i][j] is the answer for the first i and the first j letters. Time and memory O(n · m).
export function longestCommon(a: string, b: string): string {
  const length = Array.from({ length: a.length + 1 }, () => Array<number>(b.length + 1).fill(0))
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      length[i][j] = a[i - 1] === b[j - 1]
        ? length[i - 1][j - 1] + 1                       // both words end on this letter
        : Math.max(length[i - 1][j], length[i][j - 1])   // leave out the last one of a or of b
    }
  }

  // Back through the table: each step up and to the left on equal letters is one of the answer.
  let common = ''
  for (let i = a.length, j = b.length; i > 0 && j > 0;) {
    if (a[i - 1] === b[j - 1]) {
      common = a[i - 1] + common
      i--
      j--
    } else if (length[i - 1][j] > length[i][j - 1]) i--
    else j--
  }
  return common
}

const first = 'ABCBDAB'
const second = 'BDCAB'
console.log(longestCommon(first, second))
