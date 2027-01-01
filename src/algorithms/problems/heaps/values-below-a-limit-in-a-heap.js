const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const above = (i) => (i - 1) >> 1
const wrongPlace = (heap) => heap.findIndex((v, i) => i && v < heap[above(i)])
function makeHeap(nums) {
  for (let start = above(nums.length - 1); start >= 0; start--) for (let i = start; ;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < nums.length && nums[kid] < nums[first]) first = kid
    if (first === i) break
    ;[nums[i], nums[first]] = [nums[first], nums[i]]
    i = first
  }
  return nums
}
const listed = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const many = (n, what) => (n === 1 ? `1 ${what}` : `${n} ${what}s`)
// How many prices all answers hold together
function inAll(heap, budgets) {
  const sorted = [...heap].sort((a, b) => a - b)
  let sum = 0
  for (const x of budgets) { let a = 0, b = sorted.length; while (a < b) { const m = (a + b) >> 1; if (sorted[m] < x) a = m + 1; else b = m } sum += a }
  return sum
}
const MOST = 200000

export default {
  rank: 11004,
  title: 'Values below a limit in a heap',
  also: ['all elements smaller than x in a min heap', 'report heap elements below a threshold', 'threshold query in a heap', 'pruned tree walk'],
  level: 'easy',
  sections: ['binary-trees'],
  parts: { heaps: 'build-a-heap' },
  tags: ['heap', 'tree', 'depth-first search'],
  topics: ['heaps'],
  about: 'A shop keeps its prices in a heap. Show every customer all bikes that cost less than they have, without reading the whole list.',

  task: [
    'The list `heap` holds what each bike in a shop for used bikes costs. It is stored as a binary tree: if you count from 0, the children of the bike at place `i` are at the places `2i + 1` and `2i + 2`, when the list is that long. A child never costs less than its parent, so the cheapest bike is the first one.',
    'Customers write how much money they have, and each of them wants some of it left for a lock. So for every amount in `budgets` return the list of all prices that are **less** than it, in any order. A price that stands in the heap several times belongs in there just as often.',
    'Nobody has bought anything yet: the heap has to stay as it is.',
  ],
  call: {
    name: 'pricesBelow',
    takes: {
      heap: { type: 'int[]', label: 'Prices, a heap', min: 1, max: 1000000, least: 1, upTo: 200000, most: 12, stays: true },
      budgets: { type: 'int[]', label: 'Money of each customer', min: 1, max: 1000000, least: 1, upTo: 50000, most: 4 },
    },
    gives: 'int[][]',
    valid({ heap, budgets }) {
      const i = wrongPlace(heap)
      if (i >= 0) return `This is no heap: ${heap[i]} at place ${i} is lower than the ${heap[above(i)]} above it.`
      return inAll(heap, budgets) > MOST ? 'All answers together may hold 200,000 prices at most.' : undefined
    },
  },
  same: 'any order inside',
  examples: [
    { in: { heap: [40, 90, 55, 120, 95, 60, 150, 130], budgets: [100, 60] }, out: [[40, 90, 55, 95, 60], [40, 55]], why: 'Five bikes cost less than 100. With 60 only two are left, because the bike for 60 would take all the money.' },
    { in: { heap: [80, 80, 200], budgets: [80, 81, 999] }, out: [[], [80, 80], [80, 80, 200]], why: 'For 80 there is nothing below the amount, so the list is empty. With 81 both bikes for 80 are shown.' },
    { in: { heap: [25], budgets: [30, 10] }, out: [[25], []], why: 'One bike. The first customer can have it, for the second one it is too dear.' },
  ],
  limits: [
    { is: '1 to 200,000 prices and 1 to 50,000 customers', so: 'Reading all prices for every customer would take 10 billion steps.', met: ({ heap, budgets }) => heap.length === 200000 && budgets.length === 50000 },
    { is: 'At most 200,000 prices in all answers together', so: 'So most customers get a short list. The work should depend on it, and not on the size of the shop.', met: ({ heap, budgets }) => inAll(heap, budgets) === MOST },
    { is: 'Prices and amounts between 1 and 1,000,000' },
  ],
  hints: [
    'Somebody has 100, and at some place of the heap stands 120. What do you know about all the prices below this place?',
    'Begin on top. If even the cheapest bike is too dear, you are done. If not, which two places do you have to look at next?',
    'Keep a pile of places that still have to be looked at. When a price is too high, do not put its children on it. What about its brother?',
  ],
  asks: {
    views: { tree: { type: 'heap', label: 'the prices, read as a tree' }, answer: { type: 'row', label: 'answer', index: false } },
    *steps({ heap }) {
      const below = (x) => range(0, heap.length).filter((i) => heap[i] < x), draw = (say, tone = {}, cells = []) => ({ say, tree: { cells: heap, tone }, answer: { cells } })
      yield draw('Eight bikes. The cheapest one, for 40, is on top.', { good: [0] })
      yield draw('No price is lower than the one directly above it. Below 90 hang 120 and 95.', { now: [1], pair: [3, 4] })
      yield draw('The first customer has 100. These five bikes cost less.', { good: below(100) }, below(100).map((i) => heap[i]))
      yield draw('In the list they do not stand side by side: 120 stands between 55 and 95.', { good: below(100), bad: [3] }, below(100).map((i) => heap[i]))
      yield draw('The second customer has 60. The bike for 60 does not count, because nothing would be left.', { good: below(60), bad: [5] }, below(60).map((i) => heap[i]))
    },
  },
  hidden: [
    { name: 'Just too dear', in: { heap: [50], budgets: [50] }, breaks: 'Showing a bike that costs exactly as much as the customer has. Only prices below the amount count.', catches: ['Shows a price that equals the amount'] },
    { name: 'Too little for the cheapest', in: { heap: [70, 80, 90], budgets: [10, 70, 71] }, breaks: 'Putting the top into every answer without a look. Two of the three customers get an empty list.', catches: ['Shows a price that equals the amount'] },
    { name: 'The left branch is closed', in: { heap: [10, 90, 20, 95, 99, 30, 40], budgets: [50] }, breaks: 'Turning back altogether when the left child is too dear. Its brother 20 leads to two more bikes.', catches: ['Leaves out the brother of a price that is too high', 'Stops at the first price that is too high'] },
    { name: 'Two branches at once', in: { heap: [5, 10, 12, 11, 30, 13, 40], budgets: [20] }, breaks: 'Following the cheaper child only. 12 and 13 are on the other side.', catches: ['Goes on to the cheaper child only'] },
    { name: 'Three times the same amount', in: { heap: [15, 25, 20, 35], budgets: [30, 30, 30] }, breaks: 'Taking the prices off the heap to find them. The second customer then sees an empty shop.', catches: ['Takes the prices off for good'] },
    { name: 'The same price five times', in: { heap: [7, 7, 7, 7, 7], budgets: [8, 7] }, breaks: 'Listing equal prices once. There are five bikes, and each of them is for sale.', catches: ['Lists equal prices only once'] },
    { name: 'From 1 to a million', in: { heap: [1, 1000000, 999999], budgets: [1, 1000000] }, breaks: 'A wrong start value, or the wrong side of the limit at the very end of the range.', catches: ['Shows a price that equals the amount'] },
    { name: 'Many customers with little money', size: 200000, make: (r, n) => ({ heap: makeHeap(r.shuffle(range(1, n + 1))), budgets: Array(Math.max(1, n >> 2)).fill(5) }), want: ({ budgets }) => budgets.map(() => [1, 2, 3, 4]), breaks: 'Reading the whole list for every customer. Each answer has four prices, and 199,996 others are looked at for nothing.', catches: ['look-at-every-price'] },
    { name: 'Many customers, different amounts', size: 200000, make: (r, n) => ({ heap: makeHeap(r.ints(n, 1, 1000000)), budgets: r.ints(Math.max(1, n >> 2), 1, 20) }), breaks: 'Reading all prices for each of 50,000 customers. That makes 10 billion steps.', catches: ['look-at-every-price'] },
    { name: 'One customer who can have everything', size: 200000, make: (r, n) => ({ heap: makeHeap(r.ints(n, 1, 999999)), budgets: [1000000] }), breaks: 'Slow lists, for example one that is copied with every price that is added to it. The answer holds all 200,000.' },
  ],
  random(r, n = r.int(1, 12)) {
    const high = n > 12 ? 1000000 : r.pick([6, 20, 60])
    return { heap: makeHeap(r.ints(n, 1, high)), budgets: r.ints(n > 12 ? 1 : r.int(1, 3), 1, high) }
  },

  approaches: [
    {
      id: 'look-at-every-price',
      name: 'Look at every price',
      time: 'O(n · q)', space: 'O(1)', growth: false,
      cost: 'With `n` prices and `q` customers the list is read `q` times. For 200,000 prices and 50,000 customers that makes 10 billion comparisons.',
      idea: [
        'Go through the whole list for every customer, and write down each price that is less than the amount.',
        'That the list is a heap does not help here. It would work with any list in the same way.',
      ],
      right: 'Every price is compared with the amount of every customer. So no bike is left out, none is shown twice, and none that is too dear slips in.',
      use: 'For one customer this is fine, since the answer may be the whole list anyway.',
      views: { tree: { type: 'heap', label: 'the prices, read as a tree' }, answer: { type: 'row', label: 'answer', index: false } },
      *steps({ heap, budgets }) {
        const all = range(0, heap.length), answers = []
        yield { at: 'begin', say: `${many(heap.length, 'price')} and ${many(budgets.length, 'customer')}. Every customer gets a walk through the whole list.`, vars: {}, tree: { cells: heap }, answer: { cells: [] } }
        for (const x of budgets) {
          const found = all.filter((i) => heap[i] < x)
          yield { at: 'look', say: `The customer has ${x}. Compare it with ${heap.length === 1 ? 'the one price' : `all ${heap.length} prices`}.`, vars: { x }, tree: { cells: heap, tone: { now: all } }, answer: { cells: [] } }
          answers.push(found.map((i) => heap[i]))
          yield { at: ['look', ...(found.length ? ['take'] : []), 'next'], say: `${found.length ? `${found.length === 1 ? '1 price is' : `${found.length} prices are`} less` : 'No price is less'} than ${x}. ${found.length < heap.length ? `The other ${heap.length - found.length} ${heap.length - found.length === 1 ? 'was' : 'were'} read for nothing.` : ''}`.trim(), vars: { x }, tree: { cells: heap, tone: { good: found, gone: all.filter((i) => heap[i] >= x) } }, answer: { cells: answers.at(-1), tone: { good: range(0, found.length) } } }
        }
        yield { at: 'end', say: `That makes ${heap.length * budgets.length} ${heap.length * budgets.length === 1 ? 'comparison' : 'comparisons'} for ${many(answers.flat().length, 'price')} in the answers.`, vars: {}, tree: { cells: heap }, answer: { cells: [] } }
        return answers
      },
      code: {
        python: `
def prices_below(heap, budgets):
    answers = []                                         #@ begin
    for x in budgets:
        found = []                                       #@ look
        for price in heap:                               #@ look
            if price < x:                                #@ look
                found.append(price)                      #@ take
        answers.append(found)                            #@ next
    return answers                                       #@ end
`,
        js: `
function pricesBelow(heap, budgets) {
  const answers = [];                                    //@ begin
  for (const x of budgets) {
    const found = [];                                    //@ look
    for (const price of heap) {                          //@ look
      if (price < x) found.push(price);                  //@ look take
    }
    answers.push(found);                                 //@ next
  }
  return answers;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] pricesBelow(int[] heap, int[] budgets) {
    int[][] answers = new int[budgets.length][];         //@ begin
    for (int c = 0; c < budgets.length; c++) {
      List<Integer> found = new ArrayList<>();           //@ look
      for (int price : heap) {                           //@ look
        if (price < budgets[c]) found.add(price);        //@ look take
      }
      answers[c] = found.stream().mapToInt(p -> p).toArray();   //@ next
    }
    return answers;                                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> pricesBelow(const vector<int>& heap, const vector<int>& budgets) {
  vector<vector<int>> answers;                           //@ begin
  for (int x : budgets) {
    vector<int> found;                                   //@ look
    for (int price : heap) {                             //@ look
      if (price < x) found.push_back(price);             //@ look take
    }
    answers.push_back(found);                            //@ next
  }
  return answers;                                        //@ end
}
`,
      },
    },
    {
      id: 'sort-a-copy',
      name: 'Sort a copy, then read from the front',
      time: 'O(n log n + q + k)', space: 'O(n)', growth: false,
      cost: 'Sorting 200,000 prices takes about 3.5 million comparisons, once. After that every customer costs as many steps as the list they get, and one more. All lists together hold `k` prices.',
      idea: [
        'In a sorted list all prices below an amount stand side by side at the front. So sort once, before the first customer comes.',
        'The heap has to stay as it is, so sort a copy. For each customer read from the front and stop at the first price that is too high.',
      ],
      right: 'The list rises, so behind the first price that is too high every other one is too high as well. All prices before it are less than the amount. Nothing is missed, and nothing wrong gets in.',
      use: 'If the prices hardly ever change and the customers want them in order.',
      views: { sorted: { type: 'row', label: 'a copy of the list' }, answer: { type: 'row', label: 'answer', index: false } },
      *steps({ heap, budgets }) {
        const sorted = [...heap].sort((a, b) => a - b), n = heap.length, answers = []
        yield { at: [], say: 'These are the prices as they stand in the heap. Those below an amount can be anywhere.', vars: {}, sorted: { cells: heap }, answer: { cells: [] } }
        yield { at: 'sort', say: 'Sort a copy of it. This is done only once.', vars: {}, sorted: { cells: sorted, tone: { now: range(0, n) } }, answer: { cells: [] } }
        for (const x of budgets) {
          const size = sorted.filter((v) => v < x).length
          answers.push(sorted.slice(0, size))
          yield { at: ['look', ...(size ? ['take'] : []), 'next'], say: `For ${x}: ${size ? `read ${listed(sorted.slice(0, size))}` : 'nothing to read'}. ${size < n ? `${sorted[size]} is not less, so stop.` : 'That is the whole list.'}`, vars: { x }, sorted: { cells: sorted, tone: { good: range(0, size), ...(size < n ? { bad: [size] } : {}), gone: range(size + 1, n) } }, answer: { cells: answers.at(-1), tone: { good: range(0, size) } } }
        }
        yield { at: 'end', say: budgets.length === 1 ? 'The answer was the beginning of the sorted list.' : `${budgets.length === 2 ? 'Both' : `All ${budgets.length}`} answers were the beginning of the same sorted list.`, vars: {}, sorted: { cells: sorted }, answer: { cells: [] } }
        return answers
      },
      code: {
        python: `
def prices_below(heap, budgets):
    prices = sorted(heap)                                #@ sort
    answers = []
    for x in budgets:
        size = 0                                         #@ look
        while size < len(prices) and prices[size] < x:   #@ look
            size += 1                                    #@ take
        answers.append(prices[:size])                    #@ next
    return answers                                       #@ end
`,
        js: `
function pricesBelow(heap, budgets) {
  const prices = [...heap].sort((a, b) => a - b);        //@ sort
  const answers = [];
  for (const x of budgets) {
    let size = 0;                                        //@ look
    while (size < prices.length && prices[size] < x) {   //@ look
      size++;                                            //@ take
    }
    answers.push(prices.slice(0, size));                 //@ next
  }
  return answers;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] pricesBelow(int[] heap, int[] budgets) {
    int[] prices = heap.clone();                         //@ sort
    Arrays.sort(prices);                                 //@ sort
    int[][] answers = new int[budgets.length][];
    for (int c = 0; c < budgets.length; c++) {
      int size = 0;                                      //@ look
      while (size < prices.length && prices[size] < budgets[c]) {   //@ look
        size++;                                          //@ take
      }
      answers[c] = Arrays.copyOf(prices, size);          //@ next
    }
    return answers;                                      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<vector<int>> pricesBelow(const vector<int>& heap, const vector<int>& budgets) {
  vector<int> prices = heap;                             //@ sort
  sort(prices.begin(), prices.end());                    //@ sort
  vector<vector<int>> answers;
  for (int x : budgets) {
    int size = 0;                                        //@ look
    while (size < (int)prices.size() && prices[size] < x) {   //@ look
      size++;                                            //@ take
    }
    answers.emplace_back(prices.begin(), prices.begin() + size);   //@ next
  }
  return answers;                                        //@ end
}
`,
      },
    },
    {
      id: 'turn-back-early',
      name: 'Walk down and turn back at high prices',
      time: 'O(q + k)', space: 'O(k)', growth: false,
      cost: 'For each price in an answer two children are looked at, and the top for each customer. With 50,000 customers and `k` = 200,000 prices in all answers that makes 450,000 looks at most.',
      idea: [
        'If a price is too high, all prices below it in the tree are too high as well. So the walk can turn back there, and a whole branch is never looked at.',
        'Begin on top. Take a place whose price is low enough, write the price down, and look at its two children. Each child that is low enough goes on a pile of places to visit, the others are forgotten.',
        'When the pile is empty, the customer has all prices. The heap was only read, so it is still the same.',
      ],
      right: 'Take any price below the amount. All prices on the way from the top down to it are not higher, so they are below the amount too, and the walk never turns back before it arrives. Every place has one parent, so it gets onto the pile once. And only prices that passed the comparison get there.',
      use: 'Whenever a heap is there already. Nothing has to be prepared, and it still works when prices have just changed.',
      views: { tree: { type: 'heap', label: 'the prices, read as a tree' }, answer: { type: 'row', label: 'answer', index: false } },
      *steps({ heap, budgets }) {
        const n = heap.length, answers = []
        const under = (i) => (i < n ? [i, ...under(2 * i + 1), ...under(2 * i + 2)] : [])
        for (const x of budgets) {
          const found = [], places = [], todo = [], shut = [], ok = heap[0] < x
          const draw = (at, say, i, bad) => ({ at, say, vars: { x }, tree: { cells: heap, tone: { ...(i === undefined ? {} : { now: [i] }), good: places.filter((p) => p !== i), pair: [...todo], bad, gone: shut.filter((p) => !bad.includes(p)) } }, answer: { cells: [...found], tone: i === undefined ? { good: range(0, found.length) } : { now: [found.length - 1], good: range(0, found.length - 1) } } })
          if (ok) todo.push(0); else shut.push(...under(0))
          yield draw(['top', ...(ok ? ['begin'] : [])], ok ? `The customer has ${x}. ${heap[0]} on top is less, so begin there.` : `The customer has ${x}. Even the cheapest bike costs ${heap[0]}, so nobody has to look further.`, undefined, ok ? [] : [0])
          while (todo.length) {
            const i = todo.pop(), kids = [2 * i + 1, 2 * i + 2].filter((kid) => kid < n), yes = kids.filter((kid) => heap[kid] < x), no = kids.filter((kid) => heap[kid] >= x), cut = no.flatMap(under).length - no.length
            found.push(heap[i]); places.push(i); todo.push(...yes); shut.push(...no.flatMap(under))
            yield draw(['take', ...(kids.length ? ['look'] : []), ...(yes.length ? ['push'] : [])], `Take ${heap[i]}. ${!kids.length ? 'Nothing hangs below it.' : `${yes.length ? `${listed(yes.map((kid) => heap[kid]))} below it ${yes.length === 1 ? 'is' : 'are'} low enough. ` : ''}${no.length ? `${listed(no.map((kid) => heap[kid]))} ${no.length === 1 ? 'is' : 'are'} too high, so turn back there${cut ? ` and never look at the ${cut === 1 ? 'one' : cut} below` : ''}.` : ''}`}`.trim(), i, no)
          }
          answers.push(found)
          yield draw('next', `${found.length ? `No place is left to visit. ${found.length === n ? 'Every bike is on the list.' : `The answer for ${x} is complete.`}` : `The answer for ${x} is an empty list.`}`, undefined, [])
        }
        yield { at: 'end', say: `${budgets.length === 1 ? 'The customer has' : `${budgets.length === 2 ? 'Both' : `All ${budgets.length}`} customers have`} an answer, and the heap is as it was.`, vars: {}, tree: { cells: heap }, answer: { cells: [] } }
        return answers
      },
      code: {
        python: `
def prices_below(heap, budgets):
    answers = []
    for x in budgets:
        found, todo = [], []                             #@ top
        if heap[0] < x:                                  #@ top
            todo.append(0)                               #@ begin
        while todo:
            i = todo.pop()                               #@ take
            found.append(heap[i])                        #@ take
            for child in (2 * i + 1, 2 * i + 2):
                if child < len(heap) and heap[child] < x:   #@ look
                    todo.append(child)                   #@ push
        answers.append(found)                            #@ next
    return answers                                       #@ end
`,
        js: `
function pricesBelow(heap, budgets) {
  const answers = [];
  for (const x of budgets) {
    const found = [], todo = [];                         //@ top
    if (heap[0] < x) todo.push(0);                       //@ top begin
    while (todo.length > 0) {
      const i = todo.pop();                              //@ take
      found.push(heap[i]);                               //@ take
      for (const child of [2 * i + 1, 2 * i + 2]) {
        if (child < heap.length && heap[child] < x) {    //@ look
          todo.push(child);                              //@ push
        }
      }
    }
    answers.push(found);                                 //@ next
  }
  return answers;                                        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] pricesBelow(int[] heap, int[] budgets) {
    int[][] answers = new int[budgets.length][];
    int[] todo = new int[heap.length], found = new int[heap.length];
    for (int c = 0; c < budgets.length; c++) {
      int x = budgets[c], waiting = 0, size = 0;         //@ top
      if (heap[0] < x) todo[waiting++] = 0;              //@ top begin
      while (waiting > 0) {
        int i = todo[--waiting];                         //@ take
        found[size++] = heap[i];                         //@ take
        for (int child = 2 * i + 1; child <= 2 * i + 2; child++) {
          if (child < heap.length && heap[child] < x) {  //@ look
            todo[waiting++] = child;                     //@ push
          }
        }
      }
      answers[c] = Arrays.copyOf(found, size);           //@ next
    }
    return answers;                                      //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<vector<int>> pricesBelow(const vector<int>& heap, const vector<int>& budgets) {
  int n = heap.size();
  vector<vector<int>> answers;
  for (int x : budgets) {
    vector<int> found, todo;                             //@ top
    if (heap[0] < x) todo.push_back(0);                  //@ top begin
    while (!todo.empty()) {
      int i = todo.back();                               //@ take
      todo.pop_back();                                   //@ take
      found.push_back(heap[i]);                          //@ take
      for (int child = 2 * i + 1; child <= 2 * i + 2; child++) {
        if (child < n && heap[child] < x) {              //@ look
          todo.push_back(child);                         //@ push
        }
      }
    }
    answers.push_back(found);                            //@ next
  }
  return answers;                                        //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Stops at the first price that is too high',
      js: `
function pricesBelow(heap, budgets) {
  return budgets.map((x) => {
    const found = [];
    for (const price of heap) {
      if (price >= x) break;
      found.push(price);
    }
    return found;
  });
}
`,
    },
    {
      name: 'Shows a price that equals the amount',
      js: `
function pricesBelow(heap, budgets) {
  return budgets.map((x) => heap.filter((price) => price <= x));
}
`,
    },
    {
      name: 'Takes the prices off for good',
      js: `
function pricesBelow(heap, budgets) {
  const left = [...heap].sort((a, b) => a - b);
  return budgets.map((x) => {
    const found = [];
    while (left.length > 0 && left[0] < x) found.push(left.shift());
    return found;
  });
}
`,
    },
    {
      name: 'Leaves out the brother of a price that is too high',
      js: `
function pricesBelow(heap, budgets) {
  return budgets.map((x) => {
    const found = [], todo = [0];
    while (todo.length > 0) {
      const i = todo.pop();
      if (i >= heap.length || heap[i] >= x) break;
      found.push(heap[i]);
      todo.push(2 * i + 2, 2 * i + 1);
    }
    return found;
  });
}
`,
    },
    {
      name: 'Goes on to the cheaper child only',
      js: `
function pricesBelow(heap, budgets) {
  return budgets.map((x) => {
    const found = [];
    let i = 0;
    while (i < heap.length && heap[i] < x) {
      found.push(heap[i]);
      const left = 2 * i + 1, right = left + 1;
      i = right < heap.length && heap[right] < heap[left] ? right : left;
    }
    return found;
  });
}
`,
    },
    {
      name: 'Lists equal prices only once',
      js: `
function pricesBelow(heap, budgets) {
  return budgets.map((x) => [...new Set(heap.filter((price) => price < x))]);
}
`,
    },
  ],
  mistakes: [
    { title: 'Reading the heap like a sorted list', text: 'A high price does not mean that only higher ones follow in the list. It means that only higher ones hang **below** it in the tree. In the first sample 95 and 60 stand behind the 120.', wrong: 'Stops at the first price that is too high', shows: { heap: [40, 90, 55, 120, 95, 60, 150, 130], budgets: [100] } },
    { title: 'Giving up with the whole walk', text: 'One price is too high, and the loop ends with `break`. But other places still wait on the pile, and the brother of this price may be cheap. Skip the one place and go on.', wrong: 'Leaves out the brother of a price that is too high', shows: { heap: [10, 90, 20, 95, 99, 30, 40], budgets: [50] } },
    { title: 'Taking the bikes off the heap', text: 'Taking off the top while it is cheap enough finds the right prices once. After that they are gone for the next customer, or they all have to be put back.', wrong: 'Takes the prices off for good', shows: { heap: [15, 25, 20, 35], budgets: [30, 30] } },
    { title: 'Going down one way only', text: 'Searching for one number often follows a single way through a tree. Here both children can be low enough, and then both branches have to be visited.', wrong: 'Goes on to the cheaper child only', shows: { heap: [5, 10, 12, 11, 30, 13, 40], budgets: [20] } },
  ],
  questions: [
    { q: 'Can the answer come in rising order as well?', a: 'Not at the same speed. Put the places to visit into a second heap, by their price, in place of a pile. Then the prices come out in order, and each step costs the logarithm of how many wait there.' },
    { q: 'How do I find out quickly whether k bikes cost less than x?', a: 'Walk in the same way and stop as soon as k prices are found. At most `2k + 1` places are looked at, however large the heap is.' },
    { q: 'Why does this not work for prices above an amount?', a: 'A heap with the smallest on top says nothing about where the large ones are. They lie all over the lower half, and no branch can be left out because of the price on top of it.' },
    { q: 'Would a recursive function do as well?', a: 'Yes, and it is shorter. Even the largest heap here has only 18 levels, so the recursion cannot get too deep. The pile does the same thing by hand.' },
  ],
  related: ['largest-value-of-a-heap-with-the-smallest-on-top', 'parents-and-children-in-a-list', 'sum-of-a-range-in-a-search-tree', 'k-smallest-pair-sums', 'is-this-list-a-heap'],
}
