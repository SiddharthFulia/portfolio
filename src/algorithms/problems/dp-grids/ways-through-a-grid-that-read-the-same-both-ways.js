const M = 1000000007
const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const between = (a, b) => upTo(b - a + 1).map((i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// All walks that read the same both ways, as lists of tiles, but no more than `most` of them
const walksOf = (hall, most = 99) => {
  const rows = hall.length, cols = hall[0].length, out = []
  const go = (r, c, way) => {
    if (out.length >= most || r >= rows || c >= cols) return
    const now = [...way, [r, c]]
    if (r === rows - 1 && c === cols - 1) { const word = now.map(([a, b]) => hall[a][b]); if (word.join('') === word.slice().reverse().join('')) out.push(now) } else { go(r, c + 1, now); go(r + 1, c, now) }
  }
  go(0, 0, [])
  return out
}
const wordOf = (hall, way) => way.map(([r, c]) => hall[r][c]).join('')
const tiles = (hall, tone = {}, arrows = []) => ({ rows: hall.map((row) => [...row]), top: upTo(hall[0].length), left: upTo(hall.length), tone, arrows })
const steps = (way) => way.slice(1).map((to, i) => [way[i], to])
// The pairs of rows with their counts after each step. Only pairs that can still meet are in there
const layersOf = (hall) => {
  const rows = hall.length, cols = hall[0].length, last = rows + cols - 2, out = []
  let old = {}
  for (let s = 0; 2 * s <= last; s++) {
    const now = {}
    for (let i = Math.max(0, s - cols + 1); i <= Math.min(s, rows - 1); i++) {
      for (let j = Math.max(i, rows - 1 - s); j <= Math.min(rows - 1, last - 2 * s + i); j++) {
        const from = s ? [[i, j], [i, j + 1], [i - 1, j], [i - 1, j + 1]].filter(([a, b]) => old[`${a} ${b}`]) : []
        const same = hall[i][s - i] === hall[j][last - s - j]
        const count = same ? (s ? from.reduce((sum, [a, b]) => sum + old[`${a} ${b}`].count, 0) % M : 1) : 0
        now[`${i} ${j}`] = { i, j, same, count, from, a: [i, s - i], b: [j, last - s - j] }
      }
    }
    out.push(now)
    old = Object.fromEntries(Object.entries(now).filter(([, x]) => x.count))
  }
  return out
}

export default {
  rank: 20034,
  title: 'Ways through a grid that read the same both ways',
  known: ['palindromic paths in a grid'],
  also: ['palindrome paths matrix', 'count palindromic grid paths', 'meet in the middle dp on a grid', 'two walkers from opposite corners'],
  level: 'very hard',
  sections: ['strings', 'matrices'],
  parts: { 'dp-grids': 'two-at-once' },
  tags: ['dynamic programming', 'matrix', 'counting', 'remainders', 'two pointers'],
  topics: [],
  about: 'Walk over a floor of letters, only to the right and down. Count the walks whose letters read the same forwards and backwards.',

  task: [
    'The floor of an old station hall is made of tiles, and each tile shows one letter. `hall` lists the rows of the floor from top to bottom, all of the same length.',
    'You walk from the upper left tile to the lower right one. Each step goes to the next tile on the right or to the next one below. You read the letters of all tiles you stand on, the first and the last one too.',
    'Count the walks whose letters read the same forwards and backwards. Two different walks count as two, even if they give the same word. The number can be huge, so return its remainder when divided by 1,000,000,007.',
  ],
  call: {
    name: 'mirrorWalks',
    takes: { hall: { type: 'string[]', label: 'Rows of the hall', least: 1, upTo: 120, most: 5 } },
    gives: 'int',
    valid: ({ hall }) => (!hall[0].length || hall[0].length > 120 || hall.some((row) => row.length !== hall[0].length) ? 'All rows need the same length, 1 to 120 letters.' : hall.some((row) => [...row].some((c) => c < 'a' || c > 'z')) ? 'Only small letters from a to z.' : undefined),
  },
  examples: [
    { in: { hall: ['mms', 'ooo', 'ooo', 'smm'] }, out: 4, why: 'Three walks read moooom and one reads mmoomm. All others differ in some pair of letters, for example mmooom.' },
    { in: { hall: ['dad', 'aaa', 'bad'] }, out: 6, why: 'All six walks count. They read dadad, daaad and dabad, and daaad is there four times.' },
    { in: { hall: ['go', 'on'] }, out: 0, why: 'Each walk begins with g and ends with n.' },
  ],
  limits: [
    { is: '1 to 120 rows with 1 to 120 letters', so: 'In the largest hall there are more than 10⁷⁰ walks. Nobody can look at each of them.' },
    { is: 'Only small letters from a to z', so: 'Two tiles can be compared at once. In a hall with a single letter every walk counts.' },
    { is: 'The answer is a remainder by 1,000,000,007', met: ({ hall }) => hall.length > 100, so: 'Take the remainder after every step. Four such numbers together are more than 2³¹, so add them up in 64 bits in Java and C++.' },
  ],
  hints: [
    'The first letter must be equal to the last one, the second to the last but one, and so on. Which two tiles of a walk have to be looked at together?',
    'Let two people walk at the same time, one from the start, one backwards from the end. When does a pair of ways fit together, and where are the two after `s` steps each?',
    'After the same number of steps the row of a walker gives the column too. So two rows are enough to describe where both are. How many pairs of rows can come right before such a pair?',
  ],
  asks: {
    views: { hall: { type: 'grid', label: 'the floor of the hall' } },
    *steps({ hall }) {
      const rows = hall.length, cols = hall[0].length, good = walksOf(hall), long = rows + cols - 1
      const turn = [...upTo(cols).map((c) => [0, c]), ...between(1, rows - 1).map((r) => [r, cols - 1])], word = wordOf(hall, turn), back = [...word].reverse().join('')
      yield { say: `${rows} row${rows > 1 ? 's' : ''} with ${cols} tile${cols > 1 ? 's' : ''}. Each walk leads from the upper left to the lower right and reads ${long} letter${long > 1 ? 's' : ''}.`, hall: tiles(hall, { now: [[0, 0]], pair: [[rows - 1, cols - 1]] }) }
      if (word !== back) yield { say: `This walk reads ${word}, and backwards ${back}. It does not count.`, hall: tiles(hall, { bad: turn }, steps(turn)) }
      for (const [k, way] of good.slice(0, 5).entries()) yield { say: `This one reads ${wordOf(hall, way)}, from both ends the same. It counts: ${k + 1}.`, hall: tiles(hall, { good: way }, steps(way)) }
      yield { say: good.length ? `${good.length > 5 ? `There are more of them, ${good.length} in all` : 'There is no other one'}. Return ${good.length}.` : 'No walk reads the same both ways. Return 0.', hall: tiles(hall) }
    },
  },
  hidden: [
    { name: 'A single tile', in: { hall: ['k'] }, breaks: 'A loop that takes at least one step. One letter reads the same both ways, so the answer is 1.' },
    { name: 'One column, no middle tile', in: { hall: ['n', 'o', 'o', 'n'] }, breaks: 'Waiting until both walkers stand on the same tile. With four tiles they end side by side.', catches: ['Lets the walkers meet on one tile only'] },
    { name: 'One row that does not fit', in: { hall: ['tent'] }, breaks: 'Looking at the first and the last letter only. The two in the middle differ.' },
    { name: 'Two walks, one word', in: { hall: ['ee', 'ee'] }, breaks: 'Collecting the words. Both walks read eee, and both count.', catches: ['Counts words instead of walks'] },
    { name: 'One goes right, the other up', in: { hall: ['us', 'uu'] }, breaks: 'Letting both walkers take the same kind of step. The first one goes down here, the second one to the left.', catches: ['Moves both walkers in the same way'] },
    { name: 'They walk past each other', in: { hall: ['sso', 'ous'] }, breaks: 'Comparing only how far apart the two rows are. The first walker stands below the second one here, and no step joins them.', catches: ['Counts walkers that have passed each other'] },
    { name: 'The corners differ', in: { hall: ['pqr', 'qqq', 'rqs'] }, breaks: 'Starting with one pair without looking at the letters on the two corners.', catches: ['Does not compare the two corners'] },
    { name: 'More rows than columns', in: { hall: ['ab', 'ba', 'ab', 'ba', 'aa'] }, breaks: 'Mixing up rows and columns. After one step to the right the first walker can only go down.' },
    { name: 'Largest size, by chance', size: 120, make: 'random', breaks: 'Reading every walk. There are more than 10⁷⁰ of them.', catches: ['every-walk', 'Takes the remainder only at the end'] },
    { name: 'Largest size, a single letter', size: 120, make: (r, n) => ({ hall: r.list(n, () => 'e'.repeat(n)) }), breaks: 'Skipping pairs because their letters differ. Here all are equal and every pair that can still meet is needed.', catches: ['every-walk', 'Takes the remainder only at the end'] },
    { name: 'Largest size, one column less', size: 120, make: (r, n) => ({ hall: r.list(n, (i) => r.list(n - 1, (k) => (i + k === 0 || i + k === 2 * n - 3 ? 'a' : r.pick('aab'))).join('')) }), breaks: 'Meeting on one tile. The walks have an even number of tiles here, so there is no tile in the middle.', catches: ['every-walk', 'Lets the walkers meet on one tile only', 'Takes the remainder only at the end'] },
    { name: 'Largest size, two halves', size: 120, make: (r, n) => ({ hall: r.list(n, (i) => r.list(n, (k) => (i + k < n - 1 ? 'x' : i + k === n - 1 ? 'y' : 'z')).join('')) }), want: ({ hall }) => (hall.length > 1 ? 0 : 1), breaks: 'Noticing only at the very end that nothing fits. The first pair of letters differs already.', catches: ['every-walk'] },
  ],
  random(r, n) {
    const rows = n ?? r.int(1, 4), cols = n ?? r.int(1, 4), from = n ? 'ab' : r.pick(['a', 'ab', 'aab', 'abc'])
    return { hall: r.list(rows, () => r.list(cols, () => r.pick(from)).join('')) }
  },

  approaches: [
    {
      id: 'every-walk',
      name: 'Walk every way and read it backwards',
      time: 'O(2^(r + c) · (r + c))', space: 'O(r + c)', growth: false,
      cost: 'r and c are the numbers of rows and columns. A hall of 10 by 10 has 48,620 walks, one of 20 by 20 has 35 billion. Each of them is read once in full.',
      idea: [
        'At every tile there are at most two ways to go on. Follow both, and carry the letters along that were read so far.',
        'At the lower right tile the word is complete. Turn it round and compare. If both are the same, the walk counts.',
      ],
      right: 'Every walk is a row of decisions for right or down, and both are tried at each tile. So each walk arrives exactly once at the end, and there its own letters are checked.',
      use: 'For tiny halls, and to check the other ways.',
      views: { hall: { type: 'grid', label: 'this walk' } },
      *steps({ hall }) {
        const rows = hall.length, cols = hall[0].length, all = []
        const go = (r, c, way) => { if (r >= rows || c >= cols || all.length > 700) return; const now = [...way, [r, c]]; if (r === rows - 1 && c === cols - 1) all.push(now); else { go(r, c + 1, now); go(r + 1, c, now) } }
        go(0, 0, [])
        let count = 0
        const shown = all.length < 12 ? all.length : 10
        for (let k = 0; k < all.length; k++) {
          const word = wordOf(hall, all[k]), back = [...word].reverse().join(''), good = word === back
          if (good) count++
          if (k < shown) yield { at: ['grow', 'check'], say: `Walk ${k + 1} reads ${word}, backwards ${back}. ${good ? `The same, so it counts: ${count}` : 'Not the same'}.`, vars: {}, hall: tiles(hall, { [good ? 'good' : 'bad']: all[k] }, steps(all[k])) }
        }
        yield { at: 'end', say: `${shown < all.length ? `The other ${all.length - shown} walks are read in the same way. ` : ''}${count} of ${all.length} walk${all.length > 1 ? 's' : ''} read${all.length > 1 ? '' : 's'} the same both ways.`, vars: {}, hall: tiles(hall) }
        return count
      },
      code: {
        python: `
def mirror_walks(hall):
    rows, cols = len(hall), len(hall[0])

    def go(r, c, word):
        if r == rows or c == cols:
            return 0
        word += hall[r][c]                                   #@ grow
        if r == rows - 1 and c == cols - 1:
            return 1 if word == word[::-1] else 0            #@ check
        return go(r, c + 1, word) + go(r + 1, c, word)

    return go(0, 0, '') % 1000000007                         #@ end
`,
        js: `
function mirrorWalks(hall) {
  const rows = hall.length, cols = hall[0].length;
  function go(r, c, word) {
    if (r === rows || c === cols) return 0;
    word += hall[r][c];                                      //@ grow
    if (r === rows - 1 && c === cols - 1) {
      return word === [...word].reverse().join('') ? 1 : 0;   //@ check
    }
    return go(r, c + 1, word) + go(r + 1, c, word);
  }
  return go(0, 0, '') % 1000000007;                          //@ end
}
`,
        java: `
class Solution {
  static int mirrorWalks(String[] hall) {
    return (int) (go(hall, 0, 0, "") % 1000000007);          //@ end
  }

  static long go(String[] hall, int r, int c, String word) {
    if (r == hall.length || c == hall[0].length()) return 0;
    word += hall[r].charAt(c);                               //@ grow
    if (r == hall.length - 1 && c == hall[0].length() - 1) {
      return new StringBuilder(word).reverse().toString().equals(word) ? 1 : 0;   //@ check
    }
    return go(hall, r, c + 1, word) + go(hall, r + 1, c, word);
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

long long go(const vector<string>& hall, size_t r, size_t c, string word) {
  if (r == hall.size() || c == hall[0].size()) return 0;
  word += hall[r][c];                                        //@ grow
  if (r == hall.size() - 1 && c == hall[0].size() - 1) {
    return word == string(word.rbegin(), word.rend()) ? 1 : 0;   //@ check
  }
  return go(hall, r, c + 1, word) + go(hall, r + 1, c, word);
}

int mirrorWalks(const vector<string>& hall) {
  return go(hall, 0, 0, "") % 1000000007;                    //@ end
}
`,
      },
    },
    {
      id: 'between-two-tiles',
      name: 'Ask for the walks between two tiles',
      time: 'O(r² · c)', space: 'O(r² · c)', growth: false,
      cost: 'r and c are the numbers of rows and columns. The table has a place for row and column of the first tile and the row of the last one, 1.7 million for 120 by 120. At most 292,000 of them are really asked for.',
      idea: [
        'Ask a larger question: how many walks from tile A to tile B read the same both ways? The letter on A comes first, the one on B last. If they differ, there is no such walk. If they are equal, both can be taken away.',
        'What is left begins on the right of A or below it, and it ends on the left of B or above it. That makes four smaller questions, and their answers are added. When A and B are the same tile or neighbours, nothing is left between them, and there is one walk.',
        'A and B are always equally far from their corners. So row and column of A and the row of B say everything, and the column of B can be worked out. Every answer is kept in a table.',
      ],
      right: 'A walk of three or more tiles reads the same both ways exactly if its two ends show the same letter and the part between them reads the same both ways. This part begins next to A and ends next to B, and the walk fixes it. So each walk is counted in exactly one of the four smaller numbers.',
      use: 'When you know how a question gets smaller, but not yet in which order to fill a table.',
      views: { hall: { type: 'grid', label: 'the first and the last tile' } },
      *steps({ hall }) {
        const rows = hall.length, cols = hall[0].length, known = new Map(), out = []
        const ways = (i, k, j, l) => {
          const key = [i, k, j].join()
          if (known.has(key)) return known.get(key)
          const note = (at, what, value, tone) => { known.set(key, value); out.push({ at, say: `From (${i}, ${k}) to (${j}, ${l}): ${what}.`, vars: { i, k, j }, hall: tiles(hall, Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.filter(([r, c]) => r >= 0 && r < rows && c >= 0 && c < cols)]))) }); return value }
          if (i > j || k > l) return note('same', 'no walk leads from there to there, 0', 0, { bad: [[i, k], [j, l]] })
          if (hall[i][k] !== hall[j][l]) return note('same', `${hall[i][k]} and ${hall[j][l]} differ, 0`, 0, { bad: [[i, k], [j, l]] })
          if (j - i + l - k < 2) return note(['same', 'meet'], i === j && k === l ? 'one tile, 1 walk' : `neighbours, and both show ${hall[i][k]}, 1 walk`, 1, { good: [[i, k], [j, l]] })
          const parts = [[i, k + 1, j, l - 1], [i, k + 1, j - 1, l], [i + 1, k, j, l - 1], [i + 1, k, j - 1, l]].map((p) => ways(...p)), sum = parts.reduce((a, b) => a + b, 0) % M
          return note(['sum', 'known'], `both show ${hall[i][k]}, ${parts.join(' + ')} = ${sum}`, sum, { now: [[i, k]], pair: [[j, l]] })
        }
        const all = ways(0, 0, rows - 1, cols - 1)
        yield* out
        yield { at: 'end', say: `From corner to corner: ${all} walk${all === 1 ? '' : 's'} ${all === 1 ? 'reads' : 'read'} the same both ways.`, vars: {}, hall: tiles(hall) }
        return all
      },
      code: {
        python: `
def mirror_walks(hall):
    rows, cols = len(hall), len(hall[0])
    known = {}

    def ways(i, k, j):
        l = rows + cols - 2 - i - k - j
        if i > j or k > l or hall[i][k] != hall[j][l]:       #@ same
            return 0
        if j - i + l - k < 2:
            return 1                                         #@ meet
        key = (i * cols + k) * rows + j
        if key not in known:
            known[key] = (ways(i, k + 1, j) + ways(i, k + 1, j - 1)
                          + ways(i + 1, k, j) + ways(i + 1, k, j - 1)) % 1000000007   #@ sum
        return known[key]                                    #@ known

    return ways(0, 0, rows - 1)                              #@ end
`,
        js: `
function mirrorWalks(hall) {
  const rows = hall.length, cols = hall[0].length;
  const known = new Int32Array(rows * cols * rows).fill(-1);
  function ways(i, k, j) {
    const l = rows + cols - 2 - i - k - j;
    if (i > j || k > l || hall[i][k] !== hall[j][l]) return 0;   //@ same
    if (j - i + l - k < 2) return 1;                         //@ meet
    const key = (i * cols + k) * rows + j;
    if (known[key] < 0) {
      const right = ways(i, k + 1, j) + ways(i, k + 1, j - 1);
      const down = ways(i + 1, k, j) + ways(i + 1, k, j - 1);
      known[key] = (right + down) % 1000000007;              //@ sum
    }
    return known[key];                                       //@ known
  }
  return ways(0, 0, rows - 1);                               //@ end
}
`,
        java: `
class Solution {
  static int mirrorWalks(String[] hall) {
    int rows = hall.length, cols = hall[0].length();
    int[] known = new int[rows * cols * rows];               // the answer + 1, or 0
    return ways(hall, 0, 0, rows - 1, known);                //@ end
  }

  static int ways(String[] hall, int i, int k, int j, int[] known) {
    int rows = hall.length, cols = hall[0].length(), l = rows + cols - 2 - i - k - j;
    if (i > j || k > l || hall[i].charAt(k) != hall[j].charAt(l)) return 0;   //@ same
    if (j - i + l - k < 2) return 1;                         //@ meet
    int key = (i * cols + k) * rows + j;
    if (known[key] == 0) {
      long sum = (long) ways(hall, i, k + 1, j, known) + ways(hall, i, k + 1, j - 1, known)
          + ways(hall, i + 1, k, j, known) + ways(hall, i + 1, k, j - 1, known);
      known[key] = (int) (sum % 1000000007) + 1;             //@ sum
    }
    return known[key] - 1;                                   //@ known
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

struct Between {
  const vector<string>& hall;
  int rows, cols;
  vector<int> known;

  long long ways(int i, int k, int j) {
    int l = rows + cols - 2 - i - k - j;
    if (i > j || k > l || hall[i][k] != hall[j][l]) return 0;   //@ same
    if (j - i + l - k < 2) return 1;                         //@ meet
    int key = (i * cols + k) * rows + j;
    if (known[key] < 0) {
      long long right = ways(i, k + 1, j) + ways(i, k + 1, j - 1);
      long long down = ways(i + 1, k, j) + ways(i + 1, k, j - 1);
      known[key] = (right + down) % 1000000007;              //@ sum
    }
    return known[key];                                       //@ known
  }
};

int mirrorWalks(const vector<string>& hall) {
  int rows = hall.size(), cols = hall[0].size();
  Between all{hall, rows, cols, vector<int>(rows * cols * rows, -1)};
  return all.ways(0, 0, rows - 1);                           //@ end
}
`,
      },
    },
    {
      id: 'two-walkers',
      name: 'Two walkers from both corners',
      time: 'O(r² · c)', space: 'O(r²)', growth: false,
      cost: 'About (r + c) / 2 steps, and in each at most r · r pairs of rows with four sums. For 120 by 120 there are 292,000 pairs in all. Only the numbers of the last step are kept, two tables of 121 by 121.',
      idea: [
        'Count beginnings and endings together. One walker starts on the upper left tile, the other one on the lower right tile and goes backwards. They step at the same time, and only onto two tiles with the same letter.',
        'After `s` steps the first walker stands on the slanting line where row and column add up to `s`, so its row says where it is. The same is true for the second one. Note for every pair of rows how many pairs of ways lead there.',
        'The first walker came from the left or from above, the second one from the right or from below. So each number is the sum of four numbers from one step before. Pairs that cannot meet any more are left out, and after the last step everything that is left is added up.',
      ],
      right: 'Cut a walk in the middle. Its letters read the same both ways exactly if the beginning and the ending, read from the outside, show the same letters in every step. With an odd number of tiles both halves end on the same tile, with an even number on two neighbours. Such a pair of halves makes exactly one walk, and each walk makes one such pair.',
      use: 'For counting ways whose two ends depend on each other. If the hall has more rows than columns, turn it on its side first, and the tables get smaller.',
      views: { hall: { type: 'grid', label: 'first walker, second walker' }, before: { type: 'grid', label: 'pairs of rows, one step before' }, pairs: { type: 'grid', label: 'pairs of rows now' } },
      *steps({ hall }) {
        const rows = hall.length, cols = hall[0].length, last = rows + cols - 2, layers = layersOf(hall), top = Math.floor(last / 2), all = Object.values(layers.at(-1)).reduce((s, x) => s + x.count, 0) % M
        const table = (list, tone = {}) => ({ rows: upTo(rows).map((i) => upTo(rows).map((j) => list.find((x) => x.i === i && x.j === j)?.count ?? '')), top: upTo(rows), left: upTo(rows), tone })
        const start = layers[0][`0 ${rows - 1}`], c = (x) => hall[x.a[0]][x.a[1]], d = (x) => hall[x.b[0]][x.b[1]]
        yield { at: 'begin', say: last ? `One walker stands on ${c(start)}, the other one on ${d(start)}. ${start.same ? 'The letters are equal: one pair, rows 0 and ' + (rows - 1) : 'The letters differ, so nothing can come of it'}.` : 'There is only one tile, and both stand on it.', vars: { last }, hall: tiles(hall, { now: [start.a], pair: last ? [start.b] : [] }), before: table([]), pairs: table([start], { now: [[0, rows - 1]] }) }
        for (let s = 1; s <= top && start.same; s++) {
          const seen = [], old = Object.values(layers[s - 1])
          for (const x of Object.values(layers[s])) {
            seen.push(x)
            const from = x.from.map(([i, j]) => layers[s - 1][`${i} ${j}`]), one = from.map((y) => y.a), two = from.map((y) => y.b)
            const arrows = [...new Set(one.map(String))].map((p) => [p.split(',').map(Number), x.a]).concat([...new Set(two.map(String))].map((p) => [p.split(',').map(Number), x.b]))
            yield { at: [...(seen.length === 1 ? ['step'] : []), 'same', ...(x.same ? ['add'] : [])], say: `After ${s} step${s > 1 ? 's' : ''}, rows ${x.i} and ${x.j}: ${x.same ? `both read ${c(x)}. ${from.length ? `${from.map((y) => y.count).join(' + ')}${from.length > 1 ? ` = ${x.count}` : ''} way${x.count > 1 ? 's' : ''}` : 'But no pair leads here, 0'}` : `${c(x)} and ${d(x)} differ, 0`}.`, vars: { s, i: x.i, j: x.j }, hall: tiles(hall, { [x.same ? 'now' : 'bad']: [x.a], [x.same ? 'pair' : 'bad']: x.same ? [x.b] : [x.a, x.b] }, x.same ? arrows : []), before: table(old, { pair: x.same ? x.from : [] }), pairs: table(seen, { [x.same ? 'now' : 'bad']: [[x.i, x.j]] }) }
          }
        }
        const ends = Object.values(layers.at(-1)).filter((x) => x.count)
        yield { at: 'end', say: !all ? 'No pair of ways is left, so no walk reads the same both ways: 0.' : `${last % 2 ? 'Both stand side by side' : 'Both stand on the same tile'} now, so the halves fit together. ${ends.length > 1 ? `${ends.map((x) => x.count).join(' + ')} = ` : ''}${all}.`, vars: {}, hall: tiles(hall, { good: ends.flatMap((x) => [x.a, x.b]) }), before: table([]), pairs: table(Object.values(layers.at(-1)), { good: ends.map((x) => [x.i, x.j]) }) }
        return all
      },
      code: {
        python: `
def mirror_walks(hall):
    rows, cols = len(hall), len(hall[0])
    last = rows + cols - 2
    pairs = [[0] * (rows + 1) for i in range(rows + 1)]      # one more row and column of zeros
    pairs[0][rows - 1] = 1 if hall[0][0] == hall[-1][-1] else 0   #@ begin
    for s in range(1, last // 2 + 1):
        more = [[0] * (rows + 1) for i in range(rows + 1)]   #@ step
        for i in range(max(0, s - cols + 1), min(s, rows - 1) + 1):
            letter, here, above = hall[i][s - i], pairs[i], pairs[i - 1]
            for j in range(max(i, rows - 1 - s), min(rows - 1, last - 2 * s + i) + 1):
                if hall[j][last - s - j] == letter:          #@ same
                    total = here[j] + here[j + 1] + above[j] + above[j + 1]
                    more[i][j] = total % 1000000007          #@ add
        pairs = more
    return sum(map(sum, pairs)) % 1000000007                 #@ end
`,
        js: `
function mirrorWalks(hall) {
  const M = 1000000007, rows = hall.length, cols = hall[0].length, last = rows + cols - 2;
  const empty = () => Array.from({ length: rows + 1 }, () => new Array(rows + 1).fill(0));
  let pairs = empty();                                       // one more row and column of zeros
  if (hall[0][0] === hall[rows - 1][cols - 1]) pairs[1][rows - 1] = 1;   //@ begin
  for (let s = 1; 2 * s <= last; s++) {
    const more = empty();                                    //@ step
    for (let i = Math.max(0, s - cols + 1); i <= Math.min(s, rows - 1); i++) {
      const here = pairs[i + 1], above = pairs[i];
      const end = Math.min(rows - 1, last - 2 * s + i);
      for (let j = Math.max(i, rows - 1 - s); j <= end; j++) {
        if (hall[i][s - i] !== hall[j][last - s - j]) continue;   //@ same
        more[i + 1][j] = (here[j] + here[j + 1] + above[j] + above[j + 1]) % M;   //@ add
      }
    }
    pairs = more;
  }
  let all = 0;
  for (const line of pairs) for (const count of line) all = (all + count) % M;
  return all;                                                //@ end
}
`,
        java: `
class Solution {
  static int mirrorWalks(String[] hall) {
    int rows = hall.length, cols = hall[0].length(), last = rows + cols - 2;
    long[][] pairs = new long[rows + 1][rows + 1];           // one more row and column of zeros
    if (hall[0].charAt(0) == hall[rows - 1].charAt(cols - 1)) pairs[1][rows - 1] = 1;   //@ begin
    for (int s = 1; 2 * s <= last; s++) {
      long[][] more = new long[rows + 1][rows + 1];          //@ step
      for (int i = Math.max(0, s - cols + 1); i <= Math.min(s, rows - 1); i++) {
        long[] here = pairs[i + 1], above = pairs[i];
        int end = Math.min(rows - 1, last - 2 * s + i);
        for (int j = Math.max(i, rows - 1 - s); j <= end; j++) {
          if (hall[i].charAt(s - i) != hall[j].charAt(last - s - j)) continue;   //@ same
          more[i + 1][j] = (here[j] + here[j + 1] + above[j] + above[j + 1]) % 1000000007;   //@ add
        }
      }
      pairs = more;
    }
    long all = 0;
    for (long[] line : pairs) for (long count : line) all += count;
    return (int) (all % 1000000007);                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

int mirrorWalks(const vector<string>& hall) {
  int rows = hall.size(), cols = hall[0].size(), last = rows + cols - 2;
  const vector<vector<long long>> empty(rows + 1, vector<long long>(rows + 1, 0));
  auto pairs = empty;                                        // one more row and column of zeros
  if (hall[0][0] == hall[rows - 1][cols - 1]) pairs[1][rows - 1] = 1;   //@ begin
  for (int s = 1; 2 * s <= last; s++) {
    auto more = empty;                                       //@ step
    for (int i = max(0, s - cols + 1); i <= min(s, rows - 1); i++) {
      const auto &here = pairs[i + 1], &above = pairs[i];
      int end = min(rows - 1, last - 2 * s + i);
      for (int j = max(i, rows - 1 - s); j <= end; j++) {
        if (hall[i][s - i] != hall[j][last - s - j]) continue;   //@ same
        more[i + 1][j] = (here[j] + here[j + 1] + above[j] + above[j + 1]) % 1000000007;   //@ add
      }
    }
    pairs = more;
  }
  long long all = 0;
  for (const auto& line : pairs) for (long long count : line) all += count;
  return all % 1000000007;                                   //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Lets the walkers meet on one tile only',
      js: `
function mirrorWalks(hall) {
  const M = 1000000007, rows = hall.length, cols = hall[0].length, known = new Float64Array(rows * cols * rows).fill(-1);
  function ways(i, k, j, l) {
    if (i > j || k > l || hall[i][k] !== hall[j][l]) return 0;
    if (i === j && k === l) return 1;
    const key = (i * cols + k) * rows + j;
    if (known[key] < 0) known[key] = (ways(i, k + 1, j, l - 1) + ways(i, k + 1, j - 1, l) + ways(i + 1, k, j, l - 1) + ways(i + 1, k, j - 1, l)) % M;
    return known[key];
  }
  return ways(0, 0, rows - 1, cols - 1);
}
`,
    },
    {
      name: 'Counts walkers that have passed each other',
      js: `
function mirrorWalks(hall) {
  const M = 1000000007, rows = hall.length, cols = hall[0].length, last = rows + cols - 2;
  const empty = () => Array.from({ length: rows + 1 }, () => new Array(rows + 1).fill(0));
  let pairs = empty();
  if (hall[0][0] === hall[rows - 1][cols - 1]) pairs[1][rows - 1] = 1;
  for (let s = 1; 2 * s <= last; s++) {
    const more = empty();
    for (let i = Math.max(0, s - cols + 1); i <= Math.min(s, rows - 1); i++) {
      const here = pairs[i + 1], above = pairs[i];
      for (let j = Math.max(0, rows - 1 - s); j < rows; j++) {
        if (hall[i][s - i] === hall[j][last - s - j]) more[i + 1][j] = (here[j] + here[j + 1] + above[j] + above[j + 1]) % M;
      }
    }
    pairs = more;
  }
  let all = 0;
  for (let i = 0; i < rows; i++) for (let j = 0; j < rows; j++) if (Math.abs(i - j) <= last % 2) all += pairs[i + 1][j];
  return all % M;
}
`,
    },
    {
      name: 'Counts words instead of walks',
      js: `
function mirrorWalks(hall) {
  const rows = hall.length, cols = hall[0].length, words = new Set();
  function go(r, c, word) {
    if (r === rows || c === cols) return;
    word += hall[r][c];
    if (r === rows - 1 && c === cols - 1) {
      if (words.size < 200000 && word === [...word].reverse().join('')) words.add(word);
      return;
    }
    go(r, c + 1, word);
    go(r + 1, c, word);
  }
  go(0, 0, '');
  return words.size;
}
`,
    },
    {
      name: 'Moves both walkers in the same way',
      js: `
function mirrorWalks(hall) {
  const M = 1000000007, rows = hall.length, cols = hall[0].length, known = new Float64Array(rows * cols * rows).fill(-1);
  function ways(i, k, j, l) {
    if (i > j || k > l || hall[i][k] !== hall[j][l]) return 0;
    if (j - i + l - k < 2) return 1;
    const key = (i * cols + k) * rows + j;
    if (known[key] < 0) known[key] = (ways(i, k + 1, j, l - 1) + ways(i + 1, k, j - 1, l)) % M;
    return known[key];
  }
  return ways(0, 0, rows - 1, cols - 1);
}
`,
    },
    {
      name: 'Does not compare the two corners',
      js: `
function mirrorWalks(hall) {
  const M = 1000000007, rows = hall.length, cols = hall[0].length, known = new Float64Array(rows * cols * rows).fill(-1);
  function ways(i, k, j, l) {
    if (i > j || k > l) return 0;
    if (i + k > 0 && hall[i][k] !== hall[j][l]) return 0;
    if (j - i + l - k < 2) return 1;
    const key = (i * cols + k) * rows + j;
    if (known[key] < 0) known[key] = (ways(i, k + 1, j, l - 1) + ways(i, k + 1, j - 1, l) + ways(i + 1, k, j, l - 1) + ways(i + 1, k, j - 1, l)) % M;
    return known[key];
  }
  return ways(0, 0, rows - 1, cols - 1);
}
`,
    },
    {
      name: 'Takes the remainder only at the end',
      js: `
function mirrorWalks(hall) {
  const rows = hall.length, cols = hall[0].length, known = new Float64Array(rows * cols * rows).fill(-1);
  function ways(i, k, j, l) {
    if (i > j || k > l || hall[i][k] !== hall[j][l]) return 0;
    if (j - i + l - k < 2) return 1;
    const key = (i * cols + k) * rows + j;
    if (known[key] < 0) known[key] = ways(i, k + 1, j, l - 1) + ways(i, k + 1, j - 1, l) + ways(i + 1, k, j, l - 1) + ways(i + 1, k, j - 1, l);
    return known[key];
  }
  return ways(0, 0, rows - 1, cols - 1) % 1000000007;
}
`,
    },
  ],
  mistakes: [
    { title: 'Waiting for one tile in the middle', text: 'Only walks with an odd number of tiles have one. If rows and columns together are odd, the two walkers end on neighbours, and such a pair has to count as well.', wrong: 'Lets the walkers meet on one tile only', shows: { hall: ['mum', 'sum'] } },
    { title: 'Counting pairs that have passed each other', text: 'At the end the second walker must stand on the same tile, on the right of the first one or below it. A pair whose rows differ by one the other way round has walked past, and no walk goes through both tiles.', wrong: 'Counts walkers that have passed each other', shows: { hall: ['uum', 'msu'] } },
    { title: 'Counting words', text: 'The question is about walks. Many walks can read the same word, and each of them counts. So numbers have to be added and not words collected.', wrong: 'Counts words instead of walks', shows: { hall: ['sss', 'sss'] } },
    { title: 'Letting both take the same kind of step', text: 'The walk does not have to look like its own mirror image, only its letters do. While the first walker goes to the right, the second one may go up or to the left.', wrong: 'Moves both walkers in the same way', shows: { hall: ['um', 'uu'] } },
  ],
  questions: [
    { q: 'Why are two rows enough to say where both walkers are?', a: 'Both have made `s` steps. The first one started at row 0 and column 0, so row and column add up to `s`. The second one is `s` steps away from the last tile. In both cases the column follows from the row.' },
    { q: 'Why not start in the middle and go outwards?', a: 'That works too. Then every tile on the slanting line in the middle starts with 1, or every pair of neighbours there with the same letter, and the walkers go apart. There are just as many pairs, and the answer is the number at the two corners.' },
    { q: 'Could each walker be counted alone and the numbers multiplied?', a: 'No. The two ways have to show the same letters in every step, so they depend on each other. Only the walkers together know whether they fit.' },
    { q: 'What changes if slanting steps are allowed as well?', a: 'Then walks have different lengths, and two walkers with the same number of steps can stand on many slanting lines. The column no longer follows from the row, so the table needs all four numbers.' },
    { q: 'What if the first word in the alphabet is wanted instead of the number?', a: 'Go from the middle outwards first and mark each pair from which the walk can still be finished. Then start at the corners and keep in each step only the marked pairs with the smallest letter. These letters are the first half of the word. Without the marks the smallest letter can lead to a dead end.' },
  ],
  related: ['count-palindromes-inside-a-text', 'two-walkers-collect-in-one-grid'],
}
