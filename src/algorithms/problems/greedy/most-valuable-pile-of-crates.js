const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sum = (xs) => xs.reduce((a, b) => a + b, 0)
const bySum = (crates) => range(0, crates.length).sort((a, b) => crates[a][0] + crates[a][1] - crates[b][0] - crates[b][1])
// For the largest tests: the same answer from the other side. best[r] is for piles that still carry r kilos on top
function fromTheGround(crates) {
  const order = bySum(crates).reverse().map((i) => crates[i]), best = Array(10001).fill(-1)
  for (const [w, s, v] of order) {
    for (let r = w; r <= 10000; r++) if (best[r] >= 0) { const q = Math.min(s, r - w); if (best[r] + v > best[q]) best[q] = best[r] + v }
    if (v > best[s]) best[s] = v
  }
  return best.reduce((a, b) => Math.max(a, b))
}
const nameOf = (i) => 'ABCDEFGHIJ'[i] ?? `${i}`
const CRATES = { type: 'grid', label: 'crates' }
const PILE = { type: 'grid', label: 'pile, from the top down' }
const crateGrid = (crates, order, tone = {}, sums = false) => ({ rows: [order.map((i) => crates[i][0]), order.map((i) => crates[i][1]), ...(sums ? [order.map((i) => crates[i][0] + crates[i][1])] : []), order.map((i) => crates[i][2])], left: ['weight', 'carries', ...(sums ? ['sum'] : []), 'value'], top: order.map(nameOf), tone })
const column = (k, rows = 3) => range(0, rows).map((r) => [r, k])
function pileGrid(crates, pile, size, tone) {
  const fill = (xs) => range(0, size).map((i) => xs[i] ?? ''), load = pile.map((_, k) => sum(pile.slice(0, k).map((i) => crates[i][0])))
  const bad = pile.flatMap((i, k) => (load[k] > crates[i][1] ? [[1, k], [2, k]] : []))
  return { rows: [fill(pile.map(nameOf)), fill(load), fill(pile.map((i) => crates[i][1]))], left: ['crate', 'load', 'carries'], tone: tone ?? { good: pile.map((_, k) => [0, k]), bad } }
}

export default {
  rank: 22003,
  title: 'The most valuable pile of crates',
  known: ['Box stacking by weight and strength', 'Knapsack with an exchange argument'],
  also: ['tower of blocks', 'stacking boxes with strength', 'sort by weight plus strength', 'greedy order then knapsack'],
  level: 'hard',
  sections: ['dp-grids', 'sorting'],
  parts: { greedy: 'sort-and-pair', 'dp-grids': 'knapsack', sorting: 'custom-order' },
  tags: ['greedy', 'dynamic programming', 'sorting'],
  topics: ['dp-knapsack', 'sorting'],
  about: 'Each crate has a weight, a value, and a load it can carry. Choose some and pile them up so that none breaks and the pile is worth the most.',

  task: [
    'A lorry has room for one single pile of crates. Each crate is given as `[weight, carries, value]`: what it weighs, how much weight may lie on top of it, and what the goods in it are worth.',
    'Choose some crates and decide in which order they are piled up. No crate may have more weight above it than it can carry. All crates above it count, not only the next one.',
    'Return the largest value that a pile can have. The height does not matter, and every crate exists once.',
  ],
  call: {
    name: 'bestPile',
    takes: { crates: { type: 'int[][]', label: 'Crates: weight, carries, value', min: 0, max: 1000000000, least: 1, upTo: 1000, most: 6 } },
    gives: 'long',
    valid({ crates }) {
      const odd = crates.find((c) => c.length !== 3 || c[0] < 1 || c[0] > 10000 || c[1] > 10000 || c[2] < 1)
      if (odd) return `[${odd.join(', ')}] is no crate. Write a weight from 1 to 10,000, a load from 0 to 10,000 and a value of 1 or more.`
    },
  },
  examples: [
    { in: { crates: [[3, 5, 7], [2, 0, 6], [3, 4, 9], [1, 6, 6], [1, 2, 4]] }, out: 26, why: 'From the top down: the last crate, then the third, the fourth and the first. The weight above them is 0, 1, 4 and 5, and that is just what the first one carries. The values are 4 + 9 + 6 + 7.' },
    { in: { crates: [[4, 2, 5], [6, 3, 8]] }, out: 8, why: 'Neither of the two carries the other one. So only the better one goes on the lorry.' },
    { in: { crates: [[9, 3, 2], [2, 5, 2]] }, out: 4, why: 'The crate that carries less lies below. The other way round it would need to carry 9.' },
  ],
  limits: [
    { is: '1 to 1,000 crates', so: 'There are far too many piles to try them, even without the question of the order.' },
    { is: 'A crate weighs at most ten thousand, and carries at most as much', so: 'The weight above a crate that holds is never more than 10,000. So a row with a cell for each weight is small.' },
    { is: 'Value from 1 to 1,000,000,000', so: 'A thousand of them are 10 to the power of 12. Add in 64 bits.' },
  ],
  hints: [
    'If you knew the order from top to bottom, each crate would only be a question of taking it or not. What would you have to remember about the crates above?',
    'Take two crates that lie directly on each other. The weight above both stays the same when you change their places. When does only one of the two orders hold?',
    'Add the weight of a crate to what it carries. What does this sum say about the whole pile from the top down to this crate?',
  ],
  asks: {
    views: { crates: CRATES, pile: PILE },
    *steps({ crates }) {
      const order = range(0, crates.length), draw = (say, pile, tone = {}) => ({ say, crates: crateGrid(crates, order, tone), pile: pileGrid(crates, pile, 5) })
      yield draw('Five crates, from A to E. Each has a weight, a load that it carries, and a value.', [])
      yield draw('B on top, A below it. Above A are 2 kilos, and it carries 5. This pile is worth 13.', [1, 0], { now: [...column(1), ...column(0)] })
      yield draw('C below the two breaks: it carries 4, and 2 + 3 = 5 kilos lie on it.', [1, 0, 2], { bad: column(2) })
      yield draw('C between B and A holds. Then the loads are 2 and 5, and the value is 22. So the order matters.', [1, 2, 0], { now: [...column(1), ...column(2), ...column(0)] })
      yield draw('The best pile is worth 26: E, C, D and A. Asked for is only this number.', [4, 2, 3, 0], { good: [...column(4), ...column(2), ...column(3), ...column(0)] })
    },
  },
  hidden: [
    { name: 'A single crate', in: { crates: [[10000, 0, 1]] }, breaks: 'A row that is too short, or a crate that carries nothing and is thrown away. On its own it has nothing to carry.' },
    { name: 'It carries just that much', in: { crates: [[4, 0, 5], [6, 4, 7]] }, breaks: 'Counting the weight of the crate itself as part of the load, or asking for less than it carries. 4 kilos on a crate for 4 kilos hold.', catches: ['Counts the crate itself as a load'] },
    { name: 'A weak one below', in: { crates: [[20, 6, 3], [5, 9, 4], [1, 2, 1]] }, breaks: 'Putting the strongest crate at the bottom. The one that carries 9 has to lie above the heavy one, which carries only 6.', catches: ['The strongest crate at the bottom'] },
    { name: 'A light one below', in: { crates: [[2, 9, 3], [5, 1, 4], [1, 3, 2]] }, breaks: 'Putting the heaviest crate at the bottom. The one of 5 kilos carries almost nothing, and the one of 2 kilos carries it.', catches: ['The heaviest crate at the bottom'] },
    { name: 'The dearest crate alone', in: { crates: [[8, 0, 10], [2, 3, 6], [3, 2, 6]] }, breaks: 'Taking the most valuable crate first. It carries nothing and nothing carries it, and the two others are worth 12 together.', catches: ['Takes the most valuable crates first'] },
    { name: 'One that carries a lot', in: { crates: [[1, 50, 5]] }, breaks: 'Filling the row of weights upwards. Then the crate finds itself in the cells on the left and is put on itself 51 times.', catches: ['Puts a crate on itself'] },
    { name: 'As heavy and as strong as allowed', in: { crates: [[10000, 10000, 5], [10000, 10000, 7], [10000, 10000, 6]] }, breaks: 'A row that ends at the largest load. With the crate itself a pile can weigh 20,000, and two of these three hold.' },
    { name: 'Three of the same kind', in: { crates: [[3, 3, 4], [3, 3, 4], [3, 3, 4]] }, breaks: 'Looking only at the crate directly above. The lowest of three would have 6 kilos on it and not 3.', catches: ['Looks only at the crate right above'] },
    { name: 'The last crate is a poor one', in: { crates: [[8, 1, 1], [5, 3, 9]] }, breaks: 'Returning the cell of the largest weight. The best pile is only 5 kilos, and the cell for 9 belongs to the poor crate.', catches: ['Reads only the last cell'] },
    { name: 'All sums are equal', in: { crates: [[2, 5, 4], [5, 2, 7], [3, 4, 5], [6, 1, 8]] }, breaks: 'An order that only holds when all sums differ. Here any order is as good as another one, and only the weight decides.' },
    { name: 'Forty crates', size: 40, make: (r, n) => ({ crates: range(0, n).map(() => [r.int(1, 40), r.int(0, 120), r.int(1, 60)]) }), want: ({ crates }) => fromTheGround(crates), breaks: 'Trying all piles. Already with 40 crates there are more of them than a computer can go through.', catches: ['try-every-pile', 'The strongest crate at the bottom', 'The heaviest crate at the bottom', 'Counts the crate itself as a load'] },
    { name: 'Largest size, by chance', size: 1000, make: 'random', want: ({ crates }) => fromTheGround(crates), breaks: 'Whatever needs a step for each pile. Weights, loads and values go over the whole range here.', catches: ['try-every-pile'] },
    { name: 'Largest size, light and strong', size: 1000, make: (r, n) => ({ crates: range(0, n).map(() => [r.int(1, 60), r.int(9000, 10000), r.int(1, 1000)]) }), want: ({ crates }) => fromTheGround(crates), breaks: 'Going through the piles again. Hundreds of crates fit on each other, and every cell of the row is used.', catches: ['try-every-pile'] },
    { name: 'Largest size, all on one pile', size: 1000, make: (r, n) => ({ crates: range(0, n).map(() => [r.int(1, 10), 10000, 1000000000]) }), want: ({ crates }) => crates.length * 1000000000, breaks: 'Sums in 32 bits. All crates fit, and together they are worth 10 to the power of 12.', catches: ['try-every-pile'] },
  ],
  random(r, n = r.int(1, 6)) {
    if (n > 6) return { crates: range(0, n).map(() => [r.int(1, 10000), r.int(0, 10000), r.int(1, 1000000000)]) }
    return { crates: range(0, n).map(() => [r.int(1, 6), r.int(0, 9), r.int(1, 9)]) }
  },
  worst: (n) => ({ crates: range(0, n).map((i) => [1, 10000, 1 + (i % 7)]) }),

  approaches: [
    {
      id: 'try-every-pile',
      name: 'Try every pile, crate by crate',
      time: 'O(n!)', space: 'O(n)',
      cost: 'When everything holds, each of the n crates can be the top one, each of the others the second one, and so on. Ten crates have almost ten million piles then, and twenty have more than a computer finishes in a year.',
      idea: [
        'Begin at the top. Any crate can lie there, because nothing is above it. Below it goes any crate that carries the weight so far, and so on, until no other one holds.',
        'After each step only two things count: how much the pile weighs, and which crates are still there. Go through all ways, and remember the best value.',
      ],
      right: 'Each pile that holds can be read from the top down, and then every crate carries what was there before it. So the search comes past each one of them, and the best is among them.',
      use: 'For up to eight crates, and to check a faster way with small inputs.',
      views: { crates: CRATES, pile: PILE },
      *steps({ crates }) {
        const n = crates.length, order = range(0, n), used = Array(n).fill(false)
        const go = (load) => {
          let best = { value: 0, pile: [], count: 1 }
          for (let i = 0; i < n; i++) {
            const [w, s, v] = crates[i]
            if (used[i] || s < load) continue
            used[i] = true
            const sub = go(load + w), count = best.count + sub.count
            if (v + sub.value > best.value) best = { value: v + sub.value, pile: [i, ...sub.pile] }
            best.count = count
            used[i] = false
          }
          return best
        }
        const size = Math.min(n, 6)
        yield { at: 'start', say: `${n === 1 ? 'One crate. It' : `${n} crates. Each of them`} can be the top one, because nothing lies on it.`, vars: {}, crates: crateGrid(crates, order), pile: pileGrid(crates, [], size) }
        let all = { value: 0, pile: [] }, total = 0
        for (let i = 0; i < n; i++) {
          used[i] = true
          const sub = go(crates[i][0]), value = crates[i][2] + sub.value, pile = [i, ...sub.pile], better = value > all.value
          used[i] = false
          total += sub.count
          if (better) all = { value, pile }
          yield { at: 'put', say: `${nameOf(i)} on top: ${sub.count === 1 ? 'nothing else carries it, so that is the whole pile' : `${sub.count} piles begin like this, and the best is ${pile.map(nameOf).join(', ')}`}. Value ${value}${better ? '' : `, not better than ${all.value}`}.`, vars: {}, crates: crateGrid(crates, order, { now: column(i) }), pile: pileGrid(crates, pile, size) }
        }
        yield { at: 'end', say: `${total === 1 ? 'The only pile is' : `The best of ${total} piles is ${all.pile.map(nameOf).join(', ')},`} worth ${all.value}.`, vars: {}, crates: crateGrid(crates, order, { good: all.pile.flatMap((i) => column(i)) }), pile: pileGrid(crates, all.pile, size) }
        return all.value
      },
      code: {
        python: `
def best_pile(crates):
    used = [False] * len(crates)

    def go(load):
        best = 0                                       #@ start
        for i, (weight, carries, value) in enumerate(crates):
            if not used[i] and carries >= load:        #@ put
                used[i] = True                         #@ put
                best = max(best, value + go(load + weight))   #@ put
                used[i] = False                        #@ put
        return best                                    #@ end

    return go(0)                                       #@ end
`,
        js: `
function bestPile(crates) {
  const used = crates.map(() => false);
  function go(load) {
    let best = 0;                                      //@ start
    for (let i = 0; i < crates.length; i++) {
      const [weight, carries, value] = crates[i];
      if (used[i] || carries < load) continue;         //@ put
      used[i] = true;                                  //@ put
      best = Math.max(best, value + go(load + weight));   //@ put
      used[i] = false;                                 //@ put
    }
    return best;                                       //@ end
  }
  return go(0);                                        //@ end
}
`,
        java: `
class Solution {
  static long bestPile(int[][] crates) {
    return go(crates, new boolean[crates.length], 0);   //@ end
  }

  static long go(int[][] crates, boolean[] used, int load) {
    long best = 0;                                     //@ start
    for (int i = 0; i < crates.length; i++) {
      if (used[i] || crates[i][1] < load) continue;    //@ put
      used[i] = true;                                  //@ put
      best = Math.max(best, crates[i][2] + go(crates, used, load + crates[i][0]));   //@ put
      used[i] = false;                                 //@ put
    }
    return best;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long go(const vector<vector<int>>& crates, vector<char>& used, int load) {
  long long best = 0;                                  //@ start
  for (size_t i = 0; i < crates.size(); i++) {
    if (used[i] || crates[i][1] < load) continue;      //@ put
    used[i] = true;                                    //@ put
    best = max(best, crates[i][2] + go(crates, used, load + crates[i][0]));   //@ put
    used[i] = false;                                   //@ put
  }
  return best;                                         //@ end
}

long long bestPile(const vector<vector<int>>& crates) {
  vector<char> used(crates.size(), false);
  return go(crates, used, 0);                          //@ end
}
`,
      },
    },
    {
      id: 'sum-then-row',
      name: 'Sort by weight plus load, then fill a row',
      time: 'O(n · S)', space: 'O(S)',
      growth: false,
      cost: 'S is the largest load a crate carries. Each of the n crates goes through at most S + 1 cells of the row, which makes 10 million steps for 1,000 crates and loads of 10,000. Sorting is nothing beside that.',
      idea: [
        'Add up what a crate weighs and what it carries. This sum is the most that the pile may weigh **down to and including** this crate. So it is a kind of deadline: the crate has to be laid before the pile gets heavier than that.',
        'With deadlines the order is clear, the earliest one first. So the crate with the smallest sum goes to the top, the one with the largest to the bottom.',
        'Now each crate is only taken or left, as with a bag. Keep a row with a cell for each weight: the best value of a pile that weighs this much so far. A new crate goes under every pile that it carries, and the pile moves to the cell further right.',
      ],
      right: [
        'Take a best pile, and two neighbours in it, of which the upper one has the larger sum. Down to both of them the pile weighs the same T, whichever of the two is above. The lower one holds, so T is at most its sum, and that is the smaller one. Change their places: both of them still have a sum of at least T. So both hold, and nothing changes for the others.',
        'Go on like this until the sums are in order. So among the best piles there is always one in the order of the sums, and the row goes through all of these.',
      ],
      use: 'Whenever things have to be chosen and ordered: look for two neighbours and what changes when they swap. If that gives one order for all, only the choosing is left.',
      views: { crates: CRATES, row: { type: 'grid', look: 'table', label: 'best value for each weight, crate by crate' }, pile: PILE },
      *steps({ crates }) {
        const order = bySum(crates), n = crates.length, size = Math.max(...crates.map(([w, s]) => w + s)) + 1, rows = [Array(size).fill(0)], from = []
        for (const i of order) {
          const [w, s, v] = crates[i], best = [...rows.at(-1)], took = Array(size).fill(false)
          for (let load = s; load >= 0; load--) if (rows.at(-1)[load] + v > best[load + w]) { best[load + w] = rows.at(-1)[load] + v; took[load + w] = true }
          rows.push(best); from.push(took)
        }
        const last = rows.at(-1), total = last.reduce((a, b) => Math.max(a, b)), end = last.indexOf(total), way = Array(n).fill(-1)
        for (let k = n - 1, at = end; k >= 0; k--) if (from[k][at]) { way[k] = at; at -= crates[order[k]][0] }
        const wide = Math.min(size, 12), places = Math.min(n, 6)
        const table = (k, tone = {}, arrows = []) => ({ rows: rows.slice(0, k + 1).map((r) => r.slice(0, wide)), left: ['', ...order.map(nameOf)].slice(0, k + 1), top: range(0, wide), tone, arrows })
        const chosen = (k) => order.slice(0, k).filter((_, q) => way[q] >= 0), show = (k, tone) => crateGrid(crates, order, tone ?? (k < 0 ? {} : { now: column(k, 4) }), true)
        yield { at: 'sort', say: `Sort by weight plus load: ${order.map((i) => `${nameOf(i)} ${crates[i][0] + crates[i][1]}`).join(', ')}. The pile may weigh this much at most, this crate included.`, vars: {}, crates: show(-1, { now: order.map((_, k) => [2, k]) }), row: table(0), pile: pileGrid(crates, [], places) }
        for (const [k, i] of order.entries()) {
          const [w, s, v] = crates[i], to = way[k], load = to - w, better = from[k].filter(Boolean).length
          yield { at: 'put', say: to >= 0 ? `${nameOf(i)} goes under each pile of up to ${s} ${s === 1 ? 'kilo' : 'kilos'}. Under the one of ${load}: ${rows[k][load]} + ${v} = ${rows[k + 1][to]}, and the pile weighs ${to}.` : `${nameOf(i)} goes under each pile of up to ${s} ${s === 1 ? 'kilo' : 'kilos'}. ${better ? `That makes ${better} ${better === 1 ? 'cell' : 'cells'} better, but the best pile does without it` : 'No cell gets better'}.`, vars: { weight: w, carries: s, value: v }, crates: show(k), row: to >= 0 && to < wide ? table(k + 1, { now: [[k + 1, to]], pair: [[k, load]] }, [[[k, load], [k + 1, to]]]) : table(k + 1), pile: pileGrid(crates, chosen(k + 1), places) }
        }
        yield { at: 'end', say: `The largest number in the row is ${total}, for a pile of ${end} ${end === 1 ? 'kilo' : 'kilos'}.`, vars: {}, crates: show(-1, { good: way.flatMap((x, k) => (x >= 0 ? column(k, 4) : [])) }), row: end < wide ? table(n, { good: [[n, end]] }) : table(n), pile: pileGrid(crates, chosen(n), places) }
        return total
      },
      code: {
        python: `
def best_pile(crates):
    order = sorted(crates, key=lambda c: c[0] + c[1])  #@ sort
    best = [0] * (sum(order[-1][:2]) + 1)              #@ sort
    for weight, carries, value in order:
        above = best[:carries + 1]                     #@ put
        below = best[weight:weight + carries + 1]      #@ put
        best[weight:weight + carries + 1] = [          #@ put
            b if b > a + value else a + value for a, b in zip(above, below)]   #@ put
    return max(best)                                   #@ end
`,
        js: `
function bestPile(crates) {
  const order = [...crates].sort((a, b) => a[0] + a[1] - b[0] - b[1]);   //@ sort
  const last = order[order.length - 1];
  const best = Array(last[0] + last[1] + 1).fill(0);   //@ sort
  for (const [weight, carries, value] of order) {
    for (let load = carries; load >= 0; load--) {      //@ put
      const sum = best[load] + value;                  //@ put
      if (sum > best[load + weight]) best[load + weight] = sum;   //@ put
    }
  }
  return best.reduce((a, b) => Math.max(a, b));        //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long bestPile(int[][] crates) {
    int[][] order = crates.clone();                    //@ sort
    Arrays.sort(order, (a, b) -> a[0] + a[1] - b[0] - b[1]);   //@ sort
    int[] last = order[order.length - 1];
    long[] best = new long[last[0] + last[1] + 1];     //@ sort
    for (int[] crate : order) {
      int weight = crate[0];
      for (int load = crate[1]; load >= 0; load--) {   //@ put
        long sum = best[load] + crate[2];              //@ put
        if (sum > best[load + weight]) best[load + weight] = sum;   //@ put
      }
    }
    long most = 0;
    for (long value : best) most = Math.max(most, value);   //@ end
    return most;                                       //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

long long bestPile(vector<vector<int>> crates) {
  sort(crates.begin(), crates.end(), [](const vector<int>& a, const vector<int>& b) {   //@ sort
    return a[0] + a[1] < b[0] + b[1];                  //@ sort
  });
  vector<long long> best(crates.back()[0] + crates.back()[1] + 1, 0);   //@ sort
  for (auto& crate : crates) {
    const int weight = crate[0];
    for (int load = crate[1]; load >= 0; load--) {     //@ put
      long long sum = best[load] + crate[2];           //@ put
      if (sum > best[load + weight]) best[load + weight] = sum;   //@ put
    }
  }
  return *max_element(best.begin(), best.end());       //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'The strongest crate at the bottom',
      js: `
function bestPile(crates) {
  const best = Array(20001).fill(0);
  for (const [weight, carries, value] of [...crates].sort((a, b) => a[1] - b[1])) {
    for (let load = carries; load >= 0; load--) {
      best[load + weight] = Math.max(best[load + weight], best[load] + value);
    }
  }
  return best.reduce((a, b) => Math.max(a, b));
}
`,
    },
    {
      name: 'The heaviest crate at the bottom',
      js: `
function bestPile(crates) {
  const best = Array(20001).fill(0);
  for (const [weight, carries, value] of [...crates].sort((a, b) => a[0] - b[0])) {
    for (let load = carries; load >= 0; load--) {
      best[load + weight] = Math.max(best[load + weight], best[load] + value);
    }
  }
  return best.reduce((a, b) => Math.max(a, b));
}
`,
    },
    {
      name: 'Takes the most valuable crates first',
      js: `
function bestPile(crates) {
  const holds = (pile) => {
    let load = 0;
    for (const [weight, carries] of [...pile].sort((a, b) => a[0] + a[1] - b[0] - b[1])) {
      if (load > carries) return false;
      load += weight;
    }
    return true;
  };
  let pile = [], total = 0;
  for (const crate of [...crates].sort((a, b) => b[2] - a[2])) {
    if (!holds([...pile, crate])) continue;
    pile.push(crate);
    total += crate[2];
  }
  return total;
}
`,
    },
    {
      name: 'Counts the crate itself as a load',
      js: `
function bestPile(crates) {
  const best = Array(20001).fill(0);
  for (const [weight, carries, value] of [...crates].sort((a, b) => a[0] + a[1] - b[0] - b[1])) {
    for (let load = carries; load >= weight; load--) {
      best[load] = Math.max(best[load], best[load - weight] + value);
    }
  }
  return best.reduce((a, b) => Math.max(a, b));
}
`,
    },
    {
      name: 'Puts a crate on itself',
      js: `
function bestPile(crates) {
  const best = Array(20001).fill(0);
  for (const [weight, carries, value] of [...crates].sort((a, b) => a[0] + a[1] - b[0] - b[1])) {
    for (let load = 0; load <= carries; load++) {
      best[load + weight] = Math.max(best[load + weight], best[load] + value);
    }
  }
  return best.reduce((a, b) => Math.max(a, b));
}
`,
    },
    {
      name: 'Looks only at the crate right above',
      js: `
function bestPile(crates) {
  const used = crates.map(() => false);
  function go(above) {
    let best = 0;
    for (let i = 0; i < crates.length; i++) {
      if (used[i] || crates[i][1] < above) continue;
      used[i] = true;
      best = Math.max(best, crates[i][2] + go(crates[i][0]));
      used[i] = false;
    }
    return best;
  }
  return go(0);
}
`,
    },
    {
      name: 'Reads only the last cell',
      js: `
function bestPile(crates) {
  const order = [...crates].sort((a, b) => a[0] + a[1] - b[0] - b[1]), last = order[order.length - 1];
  const best = Array(last[0] + last[1] + 1).fill(0);
  for (const [weight, carries, value] of order) {
    for (let load = carries; load >= 0; load--) {
      best[load + weight] = Math.max(best[load + weight], best[load] + value);
    }
  }
  return best[best.length - 1];
}
`,
    },
  ],
  mistakes: [
    { title: 'The strongest crate goes to the bottom', text: 'That is what everybody would do, and with crates of equal weight it is right. But a crate may be so heavy that nothing else carries it. Then it has to lie below, even if it carries less itself.', wrong: 'The strongest crate at the bottom', shows: { crates: [[20, 6, 3], [5, 9, 4], [1, 2, 1]] } },
    { title: 'The heaviest crate goes to the bottom', text: 'A heavy crate that carries nothing belongs on the top, and a light one under it holds if it is strong. Only weight and load together give the order.', wrong: 'The heaviest crate at the bottom', shows: { crates: [[2, 9, 3], [5, 1, 4], [1, 3, 2]] } },
    { title: 'Filling the row from the left', text: 'Then the cell on the left already has this crate in it, and it is laid under itself. Go through the loads from the largest to 0, and each cell is read before it changes.', wrong: 'Puts a crate on itself', shows: { crates: [[1, 50, 5]] } },
    { title: 'Returning the last cell', text: 'The last crate in the order has the largest sum, but it need not be in the best pile. So look through the whole row at the end.', wrong: 'Reads only the last cell', shows: { crates: [[8, 1, 1], [5, 3, 9]] } },
  ],
  questions: [
    { q: 'What if I want as many crates as possible?', a: 'Give every crate the value 1. Then there is also a quicker way, because the sums are deadlines: take the crates in this order, and when the pile gets too heavy for the new one, throw out the heaviest crate so far. That is the same rule as for courses with a deadline.' },
    { q: 'Can I get the pile itself?', a: 'Keep for each crate and each cell whether the crate was taken there. That is a table of n rows with yes or no. Then begin at the best cell and go back, crate by crate, always by its weight to the left.' },
    { q: 'What if weights go up to a billion?', a: 'Then the row is too long. Keep a list of pairs of weight and value instead, and drop each pile for which a lighter one is worth as much. That works well for a few dozen crates, but in the worst case the list doubles with each crate.' },
    { q: 'Does swapping neighbours always lead to one order?', a: 'No. It does here because the comparison needs one number per crate, the sum. Where the better order of two things depends on what lies above them, no sorting helps, and the order has to be part of the search.' },
  ],
  related: ['pack-a-bag-with-single-items', 'courses-before-their-deadline', 'order-tasks-with-weights', 'two-machines-one-after-the-other'],
}
