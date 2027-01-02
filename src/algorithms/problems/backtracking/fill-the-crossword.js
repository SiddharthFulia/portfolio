// All places for words: rows of at least two white cells, across first, then down. A cell is [row, column].
function placesOf(grid) {
  const height = grid.length, width = grid[0].length, places = []
  const lines = [...grid.map((_, r) => Array.from({ length: width }, (__, c) => [r, c])), ...Array.from({ length: width }, (_, c) => grid.map((__, r) => [r, c]))]
  for (const line of lines) {
    let run = []
    for (const cell of [...line, null]) {
      if (cell && grid[cell[0]][cell[1]] === '.') run.push(cell)
      else { if (run.length > 1) places.push(run); run = [] }
    }
  }
  return places
}
const across = (place) => place[0][0] === place[1][0]
// "across in row 2", and with the first column when a row has more than one
const nameOf = (place, places) => {
  const line = across(place) ? 0 : 1, more = places.filter((p) => across(p) === across(place) && p[0][line] === place[0][line]).length > 1
  return `${across(place) ? 'across in row' : 'down in column'} ${place[0][line]}${more ? ` from ${across(place) ? 'column' : 'row'} ${place[0][1 - line]}` : ''}`
}
const big = (text) => text[0].toUpperCase() + text.slice(1)
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
function filled(rows, { grid, words }) {
  if (!Array.isArray(rows) || rows.length !== grid.length) return false
  if (rows.some((row, r) => typeof row !== 'string' || row.length !== grid[r].length || [...row].some((x, c) => (grid[r][c] === '#' ? x !== '#' : !/[a-z]/.test(x))))) return false
  return placesOf(grid).map((place) => place.map(([r, c]) => rows[r][c]).join('')).sort().join() === [...words].sort().join()
}
// A small grid with letters in it, and the words that stand there
function small(r) {
  for (;;) {
    const height = r.int(1, 5), width = r.int(2, 5), dark = r.pick([0.2, 0.35, 0.5])
    let grid = Array.from({ length: height }, () => r.list(width, () => (r.chance(dark) ? '#' : '.')).join(''))
    const inside = new Set(placesOf(grid).flat().map(String))
    grid = grid.map((row, y) => [...row].map((x, c) => (x === '.' && !inside.has(`${y},${c}`) ? '#' : x)).join(''))
    const places = placesOf(grid)
    if (!places.length || places.length > 6) continue
    const letters = grid.map((row) => [...row].map(() => r.pick([...'aeinst'])))
    const words = places.map((place) => place.map(([y, c]) => letters[y][c]).join(''))
    if (r.chance(0.2)) { const i = r.int(0, words.length - 1); words[i] = r.pick([...'aeinst']) + words[i].slice(1) }
    if (new Set(words).size === words.length) return { grid, words: r.shuffle(words) }
  }
}
// Six rows with two words of seven letters each, and eight words of fifteen letters down through them
function lattice(seed, from = 'aeilnorst') {
  let x = seed
  const next = (n) => { x = (x * 48271) % 2147483647; return x % n }
  const grid = Array.from({ length: 15 }, (_, r) => Array.from({ length: 15 }, (__, c) => ((r % 2 === 0 && r < 12 && c !== 7) || c % 2 === 0 ? '.' : '#')).join(''))
  const rows = grid.map((row) => [...row].map((c) => (c === '#' ? '#' : from[next(from.length)])).join(''))
  const words = placesOf(grid).map((place) => place.map(([r, c]) => rows[r][c]).join(''))
  for (let i = words.length - 1; i > 0; i--) { const j = next(i + 1);[words[i], words[j]] = [words[j], words[i]] }
  return { grid, rows, words }
}
// The same with one letter changed in one of the long words. After that no filling is left.
function spoilt(seed, from) {
  const { grid, words } = lattice(seed, from), i = words.findIndex((word) => word.length === 15)
  return { grid, words: words.map((word, k) => (k === i ? `${word.slice(0, 4)}${word[4] === 'a' ? 'e' : 'a'}${word.slice(5)}` : word)) }
}
// A solution for the wrong answers below, with one thing changed in each
const SOLVER = `
function fillCrossword(grid, words) {
  const letters = grid.map((row) => [...row]), used = new Set(), places = [];
  const lines = grid.map((row, r) => [...row].map((_, c) => [r, c]));
  lines.push(...[...grid[0]].map((_, c) => grid.map((__, r) => [r, c])));
  for (const line of lines) {
    let run = [];
    for (const cell of [...line, null]) {
      if (cell && letters[cell[0]][cell[1]] === '.') { run.push(cell); continue; }
      if (run.length > 1) places.push(run);
      run = [];
    }
  }
  function fill(k) {
    if (k === places.length) return true;
    const place = places[k];
    for (const word of words) {
      if (used.has(word)) continue;
      if (word.length !== place.length) continue;
      if (!place.every(([r, c], i) => letters[r][c] === '.' || letters[r][c] === word[i])) continue;
      const before = place.map(([r, c]) => letters[r][c]);
      place.forEach(([r, c], i) => { letters[r][c] = word[i]; });
      used.add(word);
      if (fill(k + 1)) return true;
      place.forEach(([r, c], i) => { letters[r][c] = before[i]; });
      used.delete(word);
    }
    return false;
  }
  return fill(0) ? letters.map((row) => row.join('')) : [];
}
`
const GRID = { type: 'grid', look: 'map', label: 'the grid' }
const WORDS = { type: 'set', label: 'the words, used ones faint' }
const HEAD = 15
const at = (cells) => cells.map(([r, c]) => [r, c])

export default {
  rank: 18012,
  title: 'Fill the crossword',
  also: ['crossword solver', 'place words into a grid', 'crossword puzzle backtracking'],
  level: 'hard',
  sections: ['strings', 'matrices'],
  parts: { backtracking: 'word-search-and-mazes', strings: 'pattern-search', matrices: 'matrix-traversal' },
  tags: ['backtracking', 'matrix', 'string matching'],
  topics: [],
  about: 'An empty crossword and the list of its words: write every word into the grid so that all letters agree where they cross.',

  task: [
    'A local paper has lost the solution of its crossword. Only the empty grid and the list of the words are left. In `grid`, `#` is a black cell and `.` a white one.',
    'A word belongs wherever two or more white cells stand in a row without a gap, from left to right or from top to bottom. It fills all of them. A single white cell between black ones is no place for a word in that direction. There are as many words as places, and each word is used exactly once.',
    'Return the rows of the filled grid, with the black cells as they were. If several fillings are right, any of them is accepted. If there is none, return an empty list.',
  ],
  call: {
    name: 'fillCrossword',
    takes: {
      grid: { type: 'string[]', label: 'Rows of the grid', least: 1, upTo: 15, most: 5 },
      words: { type: 'string[]', label: 'Words', least: 1, upTo: 20, most: 6 },
    },
    gives: 'string[]',
    valid({ grid, words }) {
      const width = grid[0].length
      if (width < 1 || width > 15 || grid.some((row) => row.length !== width)) return 'All rows have the same length, up to 15 cells.'
      if (grid.some((row) => /[^#.]/.test(row))) return 'The grid consists of # and . only.'
      if (words.some((word) => !/^[a-z]{2,15}$/.test(word))) return 'A word has 2 to 15 small letters.'
      if (new Set(words).size < words.length) return 'All words are different.'
      const places = placesOf(grid), inside = new Set(places.flat().map(String))
      if (places.length !== words.length) return `There are as many words as places. This grid has ${places.length}.`
      if (grid.some((row, r) => [...row].some((x, c) => x === '.' && !inside.has(`${r},${c}`)))) return 'Every white cell belongs to a word.'
    },
  },
  same: (got, want, input) => (want.length === 0 ? Array.isArray(got) && got.length === 0 : filled(got, input)),
  examples: [
    { in: { grid: ['....#', '.#.#.', '.....', '.#.#.'], words: ['toad', 'kiwi', 'dew', 'whale', 'kite'] }, out: ['kite#', 'i#o#d', 'whale', 'i#d#w'], why: 'Across stand kite and whale, down kiwi, toad and dew. The four crossings agree.' },
    { in: { grid: ['...', '.#.', '...'], words: ['sea', 'owl', 'ant', 'hen'] }, out: [], why: 'Two words have to begin with the same letter, for they meet in the corner at the top left. No two of these do.' },
    { in: { grid: ['.#', '..', '#.'], words: ['no', 'on', 'go'] }, out: ['g#', 'on', '#o'], why: 'on goes across, go and no go down. In the first and the last row a white cell stands alone, so nothing is read across there.' },
  ],
  limits: [
    { is: 'A grid of up to 15 by 15 cells', so: 'The grid itself is small. What costs time is the number of ways to spread the words.' },
    { is: 'Up to 20 words', so: 'If 12 of them have the same length, they can go to 12 places in 479 million ways. The order in which you fill the places decides.' },
  ],
  hints: [
    'List the places first: for each of them its cells, in reading direction. From then on, across and down are the same thing.',
    'Write a word, go on, and take it back if the rest fails. Which letters may you wipe out then, and which belong to another word?',
    'For some places only one word is possible. Why begin anywhere else?',
  ],
  asks: {
    views: { grid: GRID, words: WORDS },
    *steps({ grid, words }) {
      const places = placesOf(grid), draw = (say, rows, used = [], tone = {}, now = []) => ({ say, grid: { rows: rows.map((row) => [...row]), tone }, words: { cells: words, tone: { gone: used.filter((w) => !now.includes(w)), now } } })
      yield draw('A grid with black and white cells, and five words.', grid)
      yield draw('Words go across where at least two white cells stand side by side: in row 0 and in row 2.', grid, [], { pair: at(places.slice(0, 2).flat()) })
      yield draw('And they go down: in the columns 0, 2 and 4. That makes five places for five words.', grid, [], { pair: at(places.slice(2).flat()) })
      yield draw('In row 1 the white cells stand alone. They are no places across.', grid, [], { gone: [[1, 0], [1, 2], [1, 4]] })
      yield draw('toad fits into row 0. But then column 0 needs a word that begins with t, and none is left.', ['toad#', '.#.#.', '.....', '.#.#.'], ['toad'], { bad: [[0, 0]] }, ['toad'])
      yield draw('With kite in row 0 all five words find a place, and every crossing agrees. Return these rows.', ['kite#', 'i#o#d', 'whale', 'i#d#w'], words, { good: at(places.flat()) })
    },
  },
  hidden: [
    { name: 'One word down', in: { grid: ['.', '.', '.'], words: ['elk'] }, breaks: 'Looking only for words across. In this grid each row has a single cell, and the word stands upright.', catches: ['Fills only the places across'] },
    { name: 'Two words in one row', in: { grid: ['..#...'], words: ['fog', 'by'] }, breaks: 'Taking a whole row for one place. A black cell ends a place, and the next one begins behind it.' },
    { name: 'Two by two', in: { grid: ['..', '..'], words: ['in', 'no', 'it', 'to'] }, breaks: 'Writing a word where its length fits without looking at the letters there. All four words meet each other.', catches: ['Writes over the letters of crossing words', 'Never takes a word back', 'Fills only the places across'] },
    { name: 'Two rows apart', in: { grid: ['...', '###', '...'], words: ['rye', 'oat'] }, breaks: 'Using the first word again. Nothing crosses here, so rye in both rows looks right.', catches: ['Uses a word more than once'] },
    { name: 'Lonely cells in every row', in: { grid: ['.#.#.', '.#.#.'], words: ['up', 'on', 'it'] }, breaks: 'Looking for words with one letter. The cells stand alone in their rows and belong only to words that go down.', catches: ['Takes single cells for places'] },
    { name: 'One letter, two words', in: { grid: ['.....', '.##..'], words: ['no', 'to', 'ocean', 'at', 'or'] }, breaks: 'Wiping a word out completely. Its letters in the first row belong to ocean and have to stay.', catches: ['Wipes out the letters of crossing words'] },
    { name: 'Three turns', in: { grid: ['.##', '...', '#..'], words: ['pig', 'go', 'to', 'it', 'up'] }, breaks: 'Putting black or empty cells back instead of the letters that were there. The letters of pig are needed again.', catches: ['Wipes out the letters of crossing words'] },
    { name: 'No black cell', in: { grid: ['...', '...', '...'], words: ['hat', 'ago', 'ham', 'age', 'ton', 'men'] }, breaks: 'Every letter belongs to two words, and all six have three letters. A word that is laid down too early has to go again.', catches: ['Never takes a word back'] },
    { name: 'The crossing never fits', in: { grid: ['...', '#.#', '#.#'], words: ['tip', 'oak'] }, breaks: 'Returning a grid that is half full. Neither word has the first letter of the other in its middle.', catches: ['Writes over the letters of crossing words'] },
    { name: 'Fifteen by fifteen', make: () => { const { grid, words } = lattice(15838); return { grid, words } }, want: () => lattice(15838).rows, breaks: 'Filling all places across first. Twelve words of seven letters go there in 479 million ways, and no two of them cross.', catches: ['places-in-order'] },
    { name: 'One wrong letter', make: () => spoilt(7919), want: () => [], breaks: 'Going through all ways to spread the twelve words before one can say that there is no filling.', catches: ['places-in-order'] },
    { name: 'Only three different letters', make: () => spoilt(31676, 'eno'), want: () => [], breaks: 'Trusting that letters alone cut enough. With e, n and o only, many words fit at first, and the place to fill next has to be chosen anew each time.', catches: ['places-in-order'] },
  ],
  random: (r) => small(r),

  approaches: [
    {
      id: 'places-in-order',
      name: 'One place after the other',
      time: 'O(w!)', space: 'O(w · m)',
      cost: 'For w words with up to m letters: the first place has w words to try, the next one w − 1, and so on. Lengths and crossings cut a lot of it, but places that do not cross each other cut nothing.',
      idea: [
        'Collect the places first, as lists of cells: all across, then all down. After that there is no difference between the two directions.',
        'Go through the places in this order. In each of them try the words that are still free, have the right length and agree with the letters that stand there already. Write the word and go on with the next place.',
        'If a later place finds no word, come back, put the cells as they were before and try the next word.',
      ],
      right: 'Every filling gives each place one of the words, and the search tries all words for each place except those that do not fit what is written already. So a right filling is never passed by. When the last place is done, every place has a word of the right length, and no letter was ever changed by a crossing word.',
      use: 'Fine for small crosswords or when most words have different lengths. With many words of one length the order of the places is its weak point.',
      views: { grid: GRID, words: WORDS },
      *steps({ grid, words }) {
        const places = placesOf(grid), letters = grid.map((row) => [...row]), used = new Set(), events = []
        const draw = (marks, say, rows, tone, gone, now = []) => ({ at: marks, say, vars: {}, grid: { rows: rows.map((row) => [...row]), tone }, words: { cells: words, tone: { gone: gone.filter((w) => !now.includes(w)), now } } })
        const snap = () => letters.map((row) => [...row])
        yield draw('places', `${places.length === 1 ? 'There is one place' : `There are ${places.length} places`}: ${places.filter(across).length} across and ${places.filter((p) => !across(p)).length} down. Fill them in this order.`, grid, { pair: at(places.flat()) }, [])
        const fits = (word, place) => word.length === place.length && place.every(([r, c], i) => letters[r][c] === '.' || letters[r][c] === word[i])
        const fill = (k) => {
          if (k === places.length) return true
          const place = places[k]
          let tries = 0
          for (const word of words) {
            if (used.has(word) || !fits(word, place)) continue
            const before = place.map(([r, c]) => letters[r][c])
            place.forEach(([r, c], i) => { letters[r][c] = word[i] })
            used.add(word)
            events.push({ place, word, again: tries++ > 0, rows: snap(), used: [...used] })
            if (fill(k + 1)) return true
            place.forEach(([r, c], i) => { letters[r][c] = before[i] })
            used.delete(word)
          }
          events.push({ place, stuck: true, tries, rows: snap(), used: [...used] })
          return false
        }
        const ok = fill(0)
        if (!ok) events.pop()
        const last = events.length - 1, cut = events.length > HEAD + 6 ? HEAD : events.length
        for (const [i, e] of events.entries()) {
          if (i >= cut && i < last) continue
          const where = big(nameOf(e.place, places)), here = e.place.map(([r, c]) => e.rows[r][c].replace('.', '_')).join('')
          if (i >= cut) yield draw(['try', 'write', 'back', 'stuck'], ok ? `The search goes on like this. ${last - cut} steps later the last word is written: ${e.word}.` : `The search goes on like this for ${last - cut} more steps, until the first place has no word left.`, e.rows, { now: ok ? at(e.place) : [] }, e.used)
          else if (e.stuck) yield draw(['try', 'stuck'], e.tries ? `${where}: no other word fits. Go back one place more.` : `${where}: ${/[a-z]/.test(here) ? `none of the free words fits ${here}` : `no free word has ${here.length} letters`}. Go back.`, e.rows, { bad: at(e.place) }, e.used)
          else yield draw(e.again ? ['back', 'try', 'write'] : ['try', 'write'], e.again ? `${where}: take the word back. The next one that fits is ${e.word}.` : i ? `${where}: ${e.word} fits. Write it.` : `${where}: ${e.word} is the first word with the right length. Write it.`, e.rows, { now: at(e.place) }, e.used, [e.word])
        }
        if (!ok) { yield draw('none', 'The first place has no word left to try. There is no filling, so return an empty list.', grid, {}, []); return [] }
        yield draw(['full', 'end'], 'Every place has its word. Return the rows.', snap(), { good: at(places.flat()) }, words)
        return letters.map((row) => row.join(''))
      },
      code: {
        python: `
def find_places(grid):
    height, width = len(grid), len(grid[0])
    lines = [[(r, c) for c in range(width)] for r in range(height)]
    lines += [[(r, c) for r in range(height)] for c in range(width)]
    places = []
    for line in lines:
        run = []
        for cell in line + [None]:
            if cell and grid[cell[0]][cell[1]] == ".":
                run.append(cell)
            else:
                if len(run) > 1:
                    places.append(run)
                run = []
    return places


def fill_crossword(grid, words):
    places = find_places(grid)                            #@ places
    letters = [list(row) for row in grid]
    used = set()

    def fits(word, place):
        return len(word) == len(place) and all(
            letters[r][c] in (".", x) for (r, c), x in zip(place, word))

    def write(text, place):
        for (r, c), x in zip(place, text):
            letters[r][c] = x

    def fill(k):
        if k == len(places):                              #@ full
            return True                                   #@ full
        place = places[k]
        for word in words:                                #@ try
            if word not in used and fits(word, place):    #@ try
                before = [letters[r][c] for r, c in place]   #@ write
                write(word, place)                        #@ write
                used.add(word)                            #@ write
                if fill(k + 1):
                    return True
                write(before, place)                      #@ back
                used.remove(word)                         #@ back
        return False                                      #@ stuck

    if not fill(0):
        return []                                         #@ none
    return ["".join(row) for row in letters]              #@ end
`,
        js: `
function findPlaces(grid) {
  const height = grid.length, width = grid[0].length, places = [];
  function look(start, step, count) {
    let run = [];
    for (let i = 0; i <= count; i++) {
      const cell = start + i * step;
      if (i < count && grid[Math.floor(cell / width)][cell % width] === '.') run.push(cell);
      else {
        if (run.length > 1) places.push(run);
        run = [];
      }
    }
  }
  for (let r = 0; r < height; r++) look(r * width, 1, width);
  for (let c = 0; c < width; c++) look(c, width, height);
  return places;
}

function fillCrossword(grid, words) {
  const places = findPlaces(grid);                        //@ places
  const letters = [...grid.join('')], used = new Set();
  const fits = (word, place) => word.length === place.length
    && place.every((cell, i) => letters[cell] === '.' || letters[cell] === word[i]);
  const write = (text, place) => place.forEach((cell, i) => { letters[cell] = text[i]; });

  function fill(k) {
    if (k === places.length) return true;                 //@ full
    const place = places[k];
    for (const word of words) {                           //@ try
      if (used.has(word) || !fits(word, place)) continue; //@ try
      const before = place.map((cell) => letters[cell]);  //@ write
      write(word, place);                                 //@ write
      used.add(word);                                     //@ write
      if (fill(k + 1)) return true;
      write(before, place);                               //@ back
      used.delete(word);                                  //@ back
    }
    return false;                                         //@ stuck
  }

  if (!fill(0)) return [];                                //@ none
  const width = grid[0].length;                           //@ end
  return grid.map((_, r) => letters.slice(r * width, (r + 1) * width).join(''));   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<int[]> places;
  static char[] letters;
  static String[] words;
  static boolean[] used;

  static void look(int start, int step, int count) {
    int length = 0;
    for (int i = 0; i <= count; i++) {
      if (i < count && letters[start + i * step] == '.') { length++; continue; }
      if (length > 1) {
        int[] place = new int[length];
        for (int k = 0; k < length; k++) place[k] = start + (i - length + k) * step;
        places.add(place);
      }
      length = 0;
    }
  }

  static boolean fits(String word, int[] place) {
    if (word.length() != place.length) return false;
    for (int i = 0; i < place.length; i++) {
      if (letters[place[i]] != '.' && letters[place[i]] != word.charAt(i)) return false;
    }
    return true;
  }

  static boolean fill(int k) {
    if (k == places.size()) return true;                  //@ full
    int[] place = places.get(k);
    for (int w = 0; w < words.length; w++) {              //@ try
      if (used[w] || !fits(words[w], place)) continue;    //@ try
      char[] before = letters.clone();                    //@ write
      for (int i = 0; i < place.length; i++) letters[place[i]] = words[w].charAt(i);   //@ write
      used[w] = true;                                     //@ write
      if (fill(k + 1)) return true;
      letters = before;                                   //@ back
      used[w] = false;                                    //@ back
    }
    return false;                                         //@ stuck
  }

  static String[] fillCrossword(String[] grid, String[] list) {
    int height = grid.length, width = grid[0].length();
    words = list;
    used = new boolean[words.length];
    letters = String.join("", grid).toCharArray();
    places = new ArrayList<>();                           //@ places
    for (int r = 0; r < height; r++) look(r * width, 1, width);   //@ places
    for (int c = 0; c < width; c++) look(c, width, height);   //@ places
    if (!fill(0)) return new String[0];                   //@ none
    String[] rows = new String[height];                   //@ end
    for (int r = 0; r < height; r++) rows[r] = new String(letters, r * width, width);   //@ end
    return rows;                                          //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<vector<int>> places;
string letters;
vector<bool> used;

void look(int start, int step, int count) {
  vector<int> run;
  for (int i = 0; i <= count; i++) {
    int cell = start + i * step;
    if (i < count && letters[cell] == '.') {
      run.push_back(cell);
      continue;
    }
    if (run.size() > 1) places.push_back(run);
    run.clear();
  }
}

bool fits(const string& word, const vector<int>& place) {
  if (word.size() != place.size()) return false;
  for (size_t i = 0; i < place.size(); i++) {
    if (letters[place[i]] != '.' && letters[place[i]] != word[i]) return false;
  }
  return true;
}

bool fill(size_t k, const vector<string>& words) {
  if (k == places.size()) return true;                    //@ full
  const vector<int>& place = places[k];
  for (size_t w = 0; w < words.size(); w++) {             //@ try
    if (used[w] || !fits(words[w], place)) continue;      //@ try
    string before = letters;                              //@ write
    for (size_t i = 0; i < place.size(); i++) letters[place[i]] = words[w][i];   //@ write
    used[w] = true;                                       //@ write
    if (fill(k + 1, words)) return true;
    letters = before;                                     //@ back
    used[w] = false;                                      //@ back
  }
  return false;                                           //@ stuck
}

vector<string> fillCrossword(const vector<string>& grid, const vector<string>& words) {
  int height = grid.size(), width = grid[0].size();
  letters = "";
  for (const string& row : grid) letters += row;
  places.clear();
  used.assign(words.size(), false);
  for (int r = 0; r < height; r++) look(r * width, 1, width);   //@ places
  for (int c = 0; c < width; c++) look(c, width, height);   //@ places
  if (!fill(0, words)) return {};                         //@ none
  vector<string> rows;                                    //@ end
  for (int r = 0; r < height; r++) rows.push_back(letters.substr(r * width, width));   //@ end
  return rows;                                            //@ end
}
`,
      },
    },
    {
      id: 'fewest-words-first',
      name: 'The place with the fewest words first',
      time: 'O(w!)', space: 'O(w · m)',
      cost: 'In the worst case it is as much as before, for nobody can promise that the counts help. In crosswords they nearly always do: most places have a single word left soon after the first one is written. Each step counts the words of all open places again.',
      idea: [
        'The order of the places is up to you. So do not fix it. Before each step, count for every open place how many of the free words fit there now.',
        'Take the place with the smallest number. If it is 0, go back at once, for this place will never be filled. If it is 1, there is nothing to choose, and the new letters make the next counts smaller.',
        'Only then try words, as few as possible. Everything else stays as it was, also the taking back: keep the old letters of the place before you write, and put exactly those back.',
      ],
      right: 'Every open place needs a word in the end, so it does no harm to begin with any of them. At the chosen place all fitting words are tried, so no filling is lost. A count of 0 can only stay 0 while more letters are written and words are used up. So going back there is never too early.',
      use: 'In number puzzles, in timetables, when colouring maps: wherever things have to be spread and the choices are not equally many. Decide first where the least can be chosen.',
      views: { grid: GRID, words: WORDS, counts: { type: 'map', label: 'fitting words for each open place' } },
      *steps({ grid, words }) {
        const places = placesOf(grid), letters = grid.map((row) => [...row]), used = new Set(), events = []
        const draw = (marks, say, rows, tone, gone, now, counts, mark = {}) => ({ at: marks, say, vars: {}, grid: { rows: rows.map((row) => [...row]), tone }, words: { cells: words, tone: { gone: gone.filter((w) => !now.includes(w)), now } }, counts: { pairs: counts, tone: mark } })
        const snap = () => letters.map((row) => [...row])
        const fits = (word, place) => word.length === place.length && place.every(([r, c], i) => letters[r][c] === '.' || letters[r][c] === word[i])
        const choices = (place) => words.filter((word) => !used.has(word) && fits(word, place))
        const countsOf = (open) => open.map((place) => [nameOf(place, places), `${choices(place).length}`])
        yield draw('places', `${places.length === 1 ? 'There is one place' : `There are ${places.length} places`}. Count for each of them how many words fit.`, grid, { pair: at(places.flat()) }, [], [], countsOf(places))
        const fill = (open) => {
          if (!open.length) return true
          const all = open.map((place) => choices(place)), least = Math.min(...all.map((x) => x.length)), i = all.findIndex((x) => x.length === least)
          const place = open[i], counts = countsOf(open)
          for (const [k, word] of all[i].entries()) {
            const before = place.map(([r, c]) => letters[r][c])
            place.forEach(([r, c], n) => { letters[r][c] = word[n] })
            used.add(word)
            events.push({ place, word, least, k, open: open.length, rows: snap(), used: [...used], counts })
            if (fill(open.filter((p) => p !== place))) return true
            place.forEach(([r, c], n) => { letters[r][c] = before[n] })
            used.delete(word)
          }
          events.push({ place, stuck: true, least, rows: snap(), used: [...used], counts })
          return false
        }
        const ok = fill(places)
        if (!ok) events.pop()
        const last = events.length - 1, cut = events.length > HEAD + 6 ? HEAD : events.length
        for (const [i, e] of events.entries()) {
          if (i >= cut && i < last) continue
          const name = nameOf(e.place, places), here = e.place.map(([r, c]) => e.rows[r][c].replace('.', '_')).join('')
          if (i >= cut) yield draw(['count', 'write', 'back'], ok ? `The search goes on like this. ${last - cut} steps later the last word is written: ${e.word}.` : `The search goes on like this for ${last - cut} more steps, until the first place has no word left.`, e.rows, { now: ok ? at(e.place) : [] }, e.used, [], e.counts)
          else if (e.stuck) yield draw(e.least ? ['count', 'write', 'back', 'stuck'] : ['count', 'stuck'], e.least ? `${big(name)}: ${e.least === 1 ? 'there was only this one word' : `all ${e.least} words are tried`}. Go back one place more.` : `${big(name)}: no free word fits${/[a-z]/.test(here) ? ` ${here}` : ''}. That is 0, so go back.`, e.rows, { bad: at(e.place) }, e.used, [], e.counts, { bad: [name] })
          else yield draw(e.k ? ['back', 'write'] : ['count', 'write'], e.k ? `${big(name)}: take the word back and write the next one, ${e.word}.` : e.open === 1 ? `One place is left, ${name}. The word ${e.word} fits. Write it.` : `${e.least === 1 ? 'Only one word fits' : `The smallest number is ${e.least}:`} ${name}. Write ${e.word}.`, e.rows, { now: at(e.place) }, e.used, [e.word], e.counts, { now: [name] })
        }
        if (!ok) { yield draw(events.length ? 'none' : ['count', 'stuck', 'none'], events.length ? 'No word is left to try at the first place. There is no filling, so return an empty list.' : 'For one place no word fits from the beginning. There is no filling, so return an empty list.', grid, {}, [], [], countsOf(places).filter(() => false)); return [] }
        yield draw(['full', 'end'], 'No place is open any more. Return the rows.', snap(), { good: at(places.flat()) }, words, [], [])
        return letters.map((row) => row.join(''))
      },
      code: {
        python: `
def find_places(grid):
    height, width = len(grid), len(grid[0])
    lines = [[(r, c) for c in range(width)] for r in range(height)]
    lines += [[(r, c) for r in range(height)] for c in range(width)]
    places = []
    for line in lines:
        run = []
        for cell in line + [None]:
            if cell and grid[cell[0]][cell[1]] == ".":
                run.append(cell)
            else:
                if len(run) > 1:
                    places.append(run)
                run = []
    return places


def fill_crossword(grid, words):
    places = find_places(grid)                            #@ places
    letters = [list(row) for row in grid]
    used = set()

    def fits(word, place):
        return len(word) == len(place) and all(
            letters[r][c] in (".", x) for (r, c), x in zip(place, word))

    def write(text, place):
        for (r, c), x in zip(place, text):
            letters[r][c] = x

    def fill(left):
        if not left:                                      #@ full
            return True                                   #@ full
        best, choices = None, words
        for place in left:                                #@ count
            fitting = [w for w in words if w not in used and fits(w, place)]   #@ count
            if best is None or len(fitting) < len(choices):   #@ count
                best, choices = place, fitting            #@ count
        for word in choices:
            before = [letters[r][c] for r, c in best]     #@ write
            write(word, best)                             #@ write
            used.add(word)                                #@ write
            if fill([place for place in left if place is not best]):
                return True
            write(before, best)                           #@ back
            used.remove(word)                             #@ back
        return False                                      #@ stuck

    if not fill(places):
        return []                                         #@ none
    return ["".join(row) for row in letters]              #@ end
`,
        js: `
function findPlaces(grid) {
  const height = grid.length, width = grid[0].length, places = [];
  function look(start, step, count) {
    let run = [];
    for (let i = 0; i <= count; i++) {
      const cell = start + i * step;
      if (i < count && grid[Math.floor(cell / width)][cell % width] === '.') run.push(cell);
      else {
        if (run.length > 1) places.push(run);
        run = [];
      }
    }
  }
  for (let r = 0; r < height; r++) look(r * width, 1, width);
  for (let c = 0; c < width; c++) look(c, width, height);
  return places;
}

function fillCrossword(grid, words) {
  const places = findPlaces(grid);                        //@ places
  const letters = [...grid.join('')], used = new Set();
  const fits = (word, place) => word.length === place.length
    && place.every((cell, i) => letters[cell] === '.' || letters[cell] === word[i]);
  const write = (text, place) => place.forEach((cell, i) => { letters[cell] = text[i]; });

  function fill(left) {
    if (left.length === 0) return true;                   //@ full
    let best = null, choices = [];
    for (const place of left) {                           //@ count
      const fitting = words.filter((word) => !used.has(word) && fits(word, place));   //@ count
      if (best === null || fitting.length < choices.length) {   //@ count
        best = place;                                     //@ count
        choices = fitting;                                //@ count
      }
    }
    for (const word of choices) {
      const before = best.map((cell) => letters[cell]);   //@ write
      write(word, best);                                  //@ write
      used.add(word);                                     //@ write
      if (fill(left.filter((place) => place !== best))) return true;
      write(before, best);                                //@ back
      used.delete(word);                                  //@ back
    }
    return false;                                         //@ stuck
  }

  if (!fill(places)) return [];                           //@ none
  const width = grid[0].length;                           //@ end
  return grid.map((_, r) => letters.slice(r * width, (r + 1) * width).join(''));   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static List<int[]> places;
  static char[] letters;
  static String[] words;
  static boolean[] used;

  static void look(int start, int step, int count) {
    int length = 0;
    for (int i = 0; i <= count; i++) {
      if (i < count && letters[start + i * step] == '.') { length++; continue; }
      if (length > 1) {
        int[] place = new int[length];
        for (int k = 0; k < length; k++) place[k] = start + (i - length + k) * step;
        places.add(place);
      }
      length = 0;
    }
  }

  static boolean fits(String word, int[] place) {
    if (word.length() != place.length) return false;
    for (int i = 0; i < place.length; i++) {
      if (letters[place[i]] != '.' && letters[place[i]] != word.charAt(i)) return false;
    }
    return true;
  }

  static boolean fill(List<int[]> left) {
    if (left.isEmpty()) return true;                      //@ full
    int[] best = null;
    List<Integer> choices = new ArrayList<>();
    for (int[] place : left) {                            //@ count
      List<Integer> fitting = new ArrayList<>();          //@ count
      for (int w = 0; w < words.length; w++) {            //@ count
        if (!used[w] && fits(words[w], place)) fitting.add(w);   //@ count
      }
      if (best == null || fitting.size() < choices.size()) {   //@ count
        best = place;                                     //@ count
        choices = fitting;                                //@ count
      }
    }
    List<int[]> rest = new ArrayList<>(left);
    rest.remove(best);
    for (int w : choices) {
      char[] before = letters.clone();                    //@ write
      for (int i = 0; i < best.length; i++) letters[best[i]] = words[w].charAt(i);   //@ write
      used[w] = true;                                     //@ write
      if (fill(rest)) return true;
      letters = before;                                   //@ back
      used[w] = false;                                    //@ back
    }
    return false;                                         //@ stuck
  }

  static String[] fillCrossword(String[] grid, String[] list) {
    int height = grid.length, width = grid[0].length();
    words = list;
    used = new boolean[words.length];
    letters = String.join("", grid).toCharArray();
    places = new ArrayList<>();                           //@ places
    for (int r = 0; r < height; r++) look(r * width, 1, width);   //@ places
    for (int c = 0; c < width; c++) look(c, width, height);   //@ places
    if (!fill(places)) return new String[0];              //@ none
    String[] rows = new String[height];                   //@ end
    for (int r = 0; r < height; r++) rows[r] = new String(letters, r * width, width);   //@ end
    return rows;                                          //@ end
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<vector<int>> places;
string letters;
vector<bool> used;

void look(int start, int step, int count) {
  vector<int> run;
  for (int i = 0; i <= count; i++) {
    int cell = start + i * step;
    if (i < count && letters[cell] == '.') {
      run.push_back(cell);
      continue;
    }
    if (run.size() > 1) places.push_back(run);
    run.clear();
  }
}

bool fits(const string& word, const vector<int>& place) {
  if (word.size() != place.size()) return false;
  for (size_t i = 0; i < place.size(); i++) {
    if (letters[place[i]] != '.' && letters[place[i]] != word[i]) return false;
  }
  return true;
}

bool fill(const vector<vector<int>>& left, const vector<string>& words) {
  if (left.empty()) return true;                          //@ full
  size_t best = 0;
  vector<int> choices;
  for (size_t k = 0; k < left.size(); k++) {              //@ count
    vector<int> fitting;                                  //@ count
    for (size_t w = 0; w < words.size(); w++) {           //@ count
      if (!used[w] && fits(words[w], left[k])) fitting.push_back(w);   //@ count
    }
    if (k == 0 || fitting.size() < choices.size()) {      //@ count
      best = k;                                           //@ count
      choices = fitting;                                  //@ count
    }
  }
  const vector<int> place = left[best];
  vector<vector<int>> rest = left;
  rest.erase(rest.begin() + best);
  for (int w : choices) {
    string before = letters;                              //@ write
    for (size_t i = 0; i < place.size(); i++) letters[place[i]] = words[w][i];   //@ write
    used[w] = true;                                       //@ write
    if (fill(rest, words)) return true;
    letters = before;                                     //@ back
    used[w] = false;                                      //@ back
  }
  return false;                                           //@ stuck
}

vector<string> fillCrossword(const vector<string>& grid, const vector<string>& words) {
  int height = grid.size(), width = grid[0].size();
  letters = "";
  for (const string& row : grid) letters += row;
  places.clear();
  used.assign(words.size(), false);
  for (int r = 0; r < height; r++) look(r * width, 1, width);   //@ places
  for (int c = 0; c < width; c++) look(c, width, height);   //@ places
  if (!fill(places, words)) return {};                    //@ none
  vector<string> rows;                                    //@ end
  for (int r = 0; r < height; r++) rows.push_back(letters.substr(r * width, width));   //@ end
  return rows;                                            //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Wipes out the letters of crossing words', js: SOLVER.replace('= before[i];', "= '.';") },
    { name: 'Never takes a word back', js: SOLVER.replace('if (fill(k + 1)) return true;', 'return fill(k + 1);') },
    { name: 'Uses a word more than once', js: SOLVER.replace('used.add(word);', '') },
    { name: 'Takes single cells for places', js: SOLVER.replace('run.length > 1', 'run.length > 0') },
    { name: 'Fills only the places across', js: SOLVER.replace(/\n  lines.push.*/, '') },
    { name: 'Writes over the letters of crossing words', js: SOLVER.replace(/\n.*letters\[r\]\[c\] === word\[i\]\)\) continue;/, '') },
  ],
  mistakes: [
    { title: 'Wiping out a whole word', text: 'When a word is taken back, some of its cells may hold letters that were there before, from a word that crosses it. Keep the old content of the place and put back exactly that.', wrong: 'Wipes out the letters of crossing words', shows: { grid: ['.....', '.##..'], words: ['no', 'to', 'ocean', 'at', 'or'] } },
    { title: 'Looking for words of one letter', text: 'In many grids most rows have white cells that stand alone. They belong to a word in the other direction only. If you list them as places, no word fits and the answer is empty.', wrong: 'Takes single cells for places', shows: { grid: ['..#', '#..'], words: ['in', 'or', 'no'] } },
    { title: 'Forgetting which words are used', text: 'Two places of the same length that do not cross would both get the first word of the list. Mark a word when you write it, and take the mark away when you take the word back.', wrong: 'Uses a word more than once', shows: { grid: ['..', '##', '..'], words: ['we', 'us'] } },
    { title: 'Counting only once', text: 'A count from the beginning is out of date as soon as a word is written. Count again before each choice. It looks like a waste, yet it is what keeps the search short.' },
  ],
  questions: [
    { q: 'Why are the places listed before anything else?', a: 'With the cells of each place in a list, one function checks and writes both directions. Otherwise you need every loop twice, once for the rows and once for the columns.' },
    { q: 'May I take the longest words first instead?', a: 'That is a good rule too, since long words cross many others. But it looks only at the beginning. The number of fitting words also notices what has been written since.' },
    { q: 'Is it enough to remember the letters that were written?', a: 'Yes, if you note for each cell whether this word wrote it. Copying the old content of the place does the same with less code.' },
    { q: 'How would I find all fillings?', a: 'Do not stop at the first one. Copy the grid whenever no place is open, and go on as if it had failed. Then the search also has to walk through everything after the first hit.' },
    { q: 'What if there are more words than places?', a: 'The search stays the same, and some words are left at the end. Only the counts get larger, so there is more to choose and more to take back.' },
  ],
  related: ['many-words-in-a-grid', 'fill-a-number-puzzle', 'trace-a-word-in-a-grid', 'lay-the-pieces-into-the-box'],
}
