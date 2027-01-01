const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`)
const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`
const falling = (n) => range(0, n).map((i) => n - i)
// The digit of each place: how many smaller bells ring behind it
const digitsOf = (bells) => bells.map((x, i) => bells.slice(i + 1).filter((y) => y < x).length)
const nextOf = (row) => {
  let i = row.length - 2
  while (i >= 0 && row[i] > row[i + 1]) i--
  if (i < 0) return null
  let j = row.length - 1
  while (row[j] < row[i]) j--
  const next = [...row]
  next[i] = row[j]; next[j] = row[i]
  return { i, j, row: [...next.slice(0, i + 1), ...next.slice(i + 1).reverse()] }
}

export default {
  rank: 1015,
  title: 'The arrangement k steps later',
  known: ['factorial number system', 'Lehmer code'],
  also: ['k-th next permutation', 'permutation k steps ahead', 'advance a permutation by k', 'next permutation k times'],
  level: 'hard',
  sections: ['backtracking'],
  parts: { arrays: 'rearrange-in-place', backtracking: 'permutations' },
  tags: ['maths', 'digit by digit', 'sorting', 'binary search'],
  topics: ['arrays'],
  about: 'The bells of a tower ring in a new order each round, sorted like words. Which order comes after a quadrillion more rounds?',

  task: [
    'A tower has n bells with the numbers 1 to n. In every round each bell rings once, and no two rounds have the same order. The orders follow each other like words in a dictionary: the bell that rings first counts most, then the second, and so on. With four bells, 1 4 3 2 is followed by 2 1 3 4.',
    '`bells` is the order that is ringing now, the first bell in front. Return the order that rings `k` rounds later.',
    'The very last order is the falling one, from n down to 1. If it comes before the k rounds are over, the ringing ends with it. Return it then.',
  ],
  call: {
    name: 'roundsLater',
    takes: {
      bells: { type: 'int[]', label: 'Order that is ringing now', min: 1, max: 100000, least: 1, upTo: 100000, most: 7 },
      k: { type: 'long', label: 'Rounds later k', min: 0, max: 1000000000000000, most: 40 },
    },
    gives: 'int[]',
    valid: ({ bells }) => (new Set(bells).size === bells.length && bells.every((x) => x <= bells.length) ? undefined : `Bells: each number from 1 to ${bells.length} has to be there once.`),
  },
  examples: [
    { in: { bells: [2, 5, 1, 4, 3], k: 10 }, out: [3, 1, 5, 4, 2], why: 'Three rounds later 2 5 4 1 3 rings, and one round after that 2 5 4 3 1. That is the last order with a 2 in front, so the next one is 3 1 2 4 5. From there it takes another 5 rounds.' },
    { in: { bells: [3, 2, 4, 1], k: 1 }, out: [3, 4, 1, 2], why: 'Behind the 3 the 2 is used up, because 4 1 is the last order for the other two. So the 4 comes second, and the rest rises.' },
    { in: { bells: [4, 2, 1, 3], k: 20 }, out: [4, 3, 2, 1], why: 'After 3 more rounds the last order rings, and the ringing ends there.' },
  ],
  limits: [
    { is: '1 to 100,000 bells', so: 'Already the number of orders of 21 bells does not fit into 64 bits.' },
    { is: '0 to 1,000,000,000,000,000 rounds', so: 'At a billion rounds a second it would still take eleven days to go through them.' },
  ],
  hints: [
    'Write down a few rounds below each other. How often does the last place but one change, how often the third from the end, how often the fourth?',
    'A clock counts in the same way: seconds to 60, minutes to 60, hours to 24. How far does each place count here, seen from the right?',
    'Describe each place by a number: how many smaller bells ring behind it. Add k at the right end and carry to the left, for as long as something is left to carry. Then turn the numbers back into bells.',
  ],
  asks: {
    views: { row: { type: 'row', index: false, label: 'the order that is ringing' } },
    *steps({ bells, k }) {
      const orders = [bells]
      for (let i = 0; i < k; i++) orders.push(nextOf(orders[i])?.row ?? orders[i])
      const draw = (say, at, tone = {}) => ({ say, vars: { k, round: at }, row: { cells: orders[at], tone } })
      yield draw('Five bells. This order is ringing now, the 2 first.', 0)
      yield draw('One round later. As in a dictionary, the change is as far back as possible.', 1, { now: [2, 3, 4] })
      yield draw('After four rounds the bells behind the 2 are falling. No later order begins with a 2.', 4, { kept: [0], bad: [1, 2, 3, 4] })
      yield draw('So now the 3 rings first, and the others begin again in rising order.', 5, { now: [0], pair: [1, 2, 3, 4] })
      yield draw('Five more rounds, and the ten are over. Return 3 1 5 4 2.', 10, { good: range(0, 5) })
    },
  },
  hidden: [
    { name: 'A single bell', in: { bells: [1], k: 5 }, breaks: 'Running past the front of the list. One bell has one order, and the ringing is over at once.' },
    { name: 'Zero rounds later', in: { bells: [2, 1, 3], k: 0 }, breaks: 'Taking a step in any case, or beginning at the front of the dictionary. Nothing changes here.', catches: ['Counts from the beginning of the dictionary'] },
    { name: 'The ringing ends before', in: { bells: [4, 3, 1, 2], k: 3 }, breaks: 'Beginning again with the first order. The falling order comes after one round, and it is the last.', catches: ['Begins again when the orders are used up'] },
    { name: 'Just reaches the last order', in: { bells: [4, 1, 3, 2], k: 4 }, breaks: 'Counting the round that is ringing now as the first of the k. Then one round is missing.', catches: ['Counts the present round as the first'] },
    { name: 'One step that moves everything', in: { bells: [1, 5, 4, 3, 2], k: 1 }, breaks: 'Losing what is carried over. Each of the last four places is full, so the single step goes through to the front.', catches: ['Loses what is carried over'] },
    { name: 'Twenty bells, one step', in: { bells: [1, ...range(0, 19).map((i) => 20 - i)], k: 1 }, breaks: 'Believing that only the last 18 places can change. They are full, and so is the one before them, so the first bell changes.', catches: ['Changes the last 18 places only', 'Loses what is carried over'] },
    { name: 'More rounds than 32 bits hold', size: 14, make: (r, n) => ({ bells: [2, 1, ...range(3, n + 1)], k: 5000000000 }), breaks: 'Keeping k in 32 bits. Of 5,000,000,000 rounds only 705,032,704 are left there.', catches: ['Keeps k in 32 bits', 'round-by-round'] },
    { name: 'Twenty bells, a quadrillion rounds', size: 20, make: (r, n) => ({ bells: range(1, n + 1), k: 1000000000000000 }), breaks: 'Keeping k in 32 bits, or going round by round. Here 18 places change at once.', catches: ['Keeps k in 32 bits', 'round-by-round'] },
    { name: 'Largest size, rising', size: 100000, make: (r, n) => ({ bells: range(1, n + 1), k: 1000000000000000 }), breaks: 'Going round by round. Only the last 18 bells change their places, but that takes a quadrillion steps.', catches: ['round-by-round', 'Keeps k in 32 bits'] },
    { name: 'Largest size, one step through all', size: 100000, make: (r, n) => ({ bells: [1, ...falling(n).slice(0, n - 1)], k: 1 }), want: ({ bells }) => [2, 1, ...range(3, bells.length + 1)], breaks: 'Stopping the carry after 18 places. One single round changes all 100,000 places here.', catches: ['Changes the last 18 places only', 'Loses what is carried over'] },
    { name: 'Largest size, through all and on', size: 100000, make: (r, n) => ({ bells: [...range(1, (n >> 1) + 1), ...falling(n).slice(0, n - (n >> 1))], k: 1000000000000000 }), breaks: 'Taking the smallest bell from the front of a list, 50,000 times. Each time all the others move up. Going round by round would never end.', catches: ['round-by-round', 'Changes the last 18 places only', 'Keeps k in 32 bits'] },
    { name: 'Largest size, at the last order', size: 100000, make: (r, n) => ({ bells: falling(n), k: 1000000000000000 }), want: ({ bells }) => bells, breaks: 'Beginning again when the orders are used up. The carry runs out at the front here, and the falling order stays.', catches: ['Begins again when the orders are used up'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Going round by round, and working out the place of the whole order in the dictionary. That number can have 456,574 digits.', catches: ['round-by-round'] },
  ],
  random: (r, n = r.int(1, 6)) => ({ bells: r.shuffle(range(1, n + 1)), k: n > 8 ? r.int(1000000, 1000000000000000) : r.int(0, r.pick([3, 12, 40])) }),
  worst: (n) => ({ bells: [1, ...falling(n).slice(0, n - 1)], k: 1000000000000000 }),

  approaches: [
    {
      id: 'round-by-round',
      name: 'Go from round to round',
      time: 'O(n + k)', space: 'O(n)', growth: false,
      cost: 'Most rounds change only two or three places at the end, so a round costs a handful of steps. But k rounds cost k times as much. For a quadrillion that takes months.',
      idea: [
        'To get the next order, look from the right for the first bell that is smaller than its right neighbour. Everything behind it is falling, so these bells have used up all their orders.',
        'This bell changes places with the smallest one behind it that is larger. The bells behind are still falling after that. Turn them round, and they rise.',
        'Do that k times. If no bell is smaller than its right neighbour, the whole row falls and the ringing is over.',
      ],
      right: 'The next order has to keep as many bells at the front as it can. A falling end has no later order, so the change has to be in front of it, and the smallest larger bell makes it as small as possible. Behind it the bells begin with their first order, the rising one. So no order is skipped, and after k steps exactly k rounds are over.',
      use: 'For some million rounds, or when you need to see every single order on the way.',
      views: { row: { type: 'row', index: false, label: 'row' } },
      *steps({ bells, k }) {
        let row = [...bells]
        yield { at: 'begin', say: k ? `${many(k, 'round')} to go. This is the order that is ringing now.` : 'No round to go. The order stays.', vars: { k }, row: { cells: row } }
        for (let round = 1; round <= k; round++) {
          const next = nextOf(row)
          if (!next) { yield { at: ['step', 'over'], say: 'The whole row is falling. This is the last order, and the ringing ends.', vars: { k }, row: { cells: row, tone: { good: range(0, row.length) } } }; return row }
          const x = row[next.i], y = row[next.j], turned = row.length - next.i - 2
          row = next.row
          yield {
            at: ['step', 'swap'], say: `Round ${round}: ${y} takes the place of ${x}${turned ? `, and the ${turned + 1} bells behind rise again` : ''}.`, vars: { k },
            row: { cells: row, tone: { now: [next.i], pair: range(next.i + 1, row.length) } },
          }
        }
        yield { at: 'end', say: k ? `${k === 1 ? 'The round is' : `All ${k} rounds are`} over. This order rings now.` : 'So this is the answer already.', vars: { k }, row: { cells: row, tone: { good: range(0, row.length) } } }
        return row
      },
      code: {
        python: `
def rounds_later(bells, k):
    n, row = len(bells), bells[:]                #@ begin
    for _ in range(k):
        i = n - 2                                #@ step
        while i >= 0 and row[i] > row[i + 1]:    #@ step
            i -= 1                               #@ step
        if i < 0:                                #@ step
            return row                           #@ over
        j = n - 1                                #@ swap
        while row[j] < row[i]:                   #@ swap
            j -= 1                               #@ swap
        row[i], row[j] = row[j], row[i]          #@ swap
        row[i + 1:] = row[:i:-1]                 #@ swap
    return row                                   #@ end
`,
        js: `
function roundsLater(bells, k) {
  const n = bells.length, row = [...bells];      //@ begin
  for (let round = 0; round < k; round++) {
    let i = n - 2;                               //@ step
    while (i >= 0 && row[i] > row[i + 1]) i--;   //@ step
    if (i < 0) {                                 //@ step
      return row;                                //@ over
    }
    let j = n - 1;                               //@ swap
    while (row[j] < row[i]) j--;                 //@ swap
    [row[i], row[j]] = [row[j], row[i]];         //@ swap
    for (let a = i + 1, b = n - 1; a < b; a++, b--) {  //@ swap
      [row[a], row[b]] = [row[b], row[a]];
    }
  }
  return row;                                    //@ end
}
`,
        java: `
class Solution {
  static int[] roundsLater(int[] bells, long k) {
    int n = bells.length;                        //@ begin
    int[] row = bells.clone();                   //@ begin
    for (long round = 0; round < k; round++) {
      int i = n - 2;                             //@ step
      while (i >= 0 && row[i] > row[i + 1]) i--;  //@ step
      if (i < 0) {                               //@ step
        return row;                              //@ over
      }
      int j = n - 1;                             //@ swap
      while (row[j] < row[i]) j--;               //@ swap
      swap(row, i, j);                           //@ swap
      for (int a = i + 1, b = n - 1; a < b; a++, b--) {  //@ swap
        swap(row, a, b);
      }
    }
    return row;                                  //@ end
  }

  static void swap(int[] row, int a, int b) {
    int bell = row[a];
    row[a] = row[b];
    row[b] = bell;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> roundsLater(const vector<int>& bells, long long k) {
  int n = bells.size();                          //@ begin
  vector<int> row = bells;                       //@ begin
  for (long long round = 0; round < k; round++) {
    int i = n - 2;                               //@ step
    while (i >= 0 && row[i] > row[i + 1]) i--;   //@ step
    if (i < 0) {                                 //@ step
      return row;                                //@ over
    }
    int j = n - 1;                               //@ swap
    while (row[j] < row[i]) j--;                 //@ swap
    swap(row[i], row[j]);                        //@ swap
    reverse(row.begin() + i + 1, row.end());     //@ swap
  }
  return row;                                    //@ end
}
`,
      },
    },
    {
      id: 'last-eighteen',
      name: 'Jump within the last 18 places',
      time: 'O(n)', space: 'O(n)',
      cost: 'The 18 last places are compared with each other, which takes 153 steps. Only when they are used up, one ordinary step goes through the whole row, at most 100,000 places.',
      idea: [
        '18 bells have 6,402,373,705,728,000 orders, six times as many as the largest k. So look at the last 18 places as a small dictionary of their own. Work out which place the present order has in it: a bell with s smaller ones behind it has s blocks of orders in front of it, each as large as the number of orders of the bells behind.',
        'Add k. If this place still exists, build the order that belongs to it, bell by bell.',
        'If not, this small dictionary is used up. Its last order is the falling one. Take one ordinary step from there, which changes a place further left. After that the last 18 are in rising order, at place 0 of a new small dictionary, and the rest of the rounds fits into it.',
      ],
      right: 'As long as the front stays the same, the orders of the last 18 follow each other exactly as in a dictionary of 18 bells. The place number counts the orders in front of it there, so after k rounds it is larger by k. And since k is smaller than one whole small dictionary, its end is passed once at most. The ordinary step is right for any row, so nothing is skipped in between.',
      use: 'When you have the code for the next order and for the order at a given place already. Then only the jump is new.',
      views: { row: { type: 'row', index: false, label: 'row' }, blocks: { type: 'row', index: false, label: 'orders of the bells behind each place' } },
      *steps({ bells, k }) {
        const n = bells.length, size = Math.min(n, 18), orders = [1]
        for (let i = 1; i <= size; i++) orders.push(orders[i - 1] * i)
        const row = [...bells], blocks = range(0, n).map((i) => (i < n - size ? null : orders[n - 1 - i])), digits = digitsOf(bells)
        let rank = k
        yield { at: 'begin', say: `${n === 1 ? 'One bell has' : `${n} bells have`} ${many(orders[size], 'order')}. Below each place stands how many the bells behind it have.`, row: { cells: row }, blocks: { cells: blocks } }
        for (let i = n - size; i < n; i++) {
          rank += digits[i] * blocks[i]
          yield {
            at: ['rank'], say: digits[i] ? `${many(digits[i], 'smaller bell')} behind the ${row[i]}. So ${digits[i]} · ${blocks[i]} = ${many(digits[i] * blocks[i], 'order')} came before it${i === n - size ? `, on top of the ${many(k, 'round')} to go` : ''}.` : `No smaller bell rings behind the ${row[i]}. Nothing to add.`,
            vars: { k, rank }, row: { cells: row, tone: { now: [i], pair: range(i + 1, n).filter((j) => row[j] < row[i]), kept: range(0, i) } }, blocks: { cells: blocks, tone: { now: [i] } },
          }
        }
        row.splice(n - size, size, ...row.slice(n - size).sort((a, b) => b - a))
        if (rank >= orders[size]) {
          rank -= orders[size]
          const next = nextOf(row)
          yield { at: ['last', 'over', ...(next ? [] : ['ends'])], say: next ? 'These places are used up. One ordinary step goes on from the falling order.' : `Place ${rank + orders[size]} does not exist, the places go from 0 to ${orders[size] - 1}. So the falling order is the last one to ring.`, vars: { k, rank }, row: { cells: next ? next.row : row, tone: { good: range(0, n) } }, blocks: { cells: blocks, tone: {} } }
          if (!next) return row
          row.splice(0, n, ...next.row)
        } else yield { at: 'last', say: `Together the order wanted has place ${rank}, counted from 0. Places go up to ${orders[size] - 1}, so it exists.`, vars: { k, rank }, row: { cells: row.map((x, i) => (i < n - size ? x : null)), tone: {} }, blocks: { cells: blocks, tone: {} } }
        const left = row.slice(n - size).sort((a, b) => a - b), shown = row.map((x, i) => (i < n - size ? x : null))
        for (let i = n - size; i < n; i++) {
          const digit = Math.floor(rank / blocks[i]), among = [...left], was = rank
          rank %= blocks[i]
          shown[i] = left.splice(digit, 1)[0]
          yield {
            at: 'place', say: among.length === 1 ? `Only the ${shown[i]} is left.` : `${was} holds ${digit} ${digit === 1 ? 'block' : 'blocks'} of ${blocks[i]}. Of ${words(among)} take the one with ${digit} smaller: ${shown[i]}. ${rank} left over.`,
            vars: { k, rank }, row: { cells: [...shown], tone: { now: [i], good: range(0, i) } }, blocks: { cells: blocks, tone: { now: [i] } },
          }
        }
        yield { at: 'end', say: `The order is complete: ${shown.join(' ')}.`, vars: { k, rank }, row: { cells: [...shown], tone: { good: range(0, n) } }, blocks: { cells: blocks, tone: {} } }
        return shown
      },
      code: {
        python: `
def rounds_later(bells, k):
    n, size = len(bells), min(len(bells), 18)        #@ begin
    row, orders = bells[:], [1]                      #@ begin
    for i in range(1, size + 1):                     #@ begin
        orders.append(orders[-1] * i)                #@ begin
    rank = k
    for i in range(n - size, n):                     #@ rank
        smaller = sum(row[j] < row[i] for j in range(i + 1, n))  #@ rank
        rank += smaller * orders[n - 1 - i]          #@ rank
    row[n - size:] = sorted(row[n - size:], reverse=True)  #@ last
    if rank >= orders[size]:                         #@ last
        rank -= orders[size]                         #@ over
        i = n - 2                                    #@ over
        while i >= 0 and row[i] > row[i + 1]:        #@ over
            i -= 1
        if i < 0:                                    #@ over
            return row                               #@ ends
        j = n - 1
        while row[j] < row[i]:
            j -= 1
        row[i], row[j] = row[j], row[i]
        row[i + 1:] = row[:i:-1]
    left = sorted(row[n - size:])
    for i in range(n - size, n):                     #@ place
        digit, rank = divmod(rank, orders[n - 1 - i])  #@ place
        row[i] = left.pop(digit)                     #@ place
    return row                                       #@ end
`,
        js: `
function roundsLater(bells, k) {
  const n = bells.length, size = Math.min(n, 18);    //@ begin
  const row = [...bells], orders = [1];              //@ begin
  for (let i = 1; i <= size; i++) orders.push(orders[i - 1] * i);  //@ begin
  let rank = k;
  for (let i = n - size; i < n; i++) {               //@ rank
    let smaller = 0;                                 //@ rank
    for (let j = i + 1; j < n; j++) if (row[j] < row[i]) smaller++;  //@ rank
    rank += smaller * orders[n - 1 - i];             //@ rank
  }
  const left = row.splice(n - size, size).sort((a, b) => a - b);  //@ last
  row.push(...[...left].reverse());                  //@ last
  if (rank >= orders[size]) {                        //@ last
    rank -= orders[size];                            //@ over
    let i = n - 2;                                   //@ over
    while (i >= 0 && row[i] > row[i + 1]) i--;       //@ over
    if (i < 0) {                                     //@ over
      return row;                                    //@ ends
    }
    let j = n - 1;
    while (row[j] < row[i]) j--;
    [row[i], row[j]] = [row[j], row[i]];
    for (let a = i + 1, b = n - 1; a < b; a++, b--) {
      [row[a], row[b]] = [row[b], row[a]];
    }
    left.splice(0, size, ...row.slice(n - size));
  }
  for (let i = n - size; i < n; i++) {               //@ place
    const digit = Math.floor(rank / orders[n - 1 - i]);  //@ place
    rank %= orders[n - 1 - i];                       //@ place
    row[i] = left.splice(digit, 1)[0];               //@ place
  }
  return row;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] roundsLater(int[] bells, long k) {
    int n = bells.length, size = Math.min(n, 18);    //@ begin
    int[] row = bells.clone();                       //@ begin
    long[] orders = new long[size + 1];              //@ begin
    orders[0] = 1;                                   //@ begin
    for (int i = 1; i <= size; i++) orders[i] = orders[i - 1] * i;  //@ begin
    long rank = k;
    for (int i = n - size; i < n; i++) {             //@ rank
      int smaller = 0;                               //@ rank
      for (int j = i + 1; j < n; j++) if (row[j] < row[i]) smaller++;  //@ rank
      rank += smaller * orders[n - 1 - i];           //@ rank
    }
    Arrays.sort(row, n - size, n);                   //@ last
    turn(row, n - size, n - 1);                      //@ last
    if (rank >= orders[size]) {                      //@ last
      rank -= orders[size];                          //@ over
      int i = n - 2;                                 //@ over
      while (i >= 0 && row[i] > row[i + 1]) i--;     //@ over
      if (i < 0) {                                   //@ over
        return row;                                  //@ ends
      }
      int j = n - 1;
      while (row[j] < row[i]) j--;
      int bell = row[i];
      row[i] = row[j];
      row[j] = bell;
      turn(row, i + 1, n - 1);
    }
    List<Integer> left = new ArrayList<>();
    for (int i = n - size; i < n; i++) left.add(row[i]);
    Collections.sort(left);
    for (int i = n - size; i < n; i++) {             //@ place
      int digit = (int) (rank / orders[n - 1 - i]);  //@ place
      rank %= orders[n - 1 - i];                     //@ place
      row[i] = left.remove(digit);                   //@ place
    }
    return row;                                      //@ end
  }

  static void turn(int[] row, int a, int b) {
    for (; a < b; a++, b--) {
      int bell = row[a];
      row[a] = row[b];
      row[b] = bell;
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <vector>
using namespace std;

vector<int> roundsLater(const vector<int>& bells, long long k) {
  int n = bells.size(), size = min(n, 18);           //@ begin
  vector<int> row = bells;                           //@ begin
  vector<long long> orders = {1};                    //@ begin
  for (int i = 1; i <= size; i++) orders.push_back(orders[i - 1] * i);  //@ begin
  long long rank = k;
  for (int i = n - size; i < n; i++) {               //@ rank
    int smaller = 0;                                 //@ rank
    for (int j = i + 1; j < n; j++) smaller += row[j] < row[i];  //@ rank
    rank += smaller * orders[n - 1 - i];             //@ rank
  }
  sort(row.end() - size, row.end(), greater<int>());  //@ last
  if (rank >= orders[size]) {                        //@ last
    rank -= orders[size];                            //@ over
    int i = n - 2;                                   //@ over
    while (i >= 0 && row[i] > row[i + 1]) i--;       //@ over
    if (i < 0) {                                     //@ over
      return row;                                    //@ ends
    }
    int j = n - 1;
    while (row[j] < row[i]) j--;
    swap(row[i], row[j]);
    reverse(row.begin() + i + 1, row.end());
  }
  vector<int> left(row.end() - size, row.end());
  sort(left.begin(), left.end());
  for (int i = n - size; i < n; i++) {               //@ place
    int digit = rank / orders[n - 1 - i];            //@ place
    rank %= orders[n - 1 - i];                       //@ place
    row[i] = left[digit];                            //@ place
    left.erase(left.begin() + digit);                //@ place
  }
  return row;                                        //@ end
}
`,
      },
    },
    {
      id: 'add-like-on-paper',
      name: 'Add k like on paper',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'After 18 places at most 1 is left to carry. It goes on only as long as places are full, in the worst case through all 100,000, with one binary search of 17 looks for each.',
      idea: [
        'Describe each place by a digit: how many smaller bells ring behind it. The last place has nobody behind it and is always 0. The one before has 0 or 1, the next 0 to 2, and so on. From round to round these digits count up like the numbers on a clock on which every place has its own size.',
        'So add k on paper. Begin at the right: digit plus what is carried, divided by the size of the place. The remainder stays, the rest is carried to the left. As soon as nothing is carried any more, stop. Everything further left stays as it is.',
        'Then read the new digits from the left. A digit d means: of the bells that are left, take the one with d smaller ones.',
      ],
      right: 'The digits fix the order, because each one picks a bell among those that are left. A larger digit further left gives a later order, as a larger hour gives a later time. And for a fixed front the places behind run through all their digits once. So the order k rounds later has the digits of the present one plus k. If something is still carried at the front, there are not that many orders, and the ringing has ended.',
      use: 'Always. It needs no number larger than k, works for any number of bells, and the same carrying helps with dates, clocks and all counters with mixed sizes.',
      views: { digits: { type: 'grid', look: 'table', label: 'each place as a digit' }, row: { type: 'row', index: false, label: 'row' } },
      *steps({ bells, k }) {
        const n = bells.length, old = Array(n).fill(null), fresh = Array(n).fill(null), behind = [], digits = []
        const grid = (tone) => ({ digits: { rows: [[...bells], [...old], range(0, n).map((i) => n - i), [...fresh]], left: ['bell', 'digit', 'size', 'new'], tone } })
        let at = n, carry = k
        yield { at: 'begin', say: `The last place has one possible digit, the one before it two, then three. That is its size. Add ${k} from the right.`, vars: { carry }, ...grid({ kept: range(0, n).map((i) => [2, i]) }), row: { cells: bells.map(() => null) } }
        while (carry > 0 && at > 0) {
          at--
          const place = behind.filter((x) => x < bells[at]).length, total = place + carry, was = carry
          behind.splice(place, 0, bells[at])
          old[at] = place; fresh[at] = total % behind.length; digits.push(fresh[at]); carry = Math.floor(total / behind.length)
          yield {
            at: 'add', say: `${place ? `${many(place, 'smaller bell')} behind` : 'No smaller bell behind'} the ${bells[at]}. ${place} + ${was} = ${total}, and the size is ${behind.length}: write ${fresh[at]}, carry ${carry}.`,
            vars: { carry }, ...grid({ now: [[0, at], [1, at], [2, at]], good: [[3, at]], pair: range(at + 1, n).filter((j) => bells[j] < bells[at]).map((j) => [0, j]) }),
          }
        }
        behind.reverse()
        if (carry > 0) { yield { at: ['turn', 'over'], say: `There is no place left, but ${carry} to carry. So the orders are used up, and the falling one is the last.`, vars: { carry }, ...grid({ bad: fresh.map((_, i) => [3, i]) }), row: { cells: behind, tone: { good: range(0, n) } } }; return behind }
        const row = bells.slice(0, at), shown = () => [...row, ...Array(n - row.length).fill(null)]
        yield { at: ['turn', 'keep'], say: at ? `Nothing is left to carry. The first ${at === 1 ? 'bell stays' : `${at} bells stay`}.` : 'Nothing is left to carry. Now turn the new digits back into bells, from the left.', vars: { carry }, ...grid({ good: range(at, n).map((i) => [3, i]), kept: range(0, at).map((i) => [0, i]) }), row: { cells: shown(), tone: { kept: range(0, at) } } }
        while (digits.length) {
          const digit = digits.pop(), among = [...behind].reverse(), i = row.length
          row.push(behind.splice(behind.length - 1 - digit, 1)[0])
          yield { at: 'ring', say: among.length === 1 ? `The ${row[i]} is left for the last place.` : `Digit ${digit}: of ${words(among)} take the one with ${digit || 'no'} smaller. That is ${row[i]}.`, vars: { carry }, ...grid({ now: [[3, i]] }), row: { cells: shown(), tone: { kept: range(0, at), good: range(at, i), now: [i] } } }
        }
        yield { at: 'end', say: `This is the order ${many(k, 'round')} later.`, vars: { carry }, ...grid({}), row: { cells: row, tone: { good: range(0, n) } } }
        return row
      },
      code: {
        python: `
from bisect import bisect

def rounds_later(bells, k):
    behind, digits = [], []                     #@ begin
    at, carry = len(bells), k                   #@ begin
    while carry > 0 and at > 0:
        at -= 1                                 #@ add
        place = bisect(behind, bells[at])       #@ add
        behind.insert(place, bells[at])         #@ add
        carry, digit = divmod(place + carry, len(behind))  #@ add
        digits.append(digit)                    #@ add
    behind.reverse()                            #@ turn
    if carry > 0:                               #@ turn
        return behind                           #@ over
    row = bells[:at]                            #@ keep
    while digits:
        row.append(behind.pop(-1 - digits.pop()))  #@ ring
    return row                                  #@ end
`,
        js: `
function roundsLater(bells, k) {
  const behind = [], digits = [];               //@ begin
  let at = bells.length, carry = k;             //@ begin
  while (carry > 0 && at > 0) {
    at--;                                       //@ add
    let place = 0, high = behind.length;        //@ add
    while (place < high) {                      //@ add
      const mid = (place + high) >> 1;
      if (behind[mid] < bells[at]) place = mid + 1;
      else high = mid;
    }
    if (place === behind.length) behind.push(bells[at]);  //@ add
    else behind.splice(place, 0, bells[at]);    //@ add
    digits.push((place + carry) % behind.length);  //@ add
    carry = Math.floor((place + carry) / behind.length);  //@ add
  }
  behind.reverse();                             //@ turn
  if (carry > 0) {                              //@ turn
    return behind;                              //@ over
  }
  const row = bells.slice(0, at);               //@ keep
  while (digits.length) {
    const digit = digits.pop();                 //@ ring
    row.push(digit ? behind.splice(-1 - digit, 1)[0] : behind.pop());  //@ ring
  }
  return row;                                   //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] roundsLater(int[] bells, long k) {
    int n = bells.length, at = n;               //@ begin
    List<Integer> behind = new ArrayList<>();   //@ begin
    int[] digits = new int[n];                  //@ begin
    long carry = k;                             //@ begin
    while (carry > 0 && at > 0) {
      at--;                                     //@ add
      int place = -Collections.binarySearch(behind, bells[at]) - 1;  //@ add
      behind.add(place, bells[at]);             //@ add
      digits[at] = (int) ((place + carry) % behind.size());  //@ add
      carry = (place + carry) / behind.size();  //@ add
    }
    Collections.reverse(behind);                //@ turn
    int[] row = bells.clone();                  //@ turn
    if (carry > 0) {                            //@ turn
      for (int i = 0; i < n; i++) row[i] = behind.get(i);  //@ over
      return row;                               //@ over
    }
    for (int i = at; i < n; i++) {              //@ keep
      row[i] = behind.remove(behind.size() - 1 - digits[i]);  //@ ring
    }
    return row;                                 //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> roundsLater(const vector<int>& bells, long long k) {
  vector<int> behind, digits;                   //@ begin
  int at = bells.size();                        //@ begin
  long long carry = k;                          //@ begin
  while (carry > 0 && at > 0) {
    at--;                                       //@ add
    auto spot = lower_bound(behind.begin(), behind.end(), bells[at]);  //@ add
    long long total = (spot - behind.begin()) + carry;  //@ add
    behind.insert(spot, bells[at]);             //@ add
    digits.push_back(total % (long long)behind.size());  //@ add
    carry = total / (long long)behind.size();   //@ add
  }
  reverse(behind.begin(), behind.end());        //@ turn
  if (carry > 0) {                              //@ turn
    return behind;                              //@ over
  }
  vector<int> row(bells.begin(), bells.begin() + at);  //@ keep
  while (!digits.empty()) {
    auto spot = behind.end() - 1 - digits.back();  //@ ring
    row.push_back(*spot);                       //@ ring
    behind.erase(spot);                         //@ ring
    digits.pop_back();                          //@ ring
  }
  return row;                                   //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Counts from the beginning of the dictionary',
      js: `
function roundsLater(bells, k) {
  const row = [...bells].sort((a, b) => a - b), left = [], digits = [];
  while (k > 0 && row.length) {
    left.unshift(row.pop());
    digits.push(k % left.length);
    k = Math.floor(k / left.length);
  }
  if (k > 0) return left.reverse();
  while (digits.length) row.push(left.splice(digits.pop(), 1)[0]);
  return row;
}
`,
    },
    {
      name: 'Counts the present round as the first',
      js: `
function roundsLater(bells, k) {
  const behind = [], digits = [];
  let at = bells.length, carry = Math.max(0, k - 1);
  while (carry > 0 && at > 0) {
    at--;
    let place = behind.findIndex((x) => x > bells[at]);
    if (place < 0) place = behind.length;
    behind.splice(place, 0, bells[at]);
    digits.push((place + carry) % behind.length);
    carry = Math.floor((place + carry) / behind.length);
  }
  behind.reverse();
  if (carry > 0) return behind;
  const row = bells.slice(0, at);
  while (digits.length) row.push(behind.splice(behind.length - 1 - digits.pop(), 1)[0]);
  return row;
}
`,
    },
    {
      name: 'Loses what is carried over',
      js: `
function roundsLater(bells, k) {
  const behind = [], digits = [];
  let at = bells.length, carry = k;
  while (carry > 0 && at > 0) {
    at--;
    let place = behind.findIndex((x) => x > bells[at]);
    if (place < 0) place = behind.length;
    behind.splice(place, 0, bells[at]);
    digits.push((place + carry) % behind.length);
    carry = Math.floor(carry / behind.length);
  }
  behind.reverse();
  if (carry > 0) return behind;
  const row = bells.slice(0, at);
  while (digits.length) row.push(behind.splice(behind.length - 1 - digits.pop(), 1)[0]);
  return row;
}
`,
    },
    {
      name: 'Begins again when the orders are used up',
      js: `
function roundsLater(bells, k) {
  const behind = [], digits = [];
  let at = bells.length, carry = k;
  while (carry > 0 && at > 0) {
    at--;
    let place = behind.length;
    while (place > 0 && behind[place - 1] > bells[at]) place--;
    behind.splice(place, 0, bells[at]);
    digits.push((place + carry) % behind.length);
    carry = Math.floor((place + carry) / behind.length);
  }
  behind.reverse();
  const row = bells.slice(0, at);
  while (digits.length) row.push(behind.splice(behind.length - 1 - digits.pop(), 1)[0]);
  return row;
}
`,
    },
    {
      name: 'Changes the last 18 places only',
      js: `
function roundsLater(bells, k) {
  const behind = [], digits = [], first = Math.max(0, bells.length - 18);
  let at = bells.length, carry = k;
  while (carry > 0 && at > first) {
    at--;
    let place = behind.length;
    while (place > 0 && behind[place - 1] > bells[at]) place--;
    behind.splice(place, 0, bells[at]);
    digits.push((place + carry) % behind.length);
    carry = Math.floor((place + carry) / behind.length);
  }
  behind.reverse();
  const row = bells.slice(0, at);
  if (carry > 0) return [...row, ...behind];
  while (digits.length) row.push(behind.splice(behind.length - 1 - digits.pop(), 1)[0]);
  return row;
}
`,
    },
    {
      name: 'Keeps k in 32 bits',
      js: `
function roundsLater(bells, k) {
  const behind = [], digits = [];
  let at = bells.length, carry = k | 0;
  while (carry > 0 && at > 0) {
    at--;
    let place = behind.length;
    while (place > 0 && behind[place - 1] > bells[at]) place--;
    behind.splice(place, 0, bells[at]);
    digits.push((place + carry) % behind.length);
    carry = Math.floor((place + carry) / behind.length);
  }
  behind.reverse();
  if (carry > 0) return behind;
  const row = bells.slice(0, at);
  while (digits.length) row.push(behind.splice(behind.length - 1 - digits.pop(), 1)[0]);
  return row;
}
`,
    },
  ],
  mistakes: [
    { title: 'Counting from the first order', text: 'The k-th order of a dictionary is found with the digits of k alone. Here the counting begins at the order that is ringing now, so its own digits have to be added.', wrong: 'Counts from the beginning of the dictionary', shows: { bells: [2, 1, 3], k: 0 } },
    { title: 'Carrying only what comes from k', text: 'When digit and carry together are too large for a place, this gives one more to carry. Who divides only the carry by the size loses it.', wrong: 'Loses what is carried over', shows: { bells: [1, 5, 4, 3, 2], k: 1 } },
    { title: 'Stopping after 18 places', text: 'It is true that a quadrillion is smaller than the number of orders of 18 bells. But if these places are almost full, adding k still carries 1 to the next place. As in 1999 + 1, this can go on and on.' },
    { title: 'Beginning again at the front', text: 'With a single step to the next order many programs turn the last one back into the first. Here the ringing ends with the falling order, no matter how many rounds are left.', wrong: 'Begins again when the orders are used up', shows: { bells: [4, 3, 1, 2], k: 3 } },
  ],
  questions: [
    { q: 'What is the factorial number system?', a: 'A way to write numbers in which the places do not all count to ten. The last place counts to 1, the next to 2, then to 3 and so on. A one at the fourth place from the right is worth 3 · 2 · 1 = 6. Each order of n bells is one number with n such digits.' },
    { q: 'How do I go k rounds back?', a: 'Subtract k in the same digits, and borrow from the left where a digit is too small. If nothing is left to borrow at the front, you have come to the rising order.' },
    { q: 'How many rounds lie between two given orders?', a: 'Write both as digits and subtract one from the other, place by place. For more than 20 bells the result may need more than 64 bits, if the first bells differ.' },
    { q: 'What changes when two bells have the same number?', a: 'Then places do not have a fixed size any more, because exchanging equal bells makes no new order. You have to count the orders of the rest with the formula for repeated letters, at every place anew.' },
    { q: 'Why is the list turned round before the bells are taken out?', a: 'When the carry has gone through many places, their new digits are 0, so the smallest bell is taken each time. At the end of a list that costs one step. At the front all others would have to move up.' },
  ],
  related: ['next-larger-arrangement', 'k-th-arrangement', 'rotate-a-list-by-k', 'add-one-to-a-row-of-digits'],
}
