const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const and = (list) => (list.length < 2 ? `${list[0] ?? ''}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const nth = (n) => `${n}${[11, 12, 13].includes(n % 100) ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`

const table = (rows, cols, tone = {}) => ({ rows: range(1, rows + 1).map((r) => range(1, cols + 1).map((c) => r * c)), left: range(1, rows + 1).map(String), tone })
const products = (rows, cols) => range(1, rows + 1).flatMap((r) => range(1, cols + 1).map((c) => r * c)).sort((a, b) => a - b)
// places in the table whose number fits the rule
const where = (rows, cols, fits) => range(0, rows).flatMap((r) => range(0, cols).filter((c) => fits((r + 1) * (c + 1), r, c)).map((c) => [r, c]))
// how many numbers of each row are at most x
const perRow = (rows, cols, x) => range(1, rows + 1).map((r) => Math.min(cols, Math.floor(x / r)))
const sum = (list) => list.reduce((a, b) => a + b, 0)
// a long line of cards, seven in each row
const WIDE = 7
const lay = (cards, tone = {}) => ({ rows: range(0, Math.ceil(cards.length / WIDE)).map((i) => cards.slice(i * WIDE, (i + 1) * WIDE)), left: range(0, Math.ceil(cards.length / WIDE)).map((i) => `${i * WIDE + 1}`), tone: Object.fromEntries(Object.entries(tone).map(([name, places]) => [name, places.map((i) => [Math.floor(i / WIDE), i % WIDE])])) })

export default {
  rank: 8016,
  title: 'K-th number of the times table',
  known: ['binary search on the answer', 'selection in an implicit matrix'],
  also: ['kth smallest number in a multiplication table', 'k-th product', 'count products up to x'],
  level: 'hard',
  sections: ['numbers', 'matrices'],
  parts: { 'binary-search': 'k-th-of-many' },
  tags: ['binary search', 'counting', 'maths'],
  topics: ['searching'],
  about: 'A times table is cut into cards, and the cards are laid out from the smallest to the largest. Say which number is on card k.',

  task: [
    'Somebody writes out a times table with `rows` rows and `cols` columns. In row `r` and column `c`, both counted from 1, stands `r · c`. Then the table is cut up, so that every number has a card of its own.',
    'The cards are laid in one long line, from the smallest number to the largest. Equal numbers lie side by side, and each of them is a card that counts.',
    'Return the number on card `k`. The first card is card 1.',
  ],
  call: {
    name: 'cardNumber',
    takes: {
      rows: { type: 'int', label: 'Rows of the table', min: 1, max: 100000, most: 6 },
      cols: { type: 'int', label: 'Columns of the table', min: 1, max: 100000, most: 7 },
      k: { type: 'long', label: 'Card asked for', min: 1, max: 10000000000, most: 42 },
    },
    gives: 'long',
    valid: ({ rows, cols, k }) => (k > rows * cols ? 'The table does not have so many cards.' : undefined),
  },
  examples: [
    { in: { rows: 4, cols: 5, k: 11 }, out: 6, why: 'The line begins 1, 2, 2, 3, 3, 4, 4, 4, 5, 6, 6, 8. Card 11 is the second of the two sixes.' },
    { in: { rows: 3, cols: 6, k: 12 }, out: 8, why: 'Cards 9, 10 and 11 are sixes: 1 · 6, 2 · 3 and 3 · 2. There is no 7 in this table, so an 8 comes next.' },
    { in: { rows: 5, cols: 1, k: 3 }, out: 3, why: 'With a single column the cards are 1 to 5, and each comes once.' },
  ],
  limits: [
    { is: '1 to 100,000 rows and 1 to 100,000 columns', so: 'The table has up to 10 billion numbers. Written out, they would not fit into the memory of a computer.' },
    { is: 'k from 1 to 10,000,000,000, and never more than there are cards', so: 'Taking one card after the other takes too long. Both k and the count need more than 32 bits.' },
  ],
  hints: [
    'Nobody has to lay out the cards. Somebody shows you a 6: can you say how many cards have a 6 or less, without looking at every number?',
    'In row 4 stand 4, 8, 12 and so on. How many of them are at most 30? One division tells you, but a row also ends somewhere.',
    'The larger the number, the more cards are at or below it. Halve the numbers. Which one do you take when several have at least k cards?',
  ],
  asks: {
    views: { table: { type: 'grid', label: 'the times table' }, line: { type: 'grid', label: 'the cards in order' } },
    *steps({ rows, cols, k }) {
      const all = products(rows, cols)
      const cards = (n, tone) => lay(range(0, k + 1).map((i) => (i < n ? all[i] : '')), tone)
      yield { say: 'A table with four rows and five columns. Each number becomes a card.', vars: { k }, table: table(rows, cols), line: cards(0) }
      yield { say: 'The smallest cards come first: one 1, then two 2s, because 2 stands in the table twice.', vars: { k }, table: table(rows, cols, { now: where(rows, cols, (x) => x <= 2) }), line: cards(3, { now: [0, 1, 2] }) }
      yield { say: 'It goes on with two 3s, three 4s and a 5. That makes nine cards.', vars: { k }, table: table(rows, cols, { kept: where(rows, cols, (x) => x <= 2), now: where(rows, cols, (x) => x > 2 && x <= 5) }), line: cards(9, { kept: [0, 1, 2], now: range(3, 9) }) }
      yield { say: 'Cards 10 and 11 are the two sixes. The answer for k = 11 is 6.', vars: { k }, table: table(rows, cols, { kept: where(rows, cols, (x) => x <= 5), good: where(rows, cols, (x) => x === 6) }), line: cards(12, { kept: range(0, 9), good: [9, 10] }) }
    },
  },
  hidden: [
    { name: 'A single card', in: { rows: 1, cols: 1, k: 1 }, breaks: 'A search that begins with two different ends. Here 1 is the first number and the last.' },
    { name: 'The last card', in: { rows: 7, cols: 9, k: 63 }, breaks: 'A top end that is too low. Card 63 has the largest number of all, 7 · 9.' },
    { name: 'One column', in: { rows: 9, cols: 1, k: 4 }, breaks: 'Counting a row further than it goes. Each row has one number only, so 4 divided by 1 must not count four.', catches: ['Forgets that a row ends'] },
    { name: 'Six times twelve', in: { rows: 12, cols: 12, k: 72 }, breaks: 'Counting equal numbers once. 12 stands in this table six times, and every one of them is a card.', catches: ['Counts equal numbers once', 'Reads the table row by row'] },
    { name: 'Before a gap', in: { rows: 5, cols: 6, k: 21 }, breaks: 'Going on to the largest number that has 21 cards at or below it. That would be 14, but neither 13 nor 14 is on a card.', catches: ['Takes the largest number with so many cards'] },
    { name: 'The card after the sixes', in: { rows: 6, cols: 4, k: 14 }, breaks: 'Stopping one card too early. Card 13 is a 6, card 14 is an 8, and no 7 lies between them.', catches: ['Counts only what is below the guess'] },
    { name: 'A low and wide table', size: 100000, make: (r, n) => ({ rows: 3, cols: n, k: n }), breaks: 'Going as far as three times the width in the first row. It ends at 100,000 already.' },
    { name: 'A high and narrow table', size: 100000, make: (r, n) => ({ rows: n, cols: 2, k: n + (n >> 1) }), want: ({ rows, k }) => { let lo = 1, hi = 2 * rows; while (lo < hi) { const x = Math.floor((lo + hi) / 2); if (Math.min(x, rows) + Math.floor(x / 2) >= k) hi = x; else lo = x + 1 } return lo }, breaks: 'Dividing by the row, but allowing more than two numbers in it. Almost every row is cut off at its end.', catches: ['Forgets that a row ends'] },
    { name: 'Largest size, card in the middle', size: 100000, make: (r, n) => ({ rows: n, cols: n, k: Math.ceil((n * n) / 2) }), breaks: 'Taking 5 billion cards one by one from the fronts of the rows.', catches: ['fronts', 'Keeps the largest number in 32 bits'] },
    { name: 'Largest size, the last card', size: 100000, make: (r, n) => ({ rows: n, cols: n, k: n * n }), want: ({ rows, cols }) => rows * cols, breaks: 'Keeping the numbers in 32 bits. The last card has the number 10 billion.', catches: ['fronts', 'Keeps the largest number in 32 bits'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => ({ rows: n - r.int(0, n >> 4), cols: n - r.int(0, n >> 4), k: Math.ceil(n * (n - (n >> 2)) * 0.9) }), breaks: 'A table that is not square. Mixing up rows and columns in one place is enough to be wrong.', catches: ['fronts', 'Reads the table row by row'] },
  ],
  random(r, n) {
    const rows = n ?? r.int(1, 6), cols = n ?? r.int(1, 7)
    return { rows, cols, k: r.int(1, rows * cols) }
  },

  approaches: [
    {
      id: 'fronts',
      name: 'Take the smallest front card again and again',
      time: 'O(k · log r)', space: 'O(r)',
      growth: false,
      cost: 'r is the number of rows. Each card means one change in a heap, about 17 steps for 100,000 rows. For card 5,000,000,000 that takes minutes.',
      idea: [
        'Every row is sorted already: in row 4 stand 4, 8, 12 and so on. So the smallest card that is left can only be the first one of some row.',
        'Keep the front card of each row in a heap. Take the smallest one out, and the next number of the same row moves to the front. It is the old number plus the row.',
        'Card `k` is the one that lies on top after `k − 1` cards have been taken.',
      ],
      right: 'A card that is still in the table is never smaller than the front card of its row, and that one is not smaller than the top of the heap. So the heap gives out the cards exactly in the order in which they would lie in the line.',
      use: 'For a small k, or when the first k numbers are wanted one after the other. The table does not need to be written out for that either.',
      views: { table: { type: 'grid', label: 'the times table' }, line: { type: 'grid', label: 'cards taken, in order' } },
      *steps({ rows, cols, k }) {
        const front = Array(rows).fill(1), taken = [], rest = (row) => front[row] <= cols
        const tone = (now) => ({ kept: where(rows, cols, (x, r, c) => c + 1 < front[r]), good: where(rows, cols, (x, r, c) => c + 1 === front[r] && r !== now), now: now === undefined || !rest(now) ? [] : [[now, front[now] - 1]] })
        const line = (tone = {}) => lay(range(0, k).map((i) => taken[i] ?? ''), tone)
        yield { at: 'begin', say: `The front cards of the ${rows === 1 ? 'row' : 'rows'}: ${and(range(1, Math.min(rows, 8) + 1))}${rows > 8 ? ' and so on' : ''}. Card ${k} is asked for.`, vars: { k }, table: table(rows, cols, tone()), line: line() }
        while (taken.length < k - 1) {
          let row = -1
          for (const r of range(0, rows)) if (rest(r) && (row < 0 || (r + 1) * front[r] < (row + 1) * front[row])) row = r
          const number = (row + 1) * front[row]
          taken.push(number)
          front[row]++
          yield { at: ['take', 'next'], say: `Card ${taken.length} is ${number} from row ${row + 1}. ${rest(row) ? `Now ${number + row + 1} is at the front there.` : `Row ${row + 1} is used up.`}`, vars: { number, row: row + 1 }, table: table(rows, cols, tone(row)), line: line({ kept: range(0, taken.length - 1), now: [taken.length - 1] }) }
        }
        let best = -1
        for (const r of range(0, rows)) if (rest(r) && (best < 0 || (r + 1) * front[r] < (best + 1) * front[best])) best = r
        const number = (best + 1) * front[best]
        taken.push(number)
        yield { at: 'done', say: `${k - 1 ? `${k - 1} ${k === 2 ? 'card is' : 'cards are'} gone.` : 'No card has to be taken.'} The smallest front card is ${number}, and that is card ${k}.`, vars: { answer: number }, table: table(rows, cols, { kept: where(rows, cols, (x, r, c) => c + 1 < front[r]), good: [[best, front[best] - 1]] }), line: line({ kept: range(0, k - 1), good: [k - 1] }) }
        return number
      },
      code: {
        python: `
import heapq

def card_number(rows, cols, k):
    fronts = [(row, row) for row in range(1, rows + 1)]   #@ begin
    for _ in range(k - 1):
        number, row = fronts[0]                           #@ take
        after = number + row if number < row * cols else float('inf')   #@ next
        heapq.heapreplace(fronts, (after, row))           #@ next
    return fronts[0][0]                                   #@ done
`,
        js: `
function cardNumber(rows, cols, k) {
  const front = [0], heap = [];
  for (let row = 1; row <= rows; row++) {
    front.push(row);                                      //@ begin
    heap.push(row);                                       //@ begin
  }
  for (let left = k - 1; left > 0; left--) {
    const row = heap[0], number = front[row];             //@ take
    front[row] = number < row * cols ? number + row : Infinity;   //@ next
    sink(heap, front);                                    //@ next
  }
  return front[heap[0]];                                  //@ done
}

// the row on top moves down until no smaller front lies below it
function sink(heap, front) {
  const row = heap[0];
  let at = 0;
  for (;;) {
    let low = 2 * at + 1;
    if (low >= heap.length) break;
    if (low + 1 < heap.length && front[heap[low + 1]] < front[heap[low]]) low++;
    if (front[heap[low]] >= front[row]) break;
    heap[at] = heap[low];
    at = low;
  }
  heap[at] = row;
}
`,
        java: `
import java.util.PriorityQueue;

class Solution {
  static long cardNumber(int rows, int cols, long k) {
    PriorityQueue<long[]> fronts = new PriorityQueue<>((a, b) -> Long.compare(a[0], b[0]));
    for (long row = 1; row <= rows; row++) fronts.add(new long[] { row, row });   //@ begin
    for (long left = k - 1; left > 0; left--) {
      long[] card = fronts.poll();                        //@ take
      card[0] = card[0] < card[1] * cols ? card[0] + card[1] : Long.MAX_VALUE;   //@ next
      fronts.add(card);                                   //@ next
    }
    return fronts.peek()[0];                              //@ done
  }
}
`,
        cpp: `
#include <climits>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

long long cardNumber(int rows, int cols, long long k) {
  using Card = pair<long long, long long>;
  priority_queue<Card, vector<Card>, greater<Card>> fronts;
  for (long long row = 1; row <= rows; row++) fronts.push({row, row});   //@ begin
  for (long long left = k - 1; left > 0; left--) {
    auto [number, row] = fronts.top();                    //@ take
    fronts.pop();                                         //@ take
    fronts.push({number < row * cols ? number + row : LLONG_MAX, row});   //@ next
  }
  return fronts.top().first;                              //@ done
}
`,
      },
    },
    {
      id: 'guess-and-divide',
      name: 'Guess the number and count with divisions',
      time: 'O(r · log(r · c))', space: 'O(1)',
      growth: false,
      cost: 'r rows and c columns. 34 guesses are enough for 10 billion numbers, and each one needs one division per row. That makes 3.4 million divisions.',
      idea: [
        'Turn the question around. Instead of looking for card 11, take a number such as 6 and ask how many cards have 6 or less.',
        'Row 4 has the numbers 4, 8, 12 and so on, so 6 divided by 4 tells how many of them are at most 6: one. No row can give more than `cols`. Add up all rows, and the count is done without reading a single number of the table.',
        'The count never falls when the number grows. So halve: if at least `k` cards are at or below the guess, the answer is the guess or smaller, otherwise it is larger.',
      ],
      right: 'The search ends at the smallest number `x` that has at least `k` cards at or below it. For `x − 1` there were fewer than `k`, so the count has grown at `x`. It only grows if `x` itself is on a card. That is why `x` stands in the table, although nobody has looked there, and card `k` is one of the cards with `x`.',
      use: 'When a number with a certain place is asked for among far too many, and it is easy to count how many are at most x.',
      views: { range: { type: 'line', label: 'numbers that are still possible' }, table: { type: 'grid', label: 'cards at or below the guess' }, counts: { type: 'grid', label: 'how many of them in each row' } },
      *steps({ rows, cols, k }) {
        const top = rows * cols, tell = (each, tone = {}) => ({ rows: [each], left: ['cards'], top: range(1, rows + 1).map((r) => `row ${r}`), tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.map((c) => [0, c])])) }), none = tell(Array(rows).fill(''))
        let lo = 1, hi = top, round = 0
        const line = (points, at, tone = {}) => ({ from: 1, to: Math.max(2, top), points: [...new Set(points)], at, span: lo < hi ? { open: [lo, hi] } : {}, tone })
        yield { at: 'begin', say: `The smallest number is 1, the largest ${rows} · ${cols} = ${top}. Card ${k} lies somewhere between.`, vars: { k, lo, hi }, range: line([lo, hi], lo < hi ? { lo, hi } : { lo }), table: table(rows, cols), counts: none }
        while (lo < hi) {
          const guess = Math.floor((lo + hi) / 2), each = perRow(rows, cols, guess), count = sum(each), ok = count >= k, cut = range(0, rows).filter((r) => Math.floor(guess / (r + 1)) > cols)
          round++
          if (round < 3) yield { at: ['guess', 'count'], say: `Guess ${guess}. Divide it by each row: ${and(range(1, Math.min(rows, 6) + 1).map((r) => Math.floor(guess / r)))}${rows > 6 ? ' and so on' : ''}. ${cut.length ? `A row has only ${cols}, so ${cut.length === 1 ? `row ${cut[0] + 1} gives` : 'the first rows give'} ${cols}.` : 'No row is too short for that.'}`, vars: { guess, count }, range: line([lo, guess, hi], { guess }, { now: [guess] }), table: table(rows, cols, { now: where(rows, cols, (x) => x <= guess) }), counts: tell(each, { now: range(0, rows) }) }
          if (ok) hi = guess
          else lo = guess + 1
          const there = where(rows, cols, (x) => x === guess).length
          yield { at: round < 3 ? (ok ? 'down' : 'up') : ['guess', 'count', ok ? 'down' : 'up'], say: `${round < 3 ? '' : `Guess ${guess}. `}${count} ${count === 1 ? 'card is' : 'cards are'} at most ${guess}, ${ok ? 'and that is enough' : 'too few'} for card ${k}. ${ok ? `So the answer is ${guess} or smaller.${round > 2 && !there ? ` But there is no ${guess} in the table.` : ''}` : `So it is at least ${lo}.`}`, vars: { guess, count, lo, hi }, range: line([lo, guess, hi], lo < hi ? { lo, hi } : { lo }, ok ? { good: [guess] } : { bad: [guess] }), table: table(rows, cols, { [ok ? 'good' : 'bad']: where(rows, cols, (x) => x <= guess) }), counts: tell(each, { [ok ? 'good' : 'bad']: range(0, rows) }) }
        }
        const below = sum(perRow(rows, cols, lo - 1)), same = where(rows, cols, (x) => x === lo)
        yield { at: 'done', say: `Only ${lo} is left. ${below} ${below === 1 ? 'card is' : 'cards are'} smaller, and the ${same.length === 1 ? `next one is the ${lo}` : `next ${same.length} have a ${lo}`}. So card ${k} is a ${lo}.`.replace('0 cards are smaller', 'No card is smaller'), vars: { lo, hi }, range: line([lo], { lo }, { good: [lo] }), table: table(rows, cols, { kept: where(rows, cols, (x) => x < lo), good: same }), counts: none }
        return lo
      },
      code: {
        python: `
def card_number(rows, cols, k):
    lo, hi = 1, rows * cols                          #@ begin
    while lo < hi:
        guess = (lo + hi) // 2                       #@ guess
        count = 0
        for row in range(1, rows + 1):
            count += min(cols, guess // row)         #@ count
        if count >= k:
            hi = guess                               #@ down
        else:
            lo = guess + 1                           #@ up
    return lo                                        #@ done
`,
        js: `
function cardNumber(rows, cols, k) {
  let lo = 1, hi = rows * cols;                      //@ begin
  while (lo < hi) {
    const guess = Math.floor((lo + hi) / 2);         //@ guess
    let count = 0;
    for (let row = 1; row <= rows; row++) {
      count += Math.min(cols, Math.floor(guess / row));   //@ count
    }
    if (count >= k) hi = guess;                      //@ down
    else lo = guess + 1;                             //@ up
  }
  return lo;                                         //@ done
}
`,
        java: `
class Solution {
  static long cardNumber(int rows, int cols, long k) {
    long lo = 1, hi = (long) rows * cols;            //@ begin
    while (lo < hi) {
      long guess = (lo + hi) / 2;                    //@ guess
      long count = 0;
      for (int row = 1; row <= rows; row++) {
        count += Math.min(cols, guess / row);        //@ count
      }
      if (count >= k) hi = guess;                    //@ down
      else lo = guess + 1;                           //@ up
    }
    return lo;                                       //@ done
  }
}
`,
        cpp: `
#include <algorithm>
using namespace std;

long long cardNumber(int rows, int cols, long long k) {
  long long lo = 1, hi = (long long)rows * cols;     //@ begin
  while (lo < hi) {
    long long guess = (lo + hi) / 2;                 //@ guess
    long long count = 0;
    for (int row = 1; row <= rows; row++) {
      count += min<long long>(cols, guess / row);    //@ count
    }
    if (count >= k) hi = guess;                      //@ down
    else lo = guess + 1;                             //@ up
  }
  return lo;                                         //@ done
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the largest number with so many cards',
      js: `
function cardNumber(rows, cols, k) {
  let lo = 1, hi = rows * cols + 1;
  while (lo < hi) {
    const guess = Math.floor((lo + hi + 1) / 2);
    let below = 0;
    for (let row = 1; row <= rows; row++) below += Math.min(cols, Math.floor((guess - 1) / row));
    if (below <= k) lo = guess;
    else hi = guess - 1;
  }
  return lo - 1;
}
`,
    },
    {
      name: 'Counts only what is below the guess',
      js: `
function cardNumber(rows, cols, k) {
  let lo = 1, hi = rows * cols;
  while (lo < hi) {
    const guess = Math.floor((lo + hi) / 2);
    let count = 0;
    for (let row = 1; row <= rows; row++) count += Math.min(cols, Math.floor((guess - 1) / row));
    if (count >= k) hi = guess;
    else lo = guess + 1;
  }
  return lo;
}
`,
    },
    {
      name: 'Forgets that a row ends',
      js: `
function cardNumber(rows, cols, k) {
  let lo = 1, hi = rows * cols;
  while (lo < hi) {
    const guess = Math.floor((lo + hi) / 2);
    let count = 0;
    for (let row = 1; row <= rows; row++) count += Math.floor(guess / row);
    if (count >= k) hi = guess;
    else lo = guess + 1;
  }
  return lo;
}
`,
    },
    {
      name: 'Counts equal numbers once',
      js: `
function cardNumber(rows, cols, k) {
  const seen = new Set();
  for (let row = 1; row <= Math.min(rows, 300); row++) {
    for (let col = 1; col <= Math.min(cols, 300); col++) seen.add(row * col);
  }
  const line = [...seen].sort((a, b) => a - b);
  return line[Math.min(k, line.length) - 1];
}
`,
    },
    {
      name: 'Keeps the largest number in 32 bits',
      js: `
function cardNumber(rows, cols, k) {
  let lo = 1, hi = (rows * cols) | 0;
  while (lo < hi) {
    const guess = Math.floor((lo + hi) / 2);
    let count = 0;
    for (let row = 1; row <= rows; row++) count += Math.min(cols, Math.floor(guess / row));
    if (count >= k) hi = guess;
    else lo = guess + 1;
  }
  return lo;
}
`,
    },
    {
      name: 'Reads the table row by row',
      js: `
function cardNumber(rows, cols, k) {
  const row = Math.floor((k - 1) / cols), col = (k - 1) % cols;
  return (row + 1) * (col + 1);
}
`,
    },
  ],
  mistakes: [
    { title: 'Giving back a number that is on no card', text: 'For 6 and for 7 the count is 11, as there is no 7 in the table. Only the smallest number with enough cards is right. Whoever keeps the largest one ends in a gap.', wrong: 'Takes the largest number with so many cards', shows: { rows: 4, cols: 5, k: 11 } },
    { title: 'Counting only what is below the guess', text: 'The cards with the guess itself belong to the count. Without them the search goes on past the right number, to the next one that has enough cards below it.', wrong: 'Counts only what is below the guess', shows: { rows: 3, cols: 6, k: 12 } },
    { title: 'Forgetting that a row ends', text: 'Dividing 4 by row 1 says four, but if the table has a single column, row 1 has one number. No row can give more than it is long.', wrong: 'Forgets that a row ends', shows: { rows: 6, cols: 1, k: 4 } },
    { title: 'Counting equal numbers once', text: 'Four stands in this table as 1 · 4, 2 · 2 and 4 · 1. Those are three cards, and each of them moves the others one place further.', wrong: 'Counts equal numbers once', shows: { rows: 4, cols: 5, k: 11 } },
    { title: 'Multiplying in 32 bits', text: 'The largest number has 11 digits, and so has the number of cards. In Java and C++ `rows * cols` is worked out in 32 bits as long as both are an int, in JavaScript `>> 1` cuts numbers down.' },
  ],
  questions: [
    { q: 'Why does the answer always stand in the table?', a: 'The count only changes at numbers that are on a card. The search stops at the smallest number whose count reaches k, so the count has just changed there.' },
    { q: 'Rows and columns can be very different. Does that help?', a: 'Yes. The table with rows and columns swapped has the same cards. So let the smaller side be the rows, and a table with 3 rows needs 3 divisions per guess.' },
    { q: 'How do you find the k-th largest card?', a: 'It is card `rows · cols − k + 1` from the other end. Nothing else changes.' },
    { q: 'And if the headings are not 1, 2, 3 but any sorted numbers?', a: 'Then a division does not tell the count any more. Halve within each row, or walk from the top right corner down and to the left, as in any table whose rows and columns are sorted.' },
    { q: 'Can the count be done faster than row by row?', a: 'For small guesses many rows give the same quotient, and whole groups of them can be added at once. Then a guess x takes about 2 · √x steps. For guesses in the billions that is no gain here.' },
  ],
  related: ['k-th-smallest-in-a-sorted-grid', 'how-many-divisors-has-every-number', 'k-th-smallest-pair-difference', 'full-rows-from-n-pins'],
}
