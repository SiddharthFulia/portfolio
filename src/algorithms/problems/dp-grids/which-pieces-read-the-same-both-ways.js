const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const between = (a, b) => upTo(b - a + 1).map((i) => a + i)
const mirror = (w) => [...w].reverse().join('')
const same = (w) => w === mirror(w)
// The table as far as it is known; below the diagonal there are no pieces
const drawn = (huts, known, tone = {}, arrows = []) => {
  const n = huts.length
  return { rows: upTo(n).map((i) => upTo(n).map((j) => (j >= i && known(i, j) ? +same(huts.slice(i, j + 1)) : ''))), top: [...huts], left: [...huts], tone: { gone: upTo(n).flatMap((i) => upTo(i).map((j) => [i, j])), ...tone }, arrows }
}

export default {
  rank: 20007,
  title: 'Which pieces read the same both ways',
  known: ['palindrome table'],
  also: ['palindromic substring table', 'is every substring a palindrome', 'table of palindromes for all pairs'],
  level: 'easy',
  sections: ['strings'],
  parts: { 'dp-grids': 'matrix-chain-and-egg-drop', strings: 'palindromes' },
  tags: ['dynamic programming', 'matrix', 'two pointers'],
  topics: [],
  about: 'Beach huts in a row, seen from the sea and from the land. Find out for every piece of the row whether it looks the same from both sides.',

  task: [
    'On a beach there is a row of painted huts. `huts` has one small letter for the color of each hut, from left to right as you see them from the sea. From the land you see the same huts in the opposite order.',
    'A piece of the row goes from a hut `i` to a hut `j`, both included. Some pieces look the same from both sides, for example red, blue, red. A single hut always does.',
    'Return a table with `n` rows and `n` columns for `n` huts. Row `i`, column `j` has a 1 if the piece from `i` to `j` looks the same from both sides, and a 0 if not. If `j` is smaller than `i`, there is no such piece, and a 0 stands there too.',
  ],
  call: {
    name: 'sameFromBothSides',
    takes: { huts: { type: 'string', label: 'Colors of the huts', least: 1, upTo: 400, most: 6, letters: 'a-z', lettersSay: 'only small letters from a to z' } },
    gives: 'int[][]',
  },
  examples: [
    { in: { huts: 'rbrrb' }, out: [[1, 0, 1, 0, 0], [0, 1, 0, 0, 1], [0, 0, 1, 1, 0], [0, 0, 0, 1, 0], [0, 0, 0, 0, 1]], why: 'Besides the single huts these are rbr from 0 to 2, brrb from 1 to 4, and rr from 2 to 3.' },
    { in: { huts: 'gg' }, out: [[1, 1], [0, 1]], why: 'Both huts alone, and both together. The 0 is for the piece from 1 to 0, which does not exist.' },
    { in: { huts: 'wyg' }, out: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], why: 'Three different colors, so only the single huts.' },
  ],
  limits: [
    { is: '1 to 400 huts', so: 'There are about 80,000 pieces, and the table has 160,000 cells. Checking each piece hut by hut can take 5 million comparisons, asking the table takes one each.' },
    { is: 'Colors are small letters', so: 'Two huts are either the same or not. Nothing else matters.' },
  ],
  hints: [
    'Take a piece whose two outer huts have different colors. Do you have to look at the huts in between?',
    'Now take one whose outer huts are the same. Which smaller piece decides, and where does it stand in the table?',
    'The cell you need is one row further down and one column to the left. In which order do you have to fill the table, so that it is ready? And what if nothing lies between the two outer huts?',
  ],
  asks: {
    views: { huts: { type: 'row', label: 'from the sea' }, back: { type: 'row', label: 'this piece from the land', index: false } },
    *steps({ huts }) {
      const draw = (say, i, j, tone) => ({ say, huts: { cells: huts, tone: tone ? { [tone]: between(i, j) } : {} }, back: { cells: tone ? mirror(huts.slice(i, j + 1)) : '', tone: tone ? { [tone]: upTo(j - i + 1) } : {} } })
      yield draw('Five huts: red, blue, red, red, blue. Look at all pieces of the row.', 0, 0)
      yield draw('Hut 0 to hut 2: r b r, and from the land r b r as well. Row 0, column 2 gets a 1.', 0, 2, 'good')
      yield draw('Hut 0 to hut 1: r b, but b r from the land. A 0.', 0, 1, 'bad')
      yield draw('Hut 1 to hut 4: b r r b from both sides. Row 1, column 4 gets a 1.', 1, 4, 'good')
      yield draw('Every single hut looks the same from both sides, so the diagonal is full of ones.', 3, 3, 'good')
    },
  },
  hidden: [
    { name: 'One hut', in: { huts: 'k' }, breaks: 'A table that begins with pieces of two huts. One hut alone counts.' },
    { name: 'Two different huts', in: { huts: 'ob' }, breaks: 'Saying yes because nothing lies between the two. The outer huts are different.' },
    { name: 'Four alike', in: { huts: 'yyyy' }, breaks: 'Forgetting the pieces of two. Then those of four are missing as well, because they are built on them.', catches: ['Forgets the pieces of two huts'] },
    { name: 'The ends are not enough', in: { huts: 'rgbr' }, breaks: 'Comparing only the two outer huts. In between g and b are different.', catches: ['Looks only at the outer huts'] },
    { name: 'Five from both sides', in: { huts: 'gwowg' }, breaks: 'Filling the table row by row from the top. The piece in the middle stands one row further down.', catches: ['Fills the rows from the top'] },
    { name: 'The same with an even number', in: { huts: 'bowwob' }, breaks: 'Assuming that there is always a hut in the middle.', catches: ['Forgets the pieces of two huts'] },
    { name: 'Largest size, by chance', size: 400, make: 'random', breaks: 'Filling the lower half of the table too. There the end comes before the beginning.', catches: ['Writes both halves of the table', 'Looks only at the outer huts'] },
    { name: 'Largest size, all alike', size: 400, make: (r, n) => ({ huts: 'b'.repeat(n) }), want: ({ huts }) => [...huts].map((_, i) => [...huts].map((__, j) => (j >= i ? 1 : 0))), breaks: 'Walking through each piece. All of them look the same from both sides, so no walk ends early.', catches: ['Fills the rows from the top', 'Forgets the pieces of two huts'] },
    { name: 'Largest size, two colors in turn', size: 400, make: (r, n) => ({ huts: 'rw'.repeat(n).slice(0, n) }), want: ({ huts }) => [...huts].map((_, i) => [...huts].map((__, j) => (j >= i && (j - i) % 2 === 0 ? 1 : 0))), breaks: 'Mixing up even and odd lengths. Only the pieces with an odd number of huts look the same here.', catches: ['Writes the single huts last', 'Fills the rows from the top'] },
    { name: 'Largest size, one wrong pair inside', size: 400, make: (r, n) => { const half = r.word(n >> 1, 'rb'); return { huts: `${half.slice(0, -1)}g${'w'.repeat(n % 2)}y${mirror(half.slice(0, -1))}` } }, breaks: 'Deciding by the outer huts. All pairs fit from the outside to the middle, and only the last one does not.', catches: ['Looks only at the outer huts'] },
  ],
  random: (r, n) => ({ huts: r.word(n ?? r.int(1, 6), n ? 'rb' : r.pick(['rb', 'rbw', 'r'])) }),
  worst: (n) => ({ huts: 'b'.repeat(n) }),

  approaches: [
    {
      id: 'check-each-piece',
      name: 'Check every piece from the outside',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'There are n(n + 1) / 2 pieces, and each one is compared up to its middle. With 400 huts of the same color that makes more than 5 million comparisons. It gets through, but the table can do it with 80,000.',
      idea: [
        'For each piece put one finger on its first hut and one on its last hut. As long as both have the same color, move the fingers towards each other.',
        'If they meet, all pairs were equal and the piece gets a 1. If two colors differ, it gets a 0.',
      ],
      right: 'From the land the first hut stands where the last one was, the second one where the last but one was, and so on. So the piece looks the same exactly if all these pairs are equal, and they are all compared.',
      use: 'For one piece, or for a few. For all of them the same inner pieces are compared again and again.',
      views: { huts: { type: 'row', label: 'two fingers on this piece' }, table: { type: 'grid', label: 'from hut (down) to hut (across)' } },
      *steps({ huts }) {
        const n = huts.length
        let pairs = 0
        const seen = new Set(), known = (i, j) => seen.has(i * n + j)
        for (let i = 0; i < n; i++) {
          seen.add(i * n + i)
          yield { at: 'yes', say: `Hut ${i} alone: both fingers stand on it at once. A 1.`, vars: { i }, huts: { cells: huts, tone: { good: [i] } }, table: drawn(huts, known, { good: [[i, i]] }) }
          for (let j = i + 1; j < n; j++) {
            let a = i, b = j
            while (a < b && huts[a] === huts[b]) { a++; b--; pairs++ }
            const yes = a >= b
            if (!yes) pairs++
            seen.add(i * n + j)
            yield { at: yes ? ['step', 'yes'] : 'begin', say: yes ? `${i} to ${j}: ${j - i < 3 ? 'the outer pair is equal' : `${j - i < 5 ? 'both' : `all ${(j - i + 1) >> 1}`} pairs are equal`}, and the fingers meet. A 1.` : `${i} to ${j}: ${a === i ? 'the outer huts' : `the outer pair fits, but huts ${a} and ${b}`} are ${huts[a]} and ${huts[b]}. A 0.`, vars: { i, j }, huts: { cells: huts, at: { a, b }, tone: { [yes ? 'good' : 'bad']: yes ? between(i, j) : [a, b] } }, table: drawn(huts, known, { now: [[i, j]] }) }
          }
        }
        yield { at: 'end', say: `All ${(n * (n + 1)) / 2} pieces are checked, with ${pairs} ${pairs === 1 ? 'comparison' : 'comparisons'}.`, vars: {}, huts: { cells: huts }, table: drawn(huts, known) }
        return upTo(n).map((i) => upTo(n).map((j) => (j >= i ? +same(huts.slice(i, j + 1)) : 0)))
      },
      code: {
        python: `
def same_from_both_sides(huts):
    n = len(huts)
    table = [[0] * n for _ in range(n)]
    for i in range(n):
        for j in range(i, n):
            a, b = i, j                                    #@ begin
            while a < b and huts[a] == huts[b]:
                a += 1                                     #@ step
                b -= 1
            if a >= b:
                table[i][j] = 1                            #@ yes
    return table                                           #@ end
`,
        js: `
function sameFromBothSides(huts) {
  const n = huts.length;
  const table = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      let a = i, b = j;                                    //@ begin
      while (a < b && huts[a] === huts[b]) {
        a++;                                               //@ step
        b--;
      }
      if (a >= b) table[i][j] = 1;                         //@ yes
    }
  }
  return table;                                            //@ end
}
`,
        java: `
class Solution {
  static int[][] sameFromBothSides(String huts) {
    int n = huts.length();
    int[][] table = new int[n][n];
    for (int i = 0; i < n; i++) {
      for (int j = i; j < n; j++) {
        int a = i, b = j;                                  //@ begin
        while (a < b && huts.charAt(a) == huts.charAt(b)) {
          a++;                                             //@ step
          b--;
        }
        if (a >= b) table[i][j] = 1;                       //@ yes
      }
    }
    return table;                                          //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<vector<int>> sameFromBothSides(const string& huts) {
  int n = huts.size();
  vector<vector<int>> table(n, vector<int>(n, 0));
  for (int i = 0; i < n; i++) {
    for (int j = i; j < n; j++) {
      int a = i, b = j;                                    //@ begin
      while (a < b && huts[a] == huts[b]) {
        a++;                                               //@ step
        b--;
      }
      if (a >= b) table[i][j] = 1;                         //@ yes
    }
  }
  return table;                                            //@ end
}
`,
      },
    },
    {
      id: 'short-pieces-first',
      name: 'Short pieces first, then ask the table',
      time: 'O(n²)', space: 'O(n²)',
      cost: 'Each piece needs one comparison and one look into the table, no matter how long it is. For 400 huts that is 80,200 times.',
      idea: [
        'A piece looks the same from both sides if its two **outer huts are equal** and the piece **between them** looks the same as well. Whether it does stands in the table, one row further down and one column to the left.',
        'So the shorter pieces have to be ready first. Fill the table by length: all single huts, then all pairs, then all pieces of three, and so on. In the picture that goes from the diagonal to the upper right corner.',
        'With one or two huts nothing lies in between. There only the outer huts decide, and for a single hut they are the same one.',
      ],
      right: 'The outer huts change places when you look from the other side, and the inner piece is turned round on its own. So both must fit, and if both fit, the whole piece does. The inner piece is two huts shorter, so its cell has been filled two rounds before.',
      use: 'As preparation for many questions about palindromes: cut a text into as few as possible, or count them, or find the longest. Each of them asks for a piece again and again.',
      views: { huts: { type: 'row', label: 'this piece' }, table: { type: 'grid', label: 'from hut (down) to hut (across)' } },
      *steps({ huts }) {
        const n = huts.length, seen = new Set(upTo(n).map((i) => i * n + i)), known = (i, j) => seen.has(i * n + j)
        yield { at: ['ask', 'yes'], say: 'Length 1: every hut alone looks the same from both sides. The diagonal gets ones.', vars: { size: 1 }, huts: { cells: huts }, table: drawn(huts, known, { good: upTo(n).map((i) => [i, i]) }) }
        for (let size = 2; size <= n; size++) for (let i = 0; i + size <= n; i++) {
          const j = i + size - 1, equal = huts[i] === huts[j], inner = size > 2, yes = same(huts.slice(i, j + 1))
          seen.add(i * n + j)
          const text = !equal ? `${huts[i]} and ${huts[j]} differ. A 0.` : !inner ? `both ${huts[i]}, and nothing between them. A 1.` : `both ${huts[i]}. Between them, ${i + 1} to ${j - 1}, stands a ${yes ? 1 : 0}. So a ${yes ? 1 : 0}.`
          yield { at: yes ? ['ask', 'yes'] : 'ask', say: `Length ${size}, ${i} to ${j}: ${text}`, vars: { size, i, j }, huts: { cells: huts, tone: { [equal ? 'now' : 'bad']: [i, j], ...(equal && inner ? { pair: between(i + 1, j - 1) } : {}) } }, table: drawn(huts, known, { now: [[i, j]], ...(equal && inner ? { pair: [[i + 1, j - 1]] } : {}) }, equal && inner ? [[[i + 1, j - 1], [i, j]]] : []) }
        }
        yield { at: 'end', say: 'The table is full. The lower half stays 0, because no piece ends before it begins.', vars: {}, huts: { cells: huts }, table: drawn(huts, known) }
        return upTo(n).map((i) => upTo(n).map((j) => (j >= i ? +same(huts.slice(i, j + 1)) : 0)))
      },
      code: {
        python: `
def same_from_both_sides(huts):
    n = len(huts)
    table = [[0] * n for _ in range(n)]
    for size in range(1, n + 1):
        for i in range(n - size + 1):
            j = i + size - 1
            if huts[i] == huts[j] and (size <= 2 or table[i + 1][j - 1]):   #@ ask
                table[i][j] = 1                            #@ yes
    return table                                           #@ end
`,
        js: `
function sameFromBothSides(huts) {
  const n = huts.length;
  const table = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let size = 1; size <= n; size++) {
    for (let i = 0; i + size <= n; i++) {
      const j = i + size - 1;
      if (huts[i] === huts[j] && (size <= 2 || table[i + 1][j - 1])) {   //@ ask
        table[i][j] = 1;                                   //@ yes
      }
    }
  }
  return table;                                            //@ end
}
`,
        java: `
class Solution {
  static int[][] sameFromBothSides(String huts) {
    int n = huts.length();
    int[][] table = new int[n][n];
    for (int size = 1; size <= n; size++) {
      for (int i = 0; i + size <= n; i++) {
        int j = i + size - 1;
        if (huts.charAt(i) != huts.charAt(j)) continue;    //@ ask
        if (size <= 2 || table[i + 1][j - 1] == 1) table[i][j] = 1;   //@ yes
      }
    }
    return table;                                          //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<vector<int>> sameFromBothSides(const string& huts) {
  int n = huts.size();
  vector<vector<int>> table(n, vector<int>(n, 0));
  for (int size = 1; size <= n; size++) {
    for (int i = 0; i + size <= n; i++) {
      int j = i + size - 1;
      if (huts[i] == huts[j] && (size <= 2 || table[i + 1][j - 1])) {   //@ ask
        table[i][j] = 1;                                   //@ yes
      }
    }
  }
  return table;                                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Fills the rows from the top',
      js: `
function sameFromBothSides(huts) {
  const n = huts.length;
  const table = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      if (huts[i] === huts[j] && (j - i < 2 || table[i + 1][j - 1])) table[i][j] = 1;
    }
  }
  return table;
}
`,
    },
    { name: 'Forgets the pieces of two huts', js: wrongWith({ ask: 'size === 1 || huts[i] === huts[j] && table[i + 1][j - 1]' }) },
    { name: 'Looks only at the outer huts', js: wrongWith({ ask: 'huts[i] === huts[j]' }) },
    { name: 'Writes the single huts last', js: wrongWith({ first: '2', last: 'for (let i = 0; i < n; i++) table[i][i] = 1;' }) },
    { name: 'Writes both halves of the table', js: wrongWith({ put: 'table[i][j] = table[j][i] = 1' }) },
  ],
  mistakes: [
    { title: 'Filling the table row by row from the top', text: 'The cell for the inner piece stands one row further down. From the top it is still empty, and every piece of three or more gets a 0. Go by length, or from the last row up.', wrong: 'Fills the rows from the top', shows: { huts: 'wrw' } },
    { title: 'Nothing between two equal huts', text: 'For two huts the inner piece would begin behind its own end. This cell holds a 0 that means nothing. Two equal neighbours need their own rule.', wrong: 'Forgets the pieces of two huts', shows: { huts: 'oo' } },
    { title: 'Comparing only the ends', text: 'Equal ends are necessary, but the inside has to fit too.', wrong: 'Looks only at the outer huts', shows: { huts: 'bygb' } },
    { title: 'Writing the diagonal at the end', text: 'The ones of the single huts are not only part of the answer. Each piece of three huts asks for one of them, so they have to be there first.', wrong: 'Writes the single huts last', shows: { huts: 'gyg' } },
    { title: 'Filling the lower half as well', text: 'A piece has to begin before it ends. Row 3, column 1 stands for no piece, so a 0 belongs there.', wrong: 'Writes both halves of the table', shows: { huts: 'ww' } },
  ],
  questions: [
    { q: 'Is there another order that works?', a: 'Yes. Go through the beginnings from the last hut to the first, and through the ends from left to right. Then the row below is always complete. It is shorter to write, but by length is easier to see.' },
    { q: 'Can I save the table?', a: 'For the longest piece or for their number you can. Begin at each hut and between each two huts, and grow as long as both ends fit. That takes the same time and no table. But here the table itself is asked for.' },
    { q: 'Why is this faster, if every cell is still filled?', a: 'Checking a long piece repeats all comparisons of the piece inside it. The table remembers their result as a single number, so each pair of huts is compared only once.' },
  ],
  related: ['count-palindromes-inside-a-text', 'cut-into-the-fewest-palindromes'],
}

// The second way, with one mistake in it
function wrongWith({ first = '1', last = '', ask = 'huts[i] === huts[j] && (size <= 2 || table[i + 1][j - 1])', put = 'table[i][j] = 1' }) {
  return `
function sameFromBothSides(huts) {
  const n = huts.length;
  const table = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let size = ${first}; size <= n; size++) {
    for (let i = 0; i + size <= n; i++) {
      const j = i + size - 1;
      if (${ask}) ${put};
    }
  }
  ${last}
  return table;
}
`
}
