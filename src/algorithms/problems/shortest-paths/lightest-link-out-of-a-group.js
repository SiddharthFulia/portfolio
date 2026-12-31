const upTo = (n) => Array.from({ length: n }, (_, i) => i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const short = (xs) => (xs.length ? list(xs) : 'nobody')
// Houses with light in a bow on the left, dark ones in a bow on the right
const spots = (n, lit) => {
  const left = upTo(n).filter((h) => lit.includes(h)), right = upTo(n).filter((h) => !lit.includes(h)), pos = []
  for (const [side, x, way] of [[left, 0, -1], [right, 2.1, 1]]) side.forEach((h, i) => { const y = side.length > 1 ? i / (side.length - 1) : 0.5; pos[h] = [x + way * (1.1 - 3.4 * (y - 0.5) ** 2), y * 2] })
  return pos
}
const map = (n, cables, lit, more = {}) => ({ nodes: upTo(n), edges: cables, pos: spots(n, lit), ...more, tone: { kept: lit, ...more.tone } })

export default {
  rank: 450,
  title: 'Lightest link out of a group',
  known: ['cut property', 'light edge of a cut'],
  also: ['minimum crossing edge', 'cheapest edge across a cut', "one step of Prim's algorithm"],
  level: 'easy',
  tags: ['graph', 'spanning tree', 'greedy', 'hash set'],
  topics: ['mst', 'graphs', 'hash-tables'],
  about: 'After a storm only some houses have light. Which single cable brings it to one more house for the least money?',

  task: [
    'A storm has cut the power in a village with `n` houses, numbered from 0 to `n - 1`. The houses in the list `lit` have light again, all others are still dark.',
    'The electrician offers some cables. `cables[i]` is `[a, b, price]`: this cable would join the houses `a` and `b`. Light can run through it in both directions.',
    'Find the cheapest cable that brings light to a dark house. So one of its ends has light and the other has none. Return its number, which is its place in the list counted from 0. If several are equally cheap, take the smallest number. If there is none, return -1.',
  ],
  call: {
    name: 'nextCable',
    takes: {
      n: { type: 'int', label: 'Houses', min: 1, max: 20000, most: 8 },
      cables: { type: 'int[][]', label: 'Cables (a, b, price)', min: 0, max: 100000, least: 0, upTo: 50000, most: 11 },
      lit: { type: 'int[]', label: 'Houses with light', min: 0, max: 19999, least: 0, upTo: 20000, most: 8 },
    },
    gives: 'int',
    valid({ n, cables, lit }) {
      for (const c of cables) {
        if (c.length !== 3) return 'Each cable needs two houses and a price, such as [0, 3, 7].'
        if (c[0] >= n || c[1] >= n) return `There is no house ${Math.max(c[0], c[1])}. With ${n} houses the last one is ${n - 1}.`
        if (c[0] === c[1]) return `A cable joins house ${c[0]} with itself.`
        if (c[2] < 1) return 'A price is at least 1.'
      }
      if (lit.some((h) => h >= n)) return `There is no house ${lit.find((h) => h >= n)}. With ${n} houses the last one is ${n - 1}.`
      if (new Set(lit).size < lit.length) return 'A house stands in the list of light twice.'
    },
  },
  examples: [
    { in: { n: 7, cables: [[3, 5, 2], [0, 1, 9], [2, 3, 7], [1, 2, 3], [5, 4, 7], [0, 3, 5], [4, 6, 4], [5, 6, 8]], lit: [0, 5, 3] }, out: 2, why: 'Cables 1, 2, 4 and 7 lead from light into the dark, for 9, 7, 7 and 8. Two cost 7, and 2 is the smaller number. Cable 0 is cheaper, but 3 and 5 both have light.' },
    { in: { n: 4, cables: [[0, 1, 6], [2, 3, 1]], lit: [1, 0] }, out: -1, why: 'One cable joins two houses with light, the other one two dark houses. Neither helps.' },
    { in: { n: 5, cables: [[4, 0, 5], [1, 2, 3], [3, 0, 4]], lit: [0] }, out: 2, why: 'House 0 is the second end of cable 2. That does not matter, because light runs both ways.' },
  ],
  limits: [
    { is: '1 to 20,000 houses, 0 to 50,000 cables', so: 'One look at each cable is no work at all. Asking the whole list of lit houses for each of them is up to a billion steps.' },
    { is: '0 to 20,000 houses with light', so: 'If all have light, or none, no cable can lead from light to dark.' },
    { is: 'Prices from 1 to 100,000', met: ({ cables }) => cables.some((c) => c[2] === 1) || cables.some((c) => c[2] === 100000) },
  ],
  hints: [
    'Take one cable. What do you have to know about its two ends to say whether it brings light to somebody?',
    'There are three kinds of cables: light to light, dark to dark, and light to dark. Go through the list once and keep the cheapest of the third kind.',
    'You ask twice for each cable whether a house has light. How do you get this answer without reading the list `lit` again each time?',
  ],
  asks: {
    views: { village: { type: 'graph', label: 'violet: has light, numbers: price' } },
    *steps({ n, cables, lit }) {
      const draw = (say, picked = [], look = 'pair', vars = {}) => ({ say, vars, village: map(n, cables, lit, { tone: look === 'bad' ? { bad: picked.flatMap((i) => cables[i].slice(0, 2)) } : {}, paths: { [look]: picked.map((i) => cables[i].slice(0, 2)) } }) })
      yield draw('Seven houses after a storm. The houses 0, 3 and 5 on the left have light again. The lines are cables you could buy.')
      yield draw('Cable 0 costs only 2. But it joins 3 and 5, and both have light. Nobody would gain anything.', [0], 'bad', { cable: 0, price: 2 })
      yield draw('Cable 3 costs 3 and joins 1 and 2. Both are dark, so no light can come through it.', [3], 'bad', { cable: 3, price: 3 })
      yield draw('Only these four lead from light into the dark: cables 1, 2, 4 and 7, for 9, 7, 7 and 8.', [1, 2, 4, 7], 'pair')
      yield draw('The cheapest price is 7. Cables 2 and 4 both cost that much, so take the smaller number.', [2], 'good', { cable: 2, price: 7 })
      yield draw('Return 2, the number of the cable. Not the price, and not the house that gets light.', [2], 'good', { cable: 2, price: 7 })
    },
  },
  cases: [
    { name: 'One house', in: { n: 1, cables: [], lit: [0] } },
    { name: 'Nobody has light', in: { n: 3, cables: [[0, 1, 4], [1, 2, 6]], lit: [] } },
    { name: 'All have light', in: { n: 3, cables: [[0, 1, 4], [1, 2, 6]], lit: [2, 0, 1] } },
    { name: 'Two cables between the same houses', in: { n: 2, cables: [[0, 1, 8], [1, 0, 3]], lit: [1] } },
    { name: 'All cables cost the same', in: { n: 5, cables: [[0, 1, 6], [3, 4, 6], [1, 2, 6], [4, 2, 6], [0, 4, 6]], lit: [0, 1] } },
    { name: 'Only the last cable fits', in: { n: 6, cables: [[0, 1, 1], [1, 2, 2], [3, 4, 1], [4, 5, 3], [2, 3, 100000]], lit: [0, 1, 2] } },
    { name: 'One dark house', in: { n: 5, cables: [[0, 1, 2], [1, 2, 2], [2, 0, 5], [3, 1, 9], [4, 0, 1], [0, 3, 8]], lit: [4, 2, 1, 0] } },
    { name: 'Light at the second end', in: { n: 4, cables: [[1, 2, 5], [3, 0, 4], [0, 1, 6], [2, 0, 4]], lit: [0] } },
  ],
  large: [2000, 20000],
  random(r, n = r.int(2, 7)) {
    const cables = [], big = n > 7, m = big ? Math.floor(2.5 * n) : r.int(1, 9), part = r.pick([0.25, 0.5, 0.7])
    for (let t = 0; cables.length < m && t < 5 * m; t++) { const a = r.int(0, n - 1), b = r.int(0, n - 1); if (a !== b && (big || !cables.some((c) => c.slice(0, 2).includes(a) && c.slice(0, 2).includes(b)))) cables.push([a, b, r.int(1, big ? 100000 : 9)]) }
    return { n, cables, lit: r.shuffle(upTo(n)).filter(() => r.chance(part)) }
  },
  worst: (n) => ({ n, cables: Array.from({ length: Math.floor(2.5 * n) }, (_, i) => [i % n, (i * 7 + 1) % n === i % n ? (i + 1) % n : (i * 7 + 1) % n, 100000 - i]), lit: upTo(n) }),

  approaches: [
    {
      id: 'read-the-list',
      name: 'Look both houses up in the list',
      time: 'O(m · k)', space: 'O(1)',
      cost: 'For each of the m cables the list of the k houses with light is read up to twice.',
      idea: [
        'Go through the cables one after the other. For each end, read the list `lit` from the front until the house turns up or the list is over.',
        'If exactly one of the two ends is in the list, the cable leads from light into the dark. Compare its price with the cheapest one so far, and remember its number if it is cheaper.',
      ],
      right: 'A cable brings light to a dark house exactly if one end is lit and the other is not. Each cable gets this check, so none of the right kind is missed. Only a price that is really smaller replaces the one before, so among equals the first number stays.',
      use: 'When only a handful of houses have light. Nothing has to be prepared.',
      views: { village: { type: 'graph', label: 'violet: has light, green: the best so far' }, lit: { type: 'row', label: 'lit, read again for each end' } },
      *steps({ n, cables, lit }) {
        let best = -1, reads = 0
        const shown = upTo(Math.max(1, lit.length)).map((i) => lit[i] ?? 'none')
        const draw = (at, say, now, places = []) => ({ at, say, vars: { best, reads }, village: map(n, cables, lit, { paths: { ...(now === undefined ? {} : { now: [cables[now].slice(0, 2)] }), good: best < 0 ? [] : [cables[best].slice(0, 2)] } }), lit: { cells: shown, tone: { now: places } } })
        yield draw('begin', `Light is in ${lit.length === 1 ? 'house' : 'the houses'} ${short(lit)}. No cable is found yet, so best is -1.`)
        for (const [i, [a, b, price]] of cables.entries()) {
          const at = [lit.indexOf(a), lit.indexOf(b)], cost = at.map((x) => (x < 0 ? lit.length : x + 1)), places = at.filter((x) => x >= 0)
          reads += cost[0] + cost[1]
          const seen = `Cable ${i}: ${places.length ? [a, b].map((h, e) => (at[e] < 0 ? `${h} is not in the list` : `${h} stands at place ${at[e]}`)).join(', ') : `neither ${a} nor ${b} is in the list`}.`
          if (places.length !== 1) { yield draw(['look', 'skip'], `${seen} ${places.length ? 'Both have light already' : 'Both are dark'}, so it helps nobody.`, i, places); continue }
          if (best >= 0 && price >= cables[best][2]) { yield draw(['look', 'price'], `${seen} It leads into the dark, but ${price === cables[best][2] ? `cable ${best} costs ${price} too and came first` : `${price} is more than ${cables[best][2]}`}.`, i, places); continue }
          const before = best < 0 ? null : cables[best][2]
          best = i
          yield draw(['look', 'price', 'better'], `${seen} It leads into the dark for ${price}${before === null ? ', the first one that does' : `, cheaper than ${before}`}.`, undefined, places)
        }
        yield draw('end', best < 0 ? 'No cable leads from light into the dark. The answer is -1.' : `All cables are checked. Cable ${best} for ${cables[best][2]} is the cheapest. For that, ${reads} entries of the list were read.`)
        return best
      },
      code: {
        python: `
def next_cable(n, cables, lit):
    best = -1                                     #@ begin
    for i, (a, b, price) in enumerate(cables):
        if (a in lit) == (b in lit):              #@ look
            continue                              #@ skip
        if best < 0 or price < cables[best][2]:   #@ price
            best = i                              #@ better
    return best                                   #@ end
`,
        js: `
function nextCable(n, cables, lit) {
  let best = -1;                                  //@ begin
  for (let i = 0; i < cables.length; i++) {
    const [a, b, price] = cables[i];
    if (lit.includes(a) === lit.includes(b)) continue;   //@ look skip
    if (best < 0 || price < cables[best][2]) best = i;   //@ price better
  }
  return best;                                    //@ end
}
`,
        java: `
class Solution {
  static boolean has(int[] lit, int house) {
    for (int other : lit) {
      if (other == house) return true;
    }
    return false;
  }

  static int nextCable(int n, int[][] cables, int[] lit) {
    int best = -1;                                //@ begin
    for (int i = 0; i < cables.length; i++) {
      int a = cables[i][0], b = cables[i][1], price = cables[i][2];
      if (has(lit, a) == has(lit, b)) continue;   //@ look skip
      if (best < 0 || price < cables[best][2]) best = i;   //@ price better
    }
    return best;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

bool has(const vector<int>& lit, int house) {
  for (int other : lit) {
    if (other == house) return true;
  }
  return false;
}

int nextCable(int n, const vector<vector<int>>& cables, const vector<int>& lit) {
  int best = -1;                                  //@ begin
  for (int i = 0; i < (int)cables.size(); i++) {
    int a = cables[i][0], b = cables[i][1], price = cables[i][2];
    if (has(lit, a) == has(lit, b)) continue;     //@ look skip
    if (best < 0 || price < cables[best][2]) best = i;   //@ price better
  }
  return best;                                    //@ end
}
`,
      },
    },
    {
      id: 'mark-the-group',
      name: 'Mark the houses with light first',
      time: 'O(n + m)', space: 'O(n)',
      cost: 'One step per house to put up the marks, and then two looks at the marks for each cable.',
      idea: [
        'Prepare a row with one place for each house and write a 1 at every house that has light. From now on you do not have to search: whether house `h` has light stands at place `h`.',
        'Then go through the cables. If the marks of the two ends differ, the cable leads across, and its price may be the new best.',
      ],
      right: 'The marks say the same as the list, only in another form, so each cable is judged as before. A cable is worth a look exactly when its ends have different marks: 1 and 0, or 0 and 1. In which order its houses are named makes no difference.',
      use: 'Whenever you ask often whether something belongs to a group. If the things are not numbered from 0, a hash set does the same job.',
      views: { village: { type: 'graph', label: 'violet: has light, green: the best so far' }, light: { type: 'row', label: '1 at each house with light' } },
      *steps({ n, cables, lit }) {
        const light = Array(n).fill(0)
        let best = -1
        const draw = (at, say, now, places = [], vars = { best }) => ({ at, say, vars, village: map(n, cables, lit, { paths: { ...(now === undefined ? {} : { now: [cables[now].slice(0, 2)] }), good: best < 0 ? [] : [cables[best].slice(0, 2)] } }), light: { cells: light, tone: { now: places } } })
        for (const h of lit) light[h] = 1
        yield draw('mark', lit.length ? `One place for each house. ${list(lit)} ${lit.length === 1 ? 'has' : 'have'} light and ${lit.length === 1 ? 'gets' : 'get'} a 1.` : 'One place for each house. Nobody has light, so all marks are 0.', undefined, lit, {})
        for (const [i, [a, b, price]] of cables.entries()) {
          const seen = `Cable ${i} from ${a} to ${b}: the marks are ${light[a]} and ${light[b]}.`
          if (light[a] === light[b]) { yield draw(['look', 'skip'], `${seen} ${light[a] ? 'Both are lit already, so it would be wasted' : 'Both are dark, so no light can come from there'}.`, i, [a, b]); continue }
          if (best >= 0 && price >= cables[best][2]) { yield draw(['look', 'price'], `${seen} It leads across, but ${price === cables[best][2] ? `cable ${best} costs ${price} too and has the smaller number` : `costs ${price}, and cable ${best} only ${cables[best][2]}`}.`, i, [a, b]); continue }
          best = i
          yield draw(['look', 'price', 'better'], `${seen} It leads across, and ${price} is the cheapest price so far.`, undefined, [a, b])
        }
        yield draw('end', best < 0 ? 'No cable has different marks at its ends. The answer is -1.' : `Two looks for each cable were enough. The answer is cable ${best}, and house ${cables[best].slice(0, 2).find((h) => !light[h])} is the next one with light.`)
        return best
      },
      code: {
        python: `
def next_cable(n, cables, lit):
    light = [0] * n                               #@ mark
    for house in lit:
        light[house] = 1                          #@ mark

    best = -1
    for i, (a, b, price) in enumerate(cables):
        if light[a] == light[b]:                  #@ look
            continue                              #@ skip
        if best < 0 or price < cables[best][2]:   #@ price
            best = i                              #@ better
    return best                                   #@ end
`,
        js: `
function nextCable(n, cables, lit) {
  const light = Array(n).fill(0);                 //@ mark
  for (const house of lit) light[house] = 1;      //@ mark

  let best = -1;
  for (let i = 0; i < cables.length; i++) {
    const [a, b, price] = cables[i];
    if (light[a] === light[b]) continue;          //@ look skip
    if (best < 0 || price < cables[best][2]) best = i;   //@ price better
  }
  return best;                                    //@ end
}
`,
        java: `
class Solution {
  static int nextCable(int n, int[][] cables, int[] lit) {
    boolean[] light = new boolean[n];             //@ mark
    for (int house : lit) light[house] = true;    //@ mark

    int best = -1;
    for (int i = 0; i < cables.length; i++) {
      int a = cables[i][0], b = cables[i][1], price = cables[i][2];
      if (light[a] == light[b]) continue;         //@ look skip
      if (best < 0 || price < cables[best][2]) best = i;   //@ price better
    }
    return best;                                  //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int nextCable(int n, const vector<vector<int>>& cables, const vector<int>& lit) {
  vector<bool> light(n, false);                   //@ mark
  for (int house : lit) light[house] = true;      //@ mark

  int best = -1;
  for (int i = 0; i < (int)cables.size(); i++) {
    int a = cables[i][0], b = cables[i][1], price = cables[i][2];
    if (light[a] == light[b]) continue;           //@ look skip
    if (best < 0 || price < cables[best][2]) best = i;   //@ price better
  }
  return best;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Takes the cheapest cable that touches a lit house',
      js: `
function nextCable(n, cables, lit) {
  const light = new Set(lit);
  let best = -1;
  cables.forEach(([a, b, price], i) => {
    if ((light.has(a) || light.has(b)) && (best < 0 || price < cables[best][2])) best = i;
  });
  return best;
}
`,
    },
    {
      name: 'Asks only whether the first house has light',
      js: `
function nextCable(n, cables, lit) {
  const light = new Set(lit);
  let best = -1;
  cables.forEach(([a, b, price], i) => {
    if (light.has(a) && !light.has(b) && (best < 0 || price < cables[best][2])) best = i;
  });
  return best;
}
`,
    },
    {
      name: 'Takes the last of several equally cheap cables',
      js: `
function nextCable(n, cables, lit) {
  const light = new Set(lit);
  let best = -1;
  cables.forEach(([a, b, price], i) => {
    if (light.has(a) !== light.has(b) && (best < 0 || price <= cables[best][2])) best = i;
  });
  return best;
}
`,
    },
    {
      name: 'Takes the cheapest cable of all',
      js: `
function nextCable(n, cables, lit) {
  let best = -1;
  cables.forEach(([a, b, price], i) => {
    if (best < 0 || price < cables[best][2]) best = i;
  });
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Checking one end only', text: 'It is not enough that a lit house is at the cable. If both ends have light, you pay for nothing. The two ends have to be different.', wrong: 'Takes the cheapest cable that touches a lit house', shows: { n: 3, cables: [[0, 1, 2], [1, 2, 5]], lit: [0, 1] } },
    { title: 'Trusting the order of the two houses', text: 'A cable `[a, b, price]` can have the light at `a` or at `b`. Whoever tests only `a` misses half of all useful cables.', wrong: 'Asks only whether the first house has light', shows: { n: 2, cables: [[1, 0, 4]], lit: [0] } },
    { title: 'Comparing with <= in place of <', text: 'With <= a later cable of the same price replaces the earlier one. The task asks for the smallest number, so only a lower price may take over.', wrong: 'Takes the last of several equally cheap cables', shows: { n: 3, cables: [[0, 1, 6], [0, 2, 6]], lit: [0] } },
    { title: 'Forgetting that there may be none', text: 'If you begin with cable 0 as the best one, you return 0 even when it helps nobody. Begin with -1 and let the first cable that leads across take its place.' },
  ],
  questions: [
    { q: 'What does the cut property say?', a: 'Split the points of a network into two groups in any way you like. The cheapest link between the groups belongs to a cheapest network that connects everything. The split is called a cut, and the link the light edge of this cut.' },
    { q: 'Why does that link belong to a cheapest network?', a: 'Suppose a network does without it. Somewhere it still has to cross from one group to the other. Put the cheapest link in, and a ring appears that crosses twice. Take the other crossing out: all stays connected, and it did not become dearer.' },
    { q: 'How does this lead to the whole network?', a: 'Repeat it. Begin with one lit house, buy the cheapest cable into the dark, and count the new house to the lit ones. After n - 1 cables all have light at the lowest price. That is the method of Prim.' },
    { q: 'Do I have to look at all cables again after each step?', a: 'No. Only the cables of the new house change sides. Keep the cables that lead into the dark in a heap, and throw away those whose second house got light in the meantime.' },
  ],
  related: ['cheapest-network-that-connects-all', 'cheapest-network-with-some-links-built', 'k-groups-far-apart'],
}
