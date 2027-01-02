const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const places = (a, b) => (a === b ? `place ${a}` : `places ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const big = (text) => text.replace(/^./, (c) => c.toUpperCase())
const BELT = { type: 'row', bars: true, label: 'weight at each place' }
const sortPart = (row, [first, last, way]) => [...row.slice(0, first), ...row.slice(first, last + 1).sort((a, b) => (a - b) * way), ...row.slice(last + 1)]
const pair = (r, a, b, c, d) => [r.int(a, b), r.int(c, d)].sort((x, y) => x - y)
const half = (n) => Math.max(1, n >> 1)
const way = (r) => r.pick([1, -1])

// The guess with zeros and ones in a tree, with one thing changed, for a wrong answer
const guess = (waits) => `
function weightAtPlace(weights, orders, place) {
  const n = weights.length;
  const reaches = (x) => {
    const ones = Array(4 * n).fill(0), note = Array(4 * n).fill(-1);
    const build = (i, left, right) => {
      if (left === right) { ones[i] = weights[left] >= x ? 1 : 0; return; }
      const middle = (left + right) >> 1;
      build(2 * i, left, middle);
      build(2 * i + 1, middle + 1, right);
      ones[i] = ones[2 * i] + ones[2 * i + 1];
    };
    const fill = (i, left, right, first, last, value) => {
      if (first <= left && right <= last) { const found = ones[i]; ones[i] = value * (right - left + 1); note[i] = value; return found; }
      const middle = (left + right) >> 1;
      if (${waits}) { fill(2 * i, left, middle, left, middle, note[i]); fill(2 * i + 1, middle + 1, right, middle + 1, right, note[i]); note[i] = -1; }
      let found = 0;
      if (first <= middle) found += fill(2 * i, left, middle, first, last, value);
      if (last > middle) found += fill(2 * i + 1, middle + 1, right, first, last, value);
      ones[i] = ones[2 * i] + ones[2 * i + 1];
      return found;
    };
    build(1, 0, n - 1);
    for (const [first, last, way] of orders) {
      const count = fill(1, 0, n - 1, first, last, 0);
      if (count > 0) { if (way > 0) fill(1, 0, n - 1, last - count + 1, last, 1); else fill(1, 0, n - 1, first, first + count - 1, 1); }
    }
    return fill(1, 0, n - 1, place, place, 0) === 1;
  };
  return Math.max(...weights.filter((x) => reaches(x)), 1);
}
`

export default {
  rank: 28023,
  title: 'Sort stretches and look at one place',
  known: ['binary search on the answer with a zero one array', 'range sort queries'],
  also: ['sort subarrays ascending and descending', 'value at position after range sorts', 'zero one principle with a segment tree', 'assign sort queries'],
  level: 'very hard',
  sections: ['sorting', 'binary-search'],
  parts: { 'range-queries': 'count-and-rank' },
  tags: ['binary search', 'segment tree', 'sorting', 'counting'],
  topics: ['segment-trees', 'sorting'],
  about: 'Thousands of orders sort stretches of a row, rising or falling. You want to know only what stands at one place in the end.',

  task: [
    'Parcels lie on a long belt, one behind the other. `weights[i]` is the weight of the parcel at place `i` in grams, counted from 0. A machine carries out the `orders` one after the other. Each one is `[first, last, way]`: it sorts the parcels at the places `first` to `last`, both included. With `way = 1` the weights rise from left to right, with `way = -1` they fall. All other parcels stay where they are.',
    'A scale is built into the belt at the place `place`. Return the weight of the parcel that lies there after all orders.',
    'Two parcels can have the same weight.',
  ],
  call: {
    name: 'weightAtPlace',
    takes: {
      weights: { type: 'int[]', label: 'Weight of each parcel', min: 1, max: 1000000, least: 1, upTo: 100000, most: 8 },
      orders: { type: 'int[][]', label: 'Orders (first, last, way)', min: -1, max: 99999, least: 1, upTo: 50000, most: 5 },
      place: { type: 'int', label: 'Place of the scale', min: 0, max: 99999 },
    },
    gives: 'int',
    valid({ weights, orders, place }) {
      for (const order of orders) {
        if (order.length !== 3) return 'An order has three numbers: the first place, the last place and the way.'
        if (order[0] < 0 || order[0] > order[1]) return 'The first place of an order is 0 or more, and not behind the last one.'
        if (order[1] >= weights.length) return `The places go from 0 to ${weights.length - 1}.`
        if (order[2] !== 1 && order[2] !== -1) return 'The way is 1 for rising or -1 for falling.'
      }
      return place < weights.length ? undefined : `The scale is at one of the places 0 to ${weights.length - 1}.`
    },
  },
  time: 2000,
  examples: [
    { in: { weights: [5, 9, 2, 7, 4, 8, 3, 6], orders: [[1, 5, 1], [3, 7, -1], [0, 4, 1]], place: 3 }, out: 8, why: 'The row becomes 5 2 4 7 8 9 3 6, then 5 2 4 9 8 7 6 3, and at last 2 4 5 8 9 7 6 3. At place 3, counted from 0, lies the 8.' },
    { in: { weights: [10, 30, 20, 9], orders: [[0, 2, -1], [2, 3, 1]], place: 2 }, out: 9, why: 'After the first order the row is 30 20 10 9. The second one turns the last two round.' },
    { in: { weights: [6, 6, 1], orders: [[0, 1, 1]], place: 2 }, out: 1, why: 'The order does not reach the scale, and the 1 stays there.' },
  ],
  limits: [
    { is: '1 to 100,000 parcels and 1 to 50,000 orders', so: 'Sorting 87,500 parcels 50,000 times is far too much, even if they are nearly in order already.' },
    { is: 'Weights from 1 to 1,000,000 grams', so: 'Halving over the weights takes at most 17 guesses, because there are no more than 100,000 different ones.' },
  ],
  hints: [
    'You want one number, not the whole row. Turn the question round: is the parcel on the scale at the end at least `x` heavy? How much of the row do you have to know to answer that?',
    'For a fixed `x` write 1 for each parcel that is at least that heavy and 0 for the others. What does sorting a stretch of zeros and ones come down to?',
    'Count the ones of the stretch and write them to one end. With a tree that counts and fills ranges an order takes two visits. Now look at the guesses: which part of the work is the same for every `x`?',
  ],
  asks: {
    views: { belt: BELT },
    *steps({ weights, orders, place }) {
      let row = [...weights]
      const draw = (say, tone = {}, span, vars = {}) => ({ say, vars, belt: { cells: [...row], at: { scale: place }, tone, span: span ? { order: span } : {} } })
      yield draw('Eight parcels on the belt. The scale is at place 3, counted from 0.')
      const say = ['The first order sorts places 1 to 5 so that the weights rise. The others stay.', 'The second order sorts places 3 to 7, and this time the weights fall.', 'The third order sorts places 0 to 4, rising again.']
      for (const [k, order] of orders.entries()) {
        row = sortPart(row, order)
        yield draw(say[k], { now: range(order[0], order[1] + 1) }, [order[0], order[1]])
      }
      yield draw('Only the parcel on the scale is asked for. It weighs 8.', { good: [place] }, undefined, { answer: row[place] })
    },
  },
  hidden: [
    { name: 'One parcel', in: { weights: [1000000], orders: [[0, 0, -1]], place: 0 }, breaks: 'A search with nothing to halve, and a tree that is a single leaf.' },
    { name: 'Falling, first place', in: { weights: [2, 8, 5], orders: [[0, 2, -1]], place: 0 }, breaks: 'Taking -1 for rising. The heaviest parcel has to come first here.', catches: ['Swaps rising and falling'] },
    { name: 'The heaviest goes to the end', in: { weights: [9, 3, 7, 1], orders: [[0, 3, 1]], place: 3 }, breaks: 'Leaving the last place of an order out. The 9 belongs exactly there.', catches: ['Leaves out the last place of an order'] },
    { name: 'An order that stops before the scale', in: { weights: [8, 2, 6, 4, 1], orders: [[0, 2, 1], [2, 4, 1]], place: 4 }, breaks: 'Skipping orders that do not contain the place of the scale. The first one brings the 8 to where the second one takes it.', catches: ['Skips orders that do not reach the scale'] },
    { name: 'Two orders, one over the scale', in: { weights: [3, 9, 1, 7, 5], orders: [[0, 3, -1], [2, 4, 1]], place: 4 }, breaks: 'Carrying out only the last order that contains the place, on the row from the start. By then the 7 is gone from there.', catches: ['Only the last order over the scale'] },
    { name: 'Weights of different length', in: { weights: [1000, 9, 20, 300], orders: [[0, 3, 1]], place: 0 }, breaks: 'Sorting numbers as if they were words. Then 1000 comes first, because 1 comes before 9.', catches: ['Sorts the weights as words'] },
    { name: 'All of one weight', in: { weights: [5, 5, 5, 5], orders: [[0, 3, -1], [1, 2, 1]], place: 2 }, breaks: 'A search that waits for a guess that is not reached. Each guess there is holds here.' },
    { name: 'Light ones pushed into a full stretch', in: { weights: [1, 1, 1, 1, 9, 9, 9, 9], orders: [[0, 7, 1], [0, 7, -1], [0, 5, -1], [3, 6, 1]], place: 3 }, breaks: 'A fill with zeros that is taken for no fill at all, because 0 looks like nothing.', catches: ['Takes a fill with zeros for no fill'] },
    { name: 'Three thousand parcels, by chance', size: 3000, make: 'random', breaks: 'Any slip at the ends of a stretch or in the search. 1,500 orders of every length.', catches: ['Leaves out the last place of an order', 'Skips orders that do not reach the scale'] },
    { name: 'Largest size, short orders', size: 100000, make: (r, n) => ({ weights: r.ints(n, 1, 1000000), orders: r.list(half(n), () => { const a = r.int(0, n - 1); return [a, Math.min(n - 1, a + r.int(1, 3)), way(r)] }), place: n >> 1 }), breaks: 'A way that gets slow when the row stays cut into very many sorted pieces.', near: ['guess-and-fill: python'] },
    { name: 'Largest size, nearly the whole row', size: 100000, make: (r, n) => ({ weights: r.ints(n, 1, 1000000), orders: r.list(half(n), () => [r.int(0, n >> 3), r.int(n - 1 - (n >> 3), n - 1), way(r)]), place: n >> 1 }), breaks: 'Sorting for real. About 87,500 parcels are put in order 50,000 times.', catches: ['sort-each-stretch', 'guess-and-fill: python'], near: ['guess-and-fill: js, cpp'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Sorting for real, and also a tree in which each guess carries out all orders again with a hundred steps each.', catches: ['sort-each-stretch: python, js, cpp', 'guess-and-fill: python'], near: ['sort-each-stretch: java', 'guess-and-fill: js, cpp'] },
    { name: 'Largest size, scale at the very end', size: 100000, make: (r, n) => ({ weights: r.ints(n, 1, 1000000), orders: [...r.list(half(n) - 1, () => [...pair(r, 0, n - 1, 0, n - 1), way(r)]), [0, n - 1, -1]], place: n - 1 }), want: ({ weights }) => weights.reduce((a, b) => Math.min(a, b)), breaks: 'A count that is off by one at the end of the row. The last order brings the lightest parcel onto the scale.', catches: ['sort-each-stretch: python, js, cpp', 'guess-and-fill: python'], near: ['sort-each-stretch: java', 'guess-and-fill: js, cpp'] },
  ],
  random: (r, n = 0) => {
    const size = n || r.int(1, 8)
    return { weights: r.ints(size, 1, n ? 1000000 : r.pick([9, 20])), orders: r.list(n ? half(n) : r.int(1, 5), () => [...pair(r, 0, size - 1, 0, size - 1), way(r)]), place: r.int(0, size - 1) }
  },
  worst: (n) => ({ weights: range(0, n).map((i) => ((i * 7919) % 1000003) % 1000000 + 1), orders: range(0, half(n)).map((i) => [i % (n >> 2 || 1), n - 1 - ((i * 7) % (n >> 2 || 1)), i % 2 ? 1 : -1]), place: n >> 1 }),

  approaches: [
    {
      id: 'sort-each-stretch',
      name: 'Do what the machine does',
      time: 'O(q · n log n)', space: 'O(n)',
      growth: false,
      cost: 'For q orders, each of which can sort the whole row of n parcels. All of them are moved, though only one is asked for.',
      idea: 'Take the orders one after the other. Cut the stretch out, sort it, turn it round if it has to fall, and put it back. At the end read the weight at the place of the scale.',
      right: 'After each order the list is the row on the belt. So at the end the entry at `place` is the parcel on the scale.',
      use: 'For a few thousand parcels, or if the whole row is wanted in the end and there are few orders.',
      views: { belt: BELT },
      *steps({ weights, orders, place }) {
        let row = [...weights]
        const draw = (at, say, tone = {}, span, vars = {}) => ({ at, say, vars, belt: { cells: [...row], at: { scale: place }, tone, span: span ? { order: span } : {} } })
        yield draw('copy', `The row at the start. ${weights[place]} lies on the scale.`)
        for (const order of orders) {
          const [first, last, turn] = order
          row = sortPart(row, order)
          yield draw(['sort'], `${big(places(first, last))}, ${turn > 0 ? 'rising' : 'falling'}: ${row.slice(first, last + 1).join(', ')}. ${row[place]} lies on the scale now.`, { now: range(first, last + 1) }, [first, last])
        }
        yield draw('look', `All orders are done. The parcel on the scale weighs ${row[place]}.`, { good: [place] })
        return row[place]
      },
      code: {
        python: `
def weight_at_place(weights, orders, place):
    row = list(weights)                                                    #@ copy
    for first, last, way in orders:
        row[first:last + 1] = sorted(row[first:last + 1], reverse=way < 0)  #@ sort
    return row[place]                                                      #@ look
`,
        js: `
function weightAtPlace(weights, orders, place) {
  const row = Int32Array.from(weights);            //@ copy
  for (const [first, last, way] of orders) {
    const stretch = row.subarray(first, last + 1); //@ sort
    stretch.sort();                                //@ sort
    if (way < 0) stretch.reverse();                //@ sort
  }
  return row[place];                               //@ look
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int weightAtPlace(int[] weights, int[][] orders, int place) {
    int[] row = weights.clone();                   //@ copy
    for (int[] order : orders) {
      int first = order[0], last = order[1];
      Arrays.sort(row, first, last + 1);           //@ sort
      for (int a = first, b = last; order[2] < 0 && a < b; a++, b--) {  //@ sort
        int kept = row[a];
        row[a] = row[b];
        row[b] = kept;
      }
    }
    return row[place];                             //@ look
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <vector>
using namespace std;

int weightAtPlace(const vector<int>& weights, const vector<vector<int>>& orders,
                  int place) {
  vector<int> row = weights;                       //@ copy
  for (const vector<int>& order : orders) {
    auto from = row.begin() + order[0], to = row.begin() + order[1] + 1; //@ sort
    if (order[2] > 0) sort(from, to);              //@ sort
    else sort(from, to, greater<int>());           //@ sort
  }
  return row[place];                               //@ look
}
`,
      },
    },
    {
      id: 'guess-and-fill',
      name: 'Guess the weight and sort zeros and ones',
      time: 'O((n + q log n) log n)', space: 'O(n)',
      growth: false,
      cost: 'For q orders. Each of the 17 guesses for 100,000 different weights builds a tree and then visits it twice for every order.',
      idea: [
        'Ask only: does a parcel of at least `x` lie on the scale in the end? For that the weights themselves do not matter. Write 1 for a parcel of at least `x`, and 0 for a lighter one.',
        'Sorting a stretch of zeros and ones means: take all ones out, count them, and put them back at the right end for rising, at the left end for falling. A tree that fills ranges does it in two visits.',
        'If the answer for `x` is yes, it is yes for every smaller weight too. So halve over the different weights and find the largest one that holds.',
      ],
      right: 'The machine only compares weights. Sorting first and then writing zeros and ones gives the same row as writing them first and then sorting, because all parcels of at least `x` come behind all lighter ones in both cases. So the digit on the scale is right for each guess. And the weight on the scale is the largest `x` for which that digit is 1.',
      use: 'When one value is asked after steps that only compare: fix a bound, and the numbers become zeros and ones.',
      views: { belt: { ...BELT, label: 'weights at the start' }, ones: { type: 'row', label: 'is it at least x? After the orders so far' } },
      *steps({ weights, orders, place }) {
        const values = [...new Set(weights)].sort((a, b) => a - b)
        let low = 0, high = values.length - 1, row = [], x = 0
        const draw = (at, say, tone = {}, span, vars = {}) => ({
          at, say, vars,
          belt: { cells: weights, tone: x ? { pair: range(0, weights.length).filter((i) => weights[i] >= x) } : {} },
          ones: { cells: [...row], at: { scale: place }, tone, span: span ? { order: span } : {} },
        })
        row = weights.map(() => '')
        yield draw('start', `${values.length === 1 ? 'There is one weight' : `There are ${values.length} different weights`}, from ${values[0]} to ${values.at(-1)}. One of them lies on the scale in the end.`)
        while (low < high) {
          const middle = (low + high + 1) >> 1
          x = values[middle]
          row = weights.map((w) => (w >= x ? 1 : 0))
          yield draw(['guess', 'zeros'], `Is it at least ${x}? ${row.filter(Boolean).length === 1 ? `One of the ${row.length} parcels weighs that much. It becomes a one.` : `${row.filter(Boolean).length} of the ${row.length} parcels weigh that much. They become ones.`}`, {}, undefined, { x })
          for (const [first, last, turn] of orders) {
            const count = row.slice(first, last + 1).filter(Boolean).length
            row = sortPart(row, [first, last, turn])
            const at = range(first, last + 1).filter((i) => row[i])
            yield draw(count ? ['take', turn > 0 ? 'right' : 'left'] : 'take', `${big(places(first, last))}, ${turn > 0 ? 'rising' : 'falling'}: ${count === 0 ? 'no one in there, only zeros' : `take out ${count === 1 ? 'the single one' : `${count} ones`} and put ${count === 1 ? 'it' : 'them'} back at the ${turn > 0 ? 'right' : 'left'} end`}.`, { now: at }, [first, last], { count })
          }
          const yes = row[place] === 1
          if (yes) low = middle
          else high = middle - 1
          yield draw(yes ? ['look', 'up'] : ['look', 'down'], yes ? `A 1 lies on the scale: the weight is ${x} or more.` : `A 0 lies on the scale: the weight is below ${x}.`, { [yes ? 'good' : 'bad']: [place] }, undefined, { x })
        }
        x = values[low]
        yield draw('answer', `Only ${x} is left, so this parcel lies on the scale.`, {}, undefined, { x })
        return x
      },
      code: {
        python: `
def weight_at_place(weights, orders, place):
    n = len(weights)

    def reaches(x):
        ones, note = [0] * (4 * n), [-1] * (4 * n)

        def build(i, left, right):
            if left == right:
                ones[i] = 1 if weights[left] >= x else 0                   #@ zeros
                return
            middle = (left + right) // 2
            build(2 * i, left, middle)
            build(2 * i + 1, middle + 1, right)
            ones[i] = ones[2 * i] + ones[2 * i + 1]

        def fill(i, left, right, first, last, value):
            # write value into the range, return how many ones were there before
            if first <= left and right <= last:
                found, ones[i], note[i] = ones[i], value * (right - left + 1), value
                return found
            middle, found = (left + right) // 2, 0
            if note[i] >= 0:
                fill(2 * i, left, middle, left, middle, note[i])
                fill(2 * i + 1, middle + 1, right, middle + 1, right, note[i])
                note[i] = -1
            if first <= middle:
                found += fill(2 * i, left, middle, first, last, value)
            if last > middle:
                found += fill(2 * i + 1, middle + 1, right, first, last, value)
            ones[i] = ones[2 * i] + ones[2 * i + 1]
            return found

        build(1, 0, n - 1)
        for first, last, way in orders:
            count = fill(1, 0, n - 1, first, last, 0)                      #@ take
            if count and way > 0:
                fill(1, 0, n - 1, last - count + 1, last, 1)               #@ right
            elif count:
                fill(1, 0, n - 1, first, first + count - 1, 1)             #@ left
        return fill(1, 0, n - 1, place, place, 0) == 1                     #@ look

    values = sorted(set(weights))                                          #@ start
    low, high = 0, len(values) - 1                                         #@ start
    while low < high:
        middle = (low + high + 1) // 2                                     #@ guess
        if reaches(values[middle]):                                        #@ guess
            low = middle                                                   #@ up
        else:
            high = middle - 1                                              #@ down
    return values[low]                                                     #@ answer
`,
        js: `
function weightAtPlace(weights, orders, place) {
  const n = weights.length, ones = new Int32Array(4 * n), note = new Int8Array(4 * n);

  const build = (i, left, right, x) => {
    note[i] = -1;
    if (left === right) {
      ones[i] = weights[left] >= x ? 1 : 0;                                //@ zeros
      return;
    }
    const middle = (left + right) >> 1;
    build(2 * i, left, middle, x);
    build(2 * i + 1, middle + 1, right, x);
    ones[i] = ones[2 * i] + ones[2 * i + 1];
  };
  // Write value into the range, return how many ones were there before
  const fill = (i, left, right, first, last, value) => {
    let found = 0;
    if (first <= left && right <= last) {
      found = ones[i];
      ones[i] = value * (right - left + 1);
      note[i] = value;
      return found;
    }
    const middle = (left + right) >> 1;
    if (note[i] >= 0) {
      fill(2 * i, left, middle, left, middle, note[i]);
      fill(2 * i + 1, middle + 1, right, middle + 1, right, note[i]);
      note[i] = -1;
    }
    if (first <= middle) found += fill(2 * i, left, middle, first, last, value);
    if (last > middle) found += fill(2 * i + 1, middle + 1, right, first, last, value);
    ones[i] = ones[2 * i] + ones[2 * i + 1];
    return found;
  };
  const reaches = (x) => {
    build(1, 0, n - 1, x);
    for (const [first, last, way] of orders) {
      const count = fill(1, 0, n - 1, first, last, 0);                     //@ take
      if (count === 0) continue;
      if (way > 0) fill(1, 0, n - 1, last - count + 1, last, 1);           //@ right
      else fill(1, 0, n - 1, first, first + count - 1, 1);                 //@ left
    }
    return fill(1, 0, n - 1, place, place, 0) === 1;                       //@ look
  };

  const values = [...new Set(weights)].sort((a, b) => a - b);              //@ start
  let low = 0, high = values.length - 1;                                   //@ start
  while (low < high) {
    const middle = (low + high + 1) >> 1;                                  //@ guess
    if (reaches(values[middle])) low = middle;                             //@ guess up
    else high = middle - 1;                                                //@ down
  }
  return values[low];                                                      //@ answer
}
`,
        java: `
class Solution {
  static int[] ones, note, weights;

  static void build(int i, int left, int right, int x) {
    note[i] = -1;
    if (left == right) {
      ones[i] = weights[left] >= x ? 1 : 0;                                //@ zeros
      return;
    }
    int middle = (left + right) / 2;
    build(2 * i, left, middle, x);
    build(2 * i + 1, middle + 1, right, x);
    ones[i] = ones[2 * i] + ones[2 * i + 1];
  }

  // Write value into the range, return how many ones were there before
  static int fill(int i, int left, int right, int first, int last, int value) {
    int found = 0, middle = (left + right) / 2;
    if (first <= left && right <= last) {
      found = ones[i];
      ones[i] = value * (right - left + 1);
      note[i] = value;
      return found;
    }
    if (note[i] >= 0) {
      fill(2 * i, left, middle, left, middle, note[i]);
      fill(2 * i + 1, middle + 1, right, middle + 1, right, note[i]);
      note[i] = -1;
    }
    if (first <= middle) found += fill(2 * i, left, middle, first, last, value);
    if (last > middle) found += fill(2 * i + 1, middle + 1, right, first, last, value);
    ones[i] = ones[2 * i] + ones[2 * i + 1];
    return found;
  }

  static boolean reaches(int x, int[][] orders, int place) {
    int end = weights.length - 1;
    build(1, 0, end, x);
    for (int[] order : orders) {
      int first = order[0], last = order[1];
      int count = fill(1, 0, end, first, last, 0);                         //@ take
      if (count == 0) continue;
      if (order[2] > 0) fill(1, 0, end, last - count + 1, last, 1);        //@ right
      else fill(1, 0, end, first, first + count - 1, 1);                   //@ left
    }
    return fill(1, 0, end, place, place, 0) == 1;                          //@ look
  }

  static int weightAtPlace(int[] given, int[][] orders, int place) {
    weights = given;
    ones = new int[4 * given.length];
    note = new int[4 * given.length];
    int[] values = java.util.Arrays.stream(given).sorted().distinct().toArray();  //@ start
    int low = 0, high = values.length - 1;                                 //@ start
    while (low < high) {
      int middle = (low + high + 1) / 2;                                   //@ guess
      if (reaches(values[middle], orders, place)) low = middle;            //@ guess up
      else high = middle - 1;                                              //@ down
    }
    return values[low];                                                    //@ answer
  }
}
`,
        cpp: `
#include <set>
#include <vector>
using namespace std;

static vector<int> ones, note;

static void build(int i, int left, int right, const vector<int>& weights, int x) {
  note[i] = -1;
  if (left == right) {
    ones[i] = weights[left] >= x ? 1 : 0;                                  //@ zeros
    return;
  }
  int middle = (left + right) / 2;
  build(2 * i, left, middle, weights, x);
  build(2 * i + 1, middle + 1, right, weights, x);
  ones[i] = ones[2 * i] + ones[2 * i + 1];
}

// Write value into the range, return how many ones were there before
static int fill(int i, int left, int right, int first, int last, int value) {
  int found = 0, middle = (left + right) / 2;
  if (first <= left && right <= last) {
    found = ones[i];
    ones[i] = value * (right - left + 1);
    note[i] = value;
    return found;
  }
  if (note[i] >= 0) {
    fill(2 * i, left, middle, left, middle, note[i]);
    fill(2 * i + 1, middle + 1, right, middle + 1, right, note[i]);
    note[i] = -1;
  }
  if (first <= middle) found += fill(2 * i, left, middle, first, last, value);
  if (last > middle) found += fill(2 * i + 1, middle + 1, right, first, last, value);
  ones[i] = ones[2 * i] + ones[2 * i + 1];
  return found;
}

int weightAtPlace(const vector<int>& weights, const vector<vector<int>>& orders,
                  int place) {
  int end = weights.size() - 1;
  ones.assign(4 * weights.size(), 0);
  note.assign(4 * weights.size(), -1);
  auto reaches = [&](int x) {
    build(1, 0, end, weights, x);
    for (const vector<int>& order : orders) {
      int first = order[0], last = order[1];
      int count = fill(1, 0, end, first, last, 0);                         //@ take
      if (count == 0) continue;
      if (order[2] > 0) fill(1, 0, end, last - count + 1, last, 1);        //@ right
      else fill(1, 0, end, first, first + count - 1, 1);                   //@ left
    }
    return fill(1, 0, end, place, place, 0) == 1;                          //@ look
  };
  set<int> different(weights.begin(), weights.end());                      //@ start
  vector<int> values(different.begin(), different.end());                  //@ start
  int low = 0, high = values.size() - 1;                                   //@ start
  while (low < high) {
    int middle = (low + high + 1) / 2;                                     //@ guess
    if (reaches(values[middle])) low = middle;                             //@ guess up
    else high = middle - 1;                                                //@ down
  }
  return values[low];                                                      //@ answer
}
`,
      },
    },
    {
      id: 'plan-the-cuts-once',
      name: 'Plan the cuts once, then only count',
      time: 'O((n + q) log n)', space: 'O(n + q)',
      growth: false,
      cost: 'For q orders. Each makes at most five new pieces, found in O(log n) in a sorted map, as in Java and C++. Python moves a part of a list instead and JavaScript looks through bits, quick enough here. A guess runs through the n + 5q entries at most once.',
      idea: [
        'Keep guessing with zeros and ones, but look at the row as pieces that are sorted already. At the start each parcel is a piece. An order cuts at most two pieces at its ends and joins everything between them into one new piece.',
        'Where the cuts are does not depend on the guess. So make the plan once and write down how each new piece comes about.',
        'For a guess only the number of ones in each piece is needed. A joined piece has the sum. If a piece is cut, its ones lie on one side: on the right if it rises, on the left if it falls. That part gets as many as fit, the other part gets what spills over.',
      ],
      right: 'In a sorted piece of zeros and ones the count says everything, for all ones stand at the heavy end. So the counts of the pieces describe the whole row at every moment, and each entry of the plan gives the count of a new piece from older ones. At the end the scale lies in one piece, and it shows a 1 if the ones reach from the heavy end to its place.',
      use: 'When the same steps are run again for many guesses. What does not depend on the guess is worked out once.',
      views: { row: { type: 'intervals', label: 'sorted pieces, one row per order' } },
      *steps({ weights, orders, place }) {
        const n = weights.length, begin = range(0, n), end = range(1, n + 1), rising = Array(n).fill(true), made = [], rows = [range(0, n)]
        const make = (b, e, up, parts, spill) => { begin.push(b); end.push(e); rising.push(up); made.push([parts, spill]); return begin.length - 1 }
        const cut = (piece, at) => { const up = rising[piece], left = make(begin[piece], at, up, [piece], up ? end[piece] - at : 0); return [left, make(at, end[piece], up, [piece], up ? 0 : at - begin[piece])] }
        const size = (p) => end[p] - begin[p]
        let ones, x
        const draw = (at, say, vars = {}, tone = {}) => {
          const all = rows.flatMap((row, k) => row.map((p) => [p, k]))
          return {
            at, say, vars,
            row: { bars: all.map(([p]) => [begin[p], end[p], ones ? (size(p) === 1 ? String(ones[p]) : `${ones[p]} of ${size(p)}`) : size(p) === 1 ? String(p < n ? weights[p] : '1') : rising[p] ? 'rising' : 'falling']), row: all.map(([, k]) => k), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, range(0, all.length).filter((i) => list.some(([p, k]) => p === all[i][0] && k === all[i][1]))])), at: { scale: place + 0.5 } },
          }
        }
        yield draw('pieces', `${n === 1 ? 'One parcel, one piece' : `${n} parcels, ${n} pieces`}. ${n === 1 ? 'It is' : 'Each is'} sorted as it is.`)
        for (const [first, last, turn] of orders) {
          const row = rows.at(-1), i = row.findIndex((p) => end[p] > first), j = row.findLastIndex((p) => begin[p] <= last) + 1
          const inside = row.slice(i, j), before = [], after = [], cuts = []
          if (end[inside.at(-1)] > last + 1) { const [a, b] = cut(inside.at(-1), last + 1); inside.splice(-1, 1, a); after.push(b); cuts.push(last + 1) }
          if (begin[inside[0]] < first) { const [a, b] = cut(inside[0], first); inside[0] = b; before.push(a); cuts.unshift(first) }
          const joined = make(first, last + 1, turn > 0, inside, 0)
          rows.push([...row.slice(0, i), ...before, joined, ...after, ...row.slice(j)])
          yield draw(['find', ...(cuts.length ? ['cut'] : []), ...(after.length ? ['behind'] : []), ...(before.length ? ['front'] : []), 'join'], `${big(places(first, last))}, ${turn > 0 ? 'rising' : 'falling'}: ${cuts.length ? `cut ${cuts.length === 1 ? 'a piece' : 'the row'} before ${cuts.map((c) => `place ${c}`).join(' and ')}, then join` : 'join'} ${inside.length === 1 ? 'the one piece' : `${inside.length} pieces`} inside into one.`, {}, { now: [[joined, rows.length - 1]], pair: [...before, ...after].map((p) => [p, rows.length - 1]) })
        }
        const target = rows.at(-1).find((p) => begin[p] <= place && place < end[p]), needed = rising[target] ? end[target] - place : place - begin[target] + 1, mine = [[target, rows.length - 1]]
        yield draw('needed', `The scale lies in the piece of ${places(begin[target], end[target] - 1)}, ${size(target) === 1 ? 'alone' : rising[target] ? 'which rises' : 'which falls'}. It shows a 1 if this piece has ${needed === 1 ? 'a one' : `${needed} ones or more`}.`, { needed }, { good: mine })
        const values = [...new Set(weights)].sort((a, b) => a - b)
        let low = 0, high = values.length - 1
        while (low < high) {
          const middle = (low + high + 1) >> 1
          x = values[middle]
          ones = weights.map((w) => (w >= x ? 1 : 0))
          for (const [k, [parts, spill]] of made.entries()) ones.push(Math.min(size(n + k), Math.max(0, parts.reduce((a, p) => a + ones[p], 0) - spill)))
          yield draw(['guess', 'start', 'count'], `At least ${x}? Run through the plan with counts: ${rows.map((row) => row.map((p) => ones[p]).join(' ')).join(', then ')}.`, { x }, { now: mine })
          const yes = ones[target] >= needed
          if (yes) low = middle
          else high = middle - 1
          yield draw(['enough', yes ? 'up' : 'down'], `The piece with the scale has ${ones[target]} ${ones[target] === 1 ? 'one' : 'ones'} and needs ${needed}: ${yes ? `${x} or more` : `less than ${x}`}.`, { x }, { [yes ? 'good' : 'bad']: mine })
        }
        yield draw('answer', `One weight is left: ${values[low]}.`, { x: values[low] })
        return values[low]
      },
      code: {
        python: `
from bisect import bisect_right

def weight_at_place(weights, orders, place):
    n = len(weights)
    begin, end, rising = list(range(n)), list(range(1, n + 1)), [True] * n  #@ pieces
    row = list(range(n))       # the pieces on the belt, from left to right  #@ pieces
    made = []                  # how the ones of each new piece come about   #@ pieces

    def new(b, e, up, parts, spill):
        begin.append(b)
        end.append(e)
        rising.append(up)
        made.append((parts, spill, e - b))
        return len(begin) - 1

    def cut(piece, at):
        b, e, up = begin[piece], end[piece], rising[piece]
        left = new(b, at, up, [piece], e - at if up else 0)                #@ cut
        return left, new(at, e, up, [piece], 0 if up else at - b)          #@ cut

    for first, last, way in orders:
        i = bisect_right(row, first, key=begin.__getitem__) - 1            #@ find
        j = bisect_right(row, last, key=begin.__getitem__)                 #@ find
        inside, before, after = row[i:j], [], []                           #@ find
        if end[inside[-1]] > last + 1:
            inside[-1], rest = cut(inside[-1], last + 1)                   #@ behind
            after = [rest]                                                 #@ behind
        if begin[inside[0]] < first:
            rest, inside[0] = cut(inside[0], first)                        #@ front
            before = [rest]                                                #@ front
        row[i:j] = before + [new(first, last + 1, way > 0, inside, 0)] + after  #@ join

    target = row[bisect_right(row, place, key=begin.__getitem__) - 1]      #@ needed
    needed = end[target] - place if rising[target] else place - begin[target] + 1  #@ needed

    def reaches(x):
        ones = [1 if w >= x else 0 for w in weights]                       #@ start
        for parts, spill, length in made:                                  #@ count
            count = -spill                                                 #@ count
            for p in parts:                                                #@ count
                count += ones[p]                                           #@ count
            ones.append(0 if count < 0 else length if count > length else count)  #@ count
        return ones[target] >= needed                                      #@ enough

    values = sorted(set(weights))
    low, high = 0, len(values) - 1
    while low < high:
        middle = (low + high + 1) // 2                                     #@ guess
        if reaches(values[middle]):                                        #@ guess
            low = middle                                                   #@ up
        else:
            high = middle - 1                                              #@ down
    return values[low]                                                     #@ answer
`,
        js: `
function weightAtPlace(weights, orders, place) {
  const pieces = weights.map((_, i) => ({ begin: i, end: i + 1, rising: true }));  //@ pieces
  const startsAt = Int32Array.from(pieces.keys());   // which piece starts there        //@ pieces
  const starts = new Int32Array((weights.length >> 5) + 1).fill(-1);   // as bits
  // The piece that holds a place begins right there or at the nearest start before it
  const holder = (at) => {
    let word = at >> 5, bits = starts[word] & ((2 << (at & 31)) - 1);
    while (bits === 0) bits = starts[--word];
    return startsAt[word * 32 + 31 - Math.clz32(bits)];
  };
  const put = (piece) => {
    const at = pieces[piece].begin;
    startsAt[at] = piece;
    starts[at >> 5] |= 1 << (at & 31);
  };

  // A new piece gets the ones of its parts, less those that spill into its neighbour
  const add = (begin, end, rising, parts, spill) =>
    pieces.push({ begin, end, rising, parts, spill }) - 1;
  const cut = (piece, at) => {
    const { begin, end, rising } = pieces[piece];
    return [add(begin, at, rising, [piece], rising ? end - at : 0),        //@ cut
      add(at, end, rising, [piece], rising ? 0 : at - begin)];             //@ cut
  };

  for (const [first, last, way] of orders) {
    const inside = [];                                                     //@ find
    for (let at = pieces[holder(first)].begin; at <= last; at = pieces[startsAt[at]].end) {  //@ find
      inside.push(startsAt[at]);                                           //@ find
      starts[at >> 5] &= ~(1 << (at & 31));                                //@ find
    }
    if (pieces[inside.at(-1)].end > last + 1) {
      const [left, right] = cut(inside.pop(), last + 1);                   //@ behind
      inside.push(left);                                                   //@ behind
      put(right);                                                          //@ behind
    }
    if (pieces[inside[0]].begin < first) {
      const [left, right] = cut(inside[0], first);                         //@ front
      put(left);                                                           //@ front
      inside[0] = right;                                                   //@ front
    }
    put(add(first, last + 1, way > 0, inside, 0));                         //@ join
  }

  const target = holder(place), { begin, end, rising } = pieces[target];  //@ needed
  const needed = rising ? end - place : place - begin + 1;                 //@ needed
  const ones = new Int32Array(pieces.length);
  const reaches = (x) => {
    weights.forEach((w, i) => { ones[i] = w >= x ? 1 : 0; });              //@ start
    for (let k = weights.length; k < pieces.length; k++) {                 //@ count
      const { begin: from, end: to, parts, spill } = pieces[k];            //@ count
      let sum = -spill;                                                    //@ count
      for (const p of parts) sum += ones[p];                               //@ count
      ones[k] = Math.max(0, Math.min(to - from, sum));                     //@ count
    }
    return ones[target] >= needed;                                         //@ enough
  };

  const values = [...new Set(weights)].sort((a, b) => a - b);
  let low = 0, high = values.length - 1;
  while (low < high) {
    const middle = (low + high + 1) >> 1;                                  //@ guess
    if (reaches(values[middle])) low = middle;                             //@ guess up
    else high = middle - 1;                                                //@ down
  }
  return values[low];                                                      //@ answer
}
`,
        java: `
import java.util.*;

class Solution {
  // A new piece gets the ones of its parts, less those that spill into its neighbour
  static class Piece {
    int begin, end, spill, ones;
    boolean rising;
    List<Piece> parts;

    Piece(int begin, int end, boolean rising, List<Piece> parts, int spill) {
      this.begin = begin;
      this.end = end;
      this.rising = rising;
      this.parts = parts;
      this.spill = spill;
    }
  }

  static List<Piece> made;
  static TreeMap<Integer, Piece> row;   // the pieces on the belt, by where they begin

  static Piece add(Piece piece) {
    made.add(piece);
    row.put(piece.begin, piece);
    return piece;
  }

  // Make sure that a piece begins at this place.
  static void cut(int at) {
    Piece p = row.floorEntry(at).getValue();                               //@ find
    if (p.begin == at || p.end == at) return;                              //@ find
    List<Piece> whole = List.of(p);                                        //@ cut behind front
    add(new Piece(p.begin, at, p.rising, whole, p.rising ? p.end - at : 0));  //@ cut behind front
    add(new Piece(at, p.end, p.rising, whole, p.rising ? 0 : at - p.begin));  //@ cut behind front
  }

  static int weightAtPlace(int[] weights, int[][] orders, int place) {
    int n = weights.length;
    made = new ArrayList<>();                                              //@ pieces
    row = new TreeMap<>();                                                 //@ pieces
    for (int i = 0; i < n; i++) add(new Piece(i, i + 1, true, null, 0));   //@ pieces
    for (int[] order : orders) {
      int first = order[0], last = order[1];
      cut(last + 1);
      cut(first);
      SortedMap<Integer, Piece> inside = row.subMap(first, last + 1);      //@ join
      List<Piece> parts = new ArrayList<>(inside.values());                //@ join
      inside.clear();                                                      //@ join
      add(new Piece(first, last + 1, order[2] > 0, parts, 0));             //@ join
    }
    Piece target = row.floorEntry(place).getValue();                       //@ needed
    int needed = target.rising ? target.end - place : place - target.begin + 1;  //@ needed

    int[] values = Arrays.stream(weights).sorted().distinct().toArray();
    int low = 0, high = values.length - 1;
    while (low < high) {
      int middle = (low + high + 1) / 2;                                   //@ guess
      for (int i = 0; i < n; i++) made.get(i).ones = weights[i] >= values[middle] ? 1 : 0;  //@ start
      for (Piece p : made.subList(n, made.size())) {                       //@ count
        int count = -p.spill;                                              //@ count
        for (Piece part : p.parts) count += part.ones;                     //@ count
        p.ones = Math.max(0, Math.min(p.end - p.begin, count));            //@ count
      }
      if (target.ones >= needed) low = middle;                             //@ enough up
      else high = middle - 1;                                              //@ down
    }
    return values[low];                                                    //@ answer
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <set>
#include <vector>
using namespace std;

// A new piece gets the ones of its parts, less those that spill into its neighbour
struct Piece { int begin, end; bool rising; vector<int> parts; int spill; };

int weightAtPlace(const vector<int>& weights, const vector<vector<int>>& orders,
                  int place) {
  int n = weights.size();
  vector<Piece> pieces;                                                    //@ pieces
  map<int, int> row;   // the pieces on the belt, by where they begin      //@ pieces
  auto add = [&](int begin, int end, bool rising, vector<int> parts, int spill) {
    row[begin] = pieces.size();
    pieces.push_back({begin, end, rising, move(parts), spill});
  };
  // Make sure that a piece begins at this place.
  auto cut = [&](int at) {
    int id = prev(row.upper_bound(at))->second;                            //@ find
    int begin = pieces[id].begin, end = pieces[id].end;                    //@ find
    bool up = pieces[id].rising;                                           //@ find
    if (begin == at || end == at) return;                                  //@ find
    add(begin, at, up, {id}, up ? end - at : 0);                           //@ cut behind front
    add(at, end, up, {id}, up ? 0 : at - begin);                           //@ cut behind front
  };

  for (int i = 0; i < n; i++) add(i, i + 1, true, {}, 0);                  //@ pieces
  for (const vector<int>& order : orders) {
    int first = order[0], last = order[1];
    cut(last + 1);
    cut(first);
    auto from = row.find(first), to = row.upper_bound(last);               //@ join
    vector<int> parts;                                                     //@ join
    for (auto it = from; it != to; it++) parts.push_back(it->second);      //@ join
    row.erase(from, to);                                                   //@ join
    add(first, last + 1, order[2] > 0, parts, 0);                          //@ join
  }
  int target = prev(row.upper_bound(place))->second;                       //@ needed
  const Piece& t = pieces[target];                                         //@ needed
  int needed = t.rising ? t.end - place : place - t.begin + 1;             //@ needed

  vector<int> ones(pieces.size());
  auto reaches = [&](int x) {
    for (int i = 0; i < n; i++) ones[i] = weights[i] >= x ? 1 : 0;         //@ start
    for (int k = n; k < (int)pieces.size(); k++) {                         //@ count
      const Piece& p = pieces[k];                                          //@ count
      int count = -p.spill;                                                //@ count
      for (int part : p.parts) count += ones[part];                        //@ count
      ones[k] = max(0, min(p.end - p.begin, count));                       //@ count
    }
    return ones[target] >= needed;                                         //@ enough
  };
  set<int> different(weights.begin(), weights.end());
  vector<int> values(different.begin(), different.end());
  int low = 0, high = values.size() - 1;
  while (low < high) {
    int middle = (low + high + 1) / 2;                                     //@ guess
    if (reaches(values[middle])) low = middle;                             //@ guess up
    else high = middle - 1;                                                //@ down
  }
  return values[low];                                                      //@ answer
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Swaps rising and falling',
      js: `
function weightAtPlace(weights, orders, place) {
  const row = [...weights];
  for (const [first, last, way] of orders) row.splice(first, last - first + 1, ...row.slice(first, last + 1).sort((a, b) => (b - a) * way));
  return row[place];
}
`,
    },
    {
      name: 'Leaves out the last place of an order',
      js: `
function weightAtPlace(weights, orders, place) {
  const row = [...weights];
  for (const [first, last, way] of orders) row.splice(first, last - first, ...row.slice(first, last).sort((a, b) => (a - b) * way));
  return row[place];
}
`,
    },
    {
      name: 'Skips orders that do not reach the scale',
      js: `
function weightAtPlace(weights, orders, place) {
  const row = [...weights];
  for (const [first, last, way] of orders) {
    if (place < first || place > last) continue;
    row.splice(first, last - first + 1, ...row.slice(first, last + 1).sort((a, b) => (a - b) * way));
  }
  return row[place];
}
`,
    },
    {
      name: 'Only the last order over the scale',
      js: `
function weightAtPlace(weights, orders, place) {
  const order = orders.filter(([first, last]) => first <= place && place <= last).pop();
  if (!order) return weights[place];
  const [first, last, way] = order;
  return weights.slice(first, last + 1).sort((a, b) => (a - b) * way)[place - first];
}
`,
    },
    {
      name: 'Sorts the weights as words',
      js: `
function weightAtPlace(weights, orders, place) {
  const row = [...weights];
  for (const [first, last, way] of orders) {
    const stretch = row.slice(first, last + 1).sort();
    if (way < 0) stretch.reverse();
    row.splice(first, stretch.length, ...stretch);
  }
  return row[place];
}
`,
    },
    { name: 'Takes a fill with zeros for no fill', js: guess('note[i] > 0') },
  ],
  mistakes: [
    { title: 'Leaving out orders that do not touch the scale', text: 'An order elsewhere can bring a parcel to a place from which a later one takes it to the scale. Only what comes after the last order over the scale may be skipped.', wrong: 'Skips orders that do not reach the scale', shows: { weights: [1, 7, 3, 4], orders: [[0, 1, -1], [1, 3, 1]], place: 2 } },
    { title: 'A note that cannot say zero', text: 'The tree has to tell three things apart: fill with ones, fill with zeros, and nothing waiting. With 0 for nothing, the zeros never come down.', wrong: 'Takes a fill with zeros for no fill', shows: { weights: [8, 11, 5], orders: [[0, 2, -1]], place: 1 } },
    { title: 'Halving between weights that do not occur', text: 'Between 1 and 1,000,000 the search finds the right bound too, but with 20 guesses instead of 17. Over the different weights in sorted order every guess is a possible answer.' },
    { title: 'Counting the ones after filling', text: 'The number of ones has to be known before the stretch is overwritten. That is why the fill with zeros returns what it found there.' },
    { title: 'Forgetting the last place', text: 'An order runs from `first` to `last`, both included. Sorting up to but not including `last` leaves one parcel behind.', wrong: 'Leaves out the last place of an order', shows: { weights: [6, 5, 8, 2], orders: [[1, 3, 1]], place: 1 } },
  ],
  questions: [
    { q: 'Why may one write zeros and ones before the sorting?', a: 'Sorting puts all parcels of at least `x` on one side of the lighter ones. Where exactly each of them lands does not matter for the digit, only how many there are. So both orders of work give the same digits.' },
    { q: 'What if the weights at many places are asked for?', a: 'Then guessing for each place is too slow. Keep the weights of each sorted piece in a tree over the values instead. Such trees can be cut at a number and joined, and all joins together cost O(n log n). In the end the whole row can be read.' },
    { q: 'How many pieces can the plan have?', a: 'n at the start and at most five new ones for each order: two for each cut and the joined one. With 100,000 parcels and 50,000 orders that is at most 350,000, and each guess looks at each of them once.' },
    { q: 'Does it matter that two parcels weigh the same?', a: 'No. They get the same digit for every guess, and only the weight is asked for, not which of the parcels it is.' },
    { q: 'Would fewer orders do?', a: 'Orders after the last one that contains the scale change nothing there and can be dropped. In the worst case that is none.' },
  ],
  related: ['does-this-machine-sort-everything', 'fill-a-range-with-one-value', 'the-middle-value-of-all-middle-values', 'flip-lamps-and-count-them'],
}
