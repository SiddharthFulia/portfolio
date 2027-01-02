const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const often = (k) => (k === 1 ? 'once' : k === 2 ? 'twice' : `${k} times`)
const countsOf = (orders) => orders.reduce((map, f) => map.set(f, (map.get(f) ?? 0) + 1), new Map())
const least = (n) => { let c = 1; while (c * c < n) c++; return c }
const rootOf = (n) => (least(n) ** 2 === n ? String(least(n)) : (Math.floor(Math.sqrt(n) * 10) / 10).toFixed(1))

// The best way once more, with one slip in it: what people hand in who know the idea and miss a detail
const slip = ({ enough = 'count * count >= n', rest = 'counts.size - favourites.length', order = '(a, b) => a - b' }) => `
function favourites(orders) {
  const n = orders.length, counts = new Map(), favourites = [];
  for (const flavour of orders) counts.set(flavour, (counts.get(flavour) || 0) + 1);
  let taken = 0;
  for (const [flavour, count] of counts) {
    if (!(${enough})) continue;
    favourites.push(flavour);
    taken += count;
  }
  favourites.sort(${order});
  return [${rest}, ...favourites];
}
`

export default {
  rank: 29007,
  title: 'Which values are frequent',
  known: ['heavy and light values'],
  also: ['heavy light threshold', 'values above square root frequency', 'frequent elements by sqrt'],
  level: 'easy',
  sections: ['hashing'],
  parts: { 'offline-methods': 'square-root' },
  tags: ['hash map', 'counting', 'square root blocks'],
  topics: ['hash-tables', 'arrays'],
  about: 'An ice-cream parlour looks for its favourites: the flavours ordered at least as often as the root of all orders says.',

  task: [
    'An ice-cream parlour writes down every order of the day: `orders[i]` is the number of the flavour that was ordered. Each order is a single flavour.',
    'With n orders in all, a flavour is a favourite if it was ordered at least √n times. The root is not rounded: with 8 orders it is 2.83, so 3 orders are needed.',
    'Return a list. Its first entry says how many of the ordered flavours are no favourites. After it come the favourites themselves, in ascending order.',
  ],
  call: {
    name: 'favourites',
    takes: { orders: { type: 'int[]', label: 'Orders', min: 1, max: 1000000, least: 1, upTo: 100000, most: 8 } },
    gives: 'int[]',
  },
  examples: [
    { in: { orders: [4, 12, 7, 4, 12, 4, 12, 7] }, out: [1, 4, 12], why: 'There are 8 orders, so a favourite needs 3 of them. Flavours 4 and 12 were ordered 3 times each. Flavour 7 was ordered twice, which is not enough, and it is the only other one.' },
    { in: { orders: [5, 8, 6, 5] }, out: [2, 5], why: 'The root of 4 is 2, and flavour 5 was ordered exactly twice. The two others are 8 and 6.' },
  ],
  limits: [
    { is: '1 to 100,000 orders', so: 'Counting each flavour in a walk of its own can take 10 billion steps.' },
    { is: 'Flavours have numbers from 1 to 1,000,000', so: 'Most numbers do not occur at all. Only those that were ordered count.' },
    { is: 'A flavour can be ordered 100,000 times', so: 'This number times itself is 10 billion and does not fit into 32 bits.' },
  ],
  hints: [
    'What do you have to know about every flavour before you can decide anything? One walk is enough for that.',
    'A root with many decimals is awkward. Can you compare the two sides in whole numbers?',
  ],
  asks: {
    views: { orders: { type: 'row', label: 'orders' }, counts: { type: 'map', label: 'how often each flavour was ordered' }, answer: { type: 'row', label: 'answer' } },
    *steps({ orders }) {
      const n = orders.length, counts = countsOf(orders), good = [...counts].filter(([, c]) => c * c >= n).map(([f]) => f).sort((a, b) => a - b), rest = counts.size - good.length
      yield { say: `${n} ${n === 1 ? 'order' : 'orders'}. The root of ${n} is ${rootOf(n)}, so a favourite needs at least ${least(n)}.`, orders: { cells: orders }, counts: { pairs: [] }, answer: { cells: [] } }
      yield { say: good.length ? `${good.length === 1 ? 'Flavour' : 'Flavours'} ${words(good)} ${good.length === 1 ? 'has' : 'have'} enough orders.` : 'No flavour has enough orders.', orders: { cells: orders, tone: { good: range(0, n).filter((i) => good.includes(orders[i])) } }, counts: { pairs: [...counts], tone: { good } }, answer: { cells: [] } }
      yield { say: `${rest === 1 ? 'One other flavour was' : `${rest} other flavours were`} ordered. This number comes first, then the favourites.`, orders: { cells: orders }, counts: { pairs: [...counts], tone: { good } }, answer: { cells: [rest, ...good], tone: { now: [0], good: range(1, good.length + 1) } } }
    },
  },
  hidden: [
    { name: 'A single order', in: { orders: [1000000] }, breaks: 'Asking for more than the root. The root of 1 is 1, so one order makes a favourite here.', catches: ['Asks for more than the root'] },
    { name: 'All different', in: { orders: [3, 1, 2] }, breaks: 'Rounding the root down. The root of 3 is 1.7, so one order is not enough, and there is no favourite at all.', catches: ['Rounds the root down'] },
    { name: 'Exactly the root', in: { orders: [2, 2, 2, 9, 9, 9, 6, 6, 6] }, breaks: 'Asking for more than the root. Each of the three flavours has exactly 3 of 9 orders.', catches: ['Asks for more than the root'] },
    { name: 'One flavour, often but not enough', in: { orders: [1, 1, 1, 1, 8, 8] }, breaks: 'Counting orders for the first entry. Flavour 8 was ordered twice, but it is only one flavour.', catches: ['Counts orders instead of flavours'] },
    { name: 'Numbers with more digits', in: { orders: [100, 20, 3, 100, 20, 3, 100, 20, 3] }, breaks: 'Sorting the numbers like words. Then 100 comes before 20, and 20 before 3.', catches: ['Sorts numbers like words'] },
    { name: 'Largest size, every flavour once', size: 100000, make: (r, n) => ({ orders: r.shuffle(range(1, n + 1)) }), want: ({ orders }) => (orders.length === 1 ? [0, orders[0]] : [orders.length]), breaks: 'Walking over all orders for each flavour. There are 100,000 flavours, and none is a favourite.', catches: ['count-each-by-itself'] },
    { name: 'Largest size, as many as possible', size: 100000, make: (r, n) => { const b = Math.floor(Math.sqrt(n)); return { orders: r.shuffle(range(0, b * b).map((i) => 1 + (i % b) * 7)) } }, breaks: 'Asking for more than the root. There are 316 flavours with 316 orders each, so all of them just make it.', catches: ['Asks for more than the root', 'Sorts numbers like words'] },
    { name: 'Largest size, one flavour leads', size: 100000, make: (r, n) => { const lead = Math.floor(n * 0.6); return { orders: r.shuffle([...Array(lead).fill(77), ...range(0, n - lead).map((i) => 1000 + i)]) } }, breaks: 'Multiplying in 32 bits. 60,000 times 60,000 is 3.6 billion, which turns into a negative number there.', catches: ['count-each-by-itself: python', 'Multiplies in 32 bits'], near: ['count-each-by-itself: js, java, cpp'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Rounding the root down. Many flavours have about 316 orders, and the root is 316.2, so 316 are one too few.', catches: ['count-each-by-itself: python', 'Rounds the root down', 'Counts orders instead of flavours'], near: ['count-each-by-itself: js, java, cpp'] },
  ],
  random(r, size) {
    if (!size) return { orders: r.list(r.int(1, 8), () => r.pick([3, 9, 10, 25])) }
    return { orders: r.list(size, () => (r.int(1, 3) === 1 ? r.int(1, 105) : r.int(1000, 60000))) }
  },
  worst: (n) => ({ orders: range(1, n + 1) }),

  approaches: [
    {
      id: 'count-each-by-itself',
      name: 'Count every flavour in a walk of its own',
      time: 'O(n · d)', space: 'O(d)', growth: false,
      cost: 'Each of the d different flavours walks over all n orders. If every order is another flavour, that is 100,000 times 100,000, which makes 10 billion steps.',
      idea: [
        'Make a sorted list of the flavours that occur, each of them once. Then go through it and count for each flavour how often it stands among the orders.',
        'If the count times itself is at least n, the flavour is a favourite. Otherwise it is one of the others. Because the flavours are sorted, the favourites come out in the right order.',
      ],
      right: 'Each flavour is counted over all orders, so its number is exact. For positive numbers, count ≥ √n says the same as count · count ≥ n, and that needs no decimals.',
      use: 'When you ask for one or two flavours only.',
      views: { orders: { type: 'row', label: 'orders' }, flavours: { type: 'row', label: 'flavours, sorted' }, answer: { type: 'row', label: 'others, then the favourites' } },
      *steps({ orders }) {
        const n = orders.length, flavours = [...new Set(orders)].sort((a, b) => a - b), good = []
        let others = 0
        yield { at: 'begin', say: `${flavours.length} different ${flavours.length === 1 ? 'flavour' : 'flavours'} among ${n} ${n === 1 ? 'order' : 'orders'}.`, vars: { n }, orders: { cells: orders }, flavours: { cells: flavours }, answer: { cells: [0] } }
        for (const [k, flavour] of flavours.entries()) {
          const at = range(0, n).filter((i) => orders[i] === flavour), count = at.length, enough = count * count >= n
          if (enough) good.push(flavour)
          else others++
          yield { at: enough ? ['count', 'good'] : ['count', 'other'], say: `Walk over all orders: flavour ${flavour} stands there ${often(count)}. ${count} · ${count} = ${count * count} is ${enough ? 'enough' : 'too little'} for ${n}.`, vars: { flavour, count, others }, orders: { cells: orders, tone: { now: at } }, flavours: { cells: flavours, tone: { now: [k] } }, answer: { cells: [others, ...good], tone: { now: [enough ? good.length : 0] } } }
        }
        yield { at: 'end', say: 'Every flavour has been counted.', vars: { others }, orders: { cells: orders }, flavours: { cells: flavours }, answer: { cells: [others, ...good], tone: { good: range(0, good.length + 1) } } }
        return [others, ...good]
      },
      code: {
        python: `
def favourites(orders):
    n, others, good = len(orders), 0, []              #@ begin
    for flavour in sorted(set(orders)):               #@ begin
        count = orders.count(flavour)                 #@ count
        if count * count >= n:
            good.append(flavour)                      #@ good
        else:
            others += 1                               #@ other
    return [others] + good                            #@ end
`,
        js: `
function favourites(orders) {
  const n = orders.length, good = [];                 //@ begin
  let others = 0;                                     //@ begin
  for (const flavour of [...new Set(orders)].sort((a, b) => a - b)) {  //@ begin
    let count = 0;                                    //@ count
    for (const order of orders) if (order === flavour) count++;  //@ count
    if (count * count >= n) good.push(flavour);       //@ good
    else others++;                                    //@ other
  }
  return [others, ...good];                           //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] favourites(int[] orders) {
    int n = orders.length, others = 0;                //@ begin
    TreeSet<Integer> flavours = new TreeSet<>();      //@ begin
    for (int order : orders) flavours.add(order);     //@ begin
    List<Integer> answer = new ArrayList<>(List.of(0));  //@ begin
    for (int flavour : flavours) {
      long count = 0;                                 //@ count
      for (int order : orders) if (order == flavour) count++;  //@ count
      if (count * count >= n) answer.add(flavour);    //@ good
      else others++;                                  //@ other
    }
    answer.set(0, others);                            //@ end
    return answer.stream().mapToInt(x -> x).toArray();  //@ end
  }
}
`,
        cpp: `
#include <set>
#include <vector>
using namespace std;

vector<int> favourites(const vector<int>& orders) {
  const long long n = orders.size();                  //@ begin
  vector<int> answer{0};                              //@ begin
  for (int flavour : set<int>(orders.begin(), orders.end())) {  //@ begin
    long long count = 0;                              //@ count
    for (int order : orders) if (order == flavour) count++;  //@ count
    if (count * count >= n) answer.push_back(flavour);  //@ good
    else answer[0]++;                                 //@ other
  }
  return answer;                                      //@ end
}
`,
      },
    },
    {
      id: 'count-once-then-compare',
      name: 'Count all flavours in one walk, then compare',
      time: 'O(n)', space: 'O(d)',
      cost: 'One walk over the n orders with a step in the hash map for each, and one over the d flavours. At most √n of them are favourites, so sorting those costs next to nothing.',
      idea: [
        'Keep a hash map from flavour to count. Each order adds one to its flavour, so after a single walk all counts are there.',
        'Then go through the map. A flavour with count · count ≥ n is a favourite, all others are only counted. Sort the favourites at the end.',
        'There can never be many of them: if more than √n flavours had √n orders each, there would be more than n orders. So frequent values are few, and rare values are short. Many methods live on this.',
      ],
      right: 'Each order raises exactly one count by one, so the counts are exact after the walk. Each flavour of the map is judged once and lands in one of the two groups.',
      use: 'As a first step when frequent and rare values get different treatment: tables for the few frequent ones, and a walk over all places for the rare ones.',
      views: { orders: { type: 'row', label: 'orders' }, counts: { type: 'map', label: 'count of each flavour' }, answer: { type: 'row', label: 'others, then the favourites' } },
      *steps({ orders }) {
        const n = orders.length, counts = new Map(), good = []
        let others = 0
        yield { at: 'begin', say: 'Nothing is counted yet.', vars: { n }, orders: { cells: orders }, counts: { pairs: [] }, answer: { cells: [0] } }
        for (const [i, flavour] of orders.entries()) {
          counts.set(flavour, (counts.get(flavour) ?? 0) + 1)
          yield { at: 'count', say: `Flavour ${flavour}: ${counts.get(flavour) === 1 ? 'a new entry with count 1' : `its count goes up to ${counts.get(flavour)}`}.`, vars: { flavour }, orders: { cells: orders, tone: { now: [i], kept: range(0, i) } }, counts: { pairs: [...counts], tone: { now: [flavour] } }, answer: { cells: [0] } }
        }
        for (const [flavour, count] of counts) {
          const enough = count * count >= n
          if (enough) good.push(flavour)
          else others++
          yield { at: enough ? 'good' : 'other', say: `Flavour ${flavour}: ${count} · ${count} = ${count * count} is ${enough ? `enough for ${n}, so it is a favourite` : `less than ${n}, so it is one of the others`}.`, vars: { flavour, count, others }, orders: { cells: orders }, counts: { pairs: [...counts], tone: { now: [flavour] } }, answer: { cells: [others, ...good], tone: { now: [enough ? good.length : 0] } } }
        }
        good.sort((a, b) => a - b)
        yield { at: 'end', say: good.length > 1 ? 'Sort the favourites, and the answer is ready.' : 'All flavours are judged, and the answer is ready.', vars: { others }, orders: { cells: orders }, counts: { pairs: [...counts], tone: { good: [...good] } }, answer: { cells: [others, ...good], tone: { good: range(0, good.length + 1) } } }
        return [others, ...good]
      },
      code: {
        python: `
from collections import defaultdict

def favourites(orders):
    n, others, good = len(orders), 0, []              #@ begin
    counts = defaultdict(int)                         #@ begin
    for flavour in orders:
        counts[flavour] += 1                          #@ count
    for flavour, count in counts.items():
        if count * count >= n:
            good.append(flavour)                      #@ good
        else:
            others += 1                               #@ other
    return [others] + sorted(good)                    #@ end
`,
        js: `
function favourites(orders) {
  const n = orders.length, counts = new Map(), good = [];  //@ begin
  let others = 0;                                     //@ begin
  for (const flavour of orders) {
    counts.set(flavour, (counts.get(flavour) || 0) + 1);  //@ count
  }
  for (const [flavour, count] of counts) {
    if (count * count >= n) good.push(flavour);       //@ good
    else others++;                                    //@ other
  }
  return [others, ...good.sort((a, b) => a - b)];     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] favourites(int[] orders) {
    Map<Integer, Integer> counts = new HashMap<>();   //@ begin
    List<Integer> good = new ArrayList<>();           //@ begin
    int others = 0;                                   //@ begin
    for (int flavour : orders) {
      counts.merge(flavour, 1, Integer::sum);         //@ count
    }
    for (Map.Entry<Integer, Integer> e : counts.entrySet()) {
      long count = e.getValue();
      if (count * count >= orders.length) good.add(e.getKey());  //@ good
      else others++;                                  //@ other
    }
    Collections.sort(good);                           //@ end
    good.add(0, others);                              //@ end
    return good.stream().mapToInt(x -> x).toArray();  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <unordered_map>
#include <vector>
using namespace std;

vector<int> favourites(const vector<int>& orders) {
  const long long n = orders.size();                  //@ begin
  unordered_map<int, long long> counts;               //@ begin
  vector<int> answer{0};                              //@ begin
  for (int flavour : orders) {
    counts[flavour]++;                                //@ count
  }
  for (auto [flavour, count] : counts) {
    if (count * count >= n) answer.push_back(flavour);  //@ good
    else answer[0]++;                                 //@ other
  }
  sort(answer.begin() + 1, answer.end());             //@ end
  return answer;                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Rounds the root down', js: slip({ enough: 'count >= Math.floor(Math.sqrt(n))' }) },
    { name: 'Asks for more than the root', js: slip({ enough: 'count * count > n' }) },
    { name: 'Counts orders instead of flavours', js: slip({ rest: 'n - taken' }) },
    { name: 'Sorts numbers like words', js: slip({ order: '' }) },
    { name: 'Multiplies in 32 bits', why: 'It goes wrong only when one flavour has more than 46,340 orders, so no small test can show it.', js: slip({ enough: 'Math.imul(count, count) >= n' }) },
  ],
  mistakes: [
    { title: 'A rounded root', text: 'With 8 orders the root is 2.83. Rounded down it is 2, and then two orders seem to be enough. Multiply the count by itself instead and compare it with n.', wrong: 'Rounds the root down', shows: { orders: [6, 6, 1, 1, 1] } },
    { title: 'The limit itself', text: '“At least” includes the limit. If n is a square number, a flavour can have exactly √n orders, and then it is a favourite.', wrong: 'Asks for more than the root', shows: { orders: [7, 3, 3, 9] } },
    { title: 'Orders or flavours', text: 'The first entry counts flavours. A flavour with two orders is still one flavour, so do not subtract the orders of the favourites from n.', wrong: 'Counts orders instead of flavours', shows: { orders: [5, 5, 5, 2, 2] } },
    { title: 'Numbers sorted like words', text: 'In JavaScript `sort()` without a rule compares numbers as text, and then 10 comes before 9. Hand it a rule that compares them as numbers.', wrong: 'Sorts numbers like words', shows: { orders: [10, 9, 10, 9] } },
  ],
  questions: [
    { q: 'Why can there be at most √n favourites?', a: 'Each of them uses up at least √n of the n orders. With more than √n favourites there would be more than √n · √n = n orders.' },
    { q: 'What is this good for?', a: 'For questions about two values, such as how close they come to each other. If one is frequent, prepare a table for it, and there are only √n tables. If both are rare, their lists of places are short enough to walk through.' },
    { q: 'Would another limit do as well?', a: 'Yes. With a limit of k there are at most n / k favourites, and every other value has fewer than k places. The root makes both bounds equal, and that is best when a table and a walk cost about the same.' },
  ],
  related: ['how-close-do-two-kinds-come', 'sums-over-groups-that-overlap', 'k-most-frequent-values'],
}
