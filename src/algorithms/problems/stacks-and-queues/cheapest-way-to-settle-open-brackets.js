const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const gapsOf = (row) => [...row].filter((c) => c === '?').length

// A valid row of n brackets, n even, in which each bracket is lost with the chance `lost`
function torn(r, n, lost) {
  let row = '', open = 0
  for (let left = n; left > 0; left--) {
    const up = !open || (left > open && r.chance(0.5))
    open += up ? 1 : -1
    row += r.chance(lost) ? '?' : up ? '(' : ')'
  }
  return row
}

export default {
  rank: 10015,
  title: 'Cheapest way to settle open brackets',
  also: ['least cost bracket sequence', 'minimum cost to fill a bracket sequence', 'regret greedy with a heap'],
  level: 'hard',
  sections: ['greedy', 'heaps'],
  parts: { 'stacks-and-queues': 'brackets-and-expressions' },
  tags: ['greedy', 'heap'],
  topics: ['stacks', 'heaps'],
  about: 'Fill each gap in a row of brackets with an opening or a closing one. Both have a price, and the row has to be valid.',

  task: [
    'A printer sets a formula with old metal letters. In its row of brackets some have got lost, and each gap `?` has to be filled with an opening or a closing bracket. The gaps are not equally wide, so each one has its own price for `(` and its own price for `)`.',
    'You get the `row` and two lists: `opening[k]` and `closing[k]` are the two prices for gap number k, counted from the left and from 0. Brackets that are still there cannot be changed.',
    'Return the lowest total price for which the row becomes valid: each opening bracket is closed by a later one, and no closing bracket comes while nothing is open. Return -1 if that cannot be done.',
  ],
  call: {
    name: 'cheapestFill',
    takes: {
      row: { type: 'string', label: 'Row with gaps', letters: '()?', lettersSay: 'only round brackets and ?', least: 1, upTo: 200000, most: 8 },
      opening: { type: 'int[]', label: 'Prices for (', min: 0, max: 1000000, least: 0, upTo: 200000, most: 8 },
      closing: { type: 'int[]', label: 'Prices for )', min: 0, max: 1000000, least: 0, upTo: 200000, most: 8 },
    },
    gives: 'long',
    valid: ({ row, opening, closing }) => {
      const gaps = gapsOf(row)
      if (opening.length !== gaps || closing.length !== gaps) return `The row has ${gaps} ${gaps === 1 ? 'gap' : 'gaps'}, so both lists need ${gaps} ${gaps === 1 ? 'price' : 'prices'}.`
    },
  },
  examples: [
    { in: { row: '??(??)', opening: [2, 5, 7, 3], closing: [6, 4, 3, 1] }, out: 11, why: 'The row becomes ((())) for 2 + 5 + 3 + 1. The cheaper bracket in every gap would cost only 10, but it gives ()())) and there the last bracket has no partner.' },
    { in: { row: '????', opening: [5, 2, 3, 9], closing: [3, 4, 4, 2] }, out: 13, why: 'Two rows are valid. (()) costs 5 + 2 + 4 + 2 = 13 and ()() costs 5 + 4 + 3 + 2 = 14.' },
    { in: { row: '())?', opening: [1], closing: [1] }, out: -1, why: 'The third bracket closes something that was never opened. The gap comes too late to help.' },
  ],
  limits: [
    { is: '1 to 200,000 signs in the row, and a pair of prices for each gap', so: 'A table with a price for every place and every depth would have 20 billion entries.', met: ({ row }) => row.length === 1 || row.length === 200000 },
    { is: 'Each price between 0 and 1,000,000', so: 'The total can reach 200,000,000,000, more than fits into 32 bits.' },
  ],
  hints: [
    'Fill all gaps with closing brackets first. Read from the left: at which place do you notice for the first time that this does not work?',
    'There one of the gaps so far has to become an opening bracket, maybe this one, maybe an earlier one. Which one should it be, and what does the change cost?',
    'The change costs the difference of the two prices. You need the smallest difference among all gaps so far that are still closed, again and again. Which structure gives you that quickly?',
  ],
  asks: {
    views: { table: { type: 'grid', look: 'table', label: 'the row and the prices of its gaps' } },
    *steps({ row, opening, closing }) {
      let k = 0
      const at = [...row].map((c) => (c === '?' ? k++ : null)), prices = (list) => at.map((g) => (g === null ? null : list[g]))
      const draw = (say, signs, tone = {}) => ({ say, table: { rows: [[...signs], prices(opening), prices(closing)], left: ['row', '(', ')'], tone } })
      yield draw('Four gaps. Below each one stands what an opening and a closing bracket costs there.', row)
      yield draw('The cheaper one in every gap makes 2 + 4 + 3 + 1 = 10.', '()()))', { now: [[1, 0], [2, 1], [2, 3], [2, 4]] })
      yield draw('But this row is not valid. The last bracket closes something, and nothing is open.', '()()))', { bad: [[0, 5]] })
      yield draw('So one more gap has to be opened. This row is valid, for 2 + 4 + 3 + 3 = 12.', '()()()', { now: [[1, 0], [2, 1], [2, 3], [1, 4]] })
      yield draw('This one is valid too and costs the least: 2 + 5 + 3 + 1 = 11.', '((()))', { good: [[1, 0], [1, 1], [2, 3], [2, 4]] })
    },
  },
  hidden: [
    { name: 'One gap', in: { row: '?', opening: [0], closing: [0] }, breaks: 'Forgetting that a bracket needs a partner. One sign alone is never valid, whatever it costs.', catches: ['Takes the cheaper one in every gap', 'Does not look at what is open at the end'] },
    { name: 'No gap at all', in: { row: '(())', opening: [], closing: [] }, breaks: 'Code that needs a first price. The row is valid as it is and costs 0.' },
    { name: 'Too many open', in: { row: '(((?', opening: [2], closing: [7] }, breaks: 'Looking only at closing brackets that come too early. Here none does, but two brackets stay open at the end.', catches: ['Does not look at what is open at the end'] },
    { name: 'First the dear ones', in: { row: '??', opening: [9, 1], closing: [1, 9] }, breaks: 'Going by the prices only. The first gap has to be opened and the last one closed, here for 18.', catches: ['Takes the cheaper one in every gap', 'Only makes both kinds equally many'] },
    { name: 'The cheapest opening bracket is not it', in: { row: '(??())', opening: [5, 4], closing: [4, 1] }, breaks: 'Opening the gap where that costs least. What counts is how much more it costs than closing: 1 more in the first gap, 3 more in the second.', catches: ['Opens where opening is cheapest'] },
    { name: 'The earlier gap is better', in: { row: '(??())', opening: [2, 9], closing: [1, 1] }, breaks: 'Opening the gap where the trouble shows. The one before it can be turned for 1 instead of 8.', catches: ['Opens the gap where it gets stuck'] },
    { name: 'A fixed bracket is too much', in: { row: '(?))??', opening: [7, 6, 1], closing: [2, 3, 2] }, breaks: 'Checking only at gaps whether something is open. Here the trouble shows at a bracket that was there before.', catches: ['Takes the cheaper one in every gap'] },
    { name: 'Nothing to open so far', in: { row: '))??', opening: [1, 2], closing: [3, 4] }, breaks: 'Going on when no gap is there to turn. Two gaps could be opened later, and then both kinds are equally many, but the row begins with a closing bracket.', catches: ['Only makes both kinds equally many', 'Takes the cheaper one in every gap'] },
    { name: 'The cheap one comes too late', in: { row: '??)(??', opening: [8, 9, 1, 1], closing: [1, 1, 5, 5] }, breaks: 'Choosing the cheapest gaps of the whole row. One of the first two has to be open before the third sign, for 7 or 8 more.', catches: ['Only makes both kinds equally many', 'Takes the cheaper one in every gap'] },
    { name: 'Opening is cheaper everywhere', in: { row: '(?????', opening: [0, 1, 0, 2, 1], closing: [4, 9, 6, 8, 5] }, breaks: 'Code that throws away a difference below 0. Opening saves money in all gaps here, but only two can be opened.', catches: ['Takes the cheaper one in every gap'] },
    { name: 'Largest size, later ones cheaper', size: 200000, make: 'worst', want: ({ opening, closing }) => opening.reduce((sum, x, i) => sum + (i % 2 ? closing[i] : x), 0), breaks: 'A table of all depths. Each gap is opened as soon as it has to be, which gives ()()() and so on.', catches: ['one-price-for-each-depth', 'Adds in 32 bits'] },
    { name: 'Largest size, earlier ones cheaper', size: 200000, make: (r, n) => ({ row: '??'.repeat(n >> 1), opening: range(0, 2 * (n >> 1)).map((i) => 800000 + i), closing: Array(2 * (n >> 1)).fill(1000000) }), want: ({ opening }) => opening.reduce((sum, x, i) => sum + (2 * i < opening.length ? x : 1000000), 0), breaks: 'Searching all gaps so far for the cheapest one each time. Up to 50,000 of them wait here.', catches: ['one-price-for-each-depth', 'Opens the gap where it gets stuck', 'Adds in 32 bits'] },
    { name: 'Largest size, by chance', size: 200000, make: 'random', breaks: 'Every rule that looks at one gap only, and a total in 32 bits, which ends at about 2 billion.', catches: ['one-price-for-each-depth', 'Opens the gap where it gets stuck', 'Opens where opening is cheapest', 'Adds in 32 bits'] },
  ],
  random(r, n = r.pick([1, 2, 4, 4, 6, 6, 6, 8, 8])) {
    let row = torn(r, n, r.pick([0.4, 0.7, 1]))
    if (n <= 8 && r.chance(0.2)) row = row.replace(r.pick(['(', ')', '?']), r.pick(['(', ')', '?']))
    const gaps = gapsOf(row), top = n > 8 ? 1000000 : 9
    return { row, opening: r.ints(gaps, 0, top), closing: r.ints(gaps, 0, top) }
  },
  worst: (n) => ({ row: '?'.repeat(n - (n % 2)), opening: range(0, n - (n % 2)).map((i) => 1000000 - i), closing: Array(n - (n % 2)).fill(500000) }),

  approaches: [
    {
      id: 'one-price-for-each-depth',
      name: 'Keep one price for each depth',
      time: 'O(n²)', space: 'O(n)',
      cost: 'After i signs up to i brackets can be open, and for each of these depths there is a price. For 200,000 gaps that makes 20 billion small steps.',
      idea: [
        'For what comes next it does not matter how the gaps before were filled, only how many brackets are open now. This number is called the depth.',
        'So keep a list: for each depth the lowest price with which you can get there. Each sign makes a new list out of the old one. An opening bracket moves a price one depth up, a closing one moves it one down, and a gap does both and adds its price. Where two ways meet, the cheaper one stays.',
        'Behind the last sign nothing may be open. So the price for depth 0 is the answer.',
      ],
      right: 'Two ways to fill the first signs that end at the same depth can be continued in exactly the same manner. So the dearer one can be forgotten. A price at depth 0 cannot move further down, and with that no closing bracket ever comes too early.',
      use: 'For rows of a few thousand signs, or when the price depends on the depth as well. Then the quicker way no longer works.',
      views: { table: { type: 'grid', look: 'table', label: 'lowest price for each depth, sign by sign' } },
      *steps({ row, opening, closing }) {
        const columns = [[0]]
        let k = 0
        const draw = (tone = {}) => { const top = Math.max(...columns.map((c) => c.findLastIndex((x) => x < Infinity))), rows = range(0, top + 1).map((d) => range(0, row.length + 1).map((c) => (columns[c]?.[d] < Infinity ? columns[c][d] : null))); return { rows, top: ['', ...row], left: range(0, top + 1), tone } }
        yield { at: 'begin', say: 'Before the first sign nothing is open, and nothing has been paid. Each line is a depth, each column a sign.', vars: {}, table: draw({ now: [[0, 0]] }) }
        for (const [i, sign] of [...row].entries()) {
          const up = sign === '(' ? 0 : sign === ')' ? Infinity : opening[k], down = sign === ')' ? 0 : sign === '(' ? Infinity : closing[k]
          if (sign === '?') k++
          const best = columns.at(-1), next = Array(best.length + 1).fill(Infinity)
          for (const [d, price] of best.entries()) {
            if (price + up < next[d + 1]) next[d + 1] = price + up
            if (d && price + down < next[d - 1]) next[d - 1] = price + down
          }
          columns.push(next)
          const some = next.some((x) => x < Infinity), fromBelow = (d) => (best[d - 1] ?? Infinity) + up, fromAbove = (d) => (best[d + 1] ?? Infinity) + down
          const meet = range(0, next.length).find((d) => fromBelow(d) < Infinity && fromAbove(d) < Infinity)
          const end = meet === undefined ? '' : ` At depth ${meet} two ways meet, for ${fromBelow(meet)} and for ${fromAbove(meet)}. The ${fromBelow(meet) === fromAbove(meet) ? 'price is the same' : 'lower one stays'}.`
          yield { at: [sign === '(' ? 'opens' : sign === ')' ? 'closes' : 'gap', 'move'], say: !some ? 'No depth is left that could be reached. From here on nothing helps.' : sign === '?' ? `The gap at index ${i}: opening costs ${up} and leads a line down, closing costs ${down} and leads a line up.${end}` : sign === '(' ? 'An opening bracket moves every price to the next depth and costs nothing.' : `A closing bracket moves every price one depth back.${best[0] < Infinity ? ' The one at depth 0 is lost, because nothing was open there.' : ''}`, vars: { i }, table: draw({ now: next.flatMap((x, d) => (x < Infinity ? [[d, i + 1]] : [])) }) }
        }
        const found = columns.at(-1)[0]
        yield { at: 'end', say: found < Infinity ? `At the end nothing may be open. The lowest price for depth 0 is ${found}.` : 'Depth 0 has no price at the end, so the row cannot be made valid.', vars: {}, table: draw(found < Infinity ? { good: [[0, row.length]] } : {}) }
        return found < Infinity ? found : -1
      },
      code: {
        python: `
def cheapest_fill(row, opening, closing):
    none = 10 ** 18
    best, k = [0], 0                                 #@ begin
    for sign in row:
        if sign == "(":
            up, down = 0, none                       #@ opens
        elif sign == ")":
            up, down = none, 0                       #@ closes
        else:
            up, down = opening[k], closing[k]        #@ gap
            k += 1                                   #@ gap
        after = [none] * (len(best) + 1)             #@ move
        for depth, price in enumerate(best):         #@ move
            if price + up < after[depth + 1]:        #@ move
                after[depth + 1] = price + up
            if depth and price + down < after[depth - 1]:   #@ move
                after[depth - 1] = price + down
        best = after                                 #@ move
    return best[0] if best[0] < none else -1         #@ end
`,
        js: `
function cheapestFill(row, opening, closing) {
  let best = [0], k = 0;                             //@ begin
  for (const sign of row) {
    let up, down;
    if (sign === "(") {
      up = 0, down = Infinity;                       //@ opens
    } else if (sign === ")") {
      up = Infinity, down = 0;                       //@ closes
    } else {
      up = opening[k], down = closing[k++];          //@ gap
    }
    const after = new Array(best.length + 1).fill(Infinity);   //@ move
    for (let depth = 0; depth < best.length; depth++) {        //@ move
      const price = best[depth];                     //@ move
      if (price + up < after[depth + 1]) after[depth + 1] = price + up;   //@ move
      if (depth && price + down < after[depth - 1]) after[depth - 1] = price + down;   //@ move
    }
    best = after;                                    //@ move
  }
  return best[0] < Infinity ? best[0] : -1;          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long NONE = 1_000_000_000_000_000_000L;

  static long cheapestFill(String row, int[] opening, int[] closing) {
    long[] best = {0};                               //@ begin
    int k = 0;                                       //@ begin
    for (char sign : row.toCharArray()) {
      long up, down;
      if (sign == '(') {
        up = 0; down = NONE;                         //@ opens
      } else if (sign == ')') {
        up = NONE; down = 0;                         //@ closes
      } else {
        up = opening[k]; down = closing[k++];        //@ gap
      }
      long[] after = new long[best.length + 1];      //@ move
      Arrays.fill(after, NONE);                      //@ move
      for (int depth = 0; depth < best.length; depth++) {   //@ move
        long price = best[depth];                    //@ move
        after[depth + 1] = Math.min(after[depth + 1], price + up);   //@ move
        if (depth > 0) after[depth - 1] = Math.min(after[depth - 1], price + down);   //@ move
      }
      best = after;                                  //@ move
    }
    return best[0] < NONE ? best[0] : -1;            //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <vector>
using namespace std;

long long cheapestFill(const string& row, const vector<int>& opening,
                       const vector<int>& closing) {
  const long long none = 1000000000000000000LL;
  vector<long long> best = {0};                      //@ begin
  int k = 0;                                         //@ begin
  for (char sign : row) {
    long long up, down;
    if (sign == '(') {
      up = 0, down = none;                           //@ opens
    } else if (sign == ')') {
      up = none, down = 0;                           //@ closes
    } else {
      up = opening[k], down = closing[k], k++;       //@ gap
    }
    vector<long long> after(best.size() + 1, none);  //@ move
    for (size_t depth = 0; depth < best.size(); depth++) {   //@ move
      long long price = best[depth];                 //@ move
      after[depth + 1] = min(after[depth + 1], price + up);   //@ move
      if (depth > 0) after[depth - 1] = min(after[depth - 1], price + down);   //@ move
    }
    best = after;                                    //@ move
  }
  return best[0] < none ? best[0] : -1;              //@ end
}
`,
      },
    },
    {
      id: 'close-first-open-later',
      name: 'Close every gap, and open one when you must',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each gap goes into the heap once and comes out at most once. One such move takes about 17 steps when 200,000 gaps wait.',
      idea: [
        'Fill each gap with a closing bracket when you come to it, and count how many brackets are open. This goes well until the count falls to −1.',
        'Now one more opening bracket is needed, and it has to stand here or further left. Turn one of the gaps so far. That costs the difference, opening price minus closing price, and it lifts the count by 2. Take the gap with the smallest difference. A heap hands it out at once.',
        'If no gap is left to turn, the row cannot be saved. If brackets are still open at the end, it cannot be saved either.',
      ],
      right: [
        'When the count falls to −1, every valid row must have one more opening bracket in the gaps up to here than we have now. Say a best row contains all those we turned before, but not the cheapest one x, and instead another gap y up to here. Exchange them: x opens, y closes. That is not dearer.',
        'It stays valid as well. Up to the place before this one our own row was never below 0, and the exchanged row has at least its opening brackets. From here on the count is the same as in the best row. So there is always a best row that agrees with all our turns.',
        'And since each turn was needed, no valid row has fewer opening brackets. If too many are open at the end, there is none.',
      ],
      use: 'Whenever a decision can be taken back later for a known price: decide the cheap way first, and keep the ways back in a heap.',
      views: { row: { type: 'row', label: 'row as it is filled now' }, extras: { type: 'map', label: 'closed gaps: index, extra price to open it' } },
      *steps({ row, opening, closing }) {
        const now = [...row], extras = new Map()
        let total = 0, depth = 0, k = 0
        const show = (i, tone = {}, mapTone = {}) => ({ row: { cells: now.join(''), at: i < row.length ? { i } : {}, tone }, extras: { pairs: [...extras], tone: mapTone } })
        yield { at: 'begin', say: 'Nothing is open and nothing is paid. Each gap will be closed first, and noted as one that can still be opened.', vars: { total, depth }, ...show(row.length) }
        for (const [i, sign] of [...row].entries()) {
          if (sign === '(') {
            depth++
            yield { at: 'opens', say: `An opening bracket, ${depth === 1 ? 'one is' : `${depth} are`} open now.`, vars: { total, depth }, ...show(i, { now: [i] }) }
          } else {
            depth--
            const how = depth < 0 ? 'But nothing was open.' : depth ? `Still open: ${depth}.` : 'Now nothing is open.'
            if (sign === '?') {
              now[i] = ')'
              total += closing[k]
              extras.set(i, opening[k] - closing[k])
              yield { at: ['closes', 'gap'], say: `Close the gap for ${closing[k]}. To open it would cost ${opening[k]}, ${opening[k] < closing[k] ? `${closing[k] - opening[k]} less` : `${opening[k] - closing[k]} more`}. ${how}`, vars: { total, depth }, ...show(i, { now: [i] }, { now: [i] }) }
              k++
            } else yield { at: 'closes', say: `A closing bracket. ${how}`, vars: { total, depth }, ...show(i, { now: [i] }) }
          }
          if (depth < 0) {
            if (!extras.size) {
              yield { at: 'stuck', say: 'No gap up to here can be opened any more, so no filling helps.', vars: { total, depth }, ...show(i, { bad: [i] }) }
              return -1
            }
            const [place, extra] = [...extras].reduce((a, b) => (b[1] < a[1] ? b : a))
            now[place] = '('
            extras.delete(place)
            total += extra
            depth += 2
            yield { at: 'turn', say: `One gap so far has to be open. Index ${place} is the cheapest to turn, for ${extra < 0 ? `${-extra} less` : `${extra} more`}. The count rises from −1 to 1.`, vars: { total, depth }, ...show(i, { good: [place] }) }
          }
        }
        yield { at: 'end', say: depth ? `At the end ${depth} are still open, and every gap that is open had to be. There is no valid row.` : `Nothing is open at the end. The row is valid and costs ${total}.`, vars: { total, depth }, ...show(row.length, depth ? {} : { good: range(0, row.length).filter((i) => row[i] === '?') }) }
        return depth ? -1 : total
      },
      code: {
        python: `
from heapq import heappush, heappop

def cheapest_fill(row, opening, closing):
    total = depth = k = 0                            #@ begin
    extras = []                                      #@ begin
    for sign in row:
        if sign == "(":
            depth += 1                               #@ opens
        else:
            depth -= 1                               #@ closes
            if sign == "?":
                total += closing[k]                  #@ gap
                heappush(extras, opening[k] - closing[k])   #@ gap
                k += 1                               #@ gap
        if depth < 0:
            if not extras:
                return -1                            #@ stuck
            total += heappop(extras)                 #@ turn
            depth += 2                               #@ turn
    return total if depth == 0 else -1               #@ end
`,
        js: `
function cheapestFill(row, opening, closing) {
  const extras = [];
  let total = 0, depth = 0, k = 0;                   //@ begin
  for (const sign of row) {
    if (sign === "(") {
      depth++;                                       //@ opens
    } else {
      depth--;                                       //@ closes
      if (sign === "?") {
        total += closing[k];                         //@ gap
        push(extras, opening[k] - closing[k]);       //@ gap
        k++;                                         //@ gap
      }
    }
    if (depth < 0) {
      if (!extras.length) return -1;                 //@ stuck
      total += pop(extras);                          //@ turn
      depth += 2;                                    //@ turn
    }
  }
  return depth === 0 ? total : -1;                   //@ end
}

function push(heap, value) {
  let i = heap.length;
  heap.push(value);
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (heap[parent] <= value) break;
    heap[i] = heap[parent];
    i = parent;
  }
  heap[i] = value;
}

function pop(heap) {
  const top = heap[0], last = heap.pop(), n = heap.length;
  if (!n) return top;
  let i = 0;
  for (let kid = 1; kid < n; kid = 2 * i + 1) {
    if (kid + 1 < n && heap[kid + 1] < heap[kid]) kid++;
    if (heap[kid] >= last) break;
    heap[i] = heap[kid];
    i = kid;
  }
  heap[i] = last;
  return top;
}
`,
        java: `
import java.util.*;

class Solution {
  static long cheapestFill(String row, int[] opening, int[] closing) {
    PriorityQueue<Integer> extras = new PriorityQueue<>();   //@ begin
    long total = 0;                                  //@ begin
    int depth = 0, k = 0;                            //@ begin
    for (char sign : row.toCharArray()) {
      if (sign == '(') {
        depth++;                                     //@ opens
      } else {
        depth--;                                     //@ closes
        if (sign == '?') {
          total += closing[k];                       //@ gap
          extras.add(opening[k] - closing[k]);       //@ gap
          k++;                                       //@ gap
        }
      }
      if (depth < 0) {
        if (extras.isEmpty()) return -1;             //@ stuck
        total += extras.poll();                      //@ turn
        depth += 2;                                  //@ turn
      }
    }
    return depth == 0 ? total : -1;                  //@ end
  }
}
`,
        cpp: `
#include <functional>
#include <queue>
#include <string>
#include <vector>
using namespace std;

long long cheapestFill(const string& row, const vector<int>& opening,
                       const vector<int>& closing) {
  priority_queue<int, vector<int>, greater<int>> extras;   //@ begin
  long long total = 0;                               //@ begin
  int depth = 0, k = 0;                              //@ begin
  for (char sign : row) {
    if (sign == '(') {
      depth++;                                       //@ opens
    } else {
      depth--;                                       //@ closes
      if (sign == '?') {
        total += closing[k];                         //@ gap
        extras.push(opening[k] - closing[k]);        //@ gap
        k++;                                         //@ gap
      }
    }
    if (depth < 0) {
      if (extras.empty()) return -1;                 //@ stuck
      total += extras.top();                         //@ turn
      extras.pop();                                  //@ turn
      depth += 2;                                    //@ turn
    }
  }
  return depth == 0 ? total : -1;                    //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Takes the cheaper one in every gap',
      js: `
function cheapestFill(row, opening, closing) {
  return opening.reduce((sum, x, k) => sum + Math.min(x, closing[k]), 0);
}
`,
    },
    {
      name: 'Opens the gap where it gets stuck',
      js: `
function cheapestFill(row, opening, closing) {
  const waiting = [];
  let total = 0, depth = 0, k = 0;
  for (const sign of row) {
    depth += sign === "(" ? 1 : -1;
    if (sign === "?") {
      total += closing[k];
      waiting.push(opening[k] - closing[k++]);
    }
    if (depth >= 0) continue;
    if (!waiting.length) return -1;
    total += waiting.pop();
    depth += 2;
  }
  return depth ? -1 : total;
}
`,
    },
    {
      name: 'Opens where opening is cheapest',
      js: `
function cheapestFill(row, opening, closing) {
  const order = opening.map((x, k) => k).sort((a, b) => opening[a] - opening[b] || a - b);
  const rank = [], tree = new Array(2 * order.length + 2).fill(Infinity), size = order.length + 1;
  order.forEach((k, place) => { rank[k] = place; });
  const set = (i, value) => {
    for (tree[i += size] = value; i > 1; i >>= 1) tree[i >> 1] = Math.min(tree[i], tree[i ^ 1]);
  };
  let total = 0, depth = 0, k = 0;
  for (const sign of row) {
    depth += sign === "(" ? 1 : -1;
    if (sign === "?") {
      total += closing[k];
      set(rank[k], rank[k]);
      k++;
    }
    if (depth >= 0) continue;
    const place = tree[1];
    if (place === Infinity) return -1;
    set(place, Infinity);
    total += opening[order[place]] - closing[order[place]];
    depth += 2;
  }
  return depth ? -1 : total;
}
`,
    },
    {
      name: 'Only makes both kinds equally many',
      js: `
function cheapestFill(row, opening, closing) {
  const fixed = [...row].filter((c) => c === "(").length, need = row.length / 2 - fixed;
  if (need < 0 || need > opening.length || row.length % 2) return -1;
  const extras = opening.map((x, k) => x - closing[k]).sort((a, b) => a - b);
  return closing.reduce((a, b) => a + b, 0) + extras.slice(0, need).reduce((a, b) => a + b, 0);
}
`,
    },
    {
      name: 'Does not look at what is open at the end',
      js: `
function cheapestFill(row, opening, closing) {
  const waiting = [];
  let total = 0, depth = 0, k = 0;
  for (const sign of row) {
    depth += sign === "(" ? 1 : -1;
    if (sign === "?") {
      total += closing[k];
      const extra = opening[k] - closing[k++];
      let low = 0, high = waiting.length;
      while (low < high) {
        const middle = (low + high) >> 1;
        if (waiting[middle] > extra) low = middle + 1; else high = middle;
      }
      waiting.splice(low, 0, extra);
    }
    if (depth >= 0) continue;
    if (!waiting.length) return -1;
    total += waiting.pop();
    depth += 2;
  }
  return total;
}
`,
    },
    {
      name: 'Adds in 32 bits',

      js: `
function cheapestFill(row, opening, closing) {
  const heap = [];
  let total = 0, depth = 0, k = 0;
  for (const sign of row) {
    depth += sign === "(" ? 1 : -1;
    if (sign === "?") {
      total = (total + closing[k]) | 0;
      let i = heap.push(opening[k] - closing[k]) - 1;
      k++;
      for (let up = (i - 1) >> 1; i && heap[up] > heap[i]; i = up, up = (i - 1) >> 1) [heap[i], heap[up]] = [heap[up], heap[i]];
    }
    if (depth >= 0) continue;
    if (!heap.length) return -1;
    total = (total + heap[0]) | 0;
    depth += 2;
    const last = heap.pop();
    if (!heap.length) continue;
    heap[0] = last;
    for (let i = 0, kid = 1; kid < heap.length; kid = 2 * i + 1) {
      if (heap[kid + 1] < heap[kid]) kid++;
      if (heap[i] <= heap[kid]) break;
      [heap[i], heap[kid]] = [heap[kid], heap[i]];
      i = kid;
    }
  }
  return depth ? -1 : total;
}
`,
    },
  ],
  mistakes: [
    { title: 'Deciding for each gap alone', text: 'The cheaper bracket in each gap gives the lowest sum, but hardly ever a valid row. What a gap may be depends on all signs before it and behind it.', wrong: 'Takes the cheaper one in every gap', shows: { row: '??', opening: [3, 1], closing: [2, 4] } },
    { title: 'Comparing opening prices', text: 'The closing price has been paid already when a gap is turned. So the question is how much more the opening bracket costs, not what it costs.', wrong: 'Opens where opening is cheapest', shows: { row: '(??())', opening: [6, 5], closing: [5, 1] } },
    { title: 'Turning the gap you stand at', text: 'The trouble shows at one place, but it can be cured at every gap before it. Keep all of them, and take the one with the smallest difference.', wrong: 'Opens the gap where it gets stuck', shows: { row: '(??())', opening: [3, 7], closing: [2, 2] } },
    { title: 'Forgetting the order', text: 'As many opening as closing brackets is not enough: )( has one of each. An opening bracket only helps against closing ones that come after it.', wrong: 'Only makes both kinds equally many', shows: { row: '??', opening: [6, 1], closing: [1, 6] } },
    { title: 'Returning the total without a last look', text: 'If brackets are still open behind the last sign, the row is not valid. That happens when too many opening ones were there from the start.', wrong: 'Does not look at what is open at the end', shows: { row: '((?', opening: [1], closing: [1] } },
  ],
  questions: [
    { q: 'Can I also begin with all gaps open?', a: 'Yes, if you read from right to left. Then a closing bracket is the one that has to be there early enough, and you turn the gap where closing costs least in addition. Read from left to right it does not work, because you would notice too late that too many are open.' },
    { q: 'How do I get the row itself, not only its price?', a: 'Put the place into the heap together with the difference. When a gap comes out, write an opening bracket at this place. All gaps that never come out stay closed.' },
    { q: 'Why is a stack not enough here?', a: 'A stack gives back the newest gap. That is right when all changes cost the same, for example if you only ask whether the row can be made valid. With prices you need the cheapest one, wherever it lies, and that is what a heap is for.' },
    { q: 'What if several rows cost the same?', a: 'That makes no difference for the price. If two gaps have the same difference, either of them can be turned, and both ways end at the same total.' },
  ],
  related: ['brackets-with-a-joker', 'fewest-brackets-to-add', 'fewest-stops-for-fuel', 'courses-before-their-deadline'],
}
