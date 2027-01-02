const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const letter = (i) => String.fromCharCode(65 + (i % 26))
const some = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

// The rules in the plainest form, for the drawings. A shelf is the list of its books, each one the letter of its set.
const firstWithRoom = (shelves, width, books, last) => shelves.findIndex((s, i) => i <= last && s.length + books <= width)
/** How many books go onto each shelf, or null if the places do not last. */
const shares = (shelves, width, books, last) => {
  let rest = books
  const parts = shelves.map((s, i) => { const part = i <= last ? Math.min(rest, width - s.length) : 0; rest -= part; return part })
  return rest ? null : parts
}
const add = (shelves, parts, name) => shelves.map((s, i) => [...s, ...Array(parts[i]).fill(name)])
const one = (shelves, at, count) => shelves.map((_, i) => (i === at ? count : 0))
const boardOf = (shelves, width, tone = {}) => ({ rows: shelves.map((s) => range(0, width).map((p) => s[p] ?? '')), left: shelves.map((_, i) => String(i)), tone })
/** The places that the last set got, for the colours. */
const places = (before, parts) => parts.flatMap((n, i) => range(0, n).map((p) => [i, before[i].length + p]))

const PLAIN = `
class Shelves {
  constructor(rows, width) {
    this.width = width;
    this.books = Array(rows).fill(0);            //@ begin
  }
  together(books, last) {
    for (let shelf = 0; shelf <= last; shelf++) {        //@ look
      const place = this.books[shelf];                   //@ look
      if (place + books > this.width) continue;          //@ look
      this.books[shelf] += books;                        //@ put
      return [shelf, place];                             //@ put
    }
    return [];                                           //@ none
  }
  spread(books, last) {
    let free = 0;                                        //@ count
    for (let shelf = 0; shelf <= last && free < books; shelf++) {   //@ count
      free += this.width - this.books[shelf];            //@ count
    }
    if (free < books) return -1;                         //@ few
    let shelf = 0;
    while (true) {
      const part = Math.min(books, this.width - this.books[shelf]);   //@ fill
      this.books[shelf] += part;                         //@ fill
      books -= part;                                     //@ fill
      if (books === 0) return shelf;                     //@ fill
      shelf++;
    }
  }
  clear(shelf) {
    const count = this.books[shelf];                     //@ clear
    this.books[shelf] = 0;                               //@ clear
    return count;                                        //@ clear
  }
}
`
/** The plain way with one thing wrong in it. */
const flaw = (...changes) => changes.reduce((code, [from, to]) => code.replaceAll(from, to), PLAIN.replace(/ *\/\/@.*$/gm, ''))

export default {
  rank: 31011,
  title: 'Room on the shelves for a whole set',
  known: ['Segment tree'],
  also: ['book seats for groups', 'seats side by side or scattered', 'first row with enough free seats'],
  level: 'hard',
  sections: ['range-queries'],
  parts: { design: 'ordered-sets', 'range-queries': 'sum-minimum-gcd' },
  tags: ['design', 'segment tree', 'binary search'],
  topics: ['segment-trees'],
  about: 'Put sets of books onto the first shelf with room for all of them, or spread them over free places, and clear shelves again.',

  task: [
    'A library has `rows` empty shelves, numbered from 0, with `width` places each. On a shelf the books stand from place 0 on, without gaps. Sets of books arrive one after the other.',
    'Build the class `Shelves(rows, width)`. `together(books, last)` puts a set onto the first shelf with room for all of it and returns `[shelf, place]`, where `place` is that of its first book. `spread(books, last)` goes through the shelves from 0 on, puts as many books on each as fit, and returns the last shelf it needs.',
    'Both may use only the shelves 0 to `last`. If these do not have enough room, nothing changes, and the answer is `[]` or -1. `clear(shelf)` takes all books off a shelf and returns how many there were.',
  ],
  call: {
    kind: 'class',
    name: 'Shelves',
    takes: {
      rows: { type: 'int', label: 'Shelves', min: 1, max: 200000, most: 4 },
      width: { type: 'int', label: 'Places on each shelf', min: 1, max: 1000000000, most: 8 },
      calls: { type: 'calls', label: 'Calls, one after the other', min: 0, max: 1000000000, least: 1, upTo: 80000, most: 10 },
    },
    does: { together: { takes: { books: 'int', last: 'int' }, gives: 'int[]' }, spread: { takes: { books: 'int', last: 'int' }, gives: 'int' }, clear: { takes: { shelf: 'int' }, gives: 'int' } },
    valid({ rows, calls }) {
      if (calls.some(([verb, a, b]) => (verb === 'clear' ? a : b) >= rows)) return `The shelves go from 0 to ${rows - 1}.`
      if (calls.some(([verb, a]) => verb !== 'clear' && a < 1)) return 'A set has at least one book.'
    },
  },
  examples: [
    { in: { rows: 3, width: 5, calls: [['together', 3, 2], ['together', 4, 2], ['together', 2, 2], ['spread', 4, 2], ['clear', 0], ['together', 4, 0], ['spread', 4, 1], ['together', 3, 1], ['spread', 3, 2], ['clear', 2]] }, out: [[0, 0], [1, 0], [0, 3], 2, 5, [0, 0], -1, [], 2, 5], why: 'Sets of 3, 4 and 2 books go onto the shelves 0, 1 and 0. The next 4 books are spread: one fits on shelf 1, three go onto shelf 2. After clearing shelf 0 and putting 4 there, one place is free up to shelf 1, so the next two calls change nothing.' },
    { in: { rows: 4, width: 7, calls: [['together', 5, 1], ['together', 5, 1], ['together', 5, 1], ['spread', 6, 1], ['spread', 6, 3], ['clear', 1], ['spread', 1, 3], ['together', 6, 3]] }, out: [[0, 0], [1, 0], [], -1, 2, 7, 1, [1, 1]], why: 'The third set would fit on shelf 2, but only 0 and 1 are allowed. These have 2 + 2 free places, too few for 6 books. Up to shelf 3 there are enough, and shelf 2 is the last one needed.' },
  ],
  limits: [
    { is: '1 to 200,000 shelves', so: 'Looking at the shelves one by one is too slow if the first ones are full.' },
    { is: '1 to 1,000,000,000 places on each', so: 'All free places together are up to 200,000,000,000,000. Count them in 64 bits, and keep only the number of books for each shelf.' },
    { is: 'Up to 80,000 calls', so: 'With 200,000 shelves for each of them that would be 16 billion steps. About 20 for each call are fine.' },
  ],
  hints: [
    'On each shelf the books stand without gaps. What is the only thing you have to keep for a shelf?',
    '`together` asks for the first shelf with at least so many free places, `spread` for the one on which the free places so far become enough. Which two numbers about a block of shelves tell you whether to look inside?',
    'Put the blocks into a binary tree: each node knows the most free places on one shelf below it, and the sum of all. Then you go down from the top once. Do you have to treat `last` on the way, or only at the end?',
  ],
  asks: {
    views: { shelves: { type: 'grid', look: 'table', label: 'shelves, a letter for each set' } },
    *steps() {
      const width = 5
      let shelves = [[], [], []]
      const draw = (say, tone) => ({ say, shelves: boardOf(shelves, width, tone) })
      const put = (parts, name) => { const tone = places(shelves, parts); shelves = add(shelves, parts, name); return tone }
      put([3, 0, 0], 'A')
      yield draw('Set A with 3 books goes onto shelf 0. Two places are left there.', { good: places([[], [], []], [3, 0, 0]) })
      const b = put([0, 4, 0], 'B')
      yield draw('Set B has 4 books and wants to stand together. Shelf 1 is the first one with room for that.', { good: b, bad: [[0, 3], [0, 4]] })
      const c = put([2, 0, 0], 'C')
      yield draw('Set C has 2 books. They still fit on shelf 0, from place 3 on.', { good: c })
      const d = put([0, 1, 3], 'D')
      yield draw('The 4 books of set D may be spread. One goes onto shelf 1 and three onto shelf 2, so the answer is 2.', { good: d })
      shelves = [[], shelves[1], shelves[2]]
      yield draw('Shelf 0 is cleared. So room can appear again in front of full shelves.', { now: range(0, 5).map((p) => [0, p]) })
      const e = put([4, 0, 0], 'E')
      yield draw('Set E with 4 books stands on shelf 0. Up to shelf 1 there is a single free place now.', { good: e, pair: [[0, 4]] })
      yield draw('4 books cannot be spread over the shelves 0 and 1. The one free place stays free, as nothing may change.', { bad: [[0, 4]] })
    },
  },
  hidden: [
    { name: 'A single place', in: { rows: 1, width: 1, calls: [['together', 1, 0]] }, breaks: 'A tree with a single node, which is the top and a shelf at once.' },
    { name: 'A shelf that was cleared', in: { rows: 4, width: 3, calls: [['spread', 9, 3], ['together', 1, 3], ['clear', 0], ['together', 2, 3], ['spread', 2, 3], ['clear', 1], ['together', 3, 3]] }, breaks: 'Remembering the first shelf that is not full, and going only forward from there. The shelves 0 and 1 get free again.', catches: ['Never goes back to a cleared shelf'] },
    { name: 'Not enough up to that shelf', in: { rows: 3, width: 4, calls: [['together', 3, 2], ['spread', 6, 1], ['together', 1, 2], ['spread', 5, 2]] }, breaks: 'Filling shelves before you know that the room will do. 1 + 4 places are too few for 6 books, and all of them stay free.', catches: ['Begins to spread without counting'] },
    { name: 'Free places that do not help', in: { rows: 4, width: 6, calls: [['together', 4, 3], ['together', 4, 3], ['together', 3, 3], ['together', 3, 1], ['together', 2, 1], ['spread', 5, 3]] }, breaks: 'Taking the sum of the free places for a set that stands together. Shelves 0 and 1 have 2 each, and that is no room for 3.', catches: ['Looks only at the first shelf that is not full', 'Ignores the last shelf allowed'] },
    { name: 'Exactly as many as fit', in: { rows: 3, width: 5, calls: [['spread', 10, 1], ['together', 1, 1], ['together', 5, 2], ['spread', 1, 2], ['clear', 1], ['spread', 5, 2]] }, breaks: 'An off-by-one. 10 books fill both shelves to the last place, and the answer is 1, not 2.', catches: ['Ignores the last shelf allowed'] },
    { name: 'The largest numbers', in: { rows: 200000, width: 1000000000, calls: [['spread', 1000000000, 199999], ['together', 1000000000, 199999], ['spread', 5, 1], ['clear', 1], ['together', 999999999, 199999], ['spread', 3, 199999]] }, breaks: 'Adding free places in 32 bits. 200,000 empty shelves have 200,000,000,000,000 of them.' },
    { name: 'A thousand calls, by chance', size: 1000, make: 'random', breaks: 'Any slip that shows only after shelves were filled and cleared many times.', catches: ['Begins to spread without counting', 'Never goes back to a cleared shelf', 'Looks only at the first shelf that is not full', 'Ignores the last shelf allowed', 'Puts a set that stands together only onto an empty shelf'] },
    { name: 'Largest size, no place left', size: 80000, make: 'worst', breaks: 'Going through the shelves one by one. 200,000 full shelves for each of 80,000 calls.', catches: ['shelf-by-shelf'] },
    { name: 'Largest size, room at the far end', size: 80000, make: (r, n) => ({ rows: 200000, width: 1000, calls: [['spread', 200000000, 199999], ...r.list(n - 1, (i) => (i % 10 === 0 ? ['clear', r.int(190000, 199999)] : i % 2 ? ['together', r.int(1, 300), 199999] : ['spread', r.int(1, 300), r.int(195000, 199999)]))] }), breaks: 'Going through the shelves one by one. Only a few of the last 10,000 shelves have free places.', catches: ['shelf-by-shelf'] },
  ],
  random(r, n = r.int(6, 9)) {
    const small = n <= 10, rows = small ? r.int(2, 4) : 60, width = small ? r.int(3, 6) : 25
    return { rows, width, calls: r.list(n, () => {
      const verb = r.pick(['together', 'together', 'spread', 'spread', 'clear']), last = r.chance(0.6) ? rows - 1 : r.int(0, rows - 1)
      return verb === 'clear' ? [verb, r.int(0, rows - 1)] : [verb, r.int(1, verb === 'spread' ? Math.floor(width * 1.5) : width), last]
    }) }
  },
  worst(n) {
    const rows = Math.min(200000, 4 * n), width = 10
    return { rows, width, calls: range(0, n).map((i) => (i ? [i % 2 ? 'together' : 'spread', 1 + (i % 7), rows - 1] : ['spread', rows * width, rows - 1])) }
  },

  approaches: [
    {
      id: 'shelf-by-shelf',
      name: 'Look at the shelves one by one',
      time: 'O(n · m)', space: 'O(m)',
      growth: false,
      cost: 'For n calls and m shelves. If the front shelves are full, each call passes all of them again before it comes to a free place.',
      idea: [
        'Keep for each shelf how many books it holds. The next free place has the same number.',
        'For `together`, go from shelf 0 to `last` and stop at the first one where the whole set fits.',
        'For `spread`, count the free places first. Only if they are enough, go through the shelves again and fill each one with as many books as it takes.',
      ],
      right: 'The shelves are looked at in the order in which they should be used, so the first one with enough room is the right one. Counting before filling makes sure that a call that fails has changed nothing.',
      use: 'For a few hundred shelves. It is also the best program to compare the tree with.',
      views: { shelves: { type: 'grid', look: 'table', label: 'shelves, a letter for each set' } },
      *steps({ rows, width, calls }) {
        let shelves = range(0, rows).map(() => []), sets = 0
        const out = [], draw = (at, say, tone) => ({ at, say, vars: {}, shelves: boardOf(shelves, width, tone) })
        const freeOf = (i) => range(shelves[i].length, width).map((p) => [i, p])
        yield draw('begin', `${some(rows, 'empty shelf').replace('shelfs', 'shelves')} with ${some(width, 'place')} each.`)
        for (const [verb, a, last] of calls) {
          if (verb === 'clear') {
            out.push(shelves[a].length)
            const gone = range(0, shelves[a].length).map((p) => [a, p])
            shelves = shelves.map((s, i) => (i === a ? [] : s))
            yield draw('clear', `\`clear(${a})\`: ${gone.length ? `${some(gone.length, 'book')} ${gone.length === 1 ? 'goes' : 'go'} off shelf ${a}` : `shelf ${a} is empty already, so 0`}.`, { now: gone })
            continue
          }
          const call = `\`${verb}(${a}, ${last})\``
          if (verb === 'together') {
            const at = firstWithRoom(shelves, width, a, last)
            out.push(at < 0 ? [] : [at, shelves[at].length])
            if (at < 0) { yield draw(['look', 'none'], `${call}: none of the shelves up to ${last} has ${some(a, 'free place')}. The answer is the empty list.`, { bad: range(0, last + 1).flatMap(freeOf) }); continue }
            const parts = one(shelves, at, a), tone = places(shelves, parts), name = letter(sets++), from = shelves[at].length, passed = range(0, at).flatMap(freeOf)
            shelves = add(shelves, parts, name)
            yield draw(['look', 'put'], `${call}: ${at ? `${at === 1 ? 'shelf 0 has' : `the shelves before ${at} have`} too little room. ` : ''}Shelf ${at} takes set ${name}, from place ${from} on.`.replace(': S', ': s'), { good: tone, bad: passed })
            continue
          }
          const parts = shares(shelves, width, a, last)
          if (!parts) {
            out.push(-1)
            const free = range(0, last + 1).flatMap(freeOf)
            yield draw(['count', 'few'], `${call}: up to shelf ${last} there ${free.length === 1 ? 'is 1 free place' : free.length ? `are ${free.length} free places` : 'is no free place'}. That is too little, so -1.`, { bad: free })
            continue
          }
          const tone = places(shelves, parts), name = letter(sets++), used = parts.flatMap((n, i) => (n ? [i] : []))
          out.push(used.at(-1))
          shelves = add(shelves, parts, name)
          yield draw(['count', 'fill'], `${call}: there is enough room. Set ${name} puts ${used.map((i) => `${parts[i]} on shelf ${i}`).join(', ')}. The last one needed is ${used.at(-1)}.`, { good: tone })
        }
        yield draw([], 'All calls are answered. Each one began at shelf 0 again.')
        return out
      },
      code: {
        python: `
class Shelves:
    def __init__(self, rows, width):
        self.width = width
        self.books = [0] * rows                  #@ begin

    def together(self, books, last):
        for shelf in range(last + 1):            #@ look
            place = self.books[shelf]            #@ look
            if place + books <= self.width:      #@ look
                self.books[shelf] += books       #@ put
                return [shelf, place]            #@ put
        return []                                #@ none

    def spread(self, books, last):
        free = 0                                 #@ count
        for shelf in range(last + 1):            #@ count
            free += self.width - self.books[shelf]   #@ count
            if free >= books:                    #@ count
                break                            #@ count
        if free < books:
            return -1                            #@ few
        shelf = 0
        while True:
            part = min(books, self.width - self.books[shelf])   #@ fill
            self.books[shelf] += part            #@ fill
            books -= part                        #@ fill
            if books == 0:                       #@ fill
                return shelf                     #@ fill
            shelf += 1

    def clear(self, shelf):
        count = self.books[shelf]                #@ clear
        self.books[shelf] = 0                    #@ clear
        return count                             #@ clear
`,
        js: PLAIN,
        java: `
class Shelves {
  private final int width;
  private final int[] books;

  Shelves(int rows, int width) {
    this.width = width;
    books = new int[rows];                       //@ begin
  }

  int[] together(int count, int last) {
    for (int shelf = 0; shelf <= last; shelf++) {   //@ look
      int place = books[shelf];                  //@ look
      if (count > width - place) continue;       //@ look
      books[shelf] += count;                     //@ put
      return new int[]{shelf, place};            //@ put
    }
    return new int[0];                           //@ none
  }

  int spread(int count, int last) {
    long free = 0;                               //@ count
    for (int shelf = 0; shelf <= last && free < count; shelf++)   //@ count
      free += width - books[shelf];              //@ count
    if (free < count) return -1;                 //@ few
    for (int shelf = 0; ; shelf++) {
      int part = Math.min(count, width - books[shelf]);   //@ fill
      books[shelf] += part;                      //@ fill
      count -= part;                             //@ fill
      if (count == 0) return shelf;              //@ fill
    }
  }

  int clear(int shelf) {
    int count = books[shelf];                    //@ clear
    books[shelf] = 0;                            //@ clear
    return count;                                //@ clear
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class Shelves {
  int width;
  vector<int> books;

 public:
  Shelves(int rows, int width) : width(width), books(rows) {}   //@ begin

  vector<int> together(int count, int last) {
    for (int shelf = 0; shelf <= last; shelf++) {   //@ look
      int place = books[shelf];                  //@ look
      if (count > width - place) continue;       //@ look
      books[shelf] += count;                     //@ put
      return {shelf, place};                     //@ put
    }
    return {};                                   //@ none
  }

  int spread(int count, int last) {
    long long free = 0;                          //@ count
    for (int shelf = 0; shelf <= last && free < count; shelf++)   //@ count
      free += width - books[shelf];              //@ count
    if (free < count) return -1;                 //@ few
    for (int shelf = 0; ; shelf++) {
      int part = min(count, width - books[shelf]);   //@ fill
      books[shelf] += part;                      //@ fill
      count -= part;                             //@ fill
      if (count == 0) return shelf;              //@ fill
    }
  }

  int clear(int shelf) {
    int count = books[shelf];                    //@ clear
    books[shelf] = 0;                            //@ clear
    return count;                                //@ clear
  }
};
`,
      },
    },
    {
      id: 'most-and-sum',
      name: 'A tree with the most and the sum',
      time: 'O(m + n log m)', space: 'O(m)',
      growth: false,
      cost: 'For n calls and m shelves. Going down and back up takes about 18 levels each. A call of spread can fill many shelves, but each of them was empty or cleared before, so on average this is no more.',
      idea: [
        'Build a binary tree over the shelves. Each node keeps two facts about the shelves below it: the **most** free places on a single one, and the **sum** of all free places.',
        '`together` goes down by the first fact: to the left if one shelf there has enough room, otherwise to the right. This ends at the first such shelf of all. Only then compare it with `last`.',
        '`spread` goes down by the second fact: to the left if the places there are enough, otherwise take them off and go right. This ends at the last shelf it needs. If that one is allowed, take the places away, and enter only nodes that give some.',
        'After each change, work out both facts again on the way up.',
      ],
      right: 'Left is tried first, and the facts of a node are exact. So the way down never passes a shelf that could take the set, and it never goes where there is none. If the first suitable shelf of all lies behind `last`, no allowed one is suitable. In the same way, the free places up to `last` are enough exactly if the shelf on which they become enough is not behind `last`. Nothing is changed before this is clear.',
      use: 'For seats in rows, blocks of memory or parking spaces: whenever the first place with enough room is wanted and places become free again.',
      views: { shelves: { type: 'grid', look: 'table', label: 'shelves, a letter for each set' }, tree: { type: 'tree', label: 'most free on one shelf, below it the sum' } },
      *steps({ rows, width, calls }) {
        let shelves = range(0, rows).map(() => []), sets = 0
        const out = [], size = 2 ** Math.ceil(Math.log2(rows))
        const below = (node) => { let a = node, b = node; while (a < size) { a *= 2; b = 2 * b + 1 } return range(a - size, b - size + 1).map((i) => (i < rows ? width - shelves[i].length : 0)) }
        const draw = (at, say, tone = {}, nodes = {}) => ({
          at, say, vars: {}, shelves: boardOf(shelves, width, tone),
          tree: { cells: range(1, 2 * size).map((node) => Math.max(...below(node))), notes: Object.fromEntries(range(1, size).map((node) => [node - 1, `sum ${sum(below(node))}`])), tone: Object.fromEntries(Object.entries(nodes).map(([t, list]) => [t, list.map((node) => node - 1)])) },
        })
        const way = (shelf) => { const nodes = []; for (let node = size + shelf; node; node >>= 1) nodes.unshift(node); return nodes }
        yield draw('begin', `All places are free. Each node shows the most free places on one shelf below it, and the sum of all.${size > rows ? ' A leaf without a shelf has 0.' : ''}`)
        for (const [verb, a, last] of calls) {
          if (verb === 'clear') {
            const n = shelves[a].length
            out.push(n)
            shelves = shelves.map((s, i) => (i === a ? [] : s))
            yield draw(['clear', 'up'], `\`clear(${a})\`: ${n ? `${some(n, 'place')} ${n === 1 ? 'gets' : 'get'} free on shelf ${a}. All nodes above it are worked out again` : `shelf ${a} is empty already, so 0`}.`, { now: range(0, n).map((p) => [a, p]) }, { now: way(a) })
            continue
          }
          const call = `\`${verb}(${a}, ${last})\``, all = below(1)
          if (verb === 'together') {
            const at = firstWithRoom(shelves, width, a, rows - 1)
            if (at < 0) { out.push([]); yield draw('none', `${call}: the top says that no shelf has more than ${some(Math.max(...all), 'free place')}. So nothing fits.`, {}, { bad: [1] }); continue }
            if (at > last) { out.push([]); yield draw(['down', 'behind'], `${call}: the way down leads to shelf ${at}, the first with room for ${a}. That is behind ${last}, so the answer is the empty list.`, {}, { bad: way(at) }); continue }
            out.push([at, shelves[at].length])
            yield draw('down', `${call}: go left whenever a shelf there has ${some(a, 'free place')}. That leads to shelf ${at}.`, {}, { pair: way(at) })
            const parts = one(shelves, at, a), tone = places(shelves, parts), name = letter(sets++), from = shelves[at].length
            shelves = add(shelves, parts, name)
            yield draw(['put', 'up'], `Set ${name} stands on shelf ${at} from place ${from} on. On the way up all nodes are worked out again.`, { good: tone }, { now: way(at) })
            continue
          }
          if (sum(all) < a) { out.push(-1); yield draw('few', `${call}: the sum at the top is ${sum(all)}, and that is too little. So -1.`, {}, { bad: [1] }); continue }
          const parts = shares(shelves, width, a, rows - 1), used = parts.flatMap((n, i) => (n ? [i] : [])), end = used.at(-1)
          if (end > last) { out.push(-1); yield draw(['count', 'beyond'], `${call}: counted from the front, ${some(a, 'free place')} are reached only on shelf ${end}. That is behind ${last}, so -1.`.replace('place are', 'place is'), {}, { bad: way(end) }); continue }
          out.push(end)
          yield draw('count', `${call}: count free places from the front by the sums. ${a} of them are reached on shelf ${end}.`.replace(' 1 of them are', ' The first one is'), {}, { pair: way(end) })
          const tone = places(shelves, parts), name = letter(sets++)
          shelves = add(shelves, parts, name)
          yield draw('take', `Set ${name} takes ${used.map((i) => `${parts[i]} on shelf ${i}`).join(', ')}. Only nodes that gave places away were entered.`, { good: tone }, { now: [...new Set(used.flatMap(way))] })
        }
        yield draw([], 'All calls are answered. Full shelves were never looked at one by one.')
        return out
      },
      code: {
        python: `
class Shelves:
    def __init__(self, rows, width):
        self.width, self.size = width, 1
        while self.size < rows:
            self.size *= 2
        self.most = [0] * self.size + [width] * rows + [0] * (self.size - rows)   #@ begin
        self.sum = self.most[:]                  #@ begin
        for node in range(self.size - 1, 0, -1):
            self.pull(node)                      #@ begin

    def pull(self, node):
        a, b = self.most[2 * node], self.most[2 * node + 1]   #@ up
        self.most[node] = a if a > b else b      #@ up
        self.sum[node] = self.sum[2 * node] + self.sum[2 * node + 1]   #@ up

    def change(self, shelf, by):
        node = self.size + shelf
        self.most[node] += by
        self.sum[node] += by
        while node > 1:
            node //= 2
            self.pull(node)                      #@ up

    def take(self, node, books):                 # the first free places below it
        if node >= self.size:
            self.most[node] -= books             #@ take
            self.sum[node] -= books              #@ take
            return
        left = min(books, self.sum[2 * node])    #@ take
        if left > 0:
            self.take(2 * node, left)            #@ take
        if left < books:
            self.take(2 * node + 1, books - left)   #@ take
        self.pull(node)

    def together(self, books, last):
        if self.most[1] < books:
            return []                            #@ none
        node = 1
        while node < self.size:                  #@ down
            node *= 2                            #@ down
            if self.most[node] < books:          #@ down
                node += 1                        #@ down
        shelf, place = node - self.size, self.width - self.most[node]
        if shelf > last:
            return []                            #@ behind
        self.change(shelf, -books)               #@ put
        return [shelf, place]                    #@ put

    def spread(self, books, last):
        if self.sum[1] < books:
            return -1                            #@ few
        node, rest = 1, books
        while node < self.size:                  #@ count
            node *= 2                            #@ count
            if self.sum[node] < rest:            #@ count
                rest -= self.sum[node]           #@ count
                node += 1                        #@ count
        if node - self.size > last:
            return -1                            #@ beyond
        self.take(1, books)                      #@ take
        return node - self.size

    def clear(self, shelf):
        count = self.width - self.most[self.size + shelf]   #@ clear
        self.change(shelf, count)                #@ clear
        return count                             #@ clear
`,
        js: `
class Shelves {
  constructor(rows, width) {
    this.width = width;
    this.size = 1;
    while (this.size < rows) this.size *= 2;
    this.most = Array(2 * this.size).fill(0);    //@ begin
    this.most.fill(width, this.size, this.size + rows);   //@ begin
    this.sum = this.most.slice();                //@ begin
    for (let node = this.size - 1; node > 0; node--) this.pull(node);   //@ begin
  }
  pull(node) {
    const a = this.most[2 * node], b = this.most[2 * node + 1];   //@ up
    this.most[node] = a > b ? a : b;             //@ up
    this.sum[node] = this.sum[2 * node] + this.sum[2 * node + 1];   //@ up
  }
  change(shelf, by) {
    let node = this.size + shelf;
    this.most[node] += by;
    this.sum[node] += by;
    while (node > 1) this.pull(node >>= 1);      //@ up
  }
  take(node, books) {                            // the first free places below it
    if (node >= this.size) {
      this.most[node] -= books;                  //@ take
      this.sum[node] -= books;                   //@ take
      return;
    }
    const left = Math.min(books, this.sum[2 * node]);   //@ take
    if (left > 0) this.take(2 * node, left);     //@ take
    if (left < books) this.take(2 * node + 1, books - left);   //@ take
    this.pull(node);
  }
  together(books, last) {
    if (this.most[1] < books) return [];         //@ none
    let node = 1;
    while (node < this.size) {                   //@ down
      node *= 2;                                 //@ down
      if (this.most[node] < books) node++;       //@ down
    }
    const shelf = node - this.size, place = this.width - this.most[node];
    if (shelf > last) return [];                 //@ behind
    this.change(shelf, -books);                  //@ put
    return [shelf, place];                       //@ put
  }
  spread(books, last) {
    if (this.sum[1] < books) return -1;          //@ few
    let node = 1, rest = books;
    while (node < this.size) {                   //@ count
      node *= 2;                                 //@ count
      if (this.sum[node] < rest) rest -= this.sum[node++];   //@ count
    }
    if (node - this.size > last) return -1;      //@ beyond
    this.take(1, books);                         //@ take
    return node - this.size;
  }
  clear(shelf) {
    const count = this.width - this.most[this.size + shelf];   //@ clear
    this.change(shelf, count);                   //@ clear
    return count;                                //@ clear
  }
}
`,
        java: `
import java.util.*;

class Shelves {
  private final int width;
  private int size = 1;
  private final long[] most, sum;

  Shelves(int rows, int width) {
    this.width = width;
    while (size < rows) size *= 2;
    most = new long[2 * size];                   //@ begin
    Arrays.fill(most, size, size + rows, width);   //@ begin
    sum = most.clone();                          //@ begin
    for (int node = size - 1; node > 0; node--) pull(node);   //@ begin
  }

  private void pull(int node) {
    most[node] = Math.max(most[2 * node], most[2 * node + 1]);   //@ up
    sum[node] = sum[2 * node] + sum[2 * node + 1];   //@ up
  }

  private void change(int shelf, int by) {
    int node = size + shelf;
    most[node] += by;
    sum[node] += by;
    while (node > 1) pull(node /= 2);            //@ up
  }

  private void take(int node, long books) {      // the first free places below it
    if (node >= size) {
      most[node] -= books;                       //@ take
      sum[node] -= books;                        //@ take
      return;
    }
    long left = Math.min(books, sum[2 * node]);  //@ take
    if (left > 0) take(2 * node, left);          //@ take
    if (left < books) take(2 * node + 1, books - left);   //@ take
    pull(node);
  }

  int[] together(int books, int last) {
    if (most[1] < books) return new int[0];      //@ none
    int node = 1;
    while (node < size) {                        //@ down
      node *= 2;                                 //@ down
      if (most[node] < books) node++;            //@ down
    }
    int shelf = node - size, place = width - (int) most[node];
    if (shelf > last) return new int[0];         //@ behind
    change(shelf, -books);                       //@ put
    return new int[]{shelf, place};              //@ put
  }

  int spread(int books, int last) {
    if (sum[1] < books) return -1;               //@ few
    int node = 1;
    long rest = books;
    while (node < size) {                        //@ count
      node *= 2;                                 //@ count
      if (sum[node] < rest) rest -= sum[node++];   //@ count
    }
    if (node - size > last) return -1;           //@ beyond
    take(1, books);                              //@ take
    return node - size;
  }

  int clear(int shelf) {
    int count = width - (int) most[size + shelf];   //@ clear
    change(shelf, count);                        //@ clear
    return count;                                //@ clear
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

class Shelves {
  int width, size = 1;
  vector<long long> most, sum;

  void pull(int node) {
    most[node] = max(most[2 * node], most[2 * node + 1]);   //@ up
    sum[node] = sum[2 * node] + sum[2 * node + 1];   //@ up
  }

  void change(int shelf, int by) {
    int node = size + shelf;
    most[node] += by;
    sum[node] += by;
    while (node > 1) pull(node /= 2);            //@ up
  }

  void take(int node, long long books) {         // the first free places below it
    if (node >= size) {
      most[node] -= books;                       //@ take
      sum[node] -= books;                        //@ take
      return;
    }
    long long left = min(books, sum[2 * node]);  //@ take
    if (left > 0) take(2 * node, left);          //@ take
    if (left < books) take(2 * node + 1, books - left);   //@ take
    pull(node);
  }

 public:
  Shelves(int rows, int width) : width(width) {
    while (size < rows) size *= 2;
    most.assign(2 * size, 0);                    //@ begin
    fill_n(most.begin() + size, rows, width);    //@ begin
    sum = most;                                  //@ begin
    for (int node = size - 1; node > 0; node--) pull(node);   //@ begin
  }

  vector<int> together(int books, int last) {
    if (most[1] < books) return {};              //@ none
    int node = 1;
    while (node < size) {                        //@ down
      node *= 2;                                 //@ down
      if (most[node] < books) node++;            //@ down
    }
    int shelf = node - size, place = width - most[node];
    if (shelf > last) return {};                 //@ behind
    change(shelf, -books);                       //@ put
    return {shelf, place};                       //@ put
  }

  int spread(int books, int last) {
    if (sum[1] < books) return -1;               //@ few
    int node = 1;
    long long rest = books;
    while (node < size) {                        //@ count
      node *= 2;                                 //@ count
      if (sum[node] < rest) rest -= sum[node++];   //@ count
    }
    if (node - size > last) return -1;           //@ beyond
    take(1, books);                              //@ take
    return node - size;
  }

  int clear(int shelf) {
    int count = width - most[size + shelf];      //@ clear
    change(shelf, count);                        //@ clear
    return count;                                //@ clear
  }
};
`,
      },
    },
  ],

  wrong: [
    { name: 'Begins to spread without counting', js: flaw(['if (free < books) return -1;', ''], ['      shelf++;\n', '      if (shelf++ === last) return -1;\n']) },
    { name: 'Never goes back to a cleared shelf', js: flaw(['this.width = width;', 'this.width = width;\n    this.start = 0;'], ['for (let shelf = 0;', 'while (this.books[this.start] === this.width) this.start++;\n    for (let shelf = this.start;'], ['let shelf = 0;\n', 'let shelf = this.start;\n']) },
    { name: 'Looks only at the first shelf that is not full', js: flaw(['if (place + books > this.width) continue;', 'if (place === this.width) continue;\n      if (place + books > this.width) return [];']) },
    { name: 'Ignores the last shelf allowed', js: flaw(['shelf <= last; shelf++', 'shelf < this.books.length; shelf++']) },
    { name: 'Puts a set that stands together only onto an empty shelf', js: flaw(['if (place + books > this.width) continue;', 'if (place > 0) continue;']) },
  ],
  mistakes: [
    { title: 'Half a set on the shelf', text: 'If `spread` fills shelves and notices only at `last` that books are left over, the places it took are gone. First find out whether the room will do, then change something.', wrong: 'Begins to spread without counting', shows: { rows: 2, width: 3, calls: [['spread', 4, 0], ['together', 2, 1]] } },
    { title: 'The first shelf that is not full', text: 'It is tempting to keep a pointer to the first shelf with a free place and to move it only forward. That works until somebody clears a shelf before it. The tree finds the first one each time, so you need no pointer.', wrong: 'Never goes back to a cleared shelf', shows: { rows: 2, width: 4, calls: [['together', 4, 1], ['together', 1, 1], ['clear', 0], ['together', 2, 1]] } },
    { title: 'A free place is not enough', text: 'For a set that stands together, a shelf with too few places has to be passed, and a later one may be right. The sum of the free places says nothing about this. So the tree needs both facts.', wrong: 'Looks only at the first shelf that is not full', shows: { rows: 3, width: 4, calls: [['together', 3, 2], ['together', 2, 2]] } },
    { title: 'Cutting the tree at last', text: 'You can ask for the largest value from 0 to `last` and go down only inside of it, but that is a second walk with many cases. Look for the first shelf in the whole tree and compare its number with `last` at the end.' },
  ],
  questions: [
    { q: 'Why may the way down ignore `last`?', a: 'It finds the first suitable shelf of all. If this one is allowed, it is also the first among the allowed ones. If it lies behind `last`, no shelf up to `last` is suitable, because otherwise the walk would have ended there.' },
    { q: 'Filling can touch 200,000 shelves in one call. Why is that not too slow?', a: 'A node is entered only if it gives places away. Apart from two ways down, such a node has nothing left afterwards. To be entered again it needs a shelf below it that was cleared, and one call clears only one shelf. So all calls together enter few nodes.' },
    { q: 'What if a single set could be taken off again?', a: 'If gaps are allowed, one number per shelf is not enough. You would keep the free stretches of each shelf in a sorted set, and the longest one in the tree. If the books move together, a map from each set to its parts will do.' },
    { q: 'What if the shelf with the least spare room is wanted, not the first?', a: 'Then the order of the shelves does not matter. Keep pairs of free places and shelf number in a sorted set, and take the first pair with at least as many places as there are books.' },
  ],
  related: ['first-place-with-a-large-enough-value', 'the-k-th-number-still-in-the-row', 'range-sums-while-values-change', 'smallest-free-seat-number', 'at-most-k-bookings-at-the-same-time'],
}
