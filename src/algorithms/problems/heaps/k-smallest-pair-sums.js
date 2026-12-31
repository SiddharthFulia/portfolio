const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const rising = (list) => list.sort((a, b) => a - b)
const grow = (r, n) => { let x = 0; return range(0, n).map(() => (x += r.int(0, 9000))) }
// Rows are starters, columns are mains; `show` tells which sums are already known.
const table = (starters, mains, show, tone = {}) => ({ rows: starters.map((s, i) => mains.map((m, j) => (show(i, j) ? s + m : ''))), left: starters, top: mains, tone })
const kth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`

export default {
  rank: 263,
  title: 'The k smallest pair sums',
  also: ['find k pairs with smallest sums', 'k cheapest combinations of two lists'],
  level: 'medium',
  tags: ['heap', 'sorting', 'matrix'],
  topics: ['heaps', 'sorting'],
  about: 'One number from each of two sorted lists makes a pair. Give the k smallest sums without building all the pairs.',

  task: [
    'A menu is one starter and one main course. `starters` and `mains` hold their prices, both lists in rising order. Every starter can go with every main course.',
    'Return the prices of the `k` cheapest menus in rising order. Different menus with the same price all count, so a price can appear several times.',
  ],
  call: {
    name: 'cheapestMenus',
    takes: {
      starters: { type: 'int[]', label: 'Starters', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 5 },
      mains: { type: 'int[]', label: 'Main courses', min: 0, max: 1000000000, least: 1, upTo: 100000, most: 4 },
      k: { type: 'int', label: 'How many, k', min: 1, max: 10000 },
    },
    gives: 'int[]',
    valid({ starters, mains, k }) {
      for (const [name, list] of [['Starters', starters], ['Main courses', mains]]) if (list.some((x, i) => i && x < list[i - 1])) return `${name}: write the prices in rising order.`
      if (k > starters.length * mains.length) return `k: there are only ${starters.length * mains.length} menus.`
    },
  },
  examples: [
    { in: { starters: [3, 4, 8, 9], mains: [5, 7, 10], k: 6 }, out: [8, 9, 10, 11, 13, 13], why: 'The first four are 3 + 5, 4 + 5, 3 + 7 and 4 + 7. Then two menus cost 13: 3 + 10 and 8 + 5.' },
    { in: { starters: [1, 2, 3], mains: [20, 40], k: 3 }, out: [21, 22, 23], why: 'All three take the same main course. The other one is dearer with any starter.' },
    { in: { starters: [2, 2], mains: [6, 6, 7], k: 5 }, out: [8, 8, 8, 8, 9], why: 'Two starters for 2 and two mains for 6 make four different menus for 8.' },
  ],
  limits: [
    { is: 'Up to 100,000 prices in each list', so: 'All menus together can be 10 billion. They do not even fit into memory.' },
    { is: 'k from 1 to 10,000, and never more than there are menus', so: 'The answer is short compared to the number of menus. The work should depend on it alone.' },
    { is: 'Prices from 0 to 1,000,000,000', so: 'A menu costs 2,000,000,000 at most. That just fits into 32 bits.' },
  ],
  hints: [
    'Write the sums into a table, a row for each starter and a column for each main course. In which direction do they grow?',
    'The cheapest menu stands in the corner. Which two places are the only ones where the second cheapest can stand?',
    'Keep the menus that may be next in a heap. When you take one out, which menus become possible only now? Make sure that none gets in twice.',
  ],
  asks: {
    views: { menus: { type: 'grid', label: 'price of each menu: starters down, mains across' }, answer: { type: 'row', label: 'the k cheapest' } },
    *steps({ starters, mains, k }) {
      const draw = (say, show, tone = {}, cells = []) => ({ say, vars: { k }, menus: table(starters, mains, show, tone), answer: { cells } })
      yield draw('Four starters stand on the left, three main courses on top. Each place of the table is one menu.', () => false)
      yield draw('The menu of the first starter and the first main course costs 3 + 5 = 8.', (i, j) => !i && !j, { now: [[0, 0]] }, [8])
      yield draw('k is 6, so the six cheapest of the twelve menus are wanted.', () => true)
      yield draw('Here they are, in rising order. Two menus cost 13, and both of them count.', () => true, { good: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [2, 0]] }, [8, 9, 10, 11, 13, 13])
    },
  },
  cases: [
    { name: 'One menu', in: { starters: [4], mains: [9], k: 1 } },
    { name: 'All menus', in: { starters: [1, 5], mains: [2, 3], k: 4 } },
    { name: 'Only one starter', in: { starters: [6], mains: [1, 4, 4, 8], k: 3 } },
    { name: 'Only one main course', in: { starters: [2, 3, 9], mains: [7], k: 3 } },
    { name: 'All prices the same', in: { starters: [5, 5, 5], mains: [5, 5], k: 4 } },
    { name: 'The first starter with everything', in: { starters: [0, 100], mains: [1, 2, 3, 4], k: 4 } },
    { name: 'The next one lies across the corner', in: { starters: [1, 2, 9], mains: [1, 2, 9], k: 4 } },
    { name: 'Many rows open at once', in: { starters: [1, 3, 4, 6, 7, 9], mains: [2, 8, 9, 11, 15], k: 20 } },
    { name: 'Largest prices', in: { starters: [999999999, 1000000000], mains: [0, 1000000000], k: 4 } },
  ],
  large: [3000, 100000],
  random(r, n = null) {
    if (n) { const m = Math.min(n, 40); return { starters: grow(r, n), mains: grow(r, m), k: Math.min(10000, n * m) } }
    const a = rising(r.ints(r.int(1, 5), 0, 12)), b = rising(r.ints(r.int(1, 4), 0, 12))
    return { starters: a, mains: b, k: r.int(1, Math.min(9, a.length * b.length)) }
  },
  worst(n) {
    const few = Math.min(n, Math.floor(12000000 / n)), list = range(0, n).map((i) => i * 7)
    return { starters: list.slice(0, few), mains: list, k: Math.min(10000, n) }
  },

  approaches: [
    {
      id: 'all-menus',
      name: 'Write down all menus and sort them',
      time: 'O(n · m log(n · m))', space: 'O(n · m)',
      cost: 'n starters and m main courses make n · m menus, and all of them are sorted. That k is small does not help.',
      idea: 'Put each starter together with each main course and write down the price. Sort the whole list. The first `k` prices are the answer.',
      right: 'Every menu is in the list exactly once, because every pair of places comes up once in the two loops. After sorting, no price behind the first k is smaller than one of them.',
      use: 'When the lists are short or when nearly all menus are wanted. It does not need the lists to be sorted.',
      views: { menus: { type: 'grid', label: 'price of each menu' }, sums: { type: 'row', label: 'all prices in one list' } },
      *steps({ starters, mains, k }) {
        const all = [], m = mains.length, draw = (at, say, r, cells = all, tone = {}, marks = {}) => ({ at, say, vars: { k }, menus: table(starters, mains, (i) => i <= r, marks), sums: { cells, tone } })
        yield draw('pairs', `Looked for are the ${k} cheapest menus. This way writes down the price of every menu first.`, -1)
        for (const [i, s] of starters.entries()) {
          for (const x of mains) all.push(s + x)
          yield draw('pairs', `The starter for ${s} with ${m === 1 ? 'the only main course' : 'each main course'}: ${mains.map((x) => s + x).join(', ')}.`, i, [...all], { now: range(i * m, (i + 1) * m) }, { now: range(0, m).map((j) => [i, j]) })
        }
        const sorted = rising([...all])
        yield draw('sort', `Sort all ${all.length} prices.`, starters.length, sorted)
        yield draw('take', `The first ${k} are the answer.${all.length > k ? ` The other ${all.length - k === 1 ? 'one was' : `${all.length - k} were`} worked out and sorted for nothing.` : ''}`, starters.length, sorted, { good: range(0, k), gone: range(k, all.length) })
        return sorted.slice(0, k)
      },
      code: {
        python: `
def cheapest_menus(starters, mains, k):
    sums = []
    for starter in starters:
        for main in mains:
            sums.append(starter + main)     #@ pairs
    sums.sort()                             #@ sort
    return sums[:k]                         #@ take
`,
        js: `
function cheapestMenus(starters, mains, k) {
  const sums = [];
  for (const starter of starters) {
    for (const main of mains) {
      sums.push(starter + main);            //@ pairs
    }
  }
  sums.sort((a, b) => a - b);               //@ sort
  return sums.slice(0, k);                  //@ take
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] cheapestMenus(int[] starters, int[] mains, int k) {
    int[] sums = new int[starters.length * mains.length];
    int next = 0;
    for (int starter : starters) {
      for (int main : mains) {
        sums[next++] = starter + main;      //@ pairs
      }
    }
    Arrays.sort(sums);                      //@ sort
    return Arrays.copyOf(sums, k);          //@ take
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> cheapestMenus(const vector<int>& starters, const vector<int>& mains, int k) {
  vector<int> sums;
  for (int starter : starters) {
    for (int main : mains) {
      sums.push_back(starter + main);       //@ pairs
    }
  }
  sort(sums.begin(), sums.end());           //@ sort
  sums.resize(k);                           //@ take
  return sums;
}
`,
      },
    },
    {
      id: 'only-near-the-corner',
      name: 'Only the menus near the corner',
      time: 'O(k log² k)', space: 'O(k log k)',
      cost: 'Row 0 gives up to k menus, row 1 up to k/2, row 2 up to k/3 and so on. Together that is about k log k, and these are sorted.',
      idea: [
        'Number the rows and columns from 0. The menu in row `i` and column `j` has a block of (i + 1) · (j + 1) menus up to the corner, itself included. None of them is dearer, because both lists rise.',
        'If that block holds **more than k** menus, k others are at least as cheap. So leave this menu out. Sort only the rest.',
      ],
      right: 'A menu that is left out has at least k others in its block that cost no more. Take the k smallest prices of all menus: whenever one of them belongs to a menu that was left out, a menu nearer to the corner has the same price or a lower one and can stand in for it. So the prices that are kept are enough for the answer.',
      use: 'When you want short code without a heap, or when all menus that come into question should be known at once.',
      views: { menus: { type: 'grid', label: 'price of each menu' }, sums: { type: 'row', label: 'prices that are kept' } },
      *steps({ starters, mains, k }) {
        const n = starters.length, m = mains.length, width = (i) => Math.min(m, Math.floor(k / (i + 1))), kept = [], gone = []
        const draw = (at, say, row, marks = {}, cells = [...kept], tone = {}) => ({ at, say, vars: { k, ...(row === null || row < 0 ? {} : { i: row }) }, menus: table(starters, mains, (i, j) => (row === null || i <= row) && j < width(i), { gone: [...gone], ...marks }), sums: { cells, tone } })
        yield draw('row', `Looked for are the ${k} cheapest menus. Prices grow to the right and downwards, so the cheap ones are near the corner at the top left.`, -1)
        const [a, b] = [Math.min(1, n - 1), Math.min(1, m - 1)]
        yield draw('row', `The rectangle from the corner to a menu is the block of that menu, here for row ${a}, column ${b}. Nothing in it costs more than the menu itself.`, -1, { pair: range(0, a + 1).flatMap((i) => range(0, b + 1).map((j) => [i, j])), now: [[a, b]] })
        for (let i = 0; i < n; i++) {
          const w = width(i), from = kept.length
          if (!w) { for (const r of range(i, n)) for (const j of range(0, m)) gone.push([r, j]); yield draw('row', `Row ${i}: already the first menu has ${i + 1} menus in its column down to here. That is more than ${k}, so ${i === n - 1 ? 'this row' : 'this and all further rows'} can be left out.`, i); break }
          for (const j of range(0, w)) kept.push(starters[i] + mains[j])
          for (const j of range(w, m)) gone.push([i, j])
          const why = w === m ? `even the last menu has only ${i + 1} · ${m} = ${(i + 1) * m} in its block, not more than ${k}. Keep the whole row.` : `up to column ${w - 1} the block has ${i + 1} · ${w} = ${(i + 1) * w} menus at most. In column ${w} it has ${(i + 1) * (w + 1)}. So at least ${k} others cost no more, and the rest of the row can go.`
          yield draw('row', `Row ${i}: ${why}`, i, { now: range(0, w).map((j) => [i, j]), ...(w < m ? { pair: range(0, i + 1).flatMap((r) => range(0, w + 1).map((j) => [r, j])).filter(([r, j]) => r < i && j < width(r)) } : {}) }, [...kept], { now: range(from, kept.length) })
        }
        const sorted = rising([...kept])
        yield draw('sort', `${kept.length} of ${n * m} menus are left. Sort their prices.`, null, {}, sorted)
        yield draw('take', `The first ${k} are the answer.`, null, {}, sorted, { good: range(0, k), gone: range(k, sorted.length) })
        return sorted.slice(0, k)
      },
      code: {
        python: `
def cheapest_menus(starters, mains, k):
    sums = []
    for i in range(min(k, len(starters))):
        width = min(len(mains), k // (i + 1))     #@ row
        for j in range(width):                    #@ row
            sums.append(starters[i] + mains[j])   #@ row
    sums.sort()                                   #@ sort
    return sums[:k]                               #@ take
`,
        js: `
function cheapestMenus(starters, mains, k) {
  const sums = [];
  for (let i = 0; i < k && i < starters.length; i++) {
    const width = Math.min(mains.length, Math.floor(k / (i + 1)));   //@ row
    for (let j = 0; j < width; j++) {             //@ row
      sums.push(starters[i] + mains[j]);          //@ row
    }
  }
  sums.sort((a, b) => a - b);                     //@ sort
  return sums.slice(0, k);                        //@ take
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] cheapestMenus(int[] starters, int[] mains, int k) {
    List<Integer> sums = new ArrayList<>();
    for (int i = 0; i < k && i < starters.length; i++) {
      int width = Math.min(mains.length, k / (i + 1));   //@ row
      for (int j = 0; j < width; j++) {           //@ row
        sums.add(starters[i] + mains[j]);         //@ row
      }
    }
    Collections.sort(sums);                       //@ sort
    int[] answer = new int[k];
    for (int i = 0; i < k; i++) answer[i] = sums.get(i);   //@ take
    return answer;
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

vector<int> cheapestMenus(const vector<int>& starters, const vector<int>& mains, int k) {
  vector<int> sums;
  for (int i = 0; i < k && i < (int)starters.size(); i++) {
    int width = min((int)mains.size(), k / (i + 1));     //@ row
    for (int j = 0; j < width; j++) {             //@ row
      sums.push_back(starters[i] + mains[j]);     //@ row
    }
  }
  sort(sums.begin(), sums.end());                 //@ sort
  sums.resize(k);                                 //@ take
  return sums;
}
`,
      },
    },
    {
      id: 'heap-of-the-next-ones',
      name: 'A heap of the menus that may be next',
      time: 'O(k log k)', space: 'O(k)',
      cost: 'Each of the k menus is taken out of the heap once, and at most two new ones go in for it.',
      idea: [
        'A menu can only be next when its neighbour to the left has been taken, since that one costs no more. In column 0 the neighbour **above** plays this part. So at the start only the corner is possible.',
        'Keep the possible menus in a heap, the cheapest on top. Take the top, then put in its right neighbour. If it stood in column 0, put in the one below as well.',
      ],
      right: 'Each menu has exactly one neighbour that brings it in: the left one, or in column 0 the one above. So none gets in twice. And one that is not in the heap yet waits for a menu that costs no more. Follow this chain back and you arrive at a menu in the heap. So nothing outside is cheaper than the top, and the top is always the right one to take.',
      use: 'As a rule. It also works when k is not known before, because the next cheapest menu comes out one at a time.',
      views: { menus: { type: 'grid', label: 'menus: taken or in the heap' }, heap: { type: 'heap', label: 'prices that may be next' }, answer: { type: 'row', label: 'taken' } },
      *steps({ starters, mains, k }) {
        const heap = [], taken = [], done = [], n = starters.length, m = mains.length
        const less = (a, b) => heap[a][0] < heap[b][0], swap = (a, b) => { [heap[a], heap[b]] = [heap[b], heap[a]] }
        const push = (i, j) => { let at = heap.push([starters[i] + mains[j], i, j]) - 1; while (at > 0 && less(at, (at - 1) >> 1)) { swap(at, (at - 1) >> 1); at = (at - 1) >> 1 } }
        const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) heap[0] = last; for (let at = 0; ;) { let kid = 2 * at + 1; if (kid + 1 < heap.length && less(kid + 1, kid)) kid++; if (kid >= heap.length || !less(kid, at)) return top; swap(at, kid); at = kid } }
        const known = (i, j) => [...heap.map((x) => x.slice(1)), ...done].some(([a, b]) => a === i && b === j)
        const draw = (at, say, fresh = [], now = [], top = false) => ({ at, say, vars: { k }, menus: table(starters, mains, known, { pair: heap.map((x) => x.slice(1)), kept: [...done], good: fresh, now }), heap: { cells: heap.map((x) => x[0]), tone: top ? { now: [0] } : { good: fresh.map(([i, j]) => heap.findIndex((x) => x[1] === i && x[2] === j)) } }, answer: { cells: [...taken] } })
        push(0, 0)
        yield draw('start', `Looked for are the ${k} cheapest menus. The corner, ${starters[0]} + ${mains[0]} = ${starters[0] + mains[0]}, is the cheapest of all. No other can be first, so only it is in the heap.`, [[0, 0]])
        while (true) {
          const [sum, i, j] = pop(), fresh = []
          taken.push(sum); done.push([i, j])
          if (taken.length === k) { yield draw('take', `The top is ${sum} = ${starters[i]} + ${mains[j]}. With it ${k === 1 ? 'the one menu is' : `all ${k} menus are`} found, in rising order. ${heap.length ? 'What is left in the heap costs at least as much.' : 'The heap is empty.'}`, [], [[i, j]]); break }
          if (j + 1 < m) { push(i, j + 1); fresh.push([i, j + 1]) }
          if (j === 0 && i + 1 < n) { push(i + 1, 0); fresh.push([i + 1, 0]) }
          const names = fresh.map(([a, b]) => `${starters[a] + mains[b]} ${a === i ? 'to its right' : 'below it'}`)
          const text = names.length ? `${names.length > 1 ? 'Now' : 'Now only'} ${names.join(' and ')} may come next.` : j ? 'There is no menu to its right.' : 'It has no neighbour to the right and none below.'
          yield draw(['take', ...(j + 1 < m ? ['right'] : []), ...(j === 0 && i + 1 < n ? ['below'] : [])], `Take the top, ${sum} = ${starters[i]} + ${mains[j]}, ${taken.length === 1 ? 'the cheapest of all' : `the ${kth(taken.length)} cheapest`}. ${text}${j && i + 1 < n ? ' The one below comes in through its own left neighbour.' : ''}`, fresh, [[i, j]])
        }
        return taken
      },
      code: {
        python: `
import heapq

def cheapest_menus(starters, mains, k):
    heap = [(starters[0] + mains[0], 0, 0)]                   #@ start
    answer = []
    while len(answer) < k:
        total, i, j = heapq.heappop(heap)                     #@ take
        answer.append(total)                                  #@ take
        if j + 1 < len(mains):                                #@ right
            heapq.heappush(heap, (starters[i] + mains[j + 1], i, j + 1))   #@ right
        if j == 0 and i + 1 < len(starters):                  #@ below
            heapq.heappush(heap, (starters[i + 1] + mains[0], i + 1, 0))   #@ below
    return answer
`,
        js: `
function cheapestMenus(starters, mains, k) {
  const heap = [[starters[0] + mains[0], 0, 0]], answer = [];   //@ start
  while (answer.length < k) {
    const [sum, i, j] = pop(heap);                          //@ take
    answer.push(sum);                                       //@ take
    if (j + 1 < mains.length) {                             //@ right
      push(heap, [starters[i] + mains[j + 1], i, j + 1]);   //@ right
    }
    if (j === 0 && i + 1 < starters.length) {               //@ below
      push(heap, [starters[i + 1] + mains[0], i + 1, 0]);   //@ below
    }
  }
  return answer;
}

function push(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[i][0] < heap[(i - 1) >> 1][0]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function pop(heap) {
  const top = heap[0], last = heap.pop();
  if (!heap.length) return top;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1][0] < heap[child][0]) child++;
    if (child >= heap.length || heap[child][0] >= heap[i][0]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] cheapestMenus(int[] starters, int[] mains, int k) {
    PriorityQueue<int[]> heap = new PriorityQueue<>((a, b) -> Integer.compare(a[0], b[0]));
    heap.add(new int[] {starters[0] + mains[0], 0, 0});                 //@ start
    int[] answer = new int[k];
    for (int next = 0; next < k; next++) {
      int[] top = heap.poll();                                          //@ take
      int i = top[1], j = top[2];
      answer[next] = top[0];                                            //@ take
      if (j + 1 < mains.length) {                                       //@ right
        heap.add(new int[] {starters[i] + mains[j + 1], i, j + 1});     //@ right
      }
      if (j == 0 && i + 1 < starters.length) {                          //@ below
        heap.add(new int[] {starters[i + 1] + mains[0], i + 1, 0});     //@ below
      }
    }
    return answer;
  }
}
`,
        cpp: `
#include <array>
#include <functional>
#include <queue>
#include <vector>
using namespace std;

vector<int> cheapestMenus(const vector<int>& starters, const vector<int>& mains, int k) {
  priority_queue<array<int, 3>, vector<array<int, 3>>, greater<array<int, 3>>> heap;
  heap.push({starters[0] + mains[0], 0, 0});                  //@ start
  vector<int> answer;
  while ((int)answer.size() < k) {
    auto [sum, i, j] = heap.top();                            //@ take
    heap.pop();                                               //@ take
    answer.push_back(sum);                                    //@ take
    if (j + 1 < (int)mains.size()) {                          //@ right
      heap.push({starters[i] + mains[j + 1], i, j + 1});      //@ right
    }
    if (j == 0 && i + 1 < (int)starters.size()) {             //@ below
      heap.push({starters[i + 1] + mains[0], i + 1, 0});      //@ below
    }
  }
  return answer;
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Walks forward in one of the two lists each time',
      js: `
function cheapestMenus(starters, mains, k) {
  const answer = [];
  let i = 0, j = 0;
  while (answer.length < k) {
    answer.push(starters[i] + mains[j]);
    const down = i + 1 < starters.length ? starters[i + 1] + mains[j] : Infinity;
    const right = j + 1 < mains.length ? starters[i] + mains[j + 1] : Infinity;
    if (down === Infinity && right === Infinity) break;
    if (down < right) i++;
    else j++;
  }
  return answer;
}
`,
    },
    {
      name: 'Puts both neighbours in and does not notice doubles',
      js: `
function cheapestMenus(starters, mains, k) {
  const open = [[starters[0] + mains[0], 0, 0]], answer = [];
  while (answer.length < k && open.length) {
    open.sort((a, b) => a[0] - b[0]);
    const [sum, i, j] = open.shift();
    answer.push(sum);
    if (j + 1 < mains.length) open.push([starters[i] + mains[j + 1], i, j + 1]);
    if (i + 1 < starters.length) open.push([starters[i + 1] + mains[j], i + 1, j]);
  }
  return answer;
}
`,
    },
    {
      name: 'Counts equal prices only once',
      js: `
function cheapestMenus(starters, mains, k) {
  const sums = new Set();
  for (const s of starters.slice(0, k)) for (const m of mains.slice(0, k)) sums.add(s + m);
  return [...sums].sort((a, b) => a - b).slice(0, k);
}
`,
    },
  ],
  mistakes: [
    { title: 'Walking through both lists like in merging', text: 'After 3 + 5 the next menu is 4 + 5, and after that 3 + 7, for which you would have to go back to the first starter. One place in each list cannot do that. Several places in the table are open at the same time, and the heap remembers them.', wrong: 'Walks forward in one of the two lists each time', shows: { starters: [3, 4], mains: [5, 7], k: 3 } },
    { title: 'Putting the same menu in twice', text: 'If each menu brings in its right and its lower neighbour, the menu across the corner comes in from two sides. Either note what is already in, or bring in the lower neighbour only from column 0.', wrong: 'Puts both neighbours in and does not notice doubles', shows: { starters: [1, 2, 9], mains: [1, 2], k: 5 } },
    { title: 'Throwing equal prices away', text: 'A set of prices forgets how many menus cost the same. Here menus are counted, not prices.', wrong: 'Counts equal prices only once', shows: { starters: [1, 2], mains: [3, 4], k: 3 } },
    { title: 'Filling the heap with everything', text: 'A heap with all the menus gives the right answer but has to be built first, and that costs more than all the rest. The point of this heap is that it holds only what may be next.' },
  ],
  questions: [
    { q: 'How do I get the menus and not only their prices?', a: 'The heap already holds row and column beside the price. Put `[starters[i], mains[j]]` into the answer instead of the sum. With equal prices several answers are right then.' },
    { q: 'How large does the heap get?', a: 'Each round takes one menu out and puts at most two in, so it grows by at most one per round. After k rounds it holds k + 1 menus at most, however long the lists are.' },
    { q: 'What if the lists are not sorted?', a: 'Sort them first. The whole argument rests on the prices growing to the right and downwards. Of a very long list only the k smallest prices are needed.' },
    { q: 'What if I need only the k-th price, for a very large k?', a: 'Then search for the price itself: guess one, count how many menus cost at most that much, and halve the range of guesses. The counting walks along the edge of the block in n + m steps, without listing any menu.' },
    { q: 'Is this the same as merging sorted lists?', a: 'Nearly. Each row of the table is a sorted list, and the heap holds the next menu of each open row. The only extra is that a row is opened late, when the first menu of the row above has been taken.' },
  ],
  related: ['many-sorted-lists-into-one', 'k-th-largest-number', 'pair-sum-in-a-sorted-list', 'k-points-closest-to-the-origin'],
}
