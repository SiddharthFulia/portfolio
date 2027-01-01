const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const lowest = (i) => i & -i
const powerFrom = (n) => { let p = 1; while (p < n) p *= 2; return p }
const books = (a, b) => (a === b ? `book ${a}` : `books ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const big = (text) => text.replace(/^./, (c) => c.toUpperCase())
const st = (k) => `${k}${k % 100 > 10 && k % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][k % 10] ?? 'th'}`
const list = (xs) => (xs.length < 2 ? `${xs[0] ?? ''}` : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const SHELF = { type: 'row', index: false, label: 'the books, in grey those that are gone' }
const shelf = (n, gone, tone = {}) => ({ cells: range(1, n + 1), tone: { gone: range(0, n).filter((i) => gone.has(i + 1)), ...Object.fromEntries(Object.entries(tone).map(([k, l]) => [k, l.map((b) => b - 1)])) } })

export default {
  rank: 407,
  title: 'The k-th number still in the row',
  known: ['order statistic with deletions', 'binary lifting on a Fenwick tree'],
  also: ['k-th remaining element', 'find k-th in a Fenwick tree', 'order statistics tree'],
  level: 'hard',
  sections: ['binary-search'],
  tags: ['fenwick tree', 'segment tree', 'binary search', 'binary lifting', 'counting'],
  topics: ['fenwick-trees', 'segment-trees', 'searching'],
  about: 'Numbers leave a row one after the other, always the k-th of those still there. Find out each time which number that is.',

  task: [
    'At a book market `n` books stand on a long shelf, numbered 1 to n from left to right. The visitors have a strange habit: they do not look at titles, each one names a number k and takes the k-th book from the left. Books that are gone leave no gap in the counting.',
    '`picks[i]` is the k of visitor `i`. There are always enough books left for it. Return the numbers of the books in the order in which they are taken.',
  ],
  call: {
    name: 'takenBooks',
    takes: {
      n: { type: 'int', label: 'Books on the shelf', min: 1, max: 50000, most: 8 },
      picks: { type: 'int[]', label: 'The k of each visitor', min: 1, max: 50000, least: 1, upTo: 50000, most: 8 },
    },
    gives: 'int[]',
    valid({ n, picks }) {
      if (picks.length > n) return `With ${n} books there can be at most ${n} visitors.`
      const i = picks.findIndex((k, j) => k > n - j)
      return i < 0 ? undefined : `Visitor ${i} wants book number ${picks[i]} from the left, but only ${n - i} are left.`
    },
  },
  examples: [
    { in: { n: 8, picks: [3, 6, 3, 4] }, out: [3, 7, 4, 6], why: 'First 3 goes. Then the sixth is 7, because 3 is missing. Of 1, 2, 4, 5, 6, 8 the third is 4. Of 1, 2, 5, 6, 8 the fourth is 6.' },
    { in: { n: 5, picks: [1, 1, 1, 1, 1] }, out: [1, 2, 3, 4, 5], why: 'Always the first one from the left. So they go in their order, and the shelf is empty.' },
    { in: { n: 6, picks: [6, 5, 1, 2] }, out: [6, 5, 1, 3], why: 'After 6, 5 and 1 the books 2, 3 and 4 are left. The second of them is 3.' },
  ],
  limits: [
    { is: '1 to 50,000 books', met: ({ n }) => n === 50000 },
    { is: 'As many visitors as there are books at most', so: 'Counting along the shelf for each of them takes more than a billion steps.', met: ({ n, picks }) => n === 50000 && picks.length === n },
  ],
  hints: [
    'Which book is the third if books 1 and 5 are gone? How did you find it, and what did you have to look at?',
    'Say you know how many books are left in the left half of the shelf. How do you tell in which half the k-th book is? And if it is in the right half, which number does it have among the books there?',
    'Keep such counts for halves, quarters and so on. When a book goes, which counts change?',
  ],
  asks: {
    views: { shelf: SHELF },
    *steps({ n }) {
      const draw = (say, gone, tone = {}) => ({ say, shelf: shelf(n, new Set(gone), tone) })
      yield draw('Eight books in a row, numbered from 1.', [])
      yield draw('The first visitor says 3 and takes the third book from the left. That is book 3.', [], { good: [3] })
      yield draw('The second one says 6. Book 3 is gone and is not counted: 1, 2, 4, 5, 6, 7. So the sixth is book 7.', [3], { pair: [1, 2, 4, 5, 6], good: [7] })
      yield draw('Again a 3. Now the third one is book 4: 1, 2, 4.', [3, 7], { pair: [1, 2], good: [4] })
      yield draw('The last visitor says 4 and gets the fourth of 1, 2, 5, 6, 8. That is book 6.', [3, 7, 4], { pair: [1, 2, 5], good: [6] })
      yield draw('Return the books in this order: 3, 7, 4, 6.', [3, 7, 4, 6])
    },
  },
  cases: [
    { name: 'A single book', in: { n: 1, picks: [1] } },
    { name: 'Always the last one', in: { n: 6, picks: [6, 5, 4, 3, 2, 1] } },
    { name: 'Always the second one', in: { n: 7, picks: [2, 2, 2, 2, 2, 2, 1] } },
    { name: 'The middle, then around it', in: { n: 9, picks: [5, 5, 4, 4, 3, 3, 2, 2, 1] } },
    { name: 'A gap of several books', in: { n: 8, picks: [3, 3, 3, 3, 3, 2] } },
    { name: 'One more than a power of two', in: { n: 17, picks: [17, 16, 9, 9, 1, 8] } },
    { name: 'Few visitors, many books', in: { n: 1000, picks: [1000, 1, 500, 500, 500, 999 - 4] } },
  ],
  large: [1000, 50000],
  random(r, size) {
    const n = size ?? r.int(1, 8), count = size ?? r.int(1, n), front = r.chance(0.3)
    return { n, picks: r.list(count, (i) => r.int(1, front ? Math.min(3, n - i) : n - i)) }
  },
  worst: (n) => ({ n, picks: range(0, n).map((i) => Math.max(1, n - i - (i % 2))) }),

  approaches: [
    {
      id: 'count-along-the-shelf',
      name: 'Count along the shelf',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'With q visitors: each one costs a walk past up to n places, also past those that are empty by now.',
      idea: ['Keep a mark for each book that says whether it is still there. For a visitor go from left to right, count the books that are there, and stop at the k-th.'],
      right: 'Books that are gone are skipped, all others are counted once and from left to right. So the count is k exactly when the k-th remaining book is reached. Then it gets its mark and will not be counted any more.',
      use: 'For short shelves or few visitors. It is also the best check for the two trees.',
      views: { shelf: SHELF },
      *steps({ n, picks }) {
        const gone = new Set(), out = [], draw = (at, say, tone, vars = {}) => ({ at, say, vars, shelf: shelf(n, gone, tone) })
        yield draw('begin', 'All books are there. For each visitor we count from the left.', {})
        for (const k of picks) {
          const seen = []
          let left = k
          for (let b = 1; ; b++) {
            const start = b === 1 ? `Look for the ${st(k)}. ` : ''
            if (gone.has(b)) { yield draw('skip', `${start}Book ${b} is gone. Go past it, do not count it.`, { pair: [...seen], now: [b] }, { k, left }); continue }
            left--
            if (left > 0) { seen.push(b); yield draw('count', `${start}Book ${b} is there, that is number ${k - left}.`, { pair: seen.slice(0, -1), now: [b] }, { k, left }); continue }
            yield draw('take', `${start}Book ${b} is there, that is number ${k}. Take it.`, { pair: [...seen], good: [b] }, { k, left })
            gone.add(b)
            out.push(b)
            break
          }
        }
        return out
      },
      code: {
        python: `
def taken_books(n, picks):
    there, taken = [True] * (n + 1), []       #@ begin
    for k in picks:
        book, left = 0, k
        while left > 0:
            book += 1                         #@ skip
            if there[book]:
                left -= 1                     #@ count
        there[book] = False                   #@ take
        taken.append(book)                    #@ take
    return taken
`,
        js: `
function takenBooks(n, picks) {
  const there = Array(n + 1).fill(true), taken = [];   //@ begin
  for (const k of picks) {
    let book = 0, left = k;
    while (left > 0) {
      book++;                                 //@ skip
      if (there[book]) left--;                //@ count
    }
    there[book] = false;                      //@ take
    taken.push(book);                         //@ take
  }
  return taken;
}
`,
        java: `
class Solution {
  static int[] takenBooks(int n, int[] picks) {
    boolean[] gone = new boolean[n + 1];      //@ begin
    int[] taken = new int[picks.length];
    for (int i = 0; i < picks.length; i++) {
      int book = 0, left = picks[i];
      while (left > 0) {
        book++;                               //@ skip
        if (!gone[book]) left--;              //@ count
      }
      gone[book] = true;                      //@ take
      taken[i] = book;                        //@ take
    }
    return taken;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> takenBooks(int n, const vector<int>& picks) {
  vector<char> there(n + 1, true);            //@ begin
  vector<int> taken;
  for (int k : picks) {
    int book = 0, left = k;
    while (left > 0) {
      book++;                                 //@ skip
      if (there[book]) left--;                //@ count
    }
    there[book] = false;                      //@ take
    taken.push_back(book);                    //@ take
  }
  return taken;
}
`,
      },
    },
    {
      id: 'counts-for-halves-and-quarters',
      name: 'Counts for halves and quarters',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'For each visitor one part of every length is entered and one more looked at. With 50,000 books there are 17 lengths.',
      idea: [
        'Divide the shelf into halves, quarters and so on, down to single books. For each part keep the number of books that are still in it.',
        'Begin with the whole shelf. If the left half still has at least k books, the wanted one is among them. Go there, the right half need not be looked at.',
        'If the left half has fewer, they all stand before the wanted book. Subtract their number from k and go to the right half. After a few halvings a single book is left.',
      ],
      right: 'In each step the wanted book lies in the current part and is the k-th of those left in it. If the left half holds enough, nothing changes for k. Otherwise all books of the left half are counted, and in the right half only the rest is needed. One book leaves every part we come through, and no other part contains it, so exactly those counts go down by 1.',
      use: 'When you want to understand it, and when parts need further numbers besides the count. It is the basic form of a search inside of a segment tree.',
      views: { parts: { type: 'intervals', label: 'books left in each part' }, shelf: SHELF },
      *steps({ n, picks }) {
        const size = powerFrom(n), count = Array(2 * size).fill(0), gone = new Set(), out = []
        for (let i = 0; i < n; i++) count[size + i] = 1
        for (let i = size - 1; i > 0; i--) count[i] = count[2 * i] + count[2 * i + 1]
        const of = (p) => { const level = Math.floor(Math.log2(p)), wide = size / 2 ** level, a = (p - 2 ** level) * wide; return { level, a, b: a + wide } }
        const all = range(1, 2 * size).filter((p) => of(p).a < n), name = (p) => books(of(p).a + 1, Math.min(n, of(p).b)), within = (p) => range(of(p).a + 1, Math.min(n, of(p).b) + 1).filter((b) => !gone.has(b))
        const draw = (at, say, tone, marks, vars = {}) => ({ at, say, vars, parts: { bars: all.map((p) => [of(p).a, of(p).b, `${count[p]}`]), row: all.map((p) => of(p).level), tone: Object.fromEntries(Object.entries(tone).map(([k, l]) => [k, l.map((p) => all.indexOf(p)).filter((x) => x >= 0)])) }, shelf: shelf(n, gone, marks) })
        yield draw('begin', 'Each bar is a part of the shelf. Its number says how many books are left there, so the long one on top has all.', {}, {})
        for (const pick of picks) {
          const skipped = [], way = []
          let part = 1, k = pick
          while (part < size) {
            count[part]--
            way.push(part)
            const l = 2 * part, start = part === 1 ? `Look for the ${st(pick)}. Each part on the way counts 1 off. ` : ''
            if (count[l] >= k) {
              yield draw(['down', 'left'], `${start}The left half has ${count[l]}, so the ${st(k)} is in it: ${name(l)}.${start ? '' : ' The right half need not be looked at.'}`, { gone: [...skipped, l + 1], pair: [...way], now: [l] }, { now: within(l) }, { k })
              skipped.push(l + 1)
              part = l
            } else {
              yield draw(['down', 'left', 'right'], `${start}${count[l] ? `The left half has only ${count[l]}, all before ours. So it is in the right half, ${name(l + 1)}, as number ${k} − ${count[l]} = ${k - count[l]}.` : `The left half is empty by now. So it is in the right half, ${name(l + 1)}, still as number ${k}.`}`, { gone: [...skipped, l], pair: [...way], now: [l + 1] }, { now: within(l + 1) }, { k: k - count[l] })
              skipped.push(l)
              k -= count[l]
              part = l + 1
            }
          }
          count[part] = 0
          const book = part - size + 1
          yield draw('take', `Only ${book} remains, so take it. The parts on the way down contain it, each has counted 1 off. No other count changes.`, { pair: way, good: [part] }, { good: [book] }, { k })
          gone.add(book)
          out.push(book)
        }
        return out
      },
      code: {
        python: `
def taken_books(n, picks):
    size = 1
    while size < n:
        size *= 2
    count = [0] * size + [1] * n + [0] * (size - n)
    for i in range(size - 1, 0, -1):
        count[i] = count[2 * i] + count[2 * i + 1]   #@ begin

    taken = []
    for k in picks:
        part = 1
        while part < size:
            count[part] -= 1                  #@ down
            part *= 2                         #@ left
            if count[part] < k:               #@ down
                k -= count[part]              #@ right
                part += 1                     #@ right
        count[part] = 0                       #@ take
        taken.append(part - size + 1)         #@ take
    return taken
`,
        js: `
function takenBooks(n, picks) {
  let size = 1;
  while (size < n) size *= 2;
  const count = Array(2 * size).fill(0);
  for (let i = 0; i < n; i++) count[size + i] = 1;
  for (let i = size - 1; i > 0; i--) count[i] = count[2 * i] + count[2 * i + 1];   //@ begin

  return picks.map((k) => {
    let part = 1;
    while (part < size) {
      count[part]--;                          //@ down
      part *= 2;                              //@ left
      if (count[part] < k) {                  //@ down
        k -= count[part];                     //@ right
        part++;                               //@ right
      }
    }
    count[part] = 0;                          //@ take
    return part - size + 1;                   //@ take
  });
}
`,
        java: `
class Solution {
  static int[] takenBooks(int n, int[] picks) {
    int size = 1;
    while (size < n) size *= 2;
    int[] count = new int[2 * size], taken = new int[picks.length];
    for (int i = 0; i < n; i++) count[size + i] = 1;
    for (int i = size - 1; i > 0; i--) count[i] = count[2 * i] + count[2 * i + 1];   //@ begin

    for (int i = 0; i < picks.length; i++) {
      int part = 1, k = picks[i];
      while (part < size) {
        count[part]--;                        //@ down
        part *= 2;                            //@ left
        if (count[part] < k) {                //@ down
          k -= count[part];                   //@ right
          part++;                             //@ right
        }
      }
      count[part] = 0;                        //@ take
      taken[i] = part - size + 1;             //@ take
    }
    return taken;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> takenBooks(int n, const vector<int>& picks) {
  int size = 1;
  while (size < n) size *= 2;
  vector<int> count(2 * size), taken;
  for (int i = 0; i < n; i++) count[size + i] = 1;
  for (int i = size - 1; i > 0; i--) count[i] = count[2 * i] + count[2 * i + 1];   //@ begin

  for (int k : picks) {
    int part = 1;
    while (part < size) {
      count[part]--;                          //@ down
      part *= 2;                              //@ left
      if (count[part] < k) {                  //@ down
        k -= count[part];                     //@ right
        part++;                               //@ right
      }
    }
    count[part] = 0;                          //@ take
    taken.push_back(part - size + 1);         //@ take
  }
  return taken;
}
`,
      },
    },
    {
      id: 'jump-along-a-fenwick-tree',
      name: 'Jump along a Fenwick tree',
      time: 'O(n + q log n)', space: 'O(n)',
      cost: 'Each visitor costs one look for every jump length, 16 for 50,000 books, and then at most as many corrections.',
      idea: [
        'Store only the counts that are needed: cell `i` stands for the books that end at book `i`. How many places they are is told by the lowest 1 of `i` in binary. Cell 4 = 100 has books 1 to 4, cell 6 = 110 has books 5 and 6.',
        'Look for the last place that still has fewer than k books up to it. Begin before the shelf and try long jumps first: 8, 4, 2, 1. Jump over a stretch only if fewer than k books are in it, and subtract them from k.',
        'After the shortest jump the next book is the wanted one. Take 1 off in every cell that contains it.',
      ],
      right: 'After each try we stand at a place with fewer than k books before us, and the stretch that was refused reaches at least up to the wanted book. So it is never further away than the jump just tried is long. After the last one, of length 1, that means the next place. The cell for a jump of length j from here is just the one at the new place, because its lowest 1 is j.',
      use: 'About as quick as the counts for halves and quarters, with half their memory or less: one list and two short loops. With the same jumps you find any place where a running total passes a certain value.',
      views: { cells: { type: 'intervals', label: 'books left in each cell' }, shelf: SHELF },
      *steps({ n, picks }) {
        const cell = range(0, n + 1).map(lowest), gone = new Set(), out = [], places = range(1, n + 1), top = Math.floor(Math.log2(n))
        const draw = (at, say, tone, marks, vars = {}, here) => ({ at, say, vars, cells: { bars: places.map((i) => [i - lowest(i), i, `${cell[i]}`]), row: places.map((i) => top - Math.log2(lowest(i))), tone: Object.fromEntries(Object.entries(tone).map(([k, l]) => [k, l.map((i) => i - 1)])), at: here === undefined ? {} : { pos: here } }, shelf: shelf(n, gone, marks) })
        const there = (a, b) => range(a, b + 1).filter((b2) => !gone.has(b2))
        yield draw('begin', 'Each bar is one cell and says how many books are left below it. No cell holds the right halves, they can be worked out from the others.', {}, {})
        for (const pick of picks) {
          const used = []
          let pos = 0, k = pick
          for (let jump = 2 ** top; jump > 0; jump = Math.floor(jump / 2)) {
            const next = pos + jump, start = jump === 2 ** top ? `Look for the ${st(pick)}. ` : ''
            if (next > n) { yield draw('try', `${start}A jump of ${jump} would lead past the end of the shelf. Try a shorter one.`, { kept: [...used] }, { kept: there(1, pos) }, { k, pos, jump }, pos); continue }
            if (cell[next] >= k) {
              yield draw('try', `${start}Jump over ${jump === 1 ? books(next, next) : books(pos + 1, next)}? ${cell[next] === 1 ? 'One is' : `${cell[next]} are`} left there, and only ${k === 1 ? 'one is' : `${k} are`} missing. So ours is among them, ${jump > 1 ? 'try a shorter jump' : 'stay here'}.`, { kept: [...used], bad: [next] }, { kept: there(1, pos), now: there(pos + 1, next) }, { k, pos, jump }, pos)
              continue
            }
            k -= cell[next]
            used.push(next)
            yield draw(['try', 'jump'], `${start}Jump over ${jump === 1 ? books(next, next) : books(pos + 1, next)}? ${cell[next] === 0 ? 'None is left there.' : `${cell[next] === 1 ? 'Only one is' : `Only ${cell[next]} are`} left there, fewer than ${k + cell[next]}.`} So jump, then ${k} ${k === 1 ? 'is' : 'are'} still missing.`, { kept: used.slice(0, -1), good: [next] }, { kept: there(1, next) }, { k, pos: next, jump }, next)
            pos = next
          }
          const book = pos + 1, touched = []
          for (let i = book; i <= n; i += lowest(i)) { cell[i]--; touched.push(i) }
          yield draw(['take', 'less'], `No jump is left, so the next book is ours: ${book}. Take it. It is counted in ${touched.length === 1 ? `cell ${touched[0]}, which gets` : `cells ${list(touched)}, and each gets`} 1 less.`, { now: touched }, { good: [book] }, { pos, book }, pos)
          gone.add(book)
          out.push(book)
        }
        return out
      },
      code: {
        python: `
def taken_books(n, picks):
    cell = [i & -i for i in range(n + 1)]     #@ begin
    longest = 1
    while longest * 2 <= n:
        longest *= 2

    taken = []
    for k in picks:
        pos, jump = 0, longest
        while jump > 0:
            if pos + jump <= n and cell[pos + jump] < k:   #@ try
                pos += jump                   #@ jump
                k -= cell[pos]                #@ jump
            jump //= 2
        taken.append(pos + 1)                 #@ take
        i = pos + 1
        while i <= n:
            cell[i] -= 1                      #@ less
            i += i & -i
    return taken
`,
        js: `
function takenBooks(n, picks) {
  const cell = Array.from({ length: n + 1 }, (_, i) => i & -i);   //@ begin
  let longest = 1;
  while (longest * 2 <= n) longest *= 2;

  return picks.map((k) => {
    let pos = 0;
    for (let jump = longest; jump > 0; jump >>= 1) {
      if (pos + jump <= n && cell[pos + jump] < k) {   //@ try
        pos += jump;                          //@ jump
        k -= cell[pos];                       //@ jump
      }
    }
    for (let i = pos + 1; i <= n; i += i & -i) cell[i]--;   //@ less
    return pos + 1;                           //@ take
  });
}
`,
        java: `
class Solution {
  static int[] takenBooks(int n, int[] picks) {
    int[] cell = new int[n + 1], taken = new int[picks.length];
    for (int i = 1; i <= n; i++) cell[i] = i & -i;   //@ begin
    int longest = Integer.highestOneBit(n);

    for (int v = 0; v < picks.length; v++) {
      int pos = 0, k = picks[v];
      for (int jump = longest; jump > 0; jump /= 2) {
        if (pos + jump <= n && cell[pos + jump] < k) {   //@ try
          pos += jump;                        //@ jump
          k -= cell[pos];                     //@ jump
        }
      }
      taken[v] = pos + 1;                     //@ take
      for (int i = pos + 1; i <= n; i += i & -i) cell[i]--;   //@ less
    }
    return taken;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> takenBooks(int n, const vector<int>& picks) {
  vector<int> cell(n + 1), taken;
  for (int i = 1; i <= n; i++) cell[i] = i & -i;   //@ begin
  int longest = 1;
  while (longest * 2 <= n) longest *= 2;

  for (int k : picks) {
    int pos = 0;
    for (int jump = longest; jump > 0; jump /= 2) {
      if (pos + jump <= n && cell[pos + jump] < k) {   //@ try
        pos += jump;                          //@ jump
        k -= cell[pos];                       //@ jump
      }
    }
    taken.push_back(pos + 1);                 //@ take
    for (int i = pos + 1; i <= n; i += i & -i) cell[i]--;   //@ less
  }
  return taken;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the book with the number k',
      js: `
function takenBooks(n, picks) {
  return [...picks];
}
`,
    },
    {
      name: 'Counts the missing books before k only once',
      js: `
function takenBooks(n, picks) {
  const taken = [];
  for (const k of picks) taken.push(k + taken.filter((b) => b <= k).length);
  return taken;
}
`,
    },
    {
      name: 'Goes on over empty places behind the book',
      js: `
function takenBooks(n, picks) {
  const there = Array(n + 2).fill(true), taken = [];
  for (const k of picks) {
    let place = 0, seen = 0;
    while (place < n && seen + (there[place + 1] ? 1 : 0) <= k) {
      place++;
      if (there[place]) seen++;
    }
    there[place] = false;
    taken.push(place);
  }
  return taken;
}
`,
    },
  ],
  mistakes: [
    { title: 'Mixing up place and number', text: 'As soon as a book further left is gone, the k-th from the left is no longer book k, but one with a larger number. You need the count of those that are left, not the number on the book.', wrong: 'Takes the book with the number k', shows: { n: 3, picks: [1, 1] } },
    { title: 'Shifting only once', text: 'Two books before k are gone, so you go on by two. But on this way further books may be missing. Either repeat it until nothing changes, or count what is left.', wrong: 'Counts the missing books before k only once', shows: { n: 4, picks: [2, 2, 2] } },
    { title: 'Jumping with “at most” instead of “fewer”', text: 'If exactly k books are in a stretch, the k-th is one of them and must not be jumped over. With “at most k” you land behind it, perhaps at a place that is empty already.', wrong: 'Goes on over empty places behind the book', shows: { n: 3, picks: [2, 1] } },
    { title: 'Cutting the book out of a list', text: 'In a list the k-th entry is found at once, but taking it out moves all behind it. That is one line of code and still up to n steps for each visitor.' },
  ],
  questions: [
    { q: 'Why not search with sums and halving?', a: 'That works too: guess a place, ask the Fenwick tree how many books are left up to it, and halve the range. Each guess costs log n steps, so it is O(log² n) for a visitor. Jumping uses the cells directly and saves one log.' },
    { q: 'What does one cell of the Fenwick tree stand for?', a: 'For the number of books that are left in one stretch of the shelf. The stretch ends at the number of the cell, and the lowest 1 of this number in binary is its length.' },
    { q: 'Can books come back?', a: 'Yes. Add 1 again in the same cells or parts from which it was taken away. So both trees can hold a sorted list in which numbers come and go, and always name the k-th.' },
    { q: 'How do I ask the other way round?', a: 'How many books stand before book x is the sum of the counts up to x − 1. In the Fenwick tree that is the normal question: take cells and remove the lowest 1 each time.' },
    { q: 'What if each visitor may take the k-th of a ring?', a: 'Then k can be larger than the number of books left. Work out with a remainder which place that is, seen from the beginning of the row, and search for this one as before.' },
  ],
  related: ['cells-of-a-fenwick-tree-for-a-sum', 'range-sums-while-values-change', 'parts-of-a-segment-tree-for-a-range', 'add-to-a-range-ask-for-one-place'],
}
