const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (list) => list.reduce((a, b) => a + b, 0)
const said = (list) => (list.length < 2 ? `${list[0]}` : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
// The camps in walking order: everything behind a camp stands right after it
function route(before) {
  const n = before.length, kids = before.map(() => []), size = Array(n).fill(1), at = []
  before.forEach((p, i) => kids[p]?.push(i))
  for (let i = n - 1; i > 0; i--) size[before[i]] += size[i]
  const go = (v) => { at.push(v); kids[v].forEach(go) }
  go(0)
  return { kids, size, at }
}
const picture = (before, finds, cost) => { const { kids } = route(before), cells = range(0, before.length), both = finds.map((f, i) => `${f}/${cost[i]}`); return (tone = {}, notes = both) => ({ cells, kids, root: 0, notes: notes.map(String), tone }) }
// The best surplus for each place of the walking order and each number of camps
function fill({ size, at }, worth, k) {
  const n = at.length, table = Array(n + 1)
  table[n] = [0, ...Array(k).fill(-Infinity)]
  for (let i = n - 1; i >= 0; i--) table[i] = [0, ...range(1, k + 1).map((j) => Math.max(table[i + 1][j - 1] + worth[at[i]], table[i + size[at[i]]][j]))]
  return table
}
function chosen({ size, at }, worth, k, table) {
  const list = []
  for (let i = 0, left = k; left > 0;) if (table[i][left] === table[i + 1][left - 1] + worth[at[i]]) { list.push(at[i]); i++; left-- } else i += size[at[i]]
  return list
}
const show = (x) => (x === -Infinity ? '' : Math.abs(x) < 1e6 ? x : `${Math.round(x / 1e6)}M`)
const TREE = { type: 'tree', label: 'below each camp: finds / cost' }
const PLUS = { type: 'tree', label: 'below: finds / cost, later the surplus' }
const camps = (r, n, on, most = 1000) => ({ before: range(0, n).map((i) => (i ? on(i) : -1)), finds: range(0, n).map(() => r.int(0, most)), cost: range(0, n).map(() => r.int(1, most)) })

export default {
  rank: 14027,
  title: 'Best average of a connected part',
  also: ['maximum ratio subtree of k nodes', 'fractional programming on a tree', 'tree knapsack with binary search'],
  level: 'very hard',
  sections: ['binary-search', 'dp-advanced'],
  parts: { 'tree-techniques': 'tree-dp' },
  tags: ['tree', 'binary search', 'dynamic programming', 'depth-first search'],
  topics: ['trees', 'dp-knapsack'],
  about: 'An expedition sets up exactly k camps, each supplied from the one before it. Which ones bring the most fossils for the money?',

  task: [
    'An expedition looks for fossils. Camp 0 is the base. Every other camp `i` gets its supplies from camp `before[i]`, which has a smaller number, and can only be set up if that one is set up too. For the base the list says -1.',
    'Setting up camp `i` costs `cost[i]` coins, and there one finds `finds[i]` fossils. The money is enough for exactly `k` camps, the base included.',
    'Choose the camps so that the expedition finds as many fossils as possible for its money: all finds together divided by all costs together. Return how many fossils that are for each 1,000 coins, rounded down to a whole number.',
  ],
  call: {
    name: 'bestYield',
    takes: {
      before: { type: 'int[]', label: 'Supplied from camp', min: -1, max: 998, least: 1, upTo: 1000, most: 8 },
      finds: { type: 'int[]', label: 'Fossils there', min: 0, max: 1000, least: 1, upTo: 1000, most: 8 },
      cost: { type: 'int[]', label: 'Cost of the camp', min: 1, max: 1000, least: 1, upTo: 1000, most: 8 },
      k: { type: 'int', label: 'Number of camps', min: 1, max: 500 },
    },
    gives: 'int',
    valid({ before, finds, cost, k }) {
      if (finds.length !== before.length || cost.length !== before.length) return 'All three rows need the same length, one entry for each camp.'
      if (before[0] !== -1) return 'Camp 0 is the base. Write -1 there.'
      const odd = before.findIndex((p, i) => i && (p < 0 || p >= i))
      if (odd >= 0) return `Camp ${odd} needs a camp before it with a smaller number.`
      return k > before.length ? `There are only ${before.length} camps to choose from.` : undefined
    },
  },
  examples: [
    { in: { before: [-1, 0, 0, 1, 1, 2, 3], finds: [5, 6, 2, 3, 2, 8, 3], cost: [4, 4, 9, 5, 4, 6, 2], k: 3 }, out: 1083, why: 'Camps 0, 1 and 4 bring 5 + 6 + 2 = 13 fossils for 4 + 4 + 4 = 12 coins. 13,000 divided by 12 is 1,083 and a bit. With camp 3 in place of 4 it would be 14 for 13, and that is less.' },
    { in: { before: [-1, 0, 1, 2], finds: [4, 0, 3, 9], cost: [5, 2, 8, 3], k: 2 }, out: 571, why: 'The camps lie in a row, so two camps can only be 0 and 1. They bring 4 fossils for 7 coins. The rich camp 3 is out of reach.' },
    { in: { before: [-1, 0, 0, 0], finds: [0, 6, 9, 7], cost: [3, 4, 8, 5], k: 2 }, out: 875, why: 'The base finds nothing, but it has to be there. With camp 1 it makes 6 for 7 coins, with camp 2 it is 9 for 11, and with camp 3 it is 7 for 8. The last one is the best.' },
  ],
  limits: [
    { is: '1 to 1,000 camps, `k` from 1 to 500', so: 'There can be more ways to choose than atoms in the world. A table with one place for each camp and each number has half a million places.' },
    { is: 'Finds from 0 to 1,000, costs from 1 to 1,000', so: 'So the result lies between 0 and 1,000,000. Halving this range 20 times leaves one number.' },
  ],
  hints: [
    'Turn the question around. Somebody claims that 750 fossils for 1,000 coins are possible. How can you check that without dividing?',
    'For a claimed number every camp has a surplus: what it brings more or less than the claim demands for its cost. What must the sum of the surpluses of the k camps be?',
    'Now it is a question about a sum in a tree: k camps that hang together with the base. Write the camps in walking order. If you take a camp, go on with the next one. If you leave it out, which place comes next?',
  ],
  asks: {
    views: { tree: TREE },
    *steps({ before, finds, cost, k }) {
      const tree = picture(before, finds, cost)
      yield { say: `Seven camps. Below each one are its finds and its cost. You can pay for exactly ${k}, and a camp needs the one above it.`, tree: tree() }
      yield { say: 'Camps 1, 5 and 6 bring the most for their money. But 5 needs camp 2, 6 needs camp 3, and the base is missing.', tree: tree({ bad: [1, 5, 6] }) }
      yield { say: '0, 2 and 5 have the most finds: 15 fossils. But they cost 19 coins. For 1,000 coins that makes 789.', tree: tree({ pair: [0, 2, 5] }) }
      yield { say: '0, 1 and 3 bring 14 fossils for 13 coins. That makes 1,076 for 1,000 coins.', tree: tree({ pair: [0, 1, 3] }) }
      yield { say: '0, 1 and 4 bring only 13, but for 12 coins. That makes 1,083, and no other three are better.', tree: tree({ good: [0, 1, 4] }) }
    },
  },
  hidden: [
    { name: 'Only the base', in: { before: [-1], finds: [0], cost: [5], k: 1 }, breaks: 'Dividing by the finds, or stopping at a surplus of 0. One camp without a find gives 0.' },
    { name: 'No fossils anywhere', in: { before: [-1, 0, 1, 0], finds: [0, 0, 0, 0], cost: [3, 1, 2, 9], k: 3 }, breaks: 'A search that never leaves 0, or one that takes 0 for a missing result.' },
    { name: 'A poor camp before a rich one', in: { before: [-1, 0, 0, 1, 2], finds: [3, 4, 2, 2, 9], cost: [5, 6, 7, 6, 4], k: 2 }, breaks: 'Taking camp 4 without camp 2, which supplies it.', catches: ['Forgets the camp that supplies another'] },
    { name: 'Two camps would do better', in: { before: [-1, 0, 0, 2, 0], finds: [6, 0, 5, 1, 2], cost: [4, 4, 3, 5, 3], k: 4 }, breaks: 'Stopping as soon as some number of camps reaches the guess. It has to be exactly `k`.', catches: ['Sets up fewer camps if that is better'] },
    { name: 'A cheap camp and two dear ones', in: { before: [-1, 0, 0, 0, 2], finds: [8, 1, 9, 4, 5], cost: [16, 18, 7, 3, 4], k: 3 }, breaks: 'Taking the average of the single results. A dear camp counts more than a cheap one.', catches: ['Takes the average of the single results'] },
    { name: 'The best camp leads nowhere', in: { before: [-1, 0, 0, 2, 3], finds: [2, 5, 1, 1, 9], cost: [2, 3, 2, 2, 3], k: 4 }, breaks: 'Going on with the best camp in reach. Camp 1 looks best, but then camp 4 stays out of reach.', catches: ['Always adds the best camp in reach'] },
    { name: 'The base tips the scales', in: { before: [-1, 0, 0, 1, 2], finds: [2, 5, 7, 8, 3], cost: [4, 3, 5, 5, 1], k: 3 }, breaks: 'Handing up the best quotient of each branch. Camps 2 and 4 alone beat 1 and 3, but not together with the base.', catches: ['Keeps the best result of every branch'] },
    { name: 'Dear camps without a find', in: { before: [-1, 0, 1, 2, 3, 4, 5, 6], finds: [1000, 0, 0, 0, 0, 0, 0, 0], cost: [1, 1000, 1000, 1000, 1000, 1000, 1000, 1000], k: 8 }, breaks: 'Sums of surpluses in 32 bits. Seven times -500,000,000 does not fit.', catches: ['Adds up the surplus in 32 bits'] },
    { name: 'Forty by chance', size: 40, make: (r, n) => ({ ...camps(r, n, (i) => r.int(0, i - 1), 99), k: Math.ceil(n / 4) }), breaks: 'Looking for the most fossils first and dividing only at the end. The dear camps spoil the result.', catches: ['Looks for the most fossils and divides at the end'] },
    { name: 'Three hundred by chance', size: 300, make: (r, n) => ({ ...camps(r, n, (i) => r.int(Math.max(0, i - 9), i - 1)), k: Math.ceil(n / 3) }), breaks: 'Trying all choices, and every rule that looks at one branch alone.', catches: ['every-connected-choice'] },
    { name: 'Largest size, one camp for a coin', size: 1000, make: (r, n) => ({ before: range(0, n).map((i) => i - 1), finds: [1000, ...range(1, n).map(() => r.int(0, 9))], cost: [1, ...range(1, n).map(() => r.int(900, 1000))], k: Math.ceil(n / 2) }), breaks: 'Recursion that goes as deep as the row is long. Here 1,000 camps lie behind each other.', catches: ['Adds up the surplus in 32 bits'] },
    { name: 'Largest size, all from the base', size: 1000, make: (r, n) => ({ ...camps(r, n, () => 0), k: Math.ceil(n / 2) }), breaks: 'Merging the tables of all branches with one loop inside the other, k times k for each camp.', catches: ['every-connected-choice'] },
    { name: 'Five hundred, every camp', size: 500, make: (r, n) => ({ ...camps(r, n, (i) => r.int(Math.max(0, i - 3), i - 1)), k: n }), breaks: 'A table that is one place too short. With `k` equal to all camps the last column is needed.' },
    { name: 'Largest size, by chance', size: 1000, make: (r, n) => ({ ...camps(r, n, (i) => r.int(Math.max(0, i - 30), i - 1)), k: Math.ceil(n / 2) }), breaks: 'Too many guesses. A search with decimals that stops at a tiny difference needs far more rounds than one on whole numbers.', catches: ['every-connected-choice'] },
  ],
  random(r, n = r.int(1, 8)) {
    const near = r.chance(0.5), most = r.pick([5, 9, 20])
    return { ...camps(r, n, (i) => r.int(near ? Math.max(0, i - 2) : 0, i - 1), most), k: r.int(1, r.chance(0.8) ? Math.ceil(n * 0.7) : n) }
  },
  worst: (n) => ({ before: range(0, n).map((i) => (i ? (i - 1) >> 1 : -1)), finds: range(0, n).map((i) => (i * 37) % 101), cost: range(0, n).map((i) => 1 + ((i * 53) % 97)), k: Math.ceil(n / 2) }),

  approaches: [
    {
      id: 'every-connected-choice',
      name: 'Try every connected choice',
      time: 'O(2ⁿ)', space: 'O(n)',
      cost: 'With every camp the number of choices can double. From about 40 camps on it takes longer than anyone wants to wait.',
      idea: [
        'Write the camps in walking order: behind each camp stands everything that gets its supplies through it. Then go through the row and decide for each camp.',
        'If it is set up, go on with the next place. If not, nothing behind it can be set up either, so jump over all of that. After `k` camps divide the sums and keep the best result.',
      ],
      right: 'A camp comes up for a decision only if the one before it has been set up, or else it would have been jumped over. So exactly the allowed choices come out, each one once, and the best of them is the answer.',
      use: 'For up to about 30 nodes, and to check the other two.',
      views: { tree: TREE, list: { type: 'row', label: 'results so far, fossils for 1,000 coins' } },
      *steps({ before, finds, cost, k }) {
        const tree = picture(before, finds, cost), { size, at } = route(before), n = at.length, results = []
        let best = 0
        yield { at: 'start', say: `The walking order is ${at.join(', ')}. Choose ${k} of these ${n}.`, vars: { best }, tree: tree({ now: [0] }), list: { cells: [] } }
        const waiting = [[0, []]]
        while (waiting.length) {
          const [i, list] = waiting.pop()
          if (list.length === k) {
            const g = sum(list.map((v) => finds[v])), c = sum(list.map((v) => cost[v])), now = Math.floor((1000 * g) / c), better = now > best
            best = Math.max(best, now); results.push(now)
            yield { at: 'whole', say: `${list.length === 1 ? 'Camp' : 'Camps'} ${said(list)}: ${g} fossils for ${c} coins, that is ${now} for 1,000.${better ? ' The best so far.' : ''}`, vars: { best }, tree: tree({ now: list }), list: { cells: results.slice(-6), tone: { now: [Math.min(results.length, 6) - 1] } } }
          } else if (n - i >= k - list.length) { waiting.push([i + size[at[i]], list]); waiting.push([i + 1, [...list, at[i]]]) }
        }
        yield { at: 'end', say: `All choices are tried. The best one gives ${best}.`, vars: { best }, tree: tree(), list: { cells: results.slice(-6) } }
        return best
      },
      code: {
        python: `
def best_yield(before, finds, cost, k):
    n = len(before)
    size, place, free, at = [1] * n, [0] * n, [1] * n, [0] * n
    for i in range(n - 1, 0, -1):
        size[before[i]] += size[i]
    for i in range(1, n):
        place[i] = free[before[i]]
        free[before[i]] += size[i]
        free[i] = place[i] + 1
        at[place[i]] = i
    best = 0                                                   #@ start
    waiting = [(0, k, 0, 0)]
    while waiting:
        i, left, found, paid = waiting.pop()
        if left == 0:
            best = max(best, 1000 * found // paid)             #@ whole
        elif n - i >= left:
            v = at[i]
            waiting.append((i + size[v], left, found, paid))
            waiting.append((i + 1, left - 1, found + finds[v], paid + cost[v]))
    return best                                                #@ end
`,
        js: `
function bestYield(before, finds, cost, k) {
  const n = before.length;
  const size = Array(n).fill(1), free = Array(n).fill(1), place = Array(n).fill(0);
  const at = [0];
  for (let i = n - 1; i > 0; i--) size[before[i]] += size[i];
  for (let i = 1; i < n; i++) {
    place[i] = free[before[i]];
    free[before[i]] += size[i];
    free[i] = place[i] + 1;
    at[place[i]] = i;
  }
  let best = 0;                                                //@ start
  const waiting = [[0, k, 0, 0]];
  while (waiting.length > 0) {
    const [i, left, found, paid] = waiting.pop();
    if (left === 0) {
      best = Math.max(best, Math.floor((1000 * found) / paid));    //@ whole
    } else if (n - i >= left) {
      const v = at[i];
      waiting.push([i + size[v], left, found, paid]);
      waiting.push([i + 1, left - 1, found + finds[v], paid + cost[v]]);
    }
  }
  return best;                                                 //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int bestYield(int[] before, int[] finds, int[] cost, int k) {
    int n = before.length;
    int[] size = new int[n], place = new int[n], free = new int[n], at = new int[n];
    Arrays.fill(size, 1);
    Arrays.fill(free, 1);
    for (int i = n - 1; i > 0; i--) size[before[i]] += size[i];
    for (int i = 1; i < n; i++) {
      place[i] = free[before[i]];
      free[before[i]] += size[i];
      free[i] = place[i] + 1;
      at[place[i]] = i;
    }
    int best = 0;                                              //@ start
    Deque<int[]> waiting = new ArrayDeque<>();
    waiting.push(new int[] {0, k, 0, 0});
    while (!waiting.isEmpty()) {
      int[] top = waiting.pop();
      int i = top[0], left = top[1], found = top[2], paid = top[3];
      if (left == 0) {
        best = Math.max(best, 1000 * found / paid);            //@ whole
      } else if (n - i >= left) {
        int v = at[i];
        waiting.push(new int[] {i + size[v], left, found, paid});
        waiting.push(new int[] {i + 1, left - 1, found + finds[v], paid + cost[v]});
      }
    }
    return best;                                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <array>
#include <vector>
using namespace std;

int bestYield(const vector<int>& before, const vector<int>& finds,
              const vector<int>& cost, int k) {
  int n = before.size();
  vector<int> size(n, 1), place(n), free(n, 1), at(n);
  for (int i = n - 1; i > 0; i--) size[before[i]] += size[i];
  for (int i = 1; i < n; i++) {
    place[i] = free[before[i]];
    free[before[i]] += size[i];
    free[i] = place[i] + 1;
    at[place[i]] = i;
  }
  int best = 0;                                                //@ start
  vector<array<int, 4>> waiting = {{0, k, 0, 0}};
  while (!waiting.empty()) {
    auto [i, left, found, paid] = waiting.back();
    waiting.pop_back();
    if (left == 0) {
      best = max(best, 1000 * found / paid);                   //@ whole
    } else if (n - i >= left) {
      int v = at[i];
      waiting.push_back({i + size[v], left, found, paid});
      waiting.push_back({i + 1, left - 1, found + finds[v], paid + cost[v]});
    }
  }
  return best;                                                 //@ end
}
`,
      },
    },
    {
      id: 'halve-the-range-of-the-result',
      name: 'Guess the result and halve the range',
      time: 'O(n · k · log V)', space: 'O(n · k)', growth: false,
      cost: 'V is the largest possible result, here 1,000,000. So 20 guesses are enough. Each one fills a table with n · k places, 500,000 at most. Together these are 10 million steps.',
      idea: [
        'Guess a result t. Can k camps bring at least t fossils for 1,000 coins? That holds exactly if 1000 · finds - t · cost is at least 0 for all of them together. So give each camp this number as its surplus, and look for the k camps with the largest sum.',
        'For the sum use the walking order. `table[i][j]` is the largest surplus of j camps from place i on. Either camp i is set up: then it is its surplus plus the place below for j - 1 camps. Or it is not: then jump over its whole branch and take what stands there for j camps.',
        'If the sum for k camps at the base is at least 0, the guess can be reached, so look higher. If not, look lower.',
      ],
      right: 'If a result t can be reached, every smaller one can be too. So there is one border, and halving finds it. The table is right because the two choices for a camp are all there are, and both lead to places further down that are filled already. All numbers are whole, so nothing is lost by rounding.',
      use: 'When a quotient of two sums should be as large as possible. The guess turns it into a question about one sum, which you can already answer for your structure.',
      views: { tree: PLUS, table: { type: 'grid', label: 'largest surplus from here on, by camps' } },
      *steps({ before, finds, cost, k }) {
        const r = route(before), { size, at } = r, n = at.length, tree = picture(before, finds, cost), cols = range(Math.max(0, k - 3), k + 1)
        const colours = (worth) => ({ good: range(0, n).filter((v) => worth[v] >= 0), bad: range(0, n).filter((v) => worth[v] < 0) })
        const grid = (table, tone = {}) => ({ rows: range(0, n + 1).map((i) => cols.map((j) => (table?.[i] ? show(table[i][j]) : ''))), top: cols, left: [...at.map(String), 'end'], tone })
        let low = 0, high = Math.max(...finds.map((f, i) => Math.floor((1000 * f) / cost[i]))), first = true
        yield { at: 'range', say: `The best camp by itself gives ${high} fossils for 1,000 coins. Nothing can be better than that, so search from 0 to ${high}.`, vars: { low, high }, tree: tree(), table: grid() }
        while (low < high) {
          const guess = Math.floor((low + high + 1) / 2), worth = finds.map((f, i) => 1000 * f - guess * cost[i]), table = fill(r, worth, k), yes = table[0][k] >= 0
          if (first) {
            yield { at: 'guess', say: `Guess ${guess}. Green camps bring more than that demands for their cost, red ones less.`, vars: { low, high, guess }, tree: tree(colours(worth), worth), table: grid() }
            const part = Array(n + 1)
            part[n] = table[n]
            for (let i = n - 1; i >= 0; i--) {
              part[i] = table[i]
              const v = at[i], over = i + size[v]
              yield { at: 'fill', say: `Camp ${v} has the surplus ${worth[v]}. ${over === i + 1 ? `Nothing lies behind it, so go on ${over < n ? `with ${at[over]}` : 'to the end'} either way.` : `Set it up and go on with ${at[i + 1]}, or jump ${over < n ? `to ${at[over]}` : 'to the end'}.`}`, vars: { guess, i }, tree: tree({ now: [v] }, worth), table: grid(part, { now: cols.flatMap((j, x) => (j ? [[i, x]] : [])), pair: [...new Set([i + 1, over])].flatMap((y) => cols.map((_, x) => [y, x])) }) }
            }
          }
          if (yes) low = guess
          else high = guess - 1
          const text = `the best surplus of ${k} ${k === 1 ? 'camp' : 'camps'} is ${table[0][k]}. ${yes ? `So ${guess} can be reached, look from there up.` : `So ${guess} is too much, look below it.`}`
          yield { at: first ? (yes ? 'enough' : 'less') : ['guess', 'fill', yes ? 'enough' : 'less'], say: first ? text[0].toUpperCase() + text.slice(1) : `Guess ${guess}: ${text}`, vars: { low, high, guess }, tree: tree(yes ? { good: chosen(r, worth, k, table) } : { bad: chosen(r, worth, k, table) }, worth), table: grid(table, { [yes ? 'good' : 'bad']: [[0, cols.length - 1]] }) }
          first = false
        }
        yield { at: 'end', say: `Only ${low} is left. That is the answer.`, vars: { low, high }, tree: tree(), table: grid() }
        return low
      },
      code: {
        python: `
def best_yield(before, finds, cost, k):
    n = len(before)
    size, place, free, at = [1] * n, [0] * n, [1] * n, [0] * n
    for i in range(n - 1, 0, -1):
        size[before[i]] += size[i]
    for i in range(1, n):
        place[i] = free[before[i]]
        free[before[i]] += size[i]
        free[i] = place[i] + 1
        at[place[i]] = i
    table = [None] * n + [[0] + [-10**18] * k]
    low, high = 0, max(1000 * f // c for f, c in zip(finds, cost))    #@ range
    while low < high:
        guess = (low + high + 1) // 2                          #@ guess
        for i in range(n - 1, -1, -1):
            v = at[i]
            s = 1000 * finds[v] - guess * cost[v]
            leave = table[i + size[v]][1:]
            table[i] = [0] + [a + s if a + s > b else b
                              for a, b in zip(table[i + 1], leave)]    #@ fill
        if table[0][k] >= 0:
            low = guess                                        #@ enough
        else:
            high = guess - 1                                   #@ less
    return low                                                 #@ end
`,
        js: `
function bestYield(before, finds, cost, k) {
  const n = before.length;
  const size = Array(n).fill(1), free = Array(n).fill(1), place = Array(n).fill(0);
  const at = [0];
  for (let i = n - 1; i > 0; i--) size[before[i]] += size[i];
  for (let i = 1; i < n; i++) {
    place[i] = free[before[i]];
    free[before[i]] += size[i];
    free[i] = place[i] + 1;
    at[place[i]] = i;
  }
  const table = Array.from({ length: n + 1 }, () => new Float64Array(k + 1));
  table[n].fill(-1e15, 1);
  let low = 0, high = 0;
  for (let i = 0; i < n; i++) {
    high = Math.max(high, Math.floor((1000 * finds[i]) / cost[i]));    //@ range
  }
  while (low < high) {
    const guess = Math.floor((low + high + 1) / 2);            //@ guess
    for (let i = n - 1; i >= 0; i--) {
      const v = at[i], surplus = 1000 * finds[v] - guess * cost[v];
      const take = table[i + 1], leave = table[i + size[v]], here = table[i];
      for (let j = 1; j <= k; j++) {
        here[j] = Math.max(take[j - 1] + surplus, leave[j]);   //@ fill
      }
    }
    if (table[0][k] >= 0) low = guess;                         //@ enough
    else high = guess - 1;                                     //@ less
  }
  return low;                                                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int bestYield(int[] before, int[] finds, int[] cost, int k) {
    int n = before.length;
    int[] size = new int[n], place = new int[n], free = new int[n], at = new int[n];
    Arrays.fill(size, 1);
    Arrays.fill(free, 1);
    for (int i = n - 1; i > 0; i--) size[before[i]] += size[i];
    for (int i = 1; i < n; i++) {
      place[i] = free[before[i]];
      free[before[i]] += size[i];
      free[i] = place[i] + 1;
      at[place[i]] = i;
    }
    long[][] table = new long[n + 1][k + 1];
    Arrays.fill(table[n], 1, k + 1, -1_000_000_000_000_000L);
    int low = 0, high = 0;
    for (int i = 0; i < n; i++) high = Math.max(high, 1000 * finds[i] / cost[i]);    //@ range
    while (low < high) {
      int guess = (low + high + 1) / 2;                        //@ guess
      for (int i = n - 1; i >= 0; i--) {
        int v = at[i];
        long surplus = 1000L * finds[v] - (long) guess * cost[v];
        long[] take = table[i + 1], leave = table[i + size[v]], here = table[i];
        for (int j = 1; j <= k; j++) {
          here[j] = Math.max(take[j - 1] + surplus, leave[j]);    //@ fill
        }
      }
      if (table[0][k] >= 0) low = guess;                       //@ enough
      else high = guess - 1;                                   //@ less
    }
    return low;                                                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestYield(const vector<int>& before, const vector<int>& finds,
              const vector<int>& cost, int k) {
  int n = before.size();
  vector<int> size(n, 1), place(n), free(n, 1), at(n);
  for (int i = n - 1; i > 0; i--) size[before[i]] += size[i];
  for (int i = 1; i < n; i++) {
    place[i] = free[before[i]];
    free[before[i]] += size[i];
    free[i] = place[i] + 1;
    at[place[i]] = i;
  }
  vector<vector<long long>> table(n + 1, vector<long long>(k + 1));
  fill(table[n].begin() + 1, table[n].end(), -1000000000000000LL);
  int low = 0, high = 0;
  for (int i = 0; i < n; i++) high = max(high, 1000 * finds[i] / cost[i]);    //@ range
  while (low < high) {
    int guess = (low + high + 1) / 2;                          //@ guess
    for (int i = n - 1; i >= 0; i--) {
      int v = at[i];
      long long surplus = 1000LL * finds[v] - (long long)guess * cost[v];
      auto &take = table[i + 1], &leave = table[i + size[v]], &here = table[i];
      for (int j = 1; j <= k; j++) {
        here[j] = max(take[j - 1] + surplus, leave[j]);        //@ fill
      }
    }
    if (table[0][k] >= 0) low = guess;                         //@ enough
    else high = guess - 1;                                     //@ less
  }
  return low;                                                  //@ end
}
`,
      },
    },
    {
      id: 'let-the-best-choice-make-the-next-guess',
      name: 'Let the best choice make the next guess',
      time: 'O(n · k · log V)', space: 'O(n · k)', growth: false,
      cost: 'Each guess fills the same table, and in theory there can be as many guesses as with halving. In practice 3 to 5 are enough, where halving needs up to 20.',
      idea: [
        'The table of a guess knows more than yes or no. Walk through it once more from the base, and you see which k camps have the largest surplus.',
        'Work out what these camps really bring: all finds over all costs. Take this fraction as the next guess. It is a result that can be reached, so the guesses never come from above.',
        'If the new choice is not better than the guess it came from, no choice is. Then the guess is the answer. To keep the numbers whole, use finds and cost of the last choice: the surplus is its cost times `finds[i]` less its finds times `cost[i]`.',
      ],
      right: 'If any choice were better than the guess, its surplus would be above 0. Then the largest surplus is above 0 as well, and the choice that has it is better than the guess. So every round gets better until nothing better exists. There are only finitely many choices, so it comes to an end.',
      use: 'When the check can also say which choice it found. The jumps are large in the beginning and land exactly on the result.',
      views: { tree: PLUS, table: { type: 'grid', label: 'largest surplus from here on, by camps' } },
      *steps({ before, finds, cost, k }) {
        const r = route(before), { at } = r, n = at.length, tree = picture(before, finds, cost), cols = range(Math.max(0, k - 3), k + 1)
        const grid = (table, tone = {}) => ({ rows: range(0, n + 1).map((i) => cols.map((j) => (table ? show(table[i][j]) : ''))), top: cols, left: [...at.map(String), 'end'], tone })
        let found = 0, paid = 1
        yield { at: 'begin', say: 'Begin with the guess 0 fossils for 1 coin. Every choice reaches that.', vars: { found, paid }, tree: tree(), table: grid() }
        for (;;) {
          const worth = finds.map((f, i) => paid * f - found * cost[i]), table = fill(r, worth, k), list = chosen(r, worth, k, table)
          yield { at: 'fill', say: `The surplus of a camp is now ${paid} times its finds less ${found} times its cost. The best ${k === 1 ? 'camp has' : `${k} camps have`} ${table[0][k]} together.`, vars: { found, paid }, tree: tree({ good: range(0, n).filter((v) => worth[v] >= 0), bad: range(0, n).filter((v) => worth[v] < 0) }, worth), table: grid(table, { now: [[0, cols.length - 1]] }) }
          const g = sum(list.map((v) => finds[v])), c = sum(list.map((v) => cost[v])), same = g * paid <= found * c
          yield { at: ['walk', same ? 'end' : 'next'], say: `These are ${list.length === 1 ? 'camp' : 'camps'} ${said(list)}, with ${g} fossils for ${c} coins. ${same ? `Not better than the guess, so that one is the best. For 1,000 coins it makes ${Math.floor((1000 * found) / paid)}.` : 'That is the next guess.'}`, vars: same ? { found, paid } : { found: g, paid: c }, tree: tree({ [same ? 'good' : 'now']: list }, worth), table: grid(table) }
          if (same) return Math.floor((1000 * found) / paid)
          found = g; paid = c
        }
      },
      code: {
        python: `
def best_yield(before, finds, cost, k):
    n = len(before)
    size, place, free, at = [1] * n, [0] * n, [1] * n, [0] * n
    for i in range(n - 1, 0, -1):
        size[before[i]] += size[i]
    for i in range(1, n):
        place[i] = free[before[i]]
        free[before[i]] += size[i]
        free[i] = place[i] + 1
        at[place[i]] = i
    table = [None] * n + [[0] + [-10**18] * k]
    found, paid = 0, 1                                         #@ begin
    while True:
        worth = [paid * f - found * c for f, c in zip(finds, cost)]
        for i in range(n - 1, -1, -1):
            s = worth[at[i]]
            leave = table[i + size[at[i]]][1:]
            table[i] = [0] + [a + s if a + s > b else b
                              for a, b in zip(table[i + 1], leave)]    #@ fill
        i, left, more, price = 0, k, 0, 0
        while left > 0:
            v = at[i]
            if table[i][left] == table[i + 1][left - 1] + worth[v]:
                more += finds[v]                               #@ walk
                price += cost[v]
                i, left = i + 1, left - 1
            else:
                i += size[v]
        if more * paid <= found * price:
            return 1000 * found // paid                        #@ end
        found, paid = more, price                              #@ next
`,
        js: `
function bestYield(before, finds, cost, k) {
  const n = before.length;
  const size = Array(n).fill(1), free = Array(n).fill(1), place = Array(n).fill(0);
  const at = [0];
  for (let i = n - 1; i > 0; i--) size[before[i]] += size[i];
  for (let i = 1; i < n; i++) {
    place[i] = free[before[i]];
    free[before[i]] += size[i];
    free[i] = place[i] + 1;
    at[place[i]] = i;
  }
  const table = Array.from({ length: n + 1 }, () => new Float64Array(k + 1));
  table[n].fill(-1e15, 1);
  let found = 0, paid = 1;                                     //@ begin
  while (true) {
    const worth = finds.map((f, i) => paid * f - found * cost[i]);
    for (let i = n - 1; i >= 0; i--) {
      const take = table[i + 1], leave = table[i + size[at[i]]], here = table[i];
      for (let j = 1; j <= k; j++) {
        here[j] = Math.max(take[j - 1] + worth[at[i]], leave[j]);    //@ fill
      }
    }
    let more = 0, price = 0;
    for (let i = 0, left = k; left > 0;) {
      const v = at[i];
      if (table[i][left] === table[i + 1][left - 1] + worth[v]) {
        more += finds[v];                                      //@ walk
        price += cost[v];
        i++;
        left--;
      } else {
        i += size[v];
      }
    }
    if (more * paid <= found * price) return Math.floor((1000 * found) / paid);    //@ end
    [found, paid] = [more, price];                             //@ next
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int bestYield(int[] before, int[] finds, int[] cost, int k) {
    int n = before.length;
    int[] size = new int[n], place = new int[n], free = new int[n], at = new int[n];
    Arrays.fill(size, 1);
    Arrays.fill(free, 1);
    for (int i = n - 1; i > 0; i--) size[before[i]] += size[i];
    for (int i = 1; i < n; i++) {
      place[i] = free[before[i]];
      free[before[i]] += size[i];
      free[i] = place[i] + 1;
      at[place[i]] = i;
    }
    long[][] table = new long[n + 1][k + 1];
    Arrays.fill(table[n], 1, k + 1, -1_000_000_000_000_000L);
    long[] worth = new long[n];
    long found = 0, paid = 1;                                  //@ begin
    while (true) {
      for (int i = n - 1; i >= 0; i--) {
        int v = at[i];
        worth[v] = paid * finds[v] - found * cost[v];
        long[] take = table[i + 1], leave = table[i + size[v]], here = table[i];
        for (int j = 1; j <= k; j++) {
          here[j] = Math.max(take[j - 1] + worth[v], leave[j]);    //@ fill
        }
      }
      long more = 0, price = 0;
      for (int i = 0, left = k; left > 0;) {
        int v = at[i];
        if (table[i][left] == table[i + 1][left - 1] + worth[v]) {
          more += finds[v];                                    //@ walk
          price += cost[v];
          i++;
          left--;
        } else {
          i += size[v];
        }
      }
      if (more * paid <= found * price) return (int) (1000 * found / paid);    //@ end
      found = more;                                            //@ next
      paid = price;
    }
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestYield(const vector<int>& before, const vector<int>& finds,
              const vector<int>& cost, int k) {
  int n = before.size();
  vector<int> size(n, 1), place(n), free(n, 1), at(n);
  for (int i = n - 1; i > 0; i--) size[before[i]] += size[i];
  for (int i = 1; i < n; i++) {
    place[i] = free[before[i]];
    free[before[i]] += size[i];
    free[i] = place[i] + 1;
    at[place[i]] = i;
  }
  vector<vector<long long>> table(n + 1, vector<long long>(k + 1));
  fill(table[n].begin() + 1, table[n].end(), -1000000000000000LL);
  vector<long long> worth(n);
  long long found = 0, paid = 1;                               //@ begin
  while (true) {
    for (int i = n - 1; i >= 0; i--) {
      int v = at[i];
      worth[v] = paid * finds[v] - found * cost[v];
      auto &take = table[i + 1], &leave = table[i + size[v]], &here = table[i];
      for (int j = 1; j <= k; j++) {
        here[j] = max(take[j - 1] + worth[v], leave[j]);       //@ fill
      }
    }
    long long more = 0, price = 0;
    for (int i = 0, left = k; left > 0;) {
      int v = at[i];
      if (table[i][left] == table[i + 1][left - 1] + worth[v]) {
        more += finds[v];                                      //@ walk
        price += cost[v];
        i++;
        left--;
      } else {
        i += size[v];
      }
    }
    if (more * paid <= found * price) return 1000 * found / paid;    //@ end
    found = more;                                              //@ next
    paid = price;
  }
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Always adds the best camp in reach',
      js: `
function bestYield(before, finds, cost, k) {
  const up = new Set([0]);
  let found = finds[0], paid = cost[0];
  while (up.size < k) {
    let next = -1;
    for (let i = 1; i < before.length; i++) {
      if (up.has(i) || !up.has(before[i])) continue;
      if (next < 0 || finds[i] * cost[next] > finds[next] * cost[i]) next = i;
    }
    up.add(next);
    found += finds[next];
    paid += cost[next];
  }
  return Math.floor((1000 * found) / paid);
}
`,
    },
    ...[
      ['Looks for the most fossils and divides at the end', 'x[0]', '(1000 * found) / paid'],
      ['Takes the average of the single results', 'x[2]', '(1000 * all) / k + 1e-9'],
      ['Keeps the best result of every branch', 'x[0] / x[1]', '(1000 * found) / paid'],
    ].map(([name, key, result]) => ({
      name,
      js: `
function bestYield(before, finds, cost, k) {
  const n = before.length, kids = before.map(() => []), size = Array(n).fill(1), at = [], waiting = [0];
  for (let i = n - 1; i > 0; i--) { kids[before[i]].push(i); size[before[i]] += size[i]; }
  while (waiting.length > 0) { const v = waiting.pop(); at.push(v); waiting.push(...kids[v]); }
  const key = (x) => ${key}, table = Array(n + 1);
  table[n] = [[0, 0, 0], ...Array(k).fill(null)];
  for (let i = n - 1; i >= 0; i--) {
    const v = at[i];
    table[i] = table[i + size[v]].map((leave, j) => {
      const rest = j ? table[i + 1][j - 1] : null;
      if (!rest) return leave;
      const take = [rest[0] + finds[v], rest[1] + cost[v], rest[2] + finds[v] / cost[v]];
      return !leave || key(take) > key(leave) ? take : leave;
    });
  }
  const [found, paid, all] = table[0][k];
  return Math.floor(${result});
}
`,
    })),
    {
      name: 'Sets up fewer camps if that is better',
      js: `
function bestYield(before, finds, cost, k) {
  const n = before.length, kids = before.map(() => []), size = Array(n).fill(1), at = [], waiting = [0];
  for (let i = n - 1; i > 0; i--) { kids[before[i]].push(i); size[before[i]] += size[i]; }
  while (waiting.length > 0) { const v = waiting.pop(); at.push(v); waiting.push(...kids[v]); }
  let low = 0, high = 1000000;
  while (low < high) {
    const guess = Math.ceil((low + high) / 2), table = Array(n + 1);
    table[n] = [0, ...Array(k).fill(-1e15)];
    for (let i = n - 1; i >= 0; i--) {
      const v = at[i], s = 1000 * finds[v] - guess * cost[v], take = table[i + 1];
      table[i] = table[i + size[v]].map((leave, j) => (j ? Math.max(leave, take[j - 1] + s) : 0));
    }
    if (table[0].some((x, j) => j > 0 && x >= 0)) low = guess; else high = guess - 1;
  }
  return low;
}
`,
    },
    {
      name: 'Adds up the surplus in 32 bits',
      js: `
function bestYield(before, finds, cost, k) {
  const n = before.length, kids = before.map(() => []), size = Array(n).fill(1), at = [], waiting = [0];
  for (let i = n - 1; i > 0; i--) { kids[before[i]].push(i); size[before[i]] += size[i]; }
  while (waiting.length > 0) { const v = waiting.pop(); at.push(v); waiting.push(...kids[v]); }
  let low = 0, high = Math.max(...finds.map((f, i) => Math.floor((1000 * f) / cost[i])));
  while (low < high) {
    const guess = Math.ceil((low + high) / 2), table = Array(n + 1);
    table[n] = [0, ...Array(k).fill(null)];
    for (let i = n - 1; i >= 0; i--) {
      const v = at[i], s = 1000 * finds[v] - guess * cost[v], take = table[i + 1];
      table[i] = table[i + size[v]].map((leave, j) => {
        if (j === 0 || take[j - 1] === null) return leave;
        const sum = (take[j - 1] + s) | 0;
        return leave === null ? sum : Math.max(leave, sum);
      });
    }
    if (table[0][k] >= 0) low = guess; else high = guess - 1;
  }
  return low;
}
`,
    },
    {
      name: 'Forgets the camp that supplies another',
      js: `
function bestYield(before, finds, cost, k) {
  const others = before.map((_, i) => i).slice(1);
  let found = 0, paid = 1;
  for (;;) {
    const worth = (i) => finds[i] * paid - cost[i] * found;
    const list = [0, ...others.sort((a, b) => worth(b) - worth(a)).slice(0, k - 1)];
    const more = list.reduce((a, i) => a + finds[i], 0), price = list.reduce((a, i) => a + cost[i], 0);
    if (more * paid <= found * price) return Math.floor((1000 * found) / paid);
    [found, paid] = [more, price];
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Adding up the single results', text: 'The average of the quotients is not the quotient of the sums. 8 fossils for 16 coins and 4 for 3 make 12 for 19 together, that is 631 for 1,000 coins. The average of 500 and 1,333 would be 916.', wrong: 'Takes the average of the single results', shows: { before: [-1, 0, 0, 0, 2], finds: [8, 1, 9, 4, 5], cost: [16, 18, 7, 3, 4], k: 3 } },
    { title: 'Keeping the best quotient of every branch', text: 'In a sum, the best part of a branch stays the best, whatever else is added. In a quotient it does not. 10 fossils for 6 coins are better than 13 for 8. With a base that brings 2 for 4 it turns around: 12 for 10 are worse than 15 for 12.', wrong: 'Keeps the best result of every branch', shows: { before: [-1, 0, 0, 1, 2], finds: [2, 5, 7, 8, 3], cost: [4, 3, 5, 5, 1], k: 3 } },
    { title: 'Accepting fewer than k camps', text: 'The guess has to be checked with exactly `k` camps. If the largest surplus of any number counts, one rich camp is enough for a yes.', wrong: 'Sets up fewer camps if that is better', shows: { before: [-1, 0, 0, 2, 0], finds: [6, 0, 5, 1, 2], cost: [4, 4, 3, 5, 3], k: 4 } },
    { title: 'Sums in 32 bits', text: 'A guess goes up to 1,000,000 and a cost up to 1,000. So one surplus can be as low as -1,000,000,000, and three of them no longer fit into 32 bits. The sum then turns positive, and a guess that is far too high looks possible.', wrong: 'Adds up the surplus in 32 bits', shows: { before: [-1, 0, 1, 2, 3, 4, 5, 6], finds: [1000, 0, 0, 0, 0, 0, 0, 0], cost: [1, 1000, 1000, 1000, 1000, 1000, 1000, 1000], k: 8 } },
    { title: 'A search that never ends', text: 'When `low` may stay on the guess, the middle has to be rounded up. With 7 and 8 left, rounding down guesses 7 for ever.' },
  ],
  questions: [
    { q: 'Why not divide inside the table?', a: 'Because a quotient cannot be put together from its parts. For a fixed guess every camp has one number, and these numbers can be added in any order. That is what a table over a tree needs.' },
    { q: 'Why may a camp be left out by jumping ahead?', a: 'In walking order everything that gets its supplies through a camp stands right behind it without a gap. Leave the camp out, and all of that falls away. So the next camp to decide on is `size` places further.' },
    { q: 'How does this table get by with n · k steps?', a: 'It never merges two tables. Each place looks at two rows further down and takes the better one for every number of camps. Merging the tables of all branches gives the same numbers and takes about as long only if you limit both loops by the sizes.' },
    { q: 'What if the result should have six decimals?', a: 'Guess a larger whole number: fossils for 1,000,000 coins. That needs 10 more guesses. The second fast way finds the exact fraction, so it gives you as many decimals as you like.' },
    { q: 'What changes if the base need not be set up?', a: 'Then the part may begin at any camp. The walking order does not help any more, because other branches follow behind the one of that camp. Give each camp a table for its own branch and merge these tables from the ends to the base.' },
  ],
  related: ['best-choice-when-parents-come-first', 'largest-sum-without-neighbours-in-a-tree', 'k-ways-from-the-top-that-collect-the-most'],
}
