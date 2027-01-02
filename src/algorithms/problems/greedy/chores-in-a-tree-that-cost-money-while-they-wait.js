const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const nameOf = (i) => 'ABCDEFGHIJ'[i] ?? `${i}`
const rate = (p, m) => `${Math.round((100 * p) / m) / 100}`
const kidsOf = (after) => { const kids = after.map(() => []); after.forEach((a, i) => { if (a >= 0) kids[a].push(i) }); return kids }
// A tree with numbers in no order. `pick(r, k)` says which of the first k places the next chore hangs on
function treeOf(r, n, pick) {
  const at = [0, ...r.shuffle(range(1, n))], after = Array(n).fill(-1)
  for (let k = 1; k < n; k++) after[at[k]] = at[pick(r, k)]
  return { at, after }
}
// One chain that gets more and more urgent. Behind its last chore wait many single dull ones and a few dull chains
function behindOne(r, n) {
  const half = n >> 1, chains = n - Math.floor(n / 10), long = Math.max(1, Math.floor(n / 200)), minutes = Array(n).fill(1), price = Array(n).fill(1)
  const { at, after } = treeOf(r, n, (_, k) => (k < half || (k > chains && (k - chains) % long) ? k - 1 : half - 1))
  at.forEach((i, k) => {
    if (k < half) price[i] = 1 + Math.ceil((999 * k) / half)
    else if (k >= chains) { minutes[i] = r.int(500, 1000); price[i] = 1 + Math.floor((r.int(300, 499) * ((k - chains) % long)) / long) }
  })
  return { minutes, price, after }
}
// Chains side by side below chore 0. Each gets more urgent towards its end, some faster than others
function manyChains(r, n) {
  const c = Math.round(Math.sqrt(n)), { at, after } = treeOf(r, n, (_, k) => Math.max(0, k - c)), price = Array(n)
  at.forEach((i, k) => { price[i] = 1 + Math.floor(((400 + ((k * 7) % c)) * k) / n) })
  return { minutes: r.ints(n, 1, 1000), price, after }
}
const TREE = { type: 'tree', label: 'chores, each below the one it waits for' }
const PLAN = { type: 'intervals', label: 'plan in minutes' }
const planOf = (minutes, order, tone = {}) => { let t = 0; return { bars: order.map((i) => { t += minutes[i]; return [t - minutes[i], t, nameOf(i)] }), row: order.map(() => 0), tone } }
const plainTree = ({ minutes, price, after }, tone = {}) => ({ cells: minutes.map((_, i) => nameOf(i)), kids: kidsOf(after), root: 0, notes: Object.fromEntries(minutes.map((m, i) => [i, `${m}m ${price[i]}€`])), tone })

export default {
  rank: 22009,
  title: 'Chores in a tree that cost money while they wait',
  known: ["Horn's algorithm", 'Weighted completion time with tree precedence'],
  also: ['one machine scheduling with an out-tree', 'merge the most urgent job into its parent', 'color a tree', 'minimum weighted sum of finish times'],
  level: 'very hard',
  sections: ['linked-lists', 'tree-techniques'],
  parts: { greedy: 'job-scheduling', 'linked-lists': 'lists-inside-structures', 'tree-techniques': 'tree-dp' },
  tags: ['greedy', 'heap', 'union-find', 'tree'],
  topics: ['heaps', 'dsu', 'trees'],
  about: 'Every chore costs money until it is done, and most may only begin after a certain other one. Find the order that costs the least.',

  task: [
    'After a burst pipe a hotel is closed, and one caretaker repairs everything alone, one chore after the other and without a break. Chore `i` takes `minutes[i]`, and until it is **finished** the hotel loses `price[i]` euros a minute for it, counted from the very beginning.',
    'Chore 0 opens the house and comes first. Every other chore `i` may begin only when chore `after[i]` is finished, though not necessarily right after it. `after[0]` is -1. The numbers of the chores say nothing about the order.',
    'Choose the order and return the smallest loss in euros, added up over all chores.',
  ],
  call: {
    name: 'lowestLoss',
    takes: {
      minutes: { type: 'int[]', label: 'Minutes of each chore', min: 1, max: 1000, least: 1, upTo: 100000, most: 7 },
      price: { type: 'int[]', label: 'Euros a minute for each', min: 1, max: 1000, least: 1, upTo: 100000, most: 7 },
      after: { type: 'int[]', label: 'The chore each one waits for', min: -1, max: 99999, least: 1, upTo: 100000, most: 7 },
    },
    gives: 'long',
    valid({ minutes, price, after }) {
      const n = minutes.length
      if (price.length !== n || after.length !== n) return 'The three lists need a number for each chore.'
      if (after[0] !== -1) return 'Chore 0 waits for nobody, so after[0] has to be -1.'
      const i = after.findIndex((a, k) => k > 0 && (a < 0 || a >= n))
      if (i >= 0) return `Chore ${i} waits for ${after[i]}, and there is no such chore.`
      const kids = kidsOf(after), seen = [0]
      for (let k = 0; k < seen.length; k++) for (const c of kids[seen[k]]) seen.push(c)
      if (seen.length < n) return 'Some chores wait for each other in a ring, so they could never begin.'
    },
  },
  examples: [
    { in: { minutes: [3, 4, 3, 4, 2, 2], price: [1, 6, 6, 7, 5, 2], after: [-1, 0, 1, 0, 1, 1] }, out: 310, why: 'In the order 0, 1, 4, 2, 3, 5 the chores are finished after 3, 7, 9, 12, 16 and 18 minutes. The loss is 1 · 3 + 6 · 7 + 5 · 9 + 6 · 12 + 7 · 16 + 2 · 18.' },
    { in: { minutes: [2, 5], price: [4, 1], after: [-1, 0] }, out: 15, why: 'There is only one order. The loss is 4 · 2 for the first and 1 · 7 for the second.' },
    { in: { minutes: [1, 6, 1], price: [1, 1, 9], after: [-1, 0, 1] }, out: 80, why: 'Chore 2 is the most urgent, but it waits for the long chore 1. 1 · 1 + 1 · 7 + 9 · 8.' },
  ],
  limits: [
    { is: '1 to 100,000 chores', so: 'Looking through all chores for the next one each time would be 5 billion steps.' },
    { is: 'Minutes and prices from 1 to 1,000', so: 'The loss can reach 5 · 10 to the power of 15, and products on the way half of that. Both need 64 bits, and a number in JavaScript still holds them.' },
  ],
  hints: [
    'Without the waiting, which of two chores that follow each other should come first? Work out what changes when they swap. You only need their minutes and prices.',
    'Now look at the most urgent chore of all. What can lie between it and the chore it waits for, in a best order?',
    'Two chores that certainly follow each other are like one. What are its minutes, its price, and whom does it wait for?',
  ],
  asks: {
    views: { tree: TREE, plan: PLAN },
    *steps(input) {
      const { minutes } = input, draw = (say, order, tone = {}, marks = {}) => ({ say, tree: plainTree(input, marks), plan: planOf(minutes, order, tone) })
      yield draw('Six chores, from A to F. B takes 4 minutes and costs 6 euros a minute until it is finished. It waits for A.', [], {}, { now: [1] })
      yield draw('D costs the most, but it cannot come first. A must be finished before, and takes 3 minutes.', [0, 3], { now: [1] }, { now: [3], pair: [0] })
      yield draw('D is finished after 7 minutes, so it costs 7 · 7 = 49 euros. With B, E, C and F behind it the loss is 315.', [0, 3, 1, 4, 2, 5], { now: [1] }, { now: [3] })
      yield draw('D before B looks right, because it costs more a minute. But C and E wait for B, and they are urgent too.', [0, 3, 1, 4, 2, 5], { bad: [1] }, { bad: [3], pair: [2, 4] })
      yield draw('With D near the end the loss is 310, and no order costs less. Asked for is only this number.', [0, 1, 4, 2, 3, 5], { good: [0, 1, 2, 3, 4, 5] })
    },
  },
  hidden: [
    { name: 'One chore only', in: { minutes: [5], price: [7], after: [-1] }, breaks: 'Counting until a chore begins. The price is paid until it is finished, so this one costs 35 euros.' },
    { name: 'Short but cheap', in: { minutes: [3, 4, 3], price: [6, 6, 1], after: [-1, 0, 0] }, breaks: 'Doing the shorter chore first. It takes 3 minutes and not 4, but the other one costs six times as much a minute.', catches: ['The shortest chore first'] },
    { name: 'Dear but long', in: { minutes: [3, 1, 2], price: [6, 2, 3], after: [-1, 0, 0] }, breaks: 'Doing the dearer chore first. It costs 3 euros and not 2, but it keeps the other one waiting twice as long.', catches: ['The highest price first'] },
    { name: 'Almost equally urgent', in: { minutes: [1, 4, 3], price: [2, 1, 2], after: [-1, 0, 0] }, breaks: 'Dividing whole numbers. 1 / 4 and 2 / 3 both become 0, and then the order is left to chance.', catches: ['Divides without the part after the point'] },
    { name: 'The dull one in front', in: { minutes: [1, 2, 3, 2], price: [1, 4, 2, 2], after: [-1, 2, 0, 0] }, breaks: 'Looking only at the chores that may begin now. Chore 2 is dull, but the urgent chore 1 waits for it.', catches: ['The most urgent of those that may begin'] },
    { name: 'A dull one behind a dull one', in: { minutes: [1, 3, 1, 2], price: [5, 1, 4, 3], after: [-1, 2, 0, 0] }, breaks: 'Judging a chore by everything that waits for it. Chore 2 alone is urgent, and only the long chore 1 behind it spoils the average.', catches: ['Counts everything that waits behind'] },
    { name: 'Three in a row', in: { minutes: [1, 4, 3], price: [3, 2, 1], after: [-1, 0, 1] }, breaks: 'Forgetting that the chore before has melted already. Chore 2 has 5 minutes before it then, not the 4 of chore 1.', catches: ['Forgets that the chore before has melted'] },
    { name: 'Urgent, but locked in', in: { minutes: [1, 2, 9], price: [1, 5, 1], after: [-1, 2, 0] }, breaks: 'Sorting all chores and not looking at who waits for whom. The urgent chore 1 has to wait for the 9 minutes of chore 2.', catches: ['Sorts as if nobody had to wait'] },
    { name: 'All equally urgent', in: { minutes: [2, 4, 1, 3, 5], price: [4, 8, 2, 6, 10], after: [-1, 0, 1, 0, 3] }, breaks: 'A comparison that gets stuck when prices for each minute are equal. Every order costs the same here.' },
    { name: 'A few hundred chores', size: 300, make: 'random', breaks: 'Whatever is right only for small trees. The chains and the heap have to agree here.', catches: ['every-order', 'The most urgent of those that may begin', 'Counts everything that waits behind', 'Divides without the part after the point', 'Forgets that the chore before has melted'] },
    { name: 'Largest size, by chance', size: 100000, make: (r, n) => ({ minutes: r.ints(n, 1, 1000), price: r.ints(n, 1, 1000), after: treeOf(r, n, (q, k) => (q.chance(0.995) ? k - 1 : q.int(0, k - 1))).after }), breaks: 'Trying the orders, or searching the most urgent chore among all of them in each step.', catches: ['every-order', 'Compares products in 32 bits'] },
    { name: 'Largest size, one long chain', size: 100000, make(r, n) { const { after } = treeOf(r, n, (_, k) => k - 1); return { minutes: Array(n).fill(1000), price: Array(n).fill(1000), after } }, want: ({ after }) => { const n = after.length; return (1000000 * n * (n + 1)) / 2 }, breaks: 'A function that calls itself for each chore below, and sums in 32 bits. The loss is 5,000,050,000,000,000.', catches: ['every-order'] },
    { name: 'Largest size, many behind a chain', size: 100000, make: behindOne, breaks: 'Handing a melted chore on from one to the next without a shortcut. Half of all chores form one chain, and most of the others walk up the whole of it: 2 billion steps.', catches: ['every-order', 'Compares products in 32 bits'] },
    { name: 'Largest size, many chains', size: 100000, make: manyChains, breaks: 'Comparing price times minutes in 32 bits. Each of the 316 chains melts into one block, and for two blocks such a product passes 10,000,000,000.', catches: ['every-order', 'Compares products in 32 bits'] },
    { name: 'Largest size, all wait for the first', size: 100000, make: (r, n) => ({ minutes: r.ints(n, 1, 1000), price: r.ints(n, 1, 1000), after: range(0, n).map((i) => (i ? 0 : -1)) }), want({ minutes, price }) { const o = range(1, minutes.length).sort((a, b) => price[b] * minutes[a] - price[a] * minutes[b]); let t = minutes[0], all = t * price[0]; for (const i of o) { t += minutes[i]; all += t * price[i] } return all }, breaks: 'Going through all chores that may begin in each step. After the first one that is every chore there is.', catches: ['every-order'] },
  ],
  random(r, n = r.int(1, 7)) {
    const top = n > 7 ? 1000 : 9
    return { minutes: r.ints(n, 1, n > 7 ? 1000 : 5), price: r.ints(n, 1, top), after: treeOf(r, n, (q, k) => (q.chance(0.5) ? k - 1 : q.int(0, k - 1))).after }
  },
  worst: (n) => ({ minutes: range(0, n).map((i) => 1 + ((i * 7919) % 1000)), price: range(0, n).map((i) => 1 + ((i * 104729) % 1000)), after: range(0, n).map((i) => (i ? (i - 1) >> 1 : -1)) }),

  approaches: [
    {
      id: 'every-order',
      name: 'Try every order that is allowed',
      time: 'O(n!)', space: 'O(n)',
      cost: 'When all chores wait only for the first one, each order of the others is allowed. For 11 chores that is 3.6 million orders, and with each further one it gets many times more.',
      idea: [
        'After each chore there are some that may begin: those whose chore before is finished. Take each of them as the next one in turn, and go on from there.',
        'Carry the time along. When a chore is finished at minute t, it costs its price times t, whatever comes later.',
      ],
      right: 'An order is allowed exactly when each chore comes after the one it waits for, and the search takes only such chores, and all of them. So it goes through every allowed order once.',
      use: 'For up to nine chores, and as a check for faster ways.',
      views: { tree: TREE, plan: PLAN },
      *steps(input) {
        const { minutes, price, after } = input, n = minutes.length, done = Array(n).fill(false)
        const go = (left, time) => {
          if (!left) return { loss: 0, order: [], count: 1 }
          let best = { loss: Infinity }, count = 0
          for (let i = 0; i < n; i++) {
            if (done[i] || (after[i] >= 0 && !done[after[i]])) continue
            done[i] = true
            const t = time + minutes[i], sub = go(left - 1, t)
            count += sub.count
            if (price[i] * t + sub.loss < best.loss) best = { loss: price[i] * t + sub.loss, order: [i, ...sub.order] }
            done[i] = false
          }
          return { ...best, count }
        }
        const first = price[0] * minutes[0]
        yield { at: 'pick', say: `A has to be the first chore. It is finished after ${minutes[0]} ${minutes[0] === 1 ? 'minute' : 'minutes'} and costs ${first}.`, vars: {}, tree: plainTree(input, { now: [0] }), plan: planOf(minutes, [0]) }
        done[0] = true
        let best = n === 1 ? { loss: first, order: [0] } : { loss: Infinity }, total = n === 1 ? 1 : 0
        for (let i = 1; i < n; i++) {
          if (after[i] !== 0) continue
          done[i] = true
          const t = minutes[0] + minutes[i], sub = go(n - 2, t), loss = first + price[i] * t + sub.loss, order = [0, i, ...sub.order], better = loss < best.loss
          done[i] = false
          total += sub.count
          if (better) best = { loss, order }
          yield { at: 'pick', say: `${nameOf(i)} as the second one: ${sub.count === 1 ? 'one order' : `${sub.count} orders`}, the best is ${order.map(nameOf).join(', ')} with ${loss}${better ? '' : `. That is not less than ${best.loss}`}.`, vars: {}, tree: plainTree(input, { now: [i], kept: [0] }), plan: planOf(minutes, order, { now: [1] }) }
        }
        yield { at: 'end', say: `${total === 1 ? 'The only order' : `The best of all ${total} orders`} is ${best.order.map(nameOf).join(', ')}, and the loss is ${best.loss}.`, vars: {}, tree: plainTree(input), plan: planOf(minutes, best.order, { good: range(0, n) }) }
        return best.loss
      },
      code: {
        python: `
def lowest_loss(minutes, price, after):
    n = len(minutes)
    done = [False] * n

    def go(left, time):
        if left == 0:
            return 0
        best = float("inf")
        for i in range(n):
            if not done[i] and (after[i] < 0 or done[after[i]]):
                done[i] = True                         #@ pick
                finished = time + minutes[i]           #@ pick
                best = min(best, price[i] * finished + go(left - 1, finished))   #@ pick
                done[i] = False                        #@ pick
        return best                                    #@ end

    return go(n, 0)                                    #@ end
`,
        js: `
function lowestLoss(minutes, price, after) {
  const n = minutes.length, done = Array(n).fill(false);
  function go(left, time) {
    if (left === 0) return 0;
    let best = Infinity;
    for (let i = 0; i < n; i++) {
      if (done[i] || (after[i] >= 0 && !done[after[i]])) continue;
      done[i] = true;                                  //@ pick
      const finished = time + minutes[i];              //@ pick
      best = Math.min(best, price[i] * finished + go(left - 1, finished));   //@ pick
      done[i] = false;                                 //@ pick
    }
    return best;                                       //@ end
  }
  return go(n, 0);                                     //@ end
}
`,
        java: `
class Solution {
  static long lowestLoss(int[] minutes, int[] price, int[] after) {
    int n = minutes.length;
    return go(minutes, price, after, new boolean[n], n, 0);   //@ end
  }

  static long go(int[] minutes, int[] price, int[] after, boolean[] done,
                 int left, long time) {
    if (left == 0) return 0;
    long best = Long.MAX_VALUE;
    for (int i = 0; i < done.length; i++) {
      if (done[i] || (after[i] >= 0 && !done[after[i]])) continue;
      done[i] = true;                                  //@ pick
      long finished = time + minutes[i];               //@ pick
      long rest = go(minutes, price, after, done, left - 1, finished);   //@ pick
      best = Math.min(best, price[i] * finished + rest);   //@ pick
      done[i] = false;                                 //@ pick
    }
    return best;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

struct Search {
  const vector<int>&minutes, &price, &after;
  vector<char> done;

  long long go(int left, long long time) {
    if (left == 0) return 0;
    long long best = LLONG_MAX;
    for (size_t i = 0; i < done.size(); i++) {
      if (done[i] || (after[i] >= 0 && !done[after[i]])) continue;
      done[i] = true;                                  //@ pick
      long long finished = time + minutes[i];          //@ pick
      best = min(best, price[i] * finished + go(left - 1, finished));   //@ pick
      done[i] = false;                                 //@ pick
    }
    return best;                                       //@ end
  }
};

long long lowestLoss(const vector<int>& minutes, const vector<int>& price,
                     const vector<int>& after) {
  Search search{minutes, price, after, vector<char>(minutes.size(), false)};
  return search.go(minutes.size(), 0);                 //@ end
}
`,
      },
    },
    {
      id: 'chains-from-the-leaves',
      name: 'Chains of chores, from the leaves upwards',
      time: 'O(n log² n)', space: 'O(n)',
      cost: 'Each block lies in a heap. Where several heaps meet, the smaller one is poured into the larger one, so a block moves at most 17 times with 100,000 chores. Each move is one step into a heap.',
      idea: [
        'A chore that is finished saves its price from then on. So price divided by minutes says how **urgent** it is, and without any waiting the most urgent chore comes first.',
        'Solve each part of the tree by itself, the lowest first. The answer for a part is a chain of blocks that get less and less urgent. Blocks of different branches do not know each other, so chains are mixed by their urgency.',
        'Then comes the chore on top of them. It has to be the first, however dull it is. If the block behind it is more urgent, nothing will ever be put between the two, so they become one block with the sum of both prices and minutes. Go on until the next block is less urgent.',
      ],
      right: 'In a falling chain nothing can be gained by a swap inside. If a block behind is more urgent than the one before and may not pass it, then whatever could be put between them belongs rather before or behind both: one of the two swaps never costs more. So the two stay together, and as one block they again obey the rule for two that follow each other.',
      use: 'When the answer is wanted for every part of the tree, because each chain is ready before its parent needs it.',
      views: { tree: TREE, chain: { type: 'grid', label: 'chain below this chore, this one first' } },
      *steps(input) {
        const { minutes, price, after } = input, n = minutes.length, kids = kidsOf(after), order = [0], lists = minutes.map(() => [])
        for (let k = 0; k < order.length; k++) order.push(...kids[order[k]])
        let loss = sum(minutes.map((m, i) => m * price[i]))
        const label = (b) => b.of.map(nameOf).join(''), ready = new Set()
        const grid = (list, tone = {}) => ({ rows: [list.map(label), list.map((b) => b.worth), list.map((b) => b.time), list.map((b) => rate(b.worth, b.time))], left: ['block', 'price', 'minutes', 'urgent'], tone })
        const marks = (i) => ({ now: [i], kept: [...ready].filter((k) => k !== i) })
        yield { at: 'begin', say: `Whatever the order is, each chore costs its own minutes. Together that is ${loss}. What is still missing is the waiting.`, vars: { loss }, tree: plainTree(input), chain: grid([]) }
        for (const i of order.reverse()) {
          const list = kids[i].flatMap((k) => lists[k]).sort((a, b) => b.worth / b.time - a.worth / a.time), block = { of: [i], time: minutes[i], worth: price[i] }, took = []
          while (list.length && list[0].worth / list[0].time > block.worth / block.time) {
            const b = list.shift()
            loss += b.worth * block.time
            took.push(`${label(b)} waits ${block.time} minutes for ${b.worth}`)
            block.time += b.time; block.worth += b.worth; block.of.push(...b.of)
          }
          lists[i] = [block, ...list]; ready.add(i)
          const say = !kids[i].length ? `Nothing waits for ${nameOf(i)}. Its chain is ${nameOf(i)} alone, with ${price[i]} / ${minutes[i]} = ${rate(price[i], minutes[i])}.`
            : took.length ? `${nameOf(i)} comes first, with ${rate(price[i], minutes[i])}. More urgent ones behind it join it: ${took.join(', ')} euros.`
              : `${nameOf(i)} comes first, and it is more urgent than all behind it. Nothing melts.`
          yield { at: [...(took.length ? ['absorb'] : []), 'lay'], say, vars: { loss }, tree: plainTree(input, marks(i)), chain: grid(lists[i], { now: range(0, 4).map((r) => [r, 0]) }) }
        }
        let clock = 0
        const waits = []
        for (const b of lists[0]) { if (clock) waits.push(`${clock} · ${b.worth}`); loss += b.worth * clock; clock += b.time }
        yield { at: 'order', say: waits.length ? `The blocks follow each other in this chain, and the later ones wait for the earlier ones: ${waits.join(' + ')}. The loss is ${loss}.` : `Everything is one block, so nothing has to wait any more. The loss is ${loss}.`, vars: { loss }, tree: plainTree(input), chain: grid(lists[0], { good: lists[0].map((_, k) => [0, k]) }) }
        return loss
      },
      code: {
        python: `
from heapq import heappush, heappop

def lowest_loss(minutes, price, after):
    n = len(minutes)
    below, order = [[] for _ in range(n)], [0]
    for i in range(1, n):
        below[after[i]].append(i)
    for i in order:
        order.extend(below[i])
    loss = sum(m * p for m, p in zip(minutes, price))  #@ begin
    chains = [[] for _ in range(n)]                    #@ begin
    for i in reversed(order):
        chain, time, worth = chains[i], minutes[i], price[i]
        while chain and -chain[0][0] > worth / time:
            _, t, w = heappop(chain)                   #@ absorb
            loss += w * time                           #@ absorb
            time += t                                  #@ absorb
            worth += w                                 #@ absorb
        heappush(chain, (-worth / time, time, worth))  #@ lay
        if i > 0:
            other, chains[i] = chains[after[i]], []
            if len(other) < len(chain):
                other, chain = chain, other
            for block in chain:
                heappush(other, block)
            chains[after[i]] = other
    clock = 0                                          #@ order
    while chains[0]:                                   #@ order
        _, t, w = heappop(chains[0])                   #@ order
        loss += w * clock                              #@ order
        clock += t                                     #@ order
    return loss                                        #@ order
`,
        js: `
function lowestLoss(minutes, price, after) {
  const n = minutes.length, below = minutes.map(() => []), order = [0];
  for (let i = 1; i < n; i++) below[after[i]].push(i);
  for (let k = 0; k < order.length; k++) for (const i of below[order[k]]) order.push(i);
  let loss = 0, clock = 0;
  for (let i = 0; i < n; i++) loss += minutes[i] * price[i];   //@ begin
  const chains = minutes.map(() => []);                //@ begin
  for (let k = n - 1; k >= 0; k--) {
    const i = order[k];
    let chain = chains[i], time = minutes[i], worth = price[i];
    while (chain.length > 0 && chain[0][0] > worth / time) {
      const [, t, w] = take(chain);                    //@ absorb
      loss += w * time;                                //@ absorb
      time += t;                                       //@ absorb
      worth += w;                                      //@ absorb
    }
    add(chain, [worth / time, time, worth]);           //@ lay
    if (i === 0) break;
    let other = chains[after[i]];
    chains[i] = [];
    if (other.length < chain.length) [other, chain] = [chain, other];
    for (const block of chain) add(other, block);
    chains[after[i]] = other;
  }
  while (chains[0].length > 0) {                       //@ order
    const [, t, w] = take(chains[0]);                  //@ order
    loss += w * clock;                                 //@ order
    clock += t;                                        //@ order
  }
  return loss;                                         //@ order
}

function add(heap, entry) {
  let i = heap.length;
  heap.push(entry);
  while (i > 0) {
    const up = (i - 1) >> 1;
    if (heap[up][0] >= entry[0]) break;
    heap[i] = heap[up];
    i = up;
  }
  heap[i] = entry;
}

function take(heap) {
  const top = heap[0], last = heap.pop(), n = heap.length;
  if (n === 0) return top;
  let i = 0;
  while (2 * i + 1 < n) {
    let kid = 2 * i + 1;
    if (kid + 1 < n && heap[kid + 1][0] > heap[kid][0]) kid++;
    if (heap[kid][0] <= last[0]) break;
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
  static int urgentFirst(long[] a, long[] b) {
    return Double.compare((double) b[1] / b[0], (double) a[1] / a[0]);
  }

  static long lowestLoss(int[] minutes, int[] price, int[] after) {
    int n = minutes.length, size = 1;
    int[] first = new int[n], next = new int[n], order = new int[n];
    Arrays.fill(first, -1);
    for (int i = 1; i < n; i++) {
      next[i] = first[after[i]];
      first[after[i]] = i;
    }
    for (int k = 0; k < n; k++) {
      for (int i = first[order[k]]; i >= 0; i = next[i]) order[size++] = i;
    }
    long loss = 0, clock = 0;
    for (int i = 0; i < n; i++) loss += minutes[i] * price[i];   //@ begin
    List<PriorityQueue<long[]>> chains = new ArrayList<>();   //@ begin
    for (int i = 0; i < n; i++) chains.add(null);      //@ begin
    for (int k = n - 1; k >= 0; k--) {
      int i = order[k];
      PriorityQueue<long[]> chain = chains.get(i);
      if (chain == null) chain = new PriorityQueue<>(Solution::urgentFirst);
      long time = minutes[i], worth = price[i];
      while (!chain.isEmpty()) {
        long[] block = chain.peek();
        if ((double) block[1] / block[0] <= (double) worth / time) break;
        chain.poll();                                  //@ absorb
        loss += block[1] * time;                       //@ absorb
        time += block[0];                              //@ absorb
        worth += block[1];                             //@ absorb
      }
      chain.add(new long[] {time, worth});             //@ lay
      chains.set(i, i == 0 ? chain : null);
      if (i == 0) break;
      PriorityQueue<long[]> other = chains.get(after[i]);
      if (other == null || other.size() < chain.size()) {
        PriorityQueue<long[]> larger = chain;
        chain = other;
        other = larger;
      }
      if (chain != null) other.addAll(chain);
      chains.set(after[i], other);
    }
    PriorityQueue<long[]> all = chains.get(0);
    while (!all.isEmpty()) {                           //@ order
      long[] block = all.poll();                       //@ order
      loss += block[1] * clock;                        //@ order
      clock += block[0];                               //@ order
    }
    return loss;                                       //@ order
  }
}
`,
        cpp: `
#include <array>
#include <queue>
#include <vector>
using namespace std;

struct Block {
  double urgent;
  long long time, worth;
  bool operator<(const Block& b) const { return urgent < b.urgent; }
};

long long lowestLoss(const vector<int>& minutes, const vector<int>& price,
                     const vector<int>& after) {
  const int n = minutes.size();
  vector<vector<int>> below(n);
  for (int i = 1; i < n; i++) below[after[i]].push_back(i);
  vector<int> order = {0};
  for (int k = 0; k < n; k++) {
    for (int i : below[order[k]]) order.push_back(i);
  }
  long long loss = 0, clock = 0;
  for (int i = 0; i < n; i++) loss += minutes[i] * price[i];   //@ begin
  vector<priority_queue<Block>> chains(n);             //@ begin
  for (int k = n - 1; k >= 0; k--) {
    const int i = order[k];
    auto& chain = chains[i];
    long long time = minutes[i], worth = price[i];
    while (!chain.empty() && chain.top().urgent > (double)worth / time) {
      Block block = chain.top();                       //@ absorb
      chain.pop();                                     //@ absorb
      loss += block.worth * time;                      //@ absorb
      time += block.time;                              //@ absorb
      worth += block.worth;                            //@ absorb
    }
    chain.push({(double)worth / time, time, worth});   //@ lay
    if (i == 0) break;
    auto& other = chains[after[i]];
    if (other.size() < chain.size()) swap(other, chain);
    for (; !chain.empty(); chain.pop()) other.push(chain.top());
  }
  for (; !chains[0].empty(); chains[0].pop()) {        //@ order
    loss += chains[0].top().worth * clock;             //@ order
    clock += chains[0].top().time;                     //@ order
  }
  return loss;                                         //@ order
}
`,
      },
    },
    {
      id: 'melt-the-most-urgent',
      name: 'Melt the most urgent chore into the one before',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'Each melting takes one chore away, so there are n − 1 of them. Each puts one new entry into the heap, and old entries are thrown away when they come up. So no more than 2n entries are ever in it.',
      idea: [
        'Take the chore that is the most urgent of all, wherever it lies in the tree. In some best order it stands directly behind the chore it waits for. So both can be glued together: one chore with the sum of the minutes and the sum of the prices.',
        'What waited for one of the two waits for the new one. The tree has one chore less, and the same question is there again. Go on until only one is left.',
        'With each melting the loss grows by price times minutes: the whole urgent block has to wait for the block before it. The heap may still have an old entry of a block that has grown since. Who is popped with other minutes than it has now is thrown away.',
      ],
      right: [
        'Say X is the most urgent, and in a best order some chores Y stand between X and the chore that X waits for. None of them is more urgent than X, and so all of Y together is not either. Swap X with the whole of Y: X saves its price for the minutes of Y, and Y pays its price for the minutes of X. Because X is at least as urgent, that is no loss.',
        'The swap is allowed, because X only waits for the chore before Y, and nobody in Y waited for X if it stood before it. So X can always follow directly, and the two are one from now on.',
      ],
      use: 'For one worker and rules that form a tree. With rules of any shape the question gets so hard that no fast way is known.',
      views: { tree: TREE, blocks: { type: 'grid', label: 'blocks, the most urgent first' } },
      *steps(input) {
        const { minutes, price, after } = input, n = minutes.length, time = [...minutes], worth = [...price], group = range(0, n), of = range(0, n).map((i) => [i])
        const find = (i) => { while (group[i] !== i) i = group[i]; return i }
        let loss = sum(minutes.map((m, i) => m * price[i]))
        const heap = range(1, n).map((i) => ({ i, size: time[i], key: worth[i] / time[i] })), label = (i) => of[i].map(nameOf).join('')
        const drawTree = (tone = {}) => {
          const kids = range(0, n).map(() => [])
          for (let i = 1; i < n; i++) if (group[i] === i) kids[find(after[i])].push(i)
          return { cells: range(0, n).map((i) => (of[i].length > 3 ? `${nameOf(i)}+${of[i].length - 1}` : label(i))), kids, root: 0, notes: Object.fromEntries(range(0, n).filter((i) => group[i] === i).map((i) => [i, `${time[i]}m ${worth[i]}€`])), tone }
        }
        const table = (now) => {
          const live = range(1, n).filter((i) => group[i] === i).sort((a, b) => worth[b] / time[b] - worth[a] / time[a])
          return { rows: [live.map(label), live.map((i) => rate(worth[i], time[i]))], left: ['block', 'urgent'], tone: { now: live.flatMap((i, k) => (i === now ? [[0, k], [1, k]] : [])) } }
        }
        yield { at: 'begin', say: `Each chore costs at least its price for its own minutes, ${loss} in all. Price by minutes says how urgent it is.`, vars: { loss }, tree: drawTree(), blocks: table() }
        while (heap.length) {
          heap.sort((a, b) => b.key - a.key || a.i - b.i)
          const { i, size, key } = heap.shift()
          if (group[i] !== i || time[i] !== size) { yield { at: 'pop', say: `The next entry is an old one of ${nameOf(i)}, with ${rate(Math.round(key * size), size)}. ${group[i] === i ? 'Its block has grown since' : 'It has melted since'}, so the entry is thrown away.`, vars: { loss }, tree: drawTree(), blocks: table() }; continue }
          const boss = find(after[i]), was = label(i), into = label(boss), before = time[boss]
          loss += worth[i] * before
          time[boss] += time[i]; worth[boss] += worth[i]; group[i] = boss; of[boss].push(...of[i])
          if (boss) heap.push({ i: boss, size: time[boss], key: worth[boss] / time[boss] })
          yield { at: ['pop', 'melt', ...(boss ? ['push'] : [])], say: `${was} is the most urgent, with ${rate(Math.round(key * size), size)}. It melts into ${into} and waits for its ${before} minutes: ${worth[i]} · ${before} = ${worth[i] * before} more.`, vars: { loss }, tree: drawTree({ now: [boss] }), blocks: table(boss) }
        }
        yield { at: 'end', say: `One chore is left, and it holds the best order: ${of[0].map(nameOf).join(', ')}. The loss is ${loss}.`, vars: { loss }, tree: drawTree({ good: [0] }), blocks: table() }
        return loss
      },
      code: {
        python: `
from heapq import heapify, heappush, heappop

def lowest_loss(minutes, price, after):
    n = len(minutes)
    time, worth, group = minutes[:], price[:], list(range(n))   #@ begin
    loss = sum(m * p for m, p in zip(minutes, price))  #@ begin
    heap = [(-price[i] / minutes[i], i, minutes[i]) for i in range(1, n)]   #@ begin
    heapify(heap)                                      #@ begin
    while heap:
        _, i, size = heappop(heap)                     #@ pop
        if group[i] == i and time[i] == size:
            boss = after[i]                            #@ melt
            while group[boss] != boss:
                group[boss] = group[group[boss]]
                boss = group[boss]
            loss += worth[i] * time[boss]              #@ melt
            time[boss] += time[i]                      #@ melt
            worth[boss] += worth[i]                    #@ melt
            group[i] = boss                            #@ melt
            if boss > 0:
                heappush(heap, (-worth[boss] / time[boss], boss, time[boss]))   #@ push
    return loss                                        #@ end
`,
        js: `
function lowestLoss(minutes, price, after) {
  const n = minutes.length, time = [...minutes], worth = [...price];   //@ begin
  const group = minutes.map((_, i) => i), heap = [];   //@ begin
  let loss = 0;                                        //@ begin
  for (let i = 0; i < n; i++) loss += minutes[i] * price[i];   //@ begin
  for (let i = 1; i < n; i++) add(heap, [price[i] / minutes[i], i, minutes[i]]);   //@ begin
  while (heap.length > 0) {
    const [, i, size] = take(heap);                    //@ pop
    if (group[i] !== i || time[i] !== size) continue;
    let boss = after[i];                               //@ melt
    while (group[boss] !== boss) {
      group[boss] = group[group[boss]];
      boss = group[boss];
    }
    loss += worth[i] * time[boss];                     //@ melt
    time[boss] += time[i];                             //@ melt
    worth[boss] += worth[i];                           //@ melt
    group[i] = boss;                                   //@ melt
    if (boss > 0) {
      add(heap, [worth[boss] / time[boss], boss, time[boss]]);   //@ push
    }
  }
  return loss;                                         //@ end
}

function add(heap, entry) {
  let i = heap.length;
  heap.push(entry);
  while (i > 0) {
    const up = (i - 1) >> 1;
    if (heap[up][0] >= entry[0]) break;
    heap[i] = heap[up];
    i = up;
  }
  heap[i] = entry;
}

function take(heap) {
  const top = heap[0], last = heap.pop(), n = heap.length;
  if (n === 0) return top;
  let i = 0;
  while (2 * i + 1 < n) {
    let kid = 2 * i + 1;
    if (kid + 1 < n && heap[kid + 1][0] > heap[kid][0]) kid++;
    if (heap[kid][0] <= last[0]) break;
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
  static long lowestLoss(int[] minutes, int[] price, int[] after) {
    int n = minutes.length;
    long[] time = new long[n], worth = new long[n];    //@ begin
    int[] group = new int[n];                          //@ begin
    PriorityQueue<long[]> heap = new PriorityQueue<>((a, b) ->   //@ begin
        Double.compare((double) b[2] / b[1], (double) a[2] / a[1]));   //@ begin
    long loss = 0;                                     //@ begin
    for (int i = 0; i < n; i++) {                      //@ begin
      time[i] = minutes[i];                            //@ begin
      worth[i] = price[i];                             //@ begin
      group[i] = i;                                    //@ begin
      loss += time[i] * worth[i];                      //@ begin
      if (i > 0) heap.add(new long[] {i, time[i], worth[i]});   //@ begin
    }
    while (!heap.isEmpty()) {
      long[] top = heap.poll();                        //@ pop
      int i = (int) top[0];                            //@ pop
      if (group[i] != i || time[i] != top[1]) continue;
      int boss = after[i];                             //@ melt
      while (group[boss] != boss) {
        group[boss] = group[group[boss]];
        boss = group[boss];
      }
      loss += worth[i] * time[boss];                   //@ melt
      time[boss] += time[i];                           //@ melt
      worth[boss] += worth[i];                         //@ melt
      group[i] = boss;                                 //@ melt
      if (boss > 0) {
        heap.add(new long[] {boss, time[boss], worth[boss]});   //@ push
      }
    }
    return loss;                                       //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <tuple>
#include <vector>
using namespace std;

long long lowestLoss(const vector<int>& minutes, const vector<int>& price,
                     const vector<int>& after) {
  const int n = minutes.size();
  vector<long long> time(minutes.begin(), minutes.end());   //@ begin
  vector<long long> worth(price.begin(), price.end());   //@ begin
  vector<int> group(n);                                //@ begin
  priority_queue<tuple<double, int, long long>> heap;  //@ begin
  long long loss = 0;                                  //@ begin
  for (int i = 0; i < n; i++) {                        //@ begin
    group[i] = i;                                      //@ begin
    loss += time[i] * worth[i];                        //@ begin
    if (i > 0) heap.push({(double)worth[i] / time[i], i, time[i]});   //@ begin
  }
  while (!heap.empty()) {
    auto [urgent, i, size] = heap.top();               //@ pop
    heap.pop();                                        //@ pop
    if (group[i] != i || time[i] != size) continue;
    int boss = after[i];                               //@ melt
    while (group[boss] != boss) {
      group[boss] = group[group[boss]];
      boss = group[boss];
    }
    loss += worth[i] * time[boss];                     //@ melt
    time[boss] += time[i];                             //@ melt
    worth[boss] += worth[i];                           //@ melt
    group[i] = boss;                                   //@ melt
    if (boss > 0) {
      heap.push({(double)worth[boss] / time[boss], boss, time[boss]});   //@ push
    }
  }
  return loss;                                         //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'The most urgent of those that may begin',
      js: `
function lowestLoss(minutes, price, after) {
  const n = minutes.length, done = Array(n).fill(false);
  let time = 0, loss = 0;
  for (let k = 0; k < n; k++) {
    let best = -1;
    for (let i = 0; i < n; i++) {
      if (done[i] || (after[i] >= 0 && !done[after[i]])) continue;
      if (best < 0 || price[i] * minutes[best] > price[best] * minutes[i]) best = i;
    }
    done[best] = true;
    time += minutes[best];
    loss += price[best] * time;
  }
  return loss;
}
`,
    },
    {
      name: 'The shortest chore first',
      js: `
function lowestLoss(minutes, price, after) {
  const n = minutes.length, done = Array(n).fill(false);
  let time = 0, loss = 0;
  for (let k = 0; k < n; k++) {
    let best = -1;
    for (let i = 0; i < n; i++) {
      if (done[i] || (after[i] >= 0 && !done[after[i]])) continue;
      if (best < 0 || minutes[i] < minutes[best]) best = i;
    }
    done[best] = true;
    time += minutes[best];
    loss += price[best] * time;
  }
  return loss;
}
`,
    },
    {
      name: 'The highest price first',
      js: `
function lowestLoss(minutes, price, after) {
  const n = minutes.length, done = Array(n).fill(false);
  let time = 0, loss = 0;
  for (let k = 0; k < n; k++) {
    let best = -1;
    for (let i = 0; i < n; i++) {
      if (done[i] || (after[i] >= 0 && !done[after[i]])) continue;
      if (best < 0 || price[i] > price[best]) best = i;
    }
    done[best] = true;
    time += minutes[best];
    loss += price[best] * time;
  }
  return loss;
}
`,
    },
    {
      name: 'Sorts as if nobody had to wait',
      js: `
function lowestLoss(minutes, price) {
  const order = minutes.map((_, i) => i).sort((a, b) => price[b] * minutes[a] - price[a] * minutes[b]);
  let time = 0, loss = 0;
  for (const i of order) {
    time += minutes[i];
    loss += price[i] * time;
  }
  return loss;
}
`,
    },
    {
      name: 'Counts everything that waits behind',
      js: `
function lowestLoss(minutes, price, after) {
  const n = minutes.length, below = minutes.map(() => []), order = [0];
  for (let i = 1; i < n; i++) below[after[i]].push(i);
  for (let k = 0; k < order.length; k++) order.push(...below[order[k]]);
  const all = [...minutes], worth = [...price], done = Array(n).fill(false);
  for (let k = n - 1; k > 0; k--) {
    all[after[order[k]]] += all[order[k]];
    worth[after[order[k]]] += worth[order[k]];
  }
  let time = 0, loss = 0;
  for (let k = 0; k < n; k++) {
    let best = -1;
    for (let i = 0; i < n; i++) {
      if (done[i] || (after[i] >= 0 && !done[after[i]])) continue;
      if (best < 0 || worth[i] * all[best] > worth[best] * all[i]) best = i;
    }
    done[best] = true;
    time += minutes[best];
    loss += price[best] * time;
  }
  return loss;
}
`,
    },
    {
      name: 'Divides without the part after the point',
      js: `
function lowestLoss(minutes, price, after) {
  const n = minutes.length, time = [...minutes], worth = [...price], group = minutes.map((_, i) => i);
  let loss = 0;
  for (let i = 0; i < n; i++) loss += minutes[i] * price[i];
  for (let k = 1; k < n; k++) {
    let best = -1;
    for (let i = 1; i < n; i++) {
      if (group[i] !== i) continue;
      if (best < 0 || Math.floor(worth[i] / time[i]) > Math.floor(worth[best] / time[best])) best = i;
    }
    let boss = after[best];
    while (group[boss] !== boss) boss = group[boss];
    loss += worth[best] * time[boss];
    time[boss] += time[best];
    worth[boss] += worth[best];
    group[best] = boss;
  }
  return loss;
}
`,
    },
    {
      name: 'Forgets that the chore before has melted',
      js: `
function lowestLoss(minutes, price, after) {
  const n = minutes.length, time = [...minutes], worth = [...price], melted = Array(n).fill(false);
  let loss = 0;
  for (let i = 0; i < n; i++) loss += minutes[i] * price[i];
  for (let k = 1; k < n; k++) {
    let best = -1;
    for (let i = 1; i < n; i++) {
      if (!melted[i] && (best < 0 || worth[i] * time[best] > worth[best] * time[i])) best = i;
    }
    const boss = after[best];
    loss += worth[best] * time[boss];
    time[boss] += time[best];
    worth[boss] += worth[best];
    melted[best] = true;
  }
  return loss;
}
`,
    },
    {
      name: 'Compares products in 32 bits',
      js: `
function lowestLoss(minutes, price, after) {
  const n = minutes.length, time = [...minutes], worth = [...price], group = minutes.map((_, i) => i), heap = [];
  let loss = 0;
  for (let i = 0; i < n; i++) loss += minutes[i] * price[i];
  for (let i = 1; i < n; i++) add(heap, [worth[i], time[i], i]);
  while (heap.length > 0) {
    const [, size, i] = take(heap);
    if (group[i] !== i || time[i] !== size) continue;
    let boss = after[i];
    while (group[boss] !== boss) {
      group[boss] = group[group[boss]];
      boss = group[boss];
    }
    loss += worth[i] * time[boss];
    time[boss] += time[i];
    worth[boss] += worth[i];
    group[i] = boss;
    if (boss > 0) add(heap, [worth[boss], time[boss], boss]);
  }
  return loss;
}

function over(a, b) {
  return Math.imul(a[0], b[1]) > Math.imul(b[0], a[1]);
}

function add(heap, entry) {
  let i = heap.length;
  heap.push(entry);
  while (i > 0) {
    const up = (i - 1) >> 1;
    if (!over(entry, heap[up])) break;
    heap[i] = heap[up];
    i = up;
  }
  heap[i] = entry;
}

function take(heap) {
  const top = heap[0], last = heap.pop(), n = heap.length;
  if (n === 0) return top;
  let i = 0;
  while (2 * i + 1 < n) {
    let kid = 2 * i + 1;
    if (kid + 1 < n && over(heap[kid + 1], heap[kid])) kid++;
    if (!over(heap[kid], last)) break;
    heap[i] = heap[kid];
    i = kid;
  }
  heap[i] = last;
  return top;
}
`,
    },
  ],
  mistakes: [
    { title: 'Seeing only what may begin now', text: 'A dull chore can be the door to an urgent one. Whoever compares only the chores that may begin leaves it for the end, and the urgent one behind it waits all that time.', wrong: 'The most urgent of those that may begin', shows: { minutes: [1, 2, 3, 2], price: [1, 4, 2, 2], after: [-1, 2, 0, 0] } },
    { title: 'Judging by everything behind', text: 'The average over all that waits for a chore says too little. After the urgent ones something else may come in between, so the dull rest does not belong to the block.', wrong: 'Counts everything that waits behind', shows: { minutes: [1, 3, 1, 2], price: [5, 1, 4, 3], after: [-1, 2, 0, 0] } },
    { title: 'Melting into a chore that is gone', text: 'The chore before may have melted long ago. Then its block counts, with all its minutes. Union-find leads from a chore to its block in a few steps.', wrong: 'Forgets that the chore before has melted', shows: { minutes: [1, 4, 3], price: [3, 2, 1], after: [-1, 0, 1] } },
    { title: 'Dividing whole numbers', text: 'In Java and C++ 1 / 4 and 2 / 3 are both 0. Divide as `double`, or compare the two products, price of one times minutes of the other. For whole blocks these need 64 bits.', wrong: 'Divides without the part after the point', shows: { minutes: [1, 4, 3], price: [2, 1, 2], after: [-1, 0, 0] } },
  ],
  questions: [
    { q: 'Is a `double` exact enough here?', a: 'Yes, within these limits. Two different fractions differ by at least one part in the product of a price and the minutes of the other, and that product stays below 2.5 · 10 to the power of 15. A `double` tells parts of 4.5 · 10 to the power of 15 apart. With larger numbers compare products in 128 bits.' },
    { q: 'How do I return the order itself?', a: 'Keep a list for each block and hang the list of the melted block behind the other one. With a pointer to the last entry that is one step each time, and at the end the list of chore 0 is the order.' },
    { q: 'What if a chore waits for two others?', a: 'Then the rules are no tree any more, and the melting fails, because it is not clear with which of the two a chore belongs together. For rules of any shape no fast way is known. Only special shapes can still be done.' },
    { q: 'What if all prices are equal?', a: 'Then the sum of all finishing times counts. It is still not enough to take the shortest chore that may begin. A long one can be the door to many short ones, and the melting takes care of that in the same way.' },
  ],
  related: ['order-tasks-with-weights', 'best-choice-when-parents-come-first', 'courses-before-their-deadline', 'join-thousands-of-neighbouring-piles'],
}
