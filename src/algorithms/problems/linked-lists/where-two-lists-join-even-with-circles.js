const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const on = (i) => (i === -1 ? null : i)
/** The books of one friend, each once, and the place in this way where the circle begins (or -1). */
function wayOf(next, start) {
  const way = [], place = new Map()
  let at = start
  for (; at !== -1 && !place.has(at); at = next[at]) { place.set(at, way.length); way.push(at) }
  return { way, ring: at === -1 ? -1 : place.get(at) }
}

/** Where each book is drawn: circles as rings, the ways into them as lines from the left. */
function shelf(next, first, second) {
  const a = wayOf(next, first), b = wayOf(next, second), pos = []
  const circle = (ring, x, y, turn = 0) => {
    const R = ring.length < 2 ? 0 : 0.5 / Math.sin(Math.PI / ring.length)
    ring.forEach((book, k) => { const w = Math.PI * (1 + (2 * k) / ring.length) + turn; pos[book] = [x + R + R * Math.cos(w), y + R * Math.sin(w)] })
    return R
  }
  const line = (books, x, y) => books.forEach((book, k) => { pos[book] = [x - books.length + k, y] })
  const ringA = a.ring < 0 ? [] : a.way.slice(a.ring), ringB = b.ring < 0 ? [] : b.way.slice(b.ring)
  const tailA = a.ring < 0 ? a.way : a.way.slice(0, a.ring), tailB = b.ring < 0 ? b.way : b.way.slice(0, b.ring)
  const meets = tailA.find((book) => tailB.includes(book))
  let low = 1
  if (meets !== undefined || (ringA.length && ringA[0] === ringB[0])) {
    const cut = meets === undefined ? tailA.length : tailA.indexOf(meets), both = tailA.slice(cut)
    low = Math.max(1, circle(ringA, 0, 0))
    line(both, 0, 0)
    line(tailA.slice(0, cut), -both.length, both.length || tailB.length ? -0.8 : 0)
    line(tailB.slice(0, tailB.length - both.length), -both.length, both.length || cut ? 0.8 : 0)
  } else if (ringA.includes(ringB[0])) {
    const R = circle(ringA, 0, 0), [x, y] = pos[ringB[0]], far = Math.hypot(x - R, y) || 1
    line(tailA, 0, 0)
    tailB.forEach((book, k) => { const out = tailB.length - k; pos[book] = [x + ((x - R) / far) * out, y + (y / far) * out] })
    low = Math.max(R, ...tailB.map((book) => pos[book][1]))
  } else {
    const R = circle(ringA, 0, 0)
    line(tailA, 0, 0)
    const y = R + 1 + (ringB.length < 2 ? 0 : 0.5 / Math.sin(Math.PI / ringB.length))
    low = y + circle(ringB, 0, y)
    line(tailB, 0, y)
  }
  const left = Math.min(...pos.filter(Boolean).map((p) => p[0]))
  range(0, next.length).filter((book) => !pos[book]).forEach((book, k) => { pos[book] = [left + k, low + 1] })
  return { nodes: range(0, next.length), edges: next.flatMap((to, i) => (to === -1 ? [] : [[i, to]])), pos }
}
/**
 * `own` and `other` books before the ways meet, `both` after that, then a circle of `ring` books (0: none).
 * `shift`: the second way comes into the circle so many books later. `apart`: it has a circle of its own.
 */
function notes(r, n, { own, other, both = 0, ring = 0, shift = 0, apart = 0 }) {
  const names = r.shuffle(range(0, n)), next = Array(n).fill(-1)
  const swap = (i, book) => { const j = names.indexOf(book); [names[i], names[j]] = [names[j], names[i]] }
  if (own && other) { swap(0, n - 1); swap(own, 0) }
  let used = 0
  const take = (count) => names.slice(used, (used += count))
  const [a, b, s, c, d] = [take(own), take(other), take(both), take(ring), take(apart)]
  const string = (...parts) => { const way = parts.flat(); way.forEach((book, i) => { if (i + 1 < way.length) next[book] = way[i + 1] }); return way[0] }
  const first = string(a, s, c)
  const second = apart ? string(b, d) : shift ? string(b, c.slice(shift % ring, (shift % ring) + 1)) : string(b, s, c.slice(0, 1))
  if (ring) next[c[ring - 1]] = c[0]
  if (apart) next[d[apart - 1]] = d[0]
  for (const book of names.slice(used)) next[book] = r.chance(0.3) ? -1 : r.int(0, n - 1)
  return { next, first, second }
}
const swapped = ({ next, first, second }) => ({ next, first: second, second: first })
const BOOKS = { type: 'graph', directed: true, label: 'which book leads to which' }

/** Right answers and wrong ones share these two walks. */
const HELP = `
  const way = (book) => { const seen = new Set(); while (book !== -1 && !seen.has(book)) { seen.add(book); book = next[book]; } return [seen, book]; };
  const [mine, one] = way(first), [yours, two] = way(second);
`

export default {
  rank: 9025,
  title: 'Where two lists join, even with circles',
  known: ["Floyd's cycle finding"],
  also: ['intersection of two linked lists with cycles', 'do two lists overlap, lists may have cycles', 'first common node with loops'],
  level: 'medium',
  sections: ['two-pointers'],
  parts: { 'linked-lists': 'two-lists', 'two-pointers': 'two-walkers' },
  tags: ['linked list', 'cycle finding', 'fast and slow pointers', 'hash set'],
  topics: ['linked-lists', 'hash-tables'],
  about: 'Two linked lists may share nodes, and each of them may run into a circle. Find the first node of the first list that the second one has too.',

  task: [
    'In an old library a note in each book says which one to read next. The books are numbered from 0: after book `i` comes book `next[i]`, and -1 means that there is no note. One friend begins with book `first`, the other one with book `second`, and both follow the notes.',
    'Return the first book on the way of the first friend that the second friend reads too, or -1 if there is none. When each of them reads it does not matter.',
    'The notes may lead in a circle. Then a way never ends, and the two can come into the same circle at different books.',
  ],
  call: {
    name: 'sharedBook',
    takes: {
      next: { type: 'int[]', label: 'Next book for each book', min: -1, max: 99999, least: 1, upTo: 100000, most: 8 },
      first: { type: 'int', label: 'The first friend begins with', min: 0, max: 99999 },
      second: { type: 'int', label: 'The second friend begins with', min: 0, max: 99999 },
    },
    gives: 'int',
    valid: ({ next, first, second }) => (next.some((x) => x >= next.length) || first >= next.length || second >= next.length ? `There are only books 0 to ${next.length - 1}.` : undefined),
  },
  examples: [
    { in: { next: [3, 6, 5, 7, 3, 0, 2, 5], first: 6, second: 4 }, out: 5, why: 'The first friend reads 6, 2 and then 5, 0, 3, 7 again and again. The second one reads 4 and then 3, 7, 5, 0 again and again. On the first way, 5 is the first shared book.' },
    { in: { next: [4, -1, 5, 2, 2, 6, 5], first: 0, second: 3 }, out: 2, why: 'The ways 0, 4, 2, 5, 6 and 3, 2, 5, 6 have already met at book 2, before the circle of 5 and 6 begins.' },
    { in: { next: [1, 0, 3, -1], first: 1, second: 2 }, out: -1, why: 'The first friend goes round over 1 and 0. The second one reads 2 and 3 and is done.' },
  ],
  limits: [
    { is: '1 to 100,000 books', so: 'For each book of one way a walk along the other can be billions of steps.' },
    { is: 'Each way may end or run in a circle', so: 'A loop that waits for a -1 may run forever, and a way in a circle has no last book to compare.', met: ({ next }) => next.every((x) => x !== -1) },
  ],
  hints: [
    'How do you notice, while you follow one friend, that nothing new will come any more?',
    'With a mark in every book that the second friend reads it is short. Now try it without marks: can a way with a circle and a way without one ever share a book?',
    'If both ways run into a circle, find the book at which each of them enters it. What does it mean if that is the same book, and how do you find out whether two different ones belong to the same circle?',
  ],
  asks: {
    views: { books: BOOKS },
    *steps({ next, first, second }) {
      const look = shelf(next, first, second)
      const draw = (say, tone = {}) => ({ say, books: { ...look, tone } })
      yield draw('Eight books. An arrow leads from each one to the book that its note names.')
      yield draw('The first friend begins with 6, goes on with 2, and then reads 5, 0, 3, 7 again and again.', { now: [6, 2, 5, 0, 3, 7] })
      yield draw('The second friend begins with 4. The next book is 3, and with it the same circle begins for this friend.', { pair: [4, 3, 7, 5, 0] })
      yield draw('Books 6 and 2 are only on the first way.', { now: [6, 2], pair: [4, 3, 7, 5, 0] })
      yield draw('Book 5 comes next on the first way, and the second friend reads it too, only later. Return 5.', { kept: [6, 2], good: [5] })
    },
  },
  hidden: [
    { name: 'One book, no note', in: { next: [-1], first: 0, second: 0 }, breaks: 'Following a note before looking at the first book. Both begin with the same one.' },
    { name: 'One book that names itself', in: { next: [0], first: 0, second: 0 }, breaks: 'Waiting for the end. The smallest circle is a single book.', catches: ['Gives up when there is a circle'] },
    { name: 'Two circles apart', in: { next: [2, 3, 4, 5, 2, 3], first: 0, second: 1 }, breaks: 'Taking two circles for one. Both ways run in a circle, but they share no book.', catches: ['Takes two circles for one'] },
    { name: 'Two books that name themselves', in: { next: [0, 1], first: 1, second: 0 }, breaks: 'Taking two circles for one, here the smallest two there can be.', catches: ['Takes two circles for one'] },
    { name: 'The first one begins in the circle', in: { next: [1, 2, 3, 0, 5, 3], first: 1, second: 4 }, breaks: 'Looking from the side of the second friend. Book 1 itself is on both ways.', catches: ['Looks from the second friend', 'Compares only the entrances', 'Gives up when there is a circle'] },
    { name: 'The second one begins in the circle', in: { next: [1, 2, 3, 4, 2, -1], first: 0, second: 4 }, breaks: 'Comparing only the entrances. The circle is entered at 2 by one of them and at 4 by the other.', catches: ['Looks from the second friend', 'Compares only the entrances'] },
    { name: 'Long and short, no circle', in: { next: [3, 4, 1, 5, -1, 6, 1, 1], first: 0, second: 7 }, breaks: 'Walking side by side. One of them has four books before they join, the other one only one.', catches: ['Walks side by side'] },
    { name: 'They meet just before the circle', in: { next: [2, 2, 3, 4, 5, 3], first: 0, second: 1 }, breaks: 'Returning the entrance of the circle. The ways have joined one book earlier, at 2.', catches: ['Returns the entrance of the circle', 'Gives up when there is a circle'] },
    { name: 'The first one begins on the second way', in: { next: [2, 0, 3, -1], first: 2, second: 1 }, breaks: 'Skipping the first book. It is the answer, because the second friend comes to it later.', catches: ['Walks side by side'] },
    { name: 'Two thousand books by chance', size: 2000, make: (r, n) => ({ next: r.ints(n, 0, n - 1), first: r.int(0, n - 1), second: r.int(0, n - 1) }), breaks: 'Code that fits only tidy drawings. Here every book names any other one.' },
    { name: 'Largest size, nothing shared', size: 100000, make: 'worst', breaks: 'Walking the whole second way for each book of the first. That is 2.5 billion steps for 50,000 books on each way.', catches: ['each-book-on-the-other-way'] },
    { name: 'Largest size, two entrances', size: 100000, make: (r, n) => { const k = Math.floor(n / 5); return notes(r, n, { own: k, other: k, ring: n - 2 * k, shift: (n - 2 * k) >> 1 }) }, breaks: 'A circle of 60,000 books that the two enter half a circle apart.', catches: ['each-book-on-the-other-way', 'Looks from the second friend', 'Compares only the entrances', 'Gives up when there is a circle'] },
    { name: 'Largest size, long before the circle', size: 100000, make: (r, n) => swapped(notes(r, n, { own: 1, other: Math.floor(n / 2), both: Math.floor(n / 5), ring: Math.floor(n / 5) })), breaks: 'Returning the entrance, or walking side by side: one friend reads 50,000 books before they join, the other one reads 1.', catches: ['each-book-on-the-other-way', 'Returns the entrance of the circle', 'Walks side by side', 'Gives up when there is a circle'] },
    { name: 'Largest size, two circles', size: 100000, make: (r, n) => { const k = Math.floor(n / 4); return notes(r, n, { own: k, other: k, ring: k, apart: k }) }, breaks: 'Two circles of 25,000 books each, and a way of the same length into both.', catches: ['each-book-on-the-other-way', 'Takes two circles for one'] },
  ],
  random(r, n = r.int(3, 8)) {
    if (r.chance(0.35)) return { next: r.ints(n, r.chance(0.5) ? -1 : 0, n - 1), first: r.int(0, n - 1), second: r.int(0, n - 1) }
    const own = r.int(0, n >> 2), other = r.int(own ? 0 : 1, n >> 1), rest = n - own - other
    const ring = r.chance(0.75) ? r.int(1, rest) : 0
    if (ring > 1 && r.chance(0.5)) return notes(r, n, { own, other, ring, shift: r.int(1, ring - 1) })
    if (ring && ring < rest && r.chance(0.3)) return notes(r, n, { own, other, ring, apart: r.int(1, rest - ring) })
    return notes(r, n, { own, other, ring, both: ring < rest ? r.int(ring ? 0 : 1, rest - ring) : 0 })
  },
  worst: (n) => ({ next: range(0, n).map((i) => (i === (n >> 1) - 1 || i === n - 1 ? -1 : i + 1)), first: 0, second: n >> 1 }),


  approaches: [
    {
      id: 'each-book-on-the-other-way',
      name: 'Look for each book on the other way',
      time: 'O(n²)', space: 'O(1)',
      cost: 'For n books. Each book of the first way is looked for with up to n steps along the second one.',
      idea: [
        'Take the books of the first way one after the other. For each of them follow the second friend from the start and look whether it turns up. The first one that does is the answer.',
        'Circles need only a limit. A way with n books can show nothing new after n of them, so stop each walk there.',
      ],
      right: 'There are only n books. Within n books a way has either ended or come to one it has read before, and from then on it repeats. So the limited walk sees every book of the second way. And because the first way is taken in its own order, the first hit is the earliest.',
      use: 'To check a faster answer. It stores nothing and is almost impossible to get wrong.',
      views: { books: BOOKS },
      *steps({ next, first, second }) {
        const look = shelf(next, first, second), n = next.length, done = []
        const draw = (at, say, vars, tone = {}) => ({ at, say, vars, books: { ...look, at: { a: on(vars.a) }, tone } })
        let a = first
        yield draw('begin', `Is book ${a}, the first of the first way, on the second way too?`, { a }, { now: [a] })
        for (let i = 0; i < n && a !== -1; i++) {
          const seen = []
          let b = second
          for (let j = 0; j < n && b !== -1 && b !== a; j++) { seen.push(b); b = next[b] }
          if (a === b) {
            yield draw(['take', ...(seen.length ? ['walk'] : []), 'found'], `Look for ${a}: ${[...seen, b].join(', ')}. There it is, so ${a} is the first shared book.`, { a }, { kept: done, pair: seen, good: [a] })
            return a
          }
          const books = [...new Set(seen)]
          yield draw(['take', 'walk'], `Look for ${a}: ${books.join(', ')}${b === -1 ? ' and then no note' : ', and from there on it repeats'}. Book ${a} is not on the second way.`, { a }, { kept: done, now: [a], pair: books })
          done.push(a)
          a = next[a]
          if (a !== -1 && i + 1 < n) yield draw('pass', `The first friend goes on to book ${a}.`, { a }, { kept: done, now: [a] })
        }
        yield draw('none', 'No book of the first way is on the second one. The answer is -1.', { a }, { bad: done })
        return -1
      },
      code: {
        python: `
def shared_book(next, first, second):
    n = len(next)
    a = first                      #@ begin
    for _ in range(n):
        if a == -1:
            break
        b = second                 #@ take
        for _ in range(n):
            if b == -1:
                break
            if a == b:
                return a           #@ found
            b = next[b]            #@ walk
        a = next[a]                #@ pass
    return -1                      #@ none
`,
        js: `
function sharedBook(next, first, second) {
  const n = next.length;
  let a = first;                   //@ begin
  for (let i = 0; i < n && a !== -1; i++) {
    let b = second;                //@ take
    for (let j = 0; j < n && b !== -1; j++) {
      if (a === b) return a;       //@ found
      b = next[b];                 //@ walk
    }
    a = next[a];                   //@ pass
  }
  return -1;                       //@ none
}
`,
        java: `
class Solution {
  static int sharedBook(int[] next, int first, int second) {
    int n = next.length;
    int a = first;                 //@ begin
    for (int i = 0; i < n && a != -1; i++) {
      int b = second;              //@ take
      for (int j = 0; j < n && b != -1; j++) {
        if (a == b) return a;      //@ found
        b = next[b];               //@ walk
      }
      a = next[a];                 //@ pass
    }
    return -1;                     //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int sharedBook(vector<int>& next, int first, int second) {
  int n = next.size();
  int a = first;                   //@ begin
  for (int i = 0; i < n && a != -1; i++) {
    int b = second;                //@ take
    for (int j = 0; j < n && b != -1; j++) {
      if (a == b) return a;        //@ found
      b = next[b];                 //@ walk
    }
    a = next[a];                   //@ pass
  }
  return -1;                       //@ none
}
`,
      },
    },
    {
      id: 'a-mark-in-each-book',
      name: 'A mark in each book',
      time: 'O(n)', space: 'O(n)',
      cost: 'For n books. Each friend reads every book at most once before the walk stops.',
      idea: [
        'Follow the second friend and put a 2 into every book. Stop at the end, or at a book that has a mark already, because there the circle closes.',
        'Then follow the first friend and put in a 1. The first book with a 2 is the answer. If the way ends, or comes to a 1, nothing shared can come any more.',
      ],
      right: 'After the first walk the books with a 2 are exactly those of the second way: each of them was visited, and no other one. The second walk goes through the first way in its own order and stops at the first 2. If it stops at a 1, a circle is complete in which no book had a 2.',
      use: 'The normal answer as long as a few bytes for each book do not hurt. It needs no cases at all.',
      views: { books: BOOKS, marks: { type: 'map', label: 'book and its mark' } },
      *steps({ next, first, second }) {
        const look = shelf(next, first, second), mark = new Map()
        const draw = (at, say, book, tone = {}) => ({
          at, say, vars: { book }, marks: { pairs: [...mark], tone: { now: mark.has(book) ? [book] : [] } },
          books: { ...look, at: { book: on(book) }, tone: { pair: [...mark].filter(([b, m]) => m === 2 && b !== tone.good?.[0]).map(([b]) => b), kept: [...mark].filter(([, m]) => m === 1).map(([b]) => b), ...tone } },
        })
        let book = second
        yield draw('begin', `No book has a mark. Begin with the second friend at book ${book}.`, book)
        while (book !== -1 && !mark.has(book)) {
          mark.set(book, 2)
          const was = book
          book = next[book]
          yield draw('mark', `Put a 2 into book ${was}. ${book === -1 ? 'It has no note, so this way is complete.' : mark.has(book) ? `Its note leads to ${book}, which has a mark. The circle is closed.` : `Its note leads to ${book}.`}`, book)
        }
        book = first
        yield draw('turn', `Now the first friend, who begins with book ${book}.`, book)
        while (book !== -1 && !mark.has(book)) {
          mark.set(book, 1)
          const was = book
          book = next[book]
          yield draw('look', `Book ${was} had no mark, so it gets a 1. ${book === -1 ? 'It has no note.' : `Go on to ${book}.`}`, book)
        }
        if (book !== -1 && mark.get(book) === 2) {
          yield draw('found', `Book ${book} has a 2. The second friend reads it as well, and it is the first one of this kind.`, book, { good: [book] })
          return book
        }
        yield draw('none', `${book === -1 ? 'The first way is at its end' : `Book ${book} has a 1, so the first friend goes round in a circle`}, and no 2 was found. The answer is -1.`, book)
        return -1
      },
      code: {
        python: `
def shared_book(next, first, second):
    mark = [0] * len(next)                       #@ begin
    book = second                                #@ begin
    while book != -1 and mark[book] == 0:
        mark[book] = 2                           #@ mark
        book = next[book]                        #@ mark

    book = first                                 #@ turn
    while book != -1 and mark[book] == 0:
        mark[book] = 1                           #@ look
        book = next[book]                        #@ look

    if book != -1 and mark[book] == 2:
        return book                              #@ found
    return -1                                    #@ none
`,
        js: `
function sharedBook(next, first, second) {
  const mark = new Uint8Array(next.length);      //@ begin
  let book = second;                             //@ begin
  while (book !== -1 && mark[book] === 0) {
    mark[book] = 2;                              //@ mark
    book = next[book];                           //@ mark
  }

  book = first;                                  //@ turn
  while (book !== -1 && mark[book] === 0) {
    mark[book] = 1;                              //@ look
    book = next[book];                           //@ look
  }

  if (book !== -1 && mark[book] === 2) {
    return book;                                 //@ found
  }
  return -1;                                     //@ none
}
`,
        java: `
class Solution {
  static int sharedBook(int[] next, int first, int second) {
    byte[] mark = new byte[next.length];         //@ begin
    int book = second;                           //@ begin
    while (book != -1 && mark[book] == 0) {
      mark[book] = 2;                            //@ mark
      book = next[book];                         //@ mark
    }

    book = first;                                //@ turn
    while (book != -1 && mark[book] == 0) {
      mark[book] = 1;                            //@ look
      book = next[book];                         //@ look
    }

    if (book != -1 && mark[book] == 2) {
      return book;                               //@ found
    }
    return -1;                                   //@ none
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int sharedBook(vector<int>& next, int first, int second) {
  vector<char> mark(next.size(), 0);             //@ begin
  int book = second;                             //@ begin
  while (book != -1 && mark[book] == 0) {
    mark[book] = 2;                              //@ mark
    book = next[book];                           //@ mark
  }

  book = first;                                  //@ turn
  while (book != -1 && mark[book] == 0) {
    mark[book] = 1;                              //@ look
    book = next[book];                           //@ look
  }

  if (book != -1 && mark[book] == 2) {
    return book;                                 //@ found
  }
  return -1;                                     //@ none
}
`,
      },
    },
    {
      id: 'find-both-entrances',
      name: 'Find where each way enters a circle',
      time: 'O(n)', space: 'O(1)',
      cost: 'For n books. A fixed number of walks, each with at most n steps or so, and only a few numbers to remember.',
      idea: [
        'First find for each way the book at which its circle begins, or -1 if it ends. Send a slow and a fast reader: if they meet, start one of them again at the beginning, let both take single steps, and they meet at the entrance.',
        'Then there are three cases. If only one way has a circle, nothing is shared. If the entrances **differ**, go round once from the first one: if the second turns up, both ways use the same circle, and the first entrance is the answer.',
        'If the entrances are the **same**, or both ways end, cut the lists there. Then it is the question without circles: the friend with the longer way goes ahead by the difference, and both walk on side by side until they meet.',
      ],
      right: 'From a shared book on, the two ways are the same, because each book has one note. So either both run into the same circle or both end. If the entrances differ, no book before them is shared, otherwise the ways would enter together. The first shared one is then the entrance of the first way. If they are equal, the parts up to there end in the same book, and with the same number of steps left the two stand on the joining book together.',
      use: 'When you may not write into the nodes and have no memory for marks. In interviews this is the version that is asked for.',
      views: { books: BOOKS },
      *steps({ next, first, second }) {
        const look = shelf(next, first, second), known = {}
        const draw = (at, say, here = {}, tone = {}) => ({ at, say, vars: { ...known, ...here }, books: { ...look, at: Object.fromEntries(Object.entries(here).map(([k, v]) => [k, on(v)])), tone } })
        function* entrance(book, who) {
          let slow = book, fast = book
          yield draw('start', `The ${who} way: a slow and a fast reader begin at ${book}.`, { slow, fast }, { now: [book] })
          do {
            if (fast === -1 || next[fast] === -1) {
              yield draw('ends', `The fast one is at the end, so the ${who} way has no circle.`, { slow, fast })
              return -1
            }
            slow = next[slow]; fast = next[next[fast]]
            yield draw('chase', `One step to ${slow}, two steps ${fast === -1 ? 'to the end' : `to ${fast}`}.${slow === fast ? ' They meet, so there is a circle.' : ''}`, { slow, fast }, slow === fast ? { good: [slow] } : { kept: [slow], now: fast === -1 ? [] : [fast] })
          } while (slow !== fast)
          slow = book
          yield draw('back', `The slow one begins again at ${book}. From now on both take single steps.`, { slow, fast }, { kept: [slow], now: [fast] })
          while (slow !== fast) {
            slow = next[slow]; fast = next[fast]
            yield draw('together', `On to ${slow} and ${fast}.`, { slow, fast }, slow === fast ? { good: [slow] } : { kept: [slow], now: [fast] })
          }
          yield draw('enter', `They stand together at ${slow}. Here the ${who} way enters its circle.`, { slow, fast }, { good: [slow] })
          return slow
        }
        const one = yield* entrance(first, 'first')
        known.one = one
        const two = yield* entrance(second, 'second')
        known.two = two
        const gates = [one, two].filter((x) => x !== -1)
        if (one !== two) {
          if (one === -1 || two === -1) {
            yield draw('apart', 'One way ends and the other one goes round forever. They cannot share a book, so the answer is -1.', {}, { bad: gates })
            return -1
          }
          let book = next[one]
          yield draw('round', `The entrances ${one} and ${two} differ. Go round from ${one} and look for ${two}. The next book is ${book}.`, { book }, { pair: gates, now: [book] })
          while (book !== one && book !== two) {
            book = next[book]
            yield draw('round', `Go on to ${book}.`, { book }, { pair: gates, now: [book] })
          }
          yield draw('gate', book === two ? `${two} is in the same circle. The first friend meets the shared books at the entrance ${one}.` : `Back at ${one}, and ${two} did not turn up. These are two circles, so the answer is -1.`, { book }, book === two ? { good: [one], pair: [two] } : { bad: gates })
          return book === two ? one : -1
        }
        const count = (book) => { let steps = 0; while (book !== one) { book = next[book]; steps++ } return steps }
        const ahead = count(first) - count(second)
        const end = one === -1 ? 'the end' : `book ${one}`
        known.ahead = ahead
        yield draw('measure', `Both ways lead to ${end}. The first one takes ${count(first)} steps to it, the second one ${count(second)}.`, {}, { pair: gates })
        let a = first, b = second
        for (let i = 0; i < Math.abs(ahead); i++) { if (ahead > 0) a = next[a]; else b = next[b] }
        yield draw(['lead', ...(ahead ? [ahead > 0 ? 'skipA' : 'skipB'] : [])], ahead ? `The ${ahead > 0 ? 'first' : 'second'} friend goes ${Math.abs(ahead)} ahead, to book ${ahead > 0 ? a : b}. Now both have equally far to go.` : 'Both have equally far to go, so nobody has to go ahead.', { a, b }, a === b ? { good: a === -1 ? [] : [a] } : { now: [a], pair: [b] })
        while (a !== b) {
          a = next[a]; b = next[b]
          yield draw('pace', `Both take one step, ${a === -1 ? 'and both ways end here' : `to ${a} and ${b}`}.`, { a, b }, a === b ? { good: a === -1 ? [] : [a] } : { now: [a], pair: [b] })
        }
        yield draw('meet', a === -1 ? 'They met no book on the way, so the answer is -1.' : `They stand on the same book. ${a} is the first shared one.`, { a, b }, { good: a === -1 ? [] : [a] })
        return a
      },
      code: {
        python: `
def shared_book(next, first, second):
    def entrance(book):
        slow = fast = book                            #@ start
        while True:
            if fast == -1 or next[fast] == -1:
                return -1                             #@ ends
            slow, fast = next[slow], next[next[fast]] #@ chase
            if slow == fast:
                break
        slow = book                                   #@ back
        while slow != fast:
            slow, fast = next[slow], next[fast]       #@ together
        return slow                                   #@ enter

    def steps_to(book, end):
        steps = 0
        while book != end:
            book = next[book]
            steps += 1
        return steps

    one = entrance(first)
    two = entrance(second)
    if one != two:
        if one == -1 or two == -1:
            return -1                                 #@ apart
        book = next[one]                              #@ round
        while book != one and book != two:
            book = next[book]                         #@ round
        return one if book == two else -1             #@ gate

    ahead = steps_to(first, one) - steps_to(second, one)   #@ measure
    a, b = first, second                              #@ lead
    for _ in range(ahead):
        a = next[a]                                   #@ skipA
    for _ in range(-ahead):
        b = next[b]                                   #@ skipB
    while a != b:
        a, b = next[a], next[b]                       #@ pace
    return a                                          #@ meet
`,
        js: `
function sharedBook(next, first, second) {
  function entrance(book) {
    let slow = book, fast = book;                     //@ start
    do {
      if (fast === -1 || next[fast] === -1) return -1;   //@ ends
      slow = next[slow];                              //@ chase
      fast = next[next[fast]];                        //@ chase
    } while (slow !== fast);
    slow = book;                                      //@ back
    while (slow !== fast) {
      slow = next[slow];                              //@ together
      fast = next[fast];                              //@ together
    }
    return slow;                                      //@ enter
  }
  function stepsTo(book, end) {
    let steps = 0;
    for (; book !== end; book = next[book]) steps++;
    return steps;
  }

  const one = entrance(first);
  const two = entrance(second);
  if (one !== two) {
    if (one === -1 || two === -1) return -1;          //@ apart
    let book = next[one];                             //@ round
    while (book !== one && book !== two) book = next[book];   //@ round
    return book === two ? one : -1;                   //@ gate
  }

  const ahead = stepsTo(first, one) - stepsTo(second, one);   //@ measure
  let a = first, b = second;                          //@ lead
  for (let i = 0; i < ahead; i++) a = next[a];        //@ skipA
  for (let i = 0; i < -ahead; i++) b = next[b];       //@ skipB
  while (a !== b) {
    a = next[a];                                      //@ pace
    b = next[b];                                      //@ pace
  }
  return a;                                           //@ meet
}
`,
        java: `
class Solution {


  static int sharedBook(int[] next, int first, int second) {
    int one = entrance(next, first);
    int two = entrance(next, second);
    if (one != two) {
      if (one == -1 || two == -1) return -1;          //@ apart
      int book = next[one];                           //@ round
      while (book != one && book != two) book = next[book];   //@ round
      return book == two ? one : -1;                  //@ gate
    }

    int ahead = stepsTo(next, first, one) - stepsTo(next, second, one);   //@ measure
    int a = first, b = second;                        //@ lead
    for (int i = 0; i < ahead; i++) a = next[a];      //@ skipA
    for (int i = 0; i < -ahead; i++) b = next[b];     //@ skipB
    while (a != b) {
      a = next[a];                                    //@ pace
      b = next[b];                                    //@ pace
    }
    return a;                                         //@ meet
  }

  private static int entrance(int[] next, int book) {
    int slow = book, fast = book;                     //@ start
    do {
      if (fast == -1 || next[fast] == -1) return -1;  //@ ends
      slow = next[slow];                              //@ chase
      fast = next[next[fast]];                        //@ chase
    } while (slow != fast);
    slow = book;                                      //@ back
    while (slow != fast) {
      slow = next[slow];                              //@ together
      fast = next[fast];                              //@ together
    }
    return slow;                                      //@ enter
  }

  private static int stepsTo(int[] next, int book, int end) {
    int steps = 0;
    for (; book != end; book = next[book]) steps++;
    return steps;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int entrance(const vector<int>& next, int book) {
  int slow = book, fast = book;                       //@ start
  do {
    if (fast == -1 || next[fast] == -1) return -1;    //@ ends
    slow = next[slow];                                //@ chase
    fast = next[next[fast]];                          //@ chase
  } while (slow != fast);
  slow = book;                                        //@ back
  while (slow != fast) {
    slow = next[slow];                                //@ together
    fast = next[fast];                                //@ together
  }
  return slow;                                        //@ enter
}

int stepsTo(const vector<int>& next, int book, int end) {
  int steps = 0;
  for (; book != end; book = next[book]) steps++;
  return steps;
}

int sharedBook(vector<int>& next, int first, int second) {
  int one = entrance(next, first);
  int two = entrance(next, second);
  if (one != two) {
    if (one == -1 || two == -1) return -1;            //@ apart
    int book = next[one];                             //@ round
    while (book != one && book != two) book = next[book];   //@ round
    return book == two ? one : -1;                    //@ gate
  }

  int ahead = stepsTo(next, first, one) - stepsTo(next, second, one);   //@ measure
  int a = first, b = second;                          //@ lead
  for (int i = 0; i < ahead; i++) a = next[a];        //@ skipA
  for (int i = 0; i < -ahead; i++) b = next[b];       //@ skipB
  while (a != b) {
    a = next[a];                                      //@ pace
    b = next[b];                                      //@ pace
  }
  return a;                                           //@ meet
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Gives up when there is a circle', js: `
function sharedBook(next, first, second) {${HELP}
  if (one !== -1 || two !== -1) return -1;
  for (const book of mine) if (yours.has(book)) return book;
  return -1;
}
` },
    { name: 'Compares only the entrances', js: `
function sharedBook(next, first, second) {${HELP}
  if (one !== two) return -1;
  for (const book of mine) if (yours.has(book)) return book;
  return -1;
}
` },
    { name: 'Returns the entrance of the circle', js: `
function sharedBook(next, first, second) {${HELP}
  if (one !== -1) return yours.has(one) ? one : -1;
  for (const book of mine) if (yours.has(book)) return book;
  return -1;
}
` },
    { name: 'Takes two circles for one', js: `
function sharedBook(next, first, second) {${HELP}
  if (one !== -1 && two !== -1 && one !== two) return one;
  for (const book of mine) if (yours.has(book)) return book;
  return -1;
}
` },
    { name: 'Looks from the second friend', js: `
function sharedBook(next, first, second) {${HELP}
  for (const book of yours) if (mine.has(book)) return book;
  return -1;
}
` },
    { name: 'Walks side by side', js: `
function sharedBook(next, first, second) {
  let a = first, b = second;
  for (let i = 0; i < 2 * next.length && a !== -1 && b !== -1; i++) {
    if (a === b) return a;
    a = next[a];
    b = next[b];
  }
  return -1;
}
` },
  ],
  mistakes: [
    { title: 'Waiting for an end that never comes', text: 'A loop that runs until the next book is -1 never stops in a circle. Every walk needs a second reason to stop: a mark, a meeting of two readers, or n steps.' },
    { title: 'Comparing only the entrances', text: 'If the two enter a circle at different books, it can still be the same circle. Go round once from one entrance and look for the other.', wrong: 'Compares only the entrances', shows: { next: [1, 0], first: 0, second: 1 } },
    { title: 'Taking any two circles for the same', text: 'That both ways run in a circle says nothing about a shared book. The library can have many circles that never touch.', wrong: 'Takes two circles for one', shows: { next: [0, 1], first: 0, second: 1 } },
    { title: 'Returning the entrance too early', text: 'If both enter the circle at the same book, they may have met long before. Look at the parts before the circle as well.', wrong: 'Returns the entrance of the circle', shows: { next: [1, 1, 0], first: 2, second: 0 } },
    { title: 'Meeting at the same time', text: 'Two walkers who start together and take equal steps stand on the same book only if they have equally far to it. In a circle they can even follow each other forever. First make up for the difference.', wrong: 'Walks side by side', shows: { next: [1, 2, -1], first: 0, second: 1 } },
  ],
  questions: [
    { q: 'Why is it the entrance of the first way if the two differ?', a: 'The second friend reads the whole circle, so all its books are shared. Before the circle nothing is, otherwise both ways would go on together and enter it at the same book. So the first shared book on the first way is the one at which it enters.' },
    { q: 'Would the answer be the same seen from the second friend?', a: 'Without circles and with one common entrance yes, there the ways join at one single book. With two entrances no: each friend meets the shared books at the own entrance. In the first example it would be 3 instead of 5.' },
    { q: 'Can I walk n steps instead of sending two readers?', a: 'Yes, if you know the number n of books. After n steps a way has ended or is in its circle for sure. Go round from there to count the books of the circle, and you find the entrance with two readers that far apart. With a list of unknown length only the meeting tells you.' },
    { q: 'What if there are 100,000 pairs of friends?', a: 'Then a walk for each pair takes too long. Cut every circle open in your mind: what hangs on a book of a circle is a tree with this book on top. If both start in the same tree, look for the lowest book above both of them. If not, compare the circles.' },
  ],
  related: ['where-two-lists-join', 'where-does-the-circle-begin'],
}
