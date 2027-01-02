const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const words = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0]))
const name = (i) => 'ABCDEFGH'[i] ?? String(i)
const shellsSaid = (k) => (k === 1 ? '1 shell' : `${k} shells`)
// The numbers of the shells in the order of length, of equal lengths the wider one first
const byLength = (shells) => range(0, shells.length).sort((a, b) => shells[a][0] - shells[b][0] || shells[b][1] - shells[a][1] || a - b)
const smaller = (a, b) => a[0] < b[0] && a[1] < b[1] && a[2] < b[2]
// One column for each shell. Tones name columns, and with a pair [row, column] a single cell
function sheet(shells, order, best, tone = {}) {
  const rows = [0, 1, 2].map((m) => order.map((i) => shells[i][m])), count = best ? 4 : 3
  if (best) rows.push(best)
  return { rows, top: order.map(name), left: ['length', 'width', 'weight', 'row'].slice(0, count), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.flatMap((x) => (Array.isArray(x) ? [x] : range(0, count).map((r) => [r, x])))])) }
}
// A longest row, for the picture of the question
function longest(shells) {
  const order = byLength(shells), rows = []
  order.forEach((i, k) => { let before = []; for (let j = 0; j < k; j++) if (smaller(shells[order[j]], shells[i]) && rows[j].length > before.length) before = rows[j]; rows.push([...before, i]) })
  return rows.reduce((a, b) => (b.length > a.length ? b : a))
}

// The halving way once more, with one slip in it: what people hand in who know the method and miss a detail
const slip = ({ ties = 'b[1] - a[1]', narrower = '<', below = 'weight[i] - 1', now = 'halve(low, mid, left);', later = 'halve(mid, high, right);', clear = 'for (const j of left) for (let w = weight[j]; w < tree.length; w += w & -w) tree[w] = 0;', take = 'if (tree[w] < best[j]) tree[w] = best[j];', read = 'if (tree[w] > most) most = tree[w];', keep = 'Math.max(best[i], most + 1)' }) => `
function longestRow(shells) {
  const sorted = [...shells].sort((a, b) => a[0] - b[0] || ${ties}), n = sorted.length;
  const weights = [...new Set(shells.map((s) => s[2]))].sort((a, b) => a - b);
  const rank = new Map(weights.map((w, r) => [w, r + 1]));
  const width = sorted.map((s) => s[1]), weight = sorted.map((s) => rank.get(s[2]));
  const best = new Array(n).fill(1), tree = new Array(weights.length + 1).fill(0);
  const halve = (low, high, byWidth) => {
    if (high - low === 1) return;
    const mid = (low + high) >> 1;
    const left = byWidth.filter((i) => i < mid), right = byWidth.filter((i) => i >= mid);
    ${now}
    let put = 0;
    for (const i of right) {
      for (; put < left.length && width[left[put]] ${narrower} width[i]; put++) {
        const j = left[put];
        for (let w = weight[j]; w < tree.length; w += w & -w) ${take}
      }
      let most = 0;
      for (let w = ${below}; w > 0; w -= w & -w) ${read}
      best[i] = ${keep};
    }
    ${clear}
    ${later}
  };
  halve(0, n, [...Array(n).keys()].sort((a, b) => width[a] - width[b]));
  return Math.max(...best);
}
`

export default {
  rank: 29028,
  title: 'Longest chain in three measures',
  known: ['CDQ divide and conquer', 'longest increasing subsequence'],
  also: ['three-dimensional longest increasing subsequence', '3d LIS', 'longest chain of dominating points', 'box stacking without rotation', 'partial order dp'],
  level: 'very hard',
  sections: ['dp-sequences', 'sorting'],
  parts: { 'offline-methods': 'grid-compression-cdq' },
  tags: ['divide and conquer', 'dynamic programming', 'fenwick tree', 'sorting'],
  topics: ['dp-lis', 'divide-conquer', 'fenwick-trees'],
  about: 'A museum lines up snail shells so that each one is longer, wider and heavier than the one before. How long can the row get?',

  task: [
    'A museum wants to show how a kind of snail grows. It has many shells, and `shells[i] = [length, width, weight]` are the measures of one of them, in whole numbers.',
    'Some of the shells are put into a row. From each shell to the next one **all three** measures have to grow: the next one is longer, wider and heavier. An equal measure is not enough.',
    'Return how many shells the longest possible row has. The order of the list means nothing, you may pick the shells as you like.',
  ],
  call: {
    name: 'longestRow',
    takes: { shells: { type: 'int[][]', label: 'Shells: length, width, weight', min: 1, max: 1000000, least: 1, upTo: 60000, most: 7 } },
    gives: 'int',
    valid: ({ shells }) => (shells.some((s) => s.length !== 3) ? 'Shells: each one needs three numbers, its length, its width and its weight.' : undefined),
  },
  examples: [
    { in: { shells: [[8, 6, 4], [3, 1, 2], [6, 5, 6], [5, 6, 7], [9, 9, 7], [6, 8, 3], [8, 7, 6]] }, out: 3, why: 'For example 3, 1, 2, then 6, 5, 6, then 9, 9, 7. The two shells of length 6 cannot stand in one row, however different they are otherwise, and the same goes for the two of length 8. There is no row of four.' },
    { in: { shells: [[2, 3, 5], [4, 3, 8], [7, 9, 8]] }, out: 2, why: 'Only the first and the last one fit together. The one in the middle is just as wide as the first and just as heavy as the last.' },
  ],
  limits: [
    { is: '1 to 60,000 shells', so: 'They form 1.8 billion pairs. Comparing each pair is too much.' },
    { is: 'Measures from 1 to 1,000,000', so: 'Many shells can have a measure in common, and such two never stand in one row.' },
  ],
  hints: [
    'Sort by length. Then a shell can only be followed by one further to the right, and two measures are left. If there were only one left, you would know the way: a tree that tells the longest row among all lighter shells.',
    'Cut the sorted list in the middle. Everything on the left is no longer than anything on the right. So for the influence of the left half on the right half only width and weight still count. How do you get rid of the width?',
    'The left half can only help with rows that are finished. And the right half needs this help before it works on itself. So in which order do the three parts of the work come?',
  ],
  asks: {
    views: { shells: { type: 'grid', look: 'table', label: 'the shells, sorted by length' } },
    *steps({ shells }) {
      const order = byLength(shells), row = longest(shells), draw = (say, tone = {}) => ({ say, shells: sheet(shells, order, null, tone) }), at = (i) => order.indexOf(i), col = (i) => shells[i].join(', ')
      yield draw(`${shells.length} shells with three measures each. Here they are sorted by length, which makes it easier to compare.`)
      if (row.length > 1) yield draw(`${name(row[1])} may come after ${name(row[0])}: ${col(row[0])} against ${col(row[1])}, and all three measures grow.`, { good: [at(row[0]), at(row[1])] })
      const same = order.find((i, k) => k && shells[order[k - 1]][0] === shells[i][0])
      if (same !== undefined) yield draw(`${name(order[at(same) - 1])} and ${name(same)} are equally long, so neither may follow the other.`, { bad: [[0, at(same) - 1], [0, at(same)]] })
      const pair = order.flatMap((i, a) => order.slice(a + 1).map((j) => [i, j])).find(([i, j]) => shells[i][0] < shells[j][0] && shells[i][1] < shells[j][1] && shells[i][2] > shells[j][2])
      if (pair) yield draw(`${name(pair[1])} is longer and wider than ${name(pair[0])}, but lighter. Two measures are not enough.`, { pair: [[0, at(pair[0])], [1, at(pair[0])], [0, at(pair[1])], [1, at(pair[1])]], bad: [[2, at(pair[0])], [2, at(pair[1])]] })
      yield draw(`One longest row is ${words(row.map(name))}. Return ${row.length}.`, { good: row.map(at) })
    },
  },
  hidden: [
    { name: 'One shell', in: { shells: [[5, 5, 5]] }, breaks: 'Counting the steps between shells instead of the shells. A single shell is a row of 1.' },
    { name: 'Equally long', in: { shells: [[4, 1, 1], [4, 2, 2], [4, 3, 3]] }, breaks: 'Sorting by length alone and comparing only width and weight from then on. All three are equally long, so none may follow another.', catches: ['Lets equally long shells follow each other'] },
    { name: 'Equally wide', in: { shells: [[1, 2, 1], [2, 2, 2], [3, 5, 3]] }, breaks: 'Letting shells of the same width into the tree before the question. The first two are equally wide.', catches: ['Lets equally wide shells follow each other'] },
    { name: 'Equally heavy', in: { shells: [[1, 1, 7], [2, 2, 7], [3, 3, 7]] }, breaks: 'Asking the tree up to the own weight and not below it. All three weigh the same.', catches: ['Lets equally heavy shells follow each other'] },
    { name: 'Longer and wider, but lighter', in: { shells: [[1, 1, 9], [2, 2, 5], [3, 3, 1]] }, breaks: 'Solving it for length and width only. The weights fall, so no two fit together.', catches: ['Looks at two measures only'] },
    { name: 'A row of four', in: { shells: [[3, 3, 3], [1, 1, 1], [4, 4, 4], [2, 2, 2]] }, breaks: 'Finishing both halves first and joining them afterwards. The third shell then learns too late that it ends a row of 3, and the fourth never hears of it.', catches: ['Joins the halves after both are done'] },
    { name: 'Three that do not fit together', in: { shells: [[1, 3, 2], [2, 2, 3], [3, 1, 4], [4, 4, 5]] }, breaks: 'Counting how many shells are smaller. Three are smaller than the last one, but no two of them go into one row.', catches: ['Counts all smaller shells'] },
    { name: 'A wide one comes too early', in: { shells: [[1, 1, 1], [2, 9, 2], [3, 2, 3], [4, 3, 4]] }, breaks: 'Taking each shell that fits behind the last one. The very wide second one blocks the two after it.', catches: ['Always takes the next shell that fits'] },
    { name: 'The longest one is narrow', in: { shells: [[1, 3, 2], [2, 4, 1], [3, 2, 3]] }, breaks: 'Leaving the first shell in the tree after the second one has asked. The third is narrower than both, but would find it there.', catches: ['Does not empty the tree'] },
    { name: 'Largest size, by chance', size: 60000, make: 'random', breaks: 'Comparing all pairs: 1.8 billion of them, and each has up to three measures to look at.', catches: ['compare-with-all-before', 'Joins the halves after both are done'] },
    { name: 'Largest size, one long row', size: 60000, make: (r, n) => ({ shells: r.shuffle(range(1, n + 1)).map((i) => [i, i, i + 940000]) }), want: ({ shells }) => shells.length, breaks: 'Comparing all pairs, or going through the row lengths one by one. All 60,000 shells fit into one row.', catches: ['compare-with-all-before', 'Joins the halves after both are done'] },
    { name: 'Largest size, no two fit', size: 60000, make: (r, n) => ({ shells: r.shuffle(range(1, n + 1)).map((w, i) => [i + 1, w, n + 1 - w]) }), want: () => 1, breaks: 'Comparing all pairs. The wider one is always the lighter one, so every row has a single shell.', catches: ['compare-with-all-before', 'Looks at two measures only'] },
    { name: 'Largest size, many equal measures', size: 60000, make: (r, n) => ({ shells: r.list(n, () => [r.int(1, 90), r.int(1, 90), r.int(1, 90)]) }), breaks: 'Every slip with equal measures. Each length, width and weight occurs about 670 times here.', catches: ['compare-with-all-before', 'Lets equally long shells follow each other', 'Lets equally wide shells follow each other', 'Lets equally heavy shells follow each other'] },
    { name: 'Largest size, a row with many neighbours', size: 60000, make: (r, n) => ({ shells: r.shuffle(range(1, n + 1)).map((i) => [i, i + r.int(0, 300), i + r.int(0, 300)]) }), breaks: 'Taking the next one that fits. The shells grow slowly, so the rows are long and each has hundreds of neighbours that fit almost.', catches: ['compare-with-all-before', 'Always takes the next shell that fits'] },
  ],
  random(r, size) {
    const top = size ? 1000000 : r.pick([3, 5, 9])
    return { shells: r.list(size ?? r.int(1, 7), () => [r.int(1, top), r.int(1, top), r.int(1, top)]) }
  },
  worst: (n) => ({ shells: range(1, n + 1).map((i) => [i, i, i]) }),

  approaches: [
    {
      id: 'compare-with-all-before',
      name: 'Compare each shell with all before it',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Sorted by length, shell number k is compared with the k shells before it. For 60,000 shells that is 1.8 billion comparisons of up to three measures.',
      idea: [
        'Sort the shells by length. Whatever stands in a row before a shell is shorter, so it has been seen before.',
        'For each shell find the longest row that ends with it. Look at all earlier shells that are smaller in all three measures, take the best of their rows, and put the new shell behind it. If there is none, it begins a row of its own.',
      ],
      right: 'The shell before the last one in a longest row is smaller in all measures, so it is among those that are compared. Its own row cannot be longer than the number kept for it. So each number is as large as possible, and the largest of them is the answer.',
      use: 'Up to some thousand shells, and for any other rule about who may follow whom.',
      views: { shells: { type: 'grid', look: 'table', label: 'sorted by length, with the longest rows' } },
      *steps({ shells }) {
        const order = byLength(shells), best = order.map(() => null)
        yield { at: 'sort', say: 'Sort by length. Below each shell there is room for the longest row that ends with it.', vars: {}, shells: sheet(shells, order, [...best]) }
        for (let i = 0; i < order.length; i++) {
          const fits = range(0, i).filter((j) => smaller(shells[order[j]], shells[order[i]])), most = Math.max(0, ...fits.map((j) => best[j])), by = fits.find((j) => best[j] === most)
          best[i] = most + 1
          yield { at: [...(i ? ['compare'] : []), ...(fits.length ? ['longer'] : []), 'next'], say: fits.length ? `${name(order[i])}: ${words(fits.map((j) => name(order[j])))} ${fits.length === 1 ? 'is' : 'are'} smaller in everything. ${fits.length === 1 ? 'It ends' : 'The best of them ends'} a row of ${most}, so ${name(order[i])} ends one of ${best[i]}.` : `${name(order[i])}: ${i ? 'no shell before it is smaller in all three measures' : 'nothing stands before it'}, so it begins a row of 1.`, vars: { i }, shells: sheet(shells, order, [...best], { now: [i], pair: fits.filter((j) => j !== by), good: by === undefined ? [] : [by] }) }
        }
        const answer = Math.max(...best), last = best.indexOf(answer)
        yield { at: 'end', say: `The largest number is ${answer}.`, vars: {}, shells: sheet(shells, order, [...best], { good: [[3, last]] }) }
        return answer
      },
      code: {
        python: `
def longest_row(shells):
    shells = sorted(shells)                           #@ sort
    best = [1] * len(shells)                          #@ sort
    for i, (length, width, weight) in enumerate(shells):  #@ next
        for j in range(i):                            #@ compare
            a, b, c = shells[j]                       #@ compare
            if a < length and b < width and c < weight and best[j] >= best[i]:  #@ compare
                best[i] = best[j] + 1                 #@ longer
    return max(best)                                  #@ end
`,
        js: `
function longestRow(shells) {
  const sorted = [...shells].sort((a, b) => a[0] - b[0]);  //@ sort
  const best = new Array(shells.length).fill(1);      //@ sort
  for (let i = 0; i < sorted.length; i++) {           //@ next
    const [length, width, weight] = sorted[i];        //@ next
    for (let j = 0; j < i; j++) {                     //@ compare
      const s = sorted[j];                            //@ compare
      if (s[0] < length && s[1] < width && s[2] < weight && best[j] >= best[i]) {  //@ compare
        best[i] = best[j] + 1;                        //@ longer
      }
    }
  }
  let answer = 0;                                     //@ end
  for (const row of best) answer = Math.max(answer, row);  //@ end
  return answer;                                      //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int longestRow(int[][] shells) {
    int[][] sorted = shells.clone();                  //@ sort
    Arrays.sort(sorted, (a, b) -> a[0] - b[0]);       //@ sort
    int[] best = new int[sorted.length];              //@ sort
    int answer = 0;                                   //@ sort
    for (int i = 0; i < sorted.length; i++) {         //@ next
      int length = sorted[i][0], width = sorted[i][1], weight = sorted[i][2];  //@ next
      best[i] = 1;                                    //@ next
      for (int j = 0; j < i; j++) {                   //@ compare
        int[] s = sorted[j];                          //@ compare
        if (s[0] < length && s[1] < width && s[2] < weight && best[j] >= best[i]) {  //@ compare
          best[i] = best[j] + 1;                      //@ longer
        }
      }
      answer = Math.max(answer, best[i]);             //@ next
    }
    return answer;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int longestRow(vector<vector<int>> shells) {
  sort(shells.begin(), shells.end());                 //@ sort
  vector<int> best(shells.size(), 1);                 //@ sort
  for (int i = 0; i < (int)shells.size(); i++) {      //@ next
    int length = shells[i][0], width = shells[i][1], weight = shells[i][2];  //@ next
    for (int j = 0; j < i; j++) {                     //@ compare
      const auto& s = shells[j];                      //@ compare
      if (s[0] < length && s[1] < width && s[2] < weight && best[j] >= best[i]) {  //@ compare
        best[i] = best[j] + 1;                        //@ longer
      }
    }
  }
  return *max_element(best.begin(), best.end());      //@ end
}
`,
      },
    },
    {
      id: 'a-staircase-for-each-length',
      name: 'Keep a staircase for each row length',
      time: 'O(n log² n)', space: 'O(n)',
      cost: 'For each of the n shells a search by halving over at most n row lengths, and in each step a second one inside a staircase. Adding a shell is one place in a sorted list, which a tree finds in log n steps.',
      idea: [
        'Keep for each number L the shells that end a row of L. A new shell can end a row of L + 1 exactly if one of these is narrower and lighter.',
        'Most of them are never needed: a shell that is wider and heavier than another one of the same L is no help. What is left forms a staircase, with rising widths and falling weights. So only one shell has to be looked at, the widest one that is still narrower than the new one. It is the lightest of all narrower ones.',
        'Who ends a row of L ends one of L − 1 as well, if the first shell is left out. So the lengths at which a new shell finds somebody are 1, 2, 3 and so on without a gap, and the last of them is found by halving.',
      ],
      right: 'Among the shells of a staircase that are narrower than the new one the last is the lightest. If even this one is not lighter, none is. And a shell that was thrown out is beaten by one that stays: whatever could follow the first can follow the second, in a row of the same length.',
      use: 'For the number of shells alone it is the quicker one in practice. It fails as soon as each shell has a value of its own and the largest sum is asked, because then the lengths no longer come without a gap.',
      views: { shells: { type: 'grid', look: 'table', label: 'sorted by length, the widest first if equal' }, stairs: { type: 'map', label: 'row length → width/weight of its shells' } },
      *steps({ shells }) {
        const order = byLength(shells), best = order.map(() => null), stairs = []
        const draw = () => stairs.map((s, L) => [L + 1, s.map(([w, h]) => `${w}/${h}`).join('  ')])
        yield { at: 'sort', say: 'Sort by length, and of equally long shells take the wider one first. No row has a shell yet.', vars: {}, shells: sheet(shells, order, [...best]), stairs: { pairs: draw() } }
        for (let k = 0; k < order.length; k++) {
          const [, width, weight] = shells[order[k]], who = name(order[k])
          const asked = stairs.length > 0
          let L = 0
          while (L < stairs.length && stairs[L].some(([w, h]) => w < width && h < weight)) L++
          best[k] = L + 1
          const fresh = L === stairs.length
          if (fresh) stairs.push([])
          const beaten = stairs[L].some(([w, h]) => w <= width && h <= weight), out = beaten ? [] : stairs[L].filter(([w, h]) => w >= width && h >= weight)
          const by = L ? stairs[L - 1].filter(([w]) => w < width).at(-1) : null
          if (!beaten) stairs[L] = [...stairs[L].filter((s) => !out.includes(s)), [width, weight]].sort((a, b) => a[0] - b[0])
          const found = by ? `${by[0]}/${by[1]} at length ${L} is narrower and lighter` : asked ? 'nobody in the first staircase is narrower and lighter' : 'nobody is there yet'
          const then = fresh ? ` It opens length ${L + 1}.` : beaten ? ` Length ${L + 1} has one at least as good already.` : out.length ? ` At length ${L + 1} it replaces ${words(out.map((s) => s.join('/')))}.` : ` It joins length ${L + 1}.`
          yield { at: [...(asked ? ['search'] : []), ...(fresh ? ['open'] : []), ...(beaten ? ['beaten'] : ['put'])], say: `${who} is ${width}/${weight}: ${found}, so it ends a row of ${L + 1}.${then}`, vars: { width, weight }, shells: sheet(shells, order, [...best], { now: [k], gone: range(0, k) }), stairs: { pairs: draw(), tone: { [beaten ? 'pair' : 'good']: [L + 1], ...(L ? { now: [L] } : {}) } } }
        }
        yield { at: 'end', say: `There are ${stairs.length === 1 ? 'is one staircase' : `${stairs.length} staircases`}, so the longest row has ${shellsSaid(stairs.length)}.`, vars: {}, shells: sheet(shells, order, [...best]), stairs: { pairs: draw(), tone: { good: [stairs.length] } } }
        return stairs.length
      },
      code: {
        python: `
from bisect import bisect_left, bisect_right

def longest_row(shells):
    stairs = []                                       #@ sort
    for _, width, weight in sorted(shells, key=lambda s: (s[0], -s[1])):  #@ sort
        low, high = 0, len(stairs)
        while low < high:
            mid = (low + high) // 2                   #@ search
            widths, weights = stairs[mid]             #@ search
            k = bisect_left(widths, width)            #@ search
            if k and weights[k - 1] < weight:         #@ search
                low = mid + 1
            else:
                high = mid
        if low == len(stairs):
            stairs.append(([], []))                   #@ open
        widths, weights = stairs[low]
        k = bisect_right(widths, width)
        if k and weights[k - 1] <= weight:
            continue                                  #@ beaten
        start = end = bisect_left(widths, width)      #@ put
        while end < len(widths) and weights[end] >= weight:  #@ put
            end += 1
        widths[start:end] = [width]                   #@ put
        weights[start:end] = [weight]                 #@ put
    return len(stairs)                                #@ end
`,
        js: `
function firstFrom(widths, width) {
  let low = 0, high = widths.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (widths[mid] < width) low = mid + 1;
    else high = mid;
  }
  return low;
}

function longestRow(shells) {
  const stairs = [];                                  //@ sort
  const sorted = [...shells].sort((a, b) => a[0] - b[0] || b[1] - a[1]);  //@ sort
  for (const [, width, weight] of sorted) {
    let low = 0, high = stairs.length;
    while (low < high) {
      const mid = (low + high) >> 1;                  //@ search
      const k = firstFrom(stairs[mid].widths, width); //@ search
      if (k && stairs[mid].weights[k - 1] < weight) low = mid + 1;  //@ search
      else high = mid;
    }
    if (low === stairs.length) stairs.push({ widths: [], weights: [] });  //@ open
    const { widths, weights } = stairs[low];
    const k = firstFrom(widths, width + 1);
    if (k && weights[k - 1] <= weight) continue;      //@ beaten
    const start = firstFrom(widths, width);           //@ put
    let end = start;                                  //@ put
    while (end < widths.length && weights[end] >= weight) end++;  //@ put
    widths.splice(start, end - start, width);         //@ put
    weights.splice(start, end - start, weight);       //@ put
  }
  return stairs.length;                               //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int longestRow(int[][] shells) {
    List<TreeMap<Integer, Integer>> stairs = new ArrayList<>();  //@ sort
    int[][] sorted = shells.clone();                  //@ sort
    Arrays.sort(sorted, (a, b) -> a[0] != b[0] ? a[0] - b[0] : b[1] - a[1]);  //@ sort
    for (int[] shell : sorted) {
      int width = shell[1], weight = shell[2];
      int low = 0, high = stairs.size();
      while (low < high) {
        int mid = (low + high) / 2;                   //@ search
        var k = stairs.get(mid).lowerEntry(width);    //@ search
        if (k != null && k.getValue() < weight) low = mid + 1;  //@ search
        else high = mid;
      }
      if (low == stairs.size()) stairs.add(new TreeMap<>());  //@ open
      TreeMap<Integer, Integer> stair = stairs.get(low);
      var k = stair.floorEntry(width);
      if (k != null && k.getValue() <= weight) continue;  //@ beaten
      var next = stair.ceilingEntry(width);           //@ put
      while (next != null && next.getValue() >= weight) {  //@ put
        stair.remove(next.getKey());
        next = stair.ceilingEntry(width);
      }
      stair.put(width, weight);                       //@ put
    }
    return stairs.size();                             //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <iterator>
#include <map>
#include <vector>
using namespace std;

int longestRow(vector<vector<int>> shells) {
  vector<map<int, int>> stairs;                       //@ sort
  sort(shells.begin(), shells.end(), [](const auto& a, const auto& b) {  //@ sort
    return a[0] != b[0] ? a[0] < b[0] : a[1] > b[1];  //@ sort
  });
  for (const auto& shell : shells) {
    int width = shell[1], weight = shell[2];
    int low = 0, high = stairs.size();
    while (low < high) {
      int mid = (low + high) / 2;                     //@ search
      auto k = stairs[mid].lower_bound(width);        //@ search
      if (k != stairs[mid].begin() && prev(k)->second < weight) low = mid + 1;  //@ search
      else high = mid;
    }
    if (low == (int)stairs.size()) stairs.push_back({});  //@ open
    auto& stair = stairs[low];
    auto k = stair.upper_bound(width);
    if (k != stair.begin() && prev(k)->second <= weight) continue;  //@ beaten
    auto next = stair.lower_bound(width);             //@ put
    while (next != stair.end() && next->second >= weight) next = stair.erase(next);  //@ put
    stair[width] = weight;                            //@ put
  }
  return stairs.size();                               //@ end
}
`,
      },
    },
    {
      id: 'left-half-helps-right-half',
      name: 'Let the left half help the right half',
      time: 'O(n log² n)', space: 'O(n)',
      cost: 'The list is halved about log n = 16 times. On each level every shell is once put into the tree or asks it, and that takes up to 16 steps more. For 60,000 shells this is about 10 million steps, with plain arrays only.',
      idea: [
        'Sort by length and cut the list in the middle. For a shell on the left and one on the right the length is settled. Only width and weight still have to be compared.',
        'Go through both halves in the order of width. A shell from the left goes into a tree that knows for each weight the longest row ending at it or below. A shell from the right asks this tree for the longest row among all lighter ones. At this moment only narrower ones are in it.',
        'The order of the work decides. A row on the left must be finished before it helps somebody, and a shell on the right needs all help before others build on it. So first the left half, then across, and last the right half. Each half is treated in the same way.',
      ],
      right: 'Take the shell before the last one in a longest row. At exactly one cut the two are parted, the earlier one on the left. By then its number is final, because its whole half is done. It is narrower and lighter, so the later shell finds it in the tree. And the later one has not been used by anybody yet, since the right half is worked on afterwards.',
      use: 'When each thing depends on earlier ones in several measures. It still works if every shell has a value and the largest sum is asked, and it needs no lists into which one has to insert.',
      views: { shells: { type: 'grid', look: 'table', label: 'sorted by length, the widest first if equal' }, part: { type: 'row', label: 'this part, sorted by width' }, tree: { type: 'map', label: 'tree: weight → longest row ending there' } },
      *steps({ shells }) {
        const order = byLength(shells), n = order.length, best = order.map(() => 1), who = (k) => name(order[k]), measure = (k, m) => shells[order[k]][m], all = (tone = {}) => sheet(shells, order, [...best], tone)
        const outside = (low, high) => range(0, n).filter((k) => k < low || k >= high)
        const byWidth = range(0, n).sort((a, b) => measure(a, 1) - measure(b, 1) || a - b)
        yield { at: 'sort', say: 'Sort by length, and keep a second order by width. Each shell alone is a row of 1.', vars: {}, shells: all(), part: { cells: byWidth.map(who) }, tree: { pairs: [] } }
        function* halve(low, high, byWidth) {
          if (high - low === 1) return
          const mid = (low + high) >> 1, left = byWidth.filter((k) => k < mid), right = byWidth.filter((k) => k >= mid), small = high - low === 2
          const draw = (tone) => ({ cells: byWidth.map(who), tone: Object.fromEntries(Object.entries(tone).map(([t, list]) => [t, list.map((k) => byWidth.indexOf(k))])) })
          if (!small) yield { at: ['halve', ...(mid - low === 1 ? ['left'] : [])], say: `Cut ${words(range(low, high).map(who))} in the middle. ${mid - low === 1 ? `${who(low)} alone is finished at once.` : `First the left half with ${words(range(low, mid).map(who))} is finished.`}`, vars: { low, mid, high }, shells: all({ pair: range(low, mid), gone: outside(low, high) }), part: draw({ pair: left }), tree: { pairs: [] } }
          yield* halve(low, mid, left)
          const entered = []
          for (const i of right) {
            const fresh = left.slice(entered.length).filter((j) => measure(j, 1) < measure(i, 1))
            entered.push(...fresh)
            const lighter = entered.filter((j) => measure(j, 2) < measure(i, 2)), most = Math.max(0, ...lighter.map((j) => best[j])), by = lighter.find((j) => best[j] === most), was = best[i]
            best[i] = Math.max(best[i], most + 1)
            const pairs = new Map()
            for (const j of [...entered].sort((a, b) => measure(a, 2) - measure(b, 2))) pairs.set(measure(j, 2), Math.max(pairs.get(measure(j, 2)) ?? 0, best[j]))
            const into = fresh.length ? `${words(fresh.map(who))} ${fresh.length === 1 ? 'is' : 'are'} narrower and ${fresh.length === 1 ? 'goes' : 'go'} into the tree` : entered.length ? 'nobody new is narrower' : 'nobody from the left is narrower'
            const then = !entered.length ? '' : by === undefined ? ` No lighter one is in it, so ${who(i)} stays at ${best[i]}.` : ` The best lighter one is ${who(by)} with ${most}, so ${who(i)} ${best[i] > was ? `gets ${best[i]}` : `stays at ${best[i]}`}.`
            yield { at: [...(small ? ['halve', 'left'] : mid - low === 1 || i !== right[0] ? [] : ['left']), ...(fresh.length ? ['enter'] : []), 'ask', ...(small ? ['clear', 'right'] : [])], say: `${who(i)} from the right: ${into}.${then}`, vars: small ? { low, mid, high, i } : { i }, shells: all({ now: [i], pair: entered.filter((j) => j !== by), good: by === undefined ? [] : [by], gone: outside(low, high) }), part: draw({ pair: entered.filter((j) => j !== by), now: [i], good: by === undefined ? [] : [by] }), tree: { pairs, tone: by === undefined ? {} : { good: [measure(by, 2)] } } }
          }
          if (!small) yield { at: ['clear', ...(high - mid === 1 ? ['right'] : [])], say: `The left half has helped everybody it can, so the tree is emptied. ${high - mid === 1 ? `${who(mid)} alone is finished.` : `Now the right half with ${words(range(mid, high).map(who))} goes on by itself.`}`, vars: { low, mid, high }, shells: all({ pair: range(mid, high), gone: outside(mid, high) }), part: draw({ pair: right, gone: left }), tree: { pairs: [] } }
          yield* halve(mid, high, right)
        }
        yield* halve(0, n, byWidth)
        const answer = Math.max(...best)
        yield { at: 'end', say: `All numbers are final. The largest one is ${answer}.`, vars: {}, shells: all({ good: [[3, best.indexOf(answer)]] }), part: { cells: byWidth.map(who) }, tree: { pairs: [] } }
        return answer
      },
      code: {
        python: `
def longest_row(shells):
    shells = sorted(shells, key=lambda s: (s[0], -s[1]))  #@ sort
    weights = sorted({s[2] for s in shells})          #@ sort
    rank = {weight: r for r, weight in enumerate(weights, 1)}  #@ sort
    n, size = len(shells), len(weights) + 1           #@ sort
    width = [s[1] for s in shells]                    #@ sort
    weight = [rank[s[2]] for s in shells]             #@ sort
    best, tree = [1] * n, [0] * size                  #@ sort

    def halve(low, high, by_width):
        if high - low == 1:
            return
        mid = (low + high) // 2                       #@ halve
        left = [i for i in by_width if i < mid]       #@ halve
        right = [i for i in by_width if i >= mid]     #@ halve
        halve(low, mid, left)                         #@ left
        put = 0
        for i in right:
            while put < len(left) and width[left[put]] < width[i]:
                w, row = weight[left[put]], best[left[put]]  #@ enter
                while w < size and tree[w] < row:     #@ enter
                    tree[w] = row                     #@ enter
                    w += w & -w                       #@ enter
                put += 1                              #@ enter
            w, most = weight[i] - 1, 0                #@ ask
            while w:                                  #@ ask
                if tree[w] > most:
                    most = tree[w]
                w &= w - 1
            if most >= best[i]:                       #@ ask
                best[i] = most + 1
        for j in left[:put]:                          #@ clear
            w = weight[j]
            while w < size and tree[w]:
                tree[w] = 0
                w += w & -w
        halve(mid, high, right)                       #@ right

    halve(0, n, sorted(range(n), key=width.__getitem__))  #@ sort
    return max(best)                                  #@ end
`,
        js: `
function longestRow(shells) {
  const sorted = [...shells].sort((a, b) => a[0] - b[0] || b[1] - a[1]);  //@ sort
  const weights = [...new Set(shells.map((s) => s[2]))].sort((a, b) => a - b);  //@ sort
  const rank = new Map(weights.map((w, r) => [w, r + 1]));  //@ sort
  const n = sorted.length, size = weights.length + 1; //@ sort
  const width = sorted.map((s) => s[1]);              //@ sort
  const weight = sorted.map((s) => rank.get(s[2]));   //@ sort
  const best = new Array(n).fill(1), tree = new Array(size).fill(0);  //@ sort
  const halve = (low, high, byWidth) => {
    if (high - low === 1) return;
    const mid = (low + high) >> 1;                    //@ halve
    const left = byWidth.filter((i) => i < mid);      //@ halve
    const right = byWidth.filter((i) => i >= mid);    //@ halve
    halve(low, mid, left);                            //@ left
    let put = 0;
    for (const i of right) {
      while (put < left.length && width[left[put]] < width[i]) {
        const row = best[left[put]];                  //@ enter
        let w = weight[left[put++]];                  //@ enter
        for (; w < size && tree[w] < row; w += w & -w) tree[w] = row;  //@ enter
      }
      let most = 0;                                   //@ ask
      for (let w = weight[i] - 1; w > 0; w &= w - 1) {  //@ ask
        if (tree[w] > most) most = tree[w];
      }
      if (most >= best[i]) best[i] = most + 1;        //@ ask
    }
    for (let k = 0; k < put; k++) {                   //@ clear
      for (let w = weight[left[k]]; w < size && tree[w]; w += w & -w) tree[w] = 0;
    }
    halve(mid, high, right);                          //@ right
  };
  const order = sorted.map((_, i) => i).sort((a, b) => width[a] - width[b]);  //@ sort
  halve(0, n, order);                                 //@ sort
  let answer = 0;                                     //@ end
  for (const row of best) answer = Math.max(answer, row);  //@ end
  return answer;                                      //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] width, weight, best, tree;

  static void halve(int low, int high, int[] byWidth) {
    if (high - low == 1) return;
    int mid = (low + high) / 2, l = 0, r = 0;         //@ halve
    int[] left = new int[mid - low], right = new int[high - mid];  //@ halve
    for (int i : byWidth) {                           //@ halve
      if (i < mid) left[l++] = i;                     //@ halve
      else right[r++] = i;                            //@ halve
    }
    halve(low, mid, left);                            //@ left
    int put = 0;
    for (int i : right) {
      while (put < left.length && width[left[put]] < width[i]) {
        int row = best[left[put]], w = weight[left[put++]];  //@ enter
        for (; w < tree.length && tree[w] < row; w += w & -w) tree[w] = row;  //@ enter
      }
      int most = 0;                                   //@ ask
      for (int w = weight[i] - 1; w > 0; w &= w - 1) most = Math.max(most, tree[w]);  //@ ask
      best[i] = Math.max(best[i], most + 1);          //@ ask
    }
    for (int k = 0; k < put; k++) {                   //@ clear
      int w = weight[left[k]];
      for (; w < tree.length && tree[w] > 0; w += w & -w) tree[w] = 0;
    }
    halve(mid, high, right);                          //@ right
  }

  static int longestRow(int[][] shells) {
    int n = shells.length;                            //@ sort
    int[][] sorted = shells.clone();                  //@ sort
    Arrays.sort(sorted, (a, b) -> a[0] != b[0] ? a[0] - b[0] : b[1] - a[1]);  //@ sort
    int[] weights = Arrays.stream(shells).mapToInt(s -> s[2]).sorted().distinct()  //@ sort
        .toArray();                                   //@ sort
    width = new int[n];                               //@ sort
    weight = new int[n];                              //@ sort
    best = new int[n];                                //@ sort
    tree = new int[weights.length + 1];               //@ sort
    Integer[] order = new Integer[n];                 //@ sort
    for (int i = 0; i < n; i++) {                     //@ sort
      width[i] = sorted[i][1];                        //@ sort
      weight[i] = Arrays.binarySearch(weights, sorted[i][2]) + 1;  //@ sort
      best[i] = 1;                                    //@ sort
      order[i] = i;                                   //@ sort
    }
    Arrays.sort(order, (a, b) -> width[a] - width[b]);  //@ sort
    halve(0, n, Arrays.stream(order).mapToInt(i -> i).toArray());  //@ sort
    return Arrays.stream(best).max().getAsInt();      //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<int> width, weight, best, tree;

void halve(int low, int high, const vector<int>& byWidth) {
  if (high - low == 1) return;
  int mid = (low + high) / 2, size = tree.size();     //@ halve
  vector<int> left, right;                            //@ halve
  for (int i : byWidth) (i < mid ? left : right).push_back(i);  //@ halve
  halve(low, mid, left);                              //@ left
  int put = 0;
  for (int i : right) {
    while (put < (int)left.size() && width[left[put]] < width[i]) {
      int row = best[left[put]], w = weight[left[put++]];  //@ enter
      for (; w < size && tree[w] < row; w += w & -w) tree[w] = row;  //@ enter
    }
    int most = 0;                                     //@ ask
    for (int w = weight[i] - 1; w > 0; w &= w - 1) most = max(most, tree[w]);  //@ ask
    best[i] = max(best[i], most + 1);                 //@ ask
  }
  for (int k = 0; k < put; k++) {                     //@ clear
    for (int w = weight[left[k]]; w < size && tree[w]; w += w & -w) tree[w] = 0;
  }
  halve(mid, high, right);                            //@ right
}

int longestRow(vector<vector<int>> shells) {
  sort(shells.begin(), shells.end(), [](const auto& a, const auto& b) {  //@ sort
    return a[0] != b[0] ? a[0] < b[0] : a[1] > b[1];  //@ sort
  });
  vector<int> weights, order(shells.size());          //@ sort
  for (const auto& s : shells) weights.push_back(s[2]);  //@ sort
  sort(weights.begin(), weights.end());               //@ sort
  weights.erase(unique(weights.begin(), weights.end()), weights.end());  //@ sort
  width.clear(), weight.clear();                      //@ sort
  for (const auto& s : shells) {                      //@ sort
    width.push_back(s[1]);                            //@ sort
    auto place = lower_bound(weights.begin(), weights.end(), s[2]);  //@ sort
    weight.push_back(place - weights.begin() + 1);    //@ sort
  }
  best.assign(shells.size(), 1);                      //@ sort
  tree.assign(weights.size() + 1, 0);                 //@ sort
  iota(order.begin(), order.end(), 0);                //@ sort
  sort(order.begin(), order.end(), [](int a, int b) { return width[a] < width[b]; });  //@ sort
  halve(0, shells.size(), order);                     //@ sort
  return *max_element(best.begin(), best.end());      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Always takes the next shell that fits',
      js: `
function longestRow(shells) {
  const sorted = [...shells].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  let last = [0, 0, 0], count = 0;
  for (const shell of sorted) {
    if (shell.every((measure, m) => measure > last[m])) { last = shell; count++; }
  }
  return count;
}
`,
    },
    { name: 'Joins the halves after both are done', js: slip({ now: 'halve(low, mid, left); halve(mid, high, right);', later: '' }) },
    { name: 'Lets equally long shells follow each other', js: slip({ ties: 'a[1] - b[1]' }) },
    { name: 'Lets equally wide shells follow each other', js: slip({ narrower: '<=' }) },
    { name: 'Lets equally heavy shells follow each other', js: slip({ below: 'weight[i]' }) },
    { name: 'Does not empty the tree', js: slip({ clear: '' }) },
    { name: 'Counts all smaller shells', js: slip({ take: 'tree[w]++;', read: 'most += tree[w];', keep: 'best[i] + most' }) },
    { name: 'Looks at two measures only', js: slip({ below: 'weights.length' }) },
  ],
  mistakes: [
    { title: 'Joining at the end, as in merge sort', text: 'When pairs are only counted, the two halves may be finished first and joined afterwards. Here the right half builds on its own numbers, so each of them has to be final before it is used. Left half, across, right half is the only order that works.', wrong: 'Joins the halves after both are done', shows: { shells: [[2, 1, 2], [4, 3, 5], [5, 6, 6], [7, 7, 9]] } },
    { title: 'Forgetting who is equally long', text: 'After sorting nobody compares the lengths any more. Equally long shells would then follow each other. Put the wider one first: for those behind it, it is never narrower, and the width keeps them apart.', wrong: 'Lets equally long shells follow each other', shows: { shells: [[3, 2, 1], [3, 6, 4]] } },
    { title: 'Up to the own weight', text: 'The tree answers for all weights up to a place. Ask for the place before the own one, otherwise a shell of the same weight may come before.', wrong: 'Lets equally heavy shells follow each other', shows: { shells: [[1, 4, 6], [2, 5, 6]] } },
    { title: 'Old shells in the tree', text: 'At the next cut other shells are on the left. Whoever is still in the tree from the last one may be wider than the one that asks. Take out exactly those that were put in. Setting the whole tree to 0 at each cut would cost n² in all.', wrong: 'Does not empty the tree', shows: { shells: [[2, 5, 4], [3, 8, 1], [6, 2, 7]] } },
    { title: 'The first that fits', text: 'A shell that fits behind the last one can still be a bad choice, if it is very wide or heavy. Nobody fits behind it then. Only the best number for every shell is safe.', wrong: 'Always takes the next shell that fits', shows: { shells: [[1, 2, 1], [3, 8, 9], [4, 3, 2], [6, 5, 4]] } },
  ],
  questions: [
    { q: 'Why does sorting plus a search by halving not work here?', a: 'With two measures one number for each row length is enough: the smallest end. With three, two ends of rows of the same length can each be better in one measure, 4 wide and 9 heavy against 6 wide and 5 heavy. Neither can be thrown out, and that is why each length needs a whole staircase.' },
    { q: 'What if each shell has a value and I want the largest sum?', a: 'The halving way stays the same, only add the value of the shell instead of 1. The tree then keeps the largest sum for each weight. The staircases do not work any more, because a row with a large sum no longer contains one with every smaller sum.' },
    { q: 'And with four measures?', a: 'Halve once more inside the joining step, now by width, and mark who came from the left in the first cut. Each further measure costs one more factor of log n. From five or so on, comparing all pairs with one bit for each shell is usually quicker.' },
    { q: 'How do I get the shells of the row and not only their number?', a: 'Keep in the tree the number of the shell together with its row length. Each shell then remembers whom it follows. At the end go back from the best one, from shell to shell.' },
    { q: 'Could the shells be turned, so that width and length change places?', a: 'Not in this question, a shell has its front. For plain boxes you would first sort the sides of each box, since a box fits into another exactly if its sorted sides do.' },
  ],
  related: ['longest-row-of-nested-cards', 'smaller-in-three-ways', 'longest-increasing-subsequence', 'different-values-in-a-range'],
}
