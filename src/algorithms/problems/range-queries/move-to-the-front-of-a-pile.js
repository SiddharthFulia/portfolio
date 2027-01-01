const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length < 2 ? `${xs[0] ?? ''}` : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const books = (xs) => (xs.length === 1 ? `Book ${xs[0]} lies` : `Books ${list(xs)} lie`)
const onIt = (xs) => (xs.length === 0 ? 'Nothing lies on it' : `${books(xs)} on it`)
const num = (x) => `${x}`.replace('-', '−')
const lowest = (i) => i & -i
const PILE = { type: 'row', index: false, label: 'the pile, its top on the left' }
const pileOf = (n) => range(1, n + 1)

export default {
  rank: 620,
  title: 'Move to the front of a pile',
  known: ['move-to-front with a Fenwick tree', 'stack distance'],
  also: ['queries on a permutation with a key', 'movie stack', 'move to front transform positions'],
  level: 'medium',
  sections: ['linked-lists'],
  tags: ['fenwick tree', 'simulation', 'counting'],
  topics: ['fenwick-trees'],
  about: 'Again and again an item is taken out of a pile and put on top. Say each time how many items were lying on it.',

  task: [
    'Beside an armchair lies a pile of `n` books. They have the numbers 1 to `n`, book 1 lies on top and book `n` at the bottom. `wanted` tells which book is read on each evening.',
    'To get at a book, the ones lying on it are lifted, the book is pulled out, and the others are put back in the same order. After reading, the book is laid on top of the pile. Return for each evening how many books had to be lifted.',
  ],
  call: {
    name: 'booksLifted',
    takes: {
      n: { type: 'int', label: 'Books in the pile', min: 1, max: 50000, most: 5 },
      wanted: { type: 'int[]', label: 'Book of each evening', min: 1, max: 50000, least: 1, upTo: 50000, most: 5 },
    },
    gives: 'int[]',
    valid({ n, wanted }) {
      const strange = wanted.find((b) => b > n)
      return strange === undefined ? undefined : `Wanted: there is no book ${strange}, only 1 to ${n}.`
    },
  },
  examples: [
    { in: { n: 5, wanted: [3, 5, 3, 3, 1] }, out: [2, 4, 1, 0, 2], why: 'Books 1 and 2 lie on book 3. Then it lies on top itself, so for book 5 all four others are lifted. The next evening only book 5 lies on book 3, and after that nothing.' },
    { in: { n: 4, wanted: [4, 3, 2, 1] }, out: [3, 3, 3, 3], why: 'Each evening the wanted book is the one at the very bottom.' },
    { in: { n: 3, wanted: [1, 2, 1] }, out: [0, 1, 1], why: 'Book 1 lies on top already. Book 2 is laid on it, so on the third evening one book is lifted.' },
  ],
  limits: [
    { is: '1 to 50,000 books' },
    { is: '1 to 50,000 evenings', so: 'If the wanted book always lies far down, searching the pile takes 2.5 billion steps.' },
  ],
  hints: [
    'If a book is taken from the bottom, all others move down by one. That is much work for a pile in a list. But does the order of the others change?',
    'Asked for is only how many books lie above. So a gap in the pile does no harm, as long as nobody counts it. Where a book is taken out, leave the place empty.',
    'Then there must be room on top. You know how many evenings there are, so how many free places do you need there from the beginning? And what counts the taken places before a certain one quickly?',
  ],
  asks: {
    views: { pile: PILE },
    *steps({ n }) {
      const draw = (say, cells, tone = {}, vars = {}) => ({ say, vars, pile: { cells, tone } })
      yield draw('Five books in a pile. The top of the pile is drawn on the left.', pileOf(n))
      yield draw('First evening, book 3: books 1 and 2 lie on it, so 2 are lifted.', pileOf(n), { now: [2], pair: [0, 1] }, { lifted: 2 })
      yield draw('After reading, book 3 is laid on top. Books 1 and 2 lie one place lower now, 4 and 5 where they were.', [3, 1, 2, 4, 5], { good: [0] })
      yield draw('Second evening, book 5: all four others lie on it.', [3, 1, 2, 4, 5], { now: [4], pair: [0, 1, 2, 3] }, { lifted: 4 })
      yield draw('Then book 3 again: only book 5 lies on it. And once more book 3: nothing to lift, 0.', [5, 3, 1, 2, 4], { now: [1], pair: [0] }, { lifted: 1 })
      yield draw('Last evening, book 1: books 3 and 5 lie on it. Return 2, 4, 1, 0, 2.', [3, 5, 1, 2, 4], { now: [2], pair: [0, 1] }, { lifted: 2 })
    },
  },
  cases: [
    { name: 'A single book', in: { n: 1, wanted: [1, 1, 1] } },
    { name: 'Always the top one', in: { n: 6, wanted: [1, 1, 1, 1] } },
    { name: 'Two books in turn', in: { n: 5, wanted: [2, 4, 2, 4, 2, 4] } },
    { name: 'From the top to the bottom', in: { n: 6, wanted: [1, 2, 3, 4, 5, 6] } },
    { name: 'Twice through the pile', in: { n: 4, wanted: [4, 3, 2, 1, 4, 3, 2, 1] } },
    { name: 'More evenings than books', in: { n: 3, wanted: [3, 1, 3, 2, 2, 1, 3, 1, 2, 3, 3] } },
    { name: 'More books than evenings', in: { n: 40, wanted: [40, 1, 40, 17] } },
    { name: 'Some books are never read', in: { n: 9, wanted: [7, 2, 7, 5, 2, 9] } },
    { name: 'The lowest book, once', in: { n: 5, wanted: [5] } },
  ],
  large: [1000, 50000],
  random(r, n) { const top = n ?? r.int(1, 5); return { n: top, wanted: r.list(n ?? r.int(2, 5), () => r.int(1, top)) } },
  worst: (n) => ({ n, wanted: range(0, n).map((i) => n - i) }),

  approaches: [
    {
      id: 'move-the-books',
      name: 'Do it with the pile itself',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'With q evenings: finding the book and moving all that lay on it takes as many steps as books are lifted, at worst n of them.',
      idea: [
        'Keep the pile as a list, the top first. Search the book from the top. Its place in the list is the number of books that lie on it.',
        'Take the book out and put it in front. All books that lay on it move by one place.',
      ],
      right: 'The list goes through the same changes as the real pile, so after each evening it is the pile. And in a list that begins with the top, place p has exactly p entries before it.',
      use: 'If the pile is small, or if mostly the same few books are read. Then they lie near the top and are found at once.',
      views: { pile: PILE },
      *steps({ n, wanted }) {
        const pile = pileOf(n), out = []
        yield { at: 'begin', say: `The pile as a list, book 1 is on top.`, vars: {}, pile: { cells: [...pile] } }
        for (const b of wanted) {
          const p = pile.indexOf(b), above = pile.slice(0, p)
          out.push(p)
          yield { at: ['find', 'note'], say: `Search book ${b} from the top. ${onIt(above)}, ${p === 0 ? 'so write down 0' : `so ${p} ${p === 1 ? 'is' : 'are'} lifted`}.`, vars: { lifted: p }, pile: { cells: [...pile], tone: { pair: range(0, p), now: [p] } } }
          pile.splice(p, 1)
          pile.unshift(b)
          yield { at: 'move', say: p ? `Lay book ${b} on top. ${above.length === 1 ? `Book ${above[0]} has` : `${above.length} books have`} to move one place down for that.` : `Book ${b} goes back to where it was, on top.`, vars: { lifted: p }, pile: { cells: [...pile], tone: { good: [0], pair: range(1, p + 1) } } }
        }
        return out
      },
      code: {
        python: `
def books_lifted(n, wanted):
    pile = list(range(1, n + 1))              #@ begin
    out = []
    for book in wanted:
        above = pile.index(book)              #@ find
        out.append(above)                     #@ note
        pile.insert(0, pile.pop(above))       #@ move
    return out
`,
        js: `
function booksLifted(n, wanted) {
  const pile = Array.from({ length: n }, (_, i) => i + 1);   //@ begin
  const out = [];
  for (const book of wanted) {
    const above = pile.indexOf(book);         //@ find
    out.push(above);                          //@ note
    pile.splice(above, 1);                    //@ move
    pile.unshift(book);                       //@ move
  }
  return out;
}
`,
        java: `
class Solution {
  static int[] booksLifted(int n, int[] wanted) {
    int[] pile = new int[n], out = new int[wanted.length];
    for (int p = 0; p < n; p++) pile[p] = p + 1;   //@ begin
    for (int i = 0; i < wanted.length; i++) {
      int above = 0;
      while (pile[above] != wanted[i]) above++;   //@ find
      out[i] = above;                         //@ note
      System.arraycopy(pile, 0, pile, 1, above);   //@ move
      pile[0] = wanted[i];                    //@ move
    }
    return out;
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> booksLifted(int n, const vector<int>& wanted) {
  vector<int> pile(n), out;
  iota(pile.begin(), pile.end(), 1);          //@ begin
  for (int book : wanted) {
    auto found = find(pile.begin(), pile.end(), book);   //@ find
    out.push_back(found - pile.begin());      //@ note
    rotate(pile.begin(), found, found + 1);   //@ move
  }
  return out;
}
`,
      },
    },
    {
      id: 'when-was-it-laid-on-top',
      name: 'Note when each book was laid on top',
      time: 'O(n · q)', space: 'O(n)',
      cost: 'Laying a book on top is a single step now. But to know how many books lie on it, all n times are compared.',
      idea: [
        'Do not keep the pile at all. Write down for each book on which evening it was last laid on top. The later that was, the higher it lies.',
        'So on a book lie exactly the ones with a later time. Count them, then give the book the time of this evening. No other book is touched.',
        'At the beginning book 1 lies on top and book n at the bottom. Give them the times 0, −1, −2 and so on, as if they had been laid down before.',
      ],
      right: 'A book that is laid on top lies above all others, and it has the latest time. All others keep their order and their times. So sorted by time, latest first, the books are always the pile.',
      use: 'As a step on the way: it shows that nothing has to be moved. It also needs only one number per book.',
      views: { times: { type: 'grid', label: 'when each book was last laid on top' } },
      *steps({ n, wanted }) {
        const times = range(0, n).map((i) => -i), out = []
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, times: { rows: [times.map(num)], left: ['time'], top: pileOf(n).map((b) => `b${b}`), tone } })
        yield draw('begin', 'Book 1 lies on top, as if it had been laid down last. The deeper a book lies, the earlier its time.', {})
        for (const [k, b] of wanted.entries()) {
          const later = pileOf(n).filter((x) => times[x - 1] > times[b - 1])
          out.push(later.length)
          yield draw('count', `Evening ${k + 1}, book ${b} has time ${num(times[b - 1])}. ${later.length ? `Later ${later.length === 1 ? 'is only the time' : 'are the times'} of book${later.length === 1 ? '' : 's'} ${list(later)}, so ${later.length} ${later.length === 1 ? 'is' : 'are'} lifted.` : 'No other book has a later one, so nothing is lifted.'}`, { lifted: later.length }, { now: [[0, b - 1]], pair: later.map((x) => [0, x - 1]) })
          times[b - 1] = k + 1
          yield draw('stamp', `Lay it on top: its time is ${k + 1} now, later than all others. Nothing else changes.`, { lifted: later.length }, { good: [[0, b - 1]] })
        }
        return out
      },
      code: {
        python: `
def books_lifted(n, wanted):
    times = [1] + [-i for i in range(n)]      #@ begin
    out = []
    for evening, book in enumerate(wanted, 1):
        mine = times[book]
        out.append(sum(1 for t in times[1:] if t > mine))   #@ count
        times[book] = evening                 #@ stamp
    return out
`,
        js: `
function booksLifted(n, wanted) {
  const times = Array.from({ length: n + 1 }, (_, book) => 1 - book);   //@ begin
  return wanted.map((book, i) => {
    let above = 0;
    for (let b = 1; b <= n; b++) if (times[b] > times[book]) above++;   //@ count
    times[book] = i + 1;                      //@ stamp
    return above;
  });
}
`,
        java: `
class Solution {
  static int[] booksLifted(int n, int[] wanted) {
    int[] times = new int[n + 1], out = new int[wanted.length];
    for (int b = 1; b <= n; b++) times[b] = 1 - b;   //@ begin
    for (int i = 0; i < wanted.length; i++) {
      int mine = times[wanted[i]];
      for (int b = 1; b <= n; b++) if (times[b] > mine) out[i]++;   //@ count
      times[wanted[i]] = i + 1;               //@ stamp
    }
    return out;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> booksLifted(int n, const vector<int>& wanted) {
  vector<int> times(n + 1), out(wanted.size());
  for (int b = 1; b <= n; b++) times[b] = 1 - b;   //@ begin
  for (int i = 0; i < (int)wanted.size(); i++) {
    int mine = times[wanted[i]];
    for (int b = 1; b <= n; b++) if (times[b] > mine) out[i]++;   //@ count
    times[wanted[i]] = i + 1;                 //@ stamp
  }
  return out;
}
`,
      },
    },
    {
      id: 'a-longer-row-with-room-in-front',
      name: 'A longer row with room in front',
      time: 'O((n + q) log(n + q))', space: 'O(n + q)',
      cost: 'The row has n + q places. For each evening the Fenwick tree adds up one beginning and is corrected at two places, each in at most 17 steps.',
      idea: [
        'Lay the pile down as a row, the top on the left, and leave **one free place in front for each evening**. When a book is laid on top, it goes to the last of these free places. Its old place stays empty, and no other book moves.',
        'How many books lie on a book? As many as stand before it in the row. Gaps are no trouble, they are not counted.',
        'A **Fenwick tree** over the places counts them: it stores how many books stand in groups of 1, 2, 4, 8 … places. A few groups make up every beginning of the row, and taking out or putting in a book changes few of them.',
      ],
      right: 'Read without the gaps, the row is always the pile. At the beginning that is so. A book that is laid on top goes in front of all books, since the free places lie before every place used so far. Taking it out leaves the order of the others as it was. There is one free place for each evening, so the room is never used up.',
      use: 'When there are many books and many evenings. The trick with the empty places helps wherever things are moved and only their order counts.',
      views: { row: { type: 'row', label: 'the long row, top of the pile on the left' }, cells: { type: 'intervals', label: 'books in groups of places' } },
      *steps({ n, wanted }) {
        const q = wanted.length, size = n + q, place = [0, ...range(q, size)], row = [...Array(q).fill(null), ...pileOf(n)], cells = Array(size + 1).fill(0), out = []
        for (let i = 1; i <= size; i++) cells[i] = row.slice(i - lowest(i), i).filter((x) => x !== null).length
        const all = range(1, size + 1)
        const draw = (at, say, vars, tone = {}, marks = {}, points = {}) => ({ at, say, vars, row: { cells: [...row], tone, at: points }, cells: { bars: all.map((i) => [i - lowest(i), i, `${cells[i]}`]), row: all.map((i) => Math.floor(Math.log2(size)) - Math.log2(lowest(i))), tone: Object.fromEntries(Object.entries(marks).map(([t, l]) => [t, l.map((i) => i - 1)])) } })
        const before = (p) => { const l = []; for (let c = p; c > 0; c -= lowest(c)) l.unshift(c); return l }
        const holding = (p) => { const l = []; for (let c = p + 1; c <= size; c += lowest(c)) l.push(c); return l }
        const change = (p, by) => { for (const c of holding(p)) cells[c] += by }
        let front = q
        yield draw('begin', `The pile stands at the back of a longer row. In front ${q === 1 ? 'one place is' : `${q} places are`} free, one for each evening.`, { front }, { good: range(0, q) })
        yield draw('build', 'Each bar below counts the books in a group of places. Free places count 0.', { front })
        for (const [k, b] of wanted.entries()) {
          const p = place[b], groups = before(p), counts = groups.map((c) => cells[c]), lifted = counts.reduce((x, y) => x + y, 0)
          out.push(lifted)
          yield draw('count', `Book ${b} stands at place ${p}. ${p === 0 ? 'Nothing is before it.' : `The groups before it have ${counts.length > 1 ? `${counts.join(' + ')} = ${lifted}` : lifted} book${lifted === 1 ? '' : 's'}.`} ${lifted === 0 ? 'So nothing is' : lifted === 1 ? 'So 1 is' : `So ${lifted} are`} lifted.`, { front, lifted }, { now: [p], pair: range(0, p).filter((x) => row[x] !== null) }, { pair: groups }, { book: p })
          row[p] = null
          change(p, -1)
          yield draw('leave', `Take book ${b} out. Place ${p} stays empty, nobody moves up. ${holding(p).length === 1 ? 'One group has' : `${holding(p).length} groups have`} one book less.`, { front, lifted }, { bad: [p] }, { now: holding(p) })
          front--
          place[b] = front
          row[front] = b
          change(front, 1)
          yield draw('front', `Put it to place ${front}, the last free one in front. ${holding(front).length === 1 ? 'One group has' : `${holding(front).length} groups have`} one book more.${k === q - 1 ? ` Without the gaps the row reads ${row.filter((x) => x !== null).join(' ')}: the pile.` : ''}`, { front, lifted }, { good: [front] }, { now: holding(front) })
        }
        return out
      },
      code: {
        python: `
def books_lifted(n, wanted):
    size = n + len(wanted)
    cells = [0] * (size + 1)

    def add(place, by):
        c = place + 1
        while c <= size:
            cells[c] += by
            c += c & -c

    front = len(wanted)                       #@ begin
    place = [0] + list(range(front, size))    #@ begin
    for p in range(front, size):
        add(p, 1)                             #@ build
    out = []
    for book in wanted:
        above, c = 0, place[book]
        while c > 0:
            above += cells[c]                 #@ count
            c -= c & -c
        out.append(above)
        add(place[book], -1)                  #@ leave
        front -= 1                            #@ front
        place[book] = front                   #@ front
        add(front, 1)                         #@ front
    return out
`,
        js: `
function booksLifted(n, wanted) {
  const size = n + wanted.length, cells = new Int32Array(size + 1);
  const add = (place, by) => {
    for (let c = place + 1; c <= size; c += c & -c) cells[c] += by;
  };
  const before = (place) => {
    let count = 0;
    for (let c = place; c > 0; c -= c & -c) count += cells[c];   //@ count
    return count;
  };
  let front = wanted.length;                  //@ begin
  const place = Array.from({ length: n + 1 }, (_, book) => front + book - 1);   //@ begin
  for (let book = 1; book <= n; book++) add(place[book], 1);   //@ build
  return wanted.map((book) => {
    const above = before(place[book]);        //@ count
    add(place[book], -1);                     //@ leave
    front--;                                  //@ front
    place[book] = front;                      //@ front
    add(front, 1);                            //@ front
    return above;
  });
}
`,
        java: `
class Solution {
  static int[] booksLifted(int n, int[] wanted) {
    int front = wanted.length;                //@ begin
    int[] cells = new int[n + front + 1], place = new int[n + 1], out = new int[front];
    for (int book = 1; book <= n; book++) {
      place[book] = front + book - 1;         //@ begin
      add(cells, place[book], 1);             //@ build
    }
    for (int i = 0; i < wanted.length; i++) {
      int book = wanted[i];
      out[i] = before(cells, place[book]);    //@ count
      add(cells, place[book], -1);            //@ leave
      front--;                                //@ front
      place[book] = front;                    //@ front
      add(cells, front, 1);                   //@ front
    }
    return out;
  }

  private static void add(int[] cells, int place, int by) {
    for (int c = place + 1; c < cells.length; c += c & -c) cells[c] += by;
  }

  private static int before(int[] cells, int place) {
    int count = 0;
    for (int c = place; c > 0; c -= c & -c) count += cells[c];   //@ count
    return count;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

void add(vector<int>& cells, int place, int by) {
  for (int c = place + 1; c < (int)cells.size(); c += c & -c) cells[c] += by;
}

int before(const vector<int>& cells, int place) {
  int count = 0;
  for (int c = place; c > 0; c -= c & -c) count += cells[c];   //@ count
  return count;
}

vector<int> booksLifted(int n, const vector<int>& wanted) {
  int front = wanted.size();                  //@ begin
  vector<int> cells(n + front + 1), place(n + 1), out;
  for (int book = 1; book <= n; book++) {
    place[book] = front + book - 1;           //@ begin
    add(cells, place[book], 1);               //@ build
  }
  for (int book : wanted) {
    out.push_back(before(cells, place[book]));   //@ count
    add(cells, place[book], -1);              //@ leave
    front--;                                  //@ front
    place[book] = front;                      //@ front
    add(cells, front, 1);                     //@ front
  }
  return out;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Puts the book back where it was',
      js: `
function booksLifted(n, wanted) {
  return wanted.map((book) => book - 1);
}
`,
    },
    {
      name: 'Leaves the book at its old place as well',
      js: `
function booksLifted(n, wanted) {
  let front = wanted.length;
  const used = Array(n + front).fill(0).map((_, p) => (p >= front ? 1 : 0)), place = [0];
  for (let b = 1; b <= n; b++) place[b] = front + b - 1;
  return wanted.map((book) => {
    const above = used.slice(0, place[book]).reduce((a, b) => a + b, 0);
    place[book] = --front;
    used[front] = 1;
    return above;
  });
}
`,
    },
    {
      name: 'Swaps the book with the one on top',
      js: `
function booksLifted(n, wanted) {
  const pile = Array.from({ length: n }, (_, i) => i + 1);
  return wanted.map((book) => { const p = pile.indexOf(book); pile[p] = pile[0]; pile[0] = book; return p; });
}
`,
    },
  ],
  mistakes: [
    { title: 'Not clearing the old place', text: 'The book must be taken out of the count before it is entered in front. Otherwise it stands in the row twice, and for every book behind its old place it is counted twice.', wrong: 'Leaves the book at its old place as well', shows: { n: 3, wanted: [2, 3] } },
    { title: 'Swapping two books', text: 'If the wanted book changes places with the top one, that one lands far down. In a real pile all books that were lifted keep their order.', wrong: 'Swaps the book with the one on top', shows: { n: 3, wanted: [3, 1] } },
    { title: 'Subtracting two places', text: 'In the long row the distance to the front is not the number of books. There may be empty places in between, more of them each evening. That is why somebody has to count the taken ones, and the tree does it.' },
    { title: 'Forgetting that the pile changes', text: 'Only on the first evening does book b lie below b − 1 others. After that its number says nothing about its place.', wrong: 'Puts the book back where it was', shows: { n: 2, wanted: [2, 2] } },
    { title: 'Leaving too little room', text: 'Each evening uses up one free place, also if the book lies on top already. So there must be as many of them as evenings, not as many as books.' },
  ],
  questions: [
    { q: 'What if I do not know how many evenings there will be?', a: 'Begin with n free places. When they are used up, write the books into a new row without gaps and with n new free places. That costs n steps once in n evenings, so on average it hardly counts.' },
    { q: 'Why not put the free places at the end?', a: 'That works as well, if the top of the pile is on the right. Then each book goes to the next place behind all others, and you count what stands after it.' },
    { q: 'What has this to do with the times?', a: 'The place in the long row is the time turned round: the later a book was laid on top, the further in front it stands. The tree counts the later times without comparing each of them.' },
    { q: 'Where is this needed?', a: 'With a cache that throws out what was not used for the longest time. The number of books lifted tells how large the cache must be to still hold the item. Some methods that shorten texts use the same numbers.' },
    { q: 'What if a book is thrown away, or a new one comes?', a: 'Thrown away means taking it out and not putting it in again. A new one goes to the next free place in front, so it also needs one.' },
  ],
  related: ['build-a-fenwick-tree', 'cells-of-a-fenwick-tree-for-a-sum', 'the-k-th-number-still-in-the-row', 'how-many-scored-better'],
}
