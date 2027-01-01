const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const chapters = (n) => (n === 1 ? '1 chapter' : `${n} chapters`)
const FAR = -Infinity
const shown = (v) => (v === FAR ? '–' : v)
// One line for each book, one column for each chapter
const shelf = (books, tone = {}) => {
  const most = Math.max(...books.map((b) => b.length)), gone = books.flatMap((b, i) => upTo(most - b.length).map((t) => [i, b.length + t]))
  return { rows: books.map((b) => upTo(most).map((t) => b[t] ?? '')), top: upTo(most).map((t) => t + 1), left: books.map((_, i) => `book ${i + 1}`), tone: { ...tone, gone } }
}
const firstOf = (counts) => counts.flatMap((t, i) => upTo(t).map((c) => [i, c]))
const sumOf = (book, t) => book.slice(0, t).reduce((a, b) => a + b, 0)
// Every way to spread `left` chapters over the books from book `i` on
function* splits(books, left, i = 0, counts = []) {
  if (i === books.length) { if (!left) yield counts; return }
  for (let t = 0; t <= Math.min(books[i].length, left); t++) yield* splits(books, left - t, i + 1, [...counts, t])
}

export default {
  rank: 20021,
  title: 'K chapters from several books',
  also: ['maximum value of k coins from piles', 'take k from the top of several stacks', 'knapsack with prefixes'],
  level: 'hard',
  parts: { 'dp-grids': 'knapsack' },
  tags: ['dynamic programming', 'prefix sums', 'recursion'],
  topics: ['dp-knapsack'],
  about: 'You read exactly k chapters, and every book only from the front on. Which books do you open, and how far do you get in each?',

  task: [
    'For a reading week you have promised to read exactly `k` chapters. A friend knows all your books and has given each chapter a mark: how much fun it is, or a number below 0 if it is dull. `books[i]` holds the marks of one book, in the order of its chapters.',
    'A chapter makes sense only if you know the ones before it. So you begin every book at the front and stop where you like. A book may also stay closed, and no chapter is read twice.',
    'Return the largest sum of marks that `k` chapters can have.',
  ],
  call: {
    name: 'mostFun',
    takes: {
      books: { type: 'int[][]', label: 'Marks, book by book', min: -1000, max: 1000, least: 1, upTo: 1000, most: 4 },
      k: { type: 'int', label: 'Chapters to read', min: 1, max: 2000, most: 6 },
    },
    gives: 'int',
    valid({ books, k }) {
      if (books.some((b) => !b.length)) return 'Every book needs at least one chapter.'
      const all = books.reduce((sum, b) => sum + b.length, 0)
      if (all > 2000) return 'All books together have at most 2,000 chapters.'
      if (k > all) return 'There are not that many chapters.'
    },
  },
  examples: [
    { in: { books: [[6, 9, 3], [-3, 0, 4], [-3, 5]], k: 4 }, out: 17, why: 'Two chapters of the first book and two of the last one: 6 + 9 - 3 + 5. The dull chapter is worth it, because the 5 comes after it.' },
    { in: { books: [[-4, -1], [-2, -6]], k: 2 }, out: -5, why: 'Everything is dull, but two chapters are promised. The first book gives -5, one chapter of each gives -6.' },
    { in: { books: [[3, -2, 6, 5]], k: 3 }, out: 7, why: 'There is only one book, so its first three chapters are read: 3 - 2 + 6.' },
  ],
  limits: [
    { is: '1 to 1,000 books with up to 2,000 chapters in all', met: ({ books }) => books.length === 1000 && books.flat().length === 2000, so: 'With two chapters in each book there are 3¹⁰⁰⁰ ways to stop, far too many to try.' },
    { is: '`k` is at least 1 and at most the number of all chapters', met: ({ books, k }) => k === books.flat().length, so: 'All chapters times all numbers up to `k` are 4 million pairs at most.' },
    { is: 'Marks from -1,000 to 1,000', so: 'The sum stays below 2 million. It can be negative, so 0 is not a safe beginning for “nothing found yet”.' },
  ],
  hints: [
    'For one book alone the only question is how many chapters you read. How do you get the sum of its first `t` chapters without adding up again each time?',
    'Suppose you know the best sum for every number of chapters from the first few books. What does one more book change?',
    'Or look at a single chapter when you have read all before it: you read it, or you close the book for good. What do you have to know for each of the two?',
  ],
  asks: {
    views: { books: { type: 'grid', label: 'marks, one line for each book' } },
    *steps({ books }) {
      const draw = (say, tone) => ({ say, books: shelf(books, tone) })
      yield draw('Three books with the marks of their chapters. Four chapters have to be read.')
      yield draw('The 9 alone is not allowed. Nobody begins a book in the middle, so the 6 comes first.', { bad: [[0, 1]] })
      yield draw('The whole first book and one chapter of the last one: 6 + 9 + 3 - 3 = 15.', { now: [[0, 0], [0, 1], [0, 2], [2, 0]] })
      yield draw('Stopping with 18 after three chapters does not count. Four are promised.', { bad: [[0, 0], [0, 1], [0, 2]] })
      yield draw('Two chapters of book 1 and two of book 3: 6 + 9 - 3 + 5 = 17. The dull one leads to a good one.', { good: [[0, 0], [0, 1], [2, 0], [2, 1]] })
      yield draw('No other choice of four chapters reaches more. Return 17.', { good: [[0, 0], [0, 1], [2, 0], [2, 1]] })
    },
  },
  hidden: [
    { name: 'One book, one chapter', in: { books: [[-7]], k: 1 }, breaks: 'Beginning with 0 as the best sum so far. The only chapter is dull, but it has been promised, so the answer is -7.', catches: ['Reads fewer chapters if the rest is dull'] },
    { name: 'Good things come last', in: { books: [[-2, -1, 9], [1, 1, 1]], k: 3 }, breaks: 'Looking only at the next chapter of each book. Every 1 looks better than the -2, but behind it there is a 9.', catches: ['Always takes the best next chapter'] },
    { name: 'The second one is the best', in: { books: [[1, 9], [5, 6]], k: 2 }, breaks: 'Picking the two best marks, 9 and 6. Each of them stands behind another chapter, so this would take four.', catches: ['Takes the best chapters from anywhere'] },
    { name: 'No chapter twice', in: { books: [[1], [7]], k: 2 }, breaks: 'Filling the row from the small end. The chapter with the 7 is then added to a sum that holds it already, and 14 comes out.', catches: ['Uses a book more than once'] },
    { name: 'A book to keep closed', in: { books: [[-6, 2], [3, 4]], k: 2 }, breaks: 'Taking at least one chapter of every book. The first one is better left alone here.', catches: ['Opens every book'] },
    { name: 'A promise is a promise', in: { books: [[4], [-3, -2]], k: 2 }, breaks: 'Starting every number of chapters with the sum 0. Then stopping after the 4 looks allowed.', catches: ['Reads fewer chapters if the rest is dull'] },
    { name: 'The best start leaves a gap', in: { books: [[2, 9], [3, 5, 8]], k: 3 }, breaks: 'Taking the beginning with the best average. 2 and 9 have 5.5 each, but then only the 3 is left. The second book alone gives 16.', catches: ['Takes the beginning with the best average'] },
    { name: 'All of them', in: { books: [[2, -5], [4], [-1, 3]], k: 5 }, breaks: 'A row that is one place too short, or a loop that ends before the last chapter. All five have to be read here.' },
    { name: 'Largest size, two in each book', size: 2000, make: (r, n) => ({ books: r.list(n >> 1, () => [r.int(-1000, 1000), r.int(-1000, 1000)]), k: n >> 1 }), breaks: 'Trying every number for every book. With 1,000 books and three choices each there is no end to it.', catches: ['every-split', 'Always takes the best next chapter'] },
    { name: 'Largest size, every chapter', size: 2000, make: (r, n) => ({ books: r.shuffle(upTo(n).map((i) => i % 9)).reduce((list, v, i) => { if (i % 40) list[list.length - 1].push(v * 200 - 900); else list.push([v * 200 - 900]); return list }, []), k: n }), want: ({ books }) => books.flat().reduce((a, b) => a + b, 0), breaks: 'Recursion that only finds out at the end whether there are enough chapters. There is just one way, but it is the very last of countless ones.', catches: ['every-split'] },
    { name: 'One thick book', size: 2000, make: (r, n) => ({ books: [r.list(n, () => r.int(-1000, 1000))], k: n - 1 }), want: ({ books, k }) => sumOf(books[0], k), breaks: 'Adding up the first chapters again for each number of chapters. With 2,000 chapters in one book that is more than a thousand million additions.' },
    { name: 'Largest size, by chance', size: 2000, make: 'random', breaks: 'Remembering only the best place to stop in each book. How far to read depends on how many chapters are left for the other books.', catches: ['every-split', 'Opens every book'] },
  ],
  random(r, n) {
    const books = []
    let left = n || r.int(1, 8)
    while (left > 0) { const t = !n && books.length === 3 ? left : Math.min(left, r.int(1, n ? 80 : 4)); books.push(r.list(t, () => r.int(n ? -1000 : -5, n ? 1000 : 9))); left -= t }
    return { books, k: n ? Math.max(1, n >> 1) : r.int(1, Math.min(6, books.flat().length)) }
  },

  approaches: [
    {
      id: 'every-split',
      name: 'Try every number for every book',
      time: 'O(c^b)', space: 'O(b)', growth: false,
      cost: 'b is the number of books and c the number of chapters in one of them, plus 1 for a closed book. Six books with nine chapters already have a million ways, and each further book makes ten times as many.',
      idea: [
        'Go from book to book and decide how many chapters you read there: none, one, two and so on up to the end of the book, but never more than are still missing.',
        'After the last book check whether the promised number has been reached. Of all ways that did it, keep the largest sum.',
      ],
      right: 'In each book only the number of chapters can be chosen, because they are read from the front on. So one number for each book describes a whole reading week, and all such rows of numbers are tried. Rows with too few chapters do not count.',
      use: 'For a handful of books, and to check the other two.',
      views: { books: { type: 'grid', label: 'marks, one line for each book' } },
      *steps({ books, k }) {
        let best = FAR, where = [], nr = 0
        yield { at: 'start', say: `${chapters(k)} from ${books.length === 1 ? 'one book' : `${books.length} books`}. Begin with the first one and leave the choice for the others open.`, vars: { k }, books: shelf(books) }
        for (const counts of splits(books, k)) {
          nr++
          const sums = counts.map((t, i) => sumOf(books[i], t)), sum = sums.reduce((a, b) => a + b, 0)
          if (sum <= best) continue
          const first = best === FAR
          best = sum
          where = firstOf(counts)
          yield { at: 'full', say: `Way ${nr}: ${counts.join(' + ')} chapters give ${sums.map((s) => (s < 0 ? `(${s})` : s)).join(' + ')} = ${sum}. ${first ? 'The first one to compare with.' : 'More than all before.'}`, vars: { best }, books: shelf(books, { now: where }) }
        }
        yield { at: 'end', say: `${nr === 1 ? 'There is only this way' : `All ${nr} ways to reach ${chapters(k)} are tried`}. The best sum is ${best}.`, vars: { best }, books: shelf(books, { good: where }) }
        return best
      },
      code: {
        python: `
def most_fun(books, k):
    def best_from(i, left, total):
        if i == len(books):
            return total if left == 0 else float('-inf')     #@ full
        best = float('-inf')
        for t in range(min(len(books[i]), left) + 1):
            best = max(best, best_from(i + 1, left - t, total))
            if t < len(books[i]):
                total += books[i][t]
        return best

    best = best_from(0, k, 0)                                #@ start
    return best                                              #@ end
`,
        js: `
function mostFun(books, k) {
  function bestFrom(i, left, total) {
    if (i === books.length) return left === 0 ? total : -Infinity;   //@ full
    let best = -Infinity;
    for (let t = 0; t <= Math.min(books[i].length, left); t++) {
      best = Math.max(best, bestFrom(i + 1, left - t, total));
      if (t < books[i].length) total += books[i][t];
    }
    return best;
  }
  const best = bestFrom(0, k, 0);                            //@ start
  return best;                                               //@ end
}
`,
        java: `
class Solution {
  static int mostFun(int[][] books, int k) {
    int best = bestFrom(books, 0, k, 0);                     //@ start
    return best;                                             //@ end
  }

  static int bestFrom(int[][] books, int i, int left, int total) {
    if (i == books.length) return left == 0 ? total : Integer.MIN_VALUE;   //@ full
    int best = Integer.MIN_VALUE;
    for (int t = 0; t <= Math.min(books[i].length, left); t++) {
      best = Math.max(best, bestFrom(books, i + 1, left - t, total));
      if (t < books[i].length) total += books[i][t];
    }
    return best;
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int bestFrom(const vector<vector<int>>& books, int i, int left, int total) {
  if (i == (int)books.size()) return left == 0 ? total : INT_MIN;   //@ full
  int best = INT_MIN;
  for (int t = 0; t <= min((int)books[i].size(), left); t++) {
    best = max(best, bestFrom(books, i + 1, left - t, total));
    if (t < (int)books[i].size()) total += books[i][t];
  }
  return best;
}

int mostFun(const vector<vector<int>>& books, int k) {
  int best = bestFrom(books, 0, k, 0);                       //@ start
  return best;                                               //@ end
}
`,
      },
    },
    {
      id: 'book-by-book',
      name: 'Add one book after the other',
      time: 'O(k · n)', space: 'O(k)', growth: false,
      cost: 'n is the number of all chapters. For one book and one of up to k numbers as many choices are tried as the book has chapters. So each of the n chapters is looked at k times at most, which makes 4 million looks, however the chapters are spread over the books.',
      idea: [
        'Write down for each number `j` from 0 to `k` the best sum of exactly `j` chapters from the books seen so far. Before the first book only 0 chapters are possible.',
        'A new book offers its beginnings: one chapter, two chapters and so on, each with the sum of its marks. To get `j` chapters with `t` of them from this book, `j - t` must come from the earlier books. Try every `t` and keep the best.',
        'Go through `j` from `k` down. Then the smaller numbers still belong to the earlier books, and no book is used twice.',
      ],
      right: 'Each way to read `j` chapters takes some number `t` from the newest book, perhaps 0, and the rest from the earlier ones. That rest must be the best possible sum for `j - t`, or it could be replaced by a better one. Every `t` is compared, so the best way is among them. Numbers that cannot be reached stay at minus infinity and never win.',
      use: 'The usual way. It also works when the offers of a group are not beginnings but any list of things, of which one may be taken.',
      views: { books: { type: 'grid', label: 'marks, one line for each book' }, best: { type: 'grid', label: 'best sum for each number of chapters' } },
      *steps({ books, k }) {
        let best = [0, ...Array(k).fill(FAR)], seen = 0
        const draw = (at, say, vars, tone = {}, look = {}) => ({ at, say, vars, books: shelf(books, tone), best: { rows: [best.map(shown)], top: upTo(k + 1), tone: look } })
        yield draw('begin', 'Without any book only 0 chapters are possible, with the sum 0. A dash means: not possible.', { k })
        for (const [i, book] of books.entries()) {
          const first = upTo(book.length + 1).map((t) => sumOf(book, t)), old = best
          seen += book.length
          yield draw('sums', `Book ${i + 1}: its first chapters are worth ${first.slice(1).join(', ')}, always added up from the front.`, {}, { now: firstOf([...Array(i).fill(0), book.length]) })
          for (let j = Math.min(seen, k); j; j--) {
            const ways = upTo(Math.min(book.length, j) + 1).filter((t) => old[j - t] !== FAR), t = ways.reduce((a, b) => (old[j - b] + first[b] > old[j - a] + first[a] ? b : a)), v = old[j - t] + first[t]
            best = best.map((x, c) => (c === j ? v : x))
            yield draw('look', `${chapters(j)}: ${t ? `${t} from here and ${j - t} from before, ${first[t]} + ${old[j - t] < 0 ? `(${old[j - t]})` : old[j - t]} = ${v}.` : `this book does not help. It stays at ${v}.`}`, { j }, { [t ? 'now' : 'bad']: firstOf([...Array(i).fill(0), Math.min(t || book.length, j)]) }, { now: [[0, j]], pair: t ? [[0, j - t]] : [] })
          }
        }
        yield draw('end', `All books are in. The best sum for ${chapters(k)} is ${best[k]}.`, {}, {}, { good: [[0, k]] })
        return best[k]
      },
      code: {
        python: `
def most_fun(books, k):
    best = [0] + [float('-inf')] * k                         #@ begin
    seen = 0
    for book in books:
        first = [0]
        for mark in book:
            first.append(first[-1] + mark)                   #@ sums
        seen += len(book)
        for j in range(min(seen, k), 0, -1):
            for t in range(1, min(len(book), j) + 1):
                if first[t] + best[j - t] > best[j]:         #@ look
                    best[j] = first[t] + best[j - t]
    return best[k]                                           #@ end
`,
        js: `
function mostFun(books, k) {
  const best = [0, ...new Array(k).fill(-Infinity)];         //@ begin
  let seen = 0;
  for (const book of books) {
    const first = [0];
    for (const mark of book) first.push(first[first.length - 1] + mark);   //@ sums
    seen += book.length;
    for (let j = Math.min(seen, k); j > 0; j--) {
      for (let t = 1; t <= Math.min(book.length, j); t++) {
        best[j] = Math.max(best[j], first[t] + best[j - t]);   //@ look
      }
    }
  }
  return best[k];                                            //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostFun(int[][] books, int k) {
    int[] best = new int[k + 1];
    Arrays.fill(best, -1000000000);
    best[0] = 0;                                             //@ begin
    int seen = 0;
    for (int[] book : books) {
      int[] first = new int[book.length + 1];
      for (int t = 1; t <= book.length; t++) first[t] = first[t - 1] + book[t - 1];   //@ sums
      seen += book.length;
      for (int j = Math.min(seen, k); j > 0; j--) {
        for (int t = 1; t <= Math.min(book.length, j); t++) {
          best[j] = Math.max(best[j], first[t] + best[j - t]);   //@ look
        }
      }
    }
    return best[k];                                          //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostFun(const vector<vector<int>>& books, int k) {
  vector<int> best(k + 1, -1000000000);
  best[0] = 0;                                               //@ begin
  int seen = 0;
  for (const auto& book : books) {
    int length = book.size();
    vector<int> first(length + 1, 0);
    for (int t = 1; t <= length; t++) first[t] = first[t - 1] + book[t - 1];   //@ sums
    seen += length;
    for (int j = min(seen, k); j > 0; j--) {
      for (int t = 1; t <= min(length, j); t++) {
        best[j] = max(best[j], first[t] + best[j - t]);      //@ look
      }
    }
  }
  return best[k];                                            //@ end
}
`,
      },
    },
    {
      id: 'read-on-or-close',
      name: 'Read on or close the book',
      time: 'O(k · n)', space: 'O(k)', growth: false,
      cost: 'n is the number of all chapters. Every chapter asks one question for each number from 1 to k, and each answer compares two sums. 2,000 chapters and a k of 2,000 make 4 million comparisons.',
      idea: [
        'Put all books into one long line of chapters and stand before one of them, with all earlier ones of its book read. There are only two things to do: read it, or close the book and go on with the next one.',
        'Reading leads to the next chapter with one fewer to go. Closing leads to the beginning of the next book with as many to go as before. If you know the best sums for both places, one comparison is enough.',
        'So start at the very end and work back to the front. Keep two rows: `row` for the chapter behind this one and `close` for the beginning of the next book.',
      ],
      right: 'Whoever stands before a chapter either reads it or never opens this book again, and nothing else is allowed. What is still possible after that depends only on the place and on how many chapters are missing, not on what was read before. Both rows hold the best sums for these places, because everything behind them has been worked out already.',
      use: 'When you want to see at once why the work is only chapters times k: there is no loop over the chapters of a book inside. The same trick fits trees, where leaving out a node skips all below it.',
      views: { books: { type: 'grid', label: 'marks, one line for each book' }, rows: { type: 'grid', label: 'best sum for each number still to read' } },
      *steps({ books, k }) {
        let row = [0, ...Array(k).fill(FAR)], close = row
        const draw = (at, say, vars, tone = {}, look = {}, arrows = []) => ({ at, say, vars, books: shelf(books, tone), rows: { rows: [close.map(shown), row.map(shown)], top: upTo(k + 1), left: ['close', 'row'], tone: look, arrows } })
        yield draw('begin', 'Begin behind the last book. Nothing is left to read there, so only 0 chapters are possible. A dash means: not possible.', { k })
        for (let i = books.length - 1; i >= 0; i--) {
          const book = books[i]
          close = row
          for (let t = book.length - 1; t >= 0; t--) {
            const old = row, mark = book[t]
            row = old.map((_, j) => (j ? Math.max(close[j], old[j - 1] + mark) : 0))
            const read = upTo(k + 1).filter((j) => j && old[j - 1] + mark > close[j]), shut = upTo(k + 1).filter((j) => j && close[j] !== FAR && !read.includes(j))
            const j = read.at(-1)
            yield draw([...(t === book.length - 1 ? ['book'] : []), 'choose'], `Book ${i + 1}, chapter ${t + 1}, mark ${mark}: ${read.length ? `reading is better for ${read.join(', ')}. For ${j}: ${mark} + ${old[j - 1] < 0 ? `(${old[j - 1]})` : old[j - 1]} = ${row[j]}.` : 'closing the book is better for every number.'}`, { mark }, { now: [[i, t]], pair: upTo(book.length - 1 - t).map((c) => [i, t + 1 + c]) }, { good: read.map((c) => [1, c]), pair: shut.map((c) => [0, c]) }, shut.map((c) => [[0, c], [1, c]]))
          }
        }
        yield draw('end', `The front of the first book is reached. The best sum for ${chapters(k)} is ${row[k]}.`, {}, {}, { good: [[1, k]] })
        return row[k]
      },
      code: {
        python: `
def most_fun(books, k):
    row = [0] + [float('-inf')] * k                          #@ begin
    for book in reversed(books):
        close = row[:]                                       #@ book
        for mark in reversed(book):
            for j in range(k, 0, -1):
                read = mark + row[j - 1]
                row[j] = read if read > close[j] else close[j]   #@ choose
    return row[k]                                            #@ end
`,
        js: `
function mostFun(books, k) {
  const row = [0, ...new Array(k).fill(-Infinity)];          //@ begin
  for (let i = books.length - 1; i >= 0; i--) {
    const close = row.slice();                               //@ book
    for (let t = books[i].length - 1; t >= 0; t--) {
      const mark = books[i][t];
      for (let j = k; j > 0; j--) {
        row[j] = Math.max(close[j], mark + row[j - 1]);      //@ choose
      }
    }
  }
  return row[k];                                             //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int mostFun(int[][] books, int k) {
    int[] row = new int[k + 1];
    Arrays.fill(row, -1000000000);
    row[0] = 0;                                              //@ begin
    for (int i = books.length - 1; i >= 0; i--) {
      int[] close = row.clone();                             //@ book
      for (int t = books[i].length - 1; t >= 0; t--) {
        int mark = books[i][t];
        for (int j = k; j > 0; j--) {
          row[j] = Math.max(close[j], mark + row[j - 1]);    //@ choose
        }
      }
    }
    return row[k];                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostFun(const vector<vector<int>>& books, int k) {
  vector<int> row(k + 1, -1000000000);
  row[0] = 0;                                                //@ begin
  for (int i = (int)books.size() - 1; i >= 0; i--) {
    vector<int> close = row;                                 //@ book
    for (int t = (int)books[i].size() - 1; t >= 0; t--) {
      int mark = books[i][t];
      for (int j = k; j > 0; j--) {
        row[j] = max(close[j], mark + row[j - 1]);           //@ choose
      }
    }
  }
  return row[k];                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always takes the best next chapter',
      js: `
function mostFun(books, k) {
  const at = books.map(() => 0);
  let sum = 0;
  for (let n = 0; n < k; n++) {
    let best = -1;
    for (let i = 0; i < books.length; i++) {
      if (at[i] === books[i].length) continue;
      if (best < 0 || books[i][at[i]] > books[best][at[best]]) best = i;
    }
    sum += books[best][at[best]++];
  }
  return sum;
}
`,
    },
    {
      name: 'Takes the best chapters from anywhere',
      js: `
function mostFun(books, k) {
  return books.flat().sort((a, b) => b - a).slice(0, k).reduce((a, b) => a + b, 0);
}
`,
    },
    {
      name: 'Takes the beginning with the best average',
      js: `
function mostFun(books, k) {
  const rest = books.map((b) => b.slice());
  let sum = 0;
  while (k > 0) {
    let best = [-Infinity, 0, 0, 0];
    rest.forEach((b, i) => {
      for (let t = 1, s = 0; t <= Math.min(b.length, k); t++) {
        s += b[t - 1];
        if (s / t > best[0]) best = [s / t, i, t, s];
      }
    });
    rest[best[1]].splice(0, best[2]);
    k -= best[2];
    sum += best[3];
  }
  return sum;
}
`,
    },
    {
      name: 'Uses a book more than once',
      js: `
function mostFun(books, k) {
  const best = [0, ...new Array(k).fill(-Infinity)];
  for (const book of books) {
    const first = [0];
    for (const mark of book) first.push(first[first.length - 1] + mark);
    for (let j = 1; j <= k; j++) {
      for (let t = 1; t <= Math.min(book.length, j); t++) best[j] = Math.max(best[j], first[t] + best[j - t]);
    }
  }
  return best[k];
}
`,
    },
    {
      name: 'Reads fewer chapters if the rest is dull',
      js: `
function mostFun(books, k) {
  const best = new Array(k + 1).fill(0);
  for (const book of books) {
    const first = [0];
    for (const mark of book) first.push(first[first.length - 1] + mark);
    for (let j = k; j > 0; j--) {
      for (let t = 1; t <= Math.min(book.length, j); t++) best[j] = Math.max(best[j], first[t] + best[j - t]);
    }
  }
  return best[k];
}
`,
    },
    {
      name: 'Opens every book',
      js: `
function mostFun(books, k) {
  let best = [0, ...new Array(k).fill(-Infinity)];
  for (const book of books) {
    const next = new Array(k + 1).fill(-Infinity), first = [0];
    for (const mark of book) first.push(first[first.length - 1] + mark);
    for (let j = k; j > 0; j--) {
      for (let t = 1; t <= Math.min(book.length, j); t++) next[j] = Math.max(next[j], first[t] + best[j - t]);
    }
    best = next;
  }
  return best[k] === -Infinity ? 0 : best[k];
}
`,
    },
  ],
  mistakes: [
    { title: 'Taking the best next chapter each time', text: 'A dull first chapter can lead to a very good one. Who looks only one chapter ahead never gets there. The sum of a whole beginning has to be compared, not its first mark.', wrong: 'Always takes the best next chapter', shows: { books: [[0, 8], [2, 1]], k: 2 } },
    { title: 'Going up instead of down', text: 'With one row the numbers have to be filled from `k` down. Going up, `best[j - t]` may hold chapters of the same book already, and they would be read twice.', wrong: 'Uses a book more than once', shows: { books: [[2], [6]], k: 2 } },
    { title: 'Starting with zeros', text: 'A 0 in every place says that five chapters with the sum 0 are possible before the first book. As marks can be negative, this wins against real ways. Only 0 chapters start with 0, all others with minus infinity.', wrong: 'Reads fewer chapters if the rest is dull', shows: { books: [[3, -5]], k: 2 } },
    { title: 'Forgetting to leave a book closed', text: 'None is also a number of chapters. The loop over `t` loses this case when a new row is filled instead of changing the old one.', wrong: 'Opens every book', shows: { books: [[1], [4, 5]], k: 2 } },
  ],
  questions: [
    { q: 'Why is the work not books times k times k?', a: 'A book with 3 chapters offers only 3 numbers to try, not k. So it costs 3 times k. Add that up over all books and the lengths add up to the number of all chapters.' },
    { q: 'When is the simple rule right, always the best next chapter?', a: 'When the marks never go up within a book. Then a better chapter is never hidden behind a worse one, and the k best next chapters are the k best of all. A heap with the next mark of each book finds them quickly.' },
    { q: 'How do I find out which chapters to read?', a: 'Keep for every book and every `j` how many chapters of this book were taken. At the end begin with the last book and `k`, read the number there, subtract it from `k` and go on with the book before it.' },
    { q: 'What if I may also read fewer than k chapters?', a: 'Keep everything as it is and return the largest number in the row instead of the last one. That is clearer than starting with zeros.' },
    { q: 'What if chapters take different times and the evening is limited?', a: 'Let `j` count minutes instead of chapters. Each beginning of a book then has a length and a sum, and at most one beginning of each book is taken. The work becomes minutes times chapters.' },
  ],
  related: ['one-thing-from-each-shelf', 'pack-a-bag-with-single-items', 'best-k-cards-from-both-ends'],
}
