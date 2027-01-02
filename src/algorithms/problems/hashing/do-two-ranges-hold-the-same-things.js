const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const part = (list, a, b) => list.slice(a, b + 1)
const alike = (x, y) => [...x].sort((a, b) => a - b).join() === [...y].sort((a, b) => a - b).join()
const low = (i) => i & -i

// Small numbers for the picture that look rolled: rolled again until they tell all questions of this input apart.
function rollFor(shelf, orders) {
  const kinds = [...new Set([...shelf, ...orders.filter((o) => o.length === 2).map(([, kind]) => kind)])]
  for (let t = 1; ; t++) {
    const number = new Map(kinds.map((kind, i) => [kind, 21 + (((i + 2) * (i + 2) * (i + 5) * 37 + i * 53 + 91) * t) % 277])), now = [...shelf]
    const sum = (a, b) => part(now, a, b).reduce((s, kind) => s + number.get(kind), 0)
    const fits = orders.every((o) => { if (o.length === 2) { now[o[0]] = o[1]; return true } const [a, b, c, d] = o; return (sum(a, b) === sum(c, d)) === alike(part(now, a, b), part(now, c, d)) })
    if (fits && new Set(number.values()).size === kinds.length) return number
  }
}
// The cells of the tree as bars over the places that they add up, from place i - low(i) to place i - 1.
const treeOf = (cells, tone = {}) => ({
  bars: cells.map((sum, k) => [k + 1 - low(k + 1), k + 1, `${sum}`]), row: cells.map((_, k) => Math.log2(low(k + 1))),
  tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.map((i) => i - 1)])),
})
// The cells that make up the sum of the first `count` places.
const cellsOf = (count) => { const out = []; for (let i = count; i > 0; i -= low(i)) out.push(i); return out }

export default {
  rank: 2009,
  title: 'Do two ranges hold the same things',
  also: ['range anagram queries with updates', 'compare two subarrays as multisets', 'same multiset in two ranges', 'range permutation check'],
  level: 'hard',
  sections: ['range-queries'],
  parts: { hashing: 'random-fingerprints' },
  tags: ['randomness', 'fenwick tree', 'hash map', 'prefix sums'],
  topics: ['hash-tables', 'fenwick-trees', 'arrays'],
  about: 'Do two stretches of a shelf hold the same tins, each kind equally often? Answer it many times while single tins are exchanged.',

  task: [
    'On a long shelf stands one tin next to the other. `shelf` says for each place what kind of tin stands there, as a number. The places count from 0.',
    'Then come `orders`, one after the other. An order with two numbers, `[place, kind]`, takes the tin at this place away and puts one of this kind there. An order with four numbers, `[a, b, c, d]`, asks a question: do the places `a` to `b` hold the same tins as the places `c` to `d`, each kind equally often, in any order?',
    'Return true or false for each question. Both ends belong to a range, and the two ranges may overlap.',
  ],
  call: {
    name: 'sameTins',
    takes: {
      shelf: { type: 'int[]', label: 'Shelf', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 8 },
      orders: { type: 'int[][]', label: 'Orders', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 4 },
    },
    gives: 'bool[]',
    valid: ({ shelf, orders }) => {
      const n = shelf.length
      for (const o of orders) {
        if (o.length !== 2 && o.length !== 4) return 'An order has two numbers, place and kind, or four, the ends of two ranges.'
        if (o.length === 2 ? o[0] >= n : o.some((x) => x >= n)) return `The places go from 0 to ${n - 1}.`
        if (o.length === 2 ? o[1] < 1 : o[0] > o[1] || o[2] > o[3]) return o.length === 2 ? 'The kinds begin with 1.' : 'A range begins at its smaller end.'
      }
    },
  },
  examples: [
    { in: { shelf: [5, 2, 5, 3, 4, 2, 5, 5], orders: [[0, 2, 5, 7], [0, 1, 3, 4], [4, 5], [1, 3, 3, 5]] }, out: [true, false, true], why: '5, 2, 5 and 2, 5, 5 are the same tins. 5, 2 and 3, 4 are not. After the exchange the fifth tin is a 5, and 2, 5, 3 meets 3, 5, 2.' },
    { in: { shelf: [1, 1, 2, 2], orders: [[0, 1, 2, 3], [0, 3, 0, 3], [0, 0, 0, 1]] }, out: [false, true, false], why: 'Two tins of kind 1 are not two of kind 2. A range always equals itself. And one tin is not the same as two.' },
  ],
  limits: [
    { is: '1 to 100,000 tins and 1 to 100,000 orders', so: 'Looking at all tins of both ranges for every question can take 20 billion looks.' },
    { is: 'Kinds from 1 to 1,000,000,000', so: 'Counting all kinds in a list with one place each is out of the question.' },
  ],
  hints: [
    'Leave out the exchanges at first. What could you add up over a range so that the order does not matter, but each tin counts?',
    'Adding the kinds themselves fails: 5 and 2 make as much as 3 and 4. Give every kind a large random number and add those. Two ranges then agree in their sums only if they hold the same tins, as good as always.',
    'Sums over ranges, and single places that change: there is a tree for this that does both in about 17 steps. An exchange adds the difference between the new and the old number.',
  ],
  asks: {
    views: { shelf: { type: 'row', label: 'shelf' } },
    *steps({ shelf, orders }) {
      const now = [...shelf], [place, kind] = orders[2]
      const draw = (say, tone = {}, span = {}) => ({ say, shelf: { cells: [...now], tone, span } })
      yield draw('Eight tins on a shelf. The numbers are their kinds. The places count from 0.')
      yield draw('Places 0 to 2 and 5 to 7: both hold two tins of kind 5 and one of kind 2. That is true.', { good: [0, 1, 2, 5, 6, 7] }, { first: [0, 2], second: [5, 7] })
      yield draw('Places 0 to 1 and 3 to 4: 5 and 2 here, 3 and 4 there. That is false.', { bad: [0, 1, 3, 4] }, { first: [0, 1], second: [3, 4] })
      now[place] = kind
      yield draw('An order with two numbers changes the shelf: now a 5 stands at place 4.', { now: [4] })
      yield draw('Places 1 to 3 and 3 to 5 hold 2, 3 and 5 each. That place 3 belongs to both does no harm: true.', { good: range(1, 6) }, { first: [1, 3], second: [3, 5] })
    },
  },
  hidden: [
    { name: 'One tin', in: { shelf: [6], orders: [[0, 0, 0, 0]] }, breaks: 'A range of one place, where the first place is the last one as well. Code that stops before the end sees no tin at all.' },
    { name: 'Equal sums', in: { shelf: [1, 4, 2, 3], orders: [[0, 1, 2, 3], [0, 0, 1, 1]] }, breaks: 'Adding the kinds themselves: 1 + 4 is as much as 2 + 3.', catches: ['Adds the kinds themselves'] },
    { name: 'Equal squares too', in: { shelf: [1, 6, 8, 2, 4, 9], orders: [[0, 2, 3, 5], [0, 9], [1, 4], [2, 2], [0, 2, 3, 5]] }, breaks: 'Adding up the squares of the kinds as well. 1, 6, 8 and 2, 4, 9 both make 15, and their squares both make 101.', catches: ['Adds the kinds and their squares', 'Adds the kinds themselves', 'Forgets the exchanges'] },
    { name: 'Two pairs', in: { shelf: [7, 7, 9, 9], orders: [[0, 1, 2, 3], [0, 0, 2, 2]] }, breaks: 'Joining random numbers with XOR. Two equal ones cancel out, so a pair of 7 looks like a pair of 9.', catches: ['Joins the random numbers with XOR'] },
    { name: 'The same kinds, not equally often', in: { shelf: [3, 3, 8, 8, 8, 3], orders: [[0, 2, 3, 5], [0, 1, 2, 3]] }, breaks: 'Comparing only which kinds there are. 3, 3, 8 and 8, 8, 3 have the same two kinds in other numbers.', catches: ['Compares which kinds there are, not how many', 'Joins the random numbers with XOR'] },
    { name: 'Exchanged and asked again', in: { shelf: [5, 6, 5, 6], orders: [[0, 1, 2, 3], [2, 4], [3, 7], [0, 1, 2, 3], [0, 7], [1, 4], [0, 1, 2, 3]] }, breaks: 'Forgetting an exchange. The same question comes three times, and its answer changes twice. In between 5 and 6 meet 4 and 7, which even have the same sum.', catches: ['Forgets the exchanges', 'Adds the kinds themselves'] },
    { name: 'Exchanged for the same kind', in: { shelf: [4, 4, 4], orders: [[1, 4], [0, 0, 1, 1], [1, 2, 0, 1]] }, breaks: 'Adding the new number without taking the old one away. The second tin then counts twice.', catches: ['Leaves the old tin in the sum'] },
    { name: 'A new kind comes late', in: { shelf: [1000000000, 1], orders: [[1, 999999999], [0, 1, 0, 1], [0, 999999999], [0, 0, 1, 1], [1, 1, 0, 1]] }, breaks: 'Rolling numbers only for the kinds that stand on the shelf at the start. 999,999,999 arrives with an order.', catches: ['Forgets the exchanges'] },
    { name: 'Backwards', in: { shelf: [1, 2, 3, 3, 2, 1], orders: [[0, 2, 3, 5], [0, 4, 1, 5], [0, 5, 0, 2]] }, breaks: 'Comparing the tins place by place. 1, 2, 3 and 3, 2, 1 are the same tins.', catches: ['Compares place by place'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Sorting both ranges for each question: 50,000 questions with up to 200,000 tins each.', catches: ['totals-anew: js, python', 'sort-both'], near: ['totals-anew: java, cpp'] },
    { name: 'Largest size, two halves like a mirror', size: 100000, make: (r, n) => {
      const h = Math.floor(n / 2), half = r.ints(h, 1, 500000000), orders = []
      for (let k = 0; orders.length + 4 <= n; k++) { const p = r.int(0, h - 1), a = r.int(0, p), b = r.int(p, h - 1), ask = [a, b, 2 * h - 1 - b, 2 * h - 1 - a]; orders.push([p, 1000000000 - k], ask, [2 * h - 1 - p, 1000000000 - k], ask) }
      return { shelf: [...half, ...[...half].reverse()], orders }
    }, want: ({ orders }) => orders.filter((o) => o.length === 4).map((_, i) => i % 2 === 1), breaks: 'Working all totals out anew after each exchange. There are 50,000 exchanges, and each one is asked about at once.', catches: ['totals-anew: js, python', 'sort-both', 'Compares place by place'], near: ['totals-anew: java, cpp'] },
    { name: 'Largest size, all exchanges at the front', size: 100000, make: (r, n) => {
      const shelf = r.ints(n, 1, 500000000), m = Math.max(1, Math.min(10, n >> 1)), end = shelf.slice(n - m), orders = []
      for (let k = 0; orders.length + m < n; k++) orders.push(...range(0, m).map((j) => [j, k % 2 && !j ? 1000000000 - k : end[(j + k) % m]]), [0, m - 1, n - m, n - 1])
      return { shelf, orders }
    }, want: ({ orders }) => orders.filter((o) => o.length === 4).map((_, i) => i % 2 === 0), breaks: 'Working all totals out anew after each exchange. More than 90,000 exchanges lie in the first ten places, so nearly all totals change every time.', catches: ['totals-anew', 'Compares place by place'] },
    { name: 'Largest size, one kind only', size: 100000, make: (r, n) => ({ shelf: Array(n).fill(1000000000), orders: r.list(n, () => { const long = r.int(1, n), a = r.int(0, n - long), c = r.int(0, n - long); return [a, a + long - 1, c, c + long - (c && r.chance(0.5) ? 0 : 1)].map((x) => Math.min(x, n - 1)) }) }), want: ({ orders }) => orders.map(([a, b, c, d]) => b - a === d - c), breaks: 'XOR once more: 1,000 equal tins cancel out just like 2 do, and only the length tells these ranges apart.', catches: ['sort-both'] },
  ],
  random: (r, n = 0) => {
    const size = n || r.int(1, 8), kinds = n ? 1000000000 : r.int(1, 4), shelf = r.ints(size, 1, kinds)
    const ask = () => { const long = r.int(1, size), a = r.int(0, size - long), c = r.chance(0.3) ? a : r.int(0, size - long); return n || r.chance(0.8) ? [a, a + long - 1, c, c + long - 1] : [a, a + long - 1, r.int(0, c), c] }
    return { shelf, orders: r.list(n || r.int(1, 4), () => (r.chance(n ? 0.5 : 0.3) ? [r.int(0, size - 1), r.int(1, kinds)] : ask())) }
  },

  approaches: [
    {
      id: 'sort-both',
      name: 'Sort both ranges and compare',
      time: 'O(q · n log n)', space: 'O(n)',
      growth: false,
      cost: 'Each of the q questions copies and sorts up to n tins for each of the two ranges. An exchange costs one step. With 1,000 tins and 1,000 questions that is about 20 million steps.',
      idea: [
        'Keep the shelf as a list. An exchange writes a new kind into one place.',
        'For a question copy both ranges and sort the copies. If the ranges hold the same tins, the sorted copies are equal from the first entry to the last.',
      ],
      right: 'Sorting changes the order and nothing else. All ways to arrange the same tins lead to one sorted row, and two different collections differ somewhere in it.',
      use: 'For short ranges. It is exact and needs nothing prepared.',
      views: { shelf: { type: 'row', label: 'shelf' }, left: { type: 'row', label: 'first range, sorted', index: false }, right: { type: 'row', label: 'second range, sorted', index: false } },
      *steps({ shelf, orders }) {
        const now = [...shelf], answers = []
        yield { at: 'begin', say: 'Nothing is prepared. Each question is worked out on its own. The places count from 0.', vars: {}, shelf: { cells: [...now] }, left: { cells: [] }, right: { cells: [] } }
        for (const order of orders) {
          if (order.length === 2) {
            const [place, kind] = order, old = now[place]
            now[place] = kind
            yield { at: 'change', say: `Place ${place} gets kind ${kind}${old === kind ? ', the same as before' : ` instead of ${old}`}.`, vars: { place, kind }, shelf: { cells: [...now], tone: { now: [place] } }, left: { cells: [] }, right: { cells: [] } }
            continue
          }
          const [a, b, c, d] = order, left = part(now, a, b).sort((x, y) => x - y), right = part(now, c, d).sort((x, y) => x - y), same = alike(left, right), at = left.findIndex((x, i) => x !== right[i])
          answers.push(same)
          yield { at: ['sort', 'compare'], say: same ? `Places ${a} to ${b} and ${c} to ${d}: both sorted rows read ${left.join(', ')}. True.` : left.length !== right.length ? `Places ${a} to ${b} hold ${left.length} and places ${c} to ${d} hold ${right.length}. That cannot be the same: false.` : `Places ${a} to ${b} and ${c} to ${d}: the sorted rows differ, ${left[at]} against ${right[at]}. False.`, vars: { a, b, c, d }, shelf: { cells: [...now], span: { first: [a, b], second: [c, d] } }, left: { cells: left, tone: same ? { good: range(0, left.length) } : at >= 0 ? { bad: [at] } : {} }, right: { cells: right, tone: same ? { good: range(0, right.length) } : at >= 0 && at < right.length ? { bad: [at] } : {} } }
        }
        yield { at: 'end', say: `All orders are done. ${answers.length === 1 ? 'There was one question' : `There were ${answers.length} questions`}.`, vars: {} }
        return answers
      },
      code: {
        python: `
def same_tins(shelf, orders):
    now, answers = list(shelf), []             #@ begin
    for order in orders:
        if len(order) == 2:
            now[order[0]] = order[1]           #@ change
        else:
            a, b, c, d = order
            left = sorted(now[a:b + 1])        #@ sort
            right = sorted(now[c:d + 1])       #@ sort
            answers.append(left == right)      #@ compare
    return answers                             #@ end
`,
        js: `
function sameTins(shelf, orders) {
  const now = [...shelf], answers = [];                          //@ begin
  for (const order of orders) {
    if (order.length === 2) {
      now[order[0]] = order[1];                                  //@ change
    } else {
      const [a, b, c, d] = order;
      const left = now.slice(a, b + 1).sort((x, y) => x - y);    //@ sort
      const right = now.slice(c, d + 1).sort((x, y) => x - y);   //@ sort
      answers.push(left.length === right.length && left.every((x, i) => x === right[i]));  //@ compare
    }
  }
  return answers;                                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean[] sameTins(int[] shelf, int[][] orders) {
    int[] now = shelf.clone();                                   //@ begin
    boolean[] answers = new boolean[orders.length];              //@ begin
    int asked = 0;                                               //@ begin
    for (int[] order : orders) {
      if (order.length == 2) {
        now[order[0]] = order[1];                                //@ change
      } else {
        int[] left = Arrays.copyOfRange(now, order[0], order[1] + 1);    //@ sort
        int[] right = Arrays.copyOfRange(now, order[2], order[3] + 1);   //@ sort
        Arrays.sort(left);                                       //@ sort
        Arrays.sort(right);                                      //@ sort
        answers[asked++] = Arrays.equals(left, right);           //@ compare
      }
    }
    return Arrays.copyOf(answers, asked);                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<bool> sameTins(const vector<int>& shelf, const vector<vector<int>>& orders) {
  vector<int> now = shelf;                                       //@ begin
  vector<bool> answers;                                          //@ begin
  for (const auto& order : orders) {
    if (order.size() == 2) {
      now[order[0]] = order[1];                                  //@ change
    } else {
      vector<int> left(now.begin() + order[0], now.begin() + order[1] + 1);    //@ sort
      vector<int> right(now.begin() + order[2], now.begin() + order[3] + 1);   //@ sort
      sort(left.begin(), left.end());                            //@ sort
      sort(right.begin(), right.end());                          //@ sort
      answers.push_back(left == right);                          //@ compare
    }
  }
  return answers;                                                //@ end
}
`,
      },
    },
    {
      id: 'totals-anew',
      name: 'Add random numbers, totals anew after each exchange',
      time: 'O(q + c · n)', space: 'O(n)',
      growth: false,
      cost: 'A question takes four looks at the totals, whatever the ranges are. But each of the c exchanges changes up to n totals, and that is what makes it slow.',
      idea: [
        'Roll a large random number for each kind of tin. The sum of these numbers over a range does not care about the order, and every single tin goes into it.',
        'With running totals from the left such a sum is one subtraction: the total behind the range minus the total in front of it.',
        'After an exchange the totals behind this place are wrong. Work them out again.',
      ],
      right: 'The same tins give the same sum in any order. If the collections differ, some kind is there d times more on one side. Then d times its random number would have to hit one certain value. Of the 2⁶⁴ numbers it could have been, at most d do that, and d is at most 100,000. That is less than one chance in 180 trillion.',
      use: 'When the shelf never changes, or only now and then. Without exchanges nothing is faster.',
      views: { shelf: { type: 'row', label: 'shelf' }, numbers: { type: 'row', label: 'random number of each kind', index: false }, totals: { type: 'row', label: 'total of the first 0, 1, 2 … tins' } },
      *steps({ shelf, orders }) {
        const number = rollFor(shelf, orders), now = [...shelf], answers = []
        const numbers = () => now.map((kind) => number.get(kind)), totals = () => numbers().reduce((list, x) => [...list, list.at(-1) + x], [0])
        yield { at: 'begin', say: 'Equal tins get equal random numbers. Here they are small, in the code they have up to 64 bits.', vars: {}, shelf: { cells: [...now] }, numbers: { cells: numbers() }, totals: { cells: totals().map((t, i) => (i ? null : t)) } }
        yield { at: 'build', say: 'Add them up from the left. Each total covers all tins in front of it. The places count from 0.', vars: {}, totals: { cells: totals(), tone: { now: range(1, now.length + 1) } } }
        for (const order of orders) {
          if (order.length === 2) {
            const [place, kind] = order
            now[place] = kind
            yield { at: ['change', 'build'], say: `Place ${place} gets kind ${kind} with the number ${number.get(kind)}. ${now.length - place === 1 ? 'The last total has' : `The ${now.length - place} totals behind it have`} to be added up again.`, vars: { place, kind }, shelf: { cells: [...now], tone: { now: [place] } }, numbers: { cells: numbers(), tone: { now: [place] } }, totals: { cells: totals(), tone: { bad: range(place + 1, now.length + 1) } } }
            continue
          }
          const [a, b, c, d] = order, t = totals(), left = t[b + 1] - t[a], right = t[d + 1] - t[c], same = left === right
          answers.push(same)
          yield { at: ['sums', 'compare'], say: `Places ${a} to ${b}: ${t[b + 1]} − ${t[a]} = ${left}. Places ${c} to ${d}: ${t[d + 1]} − ${t[c]} = ${right}. ${same ? 'Equal, so true.' : 'Not equal, so false.'}`, vars: { left, right, same }, shelf: { cells: [...now], span: { first: [a, b], second: [c, d] } }, numbers: { cells: numbers(), tone: { [same ? 'good' : 'bad']: [...new Set([...range(a, b + 1), ...range(c, d + 1)])] } }, totals: { cells: t, tone: { pair: [a, b + 1], now: [c, d + 1] } } }
        }
        yield { at: 'end', say: `All orders are done. Each question took two subtractions, but each exchange a walk.`, vars: {} }
        return answers
      },
      code: {
        python: `
import random

def same_tins(shelf, orders):
    number, numbers, answers = {}, [], []          #@ begin
    for kind in shelf:
        if kind not in number:
            number[kind] = random.getrandbits(64)  #@ begin
        numbers.append(number[kind])               #@ begin
    totals = [0] * (len(shelf) + 1)                #@ begin

    def add_up(start):
        for i in range(start, len(numbers)):
            totals[i + 1] = totals[i] + numbers[i]     #@ build

    add_up(0)
    for order in orders:
        if len(order) == 2:
            place, kind = order
            if kind not in number:
                number[kind] = random.getrandbits(64)
            numbers[place] = number[kind]          #@ change
            add_up(place)
        else:
            a, b, c, d = order
            left = totals[b + 1] - totals[a]       #@ sums
            right = totals[d + 1] - totals[c]      #@ sums
            answers.append(left == right)          #@ compare
    return answers                                 #@ end
`,
        js: `
function sameTins(shelf, orders) {
  const number = new Map(), answers = [];          //@ begin
  const numberOf = (kind) => {
    if (!number.has(kind)) number.set(kind, Math.floor(Math.random() * 2 ** 36));
    return number.get(kind);
  };
  const numbers = shelf.map(numberOf);             //@ begin
  const totals = new Array(shelf.length + 1).fill(0);    //@ begin
  const addUp = (start) => {
    for (let i = start; i < numbers.length; i++) {
      totals[i + 1] = totals[i] + numbers[i];      //@ build
    }
  };
  addUp(0);
  for (const order of orders) {
    if (order.length === 2) {
      numbers[order[0]] = numberOf(order[1]);      //@ change
      addUp(order[0]);
    } else {
      const [a, b, c, d] = order;
      const left = totals[b + 1] - totals[a];      //@ sums
      const right = totals[d + 1] - totals[c];     //@ sums
      answers.push(left === right);                //@ compare
    }
  }
  return answers;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static void addUp(long[] numbers, long[] totals, int start) {
    for (int i = start; i < numbers.length; i++) {
      totals[i + 1] = totals[i] + numbers[i];      //@ build
    }
  }

  static boolean[] sameTins(int[] shelf, int[][] orders) {
    SplittableRandom random = new SplittableRandom();        //@ begin
    Map<Integer, Long> number = new HashMap<>();   //@ begin
    int n = shelf.length, asked = 0;               //@ begin
    long[] numbers = new long[n], totals = new long[n + 1];  //@ begin
    boolean[] answers = new boolean[orders.length];
    for (int i = 0; i < n; i++) {
      numbers[i] = number.computeIfAbsent(shelf[i], kind -> random.nextLong());    //@ begin
    }
    addUp(numbers, totals, 0);
    for (int[] order : orders) {
      if (order.length == 2) {
        numbers[order[0]] = number.computeIfAbsent(order[1], kind -> random.nextLong());  //@ change
        addUp(numbers, totals, order[0]);
      } else {
        long left = totals[order[1] + 1] - totals[order[0]];     //@ sums
        long right = totals[order[3] + 1] - totals[order[2]];    //@ sums
        answers[asked++] = left == right;          //@ compare
      }
    }
    return Arrays.copyOf(answers, asked);          //@ end
  }
}
`,
        cpp: `
#include <cstdint>
#include <random>
#include <unordered_map>
#include <vector>
using namespace std;

vector<bool> sameTins(const vector<int>& shelf, const vector<vector<int>>& orders) {
  mt19937_64 random(random_device{}());                    //@ begin
  unordered_map<int, uint64_t> number;                     //@ begin
  auto numberOf = [&](int kind) {
    if (!number.count(kind)) number[kind] = random();
    return number[kind];
  };
  int n = shelf.size();                                    //@ begin
  vector<uint64_t> numbers(n), totals(n + 1);              //@ begin
  for (int i = 0; i < n; i++) numbers[i] = numberOf(shelf[i]);   //@ begin
  auto addUp = [&](int start) {
    for (int i = start; i < n; i++) {
      totals[i + 1] = totals[i] + numbers[i];              //@ build
    }
  };
  addUp(0);
  vector<bool> answers;
  for (const auto& order : orders) {
    if (order.size() == 2) {
      numbers[order[0]] = numberOf(order[1]);              //@ change
      addUp(order[0]);
    } else {
      uint64_t left = totals[order[1] + 1] - totals[order[0]];   //@ sums
      uint64_t right = totals[order[3] + 1] - totals[order[2]];  //@ sums
      answers.push_back(left == right);                    //@ compare
    }
  }
  return answers;                                          //@ end
}
`,
      },
    },
    {
      id: 'fenwick',
      name: 'Keep the random sums in a Fenwick tree',
      time: 'O((n + q) log n)', space: 'O(n)',
      growth: false,
      cost: 'A walk through the tree touches at most 17 cells for 100,000 places. An exchange needs one such walk and a question four, so all orders together take a few million steps.',
      idea: [
        'The random numbers stay as they are. Only the place where they are added up changes: a Fenwick tree keeps sums of stretches of 1, 2, 4, 8 … places.',
        'The sum of the first places is put together from a few cells, at most one of each length. Two such sums and a subtraction give any range.',
        'An exchange changes the sum by the new number minus the old one. Only the cells that cover the place have to learn about it, again one of each length at most.',
      ],
      right: 'Each cell always holds the exact sum over its stretch, since every exchange is passed on to all cells that cover the place. So both sums of a question are the true sums of random numbers, and these agree for equal collections and, but for a chance in the trillions, only for those.',
      use: 'For questions and exchanges in any mixture. The same tree with any other number per tin answers many similar questions.',
      views: { shelf: { type: 'row', label: 'shelf' }, numbers: { type: 'row', label: 'random number of each kind', index: false }, tree: { type: 'intervals', label: 'cells of the tree over their places' } },
      *steps({ shelf, orders }) {
        const number = rollFor(shelf, orders), now = [...shelf], n = now.length, answers = [], tree = Array(n + 1).fill(0)
        const numbers = () => now.map((kind) => number.get(kind)), put = (place, change) => { const touched = []; for (let i = place + 1; i <= n; i += low(i)) { tree[i] += change; touched.push(i) } return touched }
        const sumOf = (count) => cellsOf(count).reduce((sum, i) => sum + tree[i], 0), cells = () => tree.slice(1)
        yield { at: 'begin', say: 'Equal tins get equal random numbers. All cells of the tree begin with 0.', vars: { n }, shelf: { cells: [...now] }, numbers: { cells: numbers() }, tree: treeOf(cells()) }
        now.forEach((kind, place) => put(place, number.get(kind)))
        yield { at: 'build', say: 'Put each number into the tree. Every cell adds up the places below its bar. They count from 0.', vars: { n }, numbers: { cells: numbers(), tone: { now: range(0, n) } }, tree: treeOf(cells(), { now: range(1, n + 1) }) }
        const ask = (a, b) => { const plus = cellsOf(b + 1), minus = cellsOf(a), both = plus.filter((i) => minus.includes(i)); return { plus: plus.filter((i) => !both.includes(i)), minus: minus.filter((i) => !both.includes(i)), sum: sumOf(b + 1) - sumOf(a) } }
        for (const order of orders) {
          if (order.length === 2) {
            const [place, kind] = order, old = now[place], change = number.get(kind) - number.get(old)
            now[place] = kind
            const touched = put(place, change)
            yield { at: 'change', say: `Place ${place} gets ${kind} for ${old}: ${number.get(kind)} − ${number.get(old)} = ${`${change}`.replace('-', '−')}. ${touched.length === 1 ? 'One cell covers this place and changes' : `Only the ${touched.length} cells that cover this place change`}.`, vars: { place, kind, change }, shelf: { cells: [...now], tone: { now: [place] } }, numbers: { cells: numbers(), tone: { now: [place] } }, tree: treeOf(cells(), { now: touched }) }
            continue
          }
          const [a, b, c, d] = order, left = ask(a, b), right = ask(c, d), same = left.sum === right.sum
          for (const [name, x, [from, to]] of [['first', left, [a, b]], ['second', right, [c, d]]]) {
            const ways = [...x.plus.map((i) => tree[i]), ...x.minus.map((i) => -tree[i])].map((v, i) => `${v < 0 ? (i ? ' − ' : '−') : i ? ' + ' : ''}${Math.abs(v)}`).join('')
            const how = x.plus.length + x.minus.length === 1 ? 'one cell covers them:' : `${ways} =`, end = name === 'first' ? '' : same ? `. Equal to ${left.sum}: true` : `. That is not ${left.sum}: false`
            if (name === 'second') answers.push(same)
            yield {
              at: name === 'first' ? 'first' : ['second', 'compare'], say: `${from === to ? `Place ${from}` : `Places ${from} to ${to}`}, ${how} ${x.sum}${end}.`, vars: { left: left.sum, ...(name === 'second' ? { right: right.sum, same } : {}) },
              shelf: { cells: [...now], span: { first: [a, b], second: [c, d] }, tone: name === 'first' ? { now: range(a, b + 1) } : { [same ? 'good' : 'bad']: [...new Set([...range(a, b + 1), ...range(c, d + 1)])] } },
              numbers: { cells: numbers(), tone: { now: range(from, to + 1) } }, tree: treeOf(cells(), { now: x.plus, bad: x.minus }),
            }
          }
        }
        yield { at: 'end', say: 'All orders are done, and none of them had to walk along the shelf.', vars: {}, shelf: { cells: [...now] }, numbers: { cells: numbers() }, tree: treeOf(cells()) }
        return answers
      },
      code: {
        python: `
import random

def same_tins(shelf, orders):
    n, number, answers = len(shelf), {}, []        #@ begin
    tree = [0] * (n + 1)                           #@ begin

    def number_of(kind):
        if kind not in number:
            number[kind] = random.getrandbits(64)
        return number[kind]

    def add(place, change):
        i = place + 1
        while i <= n:
            tree[i] += change
            i += i & -i

    def sum_of(count):
        total = 0
        while count > 0:
            total += tree[count]
            count -= count & -count
        return total

    now = list(shelf)
    for place, kind in enumerate(now):
        add(place, number_of(kind))                #@ build
    for order in orders:
        if len(order) == 2:
            place, kind = order
            add(place, number_of(kind) - number_of(now[place]))    #@ change
            now[place] = kind                      #@ change
        else:
            a, b, c, d = order
            left = sum_of(b + 1) - sum_of(a)       #@ first
            right = sum_of(d + 1) - sum_of(c)      #@ second
            answers.append(left == right)          #@ compare
    return answers                                 #@ end
`,
        js: `
function sameTins(shelf, orders) {
  const n = shelf.length, number = new Map(), answers = [];      //@ begin
  const tree = new Array(n + 1).fill(0);           //@ begin
  const numberOf = (kind) => {
    if (!number.has(kind)) number.set(kind, Math.floor(Math.random() * 2 ** 36));
    return number.get(kind);
  };
  const add = (place, change) => {
    for (let i = place + 1; i <= n; i += i & -i) tree[i] += change;
  };
  const sumOf = (count) => {
    let total = 0;
    for (let i = count; i > 0; i -= i & -i) total += tree[i];
    return total;
  };
  const now = [...shelf];
  for (let i = 0; i < n; i++) add(i, numberOf(now[i]));          //@ build
  for (const order of orders) {
    if (order.length === 2) {
      const [place, kind] = order;
      add(place, numberOf(kind) - numberOf(now[place]));         //@ change
      now[place] = kind;                           //@ change
    } else {
      const [a, b, c, d] = order;
      const left = sumOf(b + 1) - sumOf(a);        //@ first
      const right = sumOf(d + 1) - sumOf(c);       //@ second
      answers.push(left === right);                //@ compare
    }
  }
  return answers;                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static void add(long[] tree, int place, long change) {
    for (int i = place + 1; i < tree.length; i += i & -i) tree[i] += change;
  }

  static long sumOf(long[] tree, int count) {
    long total = 0;
    for (int i = count; i > 0; i -= i & -i) total += tree[i];
    return total;
  }

  static boolean[] sameTins(int[] shelf, int[][] orders) {
    SplittableRandom random = new SplittableRandom();        //@ begin
    Map<Integer, Long> number = new HashMap<>();   //@ begin
    int n = shelf.length, asked = 0;               //@ begin
    long[] tree = new long[n + 1];                 //@ begin
    long[] numbers = new long[n];                  //@ begin
    boolean[] answers = new boolean[orders.length];
    for (int i = 0; i < n; i++) {
      numbers[i] = number.computeIfAbsent(shelf[i], kind -> random.nextLong());
      add(tree, i, numbers[i]);                    //@ build
    }
    for (int[] order : orders) {
      if (order.length == 2) {
        long fresh = number.computeIfAbsent(order[1], kind -> random.nextLong());
        add(tree, order[0], fresh - numbers[order[0]]);          //@ change
        numbers[order[0]] = fresh;                 //@ change
      } else {
        long left = sumOf(tree, order[1] + 1) - sumOf(tree, order[0]);     //@ first
        long right = sumOf(tree, order[3] + 1) - sumOf(tree, order[2]);    //@ second
        answers[asked++] = left == right;          //@ compare
      }
    }
    return Arrays.copyOf(answers, asked);          //@ end
  }
}
`,
        cpp: `
#include <cstdint>
#include <random>
#include <unordered_map>
#include <vector>
using namespace std;

vector<bool> sameTins(const vector<int>& shelf, const vector<vector<int>>& orders) {
  mt19937_64 random(random_device{}());                    //@ begin
  unordered_map<int, uint64_t> number;                     //@ begin
  int n = shelf.size();                                    //@ begin
  vector<uint64_t> tree(n + 1);                            //@ begin
  auto numberOf = [&](int kind) {
    if (!number.count(kind)) number[kind] = random();
    return number[kind];
  };
  auto add = [&](int place, uint64_t change) {
    for (int i = place + 1; i <= n; i += i & -i) tree[i] += change;
  };
  auto sumOf = [&](int count) {
    uint64_t total = 0;
    for (int i = count; i > 0; i -= i & -i) total += tree[i];
    return total;
  };
  vector<int> now = shelf;
  for (int i = 0; i < n; i++) add(i, numberOf(now[i]));    //@ build
  vector<bool> answers;
  for (const auto& order : orders) {
    if (order.size() == 2) {
      int place = order[0], kind = order[1];
      add(place, numberOf(kind) - numberOf(now[place]));   //@ change
      now[place] = kind;                                   //@ change
    } else {
      uint64_t left = sumOf(order[1] + 1) - sumOf(order[0]);     //@ first
      uint64_t right = sumOf(order[3] + 1) - sumOf(order[2]);    //@ second
      answers.push_back(left == right);                    //@ compare
    }
  }
  return answers;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Adds the kinds themselves',
      js: `
function sameTins(shelf, orders) {
  const now = [...shelf], answers = [];
  const sum = (a, b) => {
    let total = 0;
    for (let i = a; i <= b; i++) total += now[i];
    return total;
  };
  for (const order of orders) {
    if (order.length === 2) now[order[0]] = order[1];
    else answers.push(order[1] - order[0] === order[3] - order[2] && sum(order[0], order[1]) === sum(order[2], order[3]));
  }
  return answers;
}
`,
    },
    {
      name: 'Adds the kinds and their squares',
      why: 'Equal sums of both sorts are rare by chance, so only a test made for it finds this.',
      js: `
function sameTins(shelf, orders) {
  const now = [...shelf], answers = [];
  const sums = (a, b) => {
    let plain = 0n, squares = 0n;
    for (let i = a; i <= b; i++) {
      const kind = BigInt(now[i]);
      plain += kind;
      squares += kind * kind;
    }
    return plain + ' ' + squares;
  };
  for (const order of orders) {
    if (order.length === 2) now[order[0]] = order[1];
    else answers.push(order[1] - order[0] === order[3] - order[2] && sums(order[0], order[1]) === sums(order[2], order[3]));
  }
  return answers;
}
`,
    },
    {
      name: 'Joins the random numbers with XOR',
      js: `
function sameTins(shelf, orders) {
  const now = [...shelf], answers = [], number = new Map();
  const mark = (a, b) => {
    let all = 0;
    for (let i = a; i <= b; i++) {
      if (!number.has(now[i])) number.set(now[i], Math.floor(Math.random() * 2 ** 31));
      all ^= number.get(now[i]);
    }
    return all;
  };
  for (const order of orders) {
    if (order.length === 2) now[order[0]] = order[1];
    else answers.push(order[1] - order[0] === order[3] - order[2] && mark(order[0], order[1]) === mark(order[2], order[3]));
  }
  return answers;
}
`,
    },
    {
      name: 'Compares which kinds there are, not how many',
      js: `
function sameTins(shelf, orders) {
  const now = [...shelf], answers = [];
  for (const order of orders) {
    if (order.length === 2) {
      now[order[0]] = order[1];
      continue;
    }
    const left = new Set(now.slice(order[0], order[1] + 1)), right = new Set(now.slice(order[2], order[3] + 1));
    answers.push(left.size === right.size && [...left].every((kind) => right.has(kind)));
  }
  return answers;
}
`,
    },
    {
      name: 'Leaves the old tin in the sum',
      js: `
function sameTins(shelf, orders) {
  const number = new Map(), answers = [];
  const numberOf = (kind) => {
    if (!number.has(kind)) number.set(kind, Math.floor(Math.random() * 2 ** 36));
    return number.get(kind);
  };
  const numbers = shelf.map(numberOf);
  const sum = (a, b) => {
    let total = 0;
    for (let i = a; i <= b; i++) total += numbers[i];
    return total;
  };
  for (const order of orders) {
    if (order.length === 2) numbers[order[0]] += numberOf(order[1]);
    else answers.push(sum(order[0], order[1]) === sum(order[2], order[3]));
  }
  return answers;
}
`,
    },
    {
      name: 'Forgets the exchanges',
      js: `
function sameTins(shelf, orders) {
  const answers = [];
  for (const [a, b, c, d] of orders) {
    if (c === undefined) continue;
    const left = shelf.slice(a, b + 1).sort((x, y) => x - y), right = shelf.slice(c, d + 1).sort((x, y) => x - y);
    answers.push(left.join() === right.join());
  }
  return answers;
}
`,
    },
    {
      name: 'Compares place by place',
      js: `
function sameTins(shelf, orders) {
  const now = [...shelf], answers = [];
  for (const order of orders) {
    if (order.length === 2) {
      now[order[0]] = order[1];
      continue;
    }
    const [a, b, c, d] = order;
    let same = b - a === d - c;
    for (let i = 0; same && a !== c && i <= b - a; i++) same = now[a + i] === now[c + i];
    answers.push(same);
  }
  return answers;
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding the kinds as they are', text: 'The sum of a range says nothing about its parts. 5 and 2 make 7, and so do 3 and 4. Comparing lengths as well does not help here, both ranges have two tins.', wrong: 'Adds the kinds themselves', shows: { shelf: [5, 2, 3, 4], orders: [[0, 1, 2, 3]] } },
    { title: 'Taking XOR because it is known from hashing', text: 'XOR forgets pairs: a number joined with itself is 0. It fits when only odd and even matter. Here the exact number of tins counts, so the random numbers have to be added.', wrong: 'Joins the random numbers with XOR', shows: { shelf: [7, 7, 9, 9], orders: [[0, 1, 2, 3]] } },
    { title: 'Adding the new tin only', text: 'The old tin leaves its place. So the tree gets the new number minus the old one, and the list of what stands where has to be changed too, or the next exchange takes away the wrong number.', wrong: 'Leaves the old tin in the sum', shows: { shelf: [4, 4], orders: [[1, 4], [0, 0, 1, 1]] } },
    { title: 'Looking only at the kinds', text: 'With a set, two tins of kind 3 and one of kind 8 look like one of kind 3 and two of kind 8. Every single tin has to leave its trace.', wrong: 'Compares which kinds there are, not how many', shows: { shelf: [3, 3, 8, 8, 8, 3], orders: [[0, 2, 3, 5]] } },
  ],
  questions: [
    { q: 'Is an answer that could be wrong by chance allowed?', a: 'In practice yes. Each question fails with a chance below one in 180 trillion, and only when the true answer is false. Programs compare long files and passwords in the same way, by a short fingerprint.' },
    { q: 'Do I have to compare the lengths of the ranges first?', a: 'No. Ranges of different length cannot hold the same tins, and their sums of random numbers differ as well. Comparing the lengths first only saves some work.' },
    { q: 'What changes when nothing is ever exchanged?', a: 'Then running totals are enough. They are written once, and every question is two subtractions. The tree is needed only because one exchange would spoil all later totals.' },
    { q: 'Why 36 bits in JavaScript and 64 in the other languages?', a: 'Numbers in JavaScript are exact up to 2⁵³. With 100,000 tins of up to 2³⁶ each the sum stays just below that. The other languages let 64-bit sums run over, and that does no harm: both sides run over in the same way.' },
  ],
  related: ['do-two-beginnings-hold-the-same-values', 'same-letters-in-another-order', 'range-sums-while-values-change', 'build-a-fenwick-tree'],
}
