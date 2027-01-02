const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const FIRST = [[2, 3, 8, 1], [0, 1, 3, 1], [2, 5, 5, 0], [1, 3, 8, 1], [4, 5, 7, 1], [1, 2, 1, 0], [3, 5, 9, 0], [0, 2, 2, 1], [2, 4, 5, 0]]
const spots = (roads) => (String(roads) === String(FIRST) ? { pos: [[0, 0], [0, 1.6], [1.6, 0], [1.6, 1.6], [3.2, 0], [3.2, 1.6]] } : {})
const num = (x) => `${x}`.replace('-', '−')
const picture = (n, roads, extra = 0) => ({ nodes: range(0, n), edges: roads.map(([a, b, cost, red]) => [a, b, `${red ? 'R' : 'B'}${num(cost + (red ? extra : 0))}`]), ...spots(roads) })
const ends = (list) => list.map(([a, b]) => [a, b])
// Red roads are drawn in red, blue ones in blue
const coloured = (list) => ({ bad: ends(list.filter((x) => x[3])), pair: ends(list.filter((x) => !x[3])) })
const cost = (list) => list.reduce((s, x) => s + x[2], 0)
const count = (list) => list.reduce((s, x) => s + x[3], 0)
// Roads in the order of the list, each one that closes no ring
function grow(n, list) {
  const group = range(0, n), find = (v) => { while (group[v] !== v) v = group[v] = group[group[v]]; return v }, chosen = []
  for (const road of list) { const a = find(road[0]), b = find(road[1]); if (a !== b) { group[a] = b; chosen.push(road) } }
  return chosen
}
const cheap = (extra) => (x, y) => x[2] + extra * x[3] - y[2] - extra * y[3] || y[3] - x[3]
function dearestBlue(n, tree, from, to) {
  const most = Array(n).fill(undefined), todo = [from]
  most[from] = null
  for (const v of todo) for (const x of tree) if (x[0] === v || x[1] === v) { const w = x[0] + x[1] - v; if (most[w] === undefined) { most[w] = !x[3] && (!most[v] || x[2] > most[v][2]) ? x : most[v]; todo.push(w) } }
  return most[to]
}
// A tree of n squares that leaves nobody out, and more roads between any two until there are m
function town(r, n, m, price, red) {
  const name = r.shuffle(range(0, n)), roads = range(1, n).map((v) => [name[r.int(0, v - 1)], name[v]])
  while (roads.length < m) { const a = r.int(0, n - 1); roads.push([a, (a + r.int(1, n - 1)) % n]) }
  return r.shuffle(roads.map(([a, b], i) => [a, b, price(i), red(i)]))
}
// The best solution with some lines changed, for the wrong answers
const changed = ({ low = '-top', tie = '<=', take = 'total - low * k', possible = 'k < n - 1 - blue.length || k > red.length', after = '' }) => `
function cheapestWithRed(n, roads, k) {
  const forest = (colour) => {
    const group = Array.from({ length: n }, (_, v) => v), find = (v) => { while (group[v] !== v) v = group[v] = group[group[v]]; return v; };
    return roads.filter((x) => x[3] === colour).sort((x, y) => x[2] - y[2]).filter(([a, b]) => { a = find(a); b = find(b); if (a === b) return false; group[a] = b; return true; });
  };
  const blue = forest(0), red = forest(1);
  const plan = (extra) => {
    const group = Array.from({ length: n }, (_, v) => v), find = (v) => { while (group[v] !== v) v = group[v] = group[group[v]]; return v; };
    let total = 0, reds = 0, pieces = n;
    for (let r = 0, s = 0; r < red.length || s < blue.length;) {
      const isRed = s === blue.length || (r < red.length && red[r][2] + extra ${tie} blue[s][2]), x = isRed ? red[r++] : blue[s++], a = find(x[0]), b = find(x[1]);
      if (a === b) continue;
      group[a] = b; pieces--; total += x[2] + (isRed ? extra : 0); reds += isRed ? 1 : 0;
    }
    return { total, reds, pieces };
  };
  if (plan(0).pieces > 1 || ${possible}) return -1;
  let top = 0;
  for (const x of roads) top = Math.max(top, x[2]);
  let low = ${low}, high = top;
  while (low < high) { const mid = low + Math.ceil((high - low) / 2); if (plan(mid).reds >= k) low = mid; else high = mid - 1; }
  const { total, reds } = plan(low);
  ${after}
  return ${take};
}
`

export default {
  rank: 16025,
  title: 'Cheapest network with exactly k red roads',
  known: ['aliens trick', 'Lagrangian relaxation'],
  also: ['minimum spanning tree with exactly k special edges', 'parametric search on a spanning tree', 'lambda optimization'],
  level: 'very hard',
  sections: ['dp-advanced', 'greedy'],
  parts: { 'shortest-paths': 'extra-rules' },
  tags: ['spanning tree', 'binary search', 'union-find', 'greedy', 'sorting'],
  topics: ['mst', 'dsu', 'searching'],
  about: 'Paint for exactly k red bike roads has been delivered. Connect all squares of the town for as little money as possible.',

  task: [
    'A town connects its `n` squares, numbered from 0 to `n - 1`, by bike roads. Each offer `[a, b, cost, red]` in `roads` joins the squares `a` and `b` for `cost`. The road gets red asphalt if `red` is 1, and blue asphalt if it is 0. The same two squares may appear in several offers.',
    'The council builds `n - 1` roads, just enough to get from every square to every other one. Red paint for exactly `k` roads has been delivered. All of it has to be used, and there is no more.',
    'Return the lowest price of a network with exactly `k` red roads. Return -1 if there is none.',
  ],
  call: {
    name: 'cheapestWithRed',
    takes: {
      n: { type: 'int', label: 'Squares', min: 1, max: 20000, most: 7 },
      roads: { type: 'int[][]', label: 'Roads (squares, cost, 1 = red)', min: 0, max: 1000000, least: 0, upTo: 60000, most: 10 },
      k: { type: 'int', label: 'Red roads wanted', min: 0, max: 20000, most: 7 },
    },
    gives: 'long',
    valid({ n, roads }) {
      for (const road of roads) {
        if (road.length !== 4) return 'Each road needs two squares, a cost and 1 for red or 0 for blue, such as [0, 2, 15, 1].'
        if (road[0] >= n || road[1] >= n) return `There is no square ${Math.max(road[0], road[1])}. With ${n} squares the last one is ${n - 1}.`
        if (road[0] === road[1]) return `A road leads from square ${road[0]} to itself.`
        if (road[2] < 1) return 'Each road costs at least 1.'
        if (road[3] > 1) return 'The last number of a road is 1 for red or 0 for blue.'
      }
    },
  },
  examples: [
    { in: { n: 6, roads: FIRST, k: 3 }, out: 23, why: 'The cheapest network of all costs 21, but it has only two red roads, for 2 and 8. To get a third one, take the red 4-5 for 7 in place of the blue 2-5 for 5. That makes 2 + 8 + 7 + 1 + 5 = 23.' },
    { in: { n: 3, roads: [[0, 1, 4, 1], [1, 2, 6, 1], [1, 2, 9, 0]], k: 0 }, out: -1, why: 'Square 0 has one road only, and it is red.' },
    { in: { n: 4, roads: [[0, 1, 5, 0], [1, 0, 5, 1], [1, 2, 5, 0], [2, 1, 5, 1], [2, 3, 5, 0], [3, 2, 5, 1]], k: 2 }, out: 15, why: 'Everything costs the same. Two of the three pairs get the red road, whichever they are.' },
  ],
  limits: [
    { is: '1 to 20,000 squares', so: 'A network has up to 19,999 roads and can cost 19,999,000,000. Add up in 64 bits.' },
    { is: '0 to 60,000 roads' },
    { is: 'Each road costs 1 to 1,000,000', met: ({ roads }) => roads.some((x) => x[2] === 1) && roads.some((x) => x[2] === 1000000) },
    { is: '`k` is between 0 and 20,000', so: 'It may be more than a network can have. Then the answer is -1.', met: ({ k }) => k === 0 || k === 20000 },
  ],
  hints: [
    'Without the rule about red, you would take the roads from cheap to dear. How many red ones do you get that way, and how could you get fewer without forbidding any single one?',
    'Put the same extra price on every red road. The higher it is, the fewer red roads are worth it. What does this do to two networks that both have `k` red roads?',
    'Find the right extra price by halving. At one price the number may jump from below `k` to above `k`. Think about what that says about networks with exactly `k`.',
  ],
  asks: {
    views: { town: { type: 'graph', label: 'offers in red (R) and blue (B), with the cost' } },
    *steps({ n, roads }) {
      const pick = (...pairs) => roads.filter(([a, b]) => pairs.some(([x, y]) => x === a && y === b))
      const draw = (say, list, vars = {}) => ({ say, vars, town: { ...picture(n, roads), paths: coloured(list) } })
      yield draw('Six squares, five offers in red and four in blue. Five roads are needed, and exactly three must be red.', roads)
      yield draw('The cheapest network costs 2 + 1 + 5 + 5 + 8 = 21. It has only two red roads, so it does not count.', pick([0, 2], [1, 2], [2, 4], [2, 5], [1, 3]), { price: 21, red: 2 })
      yield draw('The three cheapest red roads cost 3, 2 and 7. With the blue 5 and 9 that makes 26.', pick([0, 1], [0, 2], [4, 5], [2, 4], [3, 5]), { price: 26, red: 3 })
      yield draw('With 2, 7 and 8 in red, the blue 1 and 5 are enough. This costs 23, and no network with three red roads is cheaper.', pick([0, 2], [1, 2], [2, 4], [4, 5], [1, 3]), { price: 23, red: 3 })
    },
  },
  hidden: [
    { name: 'One square', in: { n: 1, roads: [], k: 0 }, breaks: 'Going wrong without any road. Nothing has to be built, so the price is 0.' },
    { name: 'More paint than roads', in: { n: 3, roads: [[0, 1, 2, 1], [1, 2, 3, 1], [0, 2, 4, 1]], k: 3 }, breaks: 'Building a ring to use up the paint. Three squares need two roads, never three.', catches: ['Forgets to ask whether k is possible'] },
    { name: 'Red roads in a ring', in: { n: 5, roads: [[0, 1, 2, 1], [1, 2, 3, 1], [2, 0, 4, 1], [2, 3, 1, 0], [3, 4, 1, 0], [0, 4, 1, 0]], k: 3 }, breaks: 'Counting the red offers. There are three, but together they close a ring, so a network can have two at most.', catches: ['Forgets to ask whether k is possible'] },
    { name: 'Too much red needed', in: { n: 4, roads: [[0, 1, 3, 1], [2, 3, 5, 1], [1, 2, 4, 0], [1, 2, 2, 1]], k: 1 }, breaks: 'Returning a network with more red roads than allowed. 0 and 3 can be reached only on red.', catches: ['Forgets to ask whether k is possible'] },
    { name: 'The town falls apart', in: { n: 5, roads: [[0, 1, 6, 0], [1, 2, 4, 0], [1, 0, 5, 1], [2, 0, 1, 1], [3, 4, 2, 1]], k: 2 }, breaks: 'Adding up the roads of two separate parts. There are enough roads of each colour, but none leads from 2 to 3.' },
    { name: 'Red has to be made cheaper', in: { n: 4, roads: [[0, 1, 9, 1], [0, 1, 1, 0], [1, 2, 8, 1], [1, 2, 2, 0], [2, 3, 7, 1], [2, 3, 3, 0]], k: 2 }, breaks: 'Trying extra prices from 0 upwards only. Nobody would take a red road here, so red needs a discount. 7 + 8 + 1 = 16.', catches: ['Makes red dearer but never cheaper'] },
    { name: 'The cheap red ones are a trap', in: { n: 4, roads: [[0, 1, 1, 1], [1, 2, 2, 1], [0, 3, 30, 0], [2, 3, 4, 1], [0, 2, 3, 0], [1, 2, 3, 0]], k: 2 }, breaks: 'Taking the red roads for 1 and 2 first. Then only the blue road for 30 leads to square 3. With 1, 4 and the blue 3 it costs 8.', catches: ['Takes the k cheapest red roads first'] },
    { name: 'The count jumps over k', in: { n: 5, roads: [[0, 1, 6, 1], [1, 2, 6, 1], [2, 3, 6, 1], [3, 4, 6, 1], [0, 1, 4, 0], [1, 2, 4, 0], [2, 3, 4, 0], [3, 4, 4, 0]], k: 1 }, breaks: 'Looking for an extra price that gives exactly one red road. At −2 there are four, at −1 none. All swaps cost the same, so one red road costs 6 + 3 · 4 = 18.', catches: ['Waits for an extra price with exactly k red roads', 'Takes the extra off once for each red road found'] },
    { name: 'Two jumps', in: { n: 6, roads: [[0, 1, 3, 0], [0, 1, 8, 1], [1, 2, 3, 0], [1, 2, 8, 1], [2, 3, 5, 0], [2, 3, 5, 1], [3, 4, 9, 0], [3, 4, 2, 1], [4, 5, 9, 0], [5, 4, 2, 1]], k: 4 }, breaks: 'Taking the wrong side of a jump. Three red roads are there without any discount, the fourth and the fifth cost 5 more each.', catches: ['Lets blue go first at the same price', 'Waits for an extra price with exactly k red roads'] },
    { name: 'Largest paint order', in: { n: 2, roads: [[0, 1, 1, 1], [0, 1, 1000000, 0]], k: 20000 }, breaks: 'Halving for an extra price before asking whether `k` roads fit in at all.', catches: ['Forgets to ask whether k is possible'] },
    { name: 'Forty squares', size: 160, make: (r, m) => { const n = Math.min(40, Math.max(3, m >> 2)); return { n, roads: town(r, n, m, () => r.int(1, 12), (i) => i % 2), k: n >> 2 } }, breaks: 'Mixing up equal prices. With costs from 1 to 12 nearly every extra price has some.' },
    { name: 'Largest size, by chance', size: 60000, make: 'random', breaks: 'Swapping one road at a time. Each swap asks for all red roads and their rings.', catches: ['one-more'] },
    { name: 'Largest size, one price for all', size: 60000, make: (r, m) => { const n = Math.min(20000, Math.max(3, m >> 2)); return { n, roads: town(r, n, m, () => 1000, (i) => i % 2), k: n >> 1 } }, want: ({ n }) => (n - 1) * 1000, breaks: 'Waiting for the number of red roads to fit. At the extra price 0 it jumps by many thousands at once.', catches: ['one-more'] },
    { name: 'Largest size, all red', size: 60000, make: (r, m) => { const n = Math.min(20000, Math.max(3, m >> 2)); return { n, roads: [...range(1, n).map((v) => [v, v - 1, 1000000, 1]).reverse(), ...range(0, m - n + 1).map((i) => [i % (n - 1), n - 1, 1, 0])], k: n - 1 } }, want: ({ n }) => (n - 1) * 1000000, breaks: 'Adding up in 32 bits. The price is 14,999,000,000, and every cheap blue road has to be left aside.', catches: ['one-more'] },
    { name: 'Largest size, one long row', size: 60000, make: 'worst', want: ({ n, k }) => 5 * (n - 1) + k * (k - 1) + 5 * k, breaks: 'Asking a ring of thousands of squares for its dearest blue road, for each red road and each swap.', catches: ['one-more'] },
  ],
  random(r, n) {
    if (n) { const size = Math.min(20000, Math.max(3, Math.floor(n / 3))); return { n: size, roads: town(r, size, n, () => r.int(1, 1000000), (i) => i % 2), k: Math.floor(size / 3) } }
    const size = r.int(2, 5), most = r.pick([2, 5, 12]), alike = ([a, b], [x, y]) => a + b === x + y && a * b === x * y
    return { n: size, roads: r.list(r.int(size - 1, 9), (i) => { const a = i && i < size ? i : r.int(0, size - 1); return [a, (a + r.int(1, size - 1)) % size, r.int(1, most), r.int(0, 1)] }).filter((x, i, all) => all.slice(0, i).filter((y) => alike(x, y)).length < 2), k: r.int(0, size - 1) }
  },
  worst(m) {
    const n = Math.min(20000, Math.max(3, Math.floor(m / 3))), links = range(0, n - 1).reverse()
    return { n, roads: [...links.map((v) => [v, v + 1, 2 * v + 10, 1]), ...links.map((v) => [v, v + 1, 5, 0]), ...range(0, m - 2 * n + 2).map((i) => [i % (n - 2), n - 1, 1000000, 1])], k: n >> 1 }
  },

  approaches: [
    {
      id: 'one-more',
      name: 'One red road more at a time',
      time: 'O(k · m · n)', space: 'O(n + m)', growth: false,
      cost: 'Up to k swaps are needed. Before each one, every red road that is not built yet walks over its ring, which can have n roads. With k = 10,000, 40,000 red roads and long rings that is far more than a trillion steps.',
      idea: [
        'Begin with as little red as possible: take the blue roads first, from cheap to dear, and then the red ones that are still needed. If this has more than `k` red roads already, there is no answer.',
        'Then get one red road more. Each red road that is not built closes a ring, and a blue road of this ring can go for it. To save most, let the dearest blue one go. Do this swap in mind for all red roads, and carry out the one that raises the price least. Repeat until there are `k`.',
      ],
      right: 'The first network is the cheapest one with the fewest red roads. From the cheapest network with some number of red roads, a single swap leads to a cheapest one with one more. If it took a swap of blue for red together with others among the rest, those others would already have made the network before cheaper. And if no blue road can be swapped, red is at its limit.',
      use: 'For small networks, and when you want the best price for every number of red roads. It gives them all on the way.',
      views: { town: { type: 'graph', label: 'offers in red (R) and blue (B), with the cost' } },
      *steps({ n, roads, k }) {
        const draw = (at, say, list, now = [], vars = {}) => ({ at, say, vars, town: { ...picture(n, roads), paths: { ...coloured(list), now: ends(now) } } })
        const order = [...roads].sort((x, y) => x[3] - y[3] || x[2] - y[2]), tree = grow(n, order)
        let rest = roads.filter((x) => x[3] && !tree.includes(x)), reds = count(tree)
        if (tree.length < n - 1) { yield draw(['start', 'never'], 'All roads together do not connect the squares. The answer is -1.', tree); return -1 }
        yield draw('start', `Blue first, then the red ones that are still needed: ${reds} red, for ${cost(tree)}.`, tree, [], { reds, price: cost(tree), k })
        if (reds > k) { yield draw('never', `Fewer than ${reds} red roads are not possible, but only ${k} are allowed. The answer is -1.`, tree, [], { reds }); return -1 }
        while (reds < k) {
          let best = null
          const offers = []
          for (const road of rest) { const out = dearestBlue(n, tree, road[0], road[1]); if (out) { offers.push([road, road[2] - out[2]]); if (!best || road[2] - out[2] < best.rise) best = { rise: road[2] - out[2], road, out } } }
          if (!best) { yield draw(['ring', 'stuck'], `No red road can replace a blue one any more, and there are only ${reds}. The answer is -1.`, tree, [], { reds }); return -1 }
          const { road, out, rise } = best
          yield draw(['ring', 'better'], `What would one more cost? ${offers.slice(0, 4).map(([x, more]) => `${x[0]}-${x[1]}: ${more > 0 ? '+' : ''}${num(more)}`).join(', ')}${offers.length > 4 ? ' and others' : ''}. ${num(rise)} is the least.`, tree, offers.map((x) => x[0]), { reds, rise })
          tree[tree.indexOf(out)] = road
          rest = rest.filter((x) => x !== road)
          reds++
          yield draw('swap', `The red ${road[0]}-${road[1]} comes in for ${road[2]}, and the blue ${out[0]}-${out[1]} for ${out[2]} goes. Now ${reds} are red, for ${cost(tree)}.`, tree, [], { reds, price: cost(tree) })
        }
        yield draw('end', `There are ${k} red roads, as many as wanted. The price is ${cost(tree)}.`, tree, [], { reds, price: cost(tree) })
        return cost(tree)
      },
      code: {
        python: `
def dearest_blue(near, start, goal):
    most, todo = {start: None}, [start]              #@ ring
    for v in todo:                                   #@ ring
        for w, road in near[v]:
            if w not in most:
                old = most[v]
                if road[3] == 0 and (old is None or road[2] > old[2]):
                    most[w] = road                   #@ ring
                else:
                    most[w] = old
                todo.append(w)
    return most[goal]                                #@ ring


def cheapest_with_red(n, roads, k):
    group = list(range(n))

    def find(v):
        while group[v] != v:
            group[v] = group[group[v]]
            v = group[v]
        return v

    tree, rest = [], []
    for road in sorted(roads, key=lambda x: (x[3], x[2])):     #@ start
        a, b = find(road[0]), find(road[1])
        if a != b:
            group[a] = b
            tree.append(road)                        #@ start
        elif road[3] == 1:
            rest.append(road)

    reds = sum(road[3] for road in tree)             #@ start
    if len(tree) < n - 1 or reds > k:
        return -1                                    #@ never

    while reds < k:
        near = [[] for _ in range(n)]
        for road in tree:
            near[road[0]].append((road[1], road))
            near[road[1]].append((road[0], road))

        rise, new, old = float("inf"), None, None
        for road in rest:                            #@ ring
            out = dearest_blue(near, road[0], road[1])         #@ ring
            if out is not None and road[2] - out[2] < rise:
                rise, new, old = road[2] - out[2], road, out   #@ better
        if new is None:
            return -1                                #@ stuck

        tree[tree.index(old)] = new                  #@ swap
        rest.remove(new)                             #@ swap
        reds += 1                                    #@ swap
    return sum(road[2] for road in tree)             #@ end
`,
        js: `
function dearestBlue(near, start, goal) {
  const most = new Map([[start, null]]), todo = [start];       //@ ring
  for (const v of todo) {                            //@ ring
    for (const [w, road] of near[v]) {
      if (most.has(w)) continue;
      const old = most.get(v);
      const dearer = road[3] === 0 && (old === null || road[2] > old[2]);
      most.set(w, dearer ? road : old);              //@ ring
      todo.push(w);
    }
  }
  return most.get(goal);                             //@ ring
}

function cheapestWithRed(n, roads, k) {
  const group = Array.from({ length: n }, (_, v) => v);
  const find = (v) => {
    while (group[v] !== v) v = group[v] = group[group[v]];
    return v;
  };

  const tree = [], rest = [];
  const order = [...roads].sort((x, y) => x[3] - y[3] || x[2] - y[2]);           //@ start
  for (const road of order) {
    const a = find(road[0]), b = find(road[1]);
    if (a !== b) {
      group[a] = b;
      tree.push(road);                               //@ start
    } else if (road[3] === 1) {
      rest.push(road);
    }
  }

  let reds = tree.filter((road) => road[3] === 1).length;      //@ start
  if (tree.length < n - 1 || reds > k) return -1;    //@ never

  while (reds < k) {
    const near = Array.from({ length: n }, () => []);
    for (const road of tree) {
      near[road[0]].push([road[1], road]);
      near[road[1]].push([road[0], road]);
    }

    let rise = Infinity, now = null, old = null;
    for (const road of rest) {                       //@ ring
      const out = dearestBlue(near, road[0], road[1]);         //@ ring
      if (out !== null && road[2] - out[2] < rise) {
        rise = road[2] - out[2];                     //@ better
        now = road;                                  //@ better
        old = out;                                   //@ better
      }
    }
    if (now === null) return -1;                     //@ stuck

    tree[tree.indexOf(old)] = now;                   //@ swap
    rest.splice(rest.indexOf(now), 1);               //@ swap
    reds++;                                          //@ swap
  }
  return tree.reduce((sum, road) => sum + road[2], 0);         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int find(int[] group, int v) {
    while (group[v] != v) v = group[v] = group[group[v]];
    return v;
  }

  static int[] dearestBlue(List<List<int[]>> near, int start, int goal) {
    Map<Integer, int[]> most = new HashMap<>();      //@ ring
    List<Integer> todo = new ArrayList<>(List.of(start));      //@ ring
    most.put(start, null);
    for (int i = 0; i < todo.size(); i++) {          //@ ring
      int v = todo.get(i);
      for (int[] road : near.get(v)) {
        int w = road[0] + road[1] - v;
        if (most.containsKey(w)) continue;
        int[] old = most.get(v);
        boolean dearer = road[3] == 0 && (old == null || road[2] > old[2]);
        most.put(w, dearer ? road : old);            //@ ring
        todo.add(w);
      }
    }
    return most.get(goal);                           //@ ring
  }

  static long cheapestWithRed(int n, int[][] roads, int k) {
    int[] group = new int[n];
    for (int v = 0; v < n; v++) group[v] = v;

    List<int[]> tree = new ArrayList<>(), rest = new ArrayList<>();
    int[][] order = roads.clone();
    Arrays.sort(order, (x, y) -> x[3] != y[3] ? x[3] - y[3] : x[2] - y[2]);      //@ start
    int reds = 0;
    for (int[] road : order) {
      int a = find(group, road[0]), b = find(group, road[1]);
      if (a != b) {
        group[a] = b;
        tree.add(road);                              //@ start
        reds += road[3];                             //@ start
      } else if (road[3] == 1) {
        rest.add(road);
      }
    }
    if (tree.size() < n - 1 || reds > k) return -1;  //@ never

    while (reds < k) {
      List<List<int[]>> near = new ArrayList<>();
      for (int v = 0; v < n; v++) near.add(new ArrayList<>());
      for (int[] road : tree) {
        near.get(road[0]).add(road);
        near.get(road[1]).add(road);
      }

      int rise = Integer.MAX_VALUE;
      int[] now = null, old = null;
      for (int[] road : rest) {                      //@ ring
        int[] out = dearestBlue(near, road[0], road[1]);       //@ ring
        if (out != null && road[2] - out[2] < rise) {
          rise = road[2] - out[2];                   //@ better
          now = road;                                //@ better
          old = out;                                 //@ better
        }
      }
      if (now == null) return -1;                    //@ stuck

      tree.set(tree.indexOf(old), now);              //@ swap
      rest.remove(now);                              //@ swap
      reds++;                                        //@ swap
    }
    long total = 0;                                  //@ end
    for (int[] road : tree) total += road[2];        //@ end
    return total;                                    //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <numeric>
#include <vector>
using namespace std;

using Road = vector<int>;

int find(vector<int>& group, int v) {
  while (group[v] != v) v = group[v] = group[group[v]];
  return v;
}

// The place of the dearest blue road on the way, or -1
int dearestBlue(const vector<Road>& roads, const vector<vector<int>>& near, int a, int b) {
  vector<int> most(near.size(), -2), todo = {a};     //@ ring
  most[a] = -1;
  for (int i = 0; i < (int)todo.size(); i++) {       //@ ring
    int v = todo[i];
    for (int id : near[v]) {
      const Road& road = roads[id];
      int w = road[0] + road[1] - v, old = most[v];
      if (most[w] != -2) continue;
      bool dearer = road[3] == 0 && (old < 0 || road[2] > roads[old][2]);
      most[w] = dearer ? id : old;                   //@ ring
      todo.push_back(w);
    }
  }
  return most[b];                                    //@ ring
}

long long cheapestWithRed(int n, vector<Road> roads, int k) {
  sort(roads.begin(), roads.end(), [](const Road& x, const Road& y) {            //@ start
    return x[3] != y[3] ? x[3] < y[3] : x[2] < y[2];
  });
  vector<int> group(n), tree, rest;
  iota(group.begin(), group.end(), 0);
  int reds = 0;
  for (int id = 0; id < (int)roads.size(); id++) {
    int a = find(group, roads[id][0]), b = find(group, roads[id][1]);
    if (a != b) {
      group[a] = b;
      tree.push_back(id);                            //@ start
      reds += roads[id][3];                          //@ start
    } else if (roads[id][3] == 1) {
      rest.push_back(id);
    }
  }
  if ((int)tree.size() < n - 1 || reds > k) return -1;         //@ never

  while (reds < k) {
    vector<vector<int>> near(n);
    for (int id : tree) {
      near[roads[id][0]].push_back(id);
      near[roads[id][1]].push_back(id);
    }

    int rise = INT_MAX, now = -1, old = -1;
    for (int id : rest) {                            //@ ring
      int out = dearestBlue(roads, near, roads[id][0], roads[id][1]);  //@ ring
      if (out >= 0 && roads[id][2] - roads[out][2] < rise) {
        rise = roads[id][2] - roads[out][2];         //@ better
        now = id;                                    //@ better
        old = out;                                   //@ better
      }
    }
    if (now < 0) return -1;                          //@ stuck

    replace(tree.begin(), tree.end(), old, now);     //@ swap
    rest.erase(find(rest.begin(), rest.end(), now)); //@ swap
    reds++;                                          //@ swap
  }
  long long total = 0;                               //@ end
  for (int id : tree) total += roads[id][2];         //@ end
  return total;                                      //@ end
}
`,
      },
    },
    {
      id: 'extra-price',
      name: 'An extra price on red, found by halving',
      time: 'O(m log m + n log C)', space: 'O(n + m)', growth: false,
      cost: 'C is the highest cost. Sorting happens once, and at most 39,998 roads are left after it. Halving the range from −1,000,000 to 1,000,000 takes 21 rounds, and each goes once through these roads: fewer than a million steps in all.',
      idea: [
        'Put the same extra price on every red road and build the cheapest network with these new prices. With a high extra, red is avoided, and with a negative one, a discount, red is preferred. The number of red roads only falls when the extra rises. So halve the range until you find the highest extra that still gives at least `k` red roads, and at equal prices let red go first.',
        'Every network with `k` red roads pays the extra exactly `k` times. So take `k` times the extra off again, and the true price is there.',
        'What if the network found has more than `k` red roads? Then at this extra price some red and blue roads cost the same, and they can be swapped one by one without changing the total. One of these networks has exactly `k`, and its total is the same. So take the extra off `k` times, not once for each red road found.',
      ],
      right: [
        'Suppose the cheapest total with an extra `x` is reached by some network with `k` red roads. All others with `k` red roads have the same extra part, `k · x`. So it is also the cheapest among them in true prices.',
        'There always is such an `x`. At the extra found, red first gives at least `k`. One higher gives fewer than `k`, and since all prices are whole numbers, that is the same order as blue first at the extra found. Between these two cheapest networks one can go by swaps of equal price, each of which changes the number of red roads by at most one. So `k` is passed on the way.',
        'Roads that close a ring among cheaper ones of their own colour can be thrown away at the start. The same extra on all of them never changes their order.',
      ],
      use: 'Whenever exactly `k` of something must be chosen and each further one costs at least as much as the one before. With an extra price the counting disappears from the problem.',
      views: { town: { type: 'graph', label: 'offers, red ones with the extra price in them' } },
      *steps({ n, roads, k }) {
        const draw = (at, say, list, vars = {}, extra = 0) => ({ at, say, vars, town: { ...picture(n, roads, extra), paths: coloured(list) } })
        const only = (colour) => grow(n, roads.filter((x) => x[3] === colour).sort((x, y) => x[2] - y[2])), blue = only(0), red = only(1), both = [...red, ...blue], all = roads.length - both.length
        yield draw('split', `${red.length} red and ${blue.length} blue roads can matter. ${all ? `${all === 1 ? 'One other closes' : `${all} others close`} a ring with cheaper ones of the same colour.` : 'No road closes a ring with its own colour.'}`, both, { k })
        const plan = (extra) => grow(n, [...both].sort(cheap(extra)))
        if (plan(0).length < n - 1) { yield draw('apart', 'Both colours together do not connect all squares. The answer is -1.', both); return -1 }
        const least = n - 1 - blue.length
        if (k < least || k > red.length) { yield draw('possible', `Possible are ${least} to ${red.length} red roads, but not ${k}. The answer is -1.`, both); return -1 }
        let low = -Math.max(0, ...roads.map((x) => x[2])), high = -low
        yield draw('range', `From ${least} to ${red.length} red roads are possible, so ${k} can be done. The extra price lies between ${num(low)} and ${high}.`, both, { low, high })
        while (low < high) {
          const mid = low + Math.ceil((high - low) / 2), list = plan(mid), reds = count(list), enough = reds >= k
          yield draw(['plan', 'middle', enough ? 'enough' : 'fewer'], `${mid < 0 ? `Red gets ${-mid} off` : mid ? `Red costs ${mid} more` : 'No extra price'}: ${reds} red. ${enough ? `That is ${reds > k ? 'more than enough' : 'enough'}, so try a higher price.` : 'That is too few, so the price must be lower.'}`, list, { low, high, extra: mid, reds }, mid)
          if (enough) low = mid; else high = mid - 1
        }
        const list = plan(low), reds = count(list), total = cost(list) + reds * low, answer = total - low * k
        yield draw(['plan', 'end'], `The extra is ${num(low)}, and the network costs ${num(total)} with it. ${reds > k ? `It has ${reds} red roads, but one with ${k} costs just as much.` : `It has ${reds} red roads.`}`, list, { extra: low, reds, total }, low)
        yield draw('end', `Take the extra off ${k} ${k === 1 ? 'time' : 'times'}: ${num(total)} ${low < 0 ? '+' : '−'} ${k} · ${Math.abs(low)} = ${answer}.`, list, { answer }, low)
        return answer
      },
      code: {
        python: `
def cheapest_with_red(n, roads, k):
    def grow(order):  # the roads of the list that close no ring
        group, chosen = list(range(n)), []
        for road in order:
            a, b = road[0], road[1]
            while group[a] != a:
                group[a] = a = group[group[a]]
            while group[b] != b:
                group[b] = b = group[group[b]]
            if a != b:
                group[a] = b
                chosen.append(road)
        return chosen

    roads = sorted(roads, key=lambda x: x[2])
    blue = grow([road for road in roads if road[3] == 0])      #@ split
    red = grow([road for road in roads if road[3] == 1])       #@ split
    if len(grow(blue + red)) < n - 1:
        return -1                                    #@ apart
    if k < n - 1 - len(blue) or k > len(red):
        return -1                                    #@ possible

    def plan(extra):                                 #@ plan
        order, s = [], 0
        for road in red:  # red goes first at the same price
            while s < len(blue) and blue[s][2] < road[2] + extra:
                order.append(blue[s])
                s += 1
            order.append(road)
        chosen = grow(order + blue[s:])              #@ plan
        reds = sum(road[3] for road in chosen)       #@ plan
        return sum(road[2] for road in chosen) + reds * extra, reds    #@ plan

    high = max((road[2] for road in roads), default=0)         #@ range
    low = -high                                      #@ range
    while low < high:
        mid = low + (high - low + 1) // 2            #@ middle
        if plan(mid)[1] >= k:
            low = mid                                #@ enough
        else:
            high = mid - 1                           #@ fewer
    return plan(low)[0] - low * k                    #@ end
`,
        js: `
// The roads of the list that close no ring
function grow(n, order) {
  const group = Array.from({ length: n }, (_, v) => v), chosen = [];
  const find = (v) => {
    while (group[v] !== v) v = group[v] = group[group[v]];
    return v;
  };
  for (const road of order) {
    const a = find(road[0]), b = find(road[1]);
    if (a === b) continue;
    group[a] = b;
    chosen.push(road);
  }
  return chosen;
}

function cheapestWithRed(n, roads, k) {
  roads = [...roads].sort((x, y) => x[2] - y[2]);
  const blue = grow(n, roads.filter((road) => road[3] === 0)); //@ split
  const red = grow(n, roads.filter((road) => road[3] === 1));  //@ split
  if (grow(n, blue.concat(red)).length < n - 1) return -1;     //@ apart
  if (k < n - 1 - blue.length || k > red.length) return -1;    //@ possible

  function plan(extra) {                             //@ plan
    const order = [];
    let s = 0;
    for (const road of red) { // red goes first at the same price
      while (s < blue.length && blue[s][2] < road[2] + extra) order.push(blue[s++]);
      order.push(road);
    }
    while (s < blue.length) order.push(blue[s++]);
    let total = 0, reds = 0;
    for (const road of grow(n, order)) {             //@ plan
      total += road[2] + road[3] * extra;            //@ plan
      reds += road[3];                               //@ plan
    }
    return [total, reds];
  }

  let high = roads.length ? roads[roads.length - 1][2] : 0, low = -high;         //@ range
  while (low < high) {
    const mid = low + Math.ceil((high - low) / 2);   //@ middle
    if (plan(mid)[1] >= k) low = mid;                //@ enough
    else high = mid - 1;                             //@ fewer
  }
  return plan(low)[0] - low * k;                     //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int find(int[] group, int v) {
    while (group[v] != v) v = group[v] = group[group[v]];
    return v;
  }

  // The roads of the list that close no ring
  static List<int[]> grow(int n, List<int[]> order) {
    int[] group = new int[n];
    for (int v = 0; v < n; v++) group[v] = v;
    List<int[]> chosen = new ArrayList<>();
    for (int[] road : order) {
      int a = find(group, road[0]), b = find(group, road[1]);
      if (a == b) continue;
      group[a] = b;
      chosen.add(road);
    }
    return chosen;
  }

  static long[] plan(int n, List<int[]> blue, List<int[]> red, int extra) {      //@ plan
    List<int[]> order = new ArrayList<>();
    int s = 0;
    for (int[] road : red) {  // red goes first at the same price
      while (s < blue.size() && blue.get(s)[2] < road[2] + extra) order.add(blue.get(s++));
      order.add(road);
    }
    while (s < blue.size()) order.add(blue.get(s++));
    long total = 0, reds = 0;
    for (int[] road : grow(n, order)) {              //@ plan
      total += road[2] + road[3] * extra;            //@ plan
      reds += road[3];                               //@ plan
    }
    return new long[] {total, reds};
  }

  static long cheapestWithRed(int n, int[][] roads, int k) {
    int[][] sorted = roads.clone();
    Arrays.sort(sorted, (x, y) -> x[2] - y[2]);
    List<int[]> blue = new ArrayList<>(), red = new ArrayList<>();
    for (int[] road : sorted) (road[3] == 0 ? blue : red).add(road);
    blue = grow(n, blue);                            //@ split
    red = grow(n, red);                              //@ split
    List<int[]> both = new ArrayList<>(blue);
    both.addAll(red);
    if (grow(n, both).size() < n - 1) return -1;     //@ apart
    if (k < n - 1 - blue.size() || k > red.size()) return -1;  //@ possible

    int high = sorted.length > 0 ? sorted[sorted.length - 1][2] : 0, low = -high;          //@ range
    while (low < high) {
      int mid = low + (high - low + 1) / 2;          //@ middle
      if (plan(n, blue, red, mid)[1] >= k) low = mid;          //@ enough
      else high = mid - 1;                           //@ fewer
    }
    return plan(n, blue, red, low)[0] - (long) low * k;        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

using Road = vector<int>;

int find(vector<int>& group, int v) {
  while (group[v] != v) v = group[v] = group[group[v]];
  return v;
}

// The roads of the list that close no ring
vector<Road> grow(int n, const vector<Road>& order) {
  vector<int> group(n);
  iota(group.begin(), group.end(), 0);
  vector<Road> chosen;
  for (const Road& road : order) {
    int a = find(group, road[0]), b = find(group, road[1]);
    if (a == b) continue;
    group[a] = b;
    chosen.push_back(road);
  }
  return chosen;
}

using Roads = vector<vector<int>>;

pair<long long, int> plan(int n, const Roads& blue, const Roads& red, int extra) { //@ plan
  vector<Road> order;
  size_t s = 0;
  for (const Road& road : red) {  // red goes first at the same price
    while (s < blue.size() && blue[s][2] < road[2] + extra) order.push_back(blue[s++]);
    order.push_back(road);
  }
  while (s < blue.size()) order.push_back(blue[s++]);
  long long total = 0;
  int reds = 0;
  for (const Road& road : grow(n, order)) {          //@ plan
    total += road[2] + road[3] * extra;              //@ plan
    reds += road[3];                                 //@ plan
  }
  return {total, reds};
}

long long cheapestWithRed(int n, vector<Road> roads, int k) {
  sort(roads.begin(), roads.end(),
       [](const Road& x, const Road& y) { return x[2] < y[2]; });
  Roads blue, red;
  for (const Road& road : roads) (road[3] == 0 ? blue : red).push_back(road);
  blue = grow(n, blue);                              //@ split
  red = grow(n, red);                                //@ split
  vector<Road> both = blue;
  both.insert(both.end(), red.begin(), red.end());
  if ((int)grow(n, both).size() < n - 1) return -1;  //@ apart
  if (k < n - 1 - (int)blue.size() || k > (int)red.size()) return -1;  //@ possible

  int high = roads.empty() ? 0 : roads.back()[2], low = -high; //@ range
  while (low < high) {
    int mid = low + (high - low + 1) / 2;            //@ middle
    if (plan(n, blue, red, mid).second >= k) low = mid;        //@ enough
    else high = mid - 1;                             //@ fewer
  }
  return plan(n, blue, red, low).first - (long long)low * k;   //@ end
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Takes the k cheapest red roads first', js: `
function cheapestWithRed(n, roads, k) {
  const group = Array.from({ length: n }, (_, v) => v), find = (v) => { while (group[v] !== v) v = group[v] = group[group[v]]; return v; };
  let total = 0, reds = 0, built = 0;
  for (const [a, b, cost, red] of [...roads].sort((x, y) => y[3] - x[3] || x[2] - y[2])) {
    if ((red && reds === k) || find(a) === find(b)) continue;
    group[find(a)] = find(b);
    total += cost; reds += red; built++;
  }
  return built === n - 1 && reds === k ? total : -1;
}
` },
    { name: 'Waits for an extra price with exactly k red roads', js: changed({ after: 'if (reds !== k) return -1;' }) },
    { name: 'Takes the extra off once for each red road found', js: changed({ take: 'total - low * reds' }) },
    { name: 'Makes red dearer but never cheaper', js: changed({ low: '0' }) },
    { name: 'Lets blue go first at the same price', js: changed({ tie: '<' }) },
    { name: 'Forgets to ask whether k is possible', js: changed({ possible: 'false' }) },
  ],
  mistakes: [
    { title: 'Choosing the red roads first', text: 'The cheapest red roads may all lie in one corner of the town. Then blue has to do the dear parts. Both colours have to be chosen together.', wrong: 'Takes the k cheapest red roads first', shows: { n: 3, roads: [[0, 1, 1, 1], [0, 1, 2, 0], [1, 2, 3, 1], [1, 2, 20, 0]], k: 1 } },
    { title: 'Paying the extra back too often', text: 'The network found may have more red roads than `k`. Its total belongs to a network with `k` red ones as well, and that one paid the extra `k` times.', wrong: 'Takes the extra off once for each red road found', shows: { n: 3, roads: [[0, 1, 7, 1], [0, 1, 3, 0], [1, 2, 3, 0], [1, 2, 7, 1]], k: 1 } },
    { title: 'Giving up when the number jumps', text: 'Where several swaps have the same price, the number of red roads jumps, and no extra price gives exactly `k`. An answer exists all the same.', wrong: 'Waits for an extra price with exactly k red roads', shows: { n: 3, roads: [[2, 1, 4, 1], [0, 1, 4, 1], [0, 1, 2, 0], [1, 2, 2, 0]], k: 1 } },
    { title: 'Only ever making red dearer', text: 'If the cheapest network has fewer than `k` red roads, red must get a discount. The range has to begin below 0.', wrong: 'Makes red dearer but never cheaper', shows: { n: 2, roads: [[0, 1, 5, 1], [0, 1, 3, 0]], k: 1 } },
  ],
  questions: [
    { q: 'Why are whole numbers enough for the extra price?', a: 'The number of red roads changes only where a red and a blue road cost the same. All costs are whole, so the difference of two of them is whole as well. With fractions as costs you would have to halve between those differences.' },
    { q: 'Why may so many roads be dropped at the beginning?', a: 'If cheaper red roads already connect `a` and `b`, a dearer red one between them is never needed, whatever the extra price is. The same holds for blue. At most n − 1 roads of each colour remain, and each round gets shorter.' },
    { q: 'Would this also work for at most k red roads?', a: 'Yes, and it is less work. Build the cheapest network, red only where it is cheaper. If it has at most `k` red roads, you are done. If not, the best one has exactly `k`.' },
    { q: 'And with three colours and two numbers?', a: 'Then it breaks. With two extra prices there can be gaps: the best network with exactly these numbers need not be the cheapest for any pair of extra prices. For one colour the prices rise evenly, and that is what the method lives on.' },
  ],
  related: ['cheapest-network-that-connects-all', 'second-cheapest-network', 'most-even-network-that-connects-all', 'cheapest-way-with-few-stops'],
}
