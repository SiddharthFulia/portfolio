const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const between = (a, b) => upTo(b - a + 1).map((i) => a + i)
const spoken = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const gramsSay = (n) => (n === 1 ? '1 gram' : `${n} grams`)
const coinsSay = (n) => (n === 1 ? '1 coin' : `${n} coins`)
const rangeSay = (a, b) => (a === b ? `only ${a}` : a + 1 === b ? `${a} and ${b}` : `${a} to ${b}`)
// The splits of one remainder class in the order of the recursion: the middle one, then those before it, then those behind it
const middles = (old, total) => {
  const out = []
  const go = (lo, hi, left, right) => {
    const mid = (lo + hi) >> 1, last = Math.min(mid, right)
    let most = -1, cut = left
    for (let j = left; j <= last; j++) if (old[j] + total[mid - j] > most) { most = old[j] + total[mid - j]; cut = j }
    out.push({ lo, hi, left, last, mid, most, cut })
    if (lo < mid) go(lo, mid - 1, left, cut)
    if (mid < hi) go(mid + 1, hi, cut, right)
  }
  go(0, old.length - 1, 0, old.length - 1)
  return out
}
// All weights from the heaviest to the lightest, each with its coins, their totals, and the table before and after it
const stagesOf = (coins, limit) => {
  const out = []
  let before = Array(limit + 1).fill(0)
  for (const g of [...new Set(coins.map((c) => c[0]))].sort((a, b) => b - a)) {
    if (g > limit) continue
    const euros = coins.filter((c) => c[0] === g).map((c) => c[1]).sort((a, b) => b - a), size = Math.floor(limit / g) + 1, total = [0]
    for (const e of euros.slice(0, size - 1)) total.push(total.at(-1) + e)
    const real = total.length
    while (total.length < size) total.push(total.at(-1))
    const after = before.slice(), classes = upTo(g).map((start) => {
      const old = before.filter((_, w) => w % g === start), mids = middles(old, total)
      for (const m of mids) after[start + m.mid * g] = m.most
      return { start, old, mids }
    })
    out.push({ g, euros, total, real, before, after, classes })
    before = after
  }
  return { stages: out, best: before }
}
// Weights from 1 to 10, the light ones more often, so that none of them is useless in a large net
const LIGHT = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap((g) => Array(Math.round(20 / g)).fill(g))
const chest = (coins, tone = {}) => ({ rows: [coins.map((c) => c[0]), coins.map((c) => c[1])], left: ['grams', 'euros'], tone: Object.fromEntries(Object.entries(tone).map(([k, ids]) => [k, ids.flatMap((i) => [[0, i], [1, i]])])) })

export default {
  rank: 20036,
  title: 'Many things of few weights',
  known: ['knapsack with few distinct weights', 'max-plus convolution with a concave row'],
  also: ['0/1 knapsack with many items and few weights', 'divide and conquer optimization knapsack', 'monotone minima', 'smawk knapsack', 'concave convolution'],
  level: 'very hard',
  sections: ['dp-advanced'],
  parts: { 'dp-grids': 'knapsack' },
  tags: ['dynamic programming', 'divide and conquer', 'prefix sums', 'sorting'],
  topics: ['dp-knapsack', 'divide-conquer'],
  about: 'A wreck full of old coins: a hundred thousand of them, each with its own price, but only ten different weights. Fill the net of a diver.',

  task: [
    'A diver has found a wreck with a chest full of old coins. Each coin is a pair `[grams, euros]`: what it weighs and what a collector pays for it. Every coin is there once.',
    'The coins come from a few mints only, so there are at most ten different weights. But two coins of the same weight can have very different prices, because one is worn and the other one is not.',
    'The net of the diver carries up to `limit` grams, and it need not be full. Return the most euros he can bring up in one dive.',
  ],
  call: {
    name: 'bestHaul',
    takes: {
      coins: { type: 'int[][]', label: 'Coins [grams, euros]', min: 1, max: 1000000000, least: 1, upTo: 100000, most: 7, width: 2 },
      limit: { type: 'int', label: 'Grams the net carries', min: 0, max: 50000, most: 9 },
    },
    gives: 'long',
    valid: ({ coins }) => (coins.some((c) => c[0] > 50000) ? 'A coin weighs 1 to 50,000 grams.' : new Set(coins.map((c) => c[0])).size > 10 ? 'At most ten different weights, please.' : undefined),
  },
  examples: [
    { in: { coins: [[3, 14], [1, 7], [3, 20], [1, 9], [1, 2], [1, 1]], limit: 7 }, out: 43, why: 'Both heavy coins and the best light one: 20 + 14 + 9. All four light coins with the better heavy one also weigh 7 grams, but bring only 39.' },
    { in: { coins: [[4, 30], [6, 50], [4, 25]], limit: 9 }, out: 55, why: 'The two coins of 4 grams together are worth more than the one of 6 grams. One gram of the net stays unused.' },
    { in: { coins: [[5, 80], [8, 95]], limit: 4 }, out: 0, why: 'Every coin is too heavy for this net.' },
  ],
  limits: [
    { is: '1 to 100,000 coins, and a net for 0 to 50,000 grams', so: 'One step for each coin and each number of grams would be 5 billion steps.' },
    { is: 'At most 10 different weights', met: ({ coins }) => new Set(coins.map((c) => c[0])).size === 10, so: 'This is the number to build on. Treat all coins of one weight together, and there are only ten rounds.' },
    { is: 'Each coin brings 1 to 1,000,000,000 euros', so: 'The sum needs 64 bits. It stays below 2⁵³, so JavaScript numbers are exact.' },
  ],
  hints: [
    'If the diver takes exactly 3 coins of one weight, which three? So for each weight there is a single number that matters. What do the totals for 0, 1, 2, 3 … coins look like when you draw them?',
    'Fill the table weight by weight. Each place then asks: how many coins of this weight, and how many grams are left for the earlier ones? Only places that differ by a multiple of the weight have to do with each other.',
    'Compare two places of such a group. If the larger net leaves less for the earlier coins than the smaller one, could both splits be improved? So where must the best split of the larger net lie? Begin with the place in the middle.',
  ],
  asks: {
    views: { coins: { type: 'grid', label: 'the coins, one column each' } },
    *steps({ coins }) {
      const draw = (say, tone) => ({ say, coins: chest(coins, tone) })
      yield draw('Six coins with their weights and prices. The net carries 7 grams.', {})
      yield draw('There are only two weights here, 3 grams and 1 gram. But the prices all differ.', { pair: [0, 2], now: [1, 3, 4, 5] })
      yield draw('One heavy coin and all four light ones: 7 grams, 20 + 9 + 7 + 2 + 1 = 39 euros.', { now: [1, 2, 3, 4, 5] })
      yield draw('No coin is there twice. Three heavy ones for 20 euros do not exist, and they would be too heavy as well.', { bad: [2] })
      yield draw('Two heavy coins and the best light one: 7 grams, 20 + 14 + 9 = 43 euros. Nothing beats that, so return 43.', { good: [0, 2, 3] })
    },
  },
  hidden: [
    { name: 'No room', in: { coins: [[3, 40]], limit: 0 }, breaks: 'Taking the best coin without a look at the net. It carries nothing at all.' },
    { name: 'A gram that stays unused', in: { coins: [[4, 21], [4, 17]], limit: 7 }, breaks: 'Asking for a net that is exactly full. With coins of 4 grams there are always 3 grams left.', catches: ['Wants a full net'] },
    { name: 'The best coin comes last', in: { coins: [[2, 3], [2, 5], [2, 8]], limit: 4 }, breaks: 'Taking the coins of one weight in the order in which they lie in the chest. The two best ones are the last two.', catches: ['Takes coins of a weight as they come'] },
    { name: 'One of each', in: { coins: [[2, 11], [3, 10]], limit: 8 }, breaks: 'Filling in a coin that is in the net already. This happens when a place reads from a table that is new in parts.', catches: ['Reads from the table it writes to'] },
    { name: 'The same weight, other prices', in: { coins: [[3, 30], [3, 2], [3, 1], [4, 24], [4, 23]], limit: 9 }, breaks: 'Treating coins of one weight as copies of the best one. Three of 3 grams bring 33 euros, not 90.', catches: ['Treats coins of one weight as equal'] },
    { name: 'A step in the old table', in: { coins: [[5, 40], [1, 9], [1, 8], [1, 7], [1, 6], [1, 5]], limit: 5 }, breaks: 'Moving the split only as long as each single step is better. In between it gets worse, because the earlier coins weigh 5 grams.', catches: ['Moves the split while each step is better'] },
    { name: 'The price for each gram misleads', in: { coins: [[1, 12], [5, 50], [5, 48]], limit: 10 }, breaks: 'Taking the coins with the most euros for each gram first. The small one then keeps the second large one out.', catches: ['Most euros for each gram first'] },
    { name: 'Three very dear coins', in: { coins: [[1, 1000000000], [1, 999999999], [2, 1000000000]], limit: 4 }, breaks: 'Adding up in 32 bits. Three coins are worth almost three billion euros.', catches: ['Adds up in 32 bits'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'One loop over the whole table for each coin, or all splits for each place. Both take billions of steps.', catches: ['coin-by-coin', 'weight-by-weight', 'Takes coins of a weight as they come'] },
    { name: 'Largest size, dear light coins', size: 100000, make: (r, n) => ({ coins: upTo(n).map((i) => { const g = LIGHT[i % LIGHT.length]; return [g, 900000000 + 11 - g - Math.floor(i / LIGHT.length)] }), limit: n >> 1 }), breaks: 'Totals that bend so little that the best split is hard to see. Every number of coins of a weight is worth a try here.', catches: ['coin-by-coin', 'weight-by-weight', 'Adds up in 32 bits'] },
    { name: 'Largest size, all weigh the same', size: 100000, make: (r, n) => ({ coins: r.list(n, () => [6, r.int(1, 1000000000)]), limit: n >> 1 }), want: ({ coins, limit }) => coins.map((c) => c[1]).sort((a, b) => b - a).slice(0, Math.floor(limit / 6)).reduce((a, b) => a + b, 0), breaks: 'A loop over the table for each of 100,000 coins. Sorting them once is enough here.', catches: ['coin-by-coin', 'weight-by-weight: python', 'Takes coins of a weight as they come'], near: ['weight-by-weight: js, java, cpp'] },
    { name: 'Largest size, heavy coins', size: 100000, make: (r, n) => ({ coins: r.list(n, () => [Math.max(1, Math.floor((n * r.int(991, 1000)) / 40000)), r.int(1, 1000000000)]), limit: n >> 1 }), breaks: 'Working through all coins although only about twenty fit into the net. Of each weight hardly any coin counts.', catches: ['coin-by-coin', 'Most euros for each gram first'] },
    { name: 'Largest size, almost all too heavy', size: 100000, make: (r, n) => ({ coins: upTo(n).map((i) => (i === n - 1 ? [n >> 1, 1] : [Math.max(1, (n >> 1) - (i % 9)), 1 + (i % 9)])), limit: n >> 1 }), want: ({ coins, limit }) => (limit > 20 ? 9 : undefined), breaks: 'A table that is one place too short. A single coin fits, and the net is full or has up to 8 grams left.' },
  ],
  random(r, n) {
    if (n) return { coins: r.list(n, () => [r.pick(LIGHT), r.int(1, 1000000000)]), limit: Math.min(50000, n >> 1) }
    const weights = r.pick([[1, 3], [2, 3], [1, 2, 5], [1, 4], [2], [3, 4]])
    return { coins: r.list(r.int(1, 7), () => { const g = r.pick(weights); return [g, g * r.int(2, 9) + r.int(0, 9)] }), limit: r.int(0, 9) }
  },

  approaches: [
    {
      id: 'coin-by-coin',
      name: 'Coin by coin through the whole table',
      time: 'O(n · L)', space: 'O(L)', growth: false,
      cost: 'n is the number of coins and L the limit. Each coin walks through the table once. 100,000 coins and 50,000 grams are 5 billion steps.',
      idea: [
        'Keep the most euros for a net of every size from 0 to the limit. A new coin is either left behind, or it takes its grams and adds its euros to the best net that is smaller by this weight.',
        'Go through the sizes from large to small. Then the smaller sizes still have their numbers from before this coin, and no coin gets in twice.',
      ],
      right: 'After each coin the table holds the best choice among all coins seen so far. For the next coin every choice either has it or not. Without it the old number counts, with it the rest is a choice among the earlier coins for a smaller net, and the best of those is known. So nothing is missed.',
      use: 'For some thousand coins, whatever they weigh. It needs no sorting and no thought about the weights.',
      views: { coins: { type: 'grid', label: 'the coins, one column each' }, best: { type: 'grid', label: 'most euros for each size of the net' } },
      *steps({ coins, limit }) {
        let best = Array(limit + 1).fill(0)
        const draw = (at, say, vars, rows, left, tone, ids, arrows = []) => ({ at, say, vars, coins: chest(coins, ids), best: { rows, left, top: upTo(limit + 1), tone, arrows } })
        yield draw('begin', 'Without any coin every net is worth 0 euros.', {}, [best, best.map(() => '')], ['before', 'after'], {}, {})
        for (const [i, [grams, euros]] of coins.entries()) {
          const old = best
          best = old.map((x, w) => (w >= grams ? Math.max(x, old[w - grams] + euros) : x))
          const better = upTo(limit + 1).filter((w) => best[w] > old[w]), w = better.at(-1)
          yield draw(grams > limit ? [] : better.length ? ['look', 'take'] : 'look', `${gramsSay(grams)} for ${euros === 1 ? '1 euro' : `${euros} euros`}: ${grams > limit ? 'too heavy for this net' : better.length ? `better for ${better.length === 1 ? 'one size' : `${better.length} sizes`}. With room ${w} it is ${old[w - grams]} + ${euros} = ${best[w]} and not ${old[w]}` : 'no size gets better'}.`, { grams, euros }, [old, best], ['before', 'after'], { good: better.map((x) => [1, x]), pair: better.length ? [[0, w - grams]] : [] }, { now: [i], kept: upTo(i) }, better.length ? [[[0, w - grams], [1, w]]] : [])
        }
        yield draw('end', `For ${gramsSay(limit)} the table says ${best[limit]} euros.`, {}, [best, best.map(() => '')], ['before', 'after'], { good: [[0, limit]] }, {})
        return best[limit]
      },
      code: {
        python: `
def best_haul(coins, limit):
    best = [0] * (limit + 1)                               #@ begin
    for grams, euros in coins:
        for room in range(limit, grams - 1, -1):           #@ look
            if best[room - grams] + euros > best[room]:
                best[room] = best[room - grams] + euros    #@ take
    return best[limit]                                     #@ end
`,
        js: `
function bestHaul(coins, limit) {
  const best = new Array(limit + 1).fill(0);               //@ begin
  for (const [grams, euros] of coins) {
    for (let room = limit; room >= grams; room--) {        //@ look
      if (best[room - grams] + euros > best[room]) {
        best[room] = best[room - grams] + euros;           //@ take
      }
    }
  }
  return best[limit];                                      //@ end
}
`,
        java: `
class Solution {
  static long bestHaul(int[][] coins, int limit) {
    long[] best = new long[limit + 1];                     //@ begin
    for (int[] coin : coins) {
      int grams = coin[0], euros = coin[1];
      for (int room = limit; room >= grams; room--) {      //@ look
        if (best[room - grams] + euros > best[room]) {
          best[room] = best[room - grams] + euros;         //@ take
        }
      }
    }
    return best[limit];                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long bestHaul(const vector<vector<int>>& coins, int limit) {
  vector<long long> best(limit + 1, 0);                    //@ begin
  for (const auto& coin : coins) {
    int grams = coin[0], euros = coin[1];
    for (int room = limit; room >= grams; room--) {        //@ look
      if (best[room - grams] + euros > best[room]) {
        best[room] = best[room - grams] + euros;           //@ take
      }
    }
  }
  return best[limit];                                      //@ end
}
`,
      },
    },
    {
      id: 'weight-by-weight',
      name: 'One weight at a time, every number of coins',
      time: 'O(n log n + L² · h)', space: 'O(n + L)', growth: false,
      cost: 'L is the limit and h the sum of 1 / weight over all weights. A place for `room` grams tries up to room / weight numbers of coins. With 100,000 coins of 1 to 10 grams and a net for 50,000 grams that can be 3.3 billion tries.',
      idea: [
        'Coins of the same weight take the same room, so the dearer one always goes first. Sort the coins of one weight by price and add them up. That gives one **total** for each number of coins: none, the best one, the best two and so on.',
        'Now there is one round for each weight and not for each coin. In a round every place of the table chooses how many coins of this weight it takes. The grams that remain are filled from the table of the earlier weights.',
      ],
      right: 'If a net holds k coins of some weight and one of the k best is missing, swap it in for a cheaper one. The weight stays the same and the worth does not fall. So some best net has the k best coins of each weight, for some k. All k are tried, and the rest of the net is a question that the earlier rounds have answered.',
      use: 'When the net is small or the coins are heavy. With weights around 1,000 grams there are only 50 numbers to try for each place.',
      views: { arch: { type: 'row', bars: true, label: 'total for 0, 1, 2 … best coins' }, best: { type: 'grid', label: 'most euros for each size of the net' } },
      *steps({ coins, limit }) {
        const { stages, best } = stagesOf(coins, limit), blank = Array(limit + 1).fill('')
        const draw = (at, say, vars, s, done, tone = {}, arrows = [], lit = []) => ({ at, say, vars, arch: { cells: s ? s.total.slice(0, s.real) : [0], tone: { now: lit } }, best: { rows: [s ? s.before : blank.map(() => 0), done ? s.after : blank], left: ['before', 'after'], top: upTo(limit + 1), tone, arrows } })
        yield draw('begin', 'Before the first round every net is worth 0 euros.', {}, undefined, false)
        for (const s of stages) {
          const { g, euros, total, before, after } = s, used = s.real - 1
          yield draw('arch', `Coins of ${gramsSay(g)}, the best first: ${euros.slice(0, used).join(', ')}. ${used > 1 ? 'Added up they bend: each further coin adds no more than the one before.' : 'Only one can count.'}`, { grams: g }, s, false, {}, [], upTo(used + 1))
          const rooms = [...new Set([limit - g, limit])].filter((w) => w >= g)
          for (const [nr, w] of rooms.entries()) {
            const tries = upTo(Math.min(used, Math.floor(w / g)) + 1), worth = tries.map((k) => before[w - k * g] + total[k]), k = worth.indexOf(after[w])
            yield draw('try', `Room ${w}, ${tries.length === 1 ? 'no coin' : tries.length === 2 ? '0 or 1 coin' : `0 to ${tries.length - 1} coins`} of ${gramsSay(g)}: ${worth.length > 5 ? `${worth.slice(0, 4).join(', ')} … ${worth.at(-1)}` : spoken(worth)}. Best with ${k}, ${before[w - k * g]} + ${total[k]} = ${after[w]}.${nr === rooms.length - 1 && rooms.length > 1 ? ' All other rooms do the same.' : ''}`, { grams: g }, s, true, { good: [[1, w]], pair: tries.map((x) => [0, w - x * g]) }, [[[0, w - k * g], [1, w]]], [k])
          }
        }
        yield draw('end', `The net for ${gramsSay(limit)} can bring ${best[limit]} euros.`, {}, stages.at(-1), stages.length > 0, stages.length ? { good: [[1, limit]] } : { good: [[0, limit]] })
        return best[limit]
      },
      code: {
        python: `
def best_haul(coins, limit):
    groups = {}
    for grams, euros in coins:
        groups.setdefault(grams, []).append(euros)
    best = [0] * (limit + 1)                               #@ begin
    for grams in sorted(groups, reverse=True):
        total = [0]
        for euros in sorted(groups[grams], reverse=True)[:limit // grams]:
            total.append(total[-1] + euros)                #@ arch
        old = best[:]
        for room in range(grams, limit + 1):
            for count in range(1, min(len(total) - 1, room // grams) + 1):
                worth = old[room - count * grams] + total[count]   #@ try
                if worth > best[room]:
                    best[room] = worth
    return best[limit]                                     #@ end
`,
        js: `
function bestHaul(coins, limit) {
  const groups = new Map();
  for (const [grams, euros] of coins) {
    if (!groups.has(grams)) groups.set(grams, []);
    groups.get(grams).push(euros);
  }
  const best = new Array(limit + 1).fill(0);               //@ begin
  for (const grams of [...groups.keys()].sort((a, b) => b - a)) {
    const total = [0];
    const sorted = groups.get(grams).sort((a, b) => b - a);
    for (let k = 0; k < sorted.length && (k + 1) * grams <= limit; k++) {
      total.push(total[k] + sorted[k]);                    //@ arch
    }
    const old = best.slice();
    for (let room = grams; room <= limit; room++) {
      for (let count = 1; count < total.length && count * grams <= room; count++) {
        const worth = old[room - count * grams] + total[count];   //@ try
        if (worth > best[room]) best[room] = worth;
      }
    }
  }
  return best[limit];                                      //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.TreeMap;

class Solution {
  static long bestHaul(int[][] coins, int limit) {
    TreeMap<Integer, List<Integer>> groups = new TreeMap<>(Collections.reverseOrder());
    for (int[] coin : coins) {
      groups.computeIfAbsent(coin[0], g -> new ArrayList<>()).add(coin[1]);
    }
    long[] best = new long[limit + 1];                     //@ begin
    for (int grams : groups.keySet()) {
      List<Integer> sorted = groups.get(grams);
      sorted.sort(Collections.reverseOrder());
      int most = Math.min(sorted.size(), limit / grams);
      long[] total = new long[most + 1];
      for (int k = 0; k < most; k++) {
        total[k + 1] = total[k] + sorted.get(k);           //@ arch
      }
      long[] old = best.clone();
      for (int room = grams; room <= limit; room++) {
        for (int count = 1; count <= most && count * grams <= room; count++) {
          long worth = old[room - count * grams] + total[count];   //@ try
          if (worth > best[room]) best[room] = worth;
        }
      }
    }
    return best[limit];                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <map>
#include <vector>
using namespace std;

long long bestHaul(const vector<vector<int>>& coins, int limit) {
  map<int, vector<int>, greater<int>> groups;
  for (const auto& coin : coins) groups[coin[0]].push_back(coin[1]);
  vector<long long> best(limit + 1, 0);                    //@ begin
  for (auto& [grams, sorted] : groups) {
    sort(sorted.begin(), sorted.end(), greater<int>());
    int most = min((int)sorted.size(), limit / grams);
    vector<long long> total(most + 1, 0);
    for (int k = 0; k < most; k++) {
      total[k + 1] = total[k] + sorted[k];                 //@ arch
    }
    vector<long long> old = best;
    for (int room = grams; room <= limit; room++) {
      for (int count = 1; count <= most && count * grams <= room; count++) {
        long long worth = old[room - count * grams] + total[count];   //@ try
        if (worth > best[room]) best[room] = worth;
      }
    }
  }
  return best[limit];                                      //@ end
}
`,
      },
    },
    {
      id: 'middle-first',
      name: 'The middle place first, it divides the splits',
      time: 'O(n log n + w · L log L)', space: 'O(n + L)', growth: false,
      cost: 'w is the number of weights and L the limit. In each round the places are halved about log L times, and on each level every split is looked at once or twice. For ten weights and 50,000 grams that is about 7 million tries.',
      idea: [
        'Take one weight and only the sizes of the net that leave the same remainder by it, for 3 grams for example 1, 4, 7, 10. Only these exchange numbers. Each of them cuts itself into a part for the earlier coins and a part for the new ones.',
        'The totals of the new coins bend: the second coin never adds more than the first. So if a larger net gave **less** room to the earlier coins than a smaller one, one of the two could take over the cut of the other and would not lose. The best cut only has to move to the right when the net grows.',
        'Therefore begin with the size in the middle and try all its cuts. The smaller sizes need no cut behind this one, the larger sizes no cut before it. Each half goes on in the same way, with its own middle.',
      ],
      right: 'Let the middle net have its best cut at a, and suppose a larger net were better off with a cut b before a. Then for the grams between b and a it prefers some more new coins to the earlier ones. The middle net holds fewer new coins at that point, and as the totals bend, the same number of further ones is worth at least as much to it. So the middle net would gain by moving from a to b too, and a was not its best cut. In the same way no smaller net needs a cut behind a. What is skipped can never win.',
      use: 'For a large net, many things and few weights. The halving works for every table in which the best cut moves only one way.',
      views: { arch: { type: 'row', bars: true, label: 'total for 0, 1, 2 … best coins' }, splits: { type: 'grid', label: 'net size down, grams for earlier coins across' }, best: { type: 'grid', label: 'most euros for each size of the net' } },
      *steps({ coins, limit }) {
        const { stages, best } = stagesOf(coins, limit)
        let table = Array(limit + 1).fill(0), known = upTo(limit + 1), tried = 0, all = 0
        const sheet = (s, c, done, tone) => {
          if (!c) return { rows: [['']], tone: {} }
          const size = c.old.length, name = upTo(size).map((i) => c.start + i * s.g)
          return { rows: upTo(size).map((i) => { const m = done.find((x) => x.mid === i); return upTo(size).map((j) => (m && j >= m.left && j <= m.last ? c.old[j] + s.total[i - j] : '')) }), left: name, top: name, tone: { gone: upTo(size).flatMap((i) => between(i + 1, size - 1).map((j) => [i, j])), good: done.map((m) => [m.mid, m.cut]), ...tone } }
        }
        const draw = (at, say, vars, s, c, done, tone, lit = []) => ({ at, say, vars, arch: { cells: s ? s.total : [0], tone: { now: lit } }, splits: sheet(s, c, done, tone), best: { rows: [table.map((x, w) => (known.includes(w) ? x : ''))], top: upTo(limit + 1), tone: { now: c && done.length ? [[0, c.start + done.at(-1).mid * s.g]] : [] } } })
        yield draw('begin', 'Without coins every net is worth 0 euros.', {}, undefined, undefined, [])
        for (const s of stages) {
          known = upTo(limit + 1)
          const n = s.real - 1
          yield draw('arch', `${gramsSay(s.g)[0].toUpperCase()}${gramsSay(s.g).slice(1)}: the totals of the ${n > 1 ? `best ${coinsSay(n)}, ${s.total.slice(1, n + 1).join(', ')}` : `one coin that can count, ${s.total[1]}`}.${n < s.total.length - 1 ? ' After that nothing is added any more.' : ''}`, { grams: s.g }, s, undefined, [], {}, upTo(n + 1))
          known = []
          for (const c of s.classes) {
            const size = c.old.length, room = (i) => c.start + i * s.g, done = [], note = (m) => { table = table.slice(); table[room(m.mid)] = m.most; known = [...known, room(m.mid)]; done.push(m); tried += m.last - m.left + 1; all += m.mid + 1 }
            if (size <= 3) {
              for (const m of c.mids) note(m)
              const last = c.mids.reduce((a, b) => (b.mid > a.mid ? b : a))
              yield draw(['class', 'middle', 'store'], `${size === 1 ? `Size ${room(0)} has no room for a coin of this weight and stays as it is` : `Sizes ${spoken(upTo(size).map(room))} belong together. ${room(size - 1)} leaves ${room(last.cut)} for earlier coins: ${c.old[last.cut]} + ${s.total[last.mid - last.cut]} = ${last.most}`}.`, { grams: s.g, start: c.start }, s, c, done.slice(), {})
              continue
            }
            for (const [nr, m] of c.mids.entries()) {
              note(m)
              const why = nr === 0 ? `The middle size ${room(m.mid)} tries every cut, ${rangeSay(room(m.left), room(m.last))}` : m.left === m.last ? `Size ${room(m.mid)} has no choice left, the cut is at ${room(m.cut)}` : `Size ${room(m.mid)} only tries ${rangeSay(room(m.left), room(m.last))}${m.last < m.mid ? `, nothing behind ${room(m.last)}` : m.left > 0 ? `, nothing before ${room(m.left)}` : ''}`
              yield draw([...(nr ? [] : ['class']), 'middle', 'store', ...(m.lo < m.mid ? ['before'] : []), ...(m.mid < m.hi ? ['behind'] : [])], `${why}. ${m.left === m.last ? '' : `Best at ${room(m.cut)}: `}${c.old[m.cut]} + ${s.total[m.mid - m.cut]} = ${m.most}.`, { grams: s.g, start: c.start }, s, c, done.slice(), { now: between(m.left, m.last).filter((j) => j !== m.cut).map((j) => [m.mid, j]) })
            }
          }
        }
        known = upTo(limit + 1)
        yield { ...draw('end', `The net for ${gramsSay(limit)} brings ${best[limit]} euros.${tried < all ? ` Of ${all} cuts only ${tried} were tried. In a large table that is a tiny part.` : ''}`, {}, stages.at(-1), stages.at(-1)?.classes.at(-1), stages.at(-1)?.classes.at(-1).mids ?? [], {}), best: { rows: [best], top: upTo(limit + 1), tone: { good: [[0, limit]] } } }
        return best[limit]
      },
      code: {
        python: `
def best_haul(coins, limit):
    groups = {}
    for grams, euros in coins:
        groups.setdefault(grams, []).append(euros)
    best = [0] * (limit + 1)                               #@ begin

    def fill(lo, hi, left, right):
        mid = (lo + hi) // 2                               #@ middle
        most, cut = -1, left
        for j in range(left, min(mid, right) + 1):
            worth = old[j] + total[mid - j]
            if worth > most:
                most, cut = worth, j
        best[start + mid * grams] = most                   #@ store
        if lo < mid:
            fill(lo, mid - 1, left, cut)                   #@ before
        if mid < hi:
            fill(mid + 1, hi, cut, right)                  #@ behind

    for grams in sorted(groups, reverse=True):
        if grams > limit:
            continue
        size = limit // grams + 1
        total = [0]
        for euros in sorted(groups[grams], reverse=True)[:size - 1]:
            total.append(total[-1] + euros)                #@ arch
        total += [total[-1]] * (size - len(total))
        for start in range(grams):
            old = best[start::grams]                       #@ class
            fill(0, len(old) - 1, 0, len(old) - 1)
    return best[limit]                                     #@ end
`,
        js: `
function bestHaul(coins, limit) {
  const groups = new Map();
  for (const [grams, euros] of coins) {
    if (!groups.has(grams)) groups.set(grams, []);
    groups.get(grams).push(euros);
  }
  const best = new Array(limit + 1).fill(0);               //@ begin
  let old = [], total = [], start = 0, grams = 1;

  function fill(lo, hi, left, right) {
    const mid = (lo + hi) >> 1;                            //@ middle
    let most = -1, cut = left;
    for (let j = left; j <= mid && j <= right; j++) {
      const worth = old[j] + total[mid - j];
      if (worth > most) {
        most = worth;
        cut = j;
      }
    }
    best[start + mid * grams] = most;                      //@ store
    if (lo < mid) fill(lo, mid - 1, left, cut);            //@ before
    if (mid < hi) fill(mid + 1, hi, cut, right);           //@ behind
  }

  for (grams of [...groups.keys()].sort((a, b) => b - a)) {
    if (grams > limit) continue;
    const size = Math.floor(limit / grams) + 1;
    const sorted = groups.get(grams).sort((a, b) => b - a);
    total = [0];
    for (let k = 0; k < sorted.length && k + 1 < size; k++) {
      total.push(total[k] + sorted[k]);                    //@ arch
    }
    while (total.length < size) total.push(total[total.length - 1]);
    for (start = 0; start < grams; start++) {
      old = [];                                            //@ class
      for (let room = start; room <= limit; room += grams) old.push(best[room]);
      fill(0, old.length - 1, 0, old.length - 1);
    }
  }
  return best[limit];                                      //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.TreeMap;

class Solution {
  static long[] best, old, total;
  static int start, grams;

  static long bestHaul(int[][] coins, int limit) {
    TreeMap<Integer, List<Integer>> groups = new TreeMap<>(Collections.reverseOrder());
    for (int[] coin : coins) {
      groups.computeIfAbsent(coin[0], g -> new ArrayList<>()).add(coin[1]);
    }
    best = new long[limit + 1];                            //@ begin
    for (int weight : groups.keySet()) {
      if (weight > limit) continue;
      grams = weight;
      int size = limit / grams + 1;
      List<Integer> sorted = groups.get(grams);
      sorted.sort(Collections.reverseOrder());
      total = new long[size];
      for (int k = 0; k + 1 < size; k++) {
        total[k + 1] = total[k] + (k < sorted.size() ? sorted.get(k) : 0);   //@ arch
      }
      for (start = 0; start < grams; start++) {
        int count = (limit - start) / grams + 1;           //@ class
        old = new long[count];
        for (int j = 0; j < count; j++) old[j] = best[start + j * grams];
        fill(0, count - 1, 0, count - 1);
      }
    }
    return best[limit];                                    //@ end
  }

  static void fill(int lo, int hi, int left, int right) {
    int mid = (lo + hi) / 2;                               //@ middle
    long most = -1;
    int cut = left;
    for (int j = left; j <= mid && j <= right; j++) {
      long worth = old[j] + total[mid - j];
      if (worth > most) {
        most = worth;
        cut = j;
      }
    }
    best[start + mid * grams] = most;                      //@ store
    if (lo < mid) fill(lo, mid - 1, left, cut);            //@ before
    if (mid < hi) fill(mid + 1, hi, cut, right);           //@ behind
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <map>
#include <vector>
using namespace std;

long long bestHaul(const vector<vector<int>>& coins, int limit) {
  map<int, vector<int>, greater<int>> groups;
  for (const auto& coin : coins) groups[coin[0]].push_back(coin[1]);
  vector<long long> best(limit + 1, 0), old, total;        //@ begin
  int start = 0, grams = 1;

  function<void(int, int, int, int)> fill = [&](int lo, int hi, int left, int right) {
    int mid = (lo + hi) / 2;                               //@ middle
    long long most = -1;
    int cut = left;
    for (int j = left; j <= mid && j <= right; j++) {
      long long worth = old[j] + total[mid - j];
      if (worth > most) {
        most = worth;
        cut = j;
      }
    }
    best[start + mid * grams] = most;                      //@ store
    if (lo < mid) fill(lo, mid - 1, left, cut);            //@ before
    if (mid < hi) fill(mid + 1, hi, cut, right);           //@ behind
  };

  for (auto& group : groups) {
    grams = group.first;
    if (grams > limit) continue;
    int size = limit / grams + 1;
    vector<int>& sorted = group.second;
    sort(sorted.begin(), sorted.end(), greater<int>());
    total.assign(size, 0);
    for (int k = 0; k + 1 < size; k++) {
      total[k + 1] = total[k] + (k < (int)sorted.size() ? sorted[k] : 0);   //@ arch
    }
    for (start = 0; start < grams; start++) {
      old.clear();                                         //@ class
      for (int room = start; room <= limit; room += grams) old.push_back(best[room]);
      fill(0, (int)old.size() - 1, 0, (int)old.size() - 1);
    }
  }
  return best[limit];                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Most euros for each gram first',
      js: `
function bestHaul(coins, limit) {
  const order = coins.slice().sort((a, b) => b[1] * a[0] - a[1] * b[0]);
  let room = limit, sum = 0;
  for (const [grams, euros] of order) {
    if (grams <= room) {
      room -= grams;
      sum += euros;
    }
  }
  return sum;
}
`,
    },
    {
      name: 'Takes coins of a weight as they come',
      js: wrongWith({ sort: '' }),
    },
    {
      name: 'Reads from the table it writes to',
      js: wrongWith({ old: 'best[start + j * grams]' }),
    },
    {
      name: 'Moves the split while each step is better',
      js: `
function bestHaul(coins, limit) {
  const groups = new Map();
  for (const [grams, euros] of coins) {
    if (!groups.has(grams)) groups.set(grams, []);
    groups.get(grams).push(euros);
  }
  const best = new Array(limit + 1).fill(0);
  for (const grams of [...groups.keys()].sort((a, b) => b - a)) {
    const sorted = groups.get(grams).sort((a, b) => b - a), total = [0];
    for (let k = 0; k * grams <= limit; k++) total.push(total[k] + (sorted[k] ?? 0));
    const old = best.slice();
    for (let start = 0; start < grams && start <= limit; start++) {
      let cut = start;
      for (let room = start; room <= limit; room += grams) {
        const worth = (at) => old[at] + total[(room - at) / grams];
        while (cut + grams <= room && worth(cut + grams) >= worth(cut)) cut += grams;
        best[room] = worth(cut);
      }
    }
  }
  return best[limit];
}
`,
    },
    {
      name: 'Treats coins of one weight as equal',
      js: wrongWith({ next: 'sorted[0]' }),
    },
    {
      name: 'Adds up in 32 bits',
      js: wrongWith({ bits: ' | 0' }),
    },
    {
      name: 'Wants a full net',
      js: wrongWith({ empty: '-Infinity' }),
    },
  ],
  mistakes: [
    { title: 'Following the best cut step by step', text: 'The best cut only moves to the right, so it is tempting to push it on as long as the next place is better. But the earlier table goes up in steps: the next place can be worse and the one after the next much better.', wrong: 'Moves the split while each step is better', shows: { coins: [[4, 33], [1, 9], [1, 8], [1, 6], [1, 5]], limit: 4 } },
    { title: 'Forgetting to sort inside a weight', text: 'The totals only bend, and only then mean the best k coins, when the dearest coin comes first. In the order of the chest both the numbers and the halving are wrong.', wrong: 'Takes coins of a weight as they come', shows: { coins: [[3, 4], [3, 12], [2, 5]], limit: 5 } },
    { title: 'Writing into the numbers that are read', text: 'While a group of sizes is worked out, its old numbers are needed for other sizes as well. Without a copy a coin can come in through an earlier size and then once more.', wrong: 'Reads from the table it writes to', shows: { coins: [[1, 6], [3, 7]], limit: 3 } },
    { title: 'Using the plan for equal copies', text: 'For many copies of the same thing a window that slides along is enough. Here each coin has its own price, so the gain of one more coin is not always the same, and the window picks the wrong place.', wrong: 'Treats coins of one weight as equal', shows: { coins: [[2, 9], [2, 3], [3, 8]], limit: 5 } },
    { title: 'Sorting all coins by price per gram', text: 'That is right only if coins may be cut into pieces. A light coin with a good price can take the last gram that a heavy one needs.', wrong: 'Most euros for each gram first', shows: { coins: [[1, 5], [4, 16], [3, 11]], limit: 7 } },
  ],
  questions: [
    { q: 'Why does the number of different weights matter so much?', a: 'Without it every coin is a case of its own, and nothing faster than about coins times grams is known for the general question. Coins of the same weight take their places in a fixed order, and that turns 10,000 rounds into one.' },
    { q: 'Could I just throw away coins that can never be used?', a: 'Yes, of weight g only the best limit / g coins count. For heavy coins that helps a lot. But 100,000 coins with the weights 1 to 10 can be shared out so that not a single one goes, so it is not enough alone.' },
    { q: 'What are the best splits called in books?', a: 'The method is known as divide and conquer optimisation, and a table in which the best column only moves one way is called monotone. A method with the name SMAWK even saves the factor log L, but it is long to write down.' },
    { q: 'Does it matter in which order the weights come?', a: 'No. Each round gives the best table for all coins seen so far, whatever their order. The picture takes the heavy ones first, because then the last round has the longest groups.' },
    { q: 'How do I find out which coins are in the net?', a: 'Keep for each weight and each size how many coins were taken. Then walk back from the last weight: read the number, take so many of its best coins, and go on with the grams that are left.' },
  ],
  related: ['a-few-copies-of-each-item', 'pack-a-bag-with-single-items', 'very-large-bag-small-things', 'snow-ploughs-that-stand-along-the-road'],
}

// A whole solution with one mistake in it: the same halving as in the best one
function wrongWith({ sort = '.sort((a, b) => b - a)', old = 'old[j]', next = 'sorted[k]', bits = '', empty = '0' }) {
  return `
function bestHaul(coins, limit) {
  const groups = new Map();
  for (const [grams, euros] of coins) {
    if (!groups.has(grams)) groups.set(grams, []);
    groups.get(grams).push(euros);
  }
  const best = new Array(limit + 1).fill(${empty});
  best[0] = 0;
  for (const grams of [...groups.keys()].sort((a, b) => b - a)) {
    if (grams > limit) continue;
    const size = Math.floor(limit / grams) + 1, sorted = groups.get(grams)${sort}, total = [0];
    for (let k = 0; k + 1 < size; k++) total.push((total[k] + (k < sorted.length ? ${next} : 0))${bits});
    for (let start = 0; start < grams; start++) {
      const old = [];
      for (let room = start; room <= limit; room += grams) old.push(best[room]);
      const fill = (lo, hi, left, right) => {
        const mid = (lo + hi) >> 1;
        let most = -Infinity, cut = left;
        for (let j = left; j <= mid && j <= right; j++) {
          const worth = (${old} + total[mid - j])${bits};
          if (worth > most) { most = worth; cut = j; }
        }
        best[start + mid * grams] = most;
        if (lo < mid) fill(lo, mid - 1, left, cut);
        if (mid < hi) fill(mid + 1, hi, cut, right);
      };
      fill(0, old.length - 1, 0, old.length - 1);
    }
  }
  return Math.max(0, best[limit]);
}
`
}
