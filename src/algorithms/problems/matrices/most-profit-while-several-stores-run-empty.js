const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const two = (v) => Math.round(v * 100) / 100 + 0
const list = (v) => (v.length < 2 ? v.join('') : `${v.slice(0, -1).join(', ')} and ${v.at(-1)}`)
const value = (row, plan) => plan.reduce((sum, x, j) => sum + x * row[j], 0)
// The point where n walls meet, null if there is no single one
function meet(walls, n) {
  const rows = walls.map((wall) => [...wall])
  for (let c = 0; c < n; c++) {
    let big = c
    for (let r = c; r < n; r++) if (Math.abs(rows[r][c]) > Math.abs(rows[big][c])) big = r
    if (Math.abs(rows[big][c]) < 1e-9) return null
    ;[rows[c], rows[big]] = [rows[big], rows[c]]
    for (let r = 0; r < n; r++) { const f = rows[r][c] / rows[c][c]; if (r !== c) for (let j = c; j <= n; j++) rows[r][j] -= f * rows[c][j] }
  }
  return rows.map((row, c) => row[n] / row[c])
}
const choices = (v, n) => (n ? v.flatMap((x, i) => choices(v.slice(i + 1), n - 1).map((rest) => [x, ...rest])) : [[]])
// All walls: first the stores, then one for each product, which cannot be made in a negative amount
const wallsOf = (needs, limits, n) => [...needs.map((row, i) => [...row, limits[i]]), ...range(0, n).map((i) => [...range(0, n).map((j) => (i === j ? -1 : 0)), 0])]
const inside = (walls, plan, n) => walls.every((wall) => value(wall, plan) < wall[n] + 1e-9)
// The plans at the corners, each with the walls that meet there
function corners({ stores, needs, profit }) {
  const n = profit.length, walls = wallsOf(needs, stores, n)
  return choices(range(0, walls.length), n).map((at) => { const plan = meet(at.map((k) => walls[k]), n); return { at, plan, fits: !!plan && inside(walls, plan, n) } })
}
const endless = ({ needs, profit }) => { const n = profit.length, walls = [...needs.map((row) => [...row, 0]), new Array(n + 1).fill(1), ...wallsOf([], [], n)]; return choices(walls, n).some((at) => { const plan = meet(at, n); return plan && inside(walls, plan, n) && value(profit, plan) > 1e-9 }) }
// The exchanges of the second way: before each of them the table, the column and the row
function exchanges({ stores, needs, profit }) {
  const m = stores.length, n = profit.length, table = [...needs.map((row, i) => [...row, stores[i]]), [...profit, 0]], side = range(n, n + m), top = range(0, n), out = []
  for (;;) {
    let c = -1, r = -1, least = 0
    for (let j = 0; j < n; j++) if (table[m][j] > 1e-9 && (c < 0 || top[j] < top[c])) c = j
    if (c >= 0) for (let i = 0; i < m; i++) { if (table[i][c] < 1e-9) continue; const size = table[i][n] / table[i][c]; if (r < 0 || size < least - 1e-9 || (size < least + 1e-9 && side[i] < side[r])) { r = i; least = size } }
    out.push({ table: table.map((row) => [...row]), side: [...side], top: [...top], c, r, least, plan: range(0, n).map((j) => (side.includes(j) ? table[side.indexOf(j)][n] : 0)) })
    if (c < 0 || r < 0) return out
    const pivot = table[r][c]
    for (let i = 0; i <= m; i++) { if (i === r) continue; const f = table[i][c] / pivot; for (let j = 0; j <= n; j++) table[i][j] -= f * table[r][j]; table[i][c] = -f }
    for (let j = 0; j <= n; j++) table[r][j] /= pivot
    table[r][c] = 1 / pivot
    ;[side[r], top[c]] = [top[c], side[r]]
  }
}
// The plans as a flat body, from above if there are more than two products: its corners, its edges and a way along them
const BODY = { type: 'plane', label: 'plans: product 0 across, 1 upwards' }
function body(input, way = [], tone = 'now', extra = null) {
  const n = input.profit.length, spot = (plan) => [two(plan[0]), two(plan[1] ?? 0)], points = [], add = (p) => { const i = points.findIndex((q) => q[0] === p[0] && q[1] === p[1]); return i < 0 ? points.push(p) - 1 : i }, good = corners(input).filter((c) => c.fits), lines = []
  for (const c of good) add(spot(c.plan))
  if (n === 2) for (const k of range(0, input.stores.length + 2)) { const on = [...new Set(good.filter((c) => c.at.includes(k)).map((c) => add(spot(c.plan))))]; if (on.length === 2 && !lines.some(([u, v]) => on.includes(u) && on.includes(v))) lines.push([on[0], on[1], 'kept']) }
  const steps = way.map((plan) => add(spot(plan)))
  for (const i of range(1, steps.length)) { const a = steps[i - 1], b = steps[i], old = lines.findIndex(([u, v]) => (u === a && v === b) || (u === b && v === a)); if (a === b) continue; if (old >= 0) lines[old] = [a, b, tone]; else lines.push([a, b, tone]) }
  const last = extra ? add(spot(extra)) : steps.at(-1), marks = extra ? 'bad' : tone
  return { points, lines, tone: { kept: range(0, points.length).filter((i) => i !== last), ...(last === undefined ? {} : { [marks]: [last] }) } }
}
const nameOf = (k, n) => (k < n ? `p${k}` : `s${k - n}`)
const thing = (k, n) => (k < n ? `the amount of product ${k}` : `the rest in store ${k - n}`)
const sheet = ({ table, side, top, c, r }, n, mark = true) => ({ rows: table.map((row, i) => row.map((v, j) => two(i === table.length - 1 && j === n ? 0 - v : v))), top: [...top.map((k) => nameOf(k, n)), 'now'], left: [...side.map((k) => nameOf(k, n)), 'profit'], tone: mark && c >= 0 ? { pair: range(0, table.length).filter((i) => i !== r).map((i) => [i, c]).concat(r < 0 ? [] : range(0, n + 1).filter((j) => j !== c).map((j) => [r, j])), now: r < 0 ? [] : [[r, c]] } : { good: [[table.length - 1, n]] } })

// A factory of this size, with needs from low to high, where a part of them is 0
function factory(r, n, { low = 0, high = 100, gaps = 0, empty = 0, least = 1 }) {
  return { stores: range(0, n).map(() => (r.chance(empty) ? 0 : r.int(100, 1000))), needs: range(0, n).map(() => range(0, n).map(() => (r.chance(gaps) ? 0 : r.int(low, high)))), profit: range(0, n).map(() => r.int(least, 100)) }
}
// Each product leaves over what the next one needs, and only the last one brings a profit
const ladder = (n) => ({ stores: range(0, n).map((i) => (i ? 0 : 1000)), needs: range(0, n).map((i) => range(0, n).map((j) => (i === j ? 2 + (i % 3) : i === j + 1 ? -3 : 0))), profit: range(0, n).map((j) => (j === n - 1 ? 100 : -(j % 4))) })

export default {
  rank: 24013,
  title: 'Most profit while several stores run empty',
  known: ['simplex algorithm'],
  also: ['simplex method', 'linear programming', 'linear program', 'Bland rule', 'optimization with inequalities'],
  level: 'very hard',
  sections: ['greedy', 'geometry'],
  parts: { matrices: 'tables-with-a-trick' },
  tags: ['matrix', 'maths', 'greedy', 'geometry'],
  topics: [],
  about: 'Several products share the same raw materials. Find out how much of each to make, so that the profit is as large as possible.',

  task: [
    'A factory has `stores[i]` kilograms of raw material `i`. One litre of product `j` takes `needs[i][j]` kilograms of it and brings `profit[j]` coins. If a need is negative, this much of the material is left over and goes back into the store.',
    'Any amount of each product may be made, also a part of a litre, but never less than nothing. Only the whole plan counts: in the end, no store may be below zero.',
    'Return the largest profit. A plan without any product brings 0. If the profit can grow without limit, return -1. An answer counts as right if it is off by at most 0.000001, or by at most one millionth of itself if it is larger than 1.',
  ],
  call: {
    name: 'mostProfit',
    takes: {
      stores: { type: 'int[]', label: 'Stores', min: 0, max: 1000, least: 1, upTo: 40, most: 4 },
      needs: { type: 'int[][]', label: 'Needs, a row for each store', min: -100, max: 100, least: 1, upTo: 40, most: 4 },
      profit: { type: 'int[]', label: 'Profit of each product', min: -100, max: 100, least: 1, upTo: 40, most: 3 },
    },
    gives: 'double',
    valid({ stores, needs, profit }) {
      if (needs.length !== stores.length) return 'There has to be one row of needs for each store.'
      if (needs.some((row) => row.length !== profit.length)) return 'Each row of needs has to have one number for each product.'
    },
  },
  examples: [
    { in: { stores: [36, 28, 34], needs: [[3, 0], [1, 2], [2, 2]], profit: [8, 9] }, out: 147, why: '6 litres of product 0 and 11 of product 1 bring 48 and 99. Then stores 1 and 2 are empty. Making as much as possible of product 1 first would only bring 126.' },
    { in: { stores: [11, 0], needs: [[2, 1], [-3, 4]], profit: [-1, 6] }, out: 14, why: 'Product 1 needs material 1, and store 1 is empty. Product 0 costs money, but it leaves this material over: 4 litres of it give 12 kilograms, enough for 3 litres of product 1. That brings 18 - 4 = 14.' },
    { in: { stores: [7, 5], needs: [[2, 1], [1, 3]], profit: [3, 4] }, out: 12, why: 'The best plan is 3.2 litres of product 0 and 0.6 litres of product 1, which is 9.6 + 2.4. With whole litres only, 10 would be the most.' },
    { in: { stores: [7, 9], needs: [[2, -3], [-1, 1]], profit: [5, -2] }, out: -1, why: '3 litres of product 0 and 2 of product 1 together take nothing from store 0, put 1 kilogram into store 1 and bring 15 - 4 = 11. That can be repeated for ever.' },
  ],
  limits: [
    { is: 'Up to 40 products and 40 stores', so: 'A best plan can be found at a corner, where as many limits are reached as there are products. The number of ways to choose 40 of 80 limits has 24 digits.' },
    { is: 'Stores from 0 to 1,000', so: 'A store can be empty from the start. So a plan can be at several limits at once, and a step can lead nowhere.' },
    { is: 'Needs and profits from -100 to 100', so: 'They are whole numbers, but the best amounts are usually not. Compare decimals with a small margin and not for being equal.' },
  ],
  hints: [
    'With two products, each plan is a point in a plane, and each store cuts off a part of it with a straight line. Where in the area that remains can the best point lie?',
    'At a corner. Begin at the corner where nothing is made, and go along an edge on which the profit grows. What ends this edge, and where do you stand then?',
    'At each corner, as many things are zero as there are products: amounts or rests of stores. Along an edge one of them grows until another one is zero, so the two change places. How does the table of needs look after that?',
  ],
  asks: {
    views: { body: BODY },
    *steps(input) {
      const { stores, needs, profit } = input, way = exchanges(input), last = way.at(-1), first = profit[1] > profit[0] ? 1 : 0, most = Math.min(...stores.flatMap((b, i) => (needs[i][first] > 0 ? [b / needs[i][first]] : []))), alone = profit.map((_, j) => (j === first ? most : 0))
      yield { say: `Each point is a plan: so many litres of product 0 across, so many of product 1 upwards. All plans that the ${stores.length} stores allow lie inside this line.`, body: body(input) }
      yield { say: `Product ${first} brings more for each litre. As much of it as possible, ${two(most)} litres, brings ${two(value(profit, alone))}. But that is not the best plan.`, body: body(input, [], 'now', alone) }
      yield { say: `The best plan is ${last.plan.map((x, j) => `${two(x)} litres of product ${j}`).join(' and ')}. It brings ${two(value(profit, last.plan))}.`, body: body(input, [last.plan], 'good') }
    },
  },
  hidden: [
    { name: 'One store and one product', in: { stores: [7], needs: [[2]], profit: [3] }, breaks: 'Whole litres only. The best amount is 3.5 litres.' },
    { name: 'Everything costs money', in: { stores: [10, 10], needs: [[1, 2], [3, 1]], profit: [-2, -100] }, breaks: 'Making something at any price. The best plan is to make nothing, and it brings 0.' },
    { name: 'Products that bring nothing', in: { stores: [8, 6], needs: [[0, 2], [0, 3]], profit: [0, 4] }, breaks: 'A product without limit that brings 0. It makes the amount endless, but not the profit.' },
    { name: 'No store sets a limit', in: { stores: [5, 9], needs: [[-1, 2], [0, 4]], profit: [3, 7] }, breaks: 'Expecting a limit for each product. Product 0 takes from no store at all.', catches: ['Stops at a product without a limit'] },
    { name: 'Endless only together', in: { stores: [3, 4, 6], needs: [[1, -2, 1], [-2, 3, 1], [-1, -1, 2]], profit: [2, 1, 5] }, breaks: 'Looking at each product alone. Two of them leave over what the other one needs, so together they can go on for ever.', catches: ['Stops at a product without a limit', 'Makes only one product'] },
    { name: 'Two stores empty at the same time', in: { stores: [12, 8, 20], needs: [[3, 1], [2, 1], [1, 4]], profit: [5, 4] }, breaks: 'Equal shares. After 4 litres of product 0 two stores are empty at once, and the next step has the length 0.', catches: ['Stops when a step brings nothing'] },
    { name: 'All stores empty from the start', in: { stores: [0, 0, 0], needs: [[1, -2, 1], [-1, 3, -1], [2, 1, -1]], profit: [3, 2, 1] }, breaks: 'Steps of length 0. Without a rule for ties they can lead round in a circle for ever.' },
    { name: 'A loss that pays', in: { stores: [20, 0, 3], needs: [[2, 1, 1], [-4, 1, 3], [0, 2, -1]], profit: [-3, 8, 2] }, breaks: 'Leaving out what costs money. Product 0 fills the store that the others need.', catches: ['Leaves out products that cost money', 'Forgets what comes back into a store'] },
    { name: 'Steps that lead round in a circle', in: { stores: [0, 0, 0, 0, 66], needs: [[0, 0, 4, 2, 0, 0, -29, -7, 0, 0, 37, 0], [-2, 4, 0, 0, -8, 0, 0, 0, 2, 0, 0, 3], [0, 0, 0, 1, 0, 0, -5, -1, 0, 3, 2, 0], [-8, 0, 0, 0, -19, 3, 0, 0, 2, 0, 0, 33], [0, 0, 0, 1, 0, 0, 0, 1, 2, 0, 2, 2]], profit: [-7, 0, 0, 11, -61, 0, -94, -9, 15, 0, -36, -27] }, breaks: 'Always taking the column with the largest gain. With these numbers the same corner comes back after six steps of length 0.', catches: ['Stops when a step brings nothing'] },
    { name: 'By chance, seven of each', size: 7, make: (r, n) => factory(r, Math.min(n, 40), {}), breaks: 'Greedy plans. With seven products that share seven stores, the best one alone is seldom a part of the best plan.', catches: ['Makes the product with the best profit first', 'Makes the product that brings most in the end first', 'Makes only one product'] },
    { name: 'Largest size, each needs everything', size: 40, make: 'random', breaks: 'Trying all corners. Their number has 24 digits.', catches: ['try-every-corner'] },
    { name: 'Largest size, many empty stores', size: 40, make: (r, n) => factory(r, Math.min(n, 40), { low: -100, gaps: 0.8, empty: 0.25, least: -100 }), breaks: 'Ties. A quarter of the stores are empty from the start, so many steps have the length 0.', catches: ['try-every-corner', 'Stops when a step brings nothing', 'Forgets what comes back into a store'] },
    { name: 'Largest size, one feeds the next', size: 40, make: (r, n) => ladder(Math.min(n, 40)), breaks: 'Judging a product by its own profit. Only the last one brings something, and it needs all the others.', catches: ['try-every-corner', 'Leaves out products that cost money', 'Forgets what comes back into a store'] },
    { name: 'Largest size, no limit', size: 40, make: (r, n) => { const k = Math.min(n, 40), one = factory(r, k, { low: 1, least: 1 }); for (const i of range(0, k)) { one.needs[i][0] = i % 2 ? 50 : -50; one.needs[i][k - 1] = i % 2 ? -60 : 40 } return one }, breaks: 'An endless mixture of two products among forty. It is seen only at the end of many steps.', catches: ['try-every-corner', 'Stops at a product without a limit', 'Makes only one product'] },
  ],
  random(r, n) {
    if (n) return factory(r, Math.min(n, 40), {})
    const wide = r.int(1, 3), high = r.int(1, 4), low = r.pick([0, 0, -3, -5])
    return { stores: range(0, high).map(() => (r.chance(0.2) ? 0 : r.int(1, 20))), needs: range(0, high).map(() => range(0, wide).map(() => r.int(low, 6))), profit: range(0, wide).map(() => r.int(r.pick([-4, 1]), 9)) }
  },
  worst(n) {
    const k = Math.min(n, 40)
    return { stores: range(0, k).map((i) => 900 + ((i * 37) % 100)), needs: range(0, k).map((i) => range(0, k).map((j) => ((i + j) % k < 12 ? 1 + ((i * 31 + j * 17) % 100) : 0))), profit: range(0, k).map((j) => 50 + ((j * 29) % 51)) }
  },

  approaches: [
    {
      id: 'try-every-corner',
      name: 'Look at every corner',
      time: 'O(c · n³)', space: 'O(n · (m + n))', growth: false,
      cost: 'Let n be the number of products, m the number of stores and c the number of ways to choose n of the m + n limits. Each choice means to solve n equations. With 5 products and 5 stores c is 252, with 10 and 10 it is 184,756, and with 40 and 40 it has 24 digits.',
      idea: [
        'Each store sets a limit, and no amount may be below zero. That makes m + n limits. Around the allowed plans they stand like the walls of a body, and the profit grows in one fixed direction. So the best plan can be found at a corner.',
        'At a corner, n walls meet. So choose n limits that are reached exactly, and solve these equations. If the point keeps all other limits, it is a corner, and its profit counts.',
        'Is there a limit for the profit at all? If not, some mixture brings money and takes nothing from any store. Then the same search finds it, with empty stores and with a single litre in total.',
      ],
      right: 'From each allowed plan you can move so that the profit does not fall until you stand at a wall, then along this wall to the next one, and so on to a corner. All corners are tried, so the best one is among them, unless a move goes on for ever. That case was asked first.',
      use: 'For up to five or six products. It is a good check for the quicker way, because it has no path that could go wrong.',
      views: { body: BODY },
      *steps(input) {
        const { stores, needs, profit } = input, n = profit.length, m = stores.length, walls = wallsOf(needs, stores, n)
        if (endless(input)) { yield { at: 'free', say: 'There is a mixture that brings money and takes nothing from any store. It can be made again and again, so there is no limit.', vars: {}, body: body(input) }; return -1 }
        yield { at: 'free', say: 'First question: is there a mixture that brings money and takes nothing from any store? No, so the profit has a limit.', vars: {}, body: body(input) }
        let best = 0
        for (const { at, plan, fits } of corners(input)) {
          const zero = at.filter((k) => k >= m).map((k) => `product ${k - m}`), full = at.filter((k) => k < m), who = [full.length ? `${full.length === 1 ? 'Store' : 'Stores'} ${list(full)} empty` : '', zero.length ? `${full.length ? 'nothing' : 'Nothing'} of ${list(zero)}` : ''].filter(Boolean).join(', ')
          if (!plan) { yield { at: 'corner', say: `${who}: there is no single plan like that.`, vars: {}, body: body(input) }; continue }
          const sum = two(value(profit, plan)), spot = `(${plan.map(two).join(', ')})`.replaceAll('-', '−')
          if (!fits) { const short = walls.findIndex((wall) => value(wall, plan) > wall[n] + 1e-9); yield { at: 'corner', say: `${who}: that is the plan ${spot}. But ${short < m ? `store ${short} does not have enough for it` : `product ${short - m} would be below zero`}.`, vars: {}, body: body(input, [], 'now', plan) }; continue }
          const more = value(profit, plan) > best + 1e-9
          best = Math.max(best, value(profit, plan))
          yield { at: ['corner', 'best'], say: `${who}: the plan ${spot} is allowed and brings ${sum}. ${more ? 'That is the best so far.' : `The best so far stays ${two(best)}.`}`, vars: {}, body: body(input, [plan], more ? 'good' : 'now') }
        }
        yield { at: 'done', say: `All corners are done. The best one brings ${two(best)}.`, vars: {}, body: body(input) }
        return best
      },
      code: {
        python: `
from itertools import combinations

def most_profit(stores, needs, profit):
    n = len(profit)

    def value(row, plan):
        return sum(v * x for v, x in zip(row, plan))

    def meet(walls):                     # the point where n walls meet, None if there is no single one
        rows = [wall[:] for wall in walls]
        for c in range(n):
            big = max(range(c, n), key=lambda r: abs(rows[r][c]))
            if abs(rows[big][c]) < 1e-9:
                return None
            rows[c], rows[big] = rows[big], rows[c]
            for r in range(n):
                if r != c:
                    f = rows[r][c] / rows[c][c]
                    rows[r] = [v - f * w for v, w in zip(rows[r], rows[c])]
        return [rows[c][n] / rows[c][c] for c in range(n)]

    def best_corner(walls):
        best = 0
        for chosen in combinations(walls, n):
            plan = meet(chosen)          #@ corner
            if plan and all(value(wall, plan) < wall[n] + 1e-9 for wall in walls):
                best = max(best, value(profit, plan))        #@ best
        return best

    # A wall [v0, v1, .., b] means v0 * x0 + v1 * x1 + .. <= b. No amount is below zero.
    zero = [[-(i == j) for j in range(n)] + [0] for i in range(n)]
    # Is there a plan that brings something and takes nothing from any store?
    free = [row + [0] for row in needs] + [[1] * (n + 1)] + zero                       #@ free
    if best_corner(free) > 1e-9:         #@ free
        return -1
    return best_corner([row + [b] for row, b in zip(needs, stores)] + zero)            #@ done
`,
        js: `
function mostProfit(stores, needs, profit) {
  const n = profit.length;
  const value = (row, plan) => plan.reduce((sum, x, j) => sum + x * row[j], 0);

  // The point where n walls meet, null if there is no single one.
  function meet(walls) {
    const rows = walls.map((wall) => [...wall]);
    for (let c = 0; c < n; c++) {
      let big = c;
      for (let r = c; r < n; r++) {
        if (Math.abs(rows[r][c]) > Math.abs(rows[big][c])) big = r;
      }
      if (Math.abs(rows[big][c]) < 1e-9) return null;
      [rows[c], rows[big]] = [rows[big], rows[c]];
      for (let r = 0; r < n; r++) {
        const f = rows[r][c] / rows[c][c];
        if (r !== c) for (let j = c; j <= n; j++) rows[r][j] -= f * rows[c][j];
      }
    }
    return rows.map((row, c) => row[n] / row[c]);
  }

  function bestCorner(walls) {
    let best = 0;
    (function choose(from, chosen) {
      if (chosen.length < n) {
        for (let k = from; k < walls.length; k++) choose(k + 1, [...chosen, walls[k]]);
        return;
      }
      const plan = meet(chosen);         //@ corner
      if (plan && walls.every((wall) => value(wall, plan) < wall[n] + 1e-9)) {
        best = Math.max(best, value(profit, plan));          //@ best
      }
    })(0, []);
    return best;
  }

  // A wall [v0, v1, .., b] means v0 * x0 + v1 * x1 + .. <= b. No amount is below zero.
  const zero = profit.map((_, i) => [...profit.map((_, j) => (i === j ? -1 : 0)), 0]);
  // Is there a plan that brings something and takes nothing from any store?
  const free = [...needs.map((row) => [...row, 0]), new Array(n + 1).fill(1), ...zero];        //@ free
  if (bestCorner(free) > 1e-9) return -1;                    //@ free
  return bestCorner([...needs.map((row, i) => [...row, stores[i]]), ...zero]);       //@ done
}
`,
        java: `
import java.util.*;

class Solution {
  static int n;
  static double[] gains;
  static double best;

  static double[] decimals(int[] row) {
    return Arrays.stream(row).asDoubleStream().toArray();
  }

  static double value(double[] row, double[] plan) {
    double sum = 0;
    for (int j = 0; j < n; j++) sum += row[j] * plan[j];
    return sum;
  }

  // The point where n walls meet, null if there is no single one.
  static double[] meet(List<double[]> walls) {
    double[][] rows = new double[n][];
    for (int r = 0; r < n; r++) rows[r] = walls.get(r).clone();
    for (int c = 0; c < n; c++) {
      int big = c;
      for (int r = c; r < n; r++) {
        if (Math.abs(rows[r][c]) > Math.abs(rows[big][c])) big = r;
      }
      if (Math.abs(rows[big][c]) < 1e-9) return null;
      double[] row = rows[big];
      rows[big] = rows[c];
      rows[c] = row;
      for (int r = 0; r < n; r++) {
        double f = rows[r][c] / row[c];
        if (r != c) for (int j = c; j <= n; j++) rows[r][j] -= f * row[j];
      }
    }
    double[] plan = new double[n];
    for (int c = 0; c < n; c++) plan[c] = rows[c][n] / rows[c][c];
    return plan;
  }

  static void choose(int from, List<double[]> chosen, List<double[]> walls) {
    if (chosen.size() < n) {
      for (int k = from; k < walls.size(); k++) {
        chosen.add(walls.get(k));
        choose(k + 1, chosen, walls);
        chosen.remove(chosen.size() - 1);
      }
      return;
    }
    double[] plan = meet(chosen);        //@ corner
    if (plan == null) return;
    for (double[] wall : walls) if (value(wall, plan) > wall[n] + 1e-9) return;
    best = Math.max(best, value(gains, plan));               //@ best
  }

  static double bestCorner(int[] stores, int[][] needs, boolean free) {
    // A wall [v0, v1, .., b] means v0 * x0 + v1 * x1 + .. <= b.
    List<double[]> walls = new ArrayList<>();
    for (int i = 0; i < needs.length; i++) {
      double[] wall = Arrays.copyOf(decimals(needs[i]), n + 1);
      wall[n] = free ? 0 : stores[i];
      walls.add(wall);
    }
    double[] one = new double[n + 1];
    Arrays.fill(one, 1);
    if (free) walls.add(one);
    for (int j = 0; j < n; j++) {
      walls.add(new double[n + 1]);
      walls.get(walls.size() - 1)[j] = -1;                   // no amount is below zero
    }
    best = 0;
    choose(0, new ArrayList<>(), walls);
    return best;
  }

  static double mostProfit(int[] stores, int[][] needs, int[] profit) {
    n = profit.length;
    gains = decimals(profit);
    // Is there a plan that brings something and takes nothing from any store?
    if (bestCorner(stores, needs, true) > 1e-9) return -1;   //@ free
    return bestCorner(stores, needs, false);                 //@ done
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <vector>
using namespace std;

using Row = vector<double>;

double value(const Row& row, const Row& plan) {
  double sum = 0;
  for (size_t j = 0; j < plan.size(); j++) sum += row[j] * plan[j];
  return sum;
}

// The point where n walls meet, empty if there is no single one.
Row meet(vector<Row> rows) {
  int n = rows.size();
  for (int c = 0; c < n; c++) {
    int big = c;
    for (int r = c; r < n; r++) if (fabs(rows[r][c]) > fabs(rows[big][c])) big = r;
    if (fabs(rows[big][c]) < 1e-9) return {};
    swap(rows[c], rows[big]);
    for (int r = 0; r < n; r++) {
      double f = rows[r][c] / rows[c][c];
      if (r != c) for (int j = c; j <= n; j++) rows[r][j] -= f * rows[c][j];
    }
  }
  Row plan(n);
  for (int c = 0; c < n; c++) plan[c] = rows[c][n] / rows[c][c];
  return plan;
}

void choose(size_t from, vector<Row>& chosen, const vector<Row>& walls, const Row& profit,
            double& best) {
  size_t n = profit.size();
  if (chosen.size() < n) {
    for (size_t k = from; k < walls.size(); k++) {
      chosen.push_back(walls[k]);
      choose(k + 1, chosen, walls, profit, best);
      chosen.pop_back();
    }
    return;
  }
  Row plan = meet(chosen);               //@ corner
  if (plan.empty()) return;
  for (const Row& wall : walls) if (value(wall, plan) > wall[n] + 1e-9) return;
  best = max(best, value(profit, plan)); //@ best
}

double mostProfit(const vector<int>& stores, const vector<vector<int>>& needs,
                  const vector<int>& profit) {
  int n = profit.size();
  auto bestCorner = [&](bool free) {
    // A wall [v0, v1, .., b] means v0 * x0 + v1 * x1 + .. <= b.
    vector<Row> walls, chosen;
    for (size_t i = 0; i < needs.size(); i++) {
      walls.push_back(Row(needs[i].begin(), needs[i].end()));
      walls.back().push_back(free ? 0 : stores[i]);
    }
    if (free) walls.push_back(Row(n + 1, 1));
    for (int j = 0; j < n; j++) {
      walls.push_back(Row(n + 1));
      walls.back()[j] = -1;              // no amount is below zero
    }
    double best = 0;
    choose(0, chosen, walls, Row(profit.begin(), profit.end()), best);
    return best;
  };
  // Is there a plan that brings something and takes nothing from any store?
  if (bestCorner(true) > 1e-9) return -1;                    //@ free
  return bestCorner(false);              //@ done
}
`,
      },
    },
    {
      id: 'walk-from-corner-to-corner',
      name: 'Walk from corner to corner',
      time: 'O(p · m · n)', space: 'O(m · n)', growth: false,
      cost: 'For n products and m stores, each of the p steps goes once through a table of m + 1 rows and n + 1 columns. In practice p is not much larger than m + n. There are made-up inputs with far more steps, but with 40 of each a few hundred are enough here.',
      idea: [
        'Begin with the plan that makes nothing. Now n things are zero, all the amounts. They are the columns of a table. Each row is something that is not zero, at first the rest of a store, and it says by how much this falls when one of the columns grows by 1. The last row says how much profit that brings.',
        'Choose a column that brings profit and let it grow. The row that reaches zero first ends the step: the smallest quotient of what is there now and what is used. Then the two change places, and the table is worked out anew, as if you solved an equation for another letter.',
        'If no column brings profit any more, this corner is the best one. If nothing in the column falls, the profit has no limit. Among equal choices always take the smallest number, otherwise steps of length 0 can go round in a circle.',
      ],
      right: 'The profit at every plan is the profit now plus the last row times the amounts in the columns. These amounts are never negative, so if nothing in the last row is above 0, no plan is better. Each step leads to a plan that is allowed and not worse. With the rule of the smallest number no corner comes back, and there are only finitely many.',
      use: 'For mixtures, diets, timetables and transport with any number of limits. Ready-made solvers do the same with much care for rounding. If only whole amounts are allowed, this gives a bound, but not the answer.',
      views: { body: BODY, table: { type: 'grid', label: 'p product, s rest of a store: how much it falls', look: 'table' } },
      *steps(input) {
        const { profit } = input, n = profit.length, all = exchanges(input), way = []
        for (const [k, now] of all.entries()) {
          const { table, side, top, c, r, least, plan } = now, sum = two(value(profit, plan)), spot = `(${plan.map(two).join(', ')})`
          way.push(plan)
          if (c < 0) { yield { at: [...(k ? ['swap'] : []), 'done'], say: `At ${spot} the last row has nothing above 0, so no step brings more. The largest profit is ${sum}.`, vars: {}, body: body(input, way, 'good'), table: sheet(now, n, false) }; return value(profit, plan) }
          const begin = k ? `At ${spot} the profit is ${sum}.` : 'Begin with nothing at all.', grow = `${thing(top[c], n)} grows: each ${top[c] < n ? 'litre' : 'kilogram'} brings ${two(table.at(-1)[c])}`
          if (r < 0) { yield { at: [...(k ? ['swap'] : []), 'enter', 'free'], say: `${begin} Now ${grow}, and nothing falls. So it can go on for ever, and there is no limit.`, vars: {}, body: body(input, way), table: sheet(now, n) }; return -1 }
          yield { at: [...(k ? ['swap'] : []), 'enter', 'leave'], say: `${begin} Now ${grow}. After ${two(least)} ${top[c] < n ? 'litre' : 'kilogram'}${two(least) === 1 ? '' : 's'}, ${thing(side[r], n)} is zero, so they change places.`, vars: {}, body: body(input, way), table: sheet(now, n) }
        }
      },
      code: {
        python: `
def most_profit(stores, needs, profit):
    m, n = len(stores), len(profit)
    table = [row + [b] for row, b in zip(needs, stores)] + [profit + [0]]
    # Number j is the amount of product j, number n + i is the rest in store i.
    side, top = list(range(n, n + m)), list(range(n))
    while True:
        gains = [j for j in range(n) if table[m][j] > 1e-9]  #@ enter
        if not gains:
            return 0 - table[m][n]       #@ done
        c = min(gains, key=lambda j: top[j])                 #@ enter
        r = -1
        for i in range(m):
            if table[i][c] > 1e-9:       # this amount shrinks
                size = table[i][n] / table[i][c]             #@ leave
                sooner = r < 0 or size < least - 1e-9        #@ leave
                if sooner or size < least + 1e-9 and side[i] < side[r]:
                    r, least = i, size   #@ leave
        if r < 0:
            return -1                    #@ free

        pivot = table[r][c]
        for i in range(m + 1):
            if i != r:
                f = table[i][c] / pivot
                table[i] = [v - f * w for v, w in zip(table[i], table[r])]             #@ swap
                table[i][c] = -f         #@ swap
        table[r] = [v / pivot for v in table[r]]             #@ swap
        table[r][c] = 1 / pivot          #@ swap
        side[r], top[c] = top[c], side[r]                    #@ swap
`,
        js: `
function mostProfit(stores, needs, profit) {
  const m = stores.length, n = profit.length;
  const table = [...needs.map((row, i) => [...row, stores[i]]), [...profit, 0]];
  // Number j is the amount of product j, number n + i is the rest in store i.
  const side = stores.map((_, i) => n + i), top = profit.map((_, j) => j);
  for (;;) {
    let c = -1, r = -1, least = 0;
    for (let j = 0; j < n; j++) {
      if (table[m][j] > 1e-9 && (c < 0 || top[j] < top[c])) c = j;                   //@ enter
    }
    if (c < 0) return 0 - table[m][n];   //@ done
    for (let i = 0; i < m; i++) {
      if (table[i][c] < 1e-9) continue;  // this amount does not shrink
      const size = table[i][n] / table[i][c];                //@ leave
      if (r < 0 || size < least - 1e-9 || (size < least + 1e-9 && side[i] < side[r])) {
        r = i;                           //@ leave
        least = size;                    //@ leave
      }
    }
    if (r < 0) return -1;                //@ free

    const pivot = table[r][c];
    for (let i = 0; i <= m; i++) {
      if (i === r) continue;
      const f = table[i][c] / pivot;
      for (let j = 0; j <= n; j++) table[i][j] -= f * table[r][j];                   //@ swap
      table[i][c] = -f;                  //@ swap
    }
    for (let j = 0; j <= n; j++) table[r][j] /= pivot;       //@ swap
    table[r][c] = 1 / pivot;             //@ swap
    [side[r], top[c]] = [top[c], side[r]];                   //@ swap
  }
}
`,
        java: `
class Solution {
  static double mostProfit(int[] stores, int[][] needs, int[] profit) {
    int m = stores.length, n = profit.length;
    double[][] table = new double[m + 1][n + 1];
    // Number j is the amount of product j, number n + i is the rest in store i.
    int[] side = new int[m], top = new int[n];
    for (int i = 0; i <= m; i++) {
      for (int j = 0; j < n; j++) table[i][j] = i < m ? needs[i][j] : profit[j];
      if (i == m) continue;
      table[i][n] = stores[i];
      side[i] = n + i;
    }
    for (int j = 0; j < n; j++) top[j] = j;
    while (true) {
      int c = -1, r = -1;
      double least = 0;
      for (int j = 0; j < n; j++) {
        if (table[m][j] > 1e-9 && (c < 0 || top[j] < top[c])) c = j;                 //@ enter
      }
      if (c < 0) return 0 - table[m][n]; //@ done
      for (int i = 0; i < m; i++) {
        if (table[i][c] < 1e-9) continue;                    // this amount does not shrink
        double size = table[i][n] / table[i][c];             //@ leave
        if (r < 0 || size < least - 1e-9 || size < least + 1e-9 && side[i] < side[r]) {
          r = i;                         //@ leave
          least = size;                  //@ leave
        }
      }
      if (r < 0) return -1;              //@ free

      double pivot = table[r][c];
      for (int i = 0; i <= m; i++) {
        if (i == r) continue;
        double f = table[i][c] / pivot;
        for (int j = 0; j <= n; j++) table[i][j] -= f * table[r][j];                 //@ swap
        table[i][c] = -f;                //@ swap
      }
      for (int j = 0; j <= n; j++) table[r][j] /= pivot;     //@ swap
      table[r][c] = 1 / pivot;           //@ swap
      int number = side[r];
      side[r] = top[c];                  //@ swap
      top[c] = number;                   //@ swap
    }
  }
}
`,
        cpp: `
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

double mostProfit(const vector<int>& stores, const vector<vector<int>>& needs,
                  const vector<int>& profit) {
  int m = stores.size(), n = profit.size();
  vector<vector<double>> table;
  for (int i = 0; i < m; i++) {
    table.push_back(vector<double>(needs[i].begin(), needs[i].end()));
    table[i].push_back(stores[i]);
  }
  table.push_back(vector<double>(profit.begin(), profit.end()));
  table[m].push_back(0);
  // Number j is the amount of product j, number n + i is the rest in store i.
  vector<int> side(m), top(n);
  iota(top.begin(), top.end(), 0);
  iota(side.begin(), side.end(), n);
  while (true) {
    int c = -1, r = -1;
    double least = 0;
    for (int j = 0; j < n; j++) {
      if (table[m][j] > 1e-9 && (c < 0 || top[j] < top[c])) c = j;                   //@ enter
    }
    if (c < 0) return 0 - table[m][n];   //@ done
    for (int i = 0; i < m; i++) {
      if (table[i][c] < 1e-9) continue;  // this amount does not shrink
      double size = table[i][n] / table[i][c];               //@ leave
      if (r < 0 || size < least - 1e-9 || (size < least + 1e-9 && side[i] < side[r])) {
        r = i;                           //@ leave
        least = size;                    //@ leave
      }
    }
    if (r < 0) return -1;                //@ free

    double pivot = table[r][c];
    for (int i = 0; i <= m; i++) {
      if (i == r) continue;
      double f = table[i][c] / pivot;
      for (int j = 0; j <= n; j++) table[i][j] -= f * table[r][j];                   //@ swap
      table[i][c] = -f;                  //@ swap
    }
    for (double& v : table[r]) v /= pivot;                   //@ swap
    table[r][c] = 1 / pivot;             //@ swap
    swap(side[r], top[c]);               //@ swap
  }
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Makes the product with the best profit first',
      js: `
function mostProfit(stores, needs, profit) {
  const rest = [...stores], left = new Set(profit.map((_, j) => j));
  const most = (j) => Math.min(...rest.map((b, i) => (needs[i][j] > 0 ? b / needs[i][j] : Infinity)));
  let sum = 0;
  while (left.size) {
    let best = -1;
    for (const j of left) if (profit[j] > 0 && (best < 0 || profit[j] > profit[best])) best = j;
    if (best < 0) break;
    const size = most(best);
    if (size === Infinity) return -1;
    sum += size * profit[best];
    rest.forEach((_, i) => { rest[i] = Math.max(0, rest[i] - size * needs[i][best]); });
    left.delete(best);
  }
  return sum;
}
`,
    },
    {
      name: 'Makes the product that brings most in the end first',
      js: `
function mostProfit(stores, needs, profit) {
  const rest = [...stores], left = new Set(profit.map((_, j) => j));
  const most = (j) => Math.min(...rest.map((b, i) => (needs[i][j] > 0 ? b / needs[i][j] : Infinity)));
  let sum = 0;
  while (left.size) {
    let best = -1;
    for (const j of left) if (profit[j] > 0 && (best < 0 || profit[j] * most(j) > profit[best] * most(best))) best = j;
    if (best < 0) break;
    const size = most(best);
    if (size === Infinity) return -1;
    sum += size * profit[best];
    rest.forEach((_, i) => { rest[i] = Math.max(0, rest[i] - size * needs[i][best]); });
    left.delete(best);
  }
  return sum;
}
`,
    },
    {
      name: 'Makes only one product',
      js: `
function mostProfit(stores, needs, profit) {
  let best = 0;
  for (let j = 0; j < profit.length; j++) {
    if (profit[j] <= 0) continue;
    const size = Math.min(...stores.map((b, i) => (needs[i][j] > 0 ? b / needs[i][j] : Infinity)));
    if (size === Infinity) return -1;
    best = Math.max(best, size * profit[j]);
  }
  return best;
}
`,
    },
    {
      name: 'Leaves out products that cost money',
      js: `
function mostProfit(stores, needs, profit) {
  const use = profit.flatMap((v, j) => (v > 0 ? [j] : []));
  needs = needs.map((row) => use.map((j) => row[j]));
  profit = use.map((j) => profit[j]);
  const m = stores.length, n = profit.length;
  const table = [...needs.map((row, i) => [...row, stores[i]]), [...profit, 0]];
  // Number j is the amount of product j, number n + i is the rest in store i.
  const side = stores.map((_, i) => n + i), top = profit.map((_, j) => j);
  for (;;) {
    let c = -1, r = -1, least = 0;
    for (let j = 0; j < n; j++) {
      if (table[m][j] > 1e-9 && (c < 0 || top[j] < top[c])) c = j;
    }
    if (c < 0) return 0 - table[m][n];
    for (let i = 0; i < m; i++) {
      if (table[i][c] < 1e-9) continue;  // this amount does not shrink
      const size = table[i][n] / table[i][c];
      if (r < 0 || size < least - 1e-9 || (size < least + 1e-9 && side[i] < side[r])) {
        r = i;
        least = size;
      }
    }
    if (r < 0) return -1;

    const pivot = table[r][c];
    for (let i = 0; i <= m; i++) {
      if (i === r) continue;
      const f = table[i][c] / pivot;
      for (let j = 0; j <= n; j++) table[i][j] -= f * table[r][j];
      table[i][c] = -f;
    }
    for (let j = 0; j <= n; j++) table[r][j] /= pivot;
    table[r][c] = 1 / pivot;
    [side[r], top[c]] = [top[c], side[r]];
  }
}
`,
    },
    {
      name: 'Forgets what comes back into a store',
      js: `
function mostProfit(stores, needs, profit) {
  const m = stores.length, n = profit.length;
  const table = [...needs.map((row, i) => [...row.map((v) => Math.max(0, v)), stores[i]]), [...profit, 0]];
  // Number j is the amount of product j, number n + i is the rest in store i.
  const side = stores.map((_, i) => n + i), top = profit.map((_, j) => j);
  for (;;) {
    let c = -1, r = -1, least = 0;
    for (let j = 0; j < n; j++) {
      if (table[m][j] > 1e-9 && (c < 0 || top[j] < top[c])) c = j;
    }
    if (c < 0) return 0 - table[m][n];
    for (let i = 0; i < m; i++) {
      if (table[i][c] < 1e-9) continue;  // this amount does not shrink
      const size = table[i][n] / table[i][c];
      if (r < 0 || size < least - 1e-9 || (size < least + 1e-9 && side[i] < side[r])) {
        r = i;
        least = size;
      }
    }
    if (r < 0) return -1;

    const pivot = table[r][c];
    for (let i = 0; i <= m; i++) {
      if (i === r) continue;
      const f = table[i][c] / pivot;
      for (let j = 0; j <= n; j++) table[i][j] -= f * table[r][j];
      table[i][c] = -f;
    }
    for (let j = 0; j <= n; j++) table[r][j] /= pivot;
    table[r][c] = 1 / pivot;
    [side[r], top[c]] = [top[c], side[r]];
  }
}
`,
    },
    {
      name: 'Stops when a step brings nothing',
      js: `
function mostProfit(stores, needs, profit) {
  const m = stores.length, n = profit.length;
  const table = [...needs.map((row, i) => [...row, stores[i]]), [...profit, 0]];
  // Number j is the amount of product j, number n + i is the rest in store i.
  const side = stores.map((_, i) => n + i), top = profit.map((_, j) => j);
  for (;;) {
    let c = -1, r = -1, least = 0;
    for (let j = 0; j < n; j++) {
      if (table[m][j] > 1e-9 && (c < 0 || top[j] < top[c])) c = j;
    }
    if (c < 0) return 0 - table[m][n];
    for (let i = 0; i < m; i++) {
      if (table[i][c] < 1e-9) continue;  // this amount does not shrink
      const size = table[i][n] / table[i][c];
      if (r < 0 || size < least - 1e-9 || (size < least + 1e-9 && side[i] < side[r])) {
        r = i;
        least = size;
      }
    }
    if (r < 0) return -1;

    if (least < 1e-9) return 0 - table[m][n];
    const pivot = table[r][c];
    for (let i = 0; i <= m; i++) {
      if (i === r) continue;
      const f = table[i][c] / pivot;
      for (let j = 0; j <= n; j++) table[i][j] -= f * table[r][j];
      table[i][c] = -f;
    }
    for (let j = 0; j <= n; j++) table[r][j] /= pivot;
    table[r][c] = 1 / pivot;
    [side[r], top[c]] = [top[c], side[r]];
  }
}
`,
    },
    {
      name: 'Stops at a product without a limit',
      js: `
function mostProfit(stores, needs, profit) {
  const m = stores.length, n = profit.length;
  const table = [...needs.map((row, i) => [...row, stores[i]]), [...profit, 0]];
  // Number j is the amount of product j, number n + i is the rest in store i.
  const side = stores.map((_, i) => n + i), top = profit.map((_, j) => j);
  for (;;) {
    let c = -1, r = -1, least = 0;
    for (let j = 0; j < n; j++) {
      if (table[m][j] > 1e-9 && (c < 0 || top[j] < top[c])) c = j;
    }
    if (c < 0) return 0 - table[m][n];
    for (let i = 0; i < m; i++) {
      if (table[i][c] < 1e-9) continue;  // this amount does not shrink
      const size = table[i][n] / table[i][c];
      if (r < 0 || size < least - 1e-9 || (size < least + 1e-9 && side[i] < side[r])) {
        r = i;
        least = size;
      }
    }
    if (r < 0) return 0 - table[m][n];

    const pivot = table[r][c];
    for (let i = 0; i <= m; i++) {
      if (i === r) continue;
      const f = table[i][c] / pivot;
      for (let j = 0; j <= n; j++) table[i][j] -= f * table[r][j];
      table[i][c] = -f;
    }
    for (let j = 0; j <= n; j++) table[r][j] /= pivot;
    table[r][c] = 1 / pivot;
    [side[r], top[c]] = [top[c], side[r]];
  }
}
`,
    },
  ],
  mistakes: [
    { title: 'The best product first', text: 'The product with the best profit can use up what several others need. Sorting by profit looks natural, but all products share the stores, so only the whole plan can be judged.', wrong: 'Makes the product with the best profit first', shows: { stores: [30, 24], needs: [[5, 2], [1, 4]], profit: [6, 5] } },
    { title: 'Products that cost money', text: 'A product with a loss looks useless. But if it leaves over a material that another one needs, the two together can bring a profit.', wrong: 'Leaves out products that cost money', shows: { stores: [9, 0], needs: [[1, 1], [-2, 3]], profit: [-1, 7] } },
    { title: 'No limit is an answer too', text: 'If nothing falls while a column grows, the step has no end. Then the profit has no limit, and the answer is -1, not the profit at the last corner.', wrong: 'Stops at a product without a limit', shows: { stores: [4, 6], needs: [[1, -1], [0, -2]], profit: [3, 1] } },
    { title: 'Steps of length 0', text: 'If two rows reach zero together, one of them stays in the table with the value 0, and the next step can have the length 0. Do not stop there, because a later step may bring more. But let a fixed rule decide at ties, or the steps can repeat for ever.', wrong: 'Stops when a step brings nothing', shows: { stores: [10, 0], needs: [[1, 1], [1, -1]], profit: [2, 1] } },
  ],
  questions: [
    { q: 'Why is a best plan always at a corner?', a: 'The profit is a sum with fixed factors. So along a straight line it grows all the time, falls all the time or stays the same. From any plan you can follow such a line without loss until a limit stops you, and then along that limit, until you are at a corner.' },
    { q: 'What do the numbers in the last row mean?', a: 'They tell how much the profit grows when this column grows by 1. In the column of a store that is empty, the number below 0 is its price: one more kilogram in that store would bring so much more profit.' },
    { q: 'Does it matter which column I choose?', a: 'For the result it does not, for the number of steps it does. The column with the largest gain often needs fewer steps, but it can go round in a circle at ties. Many programs take it, and change to the smallest number when the profit stands still.' },
    { q: 'What if making nothing is not allowed?', a: 'For example if at least 5 litres are ordered. Then the walk needs another beginning. Put in a helper product that fills every gap, make its amount as small as possible with the same steps, and start where it reaches zero.' },
    { q: 'How exact is the result?', a: 'Each exchange rounds a little. With 40 rows and whole numbers up to 1,000, the error stays far below a millionth here. For large tables one chooses the pivot with more care or computes with fractions.' },
  ],
  related: ['turn-off-all-the-lamps', 'multiply-two-tables', 'fill-a-bag-with-parts-of-items'],
}
