const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const adds = (list) => list.reduce((sum, x) => sum + x, 0)
// The table of all trips: the row is the first section, the column the last one
const empty = (n) => range(0, n).map(() => Array(n).fill(''))
const heads = (n) => ({ top: range(0, n).map((i) => `to ${i}`), left: range(0, n).map((i) => `from ${i}`) })
const trips = (n) => (n === 1 ? '1 trip' : `${n} trips`)

export default {
  rank: 675,
  title: 'Sum over all stretches',
  known: ['counting contributions'],
  also: ['sum of all subarrays', 'sum of all subarray sums', 'sum of every contiguous subarray'],
  level: 'easy',
  tags: ['counting', 'combinations', 'maths'],
  topics: ['arrays'],
  about: 'Add up the sums of all runs of neighbouring numbers by asking each number how often it takes part.',

  task: [
    'A railway line has n sections, one behind the other. `prices[i]` is what a ride over section `i` costs, in cents. A trip goes over one or more neighbouring sections and costs the sum of their prices.',
    'An inspector wants to test every possible trip once, always in the direction of the numbers. Two trips are different if they begin or end somewhere else.',
    'Return what all these trips cost together.',
  ],
  call: {
    name: 'costOfAllTrips',
    takes: { prices: { type: 'int[]', label: 'Price per section', min: 0, max: 10000, least: 1, upTo: 10000, most: 5 } },
    gives: 'long',
  },
  examples: [
    { in: { prices: [3, 1, 4, 2] }, out: 50, why: 'Four trips over one section cost 10, three over two sections 15, two over three sections 15, and the whole line costs 10.' },
    { in: { prices: [5] }, out: 5, why: 'One section, one trip.' },
    { in: { prices: [2, 6] }, out: 16, why: '2 and 6 alone, and both together for 8. Each price is paid twice.' },
    { in: { prices: [1, 1, 1] }, out: 10, why: 'Three trips for 1, two for 2 and one for 3. The middle section is used four times, the outer ones three times each.' },
  ],
  limits: [
    { is: '1 to 10,000 sections', so: 'That makes 50,005,000 trips, and most of them are thousands of sections long.' },
    { is: 'Each price from 0 to 10,000', so: 'The total can be more than a quadrillion. It needs 64 bits, and in Java and C++ the products need them too.' },
  ],
  hints: [
    'Work out a small line on paper, trip by trip. Then do not look at the trips but at one single price: how often have you written it down?',
    'A trip uses section `i` if it starts at `i` or before, and ends at `i` or behind. How many starts are there, and how many ends?',
    'Every start goes with every end. So the number of trips over a section is a product of two numbers.',
  ],
  asks: {
    views: { prices: { type: 'row', label: 'price of each section' } },
    *steps({ prices }) {
      const draw = (say, tone = {}, span) => ({ say, prices: { cells: prices, tone, span: span ? { trip: span } : {} } })
      yield draw('A line with four sections. Each number is the price of one section.')
      yield draw('A trip can be as short as one section. This one costs 4.', { good: [2] }, [2, 2])
      yield draw('A trip over sections 1 and 2 costs 1 + 4 = 5.', { good: [1, 2] }, [1, 2])
      yield draw('Sections 0 and 2 without the one between them are no trip. The train does not jump.', { bad: [1], pair: [0, 2] })
      yield draw('The longest trip goes over the whole line and costs 10.', { good: [0, 1, 2, 3] }, [0, 3])
      yield draw('There are 10 trips in all. The answer is what they cost together: 50.')
    },
  },
  hidden: [
    { name: 'A free section in the middle', in: { prices: [4, 0, 7] }, breaks: 'Code that counts only the trips that begin at the first section.', catches: ['Counts only the trips that begin at the first section', 'Leaves out the trips over a single section', 'Counts the sections beside it and forgets the section itself'] },
    { name: 'The whole line is free', in: { prices: [0, 0, 0, 0] }, breaks: 'A sum that begins with something else than 0.' },
    { name: 'Only the first costs something', in: { prices: [9, 0, 0, 0, 0] }, breaks: 'Code that leaves out the trips over a single section.', catches: ['Leaves out the trips over a single section', 'Counts the sections beside it and forgets the section itself'] },
    { name: 'Only the last costs something', in: { prices: [0, 0, 0, 0, 9] }, breaks: 'Code that counts the sections beside it and forgets the section itself.', catches: ['Counts only the trips that begin at the first section', 'Leaves out the trips over a single section', 'Counts the sections beside it and forgets the section itself'] },
    { name: 'Only the middle costs something', in: { prices: [0, 0, 9, 0, 0] }, breaks: 'Code that counts only the trips that begin at the first section, or that leaves out the trips over a single section.', catches: ['Counts only the trips that begin at the first section', 'Leaves out the trips over a single section', 'Counts the sections beside it and forgets the section itself'] },
    { name: 'Getting dearer', in: { prices: [1, 2, 3, 4, 5, 6] }, breaks: 'Code that counts the sections beside it and forgets the section itself, or that counts only the trips that begin at the first section.', catches: ['Counts only the trips that begin at the first section', 'Leaves out the trips over a single section', 'Counts the sections beside it and forgets the section itself'] },
    { name: '120 sections at the highest price', in: { prices: Array(120).fill(10000) }, breaks: 'Code that keeps the total in 32 bits.', catches: ['Counts only the trips that begin at the first section', 'Leaves out the trips over a single section', 'Counts the sections beside it and forgets the section itself', 'Keeps the total in 32 bits'] },
    { name: 'One dear section in a long free line', in: { prices: [...Array(500).fill(0), 10000, ...Array(500).fill(0)] }, breaks: 'Code that keeps the total in 32 bits, or that leaves out the trips over a single section.', catches: ['Counts only the trips that begin at the first section', 'Leaves out the trips over a single section', 'Counts the sections beside it and forgets the section itself', 'Keeps the total in 32 bits'] },
    { name: 'Random, size 10,000', size: 10000, make: 'random', breaks: 'Ways that are right but too slow. “Add up every trip on its own” runs out of time here.', catches: ['each-trip-alone', 'Counts only the trips that begin at the first section', 'Leaves out the trips over a single section', 'Counts the sections beside it and forgets the section itself', 'Keeps the total in 32 bits'], near: ['one-section-further: python'] },
    { name: 'Hardest, size 10,000', size: 10000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Add up every trip on its own” runs out of time here.', catches: ['each-trip-alone', 'Counts only the trips that begin at the first section', 'Leaves out the trips over a single section', 'Counts the sections beside it and forgets the section itself', 'Keeps the total in 32 bits'], near: ['one-section-further: python'] },
  ],
  random: (r, n = r.int(1, 5)) => ({ prices: r.ints(n, 0, n > 5 ? 10000 : 9) }),
  worst: (n) => ({ prices: Array(n).fill(10000) }),

  approaches: [
    {
      id: 'each-trip-alone',
      name: 'Add up every trip on its own',
      time: 'O(n³)', space: 'O(1)',
      cost: 'About n²/2 trips, and each one is added up section by section. A trip is about a third of the line long on average.',
      idea: 'Three loops. The first one chooses the first section of a trip, the second one its last section, and the third one adds up all prices from the first to the last. The table in the drawing gets one entry for each trip.',
      right: 'A trip is fixed by its first and its last section. The two outer loops go through all pairs in which the last is not before the first, so every trip comes up exactly once.',
      use: 'As a first version that is easy to trust, and to check the others on short lines.',
      views: { prices: { type: 'row', label: 'price of each section' }, table: { type: 'grid', label: 'what each trip costs' } },
      *steps({ prices }) {
        const n = prices.length, rows = empty(n)
        let total = 0
        yield { at: 'begin', say: `A line with ${n} ${n === 1 ? 'section' : 'sections'} has ${trips((n * (n + 1)) / 2)}. Each gets a place in the table. The lower left stays empty, because no trip ends before it begins.`, vars: { total }, prices: { cells: prices }, table: { rows, ...heads(n) } }
        for (let first = 0; first < n; first++) {
          for (let last = first; last < n; last++) {
            const part = prices.slice(first, last + 1), sum = adds(part)
            total += sum
            rows[first][last] = sum
            yield { at: 'trip', say: first === last ? `Only section ${first}. This trip costs ${sum}, the total is ${total}.` : `From section ${first} to section ${last}: ${part.join(' + ')} = ${sum}. The total is ${total}.`, vars: { total }, prices: { cells: prices, tone: { now: range(first, last + 1) }, span: { trip: [first, last] } }, table: { rows, ...heads(n), tone: { now: [[first, last]] } } }
          }
        }
        yield { at: 'end', say: `Every trip is in the table. Together they cost ${total}.`, vars: { total }, prices: { cells: prices }, table: { rows, ...heads(n), tone: { good: range(0, n).flatMap((r) => range(r, n).map((c) => [r, c])) } } }
        return total
      },
      code: {
        python: `
def cost_of_all_trips(prices):
    n = len(prices)
    total = 0                                 #@ begin
    for first in range(n):
        for last in range(first, n):
            for i in range(first, last + 1):
                total += prices[i]            #@ trip
    return total                              #@ end
`,
        js: `
function costOfAllTrips(prices) {
  const n = prices.length;
  let total = 0;                              //@ begin
  for (let first = 0; first < n; first++) {
    for (let last = first; last < n; last++) {
      for (let i = first; i <= last; i++) {
        total += prices[i];                   //@ trip
      }
    }
  }
  return total;                               //@ end
}
`,
        java: `
class Solution {
  static long costOfAllTrips(int[] prices) {
    int n = prices.length;
    long total = 0;                           //@ begin
    for (int first = 0; first < n; first++) {
      for (int last = first; last < n; last++) {
        for (int i = first; i <= last; i++) {
          total += prices[i];                 //@ trip
        }
      }
    }
    return total;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long costOfAllTrips(const vector<int>& prices) {
  int n = prices.size();
  long long total = 0;                        //@ begin
  for (int first = 0; first < n; first++) {
    for (int last = first; last < n; last++) {
      for (int i = first; i <= last; i++) {
        total += prices[i];                   //@ trip
      }
    }
  }
  return total;                               //@ end
}
`,
      },
    },
    {
      id: 'one-section-further',
      name: 'Let each trip go one section further',
      time: 'O(n²)', space: 'O(1)',
      cost: 'Each of the n · (n + 1) / 2 trips costs one addition now, because it starts from the trip before it.',
      idea: 'The trip from section 1 to section 3 is the trip from 1 to 2 and one section more. So do not add it up anew. Keep the cost of the trip while it gets longer, and add it to the total after each section. In the table this fills a row from left to right.',
      right: 'When a section is added, `trip` holds the price of all sections from the first one up to here, so it is the true cost of this trip. Each trip is still counted once, at the moment when it reaches its last section.',
      use: 'When you also need something about each trip, such as how many cost more than 500 cents.',
      views: { prices: { type: 'row', label: 'price of each section' }, table: { type: 'grid', label: 'what each trip costs' } },
      *steps({ prices }) {
        const n = prices.length, rows = empty(n)
        let total = 0
        yield { at: 'begin', say: 'Nothing is counted yet. The table is filled row by row.', vars: { total }, prices: { cells: prices }, table: { rows, ...heads(n) } }
        for (let first = 0; first < n; first++) {
          let trip = 0
          for (let last = first; last < n; last++) {
            const before = trip
            trip += prices[last]; total += trip
            rows[first][last] = trip
            yield {
              at: 'further', say: first === last ? `New trips begin at section ${first}. The first one costs ${trip}, the total is ${total}.` : `One section further: ${before} + ${prices[last]} = ${trip}. The total is ${total}.`, vars: { trip, total },
              prices: { cells: prices, at: { last }, tone: { kept: range(first, last), now: [last] }, span: { trip: [first, last] } },
              table: { rows, ...heads(n), tone: { kept: first === last ? [] : [[first, last - 1]], now: [[first, last]] }, arrows: first === last ? [] : [[[first, last - 1], [first, last]]] },
            }
          }
        }
        yield { at: 'end', say: `The same table as before, with one addition for each place. The total is ${total}.`, vars: { total }, prices: { cells: prices }, table: { rows, ...heads(n), tone: { good: range(0, n).flatMap((r) => range(r, n).map((c) => [r, c])) } } }
        return total
      },
      code: {
        python: `
def cost_of_all_trips(prices):
    total = 0                                 #@ begin
    for first in range(len(prices)):
        trip = 0
        for last in range(first, len(prices)):
            trip += prices[last]              #@ further
            total += trip                     #@ further
    return total                              #@ end
`,
        js: `
function costOfAllTrips(prices) {
  let total = 0;                              //@ begin
  for (let first = 0; first < prices.length; first++) {
    let trip = 0;
    for (let last = first; last < prices.length; last++) {
      trip += prices[last];                   //@ further
      total += trip;                          //@ further
    }
  }
  return total;                               //@ end
}
`,
        java: `
class Solution {
  static long costOfAllTrips(int[] prices) {
    long total = 0;                           //@ begin
    for (int first = 0; first < prices.length; first++) {
      long trip = 0;
      for (int last = first; last < prices.length; last++) {
        trip += prices[last];                 //@ further
        total += trip;                        //@ further
      }
    }
    return total;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long costOfAllTrips(const vector<int>& prices) {
  int n = prices.size();
  long long total = 0;                        //@ begin
  for (int first = 0; first < n; first++) {
    long long trip = 0;
    for (int last = first; last < n; last++) {
      trip += prices[last];                   //@ further
      total += trip;                          //@ further
    }
  }
  return total;                               //@ end
}
`,
      },
    },
    {
      id: 'ask-each-section',
      name: 'Ask each section how often it is used',
      time: 'O(n)', space: 'O(1)',
      cost: 'Two multiplications and one addition for each section. No trip is ever looked at.',
      idea: [
        'Turn the question round. Do not ask what each trip costs. Ask each section: **how many trips go over you?** Its price is paid exactly that often.',
        'A trip over section `i` starts at `i` or further left. Counting from 0, these are i + 1 starts. It ends at `i` or further right, and these are n − i ends.',
        'Every start goes with every end, so (i + 1) · (n − i) trips use the section. In the table these trips form a rectangle: so many rows high, so many columns wide.',
      ],
      right: 'The total is a long sum in which each price stands many times. It does not matter in which order it is added up: trip by trip, or section by section. A trip uses section i exactly when it does not begin behind it and does not end before it, and the two choices are free of each other. So the product counts each trip over the section once.',
      use: 'Whenever sums over all stretches are asked for. The same question, how often does each one count, helps with many other totals.',
      views: { prices: { type: 'row', label: 'price of each section' }, table: { type: 'grid', label: 'what each trip has cost so far' } },
      *steps({ prices }) {
        const n = prices.length, rows = range(0, n).map((r) => range(0, n).map((c) => (c < r ? '' : 0)))
        let total = 0
        yield { at: 'begin', say: 'Every place of the table is one trip. No section has been paid yet.', vars: { total }, prices: { cells: prices }, table: { rows, ...heads(n) } }
        for (let i = 0; i < n; i++) {
          const starts = i + 1, ends = n - i, cells = range(0, i + 1).flatMap((r) => range(i, n).map((c) => [r, c]))
          yield {
            at: 'count', say: `Who goes over section ${i}? A trip that starts at ${starts === 1 ? 'section 0' : `one of ${starts} sections up to it`} and ends at ${ends === 1 ? `section ${i}` : `one of ${ends} from it on`}: ${starts} · ${ends} = ${trips(starts * ends)}.`, vars: { starts, ends, total },
            prices: { cells: prices, tone: { now: [i] }, span: { starts: [0, i], ends: [i, n - 1] } }, table: { rows, ...heads(n), tone: { now: cells } },
          }
          for (const [r, c] of cells) rows[r][c] += prices[i]
          const more = starts * ends * prices[i]
          total += more
          yield {
            at: 'pay', say: `Each of them pays ${prices[i]}: ${starts * ends} · ${prices[i]} = ${more}. The total is ${total}.`, vars: { starts, ends, total },
            prices: { cells: prices, tone: { kept: range(0, i), now: [i] }, span: { starts: [0, i], ends: [i, n - 1] } }, table: { rows, ...heads(n), tone: { good: cells } },
          }
        }
        yield { at: 'end', say: `All sections are paid, and the table holds the price of every trip. The total is ${total}.`, vars: { total }, prices: { cells: prices }, table: { rows, ...heads(n), tone: { good: range(0, n).flatMap((r) => range(r, n).map((c) => [r, c])) } } }
        return total
      },
      code: {
        python: `
def cost_of_all_trips(prices):
    n = len(prices)
    total = 0                                 #@ begin
    for i in range(n):
        starts = i + 1                        #@ count
        ends = n - i                          #@ count
        total += starts * ends * prices[i]    #@ pay
    return total                              #@ end
`,
        js: `
function costOfAllTrips(prices) {
  const n = prices.length;
  let total = 0;                              //@ begin
  for (let i = 0; i < n; i++) {
    const starts = i + 1;                     //@ count
    const ends = n - i;                       //@ count
    total += starts * ends * prices[i];       //@ pay
  }
  return total;                               //@ end
}
`,
        java: `
class Solution {
  static long costOfAllTrips(int[] prices) {
    int n = prices.length;
    long total = 0;                           //@ begin
    for (int i = 0; i < n; i++) {
      long starts = i + 1;                    //@ count
      long ends = n - i;                      //@ count
      total += starts * ends * prices[i];     //@ pay
    }
    return total;                             //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long costOfAllTrips(const vector<int>& prices) {
  int n = prices.size();
  long long total = 0;                        //@ begin
  for (int i = 0; i < n; i++) {
    long long starts = i + 1;                 //@ count
    long long ends = n - i;                   //@ count
    total += starts * ends * prices[i];       //@ pay
  }
  return total;                               //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts only the trips that begin at the first section',
      js: `
function costOfAllTrips(prices) {
  let trip = 0, total = 0;
  for (const price of prices) {
    trip += price;
    total += trip;
  }
  return total;
}
`,
    },
    {
      name: 'Leaves out the trips over a single section',
      js: `
function costOfAllTrips(prices) {
  let total = 0;
  for (let first = 0; first < prices.length; first++) {
    let trip = prices[first];
    for (let last = first + 1; last < prices.length; last++) {
      trip += prices[last];
      total += trip;
    }
  }
  return total;
}
`,
    },
    {
      name: 'Counts the sections beside it and forgets the section itself',
      js: `
function costOfAllTrips(prices) {
  const n = prices.length;
  return prices.reduce((total, price, i) => total + i * (n - 1 - i) * price, 0);
}
`,
    },
    {
      name: 'Keeps the total in 32 bits',
      js: `
function costOfAllTrips(prices) {
  const n = prices.length;
  let total = 0;
  for (let i = 0; i < n; i++) total = (total + (i + 1) * (n - i) * prices[i]) | 0;
  return total;
}
`,
    },
  ],
  mistakes: [
    { title: 'One start only', text: 'A running total from the first section on gives the cost of all trips that begin there. The trips that get on later are missing.', wrong: 'Counts only the trips that begin at the first section', shows: { prices: [2, 6] } },
    { title: 'Forgetting the section itself', text: 'A trip may begin exactly at section i and may end exactly there. So there are i + 1 starts and not i, and n − i ends and not n − i − 1.', wrong: 'Counts the sections beside it and forgets the section itself', shows: { prices: [1, 1, 1] } },
    { title: 'Forgetting the shortest trips', text: 'One section alone is a trip too. In a loop, the last section starts at the first one, not behind it.', wrong: 'Leaves out the trips over a single section', shows: { prices: [5] } },
    { title: 'Too small a number type', text: 'With 120 sections for 10,000 cents each the total is 2,952,400,000, too much for 32 bits. In Java and C++ the product is worked out before it is added, so `starts` or `ends` has to be a 64-bit number as well: in a line of 1,001 sections, 501 · 501 trips go over the middle one, and for 10,000 cents each that is 2,510,010,000.' },
  ],
  questions: [
    { q: 'Which section is used most often?', a: 'The one in the middle. On a line with 99 sections, 50 · 50 = 2,500 trips go over the middle one, but only 99 over the first. That is why a price in the middle counts so much more.' },
    { q: 'How many trips are there in all?', a: 'n · (n + 1) / 2. There are n of length 1, n − 1 of length 2 and so on down to one that takes the whole line. For 4 sections that is 4 + 3 + 2 + 1 = 10.' },
    { q: 'Is there another way with one walk?', a: 'Yes. Carry the cost of all trips that end at the current section. With the next section each of them gets longer, and one new trip begins. So the carried sum grows by i + 1 times the new price, and after each section it is added to the total.' },
    { q: 'What if the train also goes back?', a: 'Then every trip exists in both directions, and with the same prices the total doubles.' },
    { q: 'Does the trick also work for the smallest value of each stretch?', a: 'The question stays the same: for how many stretches is this number the smallest? But the borders are no longer the ends of the list. On the left it is the next smaller number, on the right the next smaller or equal one, so that no stretch is counted twice. A stack finds both.' },
  ],
  related: ['sum-of-all-stretch-minimums', 'sum-of-a-range-many-questions', 'largest-sum-of-a-stretch'],
}
