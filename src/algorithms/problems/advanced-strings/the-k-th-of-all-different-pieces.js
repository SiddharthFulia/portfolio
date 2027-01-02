const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const quote = (piece) => `“${piece}”`
const list = (items) => (items.length < 2 ? `${items[0] ?? ''}` : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)
const letters = (n) => `${n} ${n === 1 ? 'letter' : 'letters'}`

const sorted = (line) => range(0, line.length).sort((a, b) => (line.slice(a) < line.slice(b) ? -1 : 1))
const shared = (line, a, b) => { let k = 0; while (Math.max(a, b) + k < line.length && line[a + k] === line[b + k]) k++; return k }
// How many pieces the endings bring, line by line
const sums = (line, order, same) => order.reduce((up, i, row) => [...up, up[row] + line.length - i - same[row]], [0])
const fibonacci = (n) => { let a = 'a', b = 'ab'; while (b.length < n) [a, b] = [b, b + a]; return b.slice(0, n) }
const SIGNS = 'abcdefghijklmnopqrstuvwxyz'
const MOST = 6000000000

// The quick solution in JavaScript. Two mistakes are made out of it below.
const QUICK = `
function lookUp(line, pages) {
  const n = line.length, keys = new Float64Array(n), packed = new Float64Array(n);
  const rank = Int32Array.from(line, (letter) => letter.charCodeAt(0));  //@ sort
  const order = new Int32Array(n);
  for (let size = 1, count = 0; count < n; size *= 2) {   //@ sort
    const half = size >> 1;
    for (let i = 0; i < n; i++) {
      const after = half && i + half < n ? rank[i + half] : 0;
      keys[i] = rank[i] * (n + 200) + after;              //@ sort
      packed[i] = keys[i] * n + i;
    }
    packed.sort();                                        //@ sort
    count = 0;
    for (let row = 0, before = -1; row < n; row++) {
      const i = packed[row] % n;
      if (keys[i] !== before) count++;
      before = keys[i];
      order[row] = i;
      rank[i] = count;                                    //@ sort
    }
  }

  const same = new Int32Array(n), upTo = [0];             //@ share
  for (let i = 0, k = 0; i < n; i++) {                    //@ share
    k = rank[i] === 1 ? 0 : Math.max(0, k - 1);           //@ share
    if (rank[i] === 1) continue;
    const above = order[rank[i] - 2];                     //@ share
    while (Math.max(i, above) + k < n && line[i + k] === line[above + k]) k++;
    same[rank[i] - 1] = k;                                //@ share
  }
  for (let row = 0; row < n; row++) {                     //@ sum
    upTo.push(upTo[row] + n - order[row] - same[row]);    //@ sum
  }

  const found = pages.map(() => [-1, -1]), asked = [];
  for (let q = 0; q < pages.length; q++) {
    if (pages[q] > upTo[n]) continue;                     //@ find
    let row = 0, last = n - 1;                            //@ row
    while (row < last) {                                  //@ row
      const middle = (row + last) >> 1;
      if (upTo[middle + 1] >= pages[q]) last = middle;
      else row = middle + 1;
    }
    asked.push([same[row] + pages[q] - upTo[row], row, q]);  //@ row
  }
  asked.sort((a, b) => b[0] - a[0]);

  const group = Array.from({ length: n }, (_, row) => row), first = order.slice();
  const head = (row) => {
    while (group[row] !== row) row = group[row] = group[group[row]];
    return row;
  };
  const borders = group.slice(1).sort((a, b) => same[a] - same[b]);
  for (const [length, row, q] of asked) {
    while (borders.length && same[borders[borders.length - 1]] >= length) {  //@ unite
      const below = head(borders.pop()), above = head(below - 1);  //@ join
      group[below] = above;                               //@ join
      first[above] = Math.min(first[above], first[below]);  //@ join
    }
    found[q] = [first[head(row)], length];                //@ place
  }
  return found;                                           //@ end
}
`
const plain = QUICK.replace(/ *\/\/@.*$/gm, '')
// Writes all pieces down and sorts them. What is wrong is put in.
const WRITE = ({ all = '[...new Set(list)]', order = 'a < b ? -1 : a > b ? 1 : 0', page = 'page - 1', end = 'found' }) => `
function lookUp(line, pages) {
  const list = [];
  for (let i = 0; i < line.length; i++) {
    for (let j = i + 1; j <= line.length; j++) list.push(line.slice(i, j));
  }
  const book = ${all}.sort((a, b) => (${order}));
  const found = pages.map((page) => {
    const piece = book[${page}];
    return piece === undefined ? [-1, -1] : [line.indexOf(piece), piece.length];
  });
  return ${end};
}
`

export default {
  rank: 6024,
  title: 'The k-th of all different pieces',
  known: ['suffix array', 'k-th distinct substring'],
  also: ['kth distinct substring', 'kth lexicographically smallest substring', 'k-th substring in dictionary order'],
  level: 'hard',
  sections: ['binary-search', 'strings'],
  parts: { 'advanced-strings': 'lcp-array', 'binary-search': 'k-th-of-many', strings: 'pattern-search' },
  tags: ['suffix array', 'binary search', 'prefix sums', 'union-find', 'offline queries'],
  topics: ['searching', 'dsu'],
  about: 'A book has one page for each different piece of a long line, in dictionary order. Which piece stands on page five billion?',

  task: [
    'An artist makes a book out of a single long `line` of small letters. For every different piece that can be cut out of the line without a gap there is one page, and the pages are sorted like the words of a dictionary: “op” comes before “opp”, and “opp” before “p”. The first page has the number 1.',
    'Visitors name some of the `pages`. Return for each of them, in the same order, where its piece stands in the line for the first time and how long it is, as `[beginning, length]`. The beginning is counted from 0. If the book has fewer pages, return `[-1, -1]` for this visitor.',
  ],
  call: {
    name: 'lookUp',
    takes: {
      line: { type: 'string', label: 'Line', least: 1, upTo: 100000, most: 7, letters: 'a-z', lettersSay: 'only small letters from a to z' },
      pages: { type: 'long[]', label: 'Pages', least: 1, upTo: 100000, min: 1, max: MOST, most: 5 },
    },
    gives: 'int[][]',
  },
  examples: [
    { in: { line: 'oppop', pages: [2, 6, 10, 12] }, out: [[0, 2], [1, 1], [1, 3], [-1, -1]], why: 'The book has 11 pages: o, op, opp, oppo, oppop, p, po, pop, pp, ppo, ppop. Page 2 is “op”. It stands at 3 as well, but first at 0.' },
    { in: { line: 'eeee', pages: [4, 6, 2] }, out: [[0, 4], [-1, -1], [0, 2]], why: 'There are only four different pieces: e, ee, eee and eeee.' },
    { in: { line: 'dab', pages: [4, 6] }, out: [[0, 1], [0, 3]], why: 'The pages are a, ab, b, d, da, dab. All letters are different, so every piece has one place.' },
  ],
  limits: [
    { is: 'A line of 1 to 100,000 letters', so: 'The book can have up to 5,000,050,000 pages. Nobody can write them down, and the numbers need more than 32 bits.' },
    { is: '1 to 100,000 visitors', so: 'Walking through the line once for each visitor is 10 billion steps.' },
    { is: 'Pages from 1 to 6,000,000,000', so: 'Some visitors name a page that no book of this kind has.' },
  ],
  hints: [
    'Every piece is the beginning of an ending of the line. Sort all endings like words. Which beginnings of one ending were not there already in the line above it?',
    'An ending brings as many new pages as it is longer than what it shares with the one above. Add these numbers up from top to bottom. Then half of the endings can be ruled out with one look.',
    'The ending that you find need not be the first place of the piece. All endings that begin with the piece stand below each other. If the longest pieces are asked first, these groups only ever grow together.',
  ],
  asks: {
    views: { line: { type: 'row', label: 'line' }, book: { type: 'items', label: 'pages of the book' }, found: { type: 'items', label: 'beginning, length' } },
    *steps() {
      const line = 'oppop', book = ['o', 'op', 'opp', 'oppo', 'oppop', 'p', 'po', 'pop', 'pp', 'ppo', 'ppop']
      const at = (say, tone, page, found) => ({ say, line: { cells: line, tone }, book: { cells: book, tone: page === undefined ? {} : { now: [page - 1] } }, found: { cells: found } })
      yield at('All different pieces of the line, sorted like words, one on each page.', {}, undefined, [])
      yield at('Page 2 is “op”. It stands at 0 and at 3, and the first place counts.', { good: [0, 1], pair: [3, 4] }, 2, ['0, 2'])
      yield at('Page 6 is the single letter p. It stands first at 1.', { good: [1], pair: [2, 4] }, 6, ['0, 2', '1, 1'])
      yield at('Page 10 is “ppo”, from 1 on, with 3 letters.', { good: [1, 2, 3] }, 10, ['0, 2', '1, 1', '1, 3'])
      yield at('There is no page 12.', {}, undefined, ['0, 2', '1, 1', '1, 3', '-1, -1'])
    },
  },
  hidden: [
    { name: 'One letter', in: { line: 'u', pages: [2, 1] }, breaks: 'Code that reads behind the end of the book. It has one page here.', catches: ['Gives the last piece for a page that is not there'] },
    { name: 'Equal letters', in: { line: 'lllll', pages: [5, 1, 3, 6] }, breaks: 'Giving a page to every place. 15 pieces can be cut out, but only five are different.', catches: ['Gives equal pieces a page each', 'Takes the place of the sorted ending'] },
    { name: 'The first place is the third in the list', in: { line: 'sussex', pages: [3] }, breaks: 'Looking only at the next ending. Of the three that begin with s, the one at 0 stands last.', catches: ['Looks only one line further down', 'Takes the place of the sorted ending'] },
    { name: 'Long before short', in: { line: 'mild', pages: [3, 7] }, breaks: 'Sorting by length first. “ild” comes before “l” in a dictionary.', catches: ['Sorts the short pieces first'] },
    { name: 'The same page twice', in: { line: 'deeded', pages: [8, 1, 8, 15] }, breaks: 'Returning the answers in the order in which they were worked out.', catches: ['Returns the answers from long to short'] },
    { name: 'The last page and the one behind it', in: { line: 'ororo', pages: [9, 10] }, breaks: 'Being off by one page at the end of the book.', catches: ['Gives the last piece for a page that is not there'] },
    { name: 'Every page of a book', in: { line: 'abcabab', pages: range(1, 26) }, breaks: 'Being off by one where one ending stops and the next one begins. Every border is asked here.', catches: ['Gives equal pieces a page each', 'Looks only one line further down'] },
    { name: '200 letters of two kinds', size: 200, make: (r, n) => ({ line: r.word(n, 'ab'), pages: r.ints(n, 1, Math.max(1, (n * n) >> 1)) }), breaks: 'Every small mistake about the first place. Short pieces stand at dozens of places here.', catches: ['Takes the place of the sorted ending', 'Returns the answers from long to short'] },
    { name: 'Largest size, letters by chance', size: 100000, make: (r, n) => ({ line: r.word(n, SIGNS), pages: [MOST, ...r.ints(n - 1, 1, (n * (n + 1)) / 2)] }), breaks: 'Adding up the pages in 32 bits. This book has nearly 5 billion of them.', catches: ['Adds up in 32 bits', 'a-tree-of-all-pieces'] },
    { name: 'Largest size, two kinds of letters', size: 100000, make: (r, n) => ({ line: r.word(n, 'ab'), pages: r.ints(n, 1, (n * (n + 1)) / 2) }), breaks: 'Writing the pieces down, or a tree with a point for each of them.', catches: ['Adds up in 32 bits', 'a-tree-of-all-pieces'] },
    { name: 'Largest size, one different letter', size: 100000, make: (r, n) => ({ line: `${'a'.repeat(n >> 1)}b${'a'.repeat(Math.max(0, n - (n >> 1) - 1))}`, pages: r.ints(n, 1, Math.max(1, Math.floor((n * n) / 4))) }), breaks: 'Comparing endings letter by letter. Two of them often share tens of thousands of letters.', catches: ['Adds up in 32 bits', 'a-tree-of-all-pieces'] },
    { name: 'Largest size, equal letters', size: 100000, make: (r, n) => ({ line: 'a'.repeat(n), pages: r.ints(n, 1, n + 9) }), want: ({ line, pages }) => pages.map((p) => (p <= line.length ? [0, p] : [-1, -1])), breaks: 'Going over all endings with the piece to find the first place. There are up to 100,000 of them.', catches: ['a-tree-of-all-pieces'] },
    { name: 'Largest size, repeats at many distances', size: 100000, make: (r, n) => ({ line: fibonacci(n), pages: r.ints(n, 1, Math.floor((n * n) / 4)) }), breaks: 'Sorting the endings by comparing them in full. This line repeats itself after 1, 2, 3, 5, 8, 13 letters and so on.', catches: ['a-tree-of-all-pieces'] },
  ],
  random(r, n = r.int(1, 7)) {
    const line = r.word(n, r.pick(['ab', 'abc', 'aab']))
    return { line, pages: r.ints(n > 8 ? n : r.int(1, 4), 1, Math.max(2, (n * (n + 1)) / 2 + 1)) }
  },

  worst: (n) => ({ line: 'a'.repeat(n), pages: [1, n] }),

  approaches: [
    {
      id: 'a-tree-of-all-pieces',
      name: 'A tree with a point for every piece',
      time: 'O(n² + q)', space: 'O(n²)',
      cost: 'All endings together have n · (n + 1) / 2 letters, and each of them is one step in the tree. 100,000 letters make 5 billion steps, and up to as many points.',
      idea: [
        'Put all endings of the line into one tree, letter by letter, beginning with the longest. Equal beginnings share their way. So there is one point for every different piece.',
        'A new point belongs to the ending that made it. As the endings come from left to right, this is the first place of the piece.',
        'Now walk through the tree: first a point itself, then what goes on from it, in the order of the alphabet. That is the order of the dictionary, and the points are the pages.',
      ],
      right: 'Each piece is the beginning of an ending, so it has a way in the tree, and two different pieces never have the same way. A short piece comes before all that go on from it, and where two pieces part, the smaller letter goes first. Both is what a dictionary does.',
      use: 'For lines of up to a few thousand letters, or when all pages are wanted anyway.',
      views: { line: { type: 'row', label: 'line' }, tree: { type: 'tree', label: 'all pieces, a letter at each point' }, found: { type: 'items', label: 'beginning, length' } },
      *steps({ line, pages }) {
        const n = line.length, cells = [''], kids = [[]], first = [-1], depth = [0], found = []
        const tree = (tone = {}, notes) => ({ cells: [...cells], kids: kids.map((k) => [...k].sort((a, b) => (cells[a] < cells[b] ? -1 : 1))), root: 0, tone, ...(notes ? { notes } : {}) })
        yield { at: 'begin', say: 'The tree begins with a single point, the empty piece. It gets no page.', vars: {}, line: { cells: line }, tree: tree(), found: { cells: [] } }
        for (let start = 0; start < n; start++) {
          const way = [], fresh = []
          let point = 0
          for (const letter of line.slice(start)) {
            let to = kids[point].find((k) => cells[k] === letter)
            if (to === undefined) { to = cells.length; cells.push(letter); kids.push([]); first.push(start); depth.push(depth[point] + 1); kids[point].push(to); fresh.push(to) } else way.push(to)
            point = to
          }
          const say = `The ending ${quote(line.slice(start))} goes in. ${fresh.length ? `${way.length ? `${letters(way.length)} ${way.length === 1 ? 'is' : 'are'} there already, ` : ''}${fresh.length} ${fresh.length === 1 ? 'point is' : 'points are'} new and get${fresh.length === 1 ? 's' : ''} the place ${start}.` : 'Its whole way is there already.'}`
          yield { at: ['way', ...(fresh.length ? ['grow'] : [])], say, vars: { start }, line: { cells: line, tone: { now: range(start, n) } }, tree: tree({ pair: way, good: fresh }), found: { cells: [] } }
        }
        const book = [], walk = (point) => { if (point) book.push(point); for (const k of [...kids[point]].sort((a, b) => (cells[a] < cells[b] ? -1 : 1))) walk(k) }
        walk(0)
        const notes = Object.fromEntries(book.map((point, i) => [point, String(i + 1)]))
        yield { at: 'walk', say: `The walk from top to bottom and by the alphabet gives each point its page. The book has ${book.length}.`, vars: {}, line: { cells: line, tone: {} }, tree: tree({}, notes), found: { cells: [] } }
        for (const page of pages) {
          const point = book[page - 1], spot = point === undefined ? [-1, -1] : [first[point], depth[point]]
          found.push(spot)
          yield { at: 'page', say: point === undefined ? `There is no page ${page}.` : `Page ${page} is ${quote(line.slice(spot[0], spot[0] + spot[1]))}, made by the ending from ${spot[0]} on, with ${letters(spot[1])}.`, vars: {}, line: { cells: line, tone: { good: point === undefined ? [] : range(spot[0], spot[0] + spot[1]) } }, tree: tree(point === undefined ? {} : { now: [point] }, notes), found: { cells: found.map((x) => x.join(', ')), tone: { now: [found.length - 1] } } }
        }
        return found
      },
      code: {
        python: `
def look_up(line, pages):
    after, first = [{}], [-1]                             #@ begin
    for start in range(len(line)):
        point = 0                                         #@ way
        for letter in line[start:]:                       #@ way
            if letter not in after[point]:                #@ way
                after[point][letter] = len(after)         #@ grow
                after.append({})                          #@ grow
                first.append(start)                       #@ grow
            point = after[point][letter]                  #@ way

    book, pile = [], [(0, 0)]                             #@ walk
    while pile:                                           #@ walk
        point, length = pile.pop()                        #@ walk
        if point > 0:                                     #@ walk
            book.append([first[point], length])           #@ walk
        for letter in sorted(after[point], reverse=True):  #@ walk
            pile.append((after[point][letter], length + 1))  #@ walk

    return [book[page - 1] if page <= len(book) else [-1, -1] for page in pages]  #@ page
`,
        js: `
function lookUp(line, pages) {
  const after = [new Map()], first = [-1];                //@ begin
  for (let start = 0; start < line.length; start++) {
    let point = 0;                                        //@ way
    for (let i = start; i < line.length; i++) {           //@ way
      if (!after[point].has(line[i])) {                   //@ way
        after[point].set(line[i], after.length);          //@ grow
        after.push(new Map());                            //@ grow
        first.push(start);                                //@ grow
      }
      point = after[point].get(line[i]);                  //@ way
    }
  }

  const book = [], pile = [[0, 0]];                       //@ walk
  while (pile.length) {                                   //@ walk
    const [point, length] = pile.pop();                   //@ walk
    if (point > 0) book.push([first[point], length]);     //@ walk
    for (const letter of [...after[point].keys()].sort().reverse()) {  //@ walk
      pile.push([after[point].get(letter), length + 1]);  //@ walk
    }
  }
  return pages.map((page) => book[page - 1] || [-1, -1]);  //@ page
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] lookUp(String line, long[] pages) {
    List<int[]> after = new ArrayList<>();                //@ begin
    List<Integer> first = new ArrayList<>();              //@ begin
    after.add(new int[26]);                               //@ begin
    first.add(-1);                                        //@ begin
    for (int start = 0; start < line.length(); start++) {
      int point = 0;                                      //@ way
      for (int i = start; i < line.length(); i++) {       //@ way
        int letter = line.charAt(i) - 'a';                //@ way
        if (after.get(point)[letter] == 0) {              //@ way
          after.get(point)[letter] = after.size();        //@ grow
          after.add(new int[26]);                         //@ grow
          first.add(start);                               //@ grow
        }
        point = after.get(point)[letter];                 //@ way
      }
    }

    List<int[]> book = new ArrayList<>();                 //@ walk
    Deque<int[]> pile = new ArrayDeque<>();               //@ walk
    pile.push(new int[] {0, 0});                          //@ walk
    while (!pile.isEmpty()) {                             //@ walk
      int[] top = pile.pop();                             //@ walk
      int point = top[0], length = top[1];                //@ walk
      if (point > 0) book.add(new int[] {first.get(point), length});  //@ walk
      for (int letter = 25; letter >= 0; letter--) {      //@ walk
        int next = after.get(point)[letter];              //@ walk
        if (next > 0) pile.push(new int[] {next, length + 1});  //@ walk
      }
    }

    int[][] found = new int[pages.length][];
    for (int q = 0; q < pages.length; q++) {
      boolean there = pages[q] <= book.size();            //@ page
      found[q] = there ? book.get((int) pages[q] - 1) : new int[] {-1, -1};  //@ page
    }
    return found;
  }
}
`,
        cpp: `
#include <map>
#include <string>
#include <utility>
#include <vector>
using namespace std;

vector<vector<int>> lookUp(const string& line, const vector<long long>& pages) {
  vector<map<char, int>> after(1);                        //@ begin
  vector<int> first = {-1};                               //@ begin
  for (int start = 0; start < (int)line.size(); start++) {
    int point = 0;                                        //@ way
    for (size_t i = start; i < line.size(); i++) {        //@ way
      if (!after[point].count(line[i])) {                 //@ way
        after[point][line[i]] = after.size();             //@ grow
        after.emplace_back();                             //@ grow
        first.push_back(start);                           //@ grow
      }
      point = after[point][line[i]];                      //@ way
    }
  }

  vector<vector<int>> book, found;                        //@ walk
  vector<pair<int, int>> pile = {{0, 0}};                 //@ walk
  while (!pile.empty()) {                                 //@ walk
    auto [point, length] = pile.back();                   //@ walk
    pile.pop_back();                                      //@ walk
    if (point > 0) book.push_back({first[point], length});  //@ walk
    for (auto it = after[point].rbegin(); it != after[point].rend(); ++it) {  //@ walk
      pile.push_back({it->second, length + 1});           //@ walk
    }
  }
  for (long long page : pages) {
    const bool there = page <= (long long)book.size();    //@ page
    found.push_back(there ? book[page - 1] : vector<int>{-1, -1});  //@ page
  }
  return found;
}
`,
      },
    },
    {
      id: 'sorted-endings-and-growing-groups',
      name: 'Sums over the sorted endings, long pieces first',
      time: 'O(n log² n + q log n)', space: 'O(n + q)', growth: false,
      cost: 'The endings are sorted in up to 17 rounds for 100,000 letters, each time as plain numbers. Each visitor needs 17 looks at the sums. Then at most n − 1 borders between the endings are taken away, each one once.',
      idea: [
        'Sort all endings of the line like words and note what each one shares with the line above. Its longer beginnings are new pages, and they come in the right order. So an ending brings as many pages as it is longer than what it shares.',
        'Add these numbers up. For a page, halve the list of sums until the line is found that brings it. The length is what this line shares, plus the number of the page inside the line.',
        'All endings that begin with the piece stand below each other: between two of them nobody shares less than its length. Answer the visitors with the longest pieces first and take away all borders that share at least so much. Then the piece has its group, and each group knows its smallest beginning.',
      ],
      right: 'A piece is a new page at the first line of the list that begins with it, and every ending with this beginning follows directly below. What is shorter than the shared part was there in the line above already. So each piece is counted once, at its place in the dictionary. The lengths of the questions only get smaller, so a border that is taken away is never needed again, and exactly the lines that share enough are in one group when a visitor is answered.',
      use: 'When a text has far too many pieces to write them down, but single ones are asked for. Answering the questions in a clever order saves a second table.',
      views: { rows: { type: 'grid', look: 'table', label: 'sorted endings, equal to the line above shaded' }, upTo: { type: 'row', label: 'pages up to each line', index: false }, found: { type: 'items', label: 'beginning, length' } },
      *steps({ line, pages }) {
        const n = line.length, order = sorted(line), same = order.map((i, row) => (row ? shared(line, i, order[row - 1]) : 0)), upTo = sums(line, order, same)
        const rows = order.map((i) => [...line.slice(i), ...Array(i).fill('')]), left = order.map(String), shade = (skip = []) => same.flatMap((k, row) => (skip.includes(row) ? [] : range(0, k).map((c) => [row, c])))
        const found = pages.map(() => '-1, -1'), asked = [], blank = Array(n + 1).fill('')
        yield { at: 'sort', say: 'All endings of the line, sorted like words, with the place where each begins.', vars: {}, rows: { rows, left, tone: {} }, upTo: { cells: blank }, found: { cells: [] } }
        yield { at: 'share', say: 'Shaded is what a line shares with the one above. Those pieces have their page already. Each letter that is not shaded ends a new piece.', vars: {}, rows: { rows, left, tone: { pair: shade() } } }
        yield { at: 'sum', say: `Counted from top to bottom: the letters that are not shaded are the pages. The book has ${upTo[n]}.`, vars: {}, rows: { rows, left, tone: { pair: shade() } }, upTo: { cells: upTo } }
        for (let q = 0; q < pages.length; q++) {
          const page = pages[q]
          if (page > upTo[n]) { yield { at: 'find', say: `Page ${page} is more than ${upTo[n]}. This visitor gets -1, -1.`, vars: { q }, rows: { rows, left, tone: { pair: shade() } }, upTo: { cells: upTo, tone: { bad: [n] } }, found: { cells: found } }; continue }
          const row = range(0, n).find((k) => upTo[k + 1] >= page), length = same[row] + page - upTo[row]
          asked.push([length, row, q])
          yield { at: ['find', 'row'], say: `Page ${page}: ${upTo[row]} ${upTo[row] === 1 ? 'page comes' : 'pages come'} before the line of ${quote(line.slice(order[row]))}. It is letter ${page - upTo[row]} that is not shaded there, so ${quote(line.slice(order[row], order[row] + length))}.`, vars: { q, row }, rows: { rows, left, tone: { pair: shade(), now: [[row, length - 1]] } }, upTo: { cells: upTo, tone: { now: [row + 1] } }, found: { cells: found } }
        }
        asked.sort((a, b) => b[0] - a[0])
        const first = [...order], group = range(0, n), head = (x) => (group[x] === x ? x : head(group[x])), borders = range(1, n).sort((a, b) => same[a] - same[b])
        for (const [length, row, q] of asked) {
          let out = 0
          while (borders.length && same[borders.at(-1)] >= length) { const below = head(borders.pop()), above = head(below - 1); group[below] = above; first[above] = Math.min(first[above], first[below]); out++ }
          const members = range(0, n).filter((x) => head(x) === head(row)), place = first[head(row)]
          found[q] = `${place}, ${length}`
          yield { at: ['unite', ...(out ? ['join'] : []), 'place'], say: `${quote(line.slice(place, place + length))} has ${letters(length)}. ${out ? `${out === 1 ? 'One border' : `${out} borders`} with at least ${length} shared ${out === 1 ? 'goes' : 'go'}. ` : ''}${members.length === 1 ? `Its line stands alone, so it begins at ${place}.` : `Its group begins at ${list(members.map((x) => order[x]))}, first at ${place}.`}`, vars: { length, row }, rows: { rows, left, tone: { good: members.flatMap((x) => range(0, length).map((c) => [x, c])) } }, upTo: { cells: upTo, tone: {} }, found: { cells: [...found], tone: { now: [q] } } }
        }
        yield { at: 'end', say: 'All visitors have their answer, in the order in which they asked.', vars: {}, rows: { rows, left, tone: {} }, upTo: { cells: upTo, tone: {} }, found: { cells: [...found], tone: { good: range(0, found.length) } } }
        return found.map((x) => x.split(', ').map(Number))
      },
      code: {
        python: `
from bisect import bisect_left

def look_up(line, pages):
    n, size = len(line), 1
    rank = [ord(letter) for letter in line]               #@ sort
    while True:                                           #@ sort
        half = size // 2
        after = rank[half:] + [0] * half if half else [0] * n
        keys = [a * (n + 200) + b for a, b in zip(rank, after)]  #@ sort
        order = sorted(range(n), key=keys.__getitem__)    #@ sort
        count, before = 0, -1
        for i in order:
            if keys[i] != before:
                count, before = count + 1, keys[i]
            rank[i] = count                               #@ sort
        if count == n:
            break
        size *= 2

    same, up_to, k = [0] * n, [0], 0                      #@ share
    for i in range(n):                                    #@ share
        k = 0 if rank[i] == 1 else max(0, k - 1)          #@ share
        if rank[i] == 1:
            continue
        above = order[rank[i] - 2]                        #@ share
        while max(i, above) + k < n and line[i + k] == line[above + k]:
            k += 1
        same[rank[i] - 1] = k                             #@ share
    for row in range(n):                                  #@ sum
        up_to.append(up_to[row] + n - order[row] - same[row])  #@ sum

    found, asked = [[-1, -1] for _ in pages], []
    for q, page in enumerate(pages):
        if page <= up_to[n]:                              #@ find
            row = bisect_left(up_to, page) - 1            #@ row
            asked.append((same[row] + page - up_to[row], row, q))  #@ row
    asked.sort(reverse=True)

    group, first = list(range(n)), order[:]

    def head(row):
        while group[row] != row:
            group[row] = group[group[row]]
            row = group[row]
        return row

    borders = sorted(range(1, n), key=same.__getitem__)
    for length, row, q in asked:
        while borders and same[borders[-1]] >= length:    #@ unite
            below = head(borders.pop())                   #@ join
            above = head(below - 1)                       #@ join
            group[below] = above                          #@ join
            first[above] = min(first[above], first[below])  #@ join
        found[q] = [first[head(row)], length]             #@ place
    return found                                          #@ end
`,
        js: QUICK,
        java: `
import java.util.*;

class Solution {
  static int head(int[] group, int row) {
    while (group[row] != row) row = group[row] = group[group[row]];
    return row;
  }

  static int[][] lookUp(String line, long[] pages) {
    int n = line.length();
    int[] rank = line.chars().toArray(), order = new int[n];  //@ sort
    long[] keys = new long[n], packed = new long[n];
    for (int size = 1, count = 0; count < n; size *= 2) {  //@ sort
      int half = size / 2;
      for (int i = 0; i < n; i++) {
        int after = half > 0 && i + half < n ? rank[i + half] : 0;
        keys[i] = (long) rank[i] * (n + 200) + after;     //@ sort
        packed[i] = keys[i] * n + i;
      }
      Arrays.sort(packed);                                //@ sort
      long before = -1;
      count = 0;
      for (int row = 0; row < n; row++) {
        int i = (int) (packed[row] % n);
        if (keys[i] != before) count++;
        before = keys[i];
        order[row] = i;
        rank[i] = count;                                  //@ sort
      }
    }

    int[] same = new int[n];                              //@ share
    long[] upTo = new long[n + 1];                        //@ share
    for (int i = 0, k = 0; i < n; i++) {                  //@ share
      k = rank[i] == 1 ? 0 : Math.max(0, k - 1);          //@ share
      if (rank[i] == 1) continue;
      int above = order[rank[i] - 2], far = Math.max(i, above);  //@ share
      while (far + k < n && line.charAt(i + k) == line.charAt(above + k)) k++;
      same[rank[i] - 1] = k;                              //@ share
    }
    for (int row = 0; row < n; row++) {                   //@ sum
      upTo[row + 1] = upTo[row] + n - order[row] - same[row];  //@ sum
    }

    int[][] found = new int[pages.length][];
    List<int[]> asked = new ArrayList<>();
    for (int q = 0; q < pages.length; q++) {
      found[q] = new int[] {-1, -1};
      if (pages[q] > upTo[n]) continue;                   //@ find
      int row = Arrays.binarySearch(upTo, pages[q]);      //@ row
      row = row < 0 ? -row - 2 : row - 1;                 //@ row
      asked.add(new int[] {(int) (same[row] + pages[q] - upTo[row]), row, q});  //@ row
    }
    asked.sort((a, b) -> b[0] - a[0]);

    int[] group = new int[n], first = order.clone();
    List<Integer> borders = new ArrayList<>();
    for (int row = 0; row < n; row++) group[row] = row;
    for (int row = 1; row < n; row++) borders.add(row);
    borders.sort((a, b) -> same[b] - same[a]);
    int next = 0;
    for (int[] one : asked) {
      int length = one[0], row = one[1], q = one[2];
      while (next < n - 1 && same[borders.get(next)] >= length) {  //@ unite
        int below = head(group, borders.get(next++)), above = head(group, below - 1);  //@ join
        group[below] = above;                             //@ join
        first[above] = Math.min(first[above], first[below]);  //@ join
      }
      found[q] = new int[] {first[head(group, row)], length};  //@ place
    }
    return found;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <numeric>
#include <string>
#include <vector>
using namespace std;

vector<vector<int>> lookUp(const string& line, const vector<long long>& pages) {
  const int n = line.size(), visitors = pages.size();
  vector<int> rank(line.begin(), line.end()), order(n);   //@ sort
  vector<long long> keys(n), packed(n);
  for (int size = 1, count = 0; count < n; size *= 2) {   //@ sort
    int half = size / 2;
    for (int i = 0; i < n; i++) {
      int after = half > 0 && i + half < n ? rank[i + half] : 0;
      keys[i] = (long long)rank[i] * (n + 200) + after;   //@ sort
      packed[i] = keys[i] * n + i;
    }
    sort(packed.begin(), packed.end());                   //@ sort
    long long before = -1;
    count = 0;
    for (int row = 0; row < n; row++) {
      int i = packed[row] % n;
      if (keys[i] != before) count++;
      before = keys[i];
      order[row] = i;
      rank[i] = count;                                    //@ sort
    }
  }

  vector<int> same(n);                                    //@ share
  vector<long long> upTo(n + 1);                          //@ share
  for (int i = 0, k = 0; i < n; i++) {                    //@ share
    k = rank[i] == 1 ? 0 : max(0, k - 1);                 //@ share
    if (rank[i] == 1) continue;
    int above = order[rank[i] - 2];                       //@ share
    while (max(i, above) + k < n && line[i + k] == line[above + k]) k++;
    same[rank[i] - 1] = k;                                //@ share
  }
  for (int row = 0; row < n; row++) {                     //@ sum
    upTo[row + 1] = upTo[row] + n - order[row] - same[row];  //@ sum
  }

  vector<vector<int>> found(visitors, {-1, -1});
  vector<array<int, 3>> asked;
  for (int q = 0; q < visitors; q++) {
    if (pages[q] > upTo[n]) continue;                     //@ find
    int row = lower_bound(upTo.begin(), upTo.end(), pages[q]) - upTo.begin() - 1;  //@ row
    asked.push_back({int(same[row] + pages[q] - upTo[row]), row, q});  //@ row
  }
  sort(asked.rbegin(), asked.rend());

  vector<int> group(n), first = order;
  iota(group.begin(), group.end(), 0);
  vector<int> borders(group.begin() + 1, group.end());
  sort(borders.begin(), borders.end(), [&](int a, int b) { return same[a] < same[b]; });
  auto head = [&](int row) {
    while (group[row] != row) row = group[row] = group[group[row]];
    return row;
  };
  for (auto [length, row, q] : asked) {
    while (!borders.empty() && same[borders.back()] >= length) {  //@ unite
      int below = head(borders.back()), above = head(below - 1);  //@ join
      borders.pop_back();                                 //@ join
      group[below] = above;                               //@ join
      first[above] = min(first[above], first[below]);     //@ join
    }
    found[q] = {first[head(row)], length};                //@ place
  }
  return found;                                           //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Gives equal pieces a page each', js: WRITE({ all: 'list' }) },
    { name: 'Sorts the short pieces first', js: WRITE({ order: 'a.length - b.length || (a < b ? -1 : 1)' }) },

    { name: 'Gives the last piece for a page that is not there', js: WRITE({ page: 'Math.min(page, book.length) - 1' }) },
    { name: 'Returns the answers from long to short', js: WRITE({ end: 'found.sort((a, b) => b[1] - a[1])' }) },
    { name: 'Takes the place of the sorted ending', js: plain.replace('first[head(row)]', 'order[row]') },
    { name: 'Looks only one line further down', js: plain.replace('[first[head(row)], length]', '[row + 1 < n && same[row + 1] >= length ? Math.min(order[row], order[row + 1]) : order[row], length]') },
    { name: 'Adds up in 32 bits', js: plain.replace('upTo.push(upTo[row] + n - order[row] - same[row])', 'upTo.push((upTo[row] + n - order[row] - same[row]) | 0)') },
  ],
  mistakes: [
    { title: 'A page for every place', text: 'The same piece can stand at many places, but it has only one page. Of each ending only the beginnings count that are longer than what it shares with the line above.', wrong: 'Gives equal pieces a page each', shows: { line: 'nenne', pages: [3, 5] } },
    { title: 'The wrong order', text: 'A dictionary compares letter by letter, and a word comes before all that go on from it. It does not put the short words first. “ab” stands before “b”.', wrong: 'Sorts the short pieces first', shows: { line: 'hut', pages: [2, 3] } },
    { title: 'The place of the line that was found', text: 'The line in the sorted list that brings the piece is the first one in the dictionary, not the first one in the text. Among all endings that begin with the piece the smallest place has to be taken.', wrong: 'Takes the place of the sorted ending', shows: { line: 'tete', pages: [1, 3] } },
    { title: 'Only the next ending', text: 'It is not enough to compare with the one ending below. A short piece can have any number of places, and the first of them can stand at the far end of its group.', wrong: 'Looks only one line further down', shows: { line: 'isisi', pages: [1] } },
  ],
  questions: [
    { q: 'Could the smallest place of a group be found without sorting the visitors?', a: 'Yes. Build a table with the smallest beginning over every stretch of 1, 2, 4, 8 lines and so on, and another one for the smallest shared length. Then the end of the group is found by halving. That answers each visitor at once, but takes 17 rows of memory for each of the two tables.' },
    { q: 'What if equal pieces had a page for each place?', a: 'Then a line of the list no longer brings all its new pieces in one go: each piece appears as often as its group is large. One walks down the letters instead and skips a whole group at a time, or adds up the sizes of the groups.' },
    { q: 'Why are the borders taken away and never put back?', a: 'The visitors come from the longest piece to the shortest. What shares enough for a long piece shares enough for every shorter one as well. So groups only grow together, and for this there is a very quick structure.' },
    { q: 'How many pages can a book have at most?', a: 'If no piece came twice, n · (n + 1) / 2. With 26 letters that is not possible for a long line, because there are only 26 different pieces of one letter and 676 of two. But nearly all long pieces differ, so a line by chance comes very close.' },
  ],
  related: ['how-many-different-pieces', 'sort-all-endings-of-a-text', 'find-a-word-in-the-sorted-endings', 'since-when-are-two-people-connected'],
}
