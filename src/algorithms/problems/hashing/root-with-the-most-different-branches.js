const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const join = (list) => (list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : `${list[0]}`)
const sorted = (list) => [...list].sort((a, b) => a - b)
const many = (k) => (k === 1 ? '1 kind' : `${k} kinds`)
// Kinds have letters in the picture and numbers in the code
const letter = (i) => (i < 26 ? String.fromCharCode(65 + i) : `K${i}`)
const a = (i) => `${'AEFHILMNORSX'.includes(letter(i)) ? 'an' : 'a'} ${letter(i)}`
const nearOf = (threads) => { const near = range(0, threads.length + 1).map(() => []); for (const [x, y] of threads) { near[x].push(y); near[y].push(x) } return near }
function orderFrom(near, root) {
  const above = near.map(() => -1), order = [root]
  for (const v of order) for (const w of near[v]) if (w !== above[v]) { above[w] = v; order.push(w) }
  return { above, order }
}
// For the thread above each ring: the kind of what hangs below it, and of the rest of the mobile seen from there
function planOf(threads) {
  const near = nearOf(threads), { above, order } = orderFrom(near, 0), kinds = new Map(), lists = [], held = near.map(() => []), below = [], rest = []
  const kindOf = (list) => { const key = sorted(list).join(' '); if (!kinds.has(key)) { kinds.set(key, kinds.size); lists.push(sorted(list)) } return kinds.get(key) }
  for (const v of order.slice(1).reverse()) { below[v] = kindOf(held[v]); held[above[v]].push(below[v]) }
  const kindsBelow = kinds.size
  for (const v of order.slice(1)) { const list = [...held[above[v]]]; list.splice(list.indexOf(below[v]), 1); rest[v] = kindOf(list); held[v].push(rest[v]) }
  return { n: near.length, near, above, order, lists, held, below, rest, kindsBelow }
}
// The mobile, hung from one ring. Each other ring shows the kind of its branch
function hung({ n, near, above, below, rest }, root, tone = {}, shown = (v, kind) => letter(kind)) {
  const at = orderFrom(near, root), kids = near.map((list, v) => list.filter((w) => w !== at.above[v])), notes = {}
  for (const v of at.order.slice(1)) { const kind = at.above[v] === above[v] ? below[v] : rest[at.above[v]], text = kind === undefined ? '' : shown(v, kind); if (text) notes[v] = text }
  return { cells: range(0, n), kids, root, tone, notes }
}
// The walk of the code: one entry for each ring from which the mobile is hung, with the rings left before it
function walkOf({ near, above, order, lists, below, rest }) {
  const count = lists.map(() => 0), moves = [], stack = [...near[0]]
  let different = 1, backs = []
  for (const v of order.slice(1)) if (count[below[v]]++ === 0) different++
  const start = { count: [...count], different }
  let best = 0, most = different
  while (stack.length) {
    const ring = stack.pop()
    if (ring < 0) { if (--count[rest[~ring]] === 0) different--; if (count[below[~ring]]++ === 0) different++; backs.push(~ring); continue }
    const lost = --count[below[ring]] === 0, fresh = count[rest[ring]]++ === 0
    different += (fresh ? 1 : 0) - (lost ? 1 : 0)
    const better = different > most || (different === most && ring < best)
    if (better) { best = ring; most = different }
    moves.push({ ring, from: above[ring], out: below[ring], into: rest[ring], lost, fresh, different, better, best, most, count: [...count], backs })
    backs = []
    stack.push(~ring, ...near[ring].filter((w) => w !== above[ring]))
  }
  return { start, moves, backs, best, most }
}
const countView = (count, tone = {}, also = []) => ({ pairs: [...count.flatMap((k, i) => (k || also.includes(i) ? [[letter(i), k]] : [])), ['whole', 1]], tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.map(letter)])) })
// What the picture says while it is hung from ring after ring
function* walkSteps(plan, tell) {
  const { start, moves, backs, best, most } = walkOf(plan)
  const all = sorted(new Set(plan.below.filter((x) => x !== undefined))).map(letter)
  yield { at: 'hang', say: plan.n === 1 ? 'There is one ring and nothing below it. The whole is the only branch.' : `Hang it from ring 0 and count: ${join([...all, 'the whole'])} are ${many(start.different)}.`, vars: { different: start.different, best: 0, most: start.different }, tree: hung(plan, 0, { now: [0] }), count: countView(start.count) }
  for (const m of moves) yield {
    at: [...(m.backs.length ? ['back'] : []), 'move', ...(m.better ? ['best'] : [])], say: tell(m), vars: { ring: m.ring, different: m.different, best: m.best, most: m.most },
    tree: hung(plan, m.ring, { [m.better ? 'good' : 'now']: [m.ring], pair: [m.from] }), count: countView(m.count, { pair: [m.into], ...(m.lost && m.out !== m.into && { gone: [m.out] }) }, [m.out]),
  }
  yield { at: [...(backs.length ? ['back'] : []), 'end'], say: plan.n === 1 ? 'So the answer is ring 0.' : `Every ring had its turn. The most are ${many(most)}, and ${best} is the smallest ring that reaches it.`, vars: { best, most }, tree: hung(plan, best, { good: [best] }), count: countView(walkOf(plan).moves.find((m) => m.ring === best)?.count ?? start.count) }
  return best
}
// Small numbers for the picture, other ones as long as two different lists would have the same sum
function rolled({ lists }) {
  for (let seed = 5; ; seed += 2) {
    const pool = range(11, 99)
    let x = seed
    const number = lists.map(() => { x = (x * 48271) % 2147483647; return pool.splice(x % pool.length, 1)[0] }), sums = lists.map((list) => list.reduce((t, k) => t + number[k], 0))
    if (new Set(sums).size === sums.length) return { number, sums }
  }
}
const inPlaces = (r, up) => { const names = r.shuffle(range(0, up.length)); return r.shuffle(up.flatMap((p, i) => (i ? [r.chance(0.5) ? [names[i], names[p]] : [names[p], names[i]]] : []))) }
// Around ring 0 hangs every shape of 1, 2, 3 … rings once, as long as there are rings. What is left hangs there alone
function everyShape(n) {
  const up = [-1]
  for (let size = 1; up.length + size <= n; size++) {
    let level = range(1, size + 1)
    while (level && up.length + size <= n) {
      const first = up.length, last = []
      level.forEach((l, i) => { last[l] = first + i; up.push(l === 1 ? 0 : last[l - 1]) })
      let p = size - 1, q
      while (p >= 0 && level[p] <= 2) p--
      for (q = p - 1; q >= 0 && level[q] !== level[p] - 1;) q--
      const next = [...level]
      for (let i = p; p >= 0 && i < size; i++) next[i] = next[i - (p - q)]
      level = p < 0 ? null : next
    }
  }
  while (up.length < n) up.push(0)
  return up
}
// The true answer when all parts around the ring with the most threads are small. Then every branch that holds this ring
// has a size of its own, larger than all others, and only the small ones have to be compared, each list once
function smallParts(threads) {
  const near = nearOf(threads), hub = near.reduce((b, list, v) => (list.length > near[b].length ? v : b), 0), { above, order } = orderFrom(near, hub)
  const held = near.map(() => []), kind = [], kinds = new Map(), depth = [0], left = [], count = []
  for (const v of order.slice(1).reverse()) { const key = sorted(held[v]).join(' '); if (!kinds.has(key)) kinds.set(key, kinds.size); kind[v] = kinds.get(key); held[above[v]].push(kind[v]); count[kind[v]] = (count[kind[v]] ?? 0) + 1 }
  let best = hub, most = kinds.size + 1
  depth[hub] = 0
  for (const v of order.slice(1)) {
    depth[v] = depth[above[v]] + 1
    const path = []
    for (let x = v; x !== hub; x = above[x]) path.push(kind[x])
    const lost = new Set(path.filter((k) => path.filter((other) => other === k).length === count[k])).size, different = 1 + depth[v] + kinds.size - lost
    if (different > most || (different === most && v < best)) { best = v; most = different }
  }
  return best
}
const TREE = { type: 'tree', label: 'the mobile, and the kind of each branch' }
// Wrong ways that hang the mobile from every ring and name a branch by `key`
const everyRing = (key) => `
function bestRing(threads) {
  const n = threads.length + 1, near = Array.from({ length: n }, () => []), kinds = new Map();
  for (const [a, b] of threads) {
    near[a].push(b);
    near[b].push(a);
  }
  let best = 0, most = 0;
  for (let root = 0; root < n; root++) {
    const above = Array(n).fill(-1), order = [root], held = near.map(() => []), seen = new Set();
    for (const v of order) for (const w of near[v]) if (w !== above[v]) {
      above[w] = v;
      order.push(w);
    }
    for (const v of order.reverse()) {
      const list = held[v], key = ${key};
      if (!kinds.has(key)) kinds.set(key, kinds.size + 1);
      seen.add(kinds.get(key));
      if (v !== root) held[above[v]].push(kinds.get(key));
    }
    if (seen.size > most) {
      most = seen.size;
      best = root;
    }
  }
  return best;
}
`
// Wrong ways with the quick walk: the sum is cut to `size`, `back` says whether the exchange is taken back, `better` which ring wins
const quickWalk = ({ number, size = '4503599627370449', back = true, better = 'different > most || (different === most && ring < best)' }) => `
function bestRing(threads) {
  const n = threads.length + 1, near = Array.from({ length: n }, () => []), kinds = new Map(), number = [];
  for (const [a, b] of threads) {
    near[a].push(b);
    near[b].push(a);
  }
  const above = Array(n).fill(-1), order = [0], total = Array(n).fill(0), below = Array(n).fill(0), rest = Array(n).fill(0);
  for (const v of order) for (const w of near[v]) if (w !== above[v]) {
    above[w] = v;
    order.push(w);
  }
  const kindOf = (sum) => {
    if (!kinds.has(sum)) {
      kinds.set(sum, number.length);
      number.push(${number});
    }
    return kinds.get(sum);
  };
  for (const v of order.slice(1).reverse()) {
    below[v] = kindOf(total[v]);
    total[above[v]] = (total[above[v]] + number[below[v]]) % ${size};
  }
  for (const v of order.slice(1)) {
    rest[v] = kindOf((total[above[v]] - number[below[v]] + ${size}) % ${size});
    total[v] = (total[v] + number[rest[v]]) % ${size};
  }
  const count = Array(number.length).fill(0);
  let different = 1;
  const exchange = (out, into) => {
    if (--count[out] === 0) different--;
    if (count[into]++ === 0) different++;
  };
  for (const v of order.slice(1)) if (count[below[v]]++ === 0) different++;
  let best = 0, most = different;
  const stack = [...near[0]];
  while (stack.length) {
    const ring = stack.pop();
    if (ring < 0) {
      ${back ? 'exchange(rest[~ring], below[~ring]);\n      ' : ''}continue;
    }
    exchange(below[ring], rest[ring]);
    if (${better}) {
      best = ring;
      most = different;
    }
    stack.push(~ring, ...near[ring].filter((w) => w !== above[ring]));
  }
  return best;
}
`

export default {
  rank: 2023,
  title: 'Root with the most different branches',
  known: ['Rerooting', 'Tree isomorphism'],
  also: ['maximum number of non-isomorphic subtrees over all roots', 'distinct rooted subtrees while the root moves', 'unordered tree hashing with rerooting'],
  level: 'very hard',
  sections: ['tree-techniques', 'graph-search'],
  parts: { hashing: 'random-fingerprints', 'tree-techniques': 'parent-lists-and-codes' },
  tags: ['tree', 'rerooting', 'hash map', 'randomness', 'counting'],
  topics: ['trees', 'hash-tables'],
  about: 'By which ring do you hang up a mobile so that it shows the most different branches? Try all 100,000 rings without naming them anew.',

  task: [
    'A mobile is made of wooden rings and threads. The rings are numbered from 0, and each pair in `threads` ties two of them together. There is one ring more than threads, and everything hangs together.',
    'You can hang it up by any ring. Every other ring then hangs below its neighbour, together with all that hangs from it. That is its **branch**. The branch of the top ring is the whole mobile.',
    'Two branches are of the same kind when they have the same shape. What hangs side by side can turn around, so the order does not matter.',
    'Return the ring by which to hang it so that there are as many different kinds of branches as possible. If several are equally good, return the smallest number.',
  ],
  call: {
    name: 'bestRing',
    takes: { threads: { type: 'int[][]', label: 'Threads between two rings', min: 0, max: 99999, least: 0, upTo: 99999, most: 9 } },
    gives: 'int',
    valid: ({ threads }) => {
      const n = threads.length + 1
      if (threads.some((pair) => pair.length !== 2)) return 'Each thread ties exactly two rings together.'
      if (threads.some((pair) => pair.some((v) => v >= n))) return `With ${n - 1} threads there are ${n} rings, numbered from 0 to ${n - 1}.`
      const near = nearOf(threads), seen = Array(n).fill(false), list = [0]
      seen[0] = true
      for (const v of list) for (const w of near[v]) if (!seen[w]) { seen[w] = true; list.push(w) }
      return list.length === n ? undefined : 'All rings have to hang together, without a circle.'
    },
  },
  examples: [
    { in: { threads: [[0, 6], [3, 0], [1, 5], [6, 7], [3, 2], [1, 3], [4, 1]] }, out: 2, why: 'Hung by ring 2 there are 6 kinds: a ring alone, a ring with one below it, a chain of three, a ring with two below it, the branch of ring 3, and the whole. Rings 4, 5 and 7 give 6 as well, but 2 is the smallest.' },
    { in: { threads: [[2, 5], [3, 4], [1, 4], [2, 1], [0, 1]] }, out: 3, why: 'By ring 1, in the middle, there are only 3 kinds: a ring alone, a ring with one below it, and the whole. By ring 3 there are 5, as the branches of 4 and 1 are new kinds. Ring 5 gives 5 as well, but 3 is smaller.' },
    { in: { threads: [] }, out: 0, why: 'There is a single ring, and its branch is the whole.' },
  ],
  limits: [
    { is: '1 to 100,000 rings', met: ({ threads }) => threads.length === 99999, so: 'Hanging the mobile by each ring and looking at all branches anew is 10 billion steps.' },
    { is: 'Any shape, also one long chain or one ring in the middle of all others', met: ({ threads }) => threads.length === 99999 && nearOf(threads).some((list) => list.length === 99999), so: 'A chain is 100,000 levels deep, too deep for recursion. And a ring with 99,999 neighbours must not be read again for each of them.' },
  ],
  hints: [
    'Give each kind of branch a name. A branch is then described by the names that hang directly below its top ring, and the order does not count.',
    'Hang the mobile by a neighbour of the ring that holds it now. Which branches change? Draw it: it is only the one at the thread between the two.',
    'So for each thread you need two names: what hangs on the one side and what hangs on the other. The second one is everything around a ring without one branch. Which description lets you take something out in one step?',
  ],
  asks: {
    views: { tree: { type: 'tree', label: 'the mobile, hung by one ring' } },
    *steps({ threads }) {
      const plan = planOf(threads), none = () => '', draw = (say, root, tone = {}, names = {}) => ({ say, tree: { ...hung(plan, root, tone, none), notes: names } })
      yield draw('Eight rings and seven threads, hung by ring 0. Each ring holds a branch: itself and all that hangs from it.', 0, { now: [0] })
      yield draw('The rings 2, 4, 5 and 7 hold nothing. Their branches are of one kind.', 0, { good: [2, 4, 5, 7] })
      yield draw('Now hung by ring 2. The branches of 0 and 1 have three rings each, but one is a chain and the other is not. Two kinds.', 2, { bad: [0, 1], pair: [6, 7, 4, 5] })
      yield draw('With ring 2 on top there are 6 kinds in all. By ring 0 there were only 5.', 2, { good: [2] }, { 7: 'A', 4: 'A', 5: 'A', 6: 'B', 0: 'C', 1: 'D', 3: 'E' })
      yield draw('By ring 7 there are 6 as well. Return the smallest of the best rings, and that is 2.', 7, { now: [7], good: [2] })
    },
  },
  hidden: [
    { name: 'Two rings', in: { threads: [[1, 0]] }, breaks: 'Returning the last ring that reaches the most. Both give 2 kinds, and 0 is smaller.', catches: ['Takes the last of several'] },
    { name: 'Three in a row', in: { threads: [[1, 0], [2, 0]] }, breaks: 'Going back to ring 0 without taking the exchange back. Ring 2 then seems to give more kinds than ring 1.', catches: ['Does not take the exchange back'] },
    { name: 'Two equal ends and a chain', in: { threads: [[3, 2], [2, 4], [0, 1], [5, 2], [4, 0]] }, breaks: 'Joining the numbers with XOR. Hung by ring 1, ring 2 holds two equal branches, and they cancel each other.', catches: ['Joins the random numbers with XOR'] },
    { name: 'One and one is not two', in: { threads: [[0, 4], [2, 3], [1, 3], [3, 0]] }, breaks: 'Adding up small numbers of the kinds. Two branches of kind 1 make 2, and so does a single one of kind 2.', catches: ['Adds up the numbers of the kinds'] },
    { name: 'The ends of the longest way', in: { threads: [[6, 1], [5, 1], [2, 1], [3, 6], [4, 3], [0, 6]] }, breaks: 'Believing that a long way down means many kinds. Ring 0 lies on no longest way, and it is the best one.', catches: ['Takes an end of a longest way'] },
    { name: 'A short end is better', in: { threads: [[4, 2], [0, 1], [5, 6], [0, 4], [6, 3], [6, 0]] }, breaks: 'Taking an end of a longest way. Ring 1 gives as many kinds as ring 2 and has the smaller number.', catches: ['Takes an end of a longest way'] },
    { name: 'A chain and a fork of three', in: { threads: [[7, 3], [6, 7], [6, 4], [0, 3], [3, 5], [5, 1], [5, 2]] }, breaks: 'Comparing sizes. Hung by ring 0, the branches of 5 and 7 have three rings each, but not the same shape.', catches: ['Compares only how many rings a branch has'] },
    { name: 'Chain and fork once more', in: { threads: [[0, 2], [4, 2], [2, 1], [0, 3], [6, 1], [1, 5], [7, 3]] }, breaks: 'Comparing sizes. Hung by ring 4, the branches of 0 and 1 have three rings each, but one is a chain.', catches: ['Compares only how many rings a branch has'] },
    { name: 'Turned round', in: { threads: [[2, 3], [9, 5], [4, 5], [7, 4], [0, 10], [6, 8], [3, 8], [1, 5], [8, 9], [10, 9]] }, breaks: 'Reading what hangs side by side in its order. Rings 5 and 8 both hold a single ring and a chain of two.', catches: ['Keeps the order of the branches'] },
    { name: 'Turned round, further down', in: { threads: [[8, 7], [6, 5], [0, 6], [1, 9], [4, 1], [8, 4], [2, 9], [3, 4], [0, 10], [1, 6]] }, breaks: 'Comparing lists that are not sorted. Hung by ring 2, rings 4 and 6 hold the same in another order.', catches: ['Keeps the order of the branches'] },
    { name: 'Largest size, by chance', size: 99999, make: 'random', breaks: 'Hanging the mobile by every ring and naming all branches again.', catches: ['every-ring'], near: ['leave-one-out: java'] },
    { name: 'Largest size, one chain', size: 99999, make: (r, n) => ({ threads: inPlaces(r, range(-1, n)) }), breaks: 'Recursion, and every ring as the top one. The chain is 100,000 levels deep.', catches: ['every-ring'], near: ['leave-one-out: java'] },
    { name: 'Largest size, one in the middle', size: 99999, make: (r, n) => ({ threads: range(1, n + 1).map((i) => [0, i]) }), want: ({ threads }) => (threads.length > 1 ? 1 : 0), breaks: 'Going through all neighbours of the ring in the middle again for each of them.', catches: ['every-ring'] },
    { name: 'Largest size, long with short sides', size: 99999, make: (r, n) => ({ threads: inPlaces(r, range(0, n + 1).map((i) => (i ? Math.max(0, i - r.int(1, 4)) : -1))) }), breaks: 'Recursion, and names that grow with the branch. Nearly all kinds are different here.', catches: ['every-ring'], near: ['leave-one-out: java'] },
    { name: 'Largest size, every small shape once', size: 99999, make: (r, n) => ({ threads: inPlaces(r, everyShape(n + 1)) }), want: ({ threads }) => smallParts(threads), breaks: 'Writing a list for each branch that is left out. 8,696 different ones hang around one ring, and that makes 75 million entries.', catches: ['every-ring', 'leave-one-out: python, js'], near: ['leave-one-out: java, cpp'] },
  ],
  random: (r, n = 0) => {
    const size = n ? n + 1 : r.int(1, 10), wide = n ? size : r.pick([1, 2, 4, 9])
    return { threads: inPlaces(r, range(0, size).map((i) => (i ? r.int(Math.max(0, i - wide), i - 1) : -1))) }
  },
  worst: (n) => ({ threads: range(1, n + 1).map((i) => [i, i % 2 ? Math.max(0, i - 2) : i - 1]) }),

  approaches: [
    {
      id: 'every-ring',
      name: 'Hang it by every ring',
      time: 'O(n² log n)', space: 'O(n)',
      cost: 'For each of the n rings all n branches get their names again, and the names below a ring are sorted. With 1,000 rings that is a few million steps, with 100,000 more than 10 billion.',
      idea: [
        'Take one ring as the top. Go through the mobile from the bottom up and give each branch a number for its kind.',
        'The kind of a branch is the sorted list of the kinds directly below its top ring. Sorting makes the order disappear. A map knows which number a list has.',
        'Count the different numbers, and do the same with every other ring on top.',
      ],
      right: 'Two branches have the same shape exactly when their top rings hold the same kinds, each equally often. Sorted lists are equal exactly then. Since all rings are tried, in the order of their numbers, the first one with the most kinds is the answer.',
      use: 'For a few hundred rings, and to check the other two. It follows the task word by word.',
      views: { tree: TREE, seen: { type: 'set', label: 'kinds of branches' } },
      *steps({ threads }) {
        const plan = planOf(threads), { start, moves } = walkOf(plan), counts = new Map([[0, start], ...moves.map((m) => [m.ring, m])])
        let best = 0, most = 0
        yield { at: 'begin', say: 'Equal kinds of branches get the same letter. In the code they are numbers.', vars: { best, most }, tree: hung(plan, 0, {}, () => ''), seen: { cells: [] } }
        for (const root of range(0, plan.n)) {
          const { count, different } = counts.get(root), better = different > most
          if (better) { best = root; most = different }
          yield {
            at: ['hang', 'name', ...(better ? ['best'] : [])], vars: { root, best, most },
            say: `${root ? `Hung by ring ${root}, name all branches again` : 'Hung by ring 0, name all branches from the bottom up'}: ${many(different)} with the whole${better ? root ? ', the most so far' : '' : different === most ? `. As many as by ring ${best}, which is smaller` : ''}.`,
            tree: hung(plan, root, { [better ? 'good' : 'now']: [root] }), seen: { cells: [...count.flatMap((k, i) => (k ? [letter(i)] : [])), 'whole'] },
          }
        }
        yield { at: 'end', say: `${plan.n === 1 ? 'The one ring was' : `All ${plan.n} rings were`} on top once. The answer is ring ${best}.`, vars: { best, most }, tree: hung(plan, best, { good: [best] }), seen: { cells: [...counts.get(best).count.flatMap((k, i) => (k ? [letter(i)] : [])), 'whole'] } }
        return best
      },
      code: {
        python: `
def best_ring(threads):
    n = len(threads) + 1
    near = [[] for _ in range(n)]
    for a, b in threads:
        near[a].append(b)
        near[b].append(a)
    kinds, best, most = {}, 0, 0                   #@ begin
    for root in range(n):
        above, order = [-1] * n, [root]            #@ hang
        for v in order:                            #@ hang
            for w in near[v]:
                if w != above[v]:
                    above[w] = v
                    order.append(w)
        held = [[] for _ in range(n)]              #@ name
        seen = set()                               #@ name
        for v in reversed(order):                  #@ name
            key = tuple(sorted(held[v]))           #@ name
            kind = kinds.setdefault(key, len(kinds))       #@ name
            seen.add(kind)                         #@ name
            if v != root:
                held[above[v]].append(kind)
        if len(seen) > most:
            best, most = root, len(seen)           #@ best
    return best                                    #@ end
`,
        js: `
function bestRing(threads) {
  const n = threads.length + 1;
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of threads) {
    near[a].push(b);
    near[b].push(a);
  }
  const kinds = new Map();                         //@ begin
  let best = 0, most = 0;                          //@ begin
  for (let root = 0; root < n; root++) {
    const above = new Array(n).fill(-1), order = [root];   //@ hang
    for (const v of order) {                       //@ hang
      for (const w of near[v]) {
        if (w === above[v]) continue;
        above[w] = v;
        order.push(w);
      }
    }
    const held = near.map(() => []);               //@ name
    const seen = new Set();                        //@ name
    for (const v of order.reverse()) {             //@ name
      const key = held[v].sort((x, y) => x - y).join(" ");         //@ name
      if (!kinds.has(key)) kinds.set(key, kinds.size);
      const kind = kinds.get(key);                 //@ name
      seen.add(kind);                              //@ name
      if (v !== root) held[above[v]].push(kind);
    }
    if (seen.size > most) {
      best = root;                                 //@ best
      most = seen.size;                            //@ best
    }
  }
  return best;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int bestRing(int[][] threads) {
    int n = threads.length + 1;
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] pair : threads) {
      near.get(pair[0]).add(pair[1]);
      near.get(pair[1]).add(pair[0]);
    }
    Map<List<Integer>, Integer> kinds = new HashMap<>();   //@ begin
    int best = 0, most = 0;                        //@ begin
    for (int root = 0; root < n; root++) {
      int[] above = new int[n], order = new int[n];        //@ hang
      int size = 1;                                //@ hang
      order[0] = root;                             //@ hang
      above[root] = -1;                            //@ hang
      for (int i = 0; i < n; i++) {                //@ hang
        for (int w : near.get(order[i])) {
          if (w == above[order[i]]) continue;
          above[w] = order[i];
          order[size++] = w;
        }
      }
      List<List<Integer>> held = new ArrayList<>();        //@ name
      for (int i = 0; i < n; i++) held.add(new ArrayList<>());     //@ name
      Set<Integer> seen = new HashSet<>();         //@ name
      for (int i = n - 1; i >= 0; i--) {           //@ name
        List<Integer> key = held.get(order[i]);    //@ name
        Collections.sort(key);                     //@ name
        kinds.putIfAbsent(key, kinds.size());      //@ name
        int kind = kinds.get(key);                 //@ name
        seen.add(kind);                            //@ name
        if (i > 0) held.get(above[order[i]]).add(kind);
      }
      if (seen.size() > most) {
        best = root;                               //@ best
        most = seen.size();                        //@ best
      }
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <set>
#include <vector>
using namespace std;

int bestRing(const vector<vector<int>>& threads) {
  int n = threads.size() + 1;
  vector<vector<int>> near(n);
  for (const auto& pair : threads) {
    near[pair[0]].push_back(pair[1]);
    near[pair[1]].push_back(pair[0]);
  }
  map<vector<int>, int> kinds;                     //@ begin
  int best = 0, most = 0;                          //@ begin
  for (int root = 0; root < n; root++) {
    vector<int> above(n, -1), order = {root};      //@ hang
    for (int i = 0; i < n; i++) {                  //@ hang
      for (int w : near[order[i]]) {
        if (w == above[order[i]]) continue;
        above[w] = order[i];
        order.push_back(w);
      }
    }
    vector<vector<int>> held(n);                   //@ name
    set<int> seen;                                 //@ name
    for (int i = n - 1; i >= 0; i--) {             //@ name
      vector<int>& key = held[order[i]];           //@ name
      sort(key.begin(), key.end());                //@ name
      int fresh = kinds.size();                    //@ name
      int kind = kinds.emplace(key, fresh).first->second;  //@ name
      seen.insert(kind);                           //@ name
      if (i > 0) held[above[order[i]]].push_back(kind);
    }
    if ((int)seen.size() > most) {
      best = root;                                 //@ best
      most = seen.size();                          //@ best
    }
  }
  return best;                                     //@ end
}
`,
      },
    },
    {
      id: 'leave-one-out',
      name: 'Name both sides of each thread with lists',
      time: 'O(n · k)', space: 'O(n · k)',
      growth: false,
      cost: 'k is the largest number of different branches around one ring. For each of them a list of all others is written down and kept. Mostly k is small, but 100,000 rings can have 8,696 different shapes around one, and then the lists hold 75 million entries.',
      idea: [
        'Look at one thread between ring p and ring c. If the top is on the side of p, the branch of c hangs there, otherwise the branch of p. So there are only two branches for each thread, and both can get their names before anything is counted.',
        'The names below come from the bottom up. The other side is everything around p without the branch of c, so it is the sorted list around p with one entry left out. Equal neighbours leave equal lists, and one of them is enough.',
        'Then walk along the threads. When the top goes from p to c, the branch of c disappears and the branch of p appears. Nothing else changes, so a counter for each kind is kept up with two small changes.',
      ],
      right: 'For any top ring the branches are the whole and, for each thread, the side that is away from the top. Moving the top over one thread turns round that one side only. The whole has more rings than any other branch, so it is always a kind of its own and adds 1.',
      use: 'When the answer has to be exact in any case and no ring has very many different branches around it.',
      views: { tree: TREE, count: { type: 'map', label: 'kind → how many hang there now' } },
      *steps({ threads }) {
        const plan = planOf(threads), { n, above, order, lists, held, below, rest, kindsBelow } = plan
        const view = (upTo, root = 0, tone = {}) => hung(plan, root, tone, (v, kind) => (kind < upTo ? letter(kind) : ''))
        const text = (list) => (list.length ? `{${list.map(letter).join(', ')}}` : 'nothing')
        yield { at: 'order', say: 'Hang it by ring 0 once, to get an order from top to bottom.', vars: {}, tree: view(0), count: { pairs: [] } }
        if (n > 1) yield { at: 'below', say: `From the bottom up each list gets a letter: ${range(0, Math.min(4, kindsBelow)).map((i) => `${text(lists[i])} is ${letter(i)}`).join(', ')}${kindsBelow > 4 ? ', and so on' : ''}.`, vars: {}, tree: view(kindsBelow), count: { pairs: [] } }
        for (const p of order) {
          const kids = order.filter((w) => above[w] === p), first = [...new Map(kids.map((w) => [below[w], w])).values()]
          if (!kids.length) continue
          const told = first.slice(0, 2).map((w) => `without ${a(below[w])} it is ${text(lists[rest[w]])}, kind ${letter(rest[w])}`)
          yield { at: ['rest', 'leave'], say: `Around ring ${p}: ${text(sorted(held[p]))}. Seen from below, ${told.join('; ')}${first.length > 2 ? '; and so on' : ''}.`, vars: {}, tree: view(kindsBelow, 0, { now: [p], pair: kids }), count: { pairs: [] } }
        }
        return yield* walkSteps(plan, (m) => `${m.backs.length ? `Back to ${m.from}, and on to` : 'Top goes to'} ring ${m.ring}. ${letter(m.out)} goes, ${letter(m.into)} comes${m.lost ? '' : `, and other rings still hold ${a(m.out)}`}. ${many(m.different)}${m.better ? m.different > 0 && m.best === m.ring ? ', the best so far' : '' : ''}.`)
      },
      code: {
        python: `
def exchange(count, out, into):
    count[out] -= 1
    change = -1 if count[out] == 0 else 0
    if count[into] == 0:
        change += 1
    count[into] += 1
    return change

def best_ring(threads):
    n = len(threads) + 1
    near = [[] for _ in range(n)]
    for a, b in threads:
        near[a].append(b)
        near[b].append(a)
    above, order = [-1] * n, [0]                   #@ order
    for v in order:                                #@ order
        for w in near[v]:
            if w != above[v]:
                above[w] = v
                order.append(w)
    kinds = {}                                     #@ order
    held = [[] for _ in range(n)]                  #@ order
    below, rest = [0] * n, [0] * n                 #@ order
    for v in reversed(order[1:]):
        key = tuple(sorted(held[v]))               #@ below
        below[v] = kinds.setdefault(key, len(kinds))       #@ below
        held[above[v]].append(below[v])            #@ below
    for v in order:
        around, known = sorted(held[v]), {}        #@ rest
        for w in near[v]:
            if w == above[v]:
                continue
            kind = below[w]                        #@ leave
            if kind not in known:                  #@ leave
                i = around.index(kind)             #@ leave
                key = tuple(around[:i] + around[i + 1:])   #@ leave
                known[kind] = kinds.setdefault(key, len(kinds))    #@ leave
            rest[w] = known[kind]                  #@ leave
            held[w].append(rest[w])                #@ leave

    count, different = [0] * len(kinds), 1         #@ hang
    for v in order[1:]:
        different += count[below[v]] == 0
        count[below[v]] += 1
    best, most = 0, different                      #@ hang
    stack = list(near[0])                          #@ hang
    while stack:
        ring = stack.pop()
        if ring < 0:
            different += exchange(count, rest[~ring], below[~ring])        #@ back
            continue
        different += exchange(count, below[ring], rest[ring])      #@ move
        if different > most or (different == most and ring < best):
            best, most = ring, different           #@ best
        stack.append(~ring)
        stack.extend(w for w in near[ring] if w != above[ring])
    return best                                    #@ end
`,
        js: `
function exchange(count, out, into) {
  let change = 0;
  if (--count[out] === 0) change--;
  if (count[into]++ === 0) change++;
  return change;
}

function bestRing(threads) {
  const n = threads.length + 1;
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of threads) {
    near[a].push(b);
    near[b].push(a);
  }
  const above = new Array(n).fill(-1), order = [0];        //@ order
  for (const v of order) {                         //@ order
    for (const w of near[v]) {
      if (w === above[v]) continue;
      above[w] = v;
      order.push(w);
    }
  }
  const kinds = new Map();                         //@ order
  const kindOf = (list) => {
    const key = list.join(" ");
    if (!kinds.has(key)) kinds.set(key, kinds.size);
    return kinds.get(key);
  };
  const held = near.map(() => []);                 //@ order
  const below = new Array(n).fill(0), rest = new Array(n).fill(0);         //@ order
  for (let i = n - 1; i > 0; i--) {
    const v = order[i];                            //@ below
    below[v] = kindOf(held[v].sort((x, y) => x - y));      //@ below
    held[above[v]].push(below[v]);                 //@ below
  }
  for (const v of order) {
    const around = held[v].sort((x, y) => x - y), known = new Map();       //@ rest
    for (const w of near[v]) {
      if (w === above[v]) continue;
      const kind = below[w];                       //@ leave
      if (!known.has(kind)) {                      //@ leave
        const at = around.indexOf(kind);           //@ leave
        known.set(kind, kindOf(around.filter((_, i) => i !== at)));        //@ leave
      }
      rest[w] = known.get(kind);                   //@ leave
      held[w].push(rest[w]);                       //@ leave
    }
  }

  const count = new Array(kinds.size).fill(0);     //@ hang
  let different = 1;                               //@ hang
  for (let i = 1; i < n; i++) {
    if (count[below[order[i]]]++ === 0) different++;
  }
  let best = 0, most = different;                  //@ hang
  const stack = [...near[0]];                      //@ hang
  while (stack.length > 0) {
    const ring = stack.pop();
    if (ring < 0) {
      different += exchange(count, rest[~ring], below[~ring]);     //@ back
      continue;
    }
    different += exchange(count, below[ring], rest[ring]);         //@ move
    if (different > most || (different === most && ring < best)) {
      best = ring;                                 //@ best
      most = different;                            //@ best
    }
    stack.push(~ring);
    for (const w of near[ring]) {
      if (w !== above[ring]) stack.push(w);
    }
  }
  return best;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int exchange(int[] count, int out, int into) {
    int change = 0;
    if (--count[out] == 0) change--;
    if (count[into]++ == 0) change++;
    return change;
  }

  static int kindOf(Map<List<Integer>, Integer> kinds, List<Integer> key) {
    kinds.putIfAbsent(key, kinds.size());
    return kinds.get(key);
  }

  static int bestRing(int[][] threads) {
    int n = threads.length + 1;
    List<List<Integer>> near = new ArrayList<>(), held = new ArrayList<>();
    for (int i = 0; i < n; i++) {
      near.add(new ArrayList<>());
      held.add(new ArrayList<>());
    }
    for (int[] pair : threads) {
      near.get(pair[0]).add(pair[1]);
      near.get(pair[1]).add(pair[0]);
    }
    int[] above = new int[n], order = new int[n];  //@ order
    int size = 1;                                  //@ order
    above[0] = -1;                                 //@ order
    for (int i = 0; i < n; i++) {                  //@ order
      for (int w : near.get(order[i])) {
        if (w == above[order[i]]) continue;
        above[w] = order[i];
        order[size++] = w;
      }
    }
    Map<List<Integer>, Integer> kinds = new HashMap<>();   //@ order
    int[] below = new int[n], rest = new int[n];   //@ order
    for (int i = n - 1; i > 0; i--) {
      int v = order[i];                            //@ below
      List<Integer> key = new ArrayList<>(held.get(v));    //@ below
      Collections.sort(key);                       //@ below
      below[v] = kindOf(kinds, key);               //@ below
      held.get(above[v]).add(below[v]);            //@ below
    }
    for (int v : order) {
      List<Integer> around = held.get(v);          //@ rest
      Collections.sort(around);                    //@ rest
      Map<Integer, Integer> known = new HashMap<>();       //@ rest
      for (int w : near.get(v)) {
        if (w == above[v]) continue;
        int kind = below[w];                       //@ leave
        if (!known.containsKey(kind)) {            //@ leave
          List<Integer> key = new ArrayList<>(around);     //@ leave
          key.remove(Integer.valueOf(kind));       //@ leave
          known.put(kind, kindOf(kinds, key));     //@ leave
        }
        rest[w] = known.get(kind);                 //@ leave
        held.get(w).add(rest[w]);                  //@ leave
      }
    }

    int[] count = new int[kinds.size()];           //@ hang
    int different = 1;                             //@ hang
    for (int i = 1; i < n; i++) {
      if (count[below[order[i]]]++ == 0) different++;
    }
    int best = 0, most = different;                //@ hang
    Deque<Integer> stack = new ArrayDeque<>(near.get(0));  //@ hang
    while (!stack.isEmpty()) {
      int ring = stack.removeLast();
      if (ring < 0) {
        different += exchange(count, rest[~ring], below[~ring]);   //@ back
        continue;
      }
      different += exchange(count, below[ring], rest[ring]);       //@ move
      if (different > most || (different == most && ring < best)) {
        best = ring;                               //@ best
        most = different;                          //@ best
      }
      stack.addLast(~ring);
      for (int w : near.get(ring)) {
        if (w != above[ring]) stack.addLast(w);
      }
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <map>
#include <vector>
using namespace std;

int exchange(vector<int>& count, int out, int into) {
  int change = 0;
  if (--count[out] == 0) change--;
  if (count[into]++ == 0) change++;
  return change;
}

int kindOf(map<vector<int>, int>& kinds, const vector<int>& key) {
  int fresh = kinds.size();
  return kinds.emplace(key, fresh).first->second;
}

int bestRing(const vector<vector<int>>& threads) {
  int n = threads.size() + 1;
  vector<vector<int>> near(n), held(n);
  for (const auto& pair : threads) {
    near[pair[0]].push_back(pair[1]);
    near[pair[1]].push_back(pair[0]);
  }
  vector<int> above(n, -1), order = {0};           //@ order
  for (int i = 0; i < n; i++) {                    //@ order
    for (int w : near[order[i]]) {
      if (w == above[order[i]]) continue;
      above[w] = order[i];
      order.push_back(w);
    }
  }
  map<vector<int>, int> kinds;                     //@ order
  vector<int> below(n), rest(n);                   //@ order
  for (int i = n - 1; i > 0; i--) {
    int v = order[i];                              //@ below
    sort(held[v].begin(), held[v].end());          //@ below
    below[v] = kindOf(kinds, held[v]);             //@ below
    held[above[v]].push_back(below[v]);            //@ below
  }
  for (int v : order) {
    vector<int>& around = held[v];                 //@ rest
    sort(around.begin(), around.end());            //@ rest
    map<int, int> known;                           //@ rest
    for (int w : near[v]) {
      if (w == above[v]) continue;
      int kind = below[w];                         //@ leave
      if (!known.count(kind)) {                    //@ leave
        vector<int> key = around;                  //@ leave
        key.erase(lower_bound(key.begin(), key.end(), kind));      //@ leave
        known[kind] = kindOf(kinds, key);          //@ leave
      }
      rest[w] = known[kind];                       //@ leave
      held[w].push_back(rest[w]);                  //@ leave
    }
  }

  vector<int> count(kinds.size());                 //@ hang
  int different = 1;                               //@ hang
  for (int i = 1; i < n; i++) {
    if (count[below[order[i]]]++ == 0) different++;
  }
  int best = 0, most = different;                  //@ hang
  vector<int> stack = near[0];                     //@ hang
  while (!stack.empty()) {
    int ring = stack.back();
    stack.pop_back();
    if (ring < 0) {
      different += exchange(count, rest[~ring], below[~ring]);     //@ back
      continue;
    }
    different += exchange(count, below[ring], rest[ring]);         //@ move
    if (different > most || (different == most && ring < best)) {
      best = ring;                                 //@ best
      most = different;                            //@ best
    }
    stack.push_back(~ring);
    for (int w : near[ring]) {
      if (w != above[ring]) stack.push_back(w);
    }
  }
  return best;                                     //@ end
}
`,
      },
    },
    {
      id: 'random-sums',
      name: 'A random number for each kind, and sums of them',
      time: 'O(n)', space: 'O(n)',
      cost: 'Each thread has two sides, so 200,000 names are given, each with one addition or subtraction and one look into the map. The walk passes every thread twice. Together a few million steps for 100,000 rings.',
      idea: [
        'The lists around a ring are only needed to see whether two are equal. So let one number stand for a list. Every kind gets a large random number as soon as it appears, and a list becomes the sum of the numbers in it.',
        'A sum does not care about the order, and equal kinds are counted as often as they hang there. Above all, one branch is taken out by one subtraction. So the side seen from below is the sum around the ring minus one number, no matter how many neighbours there are.',
        'The sum leads to the kind through a map, and the walk over the threads is the same as with lists: at each step one kind goes and one comes.',
      ],
      right: 'Equal branches have equal sums. Two different lists differ in how often some kind occurs, and then one certain value of its random number would be needed for equal sums. With 61 bits that is one chance in 2 quintillion for a pair. 100,000 rings have at most 200,000 kinds, that is 20 billion pairs, so about one run in 100 million goes wrong. With the 52 bits of JavaScript it is one in 200,000.',
      use: 'The best way here. It keeps its time for every shape, and nobody can prepare a mobile that breaks it, because the numbers are rolled anew in each run.',
      views: { tree: TREE, numbers: { type: 'map', label: 'kind → its random number' }, count: { type: 'map', label: 'kind → how many hang there now' } },
      *steps({ threads }) {
        const plan = planOf(threads), { n, above, order, lists, held, below, rest, kindsBelow } = plan, { number, sums } = rolled(plan)
        const view = (upTo, root = 0, tone = {}) => hung(plan, root, tone, (v, kind) => (kind < upTo ? letter(kind) : '')), known = (upTo, tone = {}) => ({ pairs: number.slice(0, upTo).map((x, i) => [letter(i), x]), tone: Object.fromEntries(Object.entries(tone).map(([name, list]) => [name, list.map(letter)])) })
        const added = (list) => list.map((k) => number[k]).join(' + ')
        yield { at: 'order', say: 'Hang it by ring 0 once, to get an order from top to bottom. Here the random numbers are small, in the code they have 52 to 61 bits.', vars: {}, tree: view(0), numbers: known(0), count: { pairs: [] } }
        if (n > 1) yield { at: 'below', say: `A ring without anything below it has the sum 0. That is kind A, and it rolls the number ${number[0]}.`, vars: {}, tree: view(1, 0, { now: order.slice(1).filter((v) => below[v] === 0) }), numbers: known(1, { now: [0] }), count: { pairs: [] } }
        for (const i of range(1, kindsBelow)) {
          const like = order.slice(1).filter((v) => below[v] === i)
          yield { at: 'below', say: `Ring ${join(like)} ${like.length > 1 ? 'hold' : 'holds'} ${join(lists[i].map(letter))}: ${lists[i].length > 1 ? `${added(lists[i])} = ${sums[i]}` : `the sum is ${sums[i]}`}. This sum is new, so it is kind ${letter(i)} with the number ${number[i]}.`, vars: {}, tree: view(i + 1, 0, { now: like, pair: order.filter((w) => like.includes(above[w])) }), numbers: known(i + 1, { now: [i], pair: lists[i] }), count: { pairs: [] } }
        }
        let top = kindsBelow
        for (const p of order) {
          const kids = order.filter((w) => above[w] === p), first = [...new Map(kids.map((w) => [below[w], w])).values()], around = sorted(held[p]), total = around.reduce((t, k) => t + number[k], 0)
          if (!kids.length) continue
          top = Math.max(top, ...kids.map((w) => rest[w] + 1))
          yield { at: 'rest', say: `Ring ${p} holds ${around.length > 1 ? `${added(around)} = ${total}` : total} on all sides. ${first.slice(0, 2).map((w) => `Without ring ${w}: ${total} − ${number[below[w]]} = ${total - number[below[w]]}, kind ${letter(rest[w])}`).join('. ')}${first.length > 2 ? '. And so on' : ''}.`, vars: {}, tree: view(kindsBelow, 0, { now: [p], pair: kids }), numbers: known(top, { now: [...new Set(kids.map((w) => rest[w]))] }), count: { pairs: [] } }
        }
        return yield* walkSteps(plan, (m) => `${m.backs.length ? `Take it back as far as ring ${m.from}. ` : ''}Lift it up at ring ${m.ring}: ${m.lost ? `the only ${letter(m.out)} goes` : `one ${letter(m.out)} goes, others stay`}, and ring ${m.from} is ${a(m.into)} now. ${many(m.different)}${m.better ? '. Best so far' : ''}.`)
      },
      code: {
        python: `
import random

P = (1 << 61) - 1

def exchange(count, out, into):
    count[out] -= 1
    change = -1 if count[out] == 0 else 0
    if count[into] == 0:
        change += 1
    count[into] += 1
    return change

def best_ring(threads):
    n = len(threads) + 1
    near = [[] for _ in range(n)]
    for a, b in threads:
        near[a].append(b)
        near[b].append(a)
    above, order = [-1] * n, [0]                   #@ order
    for v in order:                                #@ order
        for w in near[v]:
            if w != above[v]:
                above[w] = v
                order.append(w)
    kinds, number = {}, []                         #@ order

    def kind_of(total):
        if total not in kinds:
            kinds[total] = len(number)
            number.append(random.randrange(P))
        return kinds[total]

    total, below, rest = [0] * n, [0] * n, [0] * n         #@ order
    for v in reversed(order[1:]):
        below[v] = kind_of(total[v])               #@ below
        total[above[v]] = (total[above[v]] + number[below[v]]) % P         #@ below
    for v in order[1:]:
        rest[v] = kind_of((total[above[v]] - number[below[v]]) % P)        #@ rest
        total[v] = (total[v] + number[rest[v]]) % P        #@ rest

    count, different = [0] * len(number), 1        #@ hang
    for v in order[1:]:
        different += count[below[v]] == 0
        count[below[v]] += 1
    best, most = 0, different                      #@ hang
    stack = list(near[0])                          #@ hang
    while stack:
        ring = stack.pop()
        if ring < 0:
            different += exchange(count, rest[~ring], below[~ring])        #@ back
            continue
        different += exchange(count, below[ring], rest[ring])      #@ move
        if different > most or (different == most and ring < best):
            best, most = ring, different           #@ best
        stack.append(~ring)
        stack.extend(w for w in near[ring] if w != above[ring])
    return best                                    #@ end
`,
        js: `
const P = 2 ** 52 - 47;

function exchange(count, out, into) {
  let change = 0;
  if (--count[out] === 0) change--;
  if (count[into]++ === 0) change++;
  return change;
}

function bestRing(threads) {
  const n = threads.length + 1;
  const near = Array.from({ length: n }, () => []);
  for (const [a, b] of threads) {
    near[a].push(b);
    near[b].push(a);
  }
  const above = new Array(n).fill(-1), order = [0];        //@ order
  for (const v of order) {                         //@ order
    for (const w of near[v]) {
      if (w === above[v]) continue;
      above[w] = v;
      order.push(w);
    }
  }
  const kinds = new Map(), number = [];            //@ order
  const kindOf = (total) => {
    if (!kinds.has(total)) {
      kinds.set(total, number.length);
      number.push(Math.floor(Math.random() * P));
    }
    return kinds.get(total);
  };
  const total = new Array(n).fill(0);              //@ order
  const below = new Array(n).fill(0), rest = new Array(n).fill(0);         //@ order
  for (let i = n - 1; i > 0; i--) {
    const v = order[i];                            //@ below
    below[v] = kindOf(total[v]);                   //@ below
    total[above[v]] = (total[above[v]] + number[below[v]]) % P;    //@ below
  }
  for (let i = 1; i < n; i++) {
    const v = order[i];                            //@ rest
    rest[v] = kindOf((total[above[v]] - number[below[v]] + P) % P);        //@ rest
    total[v] = (total[v] + number[rest[v]]) % P;   //@ rest
  }

  const count = new Array(number.length).fill(0);  //@ hang
  let different = 1;                               //@ hang
  for (let i = 1; i < n; i++) {
    if (count[below[order[i]]]++ === 0) different++;
  }
  let best = 0, most = different;                  //@ hang
  const stack = [...near[0]];                      //@ hang
  while (stack.length > 0) {
    const ring = stack.pop();
    if (ring < 0) {
      different += exchange(count, rest[~ring], below[~ring]);     //@ back
      continue;
    }
    different += exchange(count, below[ring], rest[ring]);         //@ move
    if (different > most || (different === most && ring < best)) {
      best = ring;                                 //@ best
      most = different;                            //@ best
    }
    stack.push(~ring);
    for (const w of near[ring]) {
      if (w !== above[ring]) stack.push(w);
    }
  }
  return best;                                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long P = (1L << 61) - 1;

  static int exchange(int[] count, int out, int into) {
    int change = 0;
    if (--count[out] == 0) change--;
    if (count[into]++ == 0) change++;
    return change;
  }

  static int kindOf(long total, Map<Long, Integer> kinds, long[] number,
                    SplittableRandom random) {
    Integer known = kinds.get(total);
    if (known != null) return known;
    int kind = kinds.size();
    kinds.put(total, kind);
    number[kind] = random.nextLong(P);
    return kind;
  }

  static int bestRing(int[][] threads) {
    int n = threads.length + 1;
    List<List<Integer>> near = new ArrayList<>();
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    for (int[] pair : threads) {
      near.get(pair[0]).add(pair[1]);
      near.get(pair[1]).add(pair[0]);
    }
    int[] above = new int[n], order = new int[n];  //@ order
    int size = 1;                                  //@ order
    above[0] = -1;                                 //@ order
    for (int i = 0; i < n; i++) {                  //@ order
      for (int w : near.get(order[i])) {
        if (w == above[order[i]]) continue;
        above[w] = order[i];
        order[size++] = w;
      }
    }
    SplittableRandom random = new SplittableRandom();      //@ order
    Map<Long, Integer> kinds = new HashMap<>();    //@ order
    long[] number = new long[2 * n], total = new long[n];  //@ order
    int[] below = new int[n], rest = new int[n];   //@ order
    for (int i = n - 1; i > 0; i--) {
      int v = order[i];                            //@ below
      below[v] = kindOf(total[v], kinds, number, random);          //@ below
      total[above[v]] = (total[above[v]] + number[below[v]]) % P;  //@ below
    }
    for (int i = 1; i < n; i++) {
      int v = order[i];                            //@ rest
      long others = (total[above[v]] - number[below[v]] + P) % P;  //@ rest
      rest[v] = kindOf(others, kinds, number, random);     //@ rest
      total[v] = (total[v] + number[rest[v]]) % P; //@ rest
    }

    int[] count = new int[kinds.size()];           //@ hang
    int different = 1;                             //@ hang
    for (int i = 1; i < n; i++) {
      if (count[below[order[i]]]++ == 0) different++;
    }
    int best = 0, most = different;                //@ hang
    Deque<Integer> stack = new ArrayDeque<>(near.get(0));  //@ hang
    while (!stack.isEmpty()) {
      int ring = stack.removeLast();
      if (ring < 0) {
        different += exchange(count, rest[~ring], below[~ring]);   //@ back
        continue;
      }
      different += exchange(count, below[ring], rest[ring]);       //@ move
      if (different > most || (different == most && ring < best)) {
        best = ring;                               //@ best
        most = different;                          //@ best
      }
      stack.addLast(~ring);
      for (int w : near.get(ring)) {
        if (w != above[ring]) stack.addLast(w);
      }
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <cstdint>
#include <random>
#include <unordered_map>
#include <vector>
using namespace std;

const uint64_t P = (1ULL << 61) - 1;

int exchange(vector<int>& count, int out, int into) {
  int change = 0;
  if (--count[out] == 0) change--;
  if (count[into]++ == 0) change++;
  return change;
}

int bestRing(const vector<vector<int>>& threads) {
  int n = threads.size() + 1;
  vector<vector<int>> near(n);
  for (const auto& pair : threads) {
    near[pair[0]].push_back(pair[1]);
    near[pair[1]].push_back(pair[0]);
  }
  vector<int> above(n, -1), order = {0};           //@ order
  for (int i = 0; i < n; i++) {                    //@ order
    for (int w : near[order[i]]) {
      if (w == above[order[i]]) continue;
      above[w] = order[i];
      order.push_back(w);
    }
  }
  mt19937_64 random(random_device{}());            //@ order
  unordered_map<uint64_t, int> kinds;              //@ order
  vector<uint64_t> number, total(n);               //@ order
  auto kindOf = [&](uint64_t sum) {
    auto [place, fresh] = kinds.emplace(sum, number.size());
    if (fresh) number.push_back(random() % P);
    return place->second;
  };
  vector<int> below(n), rest(n);                   //@ order
  for (int i = n - 1; i > 0; i--) {
    int v = order[i];                              //@ below
    below[v] = kindOf(total[v]);                   //@ below
    total[above[v]] = (total[above[v]] + number[below[v]]) % P;    //@ below
  }
  for (int i = 1; i < n; i++) {
    int v = order[i];                              //@ rest
    rest[v] = kindOf((total[above[v]] + P - number[below[v]]) % P);        //@ rest
    total[v] = (total[v] + number[rest[v]]) % P;   //@ rest
  }

  vector<int> count(number.size());                //@ hang
  int different = 1;                               //@ hang
  for (int i = 1; i < n; i++) {
    if (count[below[order[i]]]++ == 0) different++;
  }
  int best = 0, most = different;                  //@ hang
  vector<int> stack = near[0];                     //@ hang
  while (!stack.empty()) {
    int ring = stack.back();
    stack.pop_back();
    if (ring < 0) {
      different += exchange(count, rest[~ring], below[~ring]);     //@ back
      continue;
    }
    different += exchange(count, below[ring], rest[ring]);         //@ move
    if (different > most || (different == most && ring < best)) {
      best = ring;                                 //@ best
      most = different;                            //@ best
    }
    stack.push_back(~ring);
    for (int w : near[ring]) {
      if (w != above[ring]) stack.push_back(w);
    }
  }
  return best;                                     //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only how many rings a branch has',
      js: `
function bestRing(threads) {
  const n = threads.length + 1, near = Array.from({ length: n }, () => []);
  for (const [a, b] of threads) {
    near[a].push(b);
    near[b].push(a);
  }
  let best = 0, most = 0;
  for (let root = 0; root < n; root++) {
    const above = Array(n).fill(-1), order = [root], size = Array(n).fill(1), seen = new Set();
    for (const v of order) for (const w of near[v]) if (w !== above[v]) {
      above[w] = v;
      order.push(w);
    }
    for (const v of order.reverse()) {
      seen.add(size[v]);
      if (v !== root) size[above[v]] += size[v];
    }
    if (seen.size > most) {
      most = seen.size;
      best = root;
    }
  }
  return best;
}
`,
    },
    { name: 'Keeps the order of the branches', why: 'Small mobiles hide it. Two equal parts have to hang there in different order, and that must decide which ring is best.', js: everyRing('list.join(" ")') },
    { name: 'Adds up the numbers of the kinds', js: everyRing('list.reduce((sum, kind) => sum + kind, 0)') },
    { name: 'Joins the random numbers with XOR', js: everyRing('list.reduce((all, kind) => all ^ Math.imul(kind, 0x9E3779B1), 0)') },
    {
      name: 'Takes an end of a longest way',
      js: `
function bestRing(threads) {
  const n = threads.length + 1, near = Array.from({ length: n }, () => []);
  for (const [a, b] of threads) {
    near[a].push(b);
    near[b].push(a);
  }
  const far = (start) => {
    const steps = Array(n).fill(-1), list = [start];
    steps[start] = 0;
    for (const v of list) for (const w of near[v]) if (steps[w] < 0) {
      steps[w] = steps[v] + 1;
      list.push(w);
    }
    return steps;
  };
  const end = (steps) => steps.indexOf(Math.max(...steps));
  const first = end(far(0)), one = far(first), second = end(one), two = far(second);
  const length = one[second];
  for (let v = 0; v < n; v++) if (one[v] === length || two[v] === length) return v;
  return 0;
}
`,
    },
    { name: 'Does not take the exchange back', js: quickWalk({ number: 'Math.floor(Math.random() * 4503599627370449)', back: false }) },
    { name: 'Takes the last of several', js: quickWalk({ number: 'Math.floor(Math.random() * 4503599627370449)', better: 'different > most || (different === most && ring > best)' }) },
  ],
  mistakes: [
    { title: 'Counting rings instead of shapes', text: 'A chain of three and a ring with two below it have the same size. The size of a branch is a fingerprint too, but one that many shapes share.', wrong: 'Compares only how many rings a branch has', shows: { threads: [[0, 3], [7, 3], [7, 4], [2, 6], [7, 1], [3, 5], [6, 5]] } },
    { title: 'Small numbers for the kinds', text: 'If the kinds are numbered 1, 2, 3 and these numbers are added up, two branches of kind 1 look like one of kind 2. The numbers have to be so large and so mixed that no such sum comes out by chance.', wrong: 'Adds up the numbers of the kinds', shows: { threads: [[3, 2], [4, 3], [0, 3], [1, 0]] } },
    { title: 'XOR instead of a sum', text: 'XOR can be taken back like a sum, but two equal branches cancel each other. A ring with two equal branches then looks like a ring with none.', wrong: 'Joins the random numbers with XOR', shows: { threads: [[2, 0], [3, 0], [1, 0], [2, 4], [5, 2]] } },
    { title: 'Leaving the walk as it is', text: 'After a branch of the walk is done, the top goes back over the same threads. Each exchange has to be taken back then, or the counters belong to a mobile that does not exist.', wrong: 'Does not take the exchange back', shows: { threads: [[1, 0], [2, 0]] } },
  ],
  questions: [
    { q: 'Is the best ring always one at an end?', a: 'Yes, from three rings on. If the top ring has several neighbours, go on to the branch with the fewest rings, again and again. The branch that appears is larger than all others, so it is a new kind, and at most one kind is lost. With the last step, to a ring without anything below it, none is lost, as there are others like it. So an end is always better. But there can be 99,999 ends, and you still have to compare them.' },
    { q: 'Why not one fixed formula for the fingerprint of a shape?', a: 'If the formula is known, somebody can look for two shapes with the same number and build a mobile out of them. Random numbers that are rolled in each run leave nothing to prepare for.' },
    { q: 'How can I be sure that the answer is right?', a: 'Run it twice. The two runs use different random numbers, so a wrong match in the one has nothing to do with the other. If both give the same ring, the chance that both are wrong is the product of two tiny ones.' },
    { q: 'Why a prime number as the limit for the sums?', a: 'Take a power of two as the limit, and a kind that occurs 1,024 times more would lose 10 bits of its random number. With a prime nothing is lost: for each difference exactly one value of the random number leads to equal sums.' },
  ],
  related: ['kinds-of-branches-when-order-does-not-matter', 'is-it-the-same-tree-redrawn', 'height-for-every-root', 'same-parts-in-a-tree', 'different-colours-below-every-node'],
}
