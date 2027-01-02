const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sumOf = (xs) => xs.reduce((a, b) => a + b, 0)
const digitSum = (x) => sumOf([...String(x)].map(Number))
const strokes = (n) => sumOf(range(1, n + 1).map(digitSum))
const comma = (x) => String(x).replace(/\B(?=(\d{3})+$)/g, ',')
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const pages = (n) => (n === 1 ? '1 page' : `${comma(n)} pages`)
const PLACE = ['ones', 'tens', 'hundreds', 'thousands']
// A table with ten pages in each row, page 0 in front. Only the last four rows up to `to` are drawn.
const tens = (to, last, value, now) => {
  const end = Math.floor(last / 10), at = Math.floor(to / 10), from = Math.max(0, Math.min(end, Math.max(3, at)) - 3)
  const show = range(from, Math.min(end, from + 3) + 1)
  return { rows: show.map((t) => range(0, 10).map((o) => (10 * t + o <= to ? value(10 * t + o) : ''))), top: range(0, 10), tone: { now: (now ?? []).filter((x) => x >= 10 * from).map((x) => [Math.floor(x / 10) - from, x % 10]) } }
}
const STROKES = { type: 'grid', label: 'strokes: tens down, ones across' }
// The rows of ten that get a step of their own: the first two and the last one
const stops = (last) => { const end = Math.floor(last / 10); return [...new Set([0, 1, end].filter((t) => t <= end))].map((t) => Math.min(last, 10 * t + 9)) }

export default {
  rank: 21002,
  title: 'Add up all digits from 1 to n',
  known: ['sum of digits from 1 to n'],
  also: ['digit sum of all numbers up to n', 'total digit sum of a range', 'sum of the digits of 1 to n'],
  level: 'easy',
  sections: ['numbers'],
  parts: { 'dp-advanced': 'before-the-large-tables', numbers: 'digits' },
  tags: ['digit by digit', 'dynamic programming', 'counting'],
  topics: [],
  about: 'In old books every digit of a page number is written as that many strokes. How many strokes does each book need?',

  task: [
    'In an old library the page numbers are made of strokes: a 3 is three strokes, a 7 is seven strokes, and for a 0 a little room is left free. So page 37 has 3 + 7 = 10 strokes.',
    'All books are to be written anew. `books` holds for each one how many pages it has, and its pages are numbered from 1 up to this number. Return for each book how many strokes its page numbers need together, in the same order.',
  ],
  call: {
    name: 'strokesPerBook',
    takes: { books: { type: 'int[]', label: 'Pages in each book', min: 1, max: 1000000, least: 1, upTo: 100000, most: 4 } },
    gives: 'int[]',
  },
  examples: [
    { in: { books: [14, 6, 23] }, out: [60, 21, 114], why: 'The book with 6 pages needs 1 + 2 + 3 + 4 + 5 + 6 = 21 strokes. With 14 pages it is 45 for the pages 1 to 9, then 1 + 2 + 3 + 4 + 5 = 15 for the pages 10 to 14.' },
    { in: { books: [20, 8] }, out: [102, 36], why: 'Page 20 has only 2 strokes, for the 0 needs none.' },
  ],
  limits: [
    { is: 'Up to 100,000 books', so: 'If every book is counted from page 1, the same first pages are gone through 100,000 times.' },
    { is: '1 to 1,000,000 pages in each', so: 'One walk through a million pages is quick. The largest answer is 27,000,001, and that fits into 32 bits.' },
  ],
  hints: [
    'How do you get at the digits of a number? The remainder after dividing by 10 is the last one. What is left after the division?',
    'Two books share their first pages. If you know the strokes up to page 499, how much work is page 500?',
    'And for a single page: page 372 is page 37 with a 2 behind it. Which number that you know already can you use?',
  ],
  asks: {
    views: { page: { type: 'row', label: 'the page number', index: false }, strokes: { type: 'row', label: 'its strokes', index: false }, books: { type: 'row', label: 'strokes in each book' } },
    *steps({ books }) {
      const show = (say, x, done = 0) => ({ say, page: { cells: [...String(x)] }, strokes: { cells: [...String(x)].map((d) => 'I'.repeat(Number(d))) }, books: { cells: books.map((n, i) => (i < done ? strokes(n) : '')), tone: { good: range(0, done) } } })
      yield show('A page number is written in strokes. The 2 gets two and the 3 gets three, so page 23 has 5.', 23)
      yield show('A 0 gets no stroke. Page 10 has only one.', 10)
      yield show(`Book 1 has ${books[1]} pages: 1 + 2 + 3 + 4 + 5 + 6 = ${strokes(books[1])} strokes.`, 6)
      yield show(`Book 0 has ${books[0]} pages. 45 strokes up to page 9, then 15 for the pages 10 to 14: ${strokes(books[0])}.`, 14)
      yield show(`For the last book it is ${strokes(books[2])}. Return ${spoken(books.map(strokes))}, in the order of the books.`, 23, 3)
    },
  },
  hidden: [
    { name: 'A single page', in: { books: [1] }, breaks: 'A table that is made for two pages and more, or a count that begins at page 0 and ends one too early.' },
    { name: 'Ten pages', in: { books: [10] }, breaks: 'Adding page numbers and not digits. Page 10 has one stroke, not ten.', catches: ['Adds up the page numbers'] },
    { name: 'Around a hundred', in: { books: [99, 100, 101] }, breaks: 'Looking only at the last digit, or at the last two. Page 100 has a stroke, and it stands in front.', catches: ['Adds only the last digits'] },
    { name: 'From thick to thin', in: { books: [31, 7, 18] }, breaks: 'Going through the books by size and returning the answers in that order.', catches: ['Answers in order of size'] },
    { name: 'Twice the same book', in: { books: [15, 15, 2] }, breaks: 'Carrying the strokes of one book over into the next. Each book begins at zero.', catches: ['Does not begin anew for the next book'] },
    { name: 'More than 999 pages', in: { books: [1234, 1000] }, breaks: 'Taking a page number apart into hundreds, tens and ones. From page 1,000 on there is one more digit.', catches: ['Stops at the hundreds'] },
    { name: 'Many thin books', size: 2000, make: (r, n) => ({ books: r.ints(n, 1, 300) }), breaks: 'Order and carrying over, in 2,000 books at once.', catches: ['Answers in order of size', 'Does not begin anew for the next book'] },
    { name: 'Most books, all of them thick', size: 100000, make: 'worst', breaks: 'Going through every book from page 1. That is a million pages, 100,000 times.', catches: ['book-by-book', 'Stops at the hundreds'] },
    { name: 'Most books, by chance', size: 100000, make: (r, n) => ({ books: r.ints(n, 1, 1000000) }), breaks: 'Keeping the answers of books that came up before. Hardly any two have the same number of pages here.', catches: ['book-by-book', 'Answers in order of size'] },
  ],
  random: (r, n = r.int(1, 4)) => ({ books: r.ints(n, 1, r.chance(0.2) ? 120 : 39) }),
  worst: (n) => ({ books: Array(n).fill(1000000) }),

  approaches: [
    {
      id: 'book-by-book',
      name: 'Go through every book page by page',
      time: 'O(n · p)', space: 'O(1)',
      growth: false,
      cost: 'n is the number of books and p the pages of the thickest one. A book with a million pages takes some milliseconds, but 100,000 of them take many minutes.',
      idea: [
        'For each book go from page 1 to the last one. Take each page number apart: the remainder after dividing by 10 is the last digit, and what the division leaves is the number without it. Do this until nothing is left.',
        'Add all digits of all pages, and begin again at zero for the next book.',
      ],
      right: 'Each page of each book is looked at once, and dividing by 10 again and again brings out each of its digits once. So the sum holds every stroke and none twice.',
      use: 'For one book, or a few thin ones.',
      views: { strokes: STROKES, answer: { type: 'row', label: 'strokes in each book' } },
      *steps({ books }) {
        const done = []
        const row = (tone = {}) => ({ cells: books.map((_, i) => done[i] ?? ''), tone })
        for (const [b, n] of books.entries()) {
          for (const to of stops(n)) {
            const from = to - (to % 10), total = strokes(to), part = range(from, to + 1)
            yield { at: 'add', say: `Book ${b}, ${from ? `page ${comma(from)}` : 'page 1'}${to > Math.max(from, 1) ? ` to ${comma(to)}` : ''}: ${part.length > 4 || part.length === 1 || !from ? `${sumOf(part.map(digitSum))} strokes` : `${part.map(digitSum).join(' + ')} strokes`}. ${from ? `${comma(total)} so far.` : ''}`.trim(), vars: { total }, strokes: tens(to, n, digitSum, part.filter((x) => x)), answer: row({ now: [b] }) }
          }
          done[b] = strokes(n)
          yield { at: 'done', say: `Book ${b} ends with page ${comma(n)}. It needs ${comma(done[b])} strokes.`, vars: { total: done[b] }, strokes: tens(n, n, digitSum), answer: row({ good: [b] }) }
        }
        yield { at: 'end', say: `Every book is counted. Return ${done.length > 1 ? 'the list' : `the one number`}.`, vars: {}, answer: row({ good: range(0, books.length) }) }
        return done
      },
      code: {
        python: `
def strokes_per_book(books):
    answer = []
    for pages in books:
        total = 0
        for page in range(1, pages + 1):
            rest = page
            while rest > 0:
                total += rest % 10                 #@ add
                rest //= 10
        answer.append(total)                       #@ done
    return answer                                  #@ end
`,
        js: `
function strokesPerBook(books) {
  const answer = [];
  for (const pages of books) {
    let total = 0;
    for (let page = 1; page <= pages; page++) {
      let rest = page;
      while (rest > 0) {
        total += rest % 10;                        //@ add
        rest = Math.floor(rest / 10);
      }
    }
    answer.push(total);                            //@ done
  }
  return answer;                                   //@ end
}
`,
        java: `
class Solution {
  static int[] strokesPerBook(int[] books) {
    int[] answer = new int[books.length];
    for (int b = 0; b < books.length; b++) {
      int total = 0;
      for (int page = 1; page <= books[b]; page++) {
        int rest = page;
        while (rest > 0) {
          total += rest % 10;                      //@ add
          rest /= 10;
        }
      }
      answer[b] = total;                           //@ done
    }
    return answer;                                 //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> strokesPerBook(vector<int>& books) {
  vector<int> answer;
  for (int pages : books) {
    int total = 0;
    for (int page = 1; page <= pages; page++) {
      int rest = page;
      while (rest > 0) {
        total += rest % 10;                        //@ add
        rest /= 10;
      }
    }
    answer.push_back(total);                       //@ done
  }
  return answer;                                   //@ end
}
`,
      },
    },
    {
      id: 'one-table-for-all',
      name: 'One table for all books',
      time: 'O(n + p)', space: 'O(p)',
      growth: false,
      cost: 'p is the number of pages in the thickest book. The table is filled once with one short step for each page, a million at most. After that each of the n books is a single look into it.',
      idea: [
        'All books begin with the same pages. So walk through the pages only once, as far as the thickest book goes, and write down at each page how many strokes there are up to here. A book with 500 pages finds its answer at page 500.',
        'You need not take the page numbers apart either. Page 372 is page 37 with a 2 behind it. Page 37 came long ago, and its strokes are in a table. Add the last digit, and page 372 is done.',
      ],
      right: 'Dividing by 10 takes away exactly the last digit, and the number that is left is smaller. So its strokes are known when they are needed. The running total at page p holds the pages 1 to p and nothing else, and that is the answer for a book with p pages.',
      use: 'Whenever many questions ask for the same kind of sum up to different ends. Each new entry costs one step, because it builds on an earlier one.',
      views: { strokes: STROKES, upTo: { type: 'grid', label: 'strokes up to page ...' }, answer: { type: 'row', label: 'strokes in each book' } },
      *steps({ books }) {
        const last = Math.max(...books), up = range(0, last + 1).map(digitSum)
        for (const x of range(1, last + 1)) up[x] += up[x - 1]
        // Of the running totals only five pages are drawn, the last of them is `to`
        const totals = (to, look) => { const from = Math.max(0, to - 4); return { rows: [range(from, Math.max(from, to) + 1).map((x) => up[x])], top: range(from, to + 1), tone: { [look]: [[0, to - from]] } } }
        const both = (to, now) => ({ strokes: tens(to, last, digitSum, now), upTo: totals(to, 'now') })
        const empty = { cells: books.map(() => '') }
        yield { at: 'begin', say: `The thickest book has ${pages(last)}, so the tables go up to ${comma(last)}. Page 0 is there as an empty start.`, vars: { last }, ...both(0), answer: empty }
        for (const to of stops(last)) {
          const from = Math.max(1, to - (to % 10)), t = Math.floor(to / 10), now = range(from, to + 1)
          yield { at: ['page', 'total'], say: to < 10 ? `Page ${from}${to > from ? ` to ${to}` : ''}: nothing but one digit. ${to > 1 ? 'Each total is the one before it plus the new strokes.' : 'One stroke.'}` : t === 1 ? `Page ${to} is a ${t} with a ${to % 10} behind it: ${digitSum(t)} + ${to % 10} = ${digitSum(to)} strokes. ${up[to - 1]} + ${digitSum(to)} = ${up[to]} up to here.` : `Page ${comma(to)}: page ${comma(t)} has ${digitSum(t)}, and with the ${to % 10} that makes ${digitSum(to)}. ${comma(up[to])} up to here.`, vars: {}, ...both(to, now), answer: empty }
        }
        for (const [b, n] of books.entries()) yield { at: 'look', say: `Book ${b} has ${pages(n)}. In the table stands ${comma(up[n])}.`, vars: {}, strokes: tens(last, last, digitSum, [n]), upTo: totals(n, 'good'), answer: { cells: books.map((m, i) => (i <= b ? up[m] : '')), tone: { good: [b] } } }
        return books.map((n) => up[n])
      },
      code: {
        python: `
def strokes_per_book(books):
    last = max(books)                              #@ begin
    strokes = [0] * (last + 1)
    up_to = [0] * (last + 1)
    for page in range(1, last + 1):
        strokes[page] = strokes[page // 10] + page % 10   #@ page
        up_to[page] = up_to[page - 1] + strokes[page]     #@ total
    return [up_to[pages] for pages in books]       #@ look
`,
        js: `
function strokesPerBook(books) {
  let last = 0;
  for (const pages of books) last = Math.max(last, pages);   //@ begin
  const strokes = new Int32Array(last + 1);
  const upTo = new Int32Array(last + 1);
  for (let page = 1; page <= last; page++) {
    strokes[page] = strokes[Math.floor(page / 10)] + page % 10;   //@ page
    upTo[page] = upTo[page - 1] + strokes[page];   //@ total
  }
  return books.map((pages) => upTo[pages]);        //@ look
}
`,
        java: `
class Solution {
  static int[] strokesPerBook(int[] books) {
    int last = 0;
    for (int pages : books) last = Math.max(last, pages);   //@ begin
    int[] strokes = new int[last + 1];
    int[] upTo = new int[last + 1];
    for (int page = 1; page <= last; page++) {
      strokes[page] = strokes[page / 10] + page % 10;   //@ page
      upTo[page] = upTo[page - 1] + strokes[page];      //@ total
    }
    int[] answer = new int[books.length];
    for (int b = 0; b < books.length; b++) answer[b] = upTo[books[b]];   //@ look
    return answer;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> strokesPerBook(vector<int>& books) {
  int last = *max_element(books.begin(), books.end());   //@ begin
  vector<int> strokes(last + 1, 0), upTo(last + 1, 0);
  for (int page = 1; page <= last; page++) {
    strokes[page] = strokes[page / 10] + page % 10;   //@ page
    upTo[page] = upTo[page - 1] + strokes[page];      //@ total
  }
  vector<int> answer;
  for (int pages : books) answer.push_back(upTo[pages]);   //@ look
  return answer;
}
`,
      },
    },
    {
      id: 'place-by-place',
      name: 'Count each place on its own',
      time: 'O(n)', space: 'O(1)',
      cost: 'For each of the n books there is one round for each digit of its page count, seven at most. No table is needed, so the books could have billions of pages.',
      idea: [
        'Think of a counter with little wheels, like in an old car. The wheel for the ones shows 0 to 9 again and again, and each full round brings 0 + 1 + ... + 9 = 45 strokes. The wheel for the tens does the same, but every digit stays for ten pages, so a round there brings 450.',
        'So look at one wheel at a time. Count its full rounds. In the last round, which has just begun, the digits below the present one have been there for their whole time, and the present one only since the wheels to the right of it began at zero.',
        'Add up all wheels, and the book is done without going through a single page.',
      ],
      right: 'The strokes of a page are the sum over its places, so all strokes can be added place by place in any order. At the place with the value 10, for example, a round has 100 pages and shows each digit ten times. Page 0 is counted along, but it has no strokes.',
      use: 'When the numbers are too large for a table. From here it is not far to digit dynamic programming, which also fixes one place after the other.',
      views: { wheels: { type: 'grid', label: 'the wheels: rounds, digit, strokes' }, answer: { type: 'row', label: 'strokes in each book' } },
      *steps({ books }) {
        const answer = []
        for (const [b, n] of books.entries()) {
          const places = String(n).length, rows = Array.from({ length: places }, () => ['', '', ''])
          let total = 0
          for (const i of range(0, places)) {
            const value = 10 ** i, digit = Math.floor(n / value) % 10, rounds = Math.floor(n / value / 10), since = (n % value) + 1
            const mine = value * (45 * rounds + (digit * (digit - 1)) / 2) + digit * since
            total += mine
            rows[i] = [rounds, digit, mine]
            const below = (value * digit * (digit - 1)) / 2
            yield { at: ['place', 'add'], say: `Book ${b}, ${pages(n)}, the ${PLACE[i]}: ${rounds ? `${rounds === 1 ? '1 full round is' : `${rounds} full rounds are`} ${comma(45 * value * rounds)}` : 'no full round yet'}. ${digit ? `${below ? `The digits below ${digit} bring ${comma(below)}, and the ${digit} itself` : `The ${digit}`} is there for ${pages(since)}: ${comma(digit * since)}.` : 'The wheel stands at 0, nothing more.'}`, vars: { digit, rounds, total }, wheels: { rows: rows.map((r) => [...r]), left: PLACE.slice(0, places), top: ['rounds', 'digit', 'strokes'], tone: { now: [[i, 0], [i, 1]], good: [[i, 2]] } }, answer: { cells: books.map((_, j) => answer[j] ?? '') } }
          }
          answer.push(total)
          yield { at: 'done', say: `${places > 1 ? `${rows.map((r) => comma(r[2])).join(' + ')} = ` : 'That is all: '}${comma(total)} strokes for book ${b}.`, vars: { total }, wheels: { rows: rows.map((r) => [...r]), left: PLACE.slice(0, places), top: ['rounds', 'digit', 'strokes'], tone: { good: range(0, places).map((i) => [i, 2]) } }, answer: { cells: books.map((_, j) => answer[j] ?? ''), tone: { good: [b] } } }
        }
        return answer
      },
      code: {
        python: `
def strokes_per_book(books):
    answer = []
    for pages in books:
        total, value = 0, 1
        while value <= pages:
            digit, rounds = pages // value % 10, pages // value // 10   #@ place
            total += value * (45 * rounds + digit * (digit - 1) // 2)
            total += digit * (pages % value + 1)   #@ add
            value *= 10
        answer.append(total)                       #@ done
    return answer
`,
        js: `
function strokesPerBook(books) {
  const answer = [];
  for (const pages of books) {
    let total = 0;
    for (let value = 1; value <= pages; value *= 10) {
      const front = Math.floor(pages / value);
      const digit = front % 10, rounds = Math.floor(front / 10);   //@ place
      total += value * (45 * rounds + (digit * (digit - 1)) / 2);
      total += digit * (pages % value + 1);        //@ add
    }
    answer.push(total);                            //@ done
  }
  return answer;
}
`,
        java: `
class Solution {
  static int[] strokesPerBook(int[] books) {
    int[] answer = new int[books.length];
    for (int b = 0; b < books.length; b++) {
      int pages = books[b], total = 0;
      for (int value = 1; value <= pages; value *= 10) {
        int digit = pages / value % 10, rounds = pages / value / 10;   //@ place
        total += value * (45 * rounds + digit * (digit - 1) / 2);
        total += digit * (pages % value + 1);      //@ add
      }
      answer[b] = total;                           //@ done
    }
    return answer;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> strokesPerBook(vector<int>& books) {
  vector<int> answer;
  for (int pages : books) {
    int total = 0;
    for (int value = 1; value <= pages; value *= 10) {
      int digit = pages / value % 10, rounds = pages / value / 10;   //@ place
      total += value * (45 * rounds + digit * (digit - 1) / 2);
      total += digit * (pages % value + 1);        //@ add
    }
    answer.push_back(total);                       //@ done
  }
  return answer;
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Adds up the page numbers',
      js: `
function strokesPerBook(books) {
  return books.map((pages) => (pages * (pages + 1)) / 2);
}
`,
    },
    {
      name: 'Adds only the last digits',
      js: `
function strokesPerBook(books) {
  return books.map((pages) => 45 * Math.floor(pages / 10) + ((pages % 10) * (pages % 10 + 1)) / 2);
}
`,
    },
    {
      name: 'Does not begin anew for the next book',
      js: `
function strokesPerBook(books) {
  const last = books.reduce((a, b) => Math.max(a, b), 0);
  const strokes = new Int32Array(last + 1), upTo = new Int32Array(last + 1);
  for (let page = 1; page <= last; page++) {
    strokes[page] = strokes[Math.floor(page / 10)] + page % 10;
    upTo[page] = upTo[page - 1] + strokes[page];
  }
  let total = 0;
  return books.map((pages) => (total += upTo[pages]));
}
`,
    },
    {
      name: 'Answers in order of size',
      js: `
function strokesPerBook(books) {
  const sorted = [...books].sort((a, b) => a - b), answer = [];
  const strokes = new Int32Array(sorted.at(-1) + 1);
  let total = 0, page = 0;
  for (const pages of sorted) {
    while (page < pages) {
      page++;
      strokes[page] = strokes[Math.floor(page / 10)] + page % 10;
      total += strokes[page];
    }
    answer.push(total);
  }
  return answer;
}
`,
    },
    {
      name: 'Stops at the hundreds',
      js: `
function strokesPerBook(books) {
  const last = books.reduce((a, b) => Math.max(a, b), 0);
  const upTo = new Int32Array(last + 1);
  for (let page = 1; page <= last; page++) {
    upTo[page] = upTo[page - 1] + page % 10 + Math.floor(page / 10) % 10 + Math.floor(page / 100) % 10;
  }
  return books.map((pages) => upTo[pages]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding numbers instead of digits', text: 'Up to page 9 both are the same, and that hides the mistake. Page 10 is the first one where it shows: it has 1 stroke and not 10.', wrong: 'Adds up the page numbers', shows: { books: [11] } },
    { title: 'Forgetting the digits in front', text: 'The remainder by 10 is only the last digit. Divide by 10 and go on until nothing is left, or take the strokes of the shorter number from the table.', wrong: 'Adds only the last digits', shows: { books: [14, 3] } },
    { title: 'Mixing up the order of the books', text: 'Sorting the books and walking through the pages once is a good plan. But then each answer has to go back to the place of its book, so keep the places along with the numbers.', wrong: 'Answers in order of size', shows: { books: [16, 4] } },
  ],
  questions: [
    { q: 'Why is page 0 in the tables?', a: 'It makes the rules work without special cases. Page 7 is page 0 with a 7 behind it, and the total at page 1 needs a total before it. Page 0 has no strokes, so it changes nothing.' },
    { q: 'How many strokes does page 7 to page 20 need?', a: 'Take the total up to page 20 and subtract the one up to page 6. What both have in common falls out: 102 - 21 = 81. That is how every sum over a stretch can be read from running totals.' },
    { q: 'Is there a quick formula for 999 or 99,999 pages?', a: 'Yes. With k nines, write all numbers from 0 on with k digits. Each digit comes up equally often at each place, so the average is 4.5 per place. That makes 4.5 · k · 10ᵏ, for three nines 13,500.' },
    { q: 'What if not the strokes but the digits are to be counted?', a: 'Then every digit counts as one. The same table works with a 1 in place of the last digit, or you count directly: 9 numbers with one digit, 90 with two, 900 with three.' },
  ],
  related: ['how-often-does-the-digit-one-occur', 'numbers-with-a-given-digit-sum', 'numbers-without-the-digit-four'],
}
