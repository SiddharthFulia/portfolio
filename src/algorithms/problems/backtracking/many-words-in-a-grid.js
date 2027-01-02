const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const spot = ([r, c]) => `row ${r}, column ${c}`
const plural = (n, word) => (n === 1 ? `1 ${word}` : `${n} ${word}s`)
const lines = (way) => way.slice(1).map((to, i) => [way[i], to])
const around = (grid, [r, c]) => [[r - 1, c], [r, c + 1], [r + 1, c], [r, c - 1]].filter(([y, x]) => grid[y]?.[x] !== undefined)
const cellsOf = (grid) => grid.flatMap((row, r) => [...row].map((_, c) => [r, c]))
const has = (way, at) => way.some((q) => q[0] === at[0] && q[1] === at[1])

// The trie of the words, ready to be drawn: ids[beginning] is the node of a beginning.
function trieOf(words) {
  const cells = ['start'], kids = [[]], ids = { '': 0 }
  for (const word of words) for (let k = 1; k <= word.length; k++) {
    const begin = word.slice(0, k)
    if (begin in ids) continue
    ids[begin] = cells.push(word[k - 1]) - 1
    kids.push([]); kids[ids[word.slice(0, k - 1)]].push(ids[begin])
  }
  return { cells, kids, ids }
}
// A way over n tiles, as a word that is really there
function traced(r, grid, n) {
  const way = [r.pick(cellsOf(grid))]
  while (way.length < n) {
    const next = around(grid, way.at(-1)).filter((q) => !has(way, q))
    if (!next.length) break
    way.push(r.pick(next))
  }
  return way.map(([y, x]) => grid[y][x]).join('')
}

export default {
  rank: 330,
  title: 'Find many words in a grid',
  known: ['trie'],
  also: ['word search ii', 'boggle solver', 'multiple words in a letter grid'],
  level: 'hard',
  sections: ['search-trees', 'matrices'],
  tags: ['backtracking', 'trie', 'depth-first search', 'matrix'],
  topics: ['tries', 'graph-traversal', 'stacks'],
  about: 'Which words of a list can be traced through neighbouring cells of a letter grid, no cell used twice?',

  task: [
    'In the hall of a library the floor is a grid of letter tiles, given as its rows from top to bottom. Next to it hangs a list of `words`. Children try to walk them: begin on any tile, then go to the tile above, below, left or right of it, letter by letter.',
    'Within one word no tile may be used twice. For the next word all tiles are free again. Return the words of the list that can be walked, each once, in any order. If there is none, return an empty list.',
  ],
  call: {
    name: 'walkableWords',
    takes: {
      grid: { type: 'string[]', label: 'Rows of tiles', least: 1, upTo: 8, most: 4 },
      words: { type: 'string[]', label: 'Words', least: 1, upTo: 30, most: 5 },
    },
    gives: 'string[]',
    valid({ grid, words }) {
      if (grid.some((row) => !/^[A-Z]{1,8}$/.test(row))) return 'Rows of tiles: 1 to 8 capital letters in each row.'
      if (grid.some((row) => row.length !== grid[0].length)) return 'Rows of tiles: all rows need the same length.'
      if (words.some((word) => !/^[A-Z]{1,8}$/.test(word))) return 'Words: 1 to 8 capital letters each.'
      if (new Set(words).size < words.length) return 'Words: each word may be in the list only once.'
    },
  },
  examples: [
    { in: { grid: ['TENS', 'AOTI'], words: ['TEN', 'TENT', 'TEA', 'TOE'] }, out: ['TEN', 'TENT', 'TOE'], why: 'TEN lies in the upper row, and one step down makes TENT. For TOE begin at the lower T and go left, then up. No A touches an E along a side.' },
    { in: { grid: ['ANNA'], words: ['ANNA', 'NAN'] }, out: ['ANNA'], why: 'ANNA can be walked from the left and from the right, but it is listed once. NAN would need the same N twice.' },
    { in: { grid: ['SU', 'ON'], words: ['SUN', 'SON', 'NOUS', 'UNO'] }, out: ['SUN', 'SON', 'UNO'], why: 'O and U touch only at a corner, so there is no way for NOUS.' },
  ],
  limits: [
    { is: 'Grid from 1 by 1 to 8 by 8', met: ({ grid }) => grid.length === 8 && grid[0].length === 8, so: '64 tiles to begin on, up to four ways on from the first tile and up to three from each later one.' },
    { is: '1 to 30 different words', so: 'With 30 words the same tiles are walked again and again, if every word is searched on its own.' },
    { is: 'Words of 1 to 8 letters', met: ({ words }) => words.some((w) => w.length === 8) && words.some((w) => w.length === 1), so: 'Many words of a list begin alike. That is what a quick solution lives on.' },
  ],
  hints: [
    'First solve it for a single word: from a tile, which neighbours are worth a step? What has to happen when none is?',
    'TEN, TENT and TEA all begin with TE. How often do you walk over T and E if you search one word after the other?',
    'Turn it round: do not take a word and look for it in the grid, but walk through the grid and ask at each tile whether any word goes on like this. In which form should the list lie ready for this question?',
  ],
  asks: {
    views: { grid: { type: 'grid', label: 'the floor' }, words: { type: 'set', label: 'words of the list' } },
    *steps({ grid, words }) {
      const rows = grid.map((row) => [...row])
      const draw = (say, way, tone, chips = {}) => ({ say, grid: { rows, tone: { [tone]: way }, arrows: lines(way) }, words: { cells: words, tone: chips } })
      yield draw('Eight letter tiles and a list of four words. Which of the words can be walked on the floor?', [], 'now')
      yield draw('From tile to tile you go up, down, left or right. T, E, N lie side by side, so TEN counts.', [[0, 0], [0, 1], [0, 2]], 'good', { good: ['TEN'] })
      yield draw('One step further down lies another T. So TENT is there too, although TEN is a part of it.', [[0, 0], [0, 1], [0, 2], [1, 2]], 'good', { good: ['TEN', 'TENT'] })
      yield draw('TEA is not there. The A touches the E only at a corner, and slanted steps are not allowed.', [[0, 1], [1, 0]], 'bad', { good: ['TEN', 'TENT'], bad: ['TEA'] })
      yield draw('All tiles are free again, because this is another word. TOE begins at the lower T, which TENT has used before.', [[1, 2], [1, 1], [0, 1]], 'good', { good: ['TEN', 'TENT', 'TOE'] })
      yield draw('Return the three words that can be walked, in any order.', [], 'now', { good: ['TEN', 'TENT', 'TOE'] })
    },
  },
  hidden: [
    { name: 'One tile, one letter', in: { grid: ['Q'], words: ['Q'] }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'No word fits', in: { grid: ['AB', 'CD'], words: ['AD', 'BC', 'ABC'] }, breaks: 'Code that leaves out a special case, one that is easy to forget when only the samples are tried.' },
    { name: 'A word inside a longer one', in: { grid: ['CARD'], words: ['CAR', 'CARD', 'ARC', 'A'] }, breaks: 'Code that turns back as soon as a word ends.', catches: ['Turns back as soon as a word ends'] },
    { name: 'One word, many ways', in: { grid: ['AAA', 'AAA'], words: ['AA', 'AAAAAA', 'AAAAAAA'] }, breaks: 'Code that steps on the same tile twice within a word.', catches: ['Turns back as soon as a word ends', 'Steps on the same tile twice within a word', 'Lists a word once for each way to walk it'] },
    { name: 'A wrong turn uses a tile needed later', in: { grid: ['ABC', 'BAA'], words: ['ABABC', 'ABAA', 'CBAA'] }, breaks: 'Code that leaves the marks on after a dead end.', catches: ['Lists a word once for each way to walk it', 'Leaves the marks on after a dead end'] },
    { name: 'The same tile twice', in: { grid: ['WOL'], words: ['WOW', 'LOL', 'OWL', 'LOW', 'OW'] }, breaks: 'Code that steps on the same tile twice within a word.', catches: ['Steps on the same tile twice within a word'] },
    { name: 'Dead ends between equal letters', in: { grid: ['TET', 'LTA', 'ETT'], words: ['ETTATE', 'TETL', 'LATE'] }, breaks: 'Code that lists a word once for each way to walk it.', catches: ['Lists a word once for each way to walk it', 'Leaves the marks on after a dead end'] },
    { name: 'The right way comes last', in: { grid: ['AEA', 'ATL', 'LLL'], words: ['LATLA', 'TALL', 'ALLLTA'] }, breaks: 'Code that leaves the marks on after a dead end.', catches: ['Leaves the marks on after a dead end'] },
    { name: 'Words with the same end', in: { grid: ['STONE', 'KCOLB'], words: ['STONE', 'ONE', 'BONE', 'TONE', 'CLOCK', 'LOCK', 'BLOCK'] }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: '64 equal tiles, 30 words', in: { grid: Array(8).fill('AAAAAAAA'), words: ['A', 'AAAAAAAA', ...upTo(7).flatMap((k) => ['B', 'C', 'D', 'E'].map((x) => 'A'.repeat(7 - k) + x))] }, breaks: 'Code that turns back as soon as a word ends, or that lists a word once for each way to walk it.', catches: ['Turns back as soon as a word ends', 'Lists a word once for each way to walk it'] },
  ],
  same: 'any order',
  random: (r) => {
    const rows = r.int(1, 3), cols = r.int(2, 4), letters = r.pick(['AB', 'ABC', 'ABCDE']), grid = r.list(rows, () => r.word(cols, letters)), words = new Set()
    while (words.size < 2) words.add(r.chance(0.6) ? traced(r, grid, r.int(1, 5)) : r.word(r.int(1, 5), letters))
    if (r.chance(0.7)) words.add([...words][1] + r.pick([...letters]))
    if (r.chance(0.6)) words.add(traced(r, grid, r.int(3, 5)))
    return { grid, words: [...words].filter((w) => w.length <= 8) }
  },

  approaches: [
    {
      id: 'word-by-word',
      name: 'Search each word on its own',
      time: 'O(w · r · c · 4ᵏ)', space: 'O(r · c)',
      cost: 'w is the number of words, k their length, r and c are the sides of the grid. Each word may begin on r · c tiles, and at every letter there are up to four ways on, from the second one three.',
      idea: [
        'Take one word and try every tile as its beginning. If the letter fits, mark the tile as used and look for the next letter on the tiles beside it.',
        'If no neighbour fits, step back, take the mark off and try the next neighbour of the tile before. The word is found when its last letter has a tile.',
        'Do this for every word of the list.',
      ],
      right: 'For each word all tiles are tried as the beginning and all fitting neighbours at each letter. So a way is found if there is one. The marks keep a tile from being used twice, and because they come off on the way back, they never block another way.',
      use: 'For a few words, or when the grid changes after each question. It needs no preparation.',
      views: { grid: { type: 'grid', label: 'the floor' }, words: { type: 'set', label: 'words of the list' } },
      *steps({ grid, words }) {
        const rows = grid.map((row) => [...row]), found = [], missing = [], walked = new Map()
        let steps = 0
        const draw = (at, say, word, way, tone) => ({ at, say, vars: { ...(word && { word }), steps }, grid: { rows, tone: { [tone]: way }, arrows: lines(way) }, words: { cells: words, tone: { now: word ? [word] : [], good: [...found], bad: [...missing] } } })
        yield draw('begin', `Which words can be walked? Take them one by one. steps counts how often we step on a tile, to compare it later.`, '', [], 'now')
        for (const word of words) {
          const way = []
          function* walk(at) {
            way.push(at)
            steps++
            const k = way.length, begin = word.slice(0, k), times = (walked.get(begin) ?? new Set()).add(word)
            walked.set(begin, times)
            const again = times.size > 1 && k < 3 ? ` We walk ${begin} for word number ${times.size} now.` : ''
            if (k === word.length) {
              found.push(word)
              yield draw(['step', 'found'], `${word}: step on the ${word[k - 1]} at ${spot(at)}. That was the last letter, so ${word} is there.`, word, way, 'good')
              return true
            }
            const next = around(grid, at).filter((q) => !has(way, q) && grid[q[0]][q[1]] === word[k])
            yield draw('step', `${word}: step on the ${word[k - 1]} at ${spot(at)}, now look for ${word[k]} beside it.${again}`, word, way, 'now')
            for (const q of next) if (yield* walk(q)) return true
            yield draw('back', `${next.length ? `No way leads on from here` : `No free ${word[k]} beside it`}. Step back${k > 1 ? ` to the ${word[k - 2]}` : ' and try another beginning'}.`, word, way, 'bad')
            way.pop()
            return false
          }
          let there = false
          for (const at of cellsOf(grid)) if (grid[at[0]][at[1]] === word[0] && (yield* walk(at))) { there = true; break }
          if (!there) {
            missing.push(word)
            yield draw('next', `${way.length || [...grid.join('')].includes(word[0]) ? `Every ${word[0]} has been tried as the beginning` : `There is no ${word[0]} on the floor`}. ${word} cannot be walked.`, word, [], 'now')
          }
        }
        yield draw('end', `${found.length ? `Found: ${spoken(found)}` : 'No word was found'}. It took ${plural(steps, 'step')}, many of them on the same beginnings.`, '', [], 'now')
        return found
      },
      code: {
        python: `
def walkable_words(grid, words):
    rows, cols = len(grid), len(grid[0])
    used = [[False] * cols for _ in range(rows)]

    def walk(word, k, r, c):
        if k == len(word):
            return True                                   #@ found
        if not (0 <= r < rows and 0 <= c < cols):
            return False
        if used[r][c] or grid[r][c] != word[k]:
            return False
        used[r][c] = True                                 #@ step
        there = (walk(word, k + 1, r - 1, c) or walk(word, k + 1, r, c + 1) or
                 walk(word, k + 1, r + 1, c) or walk(word, k + 1, r, c - 1))
        used[r][c] = False                                #@ back
        return there

    found = []                                            #@ begin
    for word in words:
        if any(walk(word, 0, r, c) for r in range(rows) for c in range(cols)):   #@ next
            found.append(word)
    return found                                          #@ end
`,
        js: `
function walkableWords(grid, words) {
  const rows = grid.length, cols = grid[0].length;
  const used = grid.map(() => Array(cols).fill(false));

  function walk(word, k, r, c) {
    if (k === word.length) return true;                   //@ found
    if (r < 0 || r === rows || c < 0 || c === cols) return false;
    if (used[r][c] || grid[r][c] !== word[k]) return false;
    used[r][c] = true;                                    //@ step
    const there = walk(word, k + 1, r - 1, c) || walk(word, k + 1, r, c + 1)
      || walk(word, k + 1, r + 1, c) || walk(word, k + 1, r, c - 1);
    used[r][c] = false;                                   //@ back
    return there;
  }

  function isThere(word) {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) if (walk(word, 0, r, c)) return true;
    }
    return false;                                         //@ next
  }

  const found = words.filter(isThere);                    //@ begin
  return found;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<String> walkableWords(String[] grid, String[] words) {
    List<String> found = new ArrayList<>();
    boolean[][] used = new boolean[grid.length][grid[0].length()];
    for (String word : words) {                           //@ begin
      if (isThere(grid, used, word)) found.add(word);
    }
    return found;                                         //@ end
  }

  static boolean isThere(String[] grid, boolean[][] used, String word) {
    for (int r = 0; r < grid.length; r++) {
      for (int c = 0; c < grid[0].length(); c++) {
        if (walk(grid, used, word, 0, r, c)) return true;
      }
    }
    return false;                                         //@ next
  }

  static boolean walk(String[] grid, boolean[][] used, String word, int k, int r, int c) {
    if (k == word.length()) return true;                  //@ found
    if (r < 0 || r == grid.length || c < 0 || c == grid[0].length()) return false;
    if (used[r][c] || grid[r].charAt(c) != word.charAt(k)) return false;
    used[r][c] = true;                                    //@ step
    boolean there = walk(grid, used, word, k + 1, r - 1, c)
        || walk(grid, used, word, k + 1, r, c + 1)
        || walk(grid, used, word, k + 1, r + 1, c)
        || walk(grid, used, word, k + 1, r, c - 1);
    used[r][c] = false;                                   //@ back
    return there;
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

struct Floor {
  const vector<string>& grid;
  vector<vector<bool>> used;

  bool walk(const string& word, size_t k, int r, int c) {
    if (k == word.size()) return true;                    //@ found
    if (r < 0 || r == (int)grid.size() || c < 0 || c == (int)grid[0].size()) return false;
    if (used[r][c] || grid[r][c] != word[k]) return false;
    used[r][c] = true;                                    //@ step
    bool there = walk(word, k + 1, r - 1, c) || walk(word, k + 1, r, c + 1)
        || walk(word, k + 1, r + 1, c) || walk(word, k + 1, r, c - 1);
    used[r][c] = false;                                   //@ back
    return there;
  }

  bool isThere(const string& word) {
    for (int r = 0; r < (int)grid.size(); r++) {
      for (int c = 0; c < (int)grid[0].size(); c++) if (walk(word, 0, r, c)) return true;
    }
    return false;                                         //@ next
  }
};

vector<string> walkableWords(const vector<string>& grid, const vector<string>& words) {
  Floor area{grid, vector<vector<bool>>(grid.size(), vector<bool>(grid[0].size(), false))};
  vector<string> found;
  for (const string& word : words) {                      //@ begin
    if (area.isThere(word)) found.push_back(word);
  }
  return found;                                           //@ end
}
`,
      },
    },
    {
      id: 'grid-and-trie-together',
      name: 'Walk the grid and a trie at the same time',
      time: 'O(r · c · 4ᵏ)', space: 'O(w · k + r · c)',
      cost: 'The number of words w is gone from the time: each way is walked once for all words that begin like it. Building the trie takes one step per letter, up to w · k in all, and that is its largest size. The marks on the tiles take r · c more.',
      idea: [
        'Put all words into a trie first. That is a tree of letters in which words with the same beginning share their path. A mark at a node says: here a word ends.',
        'Then begin on every tile and move in both at once: one step on the floor, one step down in the trie. If the trie has no branch for the letter of a tile, no word goes on like this, and the step is not made at all.',
        'When you come to a mark, write the word down and take the mark away, so that it cannot be found twice. If a node has no branches any more when you step back, take it out as well. Its own mark is gone by then. So the search can get shorter with the words it finds.',
      ],
      right: 'After each step the letters walked are a beginning of some word in the trie, and every way with this property is followed. If a word can be walked, its way has it at each letter, so the search arrives at its mark. A node is taken out only when no missing word lies below it.',
      use: 'When many words are searched in the same grid, or in the same text. The trie answers “does any word begin like this?” in one step, for the whole list at once.',
      views: { grid: { type: 'grid', label: 'the floor' }, trie: { type: 'tree', label: 'the trie, a word stands where it ends' }, found: { type: 'set', label: 'found' } },
      *steps({ grid, words }) {
        const rows = grid.map((row) => [...row]), { cells, kids, ids } = trieOf(words), open = new Set(words), gone = new Set(), found = [], way = []
        let begin = '', steps = 0
        const path = () => upTo(begin.length).map((k) => ids[begin.slice(0, k + 1)])
        const branches = (b) => Object.keys(ids).filter((x) => x.length === b.length + 1 && x.startsWith(b) && !gone.has(ids[x])).map((x) => x.at(-1))
        const draw = (at, say, tone, marks = {}) => ({
          at, say, vars: { steps, ...(begin && { walked: begin }) },
          grid: { rows, tone: { [tone]: [...way], ...marks }, arrows: lines(way) },
          trie: { cells, kids, notes: Object.fromEntries([...open].map((w) => [ids[w], w])), tone: { gone: [...gone], [tone]: path() } },
          found: { cells: found, tone: { good: tone === 'good' ? [found.at(-1)] : [] } },
        })
        const letters = words.join('').length
        yield draw('build', `First a trie: words that begin alike share their path from the start. ${plural(words.length, 'word')} with ${plural(letters, 'letter')} need ${plural(cells.length - 1, 'node')}.`, 'now')
        function* walk(at) {
          const letter = grid[at[0]][at[1]]
          way.push(at)
          begin += letter
          steps++
          const isWord = open.delete(begin), next = branches(begin), beside = around(grid, at).filter((q) => !has(way, q))
          const fit = beside.filter(([r, c]) => next.includes(grid[r][c])), other = beside.filter((q) => !fit.includes(q)).map(([r, c]) => grid[r][c])
          if (isWord) found.push(begin)
          const first = isWord ? `Step on the ${letter}: here ${begin} ends. Write it down and take its mark off.` : `${begin.length > 1 ? 'Step on' : 'Begin on'} the ${letter} at ${spot(at)}.`
          const onward = next.length ? `The trie goes on with ${spoken(next, 'or')}, ${fit.length ? `and ${spoken([...new Set(fit.map(([r, c]) => grid[r][c]))])} ${fit.length > 1 ? 'lie' : 'lies'} beside it.${other.length && !isWord ? ` ${[...new Set(other)].length === 1 ? `The ${other[0]} is` : `${spoken([...new Set(other)])} are`} left out.` : ''}` : 'but none of that lies beside it.'}` : ''
          yield draw(isWord ? ['step', 'found'] : other.length ? ['step', 'cut'] : 'step', `${first} ${onward}`.trim(), isWord ? 'good' : 'now', next.length && !isWord ? { gone: beside.filter((q) => !fit.includes(q)) } : {})
          for (const q of fit) if (branches(begin).includes(grid[q[0]][q[1]])) yield* walk(q)
          const id = ids[begin], empty = !open.has(begin) && !branches(begin).length
          if (empty) gone.add(id)
          const from = begin.at(-2)
          yield draw(empty ? ['back', 'prune'] : 'back', `${empty ? `Below this ${letter} no word is missing any more, so it leaves the trie.` : `Nothing more to find behind ${begin} here, but ${spoken([...open].filter((w) => w.startsWith(begin)))} may lie elsewhere.`} Step back${from ? ` to the ${from}` : ' and off the floor'}.`, empty ? 'kept' : 'now')
          way.pop()
          begin = begin.slice(0, -1)
        }
        let idle = []
        const skip = function* () {
          if (idle.length) yield draw('cut', `${[...new Set(idle)].length > 1 ? `With ${spoken([...new Set(idle)])}` : `With ${idle[0]}`} no word ${open.size ? 'that is missing ' : ''}begins. The trie has no such branch at the start, so not a single step is made there.`, 'now')
          idle = []
        }
        for (const at of cellsOf(grid)) {
          if (!branches('').includes(grid[at[0]][at[1]])) { idle.push(grid[at[0]][at[1]]); continue }
          yield* skip()
          yield* walk(at)
        }
        yield* skip()
        yield draw('end', `${found.length ? `Found: ${spoken(found.length > 5 ? [plural(found.length, 'word')] : found)}` : 'No word was found'}, with ${plural(steps, 'step')} on the floor.${open.size ? ` What is left in the trie cannot be walked: ${open.size > 5 ? plural(open.size, 'word') : spoken([...open])}.` : ' The trie is empty.'}`, 'now')
        return found
      },
      code: {
        python: `
class Node:
    def __init__(self):
        self.kids = {}
        self.word = None

def walkable_words(grid, words):
    root = Node()
    for word in words:                                    #@ build
        node = root
        for letter in word:
            node = node.kids.setdefault(letter, Node())   #@ build
        node.word = word
    rows, cols = len(grid), len(grid[0])
    used = [[False] * cols for _ in range(rows)]
    found = []

    def walk(node, r, c):
        if not (0 <= r < rows and 0 <= c < cols) or used[r][c]:
            return
        letter = grid[r][c]
        if letter not in node.kids:                       #@ cut
            return                                        #@ cut
        child = node.kids[letter]                         #@ step
        if child.word:
            found.append(child.word)                      #@ found
            child.word = None
        used[r][c] = True
        for dr, dc in ((-1, 0), (0, 1), (1, 0), (0, -1)):
            walk(child, r + dr, c + dc)
        used[r][c] = False                                #@ back
        if not child.kids:
            del node.kids[letter]                         #@ prune

    for r in range(rows):
        for c in range(cols):
            walk(root, r, c)
    return found                                          #@ end
`,
        js: `
function walkableWords(grid, words) {
  const root = { kids: new Map(), word: null };
  for (const word of words) {                             //@ build
    let node = root;
    for (const letter of word) {
      if (!node.kids.has(letter)) node.kids.set(letter, { kids: new Map(), word: null });
      node = node.kids.get(letter);                       //@ build
    }
    node.word = word;
  }
  const rows = grid.length, cols = grid[0].length, found = [];
  const used = grid.map(() => Array(cols).fill(false));

  function walk(node, r, c) {
    if (r < 0 || r === rows || c < 0 || c === cols || used[r][c]) return;
    const letter = grid[r][c], child = node.kids.get(letter);   //@ step
    if (!child) return;                                   //@ cut
    if (child.word) {
      found.push(child.word);                             //@ found
      child.word = null;
    }
    used[r][c] = true;
    walk(child, r - 1, c);
    walk(child, r, c + 1);
    walk(child, r + 1, c);
    walk(child, r, c - 1);
    used[r][c] = false;                                   //@ back
    if (!child.kids.size) node.kids.delete(letter);       //@ prune
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) walk(root, r, c);
  }
  return found;                                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static class Node {
    Map<Character, Node> kids = new HashMap<>();
    String word;
  }

  static List<String> walkableWords(String[] grid, String[] words) {
    Node root = new Node();
    for (String word : words) {                           //@ build
      Node node = root;
      for (char letter : word.toCharArray()) {
        node = node.kids.computeIfAbsent(letter, x -> new Node());   //@ build
      }
      node.word = word;
    }
    List<String> found = new ArrayList<>();
    boolean[][] used = new boolean[grid.length][grid[0].length()];
    for (int r = 0; r < grid.length; r++) {
      for (int c = 0; c < grid[0].length(); c++) walk(grid, used, root, r, c, found);
    }
    return found;                                         //@ end
  }

  static void walk(String[] grid, boolean[][] used, Node node, int r, int c,
                   List<String> found) {
    if (r < 0 || r == grid.length || c < 0 || c == grid[0].length()) return;
    if (used[r][c]) return;
    char letter = grid[r].charAt(c);
    Node child = node.kids.get(letter);                   //@ step
    if (child == null) return;                            //@ cut
    if (child.word != null) {
      found.add(child.word);                              //@ found
      child.word = null;
    }
    used[r][c] = true;
    walk(grid, used, child, r - 1, c, found);
    walk(grid, used, child, r, c + 1, found);
    walk(grid, used, child, r + 1, c, found);
    walk(grid, used, child, r, c - 1, found);
    used[r][c] = false;                                   //@ back
    if (child.kids.isEmpty()) node.kids.remove(letter);   //@ prune
  }
}
`,
        cpp: `
#include <map>
#include <memory>
#include <string>
#include <vector>
using namespace std;

struct Node {
  map<char, unique_ptr<Node>> kids;
  string word;
};

struct Search {
  const vector<string>& grid;
  vector<vector<bool>> used;
  vector<string> found;

  void walk(Node& node, int r, int c) {
    if (r < 0 || r == (int)grid.size() || c < 0 || c == (int)grid[0].size()) return;
    if (used[r][c] || !node.kids.count(grid[r][c])) return;   //@ cut
    Node& child = *node.kids[grid[r][c]];                 //@ step
    if (!child.word.empty()) {
      found.push_back(child.word);                        //@ found
      child.word.clear();
    }
    used[r][c] = true;
    walk(child, r - 1, c);
    walk(child, r, c + 1);
    walk(child, r + 1, c);
    walk(child, r, c - 1);
    used[r][c] = false;                                   //@ back
    if (child.kids.empty()) node.kids.erase(grid[r][c]);  //@ prune
  }
};

vector<string> walkableWords(const vector<string>& grid, const vector<string>& words) {
  Node root;
  for (const string& word : words) {                      //@ build
    Node* node = &root;
    for (char letter : word) {
      if (!node->kids.count(letter)) node->kids[letter] = make_unique<Node>();
      node = node->kids[letter].get();                    //@ build
    }
    node->word = word;
  }
  int rows = grid.size(), cols = grid[0].size();
  Search search{grid, vector<vector<bool>>(rows, vector<bool>(cols, false)), {}};
  for (int r = 0; r < rows; r++) {
    for (int c = 0; c < cols; c++) search.walk(root, r, c);
  }
  return search.found;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Turns back as soon as a word ends',
      js: `
function walkableWords(grid, words) {
  const list = new Set(words), found = new Set(), used = new Set(), longest = Math.max(...words.map((w) => w.length));
  const walk = (r, c, begin) => {
    const letter = grid[r]?.[c], key = r + ',' + c;
    if (letter === undefined || used.has(key) || begin.length === longest) return;
    const now = begin + letter;
    if (list.has(now)) { found.add(now); return; }
    if (!words.some((w) => w.startsWith(now))) return;
    used.add(key);
    walk(r - 1, c, now); walk(r, c + 1, now); walk(r + 1, c, now); walk(r, c - 1, now);
    used.delete(key);
  };
  grid.forEach((row, r) => [...row].forEach((_, c) => walk(r, c, '')));
  return [...found];
}
`,
    },
    {
      name: 'Steps on the same tile twice within a word',
      js: `
function walkableWords(grid, words) {
  const walk = (word, k, r, c) => {
    if (k === word.length) return true;
    if (grid[r]?.[c] !== word[k]) return false;
    return walk(word, k + 1, r - 1, c) || walk(word, k + 1, r, c + 1) || walk(word, k + 1, r + 1, c) || walk(word, k + 1, r, c - 1);
  };
  return words.filter((word) => grid.some((row, r) => [...row].some((_, c) => walk(word, 0, r, c))));
}
`,
    },
    {
      name: 'Lists a word once for each way to walk it',
      js: `
function walkableWords(grid, words) {
  const list = new Set(words), found = [], used = new Set();
  const walk = (r, c, begin) => {
    const letter = grid[r]?.[c], key = r + ',' + c;
    if (letter === undefined || used.has(key) || found.length > 5000) return;
    const now = begin + letter;
    if (!words.some((w) => w.startsWith(now))) return;
    if (list.has(now)) found.push(now);
    used.add(key);
    walk(r - 1, c, now); walk(r, c + 1, now); walk(r + 1, c, now); walk(r, c - 1, now);
    used.delete(key);
  };
  grid.forEach((row, r) => [...row].forEach((_, c) => walk(r, c, '')));
  return found;
}
`,
    },
    {
      name: 'Leaves the marks on after a dead end',
      js: `
function walkableWords(grid, words) {
  return words.filter((word) => {
    const used = new Set();
    const walk = (k, r, c) => {
      if (k === word.length) return true;
      if (grid[r]?.[c] !== word[k] || used.has(r + ',' + c)) return false;
      used.add(r + ',' + c);
      return walk(k + 1, r - 1, c) || walk(k + 1, r, c + 1) || walk(k + 1, r + 1, c) || walk(k + 1, r, c - 1);
    };
    return grid.some((row, r) => [...row].some((_, c) => walk(0, r, c)));
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'Turning back at the end of a word', text: 'A longer word can go on where a shorter one ends. After TEN you still have to look at the tiles beside the N, or TENT is lost.', wrong: 'Turns back as soon as a word ends', shows: { grid: ['TENT'], words: ['TEN', 'TENT'] } },
    { title: 'Forgetting to mark the tile', text: 'Without a mark you may step from the N to the A and back to the same N. Then NAN is found on a floor with one N.', wrong: 'Steps on the same tile twice within a word', shows: { grid: ['NA'], words: ['NAN'] } },
    { title: 'Leaving the mark of the word in the trie', text: 'The same word may lie on the floor in several places, or be walked from both ends. Take its mark off when it is found, and no second set for repeats is needed.', wrong: 'Lists a word once for each way to walk it', shows: { grid: ['ANNA'], words: ['ANNA'] } },
    { title: 'Not taking marks off the tiles', text: 'A tile that led to a dead end may be needed on the next try. On the way back its mark has to go, exactly in the call that has set it.', wrong: 'Leaves the marks on after a dead end', shows: { grid: ['ABC', 'BAA'], words: ['ABABC'] } },
  ],
  questions: [
    { q: 'What is a trie?', a: 'A tree in which each step down is one letter. All words with the same beginning go through the same nodes, and a mark says where a word ends. You see at once whether any word goes on with a certain letter. The name comes from the word “retrieval”.' },
    { q: 'Would a set of all beginnings do as well?', a: 'Yes. Put every beginning of every word into a hash set and ask it at each step. The idea is the same, and it saves the same ways. The trie only spares you from building a new text for each step, and it can get smaller during the search.' },
    { q: 'Why are finished branches taken out of the trie?', a: 'They would send you down ways on which nothing new can be found. On a floor of 64 equal letters that is most of the work: with A, AA and so on up to AAAAAAAA the search steps on 8 tiles, and without it on more than 93,000.' },
    { q: 'Which way is better for a single word?', a: 'The first one. For one word the trie is a single line of letters and saves nothing. The gain grows with the number of words that begin alike.' },
    { q: 'How can long searches be avoided?', a: 'Count the letters of the floor first. A word that needs more of some letter than there are tiles with it cannot be walked, so it does not have to go into the trie at all.' },
  ],
  related: ['trace-a-word-in-a-grid', 'fill-a-number-puzzle'],
}
