const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const walkOf = (shelves) => range(0, shelves.length).sort((a, b) => shelves[a] - shelves[b] || a - b)
const answer = (shelves, pile) => { const books = Array(shelves.length).fill(null); walkOf(shelves).forEach((reader, i) => { books[reader] = pile[i] }); return books }
const column = (i, rows = [0, 1, 2]) => rows.map((r) => [r, i])

export default {
  rank: 29001,
  title: 'Sort the questions and find the way back',
  known: ['offline queries'],
  also: ['argsort', 'inverse permutation', 'restore the original order', 'answer queries in sorted order'],
  level: 'easy',
  sections: ['sorting'],
  parts: { 'offline-methods': 'small-steps-first' },
  tags: ['sorting', 'offline queries'],
  topics: ['sorting'],
  about: 'A helper has fetched the books shelf by shelf, but the readers wait in another order. Hand each book to the one who asked for it.',

  task: [
    'Readers stand in line at the counter of a library, numbered from 0. Reader `i` wants a book from shelf `shelves[i]`. A helper goes along the shelves once, from the smallest number to the largest, and lays what she takes out side by side: that is the list `pile`. If several readers named the same shelf, she fetched first for the one who stands further in front.',
    'Return a list with the book for each reader, in the order in which the readers stand in line. Nobody may be there at all, and then the list is empty.',
  ],
  call: {
    name: 'handOut',
    takes: {
      shelves: { type: 'int[]', label: 'Shelf each reader named', min: 1, max: 1000000000, least: 0, upTo: 200000, most: 7 },
      pile: { type: 'int[]', label: 'Books as they were fetched', min: 1, max: 1000000000, least: 0, upTo: 200000, most: 7 },
    },
    gives: 'int[]',
    valid: ({ shelves, pile }) => (shelves.length === pile.length ? undefined : 'There has to be one book for each reader.'),
  },
  examples: [
    { in: { shelves: [34, 7, 52, 7, 18], pile: [63, 29, 46, 81, 15] }, out: [81, 63, 15, 29, 46], why: 'The helper went to 7, 7, 18, 34 and 52. So 63 and 29 are for readers 1 and 3, who both named shelf 7, 46 is for reader 4, 81 for reader 0 and 15 for reader 2.' },
    { in: { shelves: [3, 12], pile: [40, 50] }, out: [40, 50], why: 'The readers happen to stand in the order of the shelves, so the books stay as they lie.' },
  ],
  limits: [
    { is: '0 to 200,000 readers', so: 'Comparing each reader with all the others takes 40 billion comparisons.' },
    { is: 'Shelves and books with numbers from 1 to 1,000,000,000', so: 'They fit into 32 bits, but a list with one place for each shelf would be far too long.' },
  ],
  hints: [
    'For whom did the helper fetch the first book? You can see it in `shelves`, if you remember where the smallest number stood.',
    'Sort the readers by their shelf, not the shelves alone. What do you have to carry along with each shelf?',
    'Sort the numbers of the readers, 0, 1, 2 and so on, by the shelf each of them named. The first number in that order is the owner of the first book. At which place of the answer does this book belong?',
  ],
  asks: {
    views: { shelves: { type: 'row', label: 'shelves: reader 0, 1, 2 …' }, pile: { type: 'row', index: false, label: 'pile: as they were fetched' } },
    *steps({ shelves, pile }) {
      const draw = (say, top = {}, low = {}) => ({ say, shelves: { cells: shelves, tone: top }, pile: { cells: pile, tone: low } })
      yield draw('Five readers wait. Reader 0 wants a book from shelf 34, reader 1 one from shelf 7.')
      yield draw('The helper begins at the smallest shelf, 7. Two readers named it.', { now: [1, 3] }, { now: [0, 1] })
      yield draw('Reader 1 stands in front of reader 3. So the first book, 63, is for reader 1.', { good: [1], pair: [3] }, { good: [0], pair: [1] })
      yield draw('63 lies in front, but reader 0 did not ask for it. The books lie in the order of the shelves.', { bad: [0] }, { bad: [0] })
      yield draw('Wanted are the books in the order of the line: 81, 63, 15, 29, 46.')
    },
  },
  hidden: [
    { name: 'Nobody waits', in: { shelves: [], pile: [] }, breaks: 'Code that looks at the first reader or the first book before it asks whether there is one.' },
    { name: 'A single reader', in: { shelves: [1000000000], pile: [1000000000] }, breaks: 'A list with one place for each shelf number. For one reader it would need a billion places.' },
    { name: 'Three in a ring', in: { shelves: [20, 30, 10], pile: [5, 6, 7] }, breaks: 'Mixing up “whose book is this” and “which book is mine”. With two readers who change places both are the same, with three in a ring they are not.', catches: ['Uses the order the wrong way round'] },
    { name: 'All from one shelf', in: { shelves: [8, 8, 8, 8], pile: [4, 2, 9, 2] }, breaks: 'Looking each shelf up by its number. All four get the same book then, although four were fetched.', catches: ['Gives all readers of a shelf the same book'] },
    { name: 'Same shelf, far apart', in: { shelves: [6, 1, 9, 6], pile: [11, 12, 13, 14] }, breaks: 'A sorting that turns equal shelves round. Reader 0 was served before reader 3.', catches: ['Serves equal shelves from behind', 'Gives all readers of a shelf the same book'] },
    { name: 'One, two and three digits', in: { shelves: [100, 9, 20], pile: [1, 2, 3] }, breaks: 'Comparing numbers as texts. Then 100 comes before 20, and 9 comes last of all.', catches: ['Sorts the shelves as texts'] },
    { name: 'The last one is served first', in: { shelves: [5, 4, 3, 2], pile: [21, 22, 23, 24] }, breaks: 'Giving out the pile as it lies. Here the whole line stands the other way round.', catches: ['Hands out the pile as it lies'] },
    { name: 'Largest size, the line backwards', size: 200000, make: (r, n) => ({ shelves: range(0, n).map((i) => 3 * (n - i)), pile: range(1, n + 1) }), want: ({ pile }) => [...pile].reverse(), breaks: 'Counting for each reader how many are served before. That is 40 billion comparisons.', catches: ['count-who-is-served-before', 'Hands out the pile as it lies'] },
    { name: 'Largest size, all from one shelf', size: 200000, make: (r, n) => ({ shelves: Array(n).fill(77), pile: r.ints(n, 1, 1000000000) }), want: ({ pile }) => pile, breaks: 'A sorting that does not keep the order of equal shelves. In a small list it often happens to keep it, in a large one it does not.', catches: ['Serves equal shelves from behind', 'Gives all readers of a shelf the same book', 'count-who-is-served-before'] },
    { name: 'Largest size, by chance', size: 200000, make: (r, n) => { const shelves = r.shuffle(range(0, n).map((i) => 1 + 4999 * i)); return { shelves, pile: [...shelves].sort((a, b) => a - b) } }, want: ({ shelves }) => shelves, breaks: 'Searching the whole pile again for each reader. Every book bears the number of its shelf here, so a wrong one would show at once.', catches: ['count-who-is-served-before', 'Uses the order the wrong way round', 'Sorts the shelves as texts'] },
  ],
  random: (r, n = r.int(0, 7)) => ({ shelves: r.ints(n, 1, n > 7 ? 1000000000 : r.pick([4, 12])), pile: n > 7 ? r.ints(n, 1, 1000000000) : r.shuffle(range(1, 10)).slice(0, n) }),
  worst: (n) => ({ shelves: range(0, n).map((i) => (i * 7919) % 100003 + 1), pile: range(1, n + 1) }),

  approaches: [
    {
      id: 'count-who-is-served-before',
      name: 'Count for each reader who is served before',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each of the n readers is compared with all n. For 200,000 readers that makes 40 billion comparisons. Besides the answer no memory is needed.',
      idea: [
        'Take one reader and ask: how many books did the helper take out before mine? She went first to everybody with a smaller shelf, and for the same shelf to those further in front.',
        'If that were three books, mine is the fourth of the pile. Counted from 0 it lies at place 3, so the count is the place.',
      ],
      right: 'The helper follows one fixed order: smaller shelf first, and for equal shelves the front of the line first. The count takes in exactly those who come before the reader in this order, each of them once. So that many books lie in front of his own.',
      use: 'For a few thousand questions, or to check the quick way.',
      views: { shelves: { type: 'row', label: 'shelves' }, pile: { type: 'row', label: 'pile' }, books: { type: 'row', label: 'books for reader 0, 1, 2 …' } },
      *steps({ shelves, pile }) {
        const n = shelves.length, books = Array(n).fill(null)
        yield { at: 'begin', say: n ? 'Nobody has a book yet. Begin with reader 0.' : 'Nobody waits, so there is nothing to hand out.', vars: {}, shelves: { cells: shelves }, pile: { cells: pile }, books: { cells: [...books] } }
        for (let reader = 0; reader < n; reader++) {
          const first = range(0, n).filter((other) => shelves[other] < shelves[reader] || (shelves[other] === shelves[reader] && other < reader)), before = first.length
          books[reader] = pile[before]
          yield { at: ['count', 'take'], say: `Reader ${reader}, shelf ${shelves[reader]}: ${before === 0 ? 'nobody is' : before === 1 ? 'one reader is' : `${before} readers are`} served before. So the book at place ${before} is the right one, ${pile[before]}.`, vars: { reader, before }, shelves: { cells: shelves, tone: { now: [reader], pair: first } }, pile: { cells: pile, tone: { good: [before], pair: range(0, before) } }, books: { cells: [...books], tone: { good: [reader] } } }
        }
        yield { at: 'end', say: n ? 'Everybody has a book, and the list is in the order of the line.' : 'Return the empty list.', vars: {}, shelves: { cells: shelves }, pile: { cells: pile }, books: { cells: [...books] } }
        return books
      },
      code: {
        python: `
def hand_out(shelves, pile):
    books = []                                         #@ begin
    for reader, shelf in enumerate(shelves):
        before = 0                                     #@ count
        for other, place in enumerate(shelves):        #@ count
            if place < shelf or (place == shelf and other < reader):
                before += 1
        books.append(pile[before])                     #@ take
    return books                                       #@ end
`,
        js: `
function handOut(shelves, pile) {
  const books = [];                                    //@ begin
  for (let reader = 0; reader < shelves.length; reader++) {
    const shelf = shelves[reader];                     //@ count
    let before = 0;                                    //@ count
    for (let other = 0; other < shelves.length; other++) {
      if (shelves[other] < shelf || (shelves[other] === shelf && other < reader)) before++;  //@ count
    }
    books.push(pile[before]);                          //@ take
  }
  return books;                                        //@ end
}
`,
        java: `
class Solution {
  static int[] handOut(int[] shelves, int[] pile) {
    int n = shelves.length;
    int[] books = new int[n];                            //@ begin
    for (int reader = 0; reader < n; reader++) {
      int shelf = shelves[reader], before = 0;           //@ count
      for (int other = 0; other < n; other++) {
        if (shelves[other] < shelf || (shelves[other] == shelf && other < reader)) before++;  //@ count
      }
      books[reader] = pile[before];                      //@ take
    }
    return books;                                        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> handOut(const vector<int>& shelves, const vector<int>& pile) {
  const int n = shelves.size();
  vector<int> books(n);                                //@ begin
  for (int reader = 0; reader < n; reader++) {
    int shelf = shelves[reader], before = 0;           //@ count
    for (int other = 0; other < n; other++) {
      if (shelves[other] < shelf || (shelves[other] == shelf && other < reader)) before++;  //@ count
    }
    books[reader] = pile[before];                      //@ take
  }
  return books;                                        //@ end
}
`,
      },
    },
    {
      id: 'sort-the-numbers',
      name: 'Sort the numbers of the readers',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Sorting takes about n · log n comparisons, some 3.5 million for 200,000 readers. Handing out the books is one walk over the pile.',
      idea: [
        'Whoever sorts only the shelves forgets who named them. So let each reader keep his number: sort 0, 1, 2 and so on, and compare two numbers by the shelves that belong to them. This list, `order`, tells for whom the helper fetched each book.',
        'The way back costs no second sorting. `order[i]` is the owner of book `i` of the pile, so the book goes to place `order[i]` of the answer.',
      ],
      right: 'The numbers are sorted by the same rule by which the helper walked, and equal shelves keep the order of the line. So book i and number i belong together. Every number occurs once in the order, which means that each place of the answer is filled once, with the book of the reader who stands there.',
      use: 'Whenever work is better done in another order than the one in which it came in. Sort the numbers, do the work, write the results back by these numbers.',
      views: { cards: { type: 'grid', look: 'table', label: 'one column for each reader' }, books: { type: 'row', label: 'books for reader 0, 1, 2 …' } },
      *steps({ shelves, pile }) {
        const n = shelves.length, books = Array(n).fill(null), order = walkOf(shelves), left = ['reader', 'shelf', 'book']
        const cards = (list, found, tone = {}) => ({ rows: [list, list.map((reader) => shelves[reader]), found], left, tone })
        const none = Array(n).fill(null)
        if (!n) {
          yield { at: 'sort', say: 'Nobody waits, so there is nothing to sort and nothing to hand out.', vars: {}, cards: cards([], []), books: { cells: [] } }
          yield { at: 'end', say: 'Return the empty list.', vars: {}, cards: cards([], []), books: { cells: [] } }
          return books
        }
        yield { at: [], say: 'Write the number of each reader above the shelf he named. From now on the two stay together.', vars: {}, cards: cards(range(0, n), none, { now: range(0, n).map((i) => [0, i]) }), books: { cells: [...books] } }
        yield { at: 'sort', say: 'Sort the columns by shelf. The numbers on top move along, and equal shelves keep their order.', vars: {}, cards: cards(order, none, { pair: range(0, n).map((i) => [1, i]) }) }
        yield { at: 'sort', say: 'That is the way of the helper. So the pile fits below it, book by book.', vars: {}, cards: cards(order, pile, { now: range(0, n).map((i) => [2, i]) }), books: { cells: [...books] } }
        for (let i = 0; i < n; i++) {
          const reader = order[i]
          books[reader] = pile[i]
          yield { at: 'give', say: `Book ${pile[i]} stands below the number ${reader}. It goes to place ${reader} of the answer.`, vars: { i, reader }, cards: cards(order, pile, { good: column(i), gone: range(0, i).flatMap((k) => column(k)) }), books: { cells: [...books], tone: { good: [reader] } } }
        }
        yield { at: 'end', say: 'All places are filled. The numbers have led every book back into the line.', vars: {}, cards: cards(order, pile), books: { cells: [...books] } }
        return books
      },
      code: {
        python: `
def hand_out(shelves, pile):
    readers = range(len(shelves))                                  #@ sort
    order = sorted(readers, key=lambda reader: shelves[reader])    #@ sort
    books = [0] * len(shelves)
    for i, reader in enumerate(order):                             #@ give
        books[reader] = pile[i]                                    #@ give
    return books                                                   #@ end
`,
        js: `
function handOut(shelves, pile) {
  const order = shelves.map((_, reader) => reader);    //@ sort
  order.sort((a, b) => shelves[a] - shelves[b]);       //@ sort
  const books = new Array(shelves.length).fill(0);
  for (let i = 0; i < order.length; i++) {
    const reader = order[i];                           //@ give
    books[reader] = pile[i];                           //@ give
  }
  return books;                                        //@ end
}
`,
        java: `
import java.util.Arrays;
import java.util.Comparator;

class Solution {
  static int[] handOut(int[] shelves, int[] pile) {
    Integer[] order = new Integer[shelves.length];
    Arrays.setAll(order, reader -> reader);                                     //@ sort
    Arrays.sort(order, Comparator.comparingInt(reader -> shelves[reader]));     //@ sort
    int[] books = new int[shelves.length];
    for (int i = 0; i < order.length; i++) {
      int reader = order[i];                                                    //@ give
      books[reader] = pile[i];                                                  //@ give
    }
    return books;                                                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> handOut(const vector<int>& shelves, const vector<int>& pile) {
  vector<int> order(shelves.size()), books(shelves.size());
  iota(order.begin(), order.end(), 0);                         //@ sort
  stable_sort(order.begin(), order.end(),                      //@ sort
              [&](int a, int b) { return shelves[a] < shelves[b]; });
  for (size_t i = 0; i < order.size(); i++) {
    int reader = order[i];                                     //@ give
    books[reader] = pile[i];                                   //@ give
  }
  return books;                                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Uses the order the wrong way round',
      js: `
function handOut(shelves, pile) {
  const order = shelves.map((_, reader) => reader);
  order.sort((a, b) => shelves[a] - shelves[b]);
  return order.map((reader) => pile[reader]);
}
`,
    },
    {
      name: 'Hands out the pile as it lies',
      js: `
function handOut(shelves, pile) {
  return [...pile];
}
`,
    },
    {
      name: 'Gives all readers of a shelf the same book',
      js: `
function handOut(shelves, pile) {
  const place = new Map();
  [...shelves].sort((a, b) => a - b).forEach((shelf, i) => place.set(shelf, i));
  return shelves.map((shelf) => pile[place.get(shelf)]);
}
`,
    },
    {
      name: 'Serves equal shelves from behind',
      js: `
function handOut(shelves, pile) {
  const order = shelves.map((_, reader) => reader);
  order.sort((a, b) => shelves[a] - shelves[b] || b - a);
  const books = [];
  order.forEach((reader, i) => { books[reader] = pile[i]; });
  return books;
}
`,
    },
    {
      name: 'Sorts the shelves as texts',
      js: `
function handOut(shelves, pile) {
  const pairs = shelves.map((shelf, reader) => [shelf, reader]).sort();
  const books = [];
  pairs.forEach(([, reader], i) => { books[reader] = pile[i]; });
  return books;
}
`,
    },
  ],
  mistakes: [
    { title: 'Reading instead of writing', text: '`books[i] = pile[order[i]]` looks almost the same, but it asks where a book lies and gets the number of a reader. The number is the place to write to: `books[order[i]] = pile[i]`.', wrong: 'Uses the order the wrong way round', shows: { shelves: [20, 30, 10], pile: [5, 6, 7] } },
    { title: 'Testing with two that change places', text: 'If two readers only swap, reading and writing give the same list, and the mistake above stays hidden. Three in a ring are the smallest case in which it shows.' },
    { title: 'Searching the shelf in the sorted list', text: 'A search by shelf number always ends at the same place for equal shelves, so some books are given out twice and others never. Numbers of readers are all different, shelves are not.', wrong: 'Gives all readers of a shelf the same book', shows: { shelves: [8, 8], pile: [4, 2] } },
    { title: 'Sorting pairs without a rule', text: 'In JavaScript `sort()` without a rule turns everything into texts, and the text 10 comes before the text 9. Give the comparison yourself.', wrong: 'Sorts the shelves as texts', shows: { shelves: [10, 9], pile: [1, 2] } },
  ],
  questions: [
    { q: 'What is this good for outside of a library?', a: 'Many questions become quick to answer in sorted order: one walk serves all budgets, or all limits, from small to large. The asker wants the answers in his own order, and the sorted numbers bring them back there.' },
    { q: 'What does stable sorting mean, and do I need it?', a: 'A stable sort leaves equal entries in the order in which they came. Python, JavaScript and the Java sort for objects do that, `std::sort` in C++ does not. Without it, compare the numbers of the readers as well when the shelves are equal.' },
    { q: 'Could I sort a second time to get back?', a: 'Yes: put the reader’s number next to each book and sort by these numbers. It is right, but the numbers are exactly 0 to n − 1, so each one names its place already and a plain write does the same.' },
    { q: 'How do I find out at which place each reader was served?', a: 'Write the place instead of the book: `place[order[i]] = i`. This list is the inverse of the order, and the answer is `pile[place[reader]]` for each reader.' },
  ],
  related: ['best-thing-for-each-budget', 'replace-numbers-by-their-rank', 'how-many-are-smaller-many-questions'],
}
