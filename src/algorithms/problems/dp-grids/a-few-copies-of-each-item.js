const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const spoken = (xs, last = 'and') => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} ${last} ${xs.at(-1)}`)
const sacks = (n) => (n === 1 ? '1 sack' : `${n} sacks`)
const kg = (n) => (n === 1 ? '1 kilo' : `${n} kilos`)
const KINDS = 'ABCD', TONES = ['pair', 'kept', 'good', 'now']
const nameOf = (k) => KINDS[k] ?? `kind ${k + 1}`
// Bundles of 1, 2, 4 … sacks, and what is left as the last one
const bundlesOf = (count) => { const all = []; for (let size = 1; count > 0; size *= 2) { all.push(Math.min(size, count)); count -= all.at(-1) } return all }
// A load as kilos in a row: each sack takes as many boxes as it weighs. `load` lists the kinds that are on board.
const mule = (goods, load, w, limit) => {
  const boxes = [...load].sort((a, b) => a - b).flatMap((k) => Array(goods[k][0]).fill(k)), tone = { gone: upTo(limit).slice(w) }
  boxes.forEach((k, i) => (tone[TONES[k % 4]] ??= []).push(i))
  return { cells: upTo(limit || 1).map((i) => (boxes[i] === undefined ? '' : nameOf(boxes[i]))), tone }
}
const LOAD = { type: 'row', label: 'the best load so far, one box for each kilo', index: false }
// All limits after one more sack or bundle: `size` sacks of kind k, which all come along or stay
const withBundle = (goods, best, k, size) => {
  const [kilos, worth] = goods[k]
  return best.map((old, w) => { const from = best[w - size * kilos]; return from && from.worth + size * worth > old.worth ? { worth: from.worth + size * worth, load: [...from.load, ...Array(size).fill(k)] } : old })
}

export default {
  rank: 522,
  title: 'A few copies of each item',
  known: ['bounded knapsack'],
  also: ['bounded knapsack problem', 'knapsack with limited copies', 'multiple knapsack items'],
  level: 'very hard',
  tags: ['dynamic programming', 'queue', 'remainders'],
  topics: ['dp-knapsack', 'queues'],
  about: 'Every item exists a few times, not once and not without end. Fill a bag of limited weight so that it is worth as much as possible.',

  task: [
    'A mule carries supplies up to a mountain hut, at most `limit` kilos in one go. In the valley there are a few goods in sacks. `goods` has an entry `[kilos, worth, stock]` for each kind: how heavy one sack is, how much it is worth to the hut, and how many sacks of it there are.',
    'Return the most the load can be worth. Of each kind you may take any number of sacks from 0 up to its stock. Only whole sacks are taken, and the mule may also carry less than it could.',
  ],
  call: {
    name: 'worthOfLoad',
    takes: {
      goods: { type: 'int[][]', label: 'Goods [kilos, worth, stock]', min: 1, max: 2000, least: 1, upTo: 100, most: 4, width: 3 },
      limit: { type: 'int', label: 'Limit of the mule', min: 0, max: 2000, most: 8 },
    },
    gives: 'int',
    valid: ({ goods }) => (goods.some(([, worth, stock]) => worth > 1000 || stock > 100) ? 'Goods: a sack is worth at most 1,000, and there are at most 100 of a kind.' : undefined),
  },
  examples: [
    { in: { goods: [[1, 2, 5], [2, 5, 2]], limit: 7 }, out: 16, why: 'Both sacks of 2 kilos and three of 1 kilo: 5 + 5 + 2 + 2 + 2 = 16. A third sack of 2 kilos would be better, but there is none.' },
    { in: { goods: [[2, 7, 2], [3, 10, 2]], limit: 6 }, out: 20, why: 'Two sacks of 3 kilos. The lighter ones are worth more per kilo, but there are only two of them, and nothing fits next to them.' },
    { in: { goods: [[3, 5, 90]], limit: 8 }, out: 10, why: 'There are 90 sacks, and the mule can carry two of them.' },
  ],
  limits: [
    { is: '1 to 100 kinds, with 1 to 100 sacks each', so: 'That can be 10,000 sacks. A row for each of them is a lot of work for something that repeats itself.' },
    { is: '0 to 2,000 kilos', so: 'A cell for each kind and each limit makes about 200,000. So the time for one cell matters.' },
    { is: 'A sack weighs 1 to 2,000 kilos and is worth 1 to 1,000', so: 'The largest possible answer is 2,000,000.', met: ({ goods }) => goods.some(([kilos]) => kilos === 2000) && goods.some(([, worth]) => worth === 1000) },
  ],
  hints: [
    'If each kind had just one sack, you would know what to do. Can you turn the task into that one?',
    'You want to be able to take any number from 0 to 7 sacks. Do you need seven single sacks for that, or can you tie some of them together?',
    'For one kind of 3 kilos: which smaller limits play a role for the limit 14? And which of them play a role for 17 as well?',
  ],
  asks: {
    views: { goods: { type: 'grid', label: 'goods in the valley' }, load: { type: 'row', label: 'on the mule, one box for each kilo', index: false } },
    *steps({ goods, limit }) {
      const table = { rows: goods, top: ['kilos', 'worth', 'stock'], left: goods.map((_, k) => nameOf(k)) }, draw = (say, load, tone = {}) => ({ say, goods: { ...table, tone }, load: mule(goods, load, limit, limit) })
      yield draw('The mule carries 7 kilos. Of A there are 5 sacks of 1 kilo, of B 2 sacks of 2 kilos.', [])
      yield draw('Only A: all 5 sacks are worth 5 · 2 = 10, and 2 kilos stay free.', [0, 0, 0, 0, 0], { pair: [[0, 2]] })
      yield draw('B is worth more per kilo. But there are only 2 sacks of it: 5 + 5 = 10, and 3 kilos are free.', [1, 1], { kept: [[1, 2]] })
      yield draw('Fill the rest with A: 5 + 5 + 2 + 2 + 2 = 16.', [0, 0, 0, 1, 1], { pair: [[0, 2]], kept: [[1, 2]] })
      yield draw('No other load is worth more. Return 16.', [0, 0, 0, 1, 1])
    },
  },
  hidden: [
    { name: 'Nothing can be carried', in: { goods: [[1, 9, 3]], limit: 0 }, breaks: 'Code that takes it for granted that there is more than one. Here there is just one.' },
    { name: 'All sacks are too heavy', in: { goods: [[5, 9, 3], [7, 20, 1]], limit: 4 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'All sacks fit', in: { goods: [[1, 3, 2], [2, 4, 2]], limit: 8 }, breaks: 'Code that ties bundles of 1, 2, 4 and does not cut the last one.', catches: ['Fills the row from left to right and forgets the stock', 'Ties bundles of 1, 2, 4 and does not cut the last one', 'Takes one sack of each kind at most'] },
    { name: 'Six sacks, all are needed', in: { goods: [[1, 5, 6], [1, 1, 4]], limit: 8 }, breaks: 'Code that takes one sack of each kind at most.', catches: ['Fills the row from left to right and forgets the stock', 'Ties bundles of 1, 2, 4 and does not cut the last one', 'Takes one sack of each kind at most'] },
    { name: 'Kilos stay free', in: { goods: [[3, 8, 5]], limit: 8 }, breaks: 'Code that takes one sack of each kind at most.', catches: ['Takes one sack of each kind at most'] },
    { name: 'One heavy sack beats many light ones', in: { goods: [[1, 1, 8], [7, 30, 1]], limit: 8 }, breaks: 'Bounds that are off by one: a walk that stops a step too early or goes one too far.' },
    { name: 'The better kind comes last', in: { goods: [[2, 3, 4], [2, 9, 3]], limit: 8 }, breaks: 'Code that fills the row from left to right and forgets the stock.', catches: ['Fills the row from left to right and forgets the stock', 'Takes one sack of each kind at most'] },
    { name: 'Two kinds of the same weight', in: { goods: [[3, 4, 1], [3, 5, 1]], limit: 8 }, breaks: 'Code that fills the row from left to right and forgets the stock.', catches: ['Fills the row from left to right and forgets the stock'] },
    { name: 'Four kinds', in: { goods: [[1, 1, 2], [2, 5, 1], [3, 7, 1], [4, 11, 1]], limit: 8 }, breaks: 'Code that takes all it can of the kind with the most worth per kilo.', catches: ['Fills the row from left to right and forgets the stock', 'Takes all it can of the kind with the most worth per kilo'] },
    { name: 'Random, size 100', size: 100, make: 'random', breaks: 'Code that takes all it can of the kind with the most worth per kilo.', catches: ['Fills the row from left to right and forgets the stock', 'Takes all it can of the kind with the most worth per kilo', 'Ties bundles of 1, 2, 4 and does not cut the last one', 'Takes one sack of each kind at most'] },
    { name: 'Hardest, size 100', size: 100, make: 'worst', breaks: 'Code that ties bundles of 1, 2, 4 and does not cut the last one.', catches: ['Fills the row from left to right and forgets the stock', 'Ties bundles of 1, 2, 4 and does not cut the last one', 'Takes one sack of each kind at most'] },
  ],
  random: (r, n) => ({ goods: r.list(n ?? r.int(1, 4), () => (n ? [r.int(1, 60), r.int(1, 1000), r.int(1, 100)] : [r.int(1, 4), r.int(1, 12), r.int(1, 5)])), limit: n ? n * 20 : r.int(3, 8) }),
  worst: (n) => ({ goods: upTo(n).map((i) => (i === 5 ? [2000, 1000, 1] : [1 + (i % 3), 40 + ((i * 7) % 11), 100])), limit: n * 20 }),

  approaches: [
    {
      id: 'every-sack-alone',
      name: 'Every sack as an item of its own',
      time: 'O(W · S)', space: 'O(W)', growth: false,
      cost: 'W is the limit and S the number of all sacks. For each sack every limit is looked at once. With 100 kinds of 100 sacks each and 2,000 kilos that makes 20 million.',
      idea: [
        'Five equal sacks are five items that happen to look the same. So forget the kinds, and go through the sacks one by one. For every limit from 0 up to that of the mule, `best` says what the load can be worth with the sacks so far.',
        'With a further sack each limit has two possibilities. Without the sack all stays as it was. With it the load is worth `worth` more than the best load of a limit that is `kilos` smaller. Go from the largest limit to the smallest, so that each sack is counted once.',
      ],
      right: 'Every load leaves some sacks and takes others, so for each sack both possibilities are looked at. Going down, the smaller limit still holds the number without this sack, so no sack is taken twice. More than `limit / kilos` sacks of a kind never fit, so the others need no turn.',
      use: 'When there are only a few copies of each kind. It is the bag with single items, without anything new.',
      views: { best: { type: 'grid', label: 'most worth for every limit in kilos' }, load: LOAD },
      *steps({ goods, limit }) {
        let best = upTo(limit + 1).map(() => ({ worth: 0, load: [] }))
        const draw = (at, say, vars, before, after, tone = {}, arrows = []) => ({ at, say, vars, best: { rows: [before, after].map((row) => row.map((x) => x?.worth ?? '')), top: upTo(limit + 1), left: ['before', 'with it'], tone, arrows }, load: mule(goods, (after[limit] ?? before[limit]).load, limit, limit) })
        yield draw('start', 'Without any sack every load is worth 0, whatever the limit is.', {}, best, best.map(() => null))
        for (const [k, [kilos, worth, stock]] of goods.entries()) {
          const turns = Math.min(stock, Math.floor(limit / kilos))
          if (!turns) { yield draw('copies', `A sack of ${nameOf(k)} weighs ${kg(kilos)}. That is too much for the mule.`, { kilos, worth }, best, best); continue }
          for (let turn = 1; turn <= turns; turn++) {
            const next = withBundle(goods, best, k, 1), old = best[limit].worth, less = best[limit - kilos].worth, taken = less + worth > old
            yield draw('sack', `${nameOf(k)}, sack ${turn}. For ${kg(limit)}: ${old} without it, or ${less} for ${kg(limit - kilos)} and ${worth} more, ${less + worth}. ${taken ? 'Take it' : 'Leave it'}. The other limits in the same way.`, { kilos, worth }, best, next, { pair: [[0, limit], [0, limit - kilos]], good: next.flatMap((x, w) => (x.worth > best[w].worth ? [[1, w]] : [])) }, [[[0, taken ? limit - kilos : limit], [1, limit]]])
            best = next
          }
        }
        yield draw('end', `The last limit is that of the mule: ${best[limit].worth}.${best[limit].load.length ? ` On board ${best[limit].load.length === 1 ? 'is' : 'are'} ${sacks(best[limit].load.length)}.` : ' Nothing comes along.'}`, {}, best, best, { good: [[1, limit]] })
        return best[limit].worth
      },
      code: {
        python: `
def worth_of_load(goods, limit):
    best = [0] * (limit + 1)                         #@ start
    for kilos, worth, stock in goods:
        for _ in range(min(stock, limit // kilos)):  #@ copies
            for w in range(limit, kilos - 1, -1):
                best[w] = max(best[w], best[w - kilos] + worth)   #@ sack
    return best[limit]                               #@ end
`,
        js: `
function worthOfLoad(goods, limit) {
  const best = new Array(limit + 1).fill(0);         //@ start
  for (const [kilos, worth, stock] of goods) {
    const turns = Math.min(stock, Math.floor(limit / kilos));
    for (let turn = 0; turn < turns; turn++) {       //@ copies
      for (let w = limit; w >= kilos; w--) {
        best[w] = Math.max(best[w], best[w - kilos] + worth);   //@ sack
      }
    }
  }
  return best[limit];                                //@ end
}
`,
        java: `
class Solution {
  static int worthOfLoad(int[][] goods, int limit) {
    int[] best = new int[limit + 1];                 //@ start
    for (int[] kind : goods) {
      int kilos = kind[0], worth = kind[1], turns = Math.min(kind[2], limit / kilos);
      for (int turn = 0; turn < turns; turn++) {     //@ copies
        for (int w = limit; w >= kilos; w--) {
          best[w] = Math.max(best[w], best[w - kilos] + worth);   //@ sack
        }
      }
    }
    return best[limit];                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int worthOfLoad(const vector<vector<int>>& goods, int limit) {
  vector<int> best(limit + 1, 0);                    //@ start
  for (const auto& kind : goods) {
    int kilos = kind[0], worth = kind[1], turns = min(kind[2], limit / kilos);
    for (int turn = 0; turn < turns; turn++) {       //@ copies
      for (int w = limit; w >= kilos; w--) {
        best[w] = max(best[w], best[w - kilos] + worth);   //@ sack
      }
    }
  }
  return best[limit];                                //@ end
}
`,
      },
    },
    {
      id: 'bundles-of-1-2-4',
      name: 'Tie bundles of 1, 2, 4, 8 … sacks',
      time: 'O(n · W · log c)', space: 'O(W)', growth: false,
      cost: 'n is the number of kinds, W the limit and c the largest stock. 100 sacks become 7 bundles, so there are 7 rounds in place of 100.',
      idea: [
        'Nobody has to decide about each of 5 equal sacks, only about their number, from 0 to 5. So tie them into bundles of 1, 2 and 2. With these you can still take every number: 3 is 1 + 2, 4 is 2 + 2, and 5 is all three.',
        'In general take 1, 2, 4, 8 and so on, each twice as large as the one before, and at last a bundle with what is left. Each bundle is then one single item, with its weight and its worth, that comes along or stays.',
      ],
      right: 'The bundles 1, 2, 4 … 2ᵏ give every number up to one less than the next power of two, as in binary numbers. The last bundle holds the r sacks that are left. Smaller numbers are made without it, larger ones with it and the others. And no more sacks than the stock can come out, because together the bundles are just the stock.',
      use: 'The best choice most of the time: a few more lines than the first way, and nearly as fast as the last one.',
      views: { bundles: { type: 'grid', label: 'which bundles make which number of sacks' }, best: { type: 'grid', label: 'most worth for every limit in kilos' }, load: LOAD },
      *steps({ goods, limit }) {
        let best = upTo(limit + 1).map(() => ({ worth: 0, load: [] })), table = { rows: [['']], tone: { gone: [[0, 0]] } }
        const draw = (at, say, vars, before, after, tone = {}, arrows = []) => ({ at, say, vars, bundles: table, best: { rows: [before, after].map((row) => row.map((x) => x?.worth ?? '')), top: upTo(limit + 1), left: ['before', 'with it'], tone, arrows }, load: mule(goods, (after[limit] ?? before[limit]).load, limit, limit) }), none = best.map(() => null)
        yield draw('start', 'Without any sack every load is worth 0, whatever the limit is.', {}, best, none)
        for (const [k, [kilos, worth, stock]] of goods.entries()) {
          const count = Math.min(stock, Math.floor(limit / kilos)), sizes = bundlesOf(count)
          if (!count) { yield draw('left', `A sack of ${nameOf(k)} weighs ${kg(kilos)}. That is too much for the mule.`, { kilos, worth }, best, best); continue }
          // Which bundles make the number m: the large ones first, as long as they fit
          const used = upTo(count + 1).map((m) => { const on = sizes.map(() => false); for (let b = sizes.length - 1; b >= 0; b--) if (sizes[b] <= m) { on[b] = true; m -= sizes[b] } return on })
          const show = (now) => ({ rows: sizes.map((s, b) => used.map((on) => (on[b] ? s : ''))), top: upTo(count + 1), left: sizes.map((s) => (s === 1 ? '1 sack' : `${s} sacks`)), tone: { [TONES[k % 4]]: sizes.flatMap((_, b) => used.flatMap((on, m) => (on[b] && b !== now ? [[b, m]] : []))), good: now === undefined ? [] : used.flatMap((on, m) => (on[now] ? [[now, m]] : [])) } })
          table = show()
          yield draw('size', `${nameOf(k)}: ${sacks(count)} ${count < stock ? 'fit' : count === 1 ? 'is there' : 'are there'}. ${sizes.length === 1 ? 'That is a single bundle.' : `Tie bundles of ${spoken(sizes)}. Each column shows how a number from 0 to ${count} is made of them.`}`, { kilos, worth }, best, none)
          for (const [b, size] of sizes.entries()) {
            const next = withBundle(goods, best, k, size), heavy = size * kilos, old = best[limit].worth, less = best[limit - heavy].worth, all = less + size * worth, taken = all > old
            table = show(b)
            yield draw('bundle', `Bundle of ${sacks(size)}: ${kg(heavy)}, worth ${size * worth}. For ${kg(limit)}: ${old} without it, ${less} + ${size * worth} = ${all} with it. ${taken ? 'Take it.' : 'Leave it.'}`, { kilos, worth, size }, best, next, { pair: [[0, limit], [0, limit - heavy]], good: next.flatMap((x, w) => (x.worth > best[w].worth ? [[1, w]] : [])) }, [[[0, taken ? limit - heavy : limit], [1, limit]]])
            best = next
          }
        }
        yield draw('end', `All bundles had their turn. For ${kg(limit)} the best load is worth ${best[limit].worth}.`, {}, best, best, { good: [[1, limit]] })
        return best[limit].worth
      },
      code: {
        python: `
def worth_of_load(goods, limit):
    best = [0] * (limit + 1)                         #@ start
    for kilos, worth, stock in goods:
        left, size = min(stock, limit // kilos), 1   #@ left
        while left > 0:
            size = min(size, left)                   #@ size
            heavy, value = size * kilos, size * worth
            for w in range(limit, heavy - 1, -1):
                best[w] = max(best[w], best[w - heavy] + value)   #@ bundle
            left -= size
            size *= 2
    return best[limit]                               #@ end
`,
        js: `
function worthOfLoad(goods, limit) {
  const best = new Array(limit + 1).fill(0);         //@ start
  for (const [kilos, worth, stock] of goods) {
    let left = Math.min(stock, Math.floor(limit / kilos));   //@ left
    for (let size = 1; left > 0; size *= 2) {
      size = Math.min(size, left);                   //@ size
      const heavy = size * kilos, value = size * worth;
      for (let w = limit; w >= heavy; w--) {
        best[w] = Math.max(best[w], best[w - heavy] + value);   //@ bundle
      }
      left -= size;
    }
  }
  return best[limit];                                //@ end
}
`,
        java: `
class Solution {
  static int worthOfLoad(int[][] goods, int limit) {
    int[] best = new int[limit + 1];                 //@ start
    for (int[] kind : goods) {
      int left = Math.min(kind[2], limit / kind[0]);   //@ left
      for (int size = 1; left > 0; size *= 2) {
        size = Math.min(size, left);                 //@ size
        int heavy = size * kind[0], value = size * kind[1];
        for (int w = limit; w >= heavy; w--) {
          best[w] = Math.max(best[w], best[w - heavy] + value);   //@ bundle
        }
        left -= size;
      }
    }
    return best[limit];                              //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int worthOfLoad(const vector<vector<int>>& goods, int limit) {
  vector<int> best(limit + 1, 0);                    //@ start
  for (const auto& kind : goods) {
    int left = min(kind[2], limit / kind[0]);        //@ left
    for (int size = 1; left > 0; size *= 2) {
      size = min(size, left);                        //@ size
      int heavy = size * kind[0], value = size * kind[1];
      for (int w = limit; w >= heavy; w--) {
        best[w] = max(best[w], best[w - heavy] + value);   //@ bundle
      }
      left -= size;
    }
  }
  return best[limit];                                //@ end
}
`,
      },
    },
    {
      id: 'a-window-in-each-lane',
      name: 'A moving window for each remainder',
      time: 'O(n · W)', space: 'O(W)', growth: false,
      cost: 'n is the number of kinds and W the limit. For each kind every limit enters the queue once and leaves it at most once, however large the stock is.',
      idea: [
        'Take a kind of 2 kilos. With it you get from limit 1 to 3, 5 and 7, never to 4. So the limits fall into lanes, one for each remainder, and each lane can be done alone. Place `j` in a lane may begin at one of the places from `j - stock` to `j` and adds `worth` for each step.',
        'These sums change with every place. So take `j · worth` away from each old entry. The numbers are fair then: whoever is larger now stays larger for all later places. What is wanted is only the largest entry in a window that moves on by one place each time, and a queue does that.',
      ],
      right: 'From place `i` to place `j` it takes `j - i` sacks, and that is allowed as long as it is not more than the stock. The load is then worth `old[i] + (j - i) · worth`, which is `fair[i] + j · worth`. The second part is the same for all candidates, so the largest fair number decides. An entry with a larger one behind it can never win again, so it may leave the queue.',
      use: 'When there are many copies of each kind and the limit is large. It is also the example to learn where a window can take the place of an inner loop.',
      views: { best: { type: 'grid', label: 'limits in kilos, one lane at a time' }, load: LOAD },
      *steps({ goods, limit }) {
        let best = upTo(limit + 1).map(() => ({ worth: 0, load: [] })), fair = best.map(() => ''), next = best.map(() => null)
        const draw = (at, say, vars, tone = {}, arrows = [], w = limit) => ({ at, say, vars, best: { rows: [best.map((x) => x.worth), fair, next.map((x) => x?.worth ?? '')], top: upTo(limit + 1), left: ['old', 'fair', 'new'], tone, arrows }, load: mule(goods, (next[w] ?? best[w]).load, w, limit) })
        yield draw('start', 'Without any sack every load is worth 0, whatever the limit is.', {})
        for (const [k, [kilos, worth, stock]] of goods.entries()) {
          fair = best.map(() => ''); next = best.map(() => null)
          const lanes = Math.min(kilos, limit + 1)
          for (let rest = 0; rest < lanes; rest++) {
            const lane = upTo(limit + 1).filter((w) => w % kilos === rest)
            let line = []
            fair = best.map(() => '')
            if (kilos > 1 && lane.length > 1) yield draw('lane', `${nameOf(k)}, ${kg(kilos)}: the limits ${spoken(lane)} form a lane. No sack of ${nameOf(k)} leads out of it.`, { kilos, worth, rest }, { [TONES[k % 4]]: lane.map((w) => [0, w]) })
            for (const [j, w] of lane.entries()) {
              const value = best[w].worth - j * worth, less = line.filter((x) => x.value <= value), far = line.filter((x) => x.value > value && x.j < j - stock)
              fair = fair.map((x, i) => (i === w ? value : x))
              line = [...line.filter((x) => x.value > value && x.j >= j - stock), { j, w, value }]
              const top = line[0], more = j - top.j
              next = next.map((x, i) => (i === w ? { worth: top.value + j * worth, load: [...best[top.w].load, ...Array(more).fill(k)] } : x))
              if (lane.length === 1 && w < limit) continue
              yield draw([...(less.length ? ['worse'] : []), ...(far.length ? ['far'] : []), 'write'], `${nameOf(k)}, limit ${w}: fair is ${best[w].worth} - ${j} · ${worth} = ${value}. The largest in the window is ${top.value}${more ? ` at limit ${top.w}` : ' itself'}, so ${more ? sacks(more) : 'no sack'} of ${nameOf(k)}. ${top.value} + ${j * worth} = ${top.value + j * worth}.`, { kilos, worth, rest, j }, { now: [[0, w]], pair: line.slice(1).map((x) => [1, x.w]), gone: lane.filter((x) => x < w && !line.some((y) => y.w === x)).map((x) => [1, x]), good: [[1, top.w], [2, w]] }, [], w)
            }
          }
          best = next.map((x, w) => x ?? best[w])
        }
        yield draw('end', `All kinds had their turn. For ${kg(limit)} the best load is worth ${best[limit].worth}.`, {}, { good: [[2, limit]] })
        return best[limit].worth
      },
      code: {
        python: `
from collections import deque

def worth_of_load(goods, limit):
    best = [0] * (limit + 1)                         #@ start
    for kilos, worth, stock in goods:
        for rest in range(min(kilos, limit + 1)):
            line = deque()                           #@ lane
            for j, w in enumerate(range(rest, limit + 1, kilos)):
                fair = best[w] - j * worth
                while line and line[-1][1] <= fair:
                    line.pop()                       #@ worse
                line.append((j, fair))
                if line[0][0] < j - stock:
                    line.popleft()                   #@ far
                best[w] = line[0][1] + j * worth     #@ write
    return best[limit]                               #@ end
`,
        js: `
function worthOfLoad(goods, limit) {
  const best = new Array(limit + 1).fill(0);         //@ start
  for (const [kilos, worth, stock] of goods) {
    for (let rest = 0; rest < kilos && rest <= limit; rest++) {
      const line = [];                               //@ lane
      let front = 0;
      for (let j = 0, w = rest; w <= limit; j++, w += kilos) {
        const fair = best[w] - j * worth;
        while (line.length > front && line.at(-1).fair <= fair) line.pop();   //@ worse
        line.push({ j, fair });
        if (line[front].j < j - stock) front++;      //@ far
        best[w] = line[front].fair + j * worth;      //@ write
      }
    }
  }
  return best[limit];                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int worthOfLoad(int[][] goods, int limit) {
    int[] best = new int[limit + 1];                 //@ start
    for (int[] kind : goods) {
      int kilos = kind[0], worth = kind[1], stock = kind[2];
      for (int rest = 0; rest < kilos && rest <= limit; rest++) {
        Deque<int[]> line = new ArrayDeque<>();      //@ lane
        for (int j = 0, w = rest; w <= limit; j++, w += kilos) {
          int fair = best[w] - j * worth;
          while (!line.isEmpty() && line.peekLast()[1] <= fair) line.pollLast();   //@ worse
          line.addLast(new int[] {j, fair});
          if (line.peekFirst()[0] < j - stock) line.pollFirst();   //@ far
          best[w] = line.peekFirst()[1] + j * worth;   //@ write
        }
      }
    }
    return best[limit];                              //@ end
  }
}
`,
        cpp: `
#include <deque>
#include <utility>
#include <vector>
using namespace std;

int worthOfLoad(const vector<vector<int>>& goods, int limit) {
  vector<int> best(limit + 1, 0);                    //@ start
  for (const auto& kind : goods) {
    int kilos = kind[0], worth = kind[1], stock = kind[2];
    for (int rest = 0; rest < kilos && rest <= limit; rest++) {
      deque<pair<int, int>> line;                    //@ lane
      for (int j = 0, w = rest; w <= limit; j++, w += kilos) {
        int fair = best[w] - j * worth;
        while (!line.empty() && line.back().second <= fair) line.pop_back();   //@ worse
        line.push_back({j, fair});
        if (line.front().first < j - stock) line.pop_front();   //@ far
        best[w] = line.front().second + j * worth;   //@ write
      }
    }
  }
  return best[limit];                                //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Fills the row from left to right and forgets the stock',
      js: `
function worthOfLoad(goods, limit) {
  const best = new Array(limit + 1).fill(0);
  for (const [kilos, worth] of goods) for (let w = kilos; w <= limit; w++) best[w] = Math.max(best[w], best[w - kilos] + worth);
  return best[limit];
}
`,
    },
    {
      name: 'Takes all it can of the kind with the most worth per kilo',
      js: `
function worthOfLoad(goods, limit) {
  let total = 0;
  for (const [kilos, worth, stock] of [...goods].sort((a, b) => b[1] / b[0] - a[1] / a[0])) {
    const count = Math.min(stock, Math.floor(limit / kilos));
    total += count * worth;
    limit -= count * kilos;
  }
  return total;
}
`,
    },
    {
      name: 'Ties bundles of 1, 2, 4 and does not cut the last one',
      js: `
function worthOfLoad(goods, limit) {
  const best = new Array(limit + 1).fill(0);
  for (const [kilos, worth, stock] of goods) {
    for (let size = 1; size <= stock; size *= 2) for (let w = limit; w >= size * kilos; w--) best[w] = Math.max(best[w], best[w - size * kilos] + size * worth);
  }
  return best[limit];
}
`,
    },
    {
      name: 'Takes one sack of each kind at most',
      js: `
function worthOfLoad(goods, limit) {
  const best = new Array(limit + 1).fill(0);
  for (const [kilos, worth] of goods) for (let w = limit; w >= kilos; w--) best[w] = Math.max(best[w], best[w - kilos] + worth);
  return best[limit];
}
`,
    },
  ],
  mistakes: [
    { title: 'Going from left to right', text: 'Then a sack can build on an entry that holds a sack of the same kind already. That is right when there are any number of them. Here it takes more than the stock.', wrong: 'Fills the row from left to right and forgets the stock', shows: { goods: [[1, 4, 2]], limit: 3 } },
    { title: 'Taking the best kind first', text: 'Worth per kilo is a good guide, but sacks cannot be cut. A few kilos that stay free at the end can cost more than a slightly worse kind.', wrong: 'Takes all it can of the kind with the most worth per kilo', shows: { goods: [[2, 7, 2], [3, 10, 2]], limit: 6 } },
    { title: 'Forgetting to cut the last bundle', text: 'Bundles of 1, 2 and 4 are 7 sacks. If there are only 5, the last bundle has to be 2. Otherwise loads come out that nobody can pack.', wrong: 'Ties bundles of 1, 2, 4 and does not cut the last one', shows: { goods: [[1, 3, 5]], limit: 7 } },
    { title: 'Taking the stock for a detail', text: 'Whoever writes the loop for single items and does not look at the third number takes at most one sack of a kind.', wrong: 'Takes one sack of each kind at most', shows: { goods: [[2, 5, 3]], limit: 6 } },
  ],
  questions: [
    { q: 'How is this related to the other two bag problems?', a: 'With a stock of 1 it is the bag with single items, with a stock of `limit / kilos` or more it is the one where you may take everything again. All three keep the same row of numbers. Only the way through the row differs.' },
    { q: 'Why bundles of 1, 2, 4 and not of 1, 3, 9?', a: 'A bundle comes along or stays, that is two possibilities. With 1 and 3 you cannot make 2. Powers of two are the largest steps that leave no gap, for the same reason why binary numbers work.' },
    { q: 'Which way is faster in practice?', a: 'For a small stock the bundles, because their inner loop is very short. The queue does more for each entry. It wins when the stock goes into the hundreds, and in contests with tight limits.' },
    { q: 'Do negative fair numbers do any harm?', a: 'No. They are only compared with each other, and at the end `j · worth` is added again. The result is never smaller than the old entry, because the entry itself is always in the window.' },
    { q: 'How do I find out how many sacks of each kind to take?', a: 'Keep a row for each kind, with the number of sacks next to the worth. In the last row look at the limit, note the number, go back by that many sacks, and look into the row before.' },
  ],
  related: ['pack-a-bag-with-single-items', 'items-you-may-take-again', 'largest-value-in-every-window'],
}
