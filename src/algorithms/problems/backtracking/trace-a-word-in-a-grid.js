const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const spot = ([r, c]) => `row ${r}, column ${c}`
const links = (way) => way.slice(1).map((to, i) => [way[i], to])
const tilesOf = (grid) => grid.map((row) => [...row])
const tiles = (n) => (n === 1 ? '1 tile' : `${n} tiles`)
const count = (text) => { const out = new Map(); for (const x of text) out.set(x, (out.get(x) ?? 0) + 1); return out }
// The tiles above, on the right, below and on the left
const around = (grid, [r, c]) => [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]].filter(([y, x]) => grid[y]?.[x] !== undefined)

// The search of the second and the third approach, step by step
function* walkAlong(grid, word, draw) {
  const way = [], on = (at) => way.some((q) => q.join() === at.join())
  function* walk(at) {
    way.push(at)
    const k = way.length, next = word[k]
    if (k === word.length) {
      yield draw('found', `${k > 1 ? `The ${word[k - 1]} at ${spot(at)} is the last letter` : `${spot(at)} holds ${word}, and that is the whole word`}. No tile was used twice, so the answer is true.`.replace(/^row/, 'Row'), way, 'good', k)
      return true
    }
    const fits = around(grid, at).filter((q) => !on(q) && grid[q[0]][q[1]] === next)
    yield draw('step', k === 1 ? `Begin with the ${word[0]} at ${spot(at)} and mark it. Now ${/[AEFHILMNORSX]/.test(next) ? 'an' : 'a'} ${next} is needed beside it.` : `The ${word[k - 1]} at ${spot(at)} is free. Mark it and look for ${/[AEFHILMNORSX]/.test(next) ? 'an' : 'a'} ${next}.`, way, 'now', k)
    for (const q of fits) if (yield* walk(q)) return true
    yield draw('back', `${fits.length ? `No way leads on from ${spot(at)}` : `No free tile beside ${spot(at)} holds ${/[AEFHILMNORSX]/.test(next) ? 'an' : 'a'} ${next}`}. Take its mark off ${k === 1 ? `and look for another ${word[0]} to begin with` : `and go back to the ${word[k - 2]} before it`}.`, way, 'bad', k)
    way.pop()
    return false
  }
  for (const r of range(0, grid.length)) for (const c of range(0, grid[0].length)) if (grid[r][c] === word[0] && (yield* walk([r, c]))) return true
  yield draw('none', `${count(grid.join('')).has(word[0]) ? `Every ${word[0]} has been tried as the beginning` : `There is no ${word[0]} to begin with`}. The answer is false.`, [], 'bad', 0)
  return false
}

export default {
  rank: 79,
  title: 'Trace a word in a grid of letters',
  also: ['word search', 'find a word in a grid', 'word search with backtracking'],
  level: 'medium',
  sections: ['matrices'],
  tags: ['backtracking', 'depth-first search', 'matrix'],
  topics: ['graph-traversal', 'stacks'],
  about: 'Can a word be traced from cell to neighbouring cell of a letter grid without using any cell twice?',

  task: [
    'A courtyard is paved with letter tiles, given as the rows of `grid`. A child hops from tile to tile and wants to spell a `word`. It may begin anywhere, and each hop leads to the next tile above, below, on the left or on the right.',
    'Return true if the child can hop the word letter by letter, otherwise false. No tile may be stepped on twice. Diagonal hops are not allowed.',
  ],
  call: {
    name: 'canTrace',
    takes: {
      grid: { type: 'string[]', label: 'Rows of letters', least: 1, upTo: 6, most: 5 },
      word: { type: 'string', label: 'Word', least: 1, upTo: 10, most: 7, letters: 'A-Z', lettersSay: 'only capital letters from A to Z' },
    },
    gives: 'bool',
    valid({ grid }) {
      if (grid.some((row) => !/^[A-Z]{1,6}$/.test(row))) return 'Rows of letters: 1 to 6 capital letters in each row.'
      if (grid.some((row) => row.length !== grid[0].length)) return 'Rows of letters: all rows need the same length.'
    },
  },
  examples: [
    { in: { grid: ['NESA', 'ECCO', 'ROOC'], word: 'COCOA' }, out: true, why: 'Begin at row 1, column 2. Go down to the O, right to the C, up to the O and up to the A.' },
    { in: { grid: ['CAT', 'OWL'], word: 'WOW' }, out: false, why: 'From the W you reach the O, but there is only one W. It would have to be used twice.' },
    { in: { grid: ['CAT', 'OWL'], word: 'COAT' }, out: false, why: 'C and O are neighbours, and so are A and T. But O and A touch only at a corner.' },
  ],
  limits: [
    { is: '1 to 6 rows of 1 to 6 letters', so: 'With 36 tiles you may begin at any of them, and after that there are up to three ways on from every tile.', met: ({ grid }) => grid.length === 6 && grid[0].length === 6 },
    { is: 'A word of 1 to 10 letters', so: 'On 6 by 6 tiles there are 82,032 ways that are 10 tiles long. Most of them are wrong from the second letter on.' },
  ],
  hints: [
    'How would you do it with a finger on paper? Where do you begin, and what do you do when no neighbour holds the next letter?',
    'You have to know which tiles are on the way at the moment. What must happen to these marks when you go back?',
    'Write a function that gets a tile and the place in the word, and says whether the rest of the word can be hopped from there.',
  ],
  asks: {
    views: { grid: { type: 'grid', look: 'map', label: 'grid' }, word: { type: 'row', label: 'word' } },
    *steps({ grid, word }) {
      const draw = (say, way = [], look = 'now', n = way.length) => ({ say, grid: { rows: tilesOf(grid), tone: { [look]: way }, arrows: links(way) }, word: { cells: word, tone: { [look]: range(0, n) } } })
      yield draw('There are 12 letter tiles. Can you hop from tile to tile and spell COCOA?')
      yield draw('A hop leads up, right, down or left. From this C you can reach S, O, O and C.', [[1, 2]], 'now', 0)
      yield draw('A diagonal hop from the C to the A does not count: they touch only at a corner.', [[1, 2], [0, 3]], 'bad', 0)
      yield draw('This C and this O could go to and fro, but no tile may be used twice.', [[1, 2], [1, 3]], 'bad', 0)
      yield draw('These five tiles spell COCOA, each of them used once. The answer is true.', [[1, 2], [2, 2], [2, 3], [1, 3], [0, 3]], 'good')
    },
  },
  hidden: [
    { name: 'One tile, the right letter', in: { grid: ['A'], word: 'A' }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'A second one is there, but too far away', in: { grid: ['ABXA'], word: 'ABA' }, breaks: 'Code that steps on the same tile twice.', catches: ['Steps on the same tile twice'] },
    { name: 'Longer than there are tiles', in: { grid: ['AB'], word: 'ABAB' }, breaks: 'Code that steps on the same tile twice.', catches: ['Steps on the same tile twice'] },
    { name: 'Two neighbours fit, one leads on', in: { grid: ['XBX', 'XAX', 'XBC'], word: 'ABC' }, breaks: 'Code that follows only the first neighbour that fits.', catches: ['Follows only the first neighbour that fits'] },
    { name: 'A wrong turn uses tiles needed later', in: { grid: ['ABC', 'BAA'], word: 'ABABC' }, breaks: 'Code that leaves the marks on when it goes back.', catches: ['Leaves the marks on when it goes back', 'Follows only the first neighbour that fits'] },
    { name: 'Another wrong turn', in: { grid: ['BBB', 'ABD', 'BCD'], word: 'ABCBD' }, breaks: 'Code that leaves the marks on when it goes back, or that follows only the first neighbour that fits.', catches: ['Leaves the marks on when it goes back', 'Follows only the first neighbour that fits'] },
    { name: 'A spiral over all tiles', in: { grid: ['SPI', 'LAR', 'SDE'], word: 'SPIREDSLA' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'Only a corner away', in: { grid: ['AXX', 'XBX', 'XXC'], word: 'ABC' }, breaks: 'Code that hops diagonally as well.', catches: ['Hops diagonally as well'] },
    { name: '36 equal tiles, the last letter missing', in: { grid: Array(6).fill('AAAAAA'), word: 'AAAAAAAAAB' }, breaks: 'Code that hops diagonally as well.', catches: ['Hops diagonally as well'] },
    { name: '36 tiles, the only B in the last corner', in: { grid: [...Array(5).fill('AAAAAA'), 'AAAAAB'], word: 'AAAAAAAAAB' }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
  ],
  random(r) {
    const cols = r.int(1, 4), letters = r.pick(['AB', 'AB', 'ABC'])
    return { grid: r.list(r.int(1, 3), () => r.word(cols, letters)), word: r.word(r.int(1, 6), letters) }
  },

  approaches: [
    {
      id: 'read-at-the-end',
      name: 'Try every way, read it at the end',
      time: 'O(k · r · c · 3ᵏ)', space: 'O(r · c + k²)',
      cost: 'r and c are the rows and columns, k is the length of the word. From each tile there are up to three ways on, since you come from the fourth. Every way is read once at its end, k letters long, and each open call keeps its own beginning.',
      idea: [
        'Begin at every tile in turn. Go on to each neighbour that is not on the way yet, until the way is as long as the word. Then read the letters and compare.',
        'After that go back one tile, take its mark off, and try the next neighbour.',
      ],
      right: 'All ways of the right length without a repeated tile are built, whatever letters lie on them. If the word can be hopped, its way is one of them, and it is recognised at the end. If none reads like the word, there is no such way.',
      use: 'Only for a first version or for checking. It walks on for a long time after the first letter was already wrong.',
      views: { grid: { type: 'grid', look: 'map', label: 'one of the ways' }, read: { type: 'row', label: 'letters on this way' } },
      *steps({ grid, word }) {
        const k = word.length, starts = range(0, grid.length).flatMap((r) => range(0, grid[0].length).map((c) => [r, c]))
        const spell = (way) => way.map(([r, c]) => grid[r][c]).join('')
        const like = (text) => { let n = 0; while (n < k && text[n] === word[n]) n++; return n }
        const draw = (at, say, way, look, start) => ({ at, say, vars: { word, ...(start ? { r: start[0], c: start[1] } : {}) }, grid: { rows: tilesOf(grid), tone: { [look]: way }, arrows: links(way) }, read: { cells: spell(way), tone: { good: range(0, like(spell(way))), bad: range(like(spell(way)), way.length) } } })
        yield draw('start', `Every way over ${tiles(k)} will be tried, from each of the ${starts.length} tiles. Only the finished way is compared with ${word}.`, [], 'now')
        for (const start of starts) {
          let ways = 0, best = null
          const go = (way) => {
            if (way.length === k) {
              ways++
              if (!best || like(spell(way)) > like(spell(best))) best = way
              return spell(way) === word
            }
            return around(grid, way.at(-1)).some((q) => !way.some((p) => p.join() === q.join()) && go([...way, q]))
          }
          const found = go([start])
          if (found) { yield draw(['go', 'read'], `From ${spot(start)}, way number ${ways} reads ${word}. The answer is true.`, best, 'good', start); return true }
          yield best
            ? draw(['go', 'read'], ways === 1 ? `From ${spot(start)} there is one way over ${tiles(k)}. It reads ${spell(best)}, not ${word}.` : `From ${spot(start)} there are ${ways} ways over ${tiles(k)}. None reads ${word}, this one reads ${spell(best)}.`, best, 'now', start)
            : draw('go', `From ${spot(start)} no way is ${tiles(k)} long. You run out of free neighbours before.`, [start], 'gone', start)
        }
        yield draw('none', `All ways from all tiles have been read. ${word} was not among them, so the answer is false.`, [], 'now')
        return false
      },
      code: {
        python: `
def can_trace(grid, word):
    rows, cols = len(grid), len(grid[0])
    used = [[False] * cols for _ in range(rows)]

    def walk(r, c, text):
        if not (0 <= r < rows and 0 <= c < cols) or used[r][c]:
            return False
        text += grid[r][c]
        if len(text) == len(word):
            return text == word                          #@ read
        used[r][c] = True
        done = (walk(r - 1, c, text) or walk(r, c + 1, text)   #@ go
                or walk(r + 1, c, text) or walk(r, c - 1, text))
        used[r][c] = False
        return done

    for r in range(rows):
        for c in range(cols):
            if walk(r, c, ""):                           #@ start
                return True
    return False                                         #@ none
`,
        js: `
function canTrace(grid, word) {
  const rows = grid.length, cols = grid[0].length;
  const used = grid.map(() => Array(cols).fill(false));

  function walk(r, c, text) {
    if (r < 0 || c < 0 || r === rows || c === cols || used[r][c]) return false;
    text += grid[r][c];
    if (text.length === word.length) return text === word;   //@ read
    used[r][c] = true;
    const done = walk(r - 1, c, text) || walk(r, c + 1, text)   //@ go
      || walk(r + 1, c, text) || walk(r, c - 1, text);
    used[r][c] = false;
    return done;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (walk(r, c, "")) return true;                   //@ start
    }
  }
  return false;                                          //@ none
}
`,
        java: `
class Solution {
  static boolean canTrace(String[] grid, String word) {
    boolean[][] used = new boolean[grid.length][grid[0].length()];
    for (int r = 0; r < grid.length; r++) {
      for (int c = 0; c < grid[0].length(); c++) {
        if (walk(grid, word, r, c, "", used)) return true;   //@ start
      }
    }
    return false;                                        //@ none
  }

  static boolean walk(String[] grid, String word, int r, int c, String text,
                      boolean[][] used) {
    if (r < 0 || c < 0 || r == grid.length || c == grid[0].length()) return false;
    if (used[r][c]) return false;
    text += grid[r].charAt(c);
    if (text.length() == word.length()) return text.equals(word);   //@ read
    used[r][c] = true;
    boolean done = walk(grid, word, r - 1, c, text, used)   //@ go
        || walk(grid, word, r, c + 1, text, used)
        || walk(grid, word, r + 1, c, text, used)
        || walk(grid, word, r, c - 1, text, used);
    used[r][c] = false;
    return done;
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool walk(const vector<string>& grid, const string& word, int r, int c, string text,
          vector<vector<bool>>& used) {
  int rows = grid.size(), cols = grid[0].size();
  if (r < 0 || c < 0 || r == rows || c == cols || used[r][c]) return false;
  text += grid[r][c];
  if (text.size() == word.size()) return text == word;   //@ read
  used[r][c] = true;
  bool done = walk(grid, word, r - 1, c, text, used)   //@ go
      || walk(grid, word, r, c + 1, text, used)
      || walk(grid, word, r + 1, c, text, used)
      || walk(grid, word, r, c - 1, text, used);
  used[r][c] = false;
  return done;
}

bool canTrace(const vector<string>& grid, const string& word) {
  int rows = grid.size(), cols = grid[0].size();
  vector<vector<bool>> used(rows, vector<bool>(cols, false));
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (walk(grid, word, r, c, "", used)) return true;   //@ start
    }
  }
  return false;                                          //@ none
}
`,
      },
    },
    {
      id: 'stop-at-a-wrong-letter',
      name: 'Stop at the first wrong letter',
      time: 'O(r · c · 3ᵏ)', space: 'O(r · c)',
      cost: 'With r rows, c columns and k letters the bound is almost as before, and a grid of equal letters really gets there. In a grid of mixed letters nearly every way ends after one or two hops.',
      idea: [
        'Compare the letter at every hop, not at the end. A tile is entered only if it holds the next letter of the word and is not on the way already.',
        'Mark each tile you stand on. When none of the neighbours leads to the end, take the mark off and go back to the tile before. Another way may still need this tile.',
      ],
      right: 'A way whose first letters do not match can never become the word, so leaving it early loses nothing. All other ways are followed to the end. A mark is there exactly as long as the tile is on the current way: no tile is used twice, and none stays blocked for a later attempt.',
      use: 'The usual answer. The same pattern finds a way through a maze, or places pieces on a board: go one step, try the rest, and undo the step.',
      views: { grid: { type: 'grid', look: 'map', label: 'grid, with the marked tiles' }, word: { type: 'row', label: 'word' } },
      *steps({ grid, word }) {
        return yield* walkAlong(grid, word, (at, say, way, look, k) => ({ at, say, vars: at === 'none' ? {} : { k: k - 1 }, grid: { rows: tilesOf(grid), tone: { [look === 'good' ? 'good' : 'now']: way, ...(look === 'bad' ? { bad: way.slice(-1) } : {}) }, arrows: links(way) }, word: { cells: word, tone: { [look === 'good' ? 'good' : 'kept']: range(0, k) } } }))
      },
      code: {
        python: `
def can_trace(grid, word):
    rows, cols = len(grid), len(grid[0])
    used = [[False] * cols for _ in range(rows)]

    def walk(r, c, k):
        if not (0 <= r < rows and 0 <= c < cols):
            return False
        if used[r][c] or grid[r][c] != word[k]:
            return False
        if k == len(word) - 1:
            return True                                  #@ found
        used[r][c] = True                                #@ step
        done = (walk(r - 1, c, k + 1) or walk(r, c + 1, k + 1)
                or walk(r + 1, c, k + 1) or walk(r, c - 1, k + 1))
        used[r][c] = False                               #@ back
        return done

    for r in range(rows):
        for c in range(cols):
            if walk(r, c, 0):
                return True
    return False                                         #@ none
`,
        js: `
function canTrace(grid, word) {
  const rows = grid.length, cols = grid[0].length;
  const used = grid.map(() => Array(cols).fill(false));

  function walk(r, c, k) {
    if (r < 0 || c < 0 || r === rows || c === cols) return false;
    if (used[r][c] || grid[r][c] !== word[k]) return false;
    if (k === word.length - 1) return true;              //@ found
    used[r][c] = true;                                   //@ step
    const done = walk(r - 1, c, k + 1) || walk(r, c + 1, k + 1)
      || walk(r + 1, c, k + 1) || walk(r, c - 1, k + 1);
    used[r][c] = false;                                  //@ back
    return done;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (walk(r, c, 0)) return true;
    }
  }
  return false;                                          //@ none
}
`,
        java: `
class Solution {
  static boolean canTrace(String[] grid, String word) {
    boolean[][] used = new boolean[grid.length][grid[0].length()];
    for (int r = 0; r < grid.length; r++) {
      for (int c = 0; c < grid[0].length(); c++) {
        if (walk(grid, word, r, c, 0, used)) return true;
      }
    }
    return false;                                        //@ none
  }

  static boolean walk(String[] grid, String word, int r, int c, int k, boolean[][] used) {
    if (r < 0 || c < 0 || r == grid.length || c == grid[0].length()) return false;
    if (used[r][c] || grid[r].charAt(c) != word.charAt(k)) return false;
    if (k == word.length() - 1) return true;             //@ found
    used[r][c] = true;                                   //@ step
    boolean done = walk(grid, word, r - 1, c, k + 1, used)
        || walk(grid, word, r, c + 1, k + 1, used)
        || walk(grid, word, r + 1, c, k + 1, used)
        || walk(grid, word, r, c - 1, k + 1, used);
    used[r][c] = false;                                  //@ back
    return done;
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

bool walk(const vector<string>& grid, const string& word, int r, int c, int k,
          vector<vector<bool>>& used) {
  int rows = grid.size(), cols = grid[0].size();
  if (r < 0 || c < 0 || r == rows || c == cols) return false;
  if (used[r][c] || grid[r][c] != word[k]) return false;
  if (k == (int)word.size() - 1) return true;            //@ found
  used[r][c] = true;                                     //@ step
  bool done = walk(grid, word, r - 1, c, k + 1, used)
      || walk(grid, word, r, c + 1, k + 1, used)
      || walk(grid, word, r + 1, c, k + 1, used)
      || walk(grid, word, r, c - 1, k + 1, used);
  used[r][c] = false;                                    //@ back
  return done;
}

bool canTrace(const vector<string>& grid, const string& word) {
  int rows = grid.size(), cols = grid[0].size();
  vector<vector<bool>> used(rows, vector<bool>(cols, false));
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (walk(grid, word, r, c, 0, used)) return true;
    }
  }
  return false;                                          //@ none
}
`,
      },
    },
    {
      id: 'count-first',
      name: 'Count the letters, begin at the rarer end',
      time: 'O(r · c · 3ᵏ)', space: 'O(r · c)',
      cost: 'Counting looks once at each of the r · c tiles and k letters. The search behind it has the same bound as before, but it often begins at fewer tiles or does not begin at all.',
      idea: [
        'First count how often each letter lies on the ground. If the word needs a letter more often than it is there, the answer is false without a single hop.',
        'A way can be walked in both directions. So compare the first and the last letter of the word. If the last one is rarer, turn the word around and search for it from its end. Then there are fewer tiles to begin with.',
      ],
      right: 'The word takes a tile of its own for each letter, so with too few tiles of a letter it cannot be laid. Turning the word around changes no answer: the same tiles in the opposite order spell the turned word, and neighbours stay neighbours. The search itself is the one from before.',
      use: 'When many words are asked for in the same grid, or when grids hold many equal letters. A cheap test before an expensive search is nearly always worth it.',
      views: { grid: { type: 'grid', look: 'map', label: 'grid, with the marked tiles' }, word: { type: 'row', label: 'word' }, letters: { type: 'grid', label: 'how often each letter is needed and there' } },
      *steps({ grid, word: given }) {
        let word = given
        const there = count(grid.join('')), needed = count(given), names = [...needed.keys()]
        const table = (n, bad) => ({ rows: [names.map((x, i) => (i <= n ? needed.get(x) : '')), names.map((x, i) => (i <= n ? there.get(x) ?? 0 : ''))], top: names, left: ['needed', 'there'], tone: { [bad ? 'bad' : 'now']: n < names.length ? [[0, n], [1, n]] : [] } })
        const plain = { rows: tilesOf(grid) }
        for (const [n, x] of names.entries()) {
          const has = there.get(x) ?? 0, needs = needed.get(x), short = needs > has
          yield {
            at: short ? ['count', 'short'] : 'count', say: short ? `The word needs ${needs} ${needs === 1 ? 'tile' : 'tiles'} with ${x}, but ${has ? `only ${has} ${has === 1 ? 'is' : 'are'}` : 'none is'} there. The answer is false without a hop.` : `The word needs ${needs} ${needs === 1 ? 'tile' : 'tiles'} with ${x}, and ${has} ${has === 1 ? 'is' : 'are'} there. That is enough.`,
            vars: {}, grid: { ...plain, tone: { [short ? 'bad' : 'now']: tilesOf(grid).flatMap((row, r) => row.flatMap((y, c) => (y === x ? [[r, c]] : []))) } }, word: { cells: word, tone: { [short ? 'bad' : 'now']: range(0, word.length).filter((i) => word[i] === x) } }, letters: table(n, short),
          }
          if (short) return false
        }
        const first = there.get(word[0]), last = there.get(word.at(-1))
        if (first > last) word = [...word].reverse().join('')
        yield { at: first > last ? ['turn', 'flip'] : 'turn', say: first > last ? `There are ${tiles(first)} to begin with ${given[0]}, but only ${last} with ${given.at(-1)}. So search for the word from its end: ${word}.` : `Beginning at the end would not help: there ${last === 1 ? 'is' : 'are'} ${tiles(last)} with ${given.at(-1)} and ${first} with ${given[0]}. Keep the word as it is.`, vars: { word }, grid: { ...plain, tone: {} }, word: { cells: word, tone: { now: [0] } }, letters: table(names.length) }
        return yield* walkAlong(grid, word, (at, say, way, look, k) => ({ at, say, vars: { word, ...(at !== 'none' && { k: k - 1 }) }, grid: { rows: tilesOf(grid), tone: { [look === 'good' ? 'good' : 'now']: way, ...(look === 'bad' ? { bad: way.slice(-1) } : {}) }, arrows: links(way) }, word: { cells: word, tone: { [look === 'good' ? 'good' : 'kept']: range(0, k) } } }))
      },
      code: {
        python: `
from collections import Counter

def can_trace(grid, word):
    there = Counter("".join(grid))
    for letter, needed in Counter(word).items():
        if needed > there[letter]:                       #@ count
            return False                                 #@ short
    if there[word[0]] > there[word[-1]]:                 #@ turn
        word = word[::-1]                                #@ flip

    rows, cols = len(grid), len(grid[0])
    used = [[False] * cols for _ in range(rows)]

    def walk(r, c, k):
        if not (0 <= r < rows and 0 <= c < cols):
            return False
        if used[r][c] or grid[r][c] != word[k]:
            return False
        if k == len(word) - 1:
            return True                                  #@ found
        used[r][c] = True                                #@ step
        done = (walk(r - 1, c, k + 1) or walk(r, c + 1, k + 1)
                or walk(r + 1, c, k + 1) or walk(r, c - 1, k + 1))
        used[r][c] = False                               #@ back
        return done

    for r in range(rows):
        for c in range(cols):
            if walk(r, c, 0):
                return True
    return False                                         #@ none
`,
        js: `
function countLetters(text) {
  const count = new Map();
  for (const letter of text) count.set(letter, (count.get(letter) ?? 0) + 1);
  return count;
}

function canTrace(grid, word) {
  const there = countLetters(grid.join(""));
  for (const [letter, needed] of countLetters(word)) {
    if (needed > (there.get(letter) ?? 0)) return false;   //@ count short
  }
  if (there.get(word[0]) > there.get(word[word.length - 1])) {   //@ turn
    word = [...word].reverse().join("");                 //@ flip
  }

  const rows = grid.length, cols = grid[0].length;
  const used = grid.map(() => Array(cols).fill(false));

  function walk(r, c, k) {
    if (r < 0 || c < 0 || r === rows || c === cols) return false;
    if (used[r][c] || grid[r][c] !== word[k]) return false;
    if (k === word.length - 1) return true;              //@ found
    used[r][c] = true;                                   //@ step
    const done = walk(r - 1, c, k + 1) || walk(r, c + 1, k + 1)
      || walk(r + 1, c, k + 1) || walk(r, c - 1, k + 1);
    used[r][c] = false;                                  //@ back
    return done;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (walk(r, c, 0)) return true;
    }
  }
  return false;                                          //@ none
}
`,
        java: `
class Solution {
  static int[] countLetters(String text) {
    int[] count = new int[26];
    for (char letter : text.toCharArray()) count[letter - 'A']++;
    return count;
  }

  static boolean canTrace(String[] grid, String word) {
    int[] there = countLetters(String.join("", grid)), needed = countLetters(word);
    for (int i = 0; i < 26; i++) {
      if (needed[i] > there[i]) return false;            //@ count short
    }
    char first = word.charAt(0), last = word.charAt(word.length() - 1);
    if (there[first - 'A'] > there[last - 'A']) {        //@ turn
      word = new StringBuilder(word).reverse().toString();   //@ flip
    }
    boolean[][] used = new boolean[grid.length][grid[0].length()];
    for (int r = 0; r < grid.length; r++) {
      for (int c = 0; c < grid[0].length(); c++) {
        if (walk(grid, word, r, c, 0, used)) return true;
      }
    }
    return false;                                        //@ none
  }

  static boolean walk(String[] grid, String word, int r, int c, int k, boolean[][] used) {
    if (r < 0 || c < 0 || r == grid.length || c == grid[0].length()) return false;
    if (used[r][c] || grid[r].charAt(c) != word.charAt(k)) return false;
    if (k == word.length() - 1) return true;             //@ found
    used[r][c] = true;                                   //@ step
    boolean done = walk(grid, word, r - 1, c, k + 1, used)
        || walk(grid, word, r, c + 1, k + 1, used)
        || walk(grid, word, r + 1, c, k + 1, used)
        || walk(grid, word, r, c - 1, k + 1, used);
    used[r][c] = false;                                  //@ back
    return done;
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

bool walk(const vector<string>& grid, const string& word, int r, int c, int k,
          vector<vector<bool>>& used) {
  int rows = grid.size(), cols = grid[0].size();
  if (r < 0 || c < 0 || r == rows || c == cols) return false;
  if (used[r][c] || grid[r][c] != word[k]) return false;
  if (k == (int)word.size() - 1) return true;            //@ found
  used[r][c] = true;                                     //@ step
  bool done = walk(grid, word, r - 1, c, k + 1, used)
      || walk(grid, word, r, c + 1, k + 1, used)
      || walk(grid, word, r + 1, c, k + 1, used)
      || walk(grid, word, r, c - 1, k + 1, used);
  used[r][c] = false;                                    //@ back
  return done;
}

bool canTrace(const vector<string>& grid, string word) {
  vector<int> there(26, 0), needed(26, 0);
  for (const string& row : grid) {
    for (char letter : row) there[letter - 'A']++;
  }
  for (char letter : word) needed[letter - 'A']++;
  for (int i = 0; i < 26; i++) {
    if (needed[i] > there[i]) return false;              //@ count short
  }
  if (there[word.front() - 'A'] > there[word.back() - 'A']) {   //@ turn
    reverse(word.begin(), word.end());                   //@ flip
  }

  int rows = grid.size(), cols = grid[0].size();
  vector<vector<bool>> used(rows, vector<bool>(cols, false));
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) {
      if (walk(grid, word, r, c, 0, used)) return true;
    }
  }
  return false;                                          //@ none
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Steps on the same tile twice',
      js: `
function canTrace(grid, word) {
  const walk = (r, c, k) => {
    if (k === word.length) return true;
    if (grid[r]?.[c] !== word[k]) return false;
    return walk(r - 1, c, k + 1) || walk(r, c + 1, k + 1) || walk(r + 1, c, k + 1) || walk(r, c - 1, k + 1);
  };
  return grid.some((row, r) => [...row].some((_, c) => walk(r, c, 0)));
}
`,
    },
    {
      name: 'Leaves the marks on when it goes back',
      js: `
function canTrace(grid, word) {
  const search = (r0, c0) => {
    const used = new Set();
    const walk = (r, c, k) => {
      if (grid[r]?.[c] !== word[k] || used.has(r + "," + c)) return false;
      if (k === word.length - 1) return true;
      used.add(r + "," + c);
      return walk(r - 1, c, k + 1) || walk(r, c + 1, k + 1) || walk(r + 1, c, k + 1) || walk(r, c - 1, k + 1);
    };
    return walk(r0, c0, 0);
  };
  return grid.some((row, r) => [...row].some((_, c) => search(r, c)));
}
`,
    },
    {
      name: 'Hops diagonally as well',
      js: `
function canTrace(grid, word) {
  const used = new Set();
  const walk = (r, c, k) => {
    if (grid[r]?.[c] !== word[k] || used.has(r + "," + c)) return false;
    if (k === word.length - 1) return true;
    used.add(r + "," + c);
    let done = false;
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if ((y || x) && !done) done = walk(r + y, c + x, k + 1);
    used.delete(r + "," + c);
    return done;
  };
  return grid.some((row, r) => [...row].some((_, c) => walk(r, c, 0)));
}
`,
    },
    {
      name: 'Follows only the first neighbour that fits',
      js: `
function canTrace(grid, word) {
  const hop = (r, c) => {
    if (grid[r][c] !== word[0]) return false;
    const used = new Set([r + "," + c]);
    for (let k = 1; k < word.length; k++) {
      const next = [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]].find(([y, x]) => grid[y]?.[x] === word[k] && !used.has(y + "," + x));
      if (!next) return false;
      [r, c] = next;
      used.add(r + "," + c);
    }
    return true;
  };
  return grid.some((row, r) => [...row].some((_, c) => hop(r, c)));
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting which tiles are used', text: 'Without marks the way may turn round and step on the tile it came from. Then WOW is found although there is only one W.', wrong: 'Steps on the same tile twice', shows: { grid: ['CAT', 'OWL'], word: 'WOW' } },
    { title: 'Leaving the marks on', text: 'After a wrong turn the tiles behind it are free again. If their marks stay, the right way finds them blocked. In the first example the O on the right is entered too early and is needed again later.', wrong: 'Leaves the marks on when it goes back', shows: { grid: ['NESA', 'ECCO', 'ROOC'], word: 'COCOA' } },
    { title: 'Deciding for the first tile that fits', text: 'Two neighbours can hold the same letter, and only one of them leads to the end. If the first one fails, the other has to be tried.', wrong: 'Follows only the first neighbour that fits', shows: { grid: ['XBX', 'XAX', 'XBC'], word: 'ABC' } },
    { title: 'Counting corners as neighbours', text: 'Two loops from -1 to 1 give eight neighbours. Here only four count, those that share a whole side.', wrong: 'Hops diagonally as well', shows: { grid: ['CAT', 'OWL'], word: 'COAT' } },
  ],
  questions: [
    { q: 'Can I mark the tiles in the grid itself?', a: 'Yes. Replace the letter by a sign that is in no word, such as a dot, and put the letter back when you leave the tile. That saves the second table. The grid is changed for a while, so nobody else may read it at the same time.' },
    { q: 'Why does breadth-first search not work here?', a: 'It marks a tile once for all ways together. Here each way needs its own marks, because a tile that is used on one way is free on another. Every waiting way would have to carry its list of tiles along.' },
    { q: 'What if I have to find many words in the same grid?', a: 'Put all the words into a tree of letters and walk through grid and tree together. Words with the same beginning then share their first hops, and a way ends as soon as no word begins like that.' },
    { q: 'How long can the word be?', a: 'That depends on the grid. With mixed letters even long words are quick, because wrong ways end early. With many equal letters each further letter can multiply the work by up to three.' },
  ],
  related: ['place-n-queens', 'all-valid-rows-of-brackets'],
}
