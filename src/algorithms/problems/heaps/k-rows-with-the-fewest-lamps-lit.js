const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const many = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`
const litIn = (chain) => (chain.includes('0') ? chain.indexOf('0') : chain.length)
const chainOf = (lit, lamps) => '1'.repeat(lit) + '0'.repeat(lamps - lit)
const grid = (chains, tone = {}) => ({ rows: chains.map((chain) => [...chain]), left: range(0, chains.length), top: range(0, chains[0].length), tone })
const inRow = (r, a, b) => range(a, b).map((c) => [r, c])
const lamps = { type: 'grid', label: 'lamps: 1 = lit, 0 = dark' }
// Largest number on top
function sink(heap, i = 0) {
  for (;;) {
    let first = i
    for (const kid of [2 * i + 1, 2 * i + 2]) if (kid < heap.length && heap[kid] > heap[first]) first = kid
    if (first === i) return i
    ;[heap[i], heap[first]] = [heap[first], heap[i]]
    i = first
  }
}
function rise(heap) {
  let i = heap.length - 1
  for (let up = (i - 1) >> 1; i > 0 && heap[up] < heap[i]; i = up, up = (i - 1) >> 1) [heap[i], heap[up]] = [heap[up], heap[i]]
  return i
}
// The wrong answers halve each chain and sort, with one place changed
const sorted = ({ low = '0', high = 'chain.length', order = '(a, b) => lit[a] - lit[b] || a - b', out = 'rows.slice(0, k)' }) => `
function weakestChains(chains, k) {
  const lit = chains.map((chain) => {
    let low = ${low}, high = ${high};
    while (low < high) {
      const mid = (low + high) >> 1;
      if (chain[mid] === "1") low = mid + 1;
      else high = mid;
    }
    return low;
  });
  const rows = chains.map((_, row) => row).sort(${order});
  return ${out};
}
`

export default {
  rank: 11013,
  title: 'K rows with the fewest lamps lit',
  also: ['k weakest rows in a matrix', 'rows with the fewest ones', 'sort rows by number of ones', 'count ones in sorted rows'],
  level: 'easy',
  sections: ['binary-search', 'matrices'],
  parts: { heaps: 'top-k' },
  tags: ['heap', 'binary search', 'sorting', 'matrix'],
  topics: ['heaps', 'searching'],
  about: 'Chains of lamps hang over a garden, and each is lit from the left as far as its battery reaches. Find the k chains that need a new one first.',

  task: [
    'Over the tables of a garden café hang chains of lamps, all with the same number of lamps. Each has its battery on the left. When it gets weak, the lamps go dark from the right end on. So in every chain all lit lamps (`1`) come first and then all dark ones (`0`).',
    'There are `k` new batteries. Return the numbers of the `k` chains with the fewest lit lamps, the weakest one first. Of two chains with equally many, the upper one comes first. The chains are numbered from top to bottom, **beginning with 0**.',
  ],
  call: {
    name: 'weakestChains',
    takes: {
      chains: { type: 'string[]', label: 'Chains, 1 is lit and 0 is dark', least: 1, upTo: 1000, most: 6 },
      k: { type: 'int', label: 'New batteries', min: 1, max: 1000, most: 6 },
    },
    gives: 'int[]',
    valid({ chains, k }) {
      if (!chains[0].length || chains.some((chain) => chain.length !== chains[0].length)) return 'Chains: all need the same number of lamps, at least one.'
      if (chains[0].length > 1000) return 'Chains: at most 1,000 lamps each.'
      if (chains.some((chain) => /[^01]/.test(chain))) return 'Chains: use 1 for a lit lamp and 0 for a dark one.'
      if (chains.some((chain) => chain.includes('01'))) return 'Chains: in each one all lit lamps (1) have to come before the dark ones (0).'
      if (k > chains.length) return `There are only ${chains.length} chains.`
    },
  },
  examples: [
    { in: { chains: ['111000', '100000', '111111', '100000', '111100'], k: 3 }, out: [1, 3, 0], why: 'Chains 1 and 3 have one lit lamp each, and chain 1 hangs higher. After them comes chain 0 with three.' },
    { in: { chains: ['110', '000', '111'], k: 2 }, out: [1, 0], why: 'Chain 1 is completely dark, so it is the weakest. Chain 0 has two lit lamps.' },
    { in: { chains: ['11', '11', '10'], k: 2 }, out: [2, 0], why: 'Chain 2 has the fewest. Chains 0 and 1 are equal, so the upper one is next.' },
  ],
  limits: [
    { is: '1 to 1,000 chains with 1 to 1,000 lamps each', so: 'Counting every lamp is a million looks. That is quick enough, but about 10,000 are all you need.' },
    { is: '`k` from 1 to the number of chains', so: 'With a small k most chains do not have to be put in order.' },
  ],
  hints: [
    'What is the order between two chains? Write it down as a pair: first the number of lit lamps, then the number of the chain.',
    'All lit lamps come before the dark ones. If you look at the lamp in the middle and it is lit, what do you know about the ones to its left?',
    'You only ever need the k weakest chains so far. Which one of them has to go when a weaker one comes?',
  ],
  asks: {
    views: { lamps, need: { type: 'row', label: 'chains that get a battery', index: false } },
    *steps({ chains }) {
      yield { say: 'Five chains, numbered from 0. The battery is on the left, so the dark lamps are on the right.', lamps: grid(chains), need: { cells: [] } }
      yield { say: 'Chains 1 and 3 have only one lit lamp each. They are equally weak, and the upper one is named first.', lamps: grid(chains, { good: [[1, 0], [3, 0]] }), need: { cells: [1, 3] } }
      yield { say: 'The third battery goes to chain 0 with three lit lamps. Chain 4 has four, and chain 2 is completely lit.', lamps: grid(chains, { good: inRow(0, 0, 3), pair: [...inRow(2, 0, 6), ...inRow(4, 0, 4)] }), need: { cells: [1, 3, 0], tone: { now: [2] } } }
      yield { say: 'The answer names the chains, not the numbers of lamps, and the weakest stands first: 1, 3, 0.', lamps: grid(chains, { good: [[1, 0], [3, 0], ...inRow(0, 0, 3)] }), need: { cells: [1, 3, 0], tone: { good: [0, 1, 2] } } }
    },
  },
  hidden: [
    { name: 'One dark lamp', in: { chains: ['0'], k: 1 }, breaks: 'Counting the chains from 1. The only one has the number 0.' },
    { name: 'One chain, all lit', in: { chains: ['1111'], k: 1 }, breaks: 'Searching for the first dark lamp in a chain that has none, or returning how many are lit.', catches: ['Returns the numbers of lamps'] },
    { name: 'Dark beside one lit lamp', in: { chains: ['100', '000', '100'], k: 2 }, breaks: 'A search that begins behind the first lamp. Then a dark chain counts as if one lamp were lit.', catches: ['Never looks at the first lamp'] },
    { name: 'All lit beside one dark lamp', in: { chains: ['1111', '1110', '1111'], k: 2 }, breaks: 'A search that leaves out the last lamp. Then all three chains seem to be equal.', catches: ['Never looks at the last lamp'] },
    { name: 'All equally weak', in: { chains: ['10', '10', '10', '10'], k: 3 }, breaks: 'Taking the lower one of two equal chains. The order is from top to bottom.', catches: ['Puts the lower one of equal chains first', 'Returns the numbers of lamps'] },
    { name: 'Every chain, weakest at the bottom', in: { chains: ['1110', '1100', '1000', '0000'], k: 4 }, breaks: 'Returning the numbers in rising order. The weakest chain hangs at the bottom here, so 3 is first.', catches: ['Returns the chains from top to bottom', 'Puts the strongest first'] },
    { name: 'The weakest comes last', in: { chains: ['111', '110', '100'], k: 1 }, breaks: 'Stopping as soon as k chains are found. Every chain has to be looked at, also the last one.', catches: ['Looks only at the first k chains', 'Puts the strongest first'] },
    { name: 'Ten lamps and two', in: { chains: ['111111111100', '110000000000', '111000000000'], k: 2 }, breaks: 'Comparing numbers as text. Then 10 comes before 2.', catches: ['Sorts the numbers as text'] },
    { name: 'Largest size, by chance', size: 1000, make: 'random', breaks: 'A wrong order among equal chains. With 1,000 chains there are always some of them.', catches: ['Puts the lower one of equal chains first', 'Puts the strongest first', 'Sorts the numbers as text', 'Returns the chains from top to bottom'] },
    { name: 'Largest size, everything lit', size: 1000, make: (r, n) => ({ chains: Array(n).fill('1'.repeat(n)), k: n }), want: ({ chains }) => range(0, chains.length), breaks: 'Searching for a dark lamp behind the end. No chain has one, and all are equally strong.', catches: ['Puts the lower one of equal chains first', 'Returns the numbers of lamps'] },
    { name: 'Largest size, weaker and weaker', size: 1000, make: 'worst', breaks: 'Throwing the wrong chain out. Each one is weaker than all above it, so every one has to come in.', catches: ['Looks only at the first k chains', 'Puts the strongest first', 'Returns the chains from top to bottom'] },
    { name: 'Largest size, three batteries', size: 1000, make: (r, n) => ({ chains: r.list(n, () => chainOf(r.int(0, n), n)), k: 3 }), breaks: 'Mistakes at the edges: a completely dark chain or one with a single lamp can be among the three.', catches: ['Puts the strongest first', 'Sorts the numbers as text'] },
  ],
  random(r, n) {
    const rows = n ?? r.int(1, 6), width = n ?? r.int(1, 6)
    return { chains: r.list(rows, () => chainOf(r.int(0, width), width)), k: n ? Math.max(1, n >> 1) : r.int(1, rows) }
  },
  worst: (n) => ({ chains: range(0, n).map((r) => chainOf(n - r, n)), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'count-and-sort',
      name: 'Count every lamp, then sort',
      time: 'O(r·c + r log r)', space: 'O(r)', growth: false,
      cost: 'With r chains of c lamps every lamp is looked at, a million of them at most. Sorting 1,000 chains afterwards is only some 10,000 comparisons.',
      idea: [
        'Count the lit lamps of each chain. Then sort the numbers of the chains: fewer lamps first, and with equally many the smaller number first.',
        'The first `k` of them are the answer, already in the right order.',
      ],
      right: 'The comparison is exactly the order the task asks for, and it never leaves two chains equal, since their numbers differ. So there is only one way to sort them, and its first k entries are the k weakest.',
      use: 'When the lit lamps may be anywhere in the chain, for instance with single broken ones. Then nobody can know their number without looking at each.',
      views: { lamps, order: { type: 'row', label: 'lit·chain', index: false } },
      *steps({ chains, k }) {
        const lit = chains.map(litIn), seen = []
        const cells = (rows) => rows.map((r) => `${lit[r]}·${r}`)
        for (let r = 0; r < chains.length; r++) {
          seen.push(r)
          yield { at: 'count', say: `Chain ${r}: all ${many(chains[r].length, 'lamp')} looked at, ${lit[r] ? `${lit[r]} of them lit` : 'none of them lit'}.`, vars: {}, lamps: grid(chains, { now: inRow(r, 0, lit[r]), pair: inRow(r, lit[r], chains[r].length) }), order: { cells: cells(seen), tone: { now: [r] } } }
        }
        const rows = [...seen].sort((a, b) => lit[a] - lit[b] || a - b)
        yield { at: 'sort', say: 'Sort by the number of lit lamps. Where it is equal, the smaller number of the chain goes first.', vars: {}, lamps: grid(chains), order: { cells: cells(rows) } }
        yield { at: 'cut', say: `Take the first ${k === 1 ? 'one' : k} and write down the numbers of the chains.`, vars: {}, lamps: grid(chains, { good: rows.slice(0, k).flatMap((r) => inRow(r, 0, chains[r].length)) }), order: { cells: cells(rows), tone: { good: range(0, k), gone: range(k, rows.length) } } }
        return rows.slice(0, k)
      },
      code: {
        python: `
def weakest_chains(chains, k):
    lit = [chain.count("1") for chain in chains]         #@ count
    rows = list(range(len(chains)))
    rows.sort(key=lambda row: (lit[row], row))           #@ sort
    return rows[:k]                                      #@ cut
`,
        js: `
function weakestChains(chains, k) {
  const lit = chains.map((chain) => {
    let count = 0;                                       //@ count
    for (const lamp of chain) if (lamp === "1") count++;   //@ count
    return count;                                        //@ count
  });
  const rows = chains.map((_, row) => row);
  rows.sort((a, b) => lit[a] - lit[b] || a - b);         //@ sort
  return rows.slice(0, k);                               //@ cut
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] weakestChains(String[] chains, int k) {
    int[] lit = new int[chains.length];
    List<Integer> rows = new ArrayList<>();
    for (int row = 0; row < chains.length; row++) {
      for (int i = 0; i < chains[row].length(); i++) {   //@ count
        if (chains[row].charAt(i) == '1') lit[row]++;    //@ count
      }
      rows.add(row);
    }
    rows.sort((a, b) -> lit[a] != lit[b] ? lit[a] - lit[b] : a - b);   //@ sort
    return rows.stream().limit(k).mapToInt(row -> row).toArray();   //@ cut
  }
}
`,
        cpp: `
#include <algorithm>
#include <string>
#include <utility>
#include <vector>
using namespace std;

vector<int> weakestChains(const vector<string>& chains, int k) {
  vector<pair<int, int>> rows;
  for (int row = 0; row < (int)chains.size(); row++) {
    int lit = count(chains[row].begin(), chains[row].end(), '1');   //@ count
    rows.push_back({lit, row});                          //@ count
  }
  sort(rows.begin(), rows.end());                        //@ sort
  vector<int> weakest;                                   //@ cut
  for (int i = 0; i < k; i++) weakest.push_back(rows[i].second);   //@ cut
  return weakest;                                        //@ cut
}
`,
      },
    },
    {
      id: 'lamp-by-lamp-to-the-right',
      name: 'All chains at once, from left to right',
      time: 'O(r·c)', space: 'O(r)', growth: false,
      cost: 'Column after column, each with r lamps, until k chains are found. If weak chains are there it ends early. If nearly all lamps are lit, it sees almost every one.',
      idea: [
        'Go through the columns from left to right. The first column with a dark lamp belongs to the weakest chain.',
        'In each column walk from top to bottom. A chain that is dark here and not on the list yet goes to the end of the list. Stop as soon as `k` are on it.',
        'Behind the last lamp every chain counts as dark. So the ones that are completely lit get their turn too.',
      ],
      right: 'A chain with m lit lamps is dark for the first time in column m, counted from 0. So chains come onto the list in the order of their lit lamps, and equal ones come in the same column, from top to bottom. That is the order of the task, without any sorting.',
      use: 'When k is small and some chains are nearly dark. And when you want the order without writing a comparison.',
      views: { lamps, list: { type: 'row', label: 'list of chains', index: false } },
      *steps({ chains, k }) {
        const width = chains[0].length, list = []
        const done = () => list.flatMap((r) => inRow(r, 0, width))
        for (let c = 0; list.length < k; c++) {
          const before = done(), fresh = []
          for (let r = 0; r < chains.length && list.length < k; r++) if (!list.includes(r) && (c === width || chains[r][c] === '0')) { list.push(r); fresh.push(r) }
          const names = fresh.length === 1 ? `Chain ${fresh[0]} is` : `Chains ${fresh.join(', ')} are`
          yield { at: ['column', ...(fresh.length ? ['dark'] : [])], say: c === width ? `Behind the last lamp: what is left is completely lit. ${fresh.length === 1 ? `Chain ${fresh[0]} goes` : `Chains ${fresh.join(', ')} go`} onto the list.` : fresh.length ? `Column ${c}: ${names.replace(/^C/, 'c')} dark here for the first time, so ${c === 0 ? 'no lamp is' : `${many(c, 'lamp')} ${c === 1 ? 'is' : 'are'}`} lit. Onto the list.` : `Column ${c}: ${list.length ? 'no other chain is' : 'no chain is'} dark here.`, vars: {}, lamps: grid(chains, { gone: before, ...(c < width ? { now: range(0, chains.length).filter((r) => !list.includes(r) || fresh.includes(r)).map((r) => [r, c]) } : {}), good: fresh.flatMap((r) => inRow(r, 0, Math.min(c, width))) }), list: { cells: [...list], tone: { now: range(list.length - fresh.length, list.length) } } }
        }
        yield { at: 'done', say: `${k === 1 ? 'One chain is' : `${k} chains are`} on the list, so nobody has to look further to the right.`, vars: {}, lamps: grid(chains, { good: done() }), list: { cells: [...list], tone: { good: range(0, k) } } }
        return list
      },
      code: {
        python: `
def weakest_chains(chains, k):
    width = len(chains[0])
    weakest, listed = [], [False] * len(chains)
    column = 0
    while len(weakest) < k:
        for row in range(len(chains)):                   #@ column
            if listed[row] or len(weakest) == k:         #@ column
                continue
            if column == width or chains[row][column] == "0":   #@ column
                weakest.append(row)                      #@ dark
                listed[row] = True                       #@ dark
        column += 1
    return weakest                                       #@ done
`,
        js: `
function weakestChains(chains, k) {
  const width = chains[0].length, weakest = [];
  const listed = Array(chains.length).fill(false);
  for (let column = 0; weakest.length < k; column++) {
    for (let row = 0; row < chains.length; row++) {      //@ column
      if (listed[row] || weakest.length === k) continue;   //@ column
      if (column === width || chains[row][column] === "0") {   //@ column
        weakest.push(row);                               //@ dark
        listed[row] = true;                              //@ dark
      }
    }
  }
  return weakest;                                        //@ done
}
`,
        java: `
class Solution {
  static int[] weakestChains(String[] chains, int k) {
    int width = chains[0].length(), count = 0;
    int[] weakest = new int[k];
    boolean[] listed = new boolean[chains.length];
    for (int column = 0; count < k; column++) {
      for (int row = 0; row < chains.length; row++) {    //@ column
        if (listed[row] || count == k) continue;         //@ column
        if (column == width || chains[row].charAt(column) == '0') {   //@ column
          weakest[count++] = row;                        //@ dark
          listed[row] = true;                            //@ dark
        }
      }
    }
    return weakest;                                      //@ done
  }
}
`,
        cpp: `
#include <string>
#include <vector>
using namespace std;

vector<int> weakestChains(const vector<string>& chains, int k) {
  size_t width = chains[0].size();
  vector<int> weakest;
  vector<char> listed(chains.size(), 0);
  for (size_t column = 0; (int)weakest.size() < k; column++) {
    for (size_t row = 0; row < chains.size(); row++) {   //@ column
      if (listed[row] || (int)weakest.size() == k) continue;   //@ column
      if (column == width || chains[row][column] == '0') {   //@ column
        weakest.push_back(row);                          //@ dark
        listed[row] = 1;                                 //@ dark
      }
    }
  }
  return weakest;                                        //@ done
}
`,
      },
    },
    {
      id: 'halve-and-keep-k',
      name: 'Halve each chain, and keep k in a heap',
      time: 'O(r log c + r log k)', space: 'O(k)', growth: false,
      cost: 'In a chain of 1,000 lamps ten looks are enough, so 1,000 chains take 10,000 looks. Each chain then needs at most log k steps in the heap.',
      idea: [
        'Look at the lamp in the middle of a chain. If it is lit, all to its left are lit too, so go on in the right half. If it is dark, go on in the left half. In the end you know where the dark part begins, and that is the number of lit lamps.',
        'Make one number out of both parts of the order: `lit · r + row`, where r is the number of chains. The row is always smaller than r, so it decides only when the lit lamps are equal.',
        'Keep the `k` smallest of these numbers in a heap with the **largest** on top. A new one that is smaller than the top takes its place. At the end sort the k numbers, and the remainder of a division by r gives back the row.',
      ],
      right: 'At every moment all lamps before `low` are lit, and all from `high` on are dark. When both meet, `low` lamps are lit. In the heap are always the k weakest chains so far: whoever is thrown out has k weaker ones beside it and cannot come back.',
      use: 'When the chains are long or come one after another. Only k numbers have to be kept.',
      views: { lamps, heap: { type: 'heap', label: 'lit·chain, the strongest on top' } },
      *steps({ chains, k }) {
        const r = chains.length, heap = [], name = (key) => `${Math.floor(key / r)}·${key % r}`
        const show = (tone = {}) => ({ cells: heap.map(name), tone })
        for (let row = 0; row < r; row++) {
          const chain = chains[row], looked = []
          let low = 0, high = chain.length
          while (low < high) { const mid = (low + high) >> 1; looked.push(mid); if (chain[mid] === '1') low = mid + 1; else high = mid }
          yield { at: 'halve', say: `Chain ${row}: ${looked.length === 1 ? `a look at lamp ${looked[0]}` : `looks at the lamps ${looked.join(', ')}`}. ${low ? `${many(low, 'lamp')} ${low === 1 ? 'is' : 'are'} lit` : 'No lamp is lit'}.`, vars: { row, lit: low }, lamps: grid(chains, { now: looked.map((c) => [row, c]), good: inRow(row, 0, low).filter(([, c]) => !looked.includes(c)) }), heap: show() }
          const key = low * r + row, full = heap.length === k, top = heap[0], out = full && key > top
          let at = -1
          if (!full) { heap.push(key); at = rise(heap) } else if (!out) { heap[0] = key; at = sink(heap) }
          yield { at: full ? (out ? 'compare' : ['compare', 'swap']) : 'add', say: !full ? `The heap has room for ${k}, so ${name(key)} goes in.${heap.length === k ? ` Now it is full, with ${name(heap[0])} on top.` : ''}` : out ? `${name(key)} is ${Math.floor(top / r) === low ? 'as weak as the top but hangs lower' : `stronger than ${name(top)} on top`}. It stays out.` : `${name(key)} is weaker than ${name(top)} on top and takes its place. Now ${name(heap[0])} is the strongest of the ${k}.`, vars: { row, lit: low }, lamps: grid(chains, { pair: inRow(row, 0, chain.length) }), heap: show(at < 0 ? { pair: [0] } : { now: [at] }) }
        }
        const keys = [...heap].sort((a, b) => a - b)
        yield { at: 'sort', say: `Sort what is in the heap: ${keys.map(name).join(', ')}. The part behind the dot is the number of the chain.`, vars: {}, lamps: grid(chains, { good: keys.flatMap((key) => inRow(key % r, 0, chains[0].length)) }), heap: show({ good: range(0, k) }) }
        return keys.map((key) => key % r)
      },
      code: {
        python: `
from heapq import heappush, heapreplace

def weakest_chains(chains, k):
    r, heap = len(chains), []
    for row in range(r):
        low, high = 0, len(chains[row])                  #@ halve
        while low < high:                                #@ halve
            mid = (low + high) // 2                      #@ halve
            if chains[row][mid] == "1":                  #@ halve
                low = mid + 1                            #@ halve
            else:
                high = mid                               #@ halve
        key = low * r + row
        if len(heap) < k:
            heappush(heap, -key)                         #@ add
        elif key < -heap[0]:                             #@ compare
            heapreplace(heap, -key)                      #@ swap
    return [key % r for key in sorted(-x for x in heap)]   #@ sort
`,
        js: `
function weakestChains(chains, k) {
  const r = chains.length, heap = [];
  for (let row = 0; row < r; row++) {
    let low = 0, high = chains[row].length;              //@ halve
    while (low < high) {                                 //@ halve
      const mid = (low + high) >> 1;                     //@ halve
      if (chains[row][mid] === "1") low = mid + 1;       //@ halve
      else high = mid;                                   //@ halve
    }
    const key = low * r + row;
    if (heap.length < k) add(heap, key);                 //@ add
    else if (key < heap[0]) replaceTop(heap, key);       //@ compare swap
  }
  return heap.sort((a, b) => a - b).map((key) => key % r);   //@ sort
}

function add(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[(i - 1) >> 1] < x) {
    heap[i] = heap[(i - 1) >> 1];
    i = (i - 1) >> 1;
  }
  heap[i] = x;
}

function replaceTop(heap, x) {
  let i = 0;
  while (2 * i + 1 < heap.length) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] > heap[child]) child++;
    if (heap[child] <= x) break;
    heap[i] = heap[child];
    i = child;
  }
  heap[i] = x;
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] weakestChains(String[] chains, int k) {
    int r = chains.length;
    PriorityQueue<Integer> heap = new PriorityQueue<>(Comparator.reverseOrder());
    for (int row = 0; row < r; row++) {
      int low = 0, high = chains[row].length();          //@ halve
      while (low < high) {                               //@ halve
        int mid = (low + high) / 2;                      //@ halve
        if (chains[row].charAt(mid) == '1') low = mid + 1;   //@ halve
        else high = mid;                                 //@ halve
      }
      int key = low * r + row;
      if (heap.size() < k) {
        heap.add(key);                                   //@ add
      } else if (key < heap.peek()) {                    //@ compare
        heap.poll();                                     //@ swap
        heap.add(key);                                   //@ swap
      }
    }
    return heap.stream().sorted().mapToInt(key -> key % r).toArray();   //@ sort
  }
}
`,
        cpp: `
#include <algorithm>
#include <queue>
#include <string>
#include <vector>
using namespace std;

vector<int> weakestChains(const vector<string>& chains, int k) {
  int r = chains.size();
  priority_queue<int> heap;
  for (int row = 0; row < r; row++) {
    int low = 0, high = chains[row].size();              //@ halve
    while (low < high) {                                 //@ halve
      int mid = (low + high) / 2;                        //@ halve
      if (chains[row][mid] == '1') low = mid + 1;        //@ halve
      else high = mid;                                   //@ halve
    }
    int key = low * r + row;
    if ((int)heap.size() < k) {
      heap.push(key);                                    //@ add
    } else if (key < heap.top()) {                       //@ compare
      heap.pop();                                        //@ swap
      heap.push(key);                                    //@ swap
    }
  }
  vector<int> weakest;                                   //@ sort
  for (; !heap.empty(); heap.pop()) weakest.push_back(heap.top() % r);   //@ sort
  reverse(weakest.begin(), weakest.end());               //@ sort
  return weakest;                                        //@ sort
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Returns the chains from top to bottom', js: sorted({ out: 'rows.slice(0, k).sort((a, b) => a - b)' }) },
    { name: 'Puts the lower one of equal chains first', js: sorted({ order: '(a, b) => lit[a] - lit[b] || b - a' }) },
    { name: 'Puts the strongest first', js: sorted({ order: '(a, b) => lit[b] - lit[a] || a - b' }) },
    { name: 'Returns the numbers of lamps', js: sorted({ out: 'rows.slice(0, k).map((row) => lit[row])' }) },
    { name: 'Looks only at the first k chains', js: sorted({ out: 'rows.filter((row) => row < k)' }) },
    { name: 'Never looks at the first lamp', js: sorted({ low: '1' }) },
    { name: 'Never looks at the last lamp', js: sorted({ high: 'chain.length - 1' }) },
    {
      name: 'Sorts the numbers as text',
      js: `
function weakestChains(chains, k) {
  const pairs = chains.map((chain, row) => [chain.split("1").length - 1, row]);
  return pairs.sort().slice(0, k).map(([, row]) => row);
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the second half of the order', text: 'Two chains with equally many lit lamps are common. The upper one goes first, so the number of the chain belongs into the comparison, or into the key.', wrong: 'Puts the lower one of equal chains first', shows: { chains: ['10', '10', '10', '10'], k: 3 } },
    { title: 'Halving between the wrong borders', text: 'The number of lit lamps can be anything from 0 to the full length. So the search runs from 0 to the length, not to the last lamp.', wrong: 'Never looks at the last lamp', shows: { chains: ['1111', '1110', '1111'], k: 2 } },
    { title: 'Giving back the chains in order of their numbers', text: 'The answer begins with the weakest chain. Sorting the chosen numbers once more destroys that.', wrong: 'Returns the chains from top to bottom', shows: { chains: ['1110', '1100', '1000', '0000'], k: 4 } },
    { title: 'Sorting pairs without a comparison', text: 'In JavaScript `sort()` turns pairs into text, and then 10 lamps are fewer than 2. Write the comparison, or use one number as the key.', wrong: 'Sorts the numbers as text', shows: { chains: ['111111111100', '110000000000', '111000000000'], k: 2 } },
  ],
  questions: [
    { q: 'Why is the strongest chain on top, when I look for the weakest?', a: 'The heap holds the k weakest so far, and only the strongest of them is in danger of being replaced. It has to be found at once, and the top is the only place a heap shows at once.' },
    { q: 'Does the key really keep the right order?', a: 'Yes. One more lit lamp adds r to it, and the row adds at most r - 1. So a chain with fewer lit lamps always has the smaller key, whatever its row is. With 1,000 chains the largest key is about a million, far from any limit.' },
    { q: 'Is the heap worth it for 1,000 chains?', a: 'Hardly. Most of the time goes into reading the lamps, and there halving helps a lot. The heap pays when there are very many chains and only a few batteries.' },
  ],
  related: ['row-with-the-most-ones', 'k-largest-values-in-their-old-order', 'k-points-closest-to-the-origin', 'k-most-frequent-values'],
}
