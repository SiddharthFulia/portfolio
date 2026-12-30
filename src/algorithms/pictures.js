// A small scene for each section, drawn by the same engine as the solutions
// (scene/layouts). The last state is the picture; pointing at a card plays the
// states before it. Sections and pictures have the same ids.
const plain = { index: false }
const upTo = (n, from = 0) => Array.from({ length: n - from }, (_, i) => i + from)

const BST = [8, 3, 12, 1, 6, 10, 14], NET = { nodes: ['A', 'B', 'C', 'D', 'E', 'F'], pos: [[0, 0.6], [1.3, 0], [1.3, 1.2], [2.9, 0], [2.9, 1.2], [4.2, 0.6]] }
const ROADS = [[0, 1, 4], [0, 2, 2], [1, 3, 5], [2, 1, 1], [2, 4, 8], [3, 4, 2], [3, 5, 6], [4, 5, 3]]
const PIPES = [[0, 1], [0, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5]]
const LINKS = [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5], [1, 2]]
const CLAN = { cells: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], kids: [[1, 2], [3, 4], [5, 6], [], [7], [], [], []] }
const PASCAL = [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]]
const SPIRAL = [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4], [1, 4], [2, 4], [2, 3], [2, 2], [2, 1], [2, 0], [1, 0], [1, 1], [1, 2], [1, 3]]
const spiral = (n) => ({ rows: [[1, 2, 3, 4, 5], [12, 13, 14, 15, 6], [11, 10, 9, 8, 7]], tone: { kept: SPIRAL.slice(0, n - 1), now: [SPIRAL[n - 1]] } })
const sieve = (by) => { const at = (n) => [Math.floor((n - 1) / 8), (n - 1) % 8], all = upTo(25, 1), out = (n) => n === 1 || by.some((p) => n > p && n % p === 0); return { rows: [0, 8, 16].map((a) => upTo(a + 9, a + 1)), tone: { gone: all.filter(out).map(at), now: by.map(at), ...(by.length > 1 && { good: all.filter((n) => !out(n)).map(at) }) } } }
const queens = (...cols) => ({ rows: upTo(4).map((r) => upTo(4).map((c) => (cols[r] === c ? 'Q' : ''))), tone: { good: cols.map((c, r) => [r, c]) } })
const bars = (cells, now, good = []) => ({ cells, tone: { good, now } })

export const PICTURES = {
  arrays: { type: 'row', bars: true, ...plain, states: [bars([3, 5, 2, 7, 4, 6, 1], [0]), bars([3, 5, 2, 7, 4, 6, 1], [1, 2]), bars([3, 5, 2, 7, 4, 6, 1], [2, 3, 4]), bars([3, 5, 2, 7, 4, 6, 1], [3, 4, 5])] },
  hashing: { type: 'map', states: [['a'], ['g'], ['e'], ['b']].map((now, i) => ({ pairs: [['a', 3], ['b', 1], ['c', 4], ['d', 2], ['e', 7], ['f', 5], ['g', 9], ['h', 6]], tone: { [i === 3 ? 'good' : 'now']: now } })) },
  'two-pointers': { type: 'row', ...plain, states: [[0, 6], [0, 5], [1, 5], [2, 4]].map(([a, b]) => ({ cells: [1, 3, 4, 6, 8, 9, 12], at: { left: a, right: b }, tone: { gone: [...upTo(a), ...upTo(7, b + 1)], now: [a, b] } })) },
  'sliding-window': { type: 'row', ...plain, states: [[0, 1], [0, 2], [1, 3], [2, 5]].map(([a, b]) => ({ cells: 'abcadeb', span: { window: [a, b] }, tone: { now: upTo(b + 1, a) } })) },
  strings: { type: 'grid', states: [0, 2, 4].map((k) => ({ rows: [[...'abacaba'], upTo(7).map((i) => 'aba'[i - k] ?? '')], tone: k === 2 ? { bad: [[0, 3], [1, 3]] } : { good: upTo(3).flatMap((i) => [[0, k + i], [1, k + i]]) } })) },
  'advanced-strings': { type: 'graph', directed: true, states: [[], [[0, 1]], [[0, 1], [1, 2]], [[0, 1], [1, 2], [2, 4]]].map((path) => ({ nodes: ['', 'a', 'ab', 'b', 'aba'], pos: [[0, 0.6], [1.4, 0], [2.8, 0], [1.4, 1.2], [4.2, 0.6]], edges: [[0, 1, 'a'], [0, 3, 'b'], [1, 2, 'b'], [2, 4, 'a'], [3, 2, 'a']], tone: { now: [path.at(-1)?.[1] ?? 0] }, paths: { now: path } })) },
  sorting: { type: 'row', bars: true, ...plain, states: [bars([5, 2, 7, 1, 4, 6, 3], [0, 1]), bars([2, 5, 1, 7, 4, 3, 6], [3, 5]), bars([1, 2, 5, 3, 4, 7, 6], [2, 3]), bars([1, 2, 3, 4, 5, 6, 7], [], upTo(7))] },
  'binary-search': { type: 'row', ...plain, states: [[0, 8, 4], [5, 8, 6], [5, 5, 5]].map(([a, b, mid], i) => ({ cells: [2, 4, 7, 9, 12, 15, 18, 21, 30], at: { mid }, tone: { gone: [...upTo(a), ...upTo(9, b + 1)], [i === 2 ? 'good' : 'now']: [mid] } })) },
  'linked-lists': { type: 'list', states: [[1, 2, 3, null], [null, 2, 3, null], [null, 0, 3, null], [null, 0, 1, 2]].map((next, i) => ({ cells: [4, 7, 2, 9], next, tone: { now: [i] } })) },
  'stacks-and-queues': { type: 'stack', states: [3, 4, 5, 6].map((n) => ({ cells: [3, 7, 5, 9, 2, 8].slice(0, n), tone: { now: [n - 1] } })) },
  heaps: { type: 'heap', states: [{ cells: [3, 4, 5, 9, 6, 8, 1], tone: { now: [6] } }, { cells: [3, 4, 1, 9, 6, 8, 5], tone: { now: [2] } }, { cells: [1, 4, 3, 9, 6, 8, 5], tone: { now: [0] } }] },
  'binary-trees': { type: 'tree', states: [[0], [1, 2], [3, 4, 5, 6]].map((now, i) => ({ cells: [5, 3, 8, 1, 4, 7, 9], tone: { kept: upTo([0, 1, 3][i]), now } })) },
  'search-trees': { type: 'tree', states: [[0], [0, 1], [0, 1, 4]].map((path) => ({ cells: BST, tone: { now: path } })) },
  'tree-techniques': { type: 'tree', states: [{ now: [7, 3] }, { now: [7, 4, 3] }, { now: [7, 4, 3, 1] }].map((tone) => ({ ...CLAN, tone })) },
  'graph-search': { type: 'graph', states: [[0], [1, 2], [3, 4], [5]].map((now, i) => ({ ...NET, edges: LINKS, tone: { kept: upTo([0, 1, 3, 5][i]), now } })) },
  'shortest-paths': { type: 'graph', states: [[], [[0, 2]], [[0, 2], [2, 1]], [[0, 2], [2, 1], [1, 3]], [[0, 2], [2, 1], [1, 3], [3, 4], [4, 5]]].map((path) => ({ ...NET, edges: ROADS, tone: { now: [0, ...path.map((e) => e[1])] }, paths: { now: path } })) },
  'advanced-graphs': { type: 'graph', directed: true, states: [[], [[0, 1], [1, 3], [3, 5]], [[0, 2], [2, 4], [4, 5]], [[0, 1], [1, 3], [3, 5], [0, 2], [2, 4], [4, 5]]].map((path) => ({ ...NET, nodes: ['s', 'a', 'b', 'c', 'd', 't'], edges: PIPES, tone: { now: [0, 5] }, paths: { now: path } })) },
  backtracking: { type: 'grid', look: 'board', states: [queens(0), queens(0, 2), queens(1), queens(1, 3), queens(1, 3, 0), queens(1, 3, 0, 2)] },
  'dp-sequences': { type: 'grid', states: [1, 3, 5, 7].map((n) => ({ left: ['number', 'best'], rows: [[2, 5, 3, 7, 4, 8, 6], upTo(7).map((i) => (i < n ? [1, 2, 2, 3, 3, 4, 4][i] : ''))], tone: { kept: upTo(n - 1).map((i) => [1, i]), now: [[1, n - 1]], ...(n === 7 && { now: [0, 2, 4, 5].flatMap((i) => [[0, i], [1, i]]) }) } })) },
  'dp-grids': { type: 'grid', states: [2, 4, 6, 9].map((n) => { const way = [[0, 0], [0, 1], [1, 1], [1, 2], [1, 3], [2, 3], [3, 3], [3, 4], [3, 5]].slice(0, n); return { rows: [[1, 1, 1, 1, 1, 1], [1, 2, 3, 4, 5, 6], [1, 3, 6, 10, 15, 21], [1, 4, 10, 20, 35, 56]], tone: { now: way } } }) },
  'dp-advanced': { type: 'tree', states: [[3, 4, 5, 6], [1, 2], [0]].map((now, i) => ({ cells: [9, 5, 4, 2, 3, 1, 3], tone: { kept: upTo(7, [7, 3, 1][i]), now } })) },
  greedy: { type: 'intervals', states: [[0], [0, 2], [0, 2, 4]].map((good, i) => ({ bars: [[1, 4, 'a'], [3, 6, 'b'], [5, 8, 'c'], [7, 11, 'd'], [9, 12, 'e']], row: [0, 1, 0, 1, 0], tone: { gone: [[1], [1, 3], [1, 3]][i], now: good } })) },
  games: { type: 'tree', states: [{ good: [4, 5], bad: [3, 6] }, { good: [1, 2, 4, 5], bad: [3, 6] }, { now: [0, 1, 3], bad: [] }].map((tone, i) => ({ cells: [i > 1 ? 'W' : '?', i ? 'L' : '?', i ? 'W' : '?', 'W', 'W', 'L', 'W'], tone: i < 2 ? { kept: i ? [1, 2] : [3, 4, 5, 6] } : { now: tone.now } })) },
  matrices: { type: 'grid', states: [3, 6, 10, 15].map(spiral) },
  numbers: { type: 'grid', states: [sieve([2]), sieve([2, 3])] },
  'number-theory': { type: 'grid', states: [[2, 1], [3, 1], [4, 2]].map(([r, c]) => ({ rows: PASCAL.slice(0, r + 1), tone: { now: [[r, c]], pair: [[r - 1, c - 1], [r - 1, c]] }, arrows: [[[r - 1, c - 1], [r, c]], [[r - 1, c], [r, c]]] })) },
  bits: { type: 'grid', states: [2, 5, 8].map((n) => { const a = [0, 1, 1, 0, 1, 0, 1, 1], b = [1, 1, 0, 0, 1, 1, 0, 1], both = a.map((x, i) => x & b[i]); return { left: ['a', 'b', 'and'], rows: [a, b, both.map((x, i) => (i < n ? x : ''))], tone: { now: upTo(n).filter((i) => both[i]).flatMap((i) => [[0, i], [1, i], [2, i]]) } } }) },
  'range-queries': { type: 'tree', states: [[], [4], [4, 2]].map((now) => ({ cells: [25, 9, 16, 4, 5, 9, 7], tone: { now, pair: now.length === 2 ? [5, 6] : [] } })) },
  'offline-methods': { type: 'row', ...plain, states: [[1], [1, 2], [1, 2, 3]].map((parts) => ({ cells: [4, 1, 6, 2, 8, 3, 7, 5, 9], span: Object.fromEntries(parts.map((n) => [`part ${n}`, [3 * n - 3, 3 * n - 1, n === 2 ? 'pair' : 'now']])) })) },
  geometry: { type: 'plane', states: [[0, 1], [0, 1, 2], [0, 1, 2, 3], [0, 1, 2, 3, 4]].map((on, i) => ({ points: [[0, 2], [3, 0], [8, 1], [9, 5], [3, 6], [4, 3], [6, 4]], ...(i < 3 ? { lines: on.slice(1).map((b, n) => [on[n], b, 'now']) } : { shape: on }), tone: { now: on } })) },
  design: { type: 'queue', states: ['bdacfe', 'abdcfe', 'fabdce'].map((x) => ({ cells: [...x], tone: { now: [0] } })) },
}
