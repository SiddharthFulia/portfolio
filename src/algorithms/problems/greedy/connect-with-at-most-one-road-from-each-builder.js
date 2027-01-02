const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const nameOf = ([a, b]) => `${a}-${b}`
const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
// Roads between the same two villages share one line in the picture
function lines(roads) {
  const at = new Map()
  for (const [a, b, c] of roads) { const k = a < b ? `${a},${b}` : `${b},${a}`; if (!at.has(k)) at.set(k, [Math.min(a, b), Math.max(a, b), new Set()]); at.get(k)[2].add(c) }
  return [...at.values()].map(([a, b, c]) => [a, b, [...c].map((x) => `b${x}`).join(' ')])
}
const network = (n, roads, paths = {}, tone = {}) => ({ nodes: range(0, n).map(String), edges: lines(roads), paths: Object.fromEntries(Object.entries(paths).map(([k, is]) => [k, is.map((i) => roads[i].slice(0, 2))])), tone })
const buildersOf = (roads) => [...new Set(roads.map((r) => r[2]))].sort((a, b) => a - b)
const byBuilder = (roads, chosen, tone = {}) => { const all = buildersOf(roads), at = new Map(chosen.map((i) => [roads[i][2], i])); return { rows: [all.map((b) => (at.has(b) ? nameOf(roads[at.get(b)]) : ''))], top: all.map((b) => `b${b}`), tone: Object.fromEntries(Object.entries(tone).map(([k, is]) => [k, is.map((i) => [0, all.indexOf(roads[i][2])])])) } }
// The chosen roads on the way from a to b, or nothing if there is none
function wayBetween(n, roads, chosen, a, b) {
  const came = Array(n).fill(null), todo = [a]
  came[a] = [a, -1]
  for (const v of todo) for (const i of chosen) { const [p, q] = roads[i], w = p === v ? q : q === v ? p : -1; if (w >= 0 && !came[w]) { came[w] = [v, i]; todo.push(w) } }
  if (!came[b]) return null
  const out = []
  while (b !== a) { out.push(came[b][1]); b = came[b][0] }
  return out
}
// A second way to the answer for the large tests. It starts at the other end: at roads that close no circle, and it looks for a free builder
function fromTheOtherEnd({ n, roads }) {
  const chosen = new Set()
  const groups = (without) => { const g = range(0, n), top = (x) => { while (g[x] !== x) x = g[x]; return x }; for (const i of chosen) if (i !== without) g[top(roads[i][0])] = top(roads[i][1]); return g.map((_, x) => top(x)) }
  for (;;) {
    const all = groups(-1), before = new Map(), queue = []
    roads.forEach(([a, b], i) => { if (all[a] !== all[b]) { before.set(i, -1); queue.push(i) } })
    let end = -1
    for (const x of queue) {
      const y = [...chosen].find((i) => roads[i][2] === roads[x][2])
      if (y === undefined) { end = x; break }
      if (before.has(y)) continue
      before.set(y, x)
      const g = groups(y)
      roads.forEach(([a, b], z) => { if (!chosen.has(z) && !before.has(z) && g[a] !== g[b]) { before.set(z, y); queue.push(z) } })
    }
    if (end < 0) return chosen.size
    for (let i = end; i >= 0; i = before.get(i)) if (chosen.has(i)) chosen.delete(i); else chosen.add(i)
  }
}
const offers = (r, m, villages, builders) => range(0, m).map(() => { const a = r.int(0, villages - 1), b = r.int(0, villages - 2); return [a, b >= a ? b + 1 : b, r.int(0, builders - 1)] })
// Builder 0 has one offer only. For it builder 1 has to move on, and so on to the last one
function longChain(r, n) {
  const k = Math.max(1, Math.min(48, (n - 1) >> 1)), at = r.shuffle(range(0, k + 2)), road = (i, b) => (r.chance(0.5) ? [at[i], at[i + 1], b] : [at[i + 1], at[i], b])
  return { n: k + 2, roads: [...range(1, k + 1).map((b) => road(b - 1, b)), ...r.shuffle(range(1, k + 1)).map((b) => road(b, b)), road(0, 0)] }
}
const NETWORK = { type: 'graph', label: 'villages and offers, b1 for builder 1' }
const MINE = { type: 'grid', label: 'accepted road of each builder' }

export default {
  rank: 22010,
  title: 'Connect with at most one road from each builder',
  known: ['Matroid intersection', 'Rainbow forest', 'Augmenting path'],
  also: ['colourful spanning tree', 'rainbow spanning tree', 'edges of different colours without a cycle', 'one edge per colour'],
  level: 'very hard',
  sections: ['shortest-paths', 'advanced-graphs'],
  parts: { greedy: 'best-first', 'shortest-paths': 'minimum-spanning-tree', 'advanced-graphs': 'matching' },
  tags: ['greedy', 'graph', 'breadth-first search', 'matching', 'spanning tree'],
  topics: ['mst', 'graph-traversal'],
  about: 'Each builder lays one road at most, and the roads must not close a circle. Taking whatever still fits is not enough here.',

  task: [
    'A flood has washed away all roads between `n` villages, numbered from 0 to `n - 1`. An entry `[a, b, builder]` in `roads` is an offer: this builder would lay a new road between the villages `a` and `b`.',
    'Each builder has one team, so **at most one** of its offers can be accepted. And nobody pays for a road between two villages that are connected already, also past others. So the accepted roads must not close a circle.',
    'Return the largest number of offers that can be accepted together.',
  ],
  call: {
    name: 'mostRoads',
    takes: {
      n: { type: 'int', label: 'Villages', min: 1, max: 50, most: 7 },
      roads: { type: 'int[][]', label: 'Offers: a, b and the builder', min: 0, max: 49, least: 0, upTo: 250, most: 8 },
    },
    gives: 'int',
    valid({ n, roads }) {
      const odd = roads.find((x) => x.length !== 3 || x[0] >= n || x[1] >= n || x[0] === x[1])
      if (odd) return `[${odd.join(', ')}] is no offer. Write two different villages from 0 to ${n - 1} and the number of a builder.`
    },
  },
  examples: [
    { in: { n: 6, roads: [[2, 5, 3], [0, 1, 0], [3, 1, 0], [2, 4, 1], [4, 1, 1], [0, 4, 2], [2, 0, 4]] }, out: 5, why: 'Builder 0 lays 3-1, builder 1 lays 4-1, and the builders 2, 3 and 4 lay the only road each of them offers. Then all six villages are connected.' },
    { in: { n: 4, roads: [[0, 1, 0], [1, 0, 1], [2, 3, 2], [1, 2, 2]] }, out: 2, why: 'The first two offers join the same villages, and the other two come from the same builder. So one of each pair is the most.' },
    { in: { n: 1, roads: [] }, out: 0, why: 'One village needs no road, and nobody offers one.' },
  ],
  limits: [
    { is: '1 to 50 villages and builders', so: 'No more than 49 roads can be accepted, so a way may do quite some work for each of them.' },
    { is: '0 to 250 offers', so: 'Trying all choices is hopeless, as each further offer can double them.' },
  ],
  hints: [
    'Accept offers as long as one fits. In the first sample that can end with four. Which accepted road would you take back to get on?',
    'A road that closes a circle fits again as soon as one road of this circle steps aside. And its builder is free then, and may have another offer.',
    'That one may close a circle too, and so on. Look for the shortest chain of this kind, from a builder without a road to a road that closes no circle.',
  ],
  asks: {
    views: { network: NETWORK, mine: MINE },
    *steps({ n, roads }) {
      yield { say: 'Six villages and seven offers. On each line stands the builder who would lay it. Builder 0 offers 0-1 and also 3-1.', network: network(n, roads, { now: [1, 2] }), mine: byBuilder(roads, []) }
      yield { say: 'Both of them cannot be accepted, since builder 0 has only one team.', network: network(n, roads, { bad: [1, 2] }), mine: byBuilder(roads, []) }
      yield { say: 'The roads 2-4, 0-4 and 2-0 come from three builders. But together they close a circle, and that is not allowed either.', network: network(n, roads, { bad: [3, 5, 6] }), mine: byBuilder(roads, [3, 5, 6], { bad: [3, 5, 6] }) }
      yield { say: 'These four are fine together. Builder 4 has only 2-0 to offer, and that would close the circle again. So nothing more fits.', network: network(n, roads, { kept: [0, 1, 3, 5], bad: [6] }), mine: byBuilder(roads, [0, 1, 3, 5]) }
      yield { say: 'With other roads from the builders 0 and 1 there is room for it. Five roads are accepted, and more are never possible with six villages.', network: network(n, roads, { good: [0, 2, 4, 5, 6] }), mine: byBuilder(roads, [0, 2, 4, 5, 6], { good: [0, 2, 4, 5, 6] }) }
    },
  },
  hidden: [
    { name: 'Stuck one short', in: { n: 3, roads: [[1, 0, 3], [2, 1, 3], [1, 0, 1]] }, breaks: 'Accepting the offers as they come. After 1-0 from builder 3 nothing fits, but with 2-1 from it there is room for builder 1.', catches: ['Accepts whatever still fits'] },
    { name: 'One step aside', in: { n: 3, roads: [[0, 1, 3], [1, 0, 3], [1, 2, 3], [1, 0, 0]] }, breaks: 'Taking one road back and then the first one that fits. It is the same road from the same builder again.', catches: ['Takes back one road only'] },
    { name: 'A rare builder in the way', in: { n: 3, roads: [[1, 0, 1], [0, 1, 0], [2, 0, 1], [1, 0, 0]] }, breaks: 'Serving those with the fewest offers first. Both builders have two, and the order in the list decides.', catches: ['Builders with few offers first'] },
    { name: 'Two limits at once', in: { n: 4, roads: [[0, 2, 5], [2, 3, 2], [1, 0, 2], [0, 2, 1]] }, breaks: 'Counting builders and villages apart. Three builders and three roads for four villages, and still only two offers go together.', catches: ['The smaller one of two limits'] },
    { name: 'A chain too long', in: { n: 4, roads: [[0, 3, 4], [2, 0, 2], [2, 3, 1], [3, 0, 3], [3, 2, 4], [2, 1, 2]] }, breaks: 'Any chain of exchanges and not a shortest one. The roads of a longer one can close a circle together, and then four are counted for four villages.', catches: ['Any chain of exchanges will do'] },
    { name: 'All from the same one', in: { n: 5, roads: [[0, 1, 7], [1, 2, 7], [2, 3, 7], [3, 4, 7]] }, breaks: 'Looking at the circles only. There is none, but all four offers are from builder 7.' },
    { name: 'The same offer again', in: { n: 2, roads: [[0, 1, 4], [1, 0, 4], [0, 1, 9], [1, 0, 0]] }, breaks: 'Taking two roads between the same villages for different ones. Two of them are a circle already.' },
    { name: 'Two valleys', in: { n: 7, roads: [[0, 1, 0], [1, 2, 1], [0, 2, 2], [4, 5, 0], [5, 6, 1], [4, 6, 3]] }, breaks: 'Expecting that everything gets connected. No offer leads from one valley to the other, and nobody asks for village 3.' },
    { name: 'A few dozen offers', size: 70, make: (r, n) => ({ n: 24, roads: offers(r, n, 24, 24) }), want: fromTheOtherEnd, breaks: 'Trying all choices. With some three offers from each of 24 builders there are far too many.', catches: ['every-choice'] },
    { name: 'One chain through all villages', size: 97, make: longChain, want: ({ n }) => n - 1, breaks: 'Short chains only. For the last road 48 builders have to change theirs, one after the other.', catches: ['every-choice', 'Accepts whatever still fits', 'Takes back one road only'] },
    { name: 'Largest size, by chance', size: 250, make: (r, n) => ({ n: 50, roads: offers(r, n, 50, 50) }), want: fromTheOtherEnd, breaks: 'Going through all choices, or a search that visits the same road again and again.', catches: ['every-choice'] },
    { name: 'Largest size, many in one corner', size: 250, make: (r, n) => ({ n: 50, roads: r.shuffle([...offers(r, n - (n >> 2), 16, 50), ...offers(r, n >> 2, 50, 12)]) }), want: fromTheOtherEnd, breaks: 'Filling up the small corner first. Most offers lie between 16 villages, and there they close circles soon.', catches: ['every-choice'] },
  ],
  random(r, n = r.int(0, 8)) {
    if (n > 8) { const v = Math.min(50, Math.max(3, n >> 2)); return { n: v, roads: offers(r, n, v, v) } }
    const v = r.int(2, 6)
    return { n: v, roads: offers(r, n, v, r.int(1, 6)) }
  },
  worst: (n) => { const v = Math.min(50, Math.max(3, n >> 2)); return { n: v, roads: range(0, n).map((i) => { const a = (i * 7) % v; return [a, (a + 1 + ((i * 13) % (v - 1))) % v, (i * 5) % v] }) } },

  approaches: [
    {
      id: 'every-choice',
      name: 'Accept or refuse, one offer after the other',
      time: 'O(2ᵐ · n)', space: 'O(m · n)',
      growth: false,
      cost: 'm is the number of offers, and n that of villages. Each offer that fits doubles the number of choices. With 20 offers that is a million at most, with 70 more than anybody can wait for.',
      idea: [
        'Go through the offers one by one. Accept the next one if it fits, and go on with the rest. Then go back, refuse it, and go on once more.',
        'For each choice remember which villages are connected, as a group number for each of them, and which builders are busy. An offer fits if its builder is free and its two villages are in different groups.',
      ],
      right: 'Every choice that keeps both rules is built up offer by offer, and all its parts keep the rules too. So the search comes past each of them, and the largest one is among them.',
      use: 'For about 20 offers, and to check other ways.',
      views: { network: NETWORK, mine: MINE },
      *steps({ n, roads }) {
        const chosen = [], records = []
        let count = 0
        const go = (k, group, busy) => {
          if (k === roads.length) { count++; if (!records.length || chosen.length > records.at(-1).at.length) records.push({ at: [...chosen], nr: count }); return }
          const [a, b, c] = roads[k]
          if (!busy.has(c) && group[a] !== group[b]) { chosen.push(k); go(k + 1, group.map((g) => (g === group[a] ? group[b] : g)), new Set([...busy, c])); chosen.pop() }
          go(k + 1, group, busy)
        }
        go(0, range(0, n), new Set())
        yield { at: 'begin', say: roads.length ? `No offer is accepted yet. Each of the ${roads.length} is accepted or refused in turn.` : 'There is no offer, so the only choice is to accept none.', vars: {}, network: network(n, roads), mine: byBuilder(roads, []) }
        for (const [i, rec] of records.entries()) if (rec.at.length) {
          const out = range(0, roads.length).filter((k) => !rec.at.includes(k))
          yield { at: ['take', ...(out.length ? ['leave'] : []), 'done'], say: i === 0 ? `The first choice accepts whatever fits: ${list(rec.at.map((k) => nameOf(roads[k])))}. That makes ${rec.at.length}.` : `Choice number ${rec.nr} is the first one with ${rec.at.length} roads: ${list(rec.at.map((k) => nameOf(roads[k])))}.`, vars: {}, network: network(n, roads, { now: rec.at }), mine: byBuilder(roads, rec.at, { now: rec.at }) }
        }
        const best = records.at(-1).at
        yield { at: 'done', say: `${count === 1 ? 'There is one choice' : `${count} choices keep both rules`}, and none has more than ${best.length} ${best.length === 1 ? 'road' : 'roads'}.`, vars: {}, network: network(n, roads, { good: best }), mine: byBuilder(roads, best, { good: best }) }
        return best.length
      },
      code: {
        python: `
def most_roads(n, roads):
    def go(k, group, busy, count):
        if k == len(roads):
            return count                               #@ done
        a, b, builder = roads[k]
        best = 0
        if builder not in busy and group[a] != group[b]:
            joined = [group[b] if g == group[a] else g for g in group]   #@ take
            best = go(k + 1, joined, busy | {builder}, count + 1)   #@ take
        return max(best, go(k + 1, group, busy, count))   #@ leave

    return go(0, list(range(n)), frozenset(), 0)       #@ begin
`,
        js: `
function mostRoads(n, roads) {
  const busy = new Set();
  function go(k, group, count) {
    if (k === roads.length) return count;              //@ done
    const [a, b, builder] = roads[k];
    let best = 0;
    if (!busy.has(builder) && group[a] !== group[b]) {
      const joined = group.map((g) => (g === group[a] ? group[b] : g));   //@ take
      busy.add(builder);                               //@ take
      best = go(k + 1, joined, count + 1);             //@ take
      busy.delete(builder);
    }
    return Math.max(best, go(k + 1, group, count));    //@ leave
  }
  return go(0, Array.from({ length: n }, (_, i) => i), 0);   //@ begin
}
`,
        java: `
class Solution {
  static int mostRoads(int n, int[][] roads) {
    int[] group = new int[n];
    for (int i = 0; i < n; i++) group[i] = i;
    return go(0, group, new boolean[50], 0, roads);    //@ begin
  }

  static int go(int k, int[] group, boolean[] busy, int count, int[][] roads) {
    if (k == roads.length) return count;               //@ done
    int a = group[roads[k][0]], b = group[roads[k][1]], builder = roads[k][2], best = 0;
    if (!busy[builder] && a != b) {
      int[] joined = group.clone();                    //@ take
      for (int i = 0; i < joined.length; i++) {        //@ take
        if (joined[i] == a) joined[i] = b;             //@ take
      }
      busy[builder] = true;                            //@ take
      best = go(k + 1, joined, busy, count + 1, roads);   //@ take
      busy[builder] = false;
    }
    return Math.max(best, go(k + 1, group, busy, count, roads));   //@ leave
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

int go(size_t k, const vector<int>& group, vector<char>& busy, int count,
       const vector<vector<int>>& roads) {
  if (k == roads.size()) return count;                 //@ done
  int a = group[roads[k][0]], b = group[roads[k][1]], builder = roads[k][2], best = 0;
  if (!busy[builder] && a != b) {
    vector<int> joined = group;                        //@ take
    replace(joined.begin(), joined.end(), a, b);       //@ take
    busy[builder] = true;                              //@ take
    best = go(k + 1, joined, busy, count + 1, roads);  //@ take
    busy[builder] = false;
  }
  return max(best, go(k + 1, group, busy, count, roads));   //@ leave
}

int mostRoads(int n, const vector<vector<int>>& roads) {
  vector<int> group(n);
  iota(group.begin(), group.end(), 0);
  vector<char> busy(50, false);
  return go(0, group, busy, 0, roads);                 //@ begin
}
`,
      },
    },
    {
      id: 'shortest-chain',
      name: 'The shortest chain of exchanges',
      time: 'O(n² · m)', space: 'O(n + m)',
      growth: false,
      cost: 'Each chain brings one road more, so there are fewer than n of them. To find one, each of the m offers is looked at once, and the circle it closes has no more than n roads. For 50 villages and 250 offers that is some 600,000 steps.',
      idea: [
        'Start with all offers of builders who have no road yet. If one of them closes no circle, accept it.',
        'If all of them close a circle, one road of this circle could step aside. Its builder has no road then, so each of its other offers becomes possible. Put these into the queue as well, and remember for whom they would make room.',
        'Go on until an offer closes no circle. Then walk back along the chain: each builder in it changes to the new road, and the first one gets its first road. That is one more than before. If the queue runs empty, no larger choice exists.',
      ],
      right: [
        'Why no circle appears: in a shortest chain the circle of an offer never has a road in it that steps aside later than its own partner, or the chain could jump there at once. So make the exchanges from the last one to the first. Each new road closes the very circle it had in the beginning, and just that one is opened by its partner.',
        'Why nothing larger exists at the end: split all offers into those the search has reached and the others. Whoever was reached closes a circle with accepted roads that were reached too, so no choice has more roads of this part. Each of the others belongs to a builder who has an accepted road among the others, and it cannot lay two.',
      ],
      use: 'Wherever a choice has to keep two rules of this kind at once. For one rule taking what fits is right, for three no fast way is known.',
      views: { network: NETWORK, mine: MINE, queue: { type: 'queue', label: 'offers to look at' } },
      *steps({ n, roads }) {
        const mine = new Map(), chosen = () => [...mine.values()]
        yield { at: 'begin', say: roads.length ? 'No builder has a road yet, so each offer could be the first one.' : 'There are no offers at all.', vars: {}, network: network(n, roads), mine: byBuilder(roads, []), queue: { cells: [] } }
        for (;;) {
          const before = new Map(), now = chosen()
          roads.forEach((x, i) => { if (!mine.has(x[2])) before.set(i, -1) })
          const queue = [...before.keys()], free = [...new Set(queue.map((i) => roads[i][2]))]
          let end = -1, at = 0
          for (; at < queue.length; at++) {
            const x = queue[at], circle = wayBetween(n, roads, now, roads[x][0], roads[x][1])
            if (!circle) { end = x; break }
            const added = []
            for (const y of circle) roads.forEach((z, i) => { if (z[2] === roads[y][2] && i !== y && !before.has(i)) { before.set(i, x); queue.push(i); added.push(i) } })
            const lead = before.get(x) < 0 ? `Builder ${roads[x][2]} has no road yet. ` : ''
            yield { at: [...(at ? [] : ['start']), 'look', 'circle', ...(added.length ? ['wait'] : [])], say: `${lead}${nameOf(roads[x])} closes a circle with ${list(circle.map((i) => nameOf(roads[i])))}. ${added.length ? `If one of them steps aside, its builder could lay ${list(added.slice(0, 3).map((i) => nameOf(roads[i])))}${added.length > 3 ? ' and more' : ''}.` : 'Their builders have nothing new to offer.'}`, vars: { x }, network: network(n, roads, { kept: now.filter((i) => !circle.includes(i)), pair: circle, now: [x] }), mine: byBuilder(roads, now, { pair: circle }), queue: { cells: queue.slice(at + 1).map((i) => nameOf(roads[i])) } }
          }
          if (end < 0) {
            const size = mine.size
            yield { at: 'end', say: !roads.length ? 'So the answer is 0.' : !free.length ? `Every builder has a road. So ${size} ${size === 1 ? 'is' : 'are'} the most.` : `The queue is empty, and no chain was found. So ${size} ${size === 1 ? 'road is' : 'roads are'} the most.`, vars: {}, network: network(n, roads, { good: now }), mine: byBuilder(roads, now, { good: now }), queue: { cells: [] } }
            return size
          }
          const chain = [], x = end
          for (let i = end; i >= 0; i = before.get(i)) chain.push(i)
          const moves = chain.slice(0, -1).map((i) => `${nameOf(roads[i])} for ${nameOf(roads[mine.get(roads[i][2])])}`), gone = chain.slice(0, -1).map((i) => mine.get(roads[i][2])), first = chain.at(-1)
          for (const i of chain) mine.set(roads[i][2], i)
          yield { at: [...(at ? [] : ['start']), 'look', 'fits', 'swap'], say: moves.length ? `${nameOf(roads[x])} closes no circle, so the chain is complete: ${list(moves.slice(0, 3))}${moves.length > 3 ? ' and so on' : ''}. Now ${nameOf(roads[first])} fits as well.` : `Builder ${roads[x][2]} has no road yet, and ${nameOf(roads[x])} closes no circle. It is accepted.`, vars: { x }, network: network(n, roads, { kept: chosen().filter((i) => !chain.includes(i)), now: chain, gone }), mine: byBuilder(roads, chosen(), { now: chain }), queue: { cells: queue.slice(at + 1).map((i) => nameOf(roads[i])) } }
        }
      },
      code: {
        python: `
def most_roads(n, roads):
    offers, mine = {}, {}                              #@ begin
    for i, (_, _, builder) in enumerate(roads):
        offers.setdefault(builder, []).append(i)
    while True:
        near = [[] for _ in range(n)]
        for i in mine.values():
            a, b, _ = roads[i]
            near[a].append((b, i))
            near[b].append((a, i))
        before = {i: -1 for i, road in enumerate(roads) if road[2] not in mine}   #@ start
        queue, last = list(before), -1                 #@ start
        for x in queue:
            circle = way(near, roads[x][0], roads[x][1])   #@ look
            if circle is None:
                last = x                               #@ fits
                break
            for y in circle:                           #@ circle
                for z in offers[roads[y][2]]:          #@ circle
                    if z != y and z not in before:
                        before[z] = x                  #@ wait
                        queue.append(z)                #@ wait
        if last < 0:
            return len(mine)                           #@ end
        while last >= 0:                               #@ swap
            mine[roads[last][2]] = last                #@ swap
            last = before[last]                        #@ swap

def way(near, a, b):
    came, todo = {a: (a, -1)}, [a]
    for v in todo:
        for w, i in near[v]:
            if w not in came:
                came[w] = (v, i)
                todo.append(w)
    if b not in came:
        return None
    found = []
    while b != a:
        b, i = came[b]
        found.append(i)
    return found
`,
        js: `
function mostRoads(n, roads) {
  const offers = new Map(), mine = new Map();          //@ begin
  roads.forEach(([, , builder], i) => {
    if (!offers.has(builder)) offers.set(builder, []);
    offers.get(builder).push(i);
  });
  while (true) {
    const near = Array.from({ length: n }, () => []);
    for (const i of mine.values()) {
      const [a, b] = roads[i];
      near[a].push([b, i]);
      near[b].push([a, i]);
    }
    const before = new Map(), queue = [];              //@ start
    roads.forEach((road, i) => {                       //@ start
      if (!mine.has(road[2])) {
        before.set(i, -1);
        queue.push(i);
      }
    });
    let last = -1;                                     //@ start
    for (const x of queue) {
      const circle = way(near, roads[x][0], roads[x][1]);   //@ look
      if (circle === null) {
        last = x;                                      //@ fits
        break;
      }
      for (const y of circle) {                        //@ circle
        for (const z of offers.get(roads[y][2])) {     //@ circle
          if (z !== y && !before.has(z)) {
            before.set(z, x);                          //@ wait
            queue.push(z);                             //@ wait
          }
        }
      }
    }
    if (last < 0) return mine.size;                    //@ end
    while (last >= 0) {                                //@ swap
      mine.set(roads[last][2], last);                  //@ swap
      last = before.get(last);                         //@ swap
    }
  }
}

function way(near, a, b) {
  const came = new Map([[a, [a, -1]]]), todo = [a];
  for (const v of todo) {
    for (const [w, i] of near[v]) {
      if (came.has(w)) continue;
      came.set(w, [v, i]);
      todo.push(w);
    }
  }
  if (!came.has(b)) return null;
  const found = [];
  while (b !== a) {
    const [v, i] = came.get(b);
    found.push(i);
    b = v;
  }
  return found;
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostRoads(int n, int[][] roads) {
    int m = roads.length, size = 0;                    //@ begin
    int[] mine = new int[50];                          //@ begin
    Arrays.fill(mine, -1);                             //@ begin
    while (true) {
      List<List<Integer>> near = new ArrayList<>();
      for (int v = 0; v < n; v++) near.add(new ArrayList<>());
      for (int i : mine) {
        if (i < 0) continue;
        near.get(roads[i][0]).add(i);
        near.get(roads[i][1]).add(i);
      }
      int[] before = new int[m], queue = new int[m];   //@ start
      int count = 0, last = -1;                        //@ start
      Arrays.fill(before, -2);                         //@ start
      for (int i = 0; i < m; i++) {                    //@ start
        if (mine[roads[i][2]] >= 0) continue;
        before[i] = -1;
        queue[count++] = i;
      }
      for (int k = 0; k < count && last < 0; k++) {
        int x = queue[k];
        List<Integer> circle = way(near, roads, roads[x][0], roads[x][1]);   //@ look
        if (circle == null) {
          last = x;                                    //@ fits
          break;
        }
        for (int y : circle) {                         //@ circle
          for (int z = 0; z < m; z++) {                //@ circle
            if (roads[z][2] == roads[y][2] && z != y && before[z] == -2) {
              before[z] = x;                           //@ wait
              queue[count++] = z;                      //@ wait
            }
          }
        }
      }
      if (last < 0) return size;                       //@ end
      size++;
      while (last >= 0) {                              //@ swap
        mine[roads[last][2]] = last;                   //@ swap
        last = before[last];                           //@ swap
      }
    }
  }

  static List<Integer> way(List<List<Integer>> near, int[][] roads, int a, int b) {
    int[] came = new int[near.size()];
    Arrays.fill(came, -2);
    came[a] = -1;
    Deque<Integer> todo = new ArrayDeque<>(List.of(a));
    while (!todo.isEmpty()) {
      int v = todo.poll();
      for (int i : near.get(v)) {
        int w = roads[i][0] + roads[i][1] - v;
        if (came[w] != -2) continue;
        came[w] = i;
        todo.add(w);
      }
    }
    if (came[b] == -2) return null;
    List<Integer> found = new ArrayList<>();
    while (b != a) {
      found.add(came[b]);
      b = roads[came[b]][0] + roads[came[b]][1] - b;
    }
    return found;
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

// The roads on the way from a to b. Empty if there is none.
vector<int> way(const vector<vector<int>>& near, const vector<vector<int>>& roads,
                int a, int b) {
  vector<int> came(near.size(), -2), todo = {a}, found;
  came[a] = -1;
  for (size_t k = 0; k < todo.size(); k++) {
    int v = todo[k];
    for (int i : near[v]) {
      int w = roads[i][0] + roads[i][1] - v;
      if (came[w] != -2) continue;
      came[w] = i;
      todo.push_back(w);
    }
  }
  if (came[b] == -2) return found;
  while (b != a) {
    found.push_back(came[b]);
    b = roads[came[b]][0] + roads[came[b]][1] - b;
  }
  return found;
}

int mostRoads(int n, const vector<vector<int>>& roads) {
  const int m = roads.size();                          //@ begin
  vector<int> mine(50, -1);                            //@ begin
  int size = 0;                                        //@ begin
  while (true) {
    vector<vector<int>> near(n);
    for (int i : mine) {
      if (i < 0) continue;
      near[roads[i][0]].push_back(i);
      near[roads[i][1]].push_back(i);
    }
    vector<int> before(m, -2), queue;                  //@ start
    for (int i = 0; i < m; i++) {                      //@ start
      if (mine[roads[i][2]] >= 0) continue;
      before[i] = -1;
      queue.push_back(i);
    }
    int last = -1;                                     //@ start
    for (size_t k = 0; k < queue.size(); k++) {
      const int x = queue[k];
      vector<int> circle = way(near, roads, roads[x][0], roads[x][1]);   //@ look
      if (circle.empty()) {
        last = x;                                      //@ fits
        break;
      }
      for (int y : circle) {                           //@ circle
        for (int z = 0; z < m; z++) {                  //@ circle
          if (roads[z][2] == roads[y][2] && z != y && before[z] == -2) {
            before[z] = x;                             //@ wait
            queue.push_back(z);                        //@ wait
          }
        }
      }
    }
    if (last < 0) return size;                         //@ end
    size++;
    while (last >= 0) {                                //@ swap
      mine[roads[last][2]] = last;                     //@ swap
      last = before[last];                             //@ swap
    }
  }
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Accepts whatever still fits',
      js: `
function mostRoads(n, roads) {
  const busy = new Set();
  let group = Array.from({ length: n }, (_, i) => i);
  for (const [a, b, builder] of roads) {
    if (busy.has(builder) || group[a] === group[b]) continue;
    busy.add(builder);
    const [p, q] = [group[a], group[b]];
    group = group.map((g) => (g === p ? q : g));
  }
  return busy.size;
}
`,
    },
    {
      name: 'Builders with few offers first',
      js: `
function mostRoads(n, roads) {
  const count = new Map(), busy = new Set();
  for (const [, , builder] of roads) count.set(builder, (count.get(builder) ?? 0) + 1);
  let group = Array.from({ length: n }, (_, i) => i);
  for (const [a, b, builder] of [...roads].sort((x, y) => count.get(x[2]) - count.get(y[2]))) {
    if (busy.has(builder) || group[a] === group[b]) continue;
    busy.add(builder);
    const [p, q] = [group[a], group[b]];
    group = group.map((g) => (g === p ? q : g));
  }
  return busy.size;
}
`,
    },
    {
      name: 'The smaller one of two limits',
      js: `
function mostRoads(n, roads) {
  const builders = new Set(roads.map((road) => road[2]));
  let group = Array.from({ length: n }, (_, i) => i);
  for (const [a, b] of roads) {
    const [p, q] = [group[a], group[b]];
    group = group.map((g) => (g === p ? q : g));
  }
  return Math.min(builders.size, n - new Set(group).size);
}
`,
    },
    {
      name: 'Takes back one road only',
      js: `
function mostRoads(n, roads) {
  function fill(chosen, others) {
    const busy = new Set(), out = [];
    let group = Array.from({ length: n }, (_, i) => i);
    for (const i of [...chosen, ...others]) {
      const [a, b, builder] = roads[i];
      if (busy.has(builder) || group[a] === group[b]) continue;
      busy.add(builder);
      out.push(i);
      const [p, q] = [group[a], group[b]];
      group = group.map((g) => (g === p ? q : g));
    }
    return out;
  }
  const all = roads.map((_, i) => i);
  let best = fill([], all), better = true;
  while (better) {
    better = false;
    for (const gone of best) {
      const next = fill(best.filter((i) => i !== gone), all.filter((i) => i !== gone));
      if (next.length > best.length) {
        best = next;
        better = true;
        break;
      }
    }
  }
  return best.length;
}
`,
    },
    {
      name: 'Any chain of exchanges will do',
      js: `
function mostRoads(n, roads) {
  const mine = new Map();
  function circleOf(a, b) {
    const came = new Map([[a, [a, -1]]]), todo = [a], found = [];
    for (const v of todo) {
      for (const i of mine.values()) {
        const [p, q] = roads[i], w = p === v ? q : q === v ? p : -1;
        if (w < 0 || came.has(w)) continue;
        came.set(w, [v, i]);
        todo.push(w);
      }
    }
    if (!came.has(b)) return null;
    while (b !== a) {
      found.push(came.get(b)[1]);
      b = came.get(b)[0];
    }
    return found;
  }
  let seen;
  function chain(x) {
    seen.add(x);
    const circle = circleOf(roads[x][0], roads[x][1]);
    if (circle === null) return [x];
    for (const y of circle) {
      for (let z = 0; z < roads.length; z++) {
        if (roads[z][2] !== roads[y][2] || z === y || seen.has(z)) continue;
        const rest = chain(z);
        if (rest) return [x, ...rest];
      }
    }
    return null;
  }
  while (true) {
    let found = null;
    seen = new Set();
    for (let x = 0; x < roads.length && !found; x++) {
      if (!mine.has(roads[x][2]) && !seen.has(x)) found = chain(x);
    }
    if (!found) return mine.size;
    for (const i of found) mine.set(roads[i][2], i);
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping when nothing fits', text: 'For one rule alone that would be right. With two rules a choice can be full and still not be the largest, because an early road takes away a builder and closes a circle as well.', wrong: 'Accepts whatever still fits', shows: { n: 3, roads: [[1, 0, 3], [2, 1, 3], [1, 0, 1]] } },
    { title: 'One exchange and no more', text: 'The road that comes in may close a circle itself, so a second builder has to change, then a third. Only a search finds such a chain.', wrong: 'Takes back one road only', shows: { n: 6, roads: [[2, 5, 3], [0, 1, 0], [3, 1, 0], [2, 4, 1], [4, 1, 1], [0, 4, 2], [2, 0, 4]] } },
    { title: 'Going deep and not wide', text: 'Pairs between two sides can be found with any chain, here it has to be a shortest one. In a longer chain two new roads can close a circle with each other. A queue finds the shortest chain by itself.', wrong: 'Any chain of exchanges will do', shows: { n: 4, roads: [[0, 3, 4], [2, 0, 2], [2, 3, 1], [3, 0, 3], [3, 2, 4], [2, 1, 2]] } },
    { title: 'Counting each rule by itself', text: 'As many builders as needed and enough roads without a circle do not mean that both go together. The offers of the last free builders may all lie in the same corner.', wrong: 'The smaller one of two limits', shows: { n: 4, roads: [[0, 2, 5], [2, 3, 2], [1, 0, 2], [0, 2, 1]] } },
  ],
  questions: [
    { q: 'How do I see that the answer is right, without the code?', a: 'Take the offers that the last search has reached. Count how many roads without a circle they allow, and add the number of builders behind all other offers. This sum is a limit for every choice, and it is equal to the answer.' },
    { q: 'What if a builder has three teams?', a: 'Then it is free as long as it has fewer than three roads. If it is full, each of its roads can be the one that steps aside. The chains stay the same, because this is still a rule of the same kind.' },
    { q: 'What if each road has a price?', a: 'The same chains work, but the search has to find the cheapest one, and among equally cheap ones the shortest. Prices of roads that step aside count as negative, so a way for negative edges is needed.' },
    { q: 'What is the difference to pairs between two sides?', a: 'There both rules say at most one: one job for each person, one person for each job. Here only the builders have such a rule. A circle is a rule about many roads at once, so several can step aside for a new one.' },
  ],
  related: ['cheapest-network-that-connects-all', 'most-pairs-between-two-sides', 'cheapest-way-to-share-jobs'],
}
