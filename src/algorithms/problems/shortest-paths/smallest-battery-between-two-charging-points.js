const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const FIRST = [[0, 1, 4], [2, 1, 5], [2, 3, 4], [4, 2, 1], [1, 5, 2], [0, 6, 3], [3, 6, 9]]
const isFirst = (tracks) => String(tracks.map((x) => x.slice(0, 2))) === String(FIRST.map((x) => x.slice(0, 2)))
const spots = (tracks) => (isFirst(tracks) ? { pos: [[0, 1], [1.3, 0.8], [2.7, 0.8], [4, 1], [2.9, -0.3], [1.1, -0.3], [2, 2]] } : {})
const picture = (n, tracks, more = {}) => ({ nodes: range(0, n), edges: tracks, ...spots(tracks), ...more })
const MAP = { type: 'graph', label: 'stations and tracks, cranes are violet' }
const ANSWERS = { type: 'row', label: 'smallest tank for each question' }
const word = (x) => (x < Infinity ? x : '')
/** Distance of each station from its nearest crane, for the pictures */
function nearestWater(n, tracks, water) {
  const far = Array(n).fill(Infinity)
  for (const v of water) far[v] = 0
  for (let more = true; more;) { more = false; for (const [a, b, x] of tracks) { if (far[a] + x < far[b]) { far[b] = far[a] + x; more = true } if (far[b] + x < far[a]) { far[a] = far[b] + x; more = true } } }
  return far
}
/** From one point to all others on ways whose largest single step is as small as possible */
function gently(n, edges, start) {
  const need = Array(n).fill(Infinity), by = Array(n).fill(-1), done = Array(n).fill(false)
  need[start] = 0
  for (;;) {
    const a = range(0, n).filter((v) => !done[v] && need[v] < Infinity).sort((x, y) => need[x] - need[y] || x - y)[0]
    if (a === undefined) return { need, by }
    done[a] = true
    edges.forEach(([x, y, price], i) => { if (x !== a && y !== a) return; const b = x + y - a, most = Math.max(need[a], price); if (most < need[b]) { need[b] = most; by[b] = i } })
  }
}
const wayTo = (edges, by, start, goal) => { const way = [goal]; for (let v = goal; v !== start;) { const [a, b] = edges[by[v]]; v = a + b - v; way.unshift(v) } return way }
const pairs = (way) => way.slice(1).map((v, i) => [way[i], v])

// Each station has tracks to the two before it. Some of them have water, and the questions go from crane to crane
function railway(r, m, cranes, most, asked = m) {
  const n = Math.min(40000, (m + 3) >> 1), tracks = [...range(1, n).map((v) => [v - 1, v, r.int(1, most)]), ...range(2, n).map((v) => [v, v - 2, r.int(1, most)])]
  while (tracks.length < m) { const a = r.int(0, n - 2); tracks.push([a, a + 1, r.int(1, most)]) }
  const water = r.shuffle(range(0, n)).slice(0, Math.max(2, Math.min(n, cranes)))
  return { n, tracks: r.shuffle(tracks), water, questions: ask(r, water, asked) }
}
const ask = (r, water, many) => r.list(Math.max(1, many), () => [r.pick(water), r.pick(water)])
// One long line of stations
const line = (n, length) => range(1, n).map((v) => [v - 1, v, length(v)])

// The best solution with some lines changed, for the wrong answers
const changed = ({ price = 'far[a] + x + far[b]', order = 'price', far = 'true', none = '-1', out = 'tank' }) => `
function smallestTanks(n, tracks, water, questions) {
  const near = Array.from({ length: n }, () => []), far = Array(n).fill(Infinity), heap = [];
  for (const [a, b, x] of tracks) { near[a].push([b, x]); near[b].push([a, x]); }
  const add = (item) => { let i = heap.push(item) - 1; for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up]; heap[i] = item; };
  for (const v of water) { far[v] = 0; add([0, v]); }
  while (heap.length && ${far}) {
    const [d, a] = heap[0], last = heap.pop(), size = heap.length;
    if (size) {
      let i = 0;
      for (let kid; (kid = 2 * i + 1) < size; i = kid) { if (kid + 1 < size && heap[kid + 1][0] < heap[kid][0]) kid++; if (heap[kid][0] >= last[0]) break; heap[i] = heap[kid]; }
      heap[i] = last;
    }
    if (d > far[a]) continue;
    for (const [b, x] of near[a]) if (d + x < far[b]) { far[b] = d + x; add([d + x, b]); }
  }
  const parent = range(n), size = Array(n).fill(1), joined = Array(n).fill(Infinity);
  const root = (v) => { while (parent[v] !== v) v = parent[v]; return v; };
  const all = tracks.map(([a, b, x]) => { const price = ${price}; return [${order}, a, b, price]; }).sort((x, y) => x[0] - y[0]);
  for (let [, a, b, price] of all) {
    a = root(a); b = root(b);
    if (a === b) continue;
    if (size[a] < size[b]) [a, b] = [b, a];
    parent[b] = a; size[a] += size[b]; joined[b] = price;
  }
  return questions.map(([a, b]) => {
    const up = new Map();
    let tank = 0, most = 0;
    for (let v = a; ; v = parent[v]) { up.set(v, most); if (parent[v] === v) break; most = Math.max(most, joined[v]); }
    for (most = 0; !up.has(b); b = parent[b]) { if (parent[b] === b) return ${none}; most = Math.max(most, joined[b]); }
    tank = Math.max(most, up.get(b));
    return ${out};
  });
}
function range(n) { return Array.from({ length: n }, (_, i) => i); }
`
// One shortest way for each question, and then a look at it
const alongShortest = (look) => `
function smallestTanks(n, tracks, water, questions) {
  const near = Array.from({ length: n }, () => []), crane = Array(n).fill(false);
  tracks.forEach(([a, b, x]) => { near[a].push([b, x]); near[b].push([a, x]); });
  for (const v of water) crane[v] = true;
  return questions.map(([start, goal]) => {
    const far = Array(n).fill(Infinity), by = Array(n).fill(-1), waits = Array(n).fill(false), line = [start];
    far[start] = 0;
    for (const a of line) { waits[a] = false; for (const [b, x] of near[a]) if (far[a] + x < far[b]) { far[b] = far[a] + x; by[b] = a; if (!waits[b]) { waits[b] = true; line.push(b); } } }
    if (far[goal] === Infinity) return -1;
    ${look}
  });
}
`

export default {
  rank: 16031,
  title: 'Smallest tank for a steam engine',
  known: ['minimum bottleneck path', 'Voronoi regions in a graph', 'Kruskal reconstruction tree'],
  also: ['smallest battery between two charging points', 'minimum battery capacity between charging stations', 'bottleneck path with refuelling'],
  level: 'very hard',
  sections: ['tree-techniques', 'offline-methods'],
  parts: { 'shortest-paths': 'bottleneck-paths', 'tree-techniques': 'paths-between-nodes', 'offline-methods': 'offline-union-find' },
  tags: ['shortest path', 'heap', 'union-find', 'spanning tree'],
  topics: ['dijkstra-bellman', 'dsu', 'mst'],
  about: 'Old steam engines fill up with water at a few stations only. How large must the tank be to get from one of them to another?',

  task: [
    'A museum railway lends its old steam engines to other museums. There are `n` stations, numbered from 0. An entry `[a, b, length]` of `tracks` joins two different stations, and trains run on it both ways. Two stations may be joined by several tracks.',
    'An engine needs one litre of water for each unit of length. The stations in `water` have a water crane, and there the tank is always filled to the top. Nowhere else is there any water.',
    'For each entry `[a, b]` of `questions`, an engine with a full tank stands at station `a` and has to get to `b`. Both have a crane. The engine may take any way, also back and forth, and fill up as often as it likes. It may arrive with its very last drop.',
    'Return for each question the smallest tank, in litres, that is enough. If no tracks lead from `a` to `b`, the answer is -1.',
  ],
  call: {
    name: 'smallestTanks',
    takes: {
      n: { type: 'int', label: 'Stations', min: 1, max: 40000, most: 7 },
      tracks: { type: 'int[][]', label: 'Tracks (two stations, length)', min: 0, max: 1000000, least: 0, upTo: 80000, most: 8 },
      water: { type: 'int[]', label: 'Stations with a crane', min: 0, max: 39999, least: 1, upTo: 40000, most: 6 },
      questions: { type: 'int[][]', label: 'Questions (from, to)', min: 0, max: 39999, least: 1, upTo: 80000, most: 5 },
    },
    gives: 'long[]',
    valid({ n, tracks, water, questions }) {
      for (const track of tracks) {
        if (track.length !== 3) return 'Each track needs two stations and a length, such as [0, 2, 15].'
        if (track[0] >= n || track[1] >= n) return `There is no station ${Math.max(track[0], track[1])}. With ${n} stations the last one is ${n - 1}.`
        if (track[0] === track[1]) return `A track leads from station ${track[0]} to itself.`
        if (track[2] < 1) return 'A track is 1 to 1,000,000 long.'
      }
      const has = new Set(water)
      if (has.size < water.length) return 'A station stands twice in the list of cranes.'
      for (const v of water) if (v >= n) return `There is no station ${v}. With ${n} stations the last one is ${n - 1}.`
      for (const q of questions) {
        if (q.length !== 2) return 'Each question needs two stations, such as [0, 3].'
        for (const v of q) if (!has.has(v)) return `Station ${v} has no crane, so no question can begin or end there.`
      }
    },
  },
  examples: [
    { in: { n: 7, tracks: FIRST, water: [0, 3, 4, 5], questions: [[0, 3], [5, 0], [3, 4]] }, out: [8, 6, 5], why: 'The shortest way from 0 to 3 is 12 long, over station 6 and without water. With 8 litres it works by 5 and 4: 0, 1, 5 takes 6, then 5, 1, 2, 4 takes 8, and 4, 2, 3 takes 5.' },
    { in: { n: 5, tracks: [[0, 1, 3], [1, 0, 5], [1, 2, 4], [3, 4, 2]], water: [2, 0, 4], questions: [[2, 0], [0, 4], [2, 2]] }, out: [7, -1, 0], why: 'From 2 to 0 the shorter one of the two tracks is taken, 4 + 3. No tracks lead to station 4. And from 2 to 2 the engine need not move.' },
    { in: { n: 3, tracks: [[0, 1, 6], [1, 2, 6], [0, 2, 9]], water: [0, 1, 2], questions: [[0, 2], [1, 0]] }, out: [6, 6], why: 'Over station 1 the engine can fill up in between. Each part is 6 long, and the direct track is 9 long.' },
  ],
  limits: [
    { is: '1 to 40,000 stations and up to 80,000 tracks', so: 'A search over the whole map from every crane takes too long.' },
    { is: '1 to 80,000 questions', so: 'Each question may look at a few dozen stations at most, not at the map.' },
    { is: 'Lengths from 1 to 1,000,000', so: 'A tank can need 39,999,000,000 litres. That does not fit into 32 bits.' },
  ],
  hints: [
    'How much water can be in a tank of `S` litres at most when the engine stands at some station? And how much must be left there, so that it is not stuck for ever?',
    'If the tank is large enough, the engine can always go to the nearest crane and come back. So each track gets a price of its own: its length and the distances of both ends from their nearest crane. Which price on a way decides?',
    'Now only the largest price on the way counts. Join the stations track by track, the lowest price first. When do the two stations of a question come together for the first time?',
  ],
  asks: {
    views: { map: MAP },
    *steps({ n, tracks, water }) {
      const draw = (say, paths = {}, tone = {}) => ({ say, map: picture(n, tracks, { tone: { kept: water.filter((v) => !Object.values(tone).flat().includes(v)), ...tone }, paths }) })
      yield draw('The stations 0, 3, 4 and 5 have a water crane. An engine has to get from 0 to 3.', {}, { now: [0], good: [3] })
      yield draw('The shortest way is 0, 6, 3. There is no water on it, so the tank would need 3 + 9 = 12 litres.', { bad: [[0, 6], [6, 3]] }, { now: [0], good: [3] })
      yield draw('Another way leads past two cranes. First from 0 to 5, for 4 + 2 = 6 litres.', { now: [[0, 1], [1, 5]] }, { now: [0, 5] })
      yield draw('With a full tank back to 1 and on to 4, for 2 + 5 + 1 = 8 litres.', { now: [[5, 1], [1, 2], [2, 4]] }, { now: [5, 4] })
      yield draw('And from 4 to 3, for 1 + 4 = 5 litres. The largest part needs 8, so a tank for 8 litres is enough.', { good: [[4, 2], [2, 3]] }, { now: [4], good: [3] })
    },
  },
  hidden: [
    { name: 'A single station', in: { n: 1, tracks: [], water: [0], questions: [[0, 0]] }, breaks: 'Going wrong without any track. The engine is there already and needs no water.' },
    { name: 'No water in between', in: { n: 4, tracks: [[0, 1, 2], [1, 2, 3], [2, 3, 4]], water: [3, 0], questions: [[0, 3], [3, 0]] }, breaks: 'Looking only at the longest track. Between the two cranes the engine has to carry water for the whole way.', catches: ['Counts the longest track only', 'Counts only one end of a track'] },
    { name: 'The water lies off the way', in: { n: 5, tracks: [[0, 1, 5], [1, 2, 5], [1, 3, 1], [4, 3, 2]], water: [0, 2, 4], questions: [[0, 2], [2, 4]] }, breaks: 'Filling up only at cranes on the way itself. From station 1 a side line of length 3 leads to a crane.', catches: ['Fills up only on the shortest way'] },
    { name: 'The long way round is better', in: { n: 6, tracks: [[0, 1, 7], [1, 2, 7], [0, 3, 6], [3, 4, 6], [4, 5, 6], [5, 2, 6]], water: [0, 2, 3, 4, 5], questions: [[0, 2], [2, 3]] }, breaks: 'Taking the shortest way. It is 14 long without water, and the way round has a crane after every 6.', catches: ['Takes the length of the shortest way', 'Fills up only on the shortest way'] },
    { name: 'Two railways and a lost part', in: { n: 7, tracks: [[0, 1, 2], [3, 2, 4], [5, 6, 1], [6, 5, 3]], water: [1, 0, 2, 3], questions: [[0, 2], [3, 2], [1, 0]] }, breaks: 'Forgetting that the map may have several parts. The stations 4, 5 and 6 cannot get any water at all.', catches: ['Says 0 if there is no way'] },
    { name: 'Short tracks far from water', in: { n: 6, tracks: [[0, 1, 4], [1, 2, 1], [2, 3, 4], [0, 4, 5], [4, 5, 2], [5, 3, 2]], water: [0, 3, 4], questions: [[0, 3], [4, 3]] }, breaks: 'Joining the shortest tracks first. The track from 1 to 2 is the shortest one, but it lies far from any crane.', catches: ['Joins the tracks by their length'] },
    { name: 'Several tracks side by side', in: { n: 3, tracks: [[1, 0, 9], [0, 1, 3], [1, 2, 8], [2, 1, 4], [1, 0, 5]], water: [0, 2], questions: [[2, 0]] }, breaks: 'Keeping only the last track between two stations. The shorter ones are in the middle of the list.' },
    { name: 'Everything is equal', in: { n: 6, tracks: [[0, 1, 2], [1, 2, 2], [2, 3, 2], [3, 4, 2], [4, 5, 2], [5, 0, 2]], water: [0, 2, 4], questions: [[0, 4], [2, 4], [4, 4]] }, breaks: 'Losing the way among equal prices. On this ring every track has the same one.', catches: ['Counts the longest track only'] },
    { name: 'Middle size, by chance', size: 300, make: (r, m) => railway(r, m, m >> 3, 1000), breaks: 'Any rule that is a little wrong. With 150 stations, each of them fails somewhere.', catches: ['Fills up only on the shortest way', 'Counts only one end of a track', 'Joins the tracks by their length'] },
    { name: 'A long railway with three cranes', size: 8000, make: (r, n) => ({ n, tracks: [...line(n, () => 1000000), ...line(n, () => r.int(900000, 1000000))], water: [n >> 1, 0, n - 1], questions: [[0, n - 1], [n >> 1, 0], [n - 1, n >> 1], [0, 0]] }), breaks: 'Adding up in 32 bits. From one crane to the next there are 4,000 tracks, almost a million long each.', catches: ['Adds up in 32 bits', 'Counts the longest track only'] },
    { name: 'Largest size, by chance', size: 80000, make: (r, m) => railway(r, m, m >> 4, 1000000), breaks: 'Searching from each crane, or searching once for each question. There are 5,000 cranes and 80,000 questions.', catches: ['from-crane-to-crane', 'a-price-for-each-track', 'Counts only one end of a track', 'Joins the tracks by their length'] },
    { name: 'Largest size, only four cranes', size: 80000, make: (r, m) => railway(r, m, 4, 1000000), breaks: 'Searching the whole map for each of 80,000 questions. With so few cranes the tanks are very large, up to billions of litres.', catches: ['a-price-for-each-track', 'Adds up in 32 bits'] },
    { name: 'Largest size, water everywhere', size: 40000, make: (r, n) => ({ n, tracks: line(n, (v) => v), water: range(0, n), questions: range(0, 2 * n).map((i) => (i % 2 ? [n - 1 - (i >> 2), i >> 2] : [0, n - 1 - (i >> 1)])) }), want: ({ questions }) => questions.map(([a, b]) => (a === b ? 0 : Math.max(a, b))), breaks: 'Hanging the groups together without looking at their size. The tree becomes a chain of 40,000 stations, and each question climbs all of it.', catches: ['from-crane-to-crane', 'a-price-for-each-track'] },
    { name: 'Largest tank', size: 40000, make: (r, n) => ({ n, tracks: line(n, () => 1000000), water: [n - 1, 0], questions: [[0, n - 1], [n - 1, 0], [0, 0]] }), want: ({ n }) => [1000000 * (n - 1), 1000000 * (n - 1), 0], breaks: 'Too small a number for infinity, or a sum in 32 bits. The tank needs 39,999,000,000 litres.', catches: ['Adds up in 32 bits', 'Counts the longest track only'] },
    { name: 'Largest size, forty parts', size: 80000, make: (r, m) => parted(r, m), breaks: 'Searching once for each question, and forgetting -1. Most questions ask for a station in another part, and the search looks at all of its own part first.', catches: ['from-crane-to-crane', 'a-price-for-each-track', 'Says 0 if there is no way'] },
  ],
  random(r, n) {
    if (n) return railway(r, n, n >> 4, 1000000)
    const few = r.int(3, 6), two = range(0, few).flatMap((a) => range(0, few).flatMap((b) => (a === b ? [] : [[a, b]]))), water = r.shuffle(range(0, few)).slice(0, r.int(2, few))
    return { n: few, tracks: r.shuffle(two).slice(0, r.int(few - 1, 8)).map(([a, b]) => [a, b, r.int(1, 9)]), water, questions: ask(r, water, r.int(1, 4)) }
  },
  worst: (m) => { const n = Math.min(40000, (m >> 1) + 1), water = range(0, n).filter((v) => v % 8 === 0); return { n, tracks: [...line(n, (v) => 1 + (v * 7919) % 1000), ...line(n, (v) => 1 + (v * 104729) % 1000)], water, questions: range(0, m).map((i) => [water[(i * 31) % water.length], water[(i * 17 + 5) % water.length]]) } },

  approaches: [
    {
      id: 'from-crane-to-crane',
      name: 'Measure the hops from crane to crane',
      time: 'O(k · m log n + q · k²)', space: 'O(n + m + k²)',
      growth: false,
      cost: 'k is the number of cranes, m that of the tracks and q that of the questions. With 5,000 cranes that is 5,000 searches over 80,000 tracks, and then 25 million looks for each single question.',
      idea: [
        'Every journey is a row of hops from crane to crane. On a hop nothing is filled up, so it should be as short as possible. Search from each crane with Dijkstra’s algorithm and write all lengths into a table.',
        'For a question look for the row of hops whose **longest** hop is as short as possible. This is Dijkstra’s algorithm once more, on the cranes alone. Only the sum is replaced by the larger one of two numbers.',
      ],
      right: 'With a tank for the longest hop every hop of the row can be driven, as each begins with a full tank. With a smaller tank this row fails. And as the search goes through the cranes in the order of what they need, it finds the best of all rows.',
      use: 'When only a handful of stations have a crane. The table also tells where to fill up.',
      views: { map: MAP, table: { type: 'grid', look: 'table', label: 'shortest hop from crane to crane' }, answers: ANSWERS },
      *steps({ n, tracks, water, questions }) {
        const table = water.map(() => water.map(() => '')), answers = questions.map(() => '')
        const draw = (at, say, vars, more = {}, marks = {}, mark = []) => ({ at, say, vars, map: picture(n, tracks, { tone: { kept: water }, ...more }), table: { rows: table.map((x) => [...x]), top: water, left: water, tone: marks }, answers: { cells: [...answers], tone: { now: mark } } })
        for (const [i, c] of water.entries()) {
          const far = nearestWater(n, tracks, [c])
          water.forEach((v, j) => { table[i][j] = far[v] < Infinity ? far[v] : '-' })
          const others = water.filter((v) => v !== c && far[v] < Infinity)
          yield draw('hop', `Search from crane ${c}. ${others.length ? `The hops: ${others.slice(0, 5).map((v) => `${far[v]} to ${v}`).join(', ')}.` : 'No other crane can be reached.'}`, {}, { notes: far.map(word), tone: { now: [c], kept: water.filter((v) => v !== c) } }, { now: water.map((_, j) => [i, j]) })
        }
        const hops = water.flatMap((_, i) => water.flatMap((__, j) => (i < j && table[i][j] !== '-' ? [[i, j, table[i][j]]] : [])))
        for (const [q, [a, b]] of questions.entries()) {
          const i = water.indexOf(a), j = water.indexOf(b), { need, by } = gently(water.length, hops, i), found = need[j] < Infinity
          answers[q] = found ? need[j] : -1
          const way = found ? wayTo(hops, by, i, j) : []
          yield draw('best', `From ${a} to ${b}: ${!found ? 'no hops lead there, so -1.' : a === b ? 'already there, 0 litres.' : `the best row of hops is ${way.map((x) => water[x]).join(', ')} with ${pairs(way).map(([x, y]) => table[x][y]).join(', ')}. The tank needs ${need[j]}.`}`, { a, b }, { tone: { kept: water.filter((v) => v !== a && v !== b), now: [a], good: a === b ? [] : [b] } }, { good: pairs(way) }, [q])
        }
        yield draw('end', `${questions.length === 1 ? 'The only question has' : `All ${questions.length} questions have`} an answer.`, {}, {}, {}, [])
        return answers
      },
      code: {
        python: `
import heapq

def search(near, start):
    far = [float("inf")] * len(near)
    far[start] = 0
    heap = [(0, start)]
    while heap:
        length, a = heapq.heappop(heap)
        if length > far[a]:
            continue
        for b, more in near[a]:
            if length + more < far[b]:
                far[b] = length + more
                heapq.heappush(heap, (far[b], b))
    return far

def smallest_tanks(n, tracks, water, questions):
    near = [[] for _ in range(n)]
    for a, b, length in tracks:
        near[a].append((b, length))
        near[b].append((a, length))
    number, hops = {v: i for i, v in enumerate(water)}, []
    for v in water:
        far = search(near, v)                        #@ hop
        hops.append([far[x] for x in water])         #@ hop

    answers = []
    for start, goal in questions:
        need, done = [float("inf")] * len(water), [False] * len(water)
        need[number[start]] = 0
        for _ in water:
            a = -1
            for c in range(len(water)):
                if not done[c] and (a < 0 or need[c] < need[a]):
                    a = c
            done[a] = True
            for b, hop in enumerate(hops[a]):
                need[b] = min(need[b], max(need[a], hop))   #@ best
        tank = need[number[goal]]                    #@ best
        answers.append(tank if tank < float("inf") else -1)   #@ best
    return answers                                   #@ end
`,
        js: `
// A small heap of pairs, the shortest length on top
function add(heap, item) {
  let i = heap.push(item) - 1;
  for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
  heap[i] = item;
}
function takeShortest(heap) {
  const top = heap[0], last = heap.pop(), size = heap.length;
  if (!size) return top;
  let i = 0;
  for (let kid; (kid = 2 * i + 1) < size; i = kid) {
    if (kid + 1 < size && heap[kid + 1][0] < heap[kid][0]) kid++;
    if (heap[kid][0] >= last[0]) break;
    heap[i] = heap[kid];
  }
  heap[i] = last;
  return top;
}

function search(near, start) {
  const far = near.map(() => Infinity), heap = [[0, start]];
  far[start] = 0;
  while (heap.length) {
    const [length, a] = takeShortest(heap);
    if (length > far[a]) continue;
    for (const [b, more] of near[a]) {
      if (length + more >= far[b]) continue;
      far[b] = length + more;
      add(heap, [far[b], b]);
    }
  }
  return far;
}

function smallestTanks(n, tracks, water, questions) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, length] of tracks) {
    near[a].push([b, length]);
    near[b].push([a, length]);
  }
  const number = new Map(water.map((v, i) => [v, i])), hops = [];
  for (const v of water) {
    const far = search(near, v);                     //@ hop
    hops.push(water.map((x) => far[x]));             //@ hop
  }

  return questions.map(([start, goal]) => {
    const need = water.map(() => Infinity), done = water.map(() => false);
    need[number.get(start)] = 0;
    for (let round = 0; round < water.length; round++) {
      let a = -1;
      for (let c = 0; c < water.length; c++) {
        if (!done[c] && (a < 0 || need[c] < need[a])) a = c;
      }
      done[a] = true;
      for (let b = 0; b < water.length; b++) {
        need[b] = Math.min(need[b], Math.max(need[a], hops[a][b]));   //@ best
      }
    }
    const tank = need[number.get(goal)];             //@ best
    return tank < Infinity ? tank : -1;              //@ best
  });                                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long FAR = Long.MAX_VALUE / 4;

  static long[] search(List<List<int[]>> near, int start) {
    long[] far = new long[near.size()];
    Arrays.fill(far, FAR);
    far[start] = 0;
    PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
    heap.add(new long[] {0, start});
    while (!heap.isEmpty()) {
      long[] top = heap.poll();
      int a = (int) top[1];
      if (top[0] > far[a]) continue;
      for (int[] track : near.get(a)) {
        if (top[0] + track[1] >= far[track[0]]) continue;
        far[track[0]] = top[0] + track[1];
        heap.add(new long[] {far[track[0]], track[0]});
      }
    }
    return far;
  }

  static long[] smallestTanks(int n, int[][] tracks, int[] water, int[][] questions) {
    List<List<int[]>> near = new ArrayList<>();
    for (int v = 0; v < n; v++) near.add(new ArrayList<>());
    for (int[] track : tracks) {
      near.get(track[0]).add(new int[] {track[1], track[2]});
      near.get(track[1]).add(new int[] {track[0], track[2]});
    }
    int k = water.length;
    int[] number = new int[n];
    long[][] hops = new long[k][];
    for (int i = 0; i < k; i++) {
      number[water[i]] = i;
      long[] far = search(near, water[i]);           //@ hop
      hops[i] = new long[k];                         //@ hop
      for (int j = 0; j < k; j++) hops[i][j] = far[water[j]];   //@ hop
    }

    long[] answers = new long[questions.length];
    for (int q = 0; q < questions.length; q++) {
      long[] need = new long[k];
      boolean[] done = new boolean[k];
      Arrays.fill(need, FAR);
      need[number[questions[q][0]]] = 0;
      for (int round = 0; round < k; round++) {
        int a = -1;
        for (int c = 0; c < k; c++) if (!done[c] && (a < 0 || need[c] < need[a])) a = c;
        done[a] = true;
        for (int b = 0; b < k; b++) {
          need[b] = Math.min(need[b], Math.max(need[a], hops[a][b]));   //@ best
        }
      }
      long tank = need[number[questions[q][1]]];     //@ best
      answers[q] = tank < FAR ? tank : -1;           //@ best
    }
    return answers;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

const long long FAR = LLONG_MAX / 4;
using Near = vector<vector<pair<int, int>>>;

vector<long long> search(const Near& near, int start) {
  vector<long long> far(near.size(), FAR);
  far[start] = 0;
  using Entry = pair<long long, int>;
  priority_queue<Entry, vector<Entry>, greater<Entry>> heap;
  heap.push({0, start});
  while (!heap.empty()) {
    auto [length, a] = heap.top();
    heap.pop();
    if (length > far[a]) continue;
    for (auto [b, more] : near[a]) {
      if (length + more >= far[b]) continue;
      far[b] = length + more;
      heap.push({far[b], b});
    }
  }
  return far;
}

vector<long long> smallestTanks(int n, const vector<vector<int>>& tracks,
                                const vector<int>& water,
                                const vector<vector<int>>& questions) {
  Near near(n);
  for (const auto& track : tracks) {
    near[track[0]].push_back({track[1], track[2]});
    near[track[1]].push_back({track[0], track[2]});
  }
  int k = water.size();
  vector<int> number(n);
  vector<vector<long long>> hops(k);
  for (int i = 0; i < k; i++) {
    number[water[i]] = i;
    vector<long long> far = search(near, water[i]);   //@ hop
    for (int v : water) hops[i].push_back(far[v]);   //@ hop
  }

  vector<long long> answers;
  for (const auto& question : questions) {
    vector<long long> need(k, FAR);
    vector<char> done(k, 0);
    need[number[question[0]]] = 0;
    for (int round = 0; round < k; round++) {
      int a = -1;
      for (int c = 0; c < k; c++) if (!done[c] && (a < 0 || need[c] < need[a])) a = c;
      done[a] = 1;
      for (int b = 0; b < k; b++) {
        need[b] = min(need[b], max(need[a], hops[a][b]));   //@ best
      }
    }
    long long tank = need[number[question[1]]];      //@ best
    answers.push_back(tank < FAR ? tank : -1);       //@ best
  }
  return answers;                                    //@ end
}
`,
      },
    },
    {
      id: 'a-price-for-each-track',
      name: 'Give each track a price, search once per question',
      time: 'O(q · m log n)', space: 'O(n + m)',
      growth: false,
      cost: 'The cranes no longer matter for the time: one search finds the nearest one for all stations. But each of the q questions still walks through the map with its m tracks.',
      idea: [
        'Let `far[v]` be the distance from station `v` to its nearest crane. One search finds it for all stations, if it begins at all cranes at the same time.',
        'With a tank of `S` litres there can be at most `S - far[u]` left at station `u`. After the track from `u` to `v` at least `far[v]` must be left, or the engine never sees water again. So the track needs a tank of `far[u] + length + far[v]`. Call this its **price**.',
        'Now forget the water. For each question look for the way whose largest price is as small as possible. This is Dijkstra’s algorithm with the larger one of two numbers in place of the sum.',
      ],
      right: [
        'No tank can be smaller: the engine drives over each track of its way, and each needs its price.',
        'And the largest price is enough. Whenever the engine comes to a station `v` of the way, it still has `far[v]` litres or more. So it can go to the nearest crane, fill up, and come back to `v` with `S - far[v]` litres. That is enough for the next track, and so on until the goal.',
      ],
      use: 'For a few questions, or when the map changes between them.',
      views: { map: MAP, answers: ANSWERS },
      *steps({ n, tracks, water, questions }) {
        const far = nearestWater(n, tracks, water), answers = questions.map(() => ''), priced = tracks.map(([a, b, x]) => [a, b, far[a] < Infinity ? far[a] + x + far[b] : '-'])
        const draw = (at, say, vars, edges, more = {}, mark = []) => ({ at, say, vars, map: picture(n, edges, { tone: { kept: water }, ...more }), answers: { cells: [...answers], tone: { now: mark } } })
        yield draw('nearest', 'Search from all cranes at once. Beside each station stands how far it is from its nearest crane.', {}, tracks, { notes: far.map(word) })
        yield* priceStep(draw, tracks, priced, far)
        for (const [q, [a, b]] of questions.entries()) {
          const edges = priced.filter((x) => x[2] !== '-'), { need, by } = gently(n, edges, a), found = need[b] < Infinity, way = found ? wayTo(edges, by, a, b) : []
          answers[q] = found ? need[b] : -1
          yield draw('best', `From ${a} to ${b}: ${!found ? 'no tracks lead there, so -1.' : a === b ? 'already there, 0 litres.' : `the way ${way.join(', ')} is best. Its largest price is ${need[b]}.`}`, { a, b }, priced, { tone: { kept: water.filter((v) => v !== a && v !== b), now: [a], good: a === b ? [] : [b] }, paths: { good: pairs(way) } }, [q])
        }
        yield draw('end', `${questions.length === 1 ? 'The only question has' : `All ${questions.length} questions have`} an answer.`, {}, priced)
        return answers
      },
      code: {
        python: `
import heapq

def smallest_tanks(n, tracks, water, questions):
    near = [[] for _ in range(n)]
    for a, b, length in tracks:
        near[a].append((b, length))
        near[b].append((a, length))
    far, heap = [float("inf")] * n, [(0, v) for v in water]   #@ nearest
    for v in water:
        far[v] = 0                                   #@ nearest
    while heap:
        length, a = heapq.heappop(heap)
        if length > far[a]:
            continue
        for b, more in near[a]:
            if length + more < far[b]:
                far[b] = length + more               #@ nearest
                heapq.heappush(heap, (far[b], b))

    answers = []
    for start, goal in questions:
        need, heap = [float("inf")] * n, [(0, start)]
        need[start] = 0
        while heap:
            tank, a = heapq.heappop(heap)
            if a == goal:
                break
            if tank > need[a]:
                continue
            for b, length in near[a]:
                price = far[a] + length + far[b]     #@ price
                if max(tank, price) < need[b]:       #@ best
                    need[b] = max(tank, price)       #@ best
                    heapq.heappush(heap, (need[b], b))
        found = need[goal] < float("inf")
        answers.append(need[goal] if found else -1)   #@ best
    return answers                                   #@ end
`,
        js: `
// A small heap of pairs, the lowest number on top
function add(heap, item) {
  let i = heap.push(item) - 1;
  for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
  heap[i] = item;
}
function takeLowest(heap) {
  const top = heap[0], last = heap.pop(), size = heap.length;
  if (!size) return top;
  let i = 0;
  for (let kid; (kid = 2 * i + 1) < size; i = kid) {
    if (kid + 1 < size && heap[kid + 1][0] < heap[kid][0]) kid++;
    if (heap[kid][0] >= last[0]) break;
    heap[i] = heap[kid];
  }
  heap[i] = last;
  return top;
}

function smallestTanks(n, tracks, water, questions) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, length] of tracks) {
    near[a].push([b, length]);
    near[b].push([a, length]);
  }
  const far = Array(n).fill(Infinity), first = water.map((v) => [0, v]);   //@ nearest
  for (const v of water) far[v] = 0;                 //@ nearest
  while (first.length) {
    const [length, a] = takeLowest(first);
    if (length > far[a]) continue;
    for (const [b, more] of near[a]) {
      if (length + more >= far[b]) continue;
      far[b] = length + more;                        //@ nearest
      add(first, [far[b], b]);
    }
  }

  return questions.map(([start, goal]) => {
    const need = Array(n).fill(Infinity), heap = [[0, start]];
    need[start] = 0;
    while (heap.length) {
      const [tank, a] = takeLowest(heap);
      if (a === goal) break;
      if (tank > need[a]) continue;
      for (const [b, length] of near[a]) {
        const price = far[a] + length + far[b];      //@ price
        if (Math.max(tank, price) >= need[b]) continue;   //@ best
        need[b] = Math.max(tank, price);             //@ best
        add(heap, [need[b], b]);
      }
    }
    return need[goal] < Infinity ? need[goal] : -1;   //@ best
  });                                                //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long FAR = Long.MAX_VALUE / 4;

  static PriorityQueue<long[]> newHeap() {
    return new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
  }

  static long[] smallestTanks(int n, int[][] tracks, int[] water, int[][] questions) {
    List<List<int[]>> near = new ArrayList<>();
    for (int v = 0; v < n; v++) near.add(new ArrayList<>());
    for (int[] track : tracks) {
      near.get(track[0]).add(new int[] {track[1], track[2]});
      near.get(track[1]).add(new int[] {track[0], track[2]});
    }
    long[] far = new long[n], answers = new long[questions.length];
    PriorityQueue<long[]> first = newHeap();
    Arrays.fill(far, FAR);                           //@ nearest
    for (int v : water) {
      far[v] = 0;                                    //@ nearest
      first.add(new long[] {0, v});                  //@ nearest
    }
    while (!first.isEmpty()) {
      long[] top = first.poll();
      int a = (int) top[1];
      if (top[0] > far[a]) continue;
      for (int[] track : near.get(a)) {
        int b = track[0];
        if (top[0] + track[1] >= far[b]) continue;
        far[b] = top[0] + track[1];                  //@ nearest
        first.add(new long[] {far[b], b});
      }
    }

    for (int q = 0; q < questions.length; q++) {
      int goal = questions[q][1];
      long[] need = new long[n];
      Arrays.fill(need, FAR);
      need[questions[q][0]] = 0;
      PriorityQueue<long[]> heap = newHeap();
      heap.add(new long[] {0, questions[q][0]});
      while (!heap.isEmpty()) {
        long[] top = heap.poll();
        int a = (int) top[1];
        if (a == goal) break;
        if (top[0] > need[a]) continue;
        for (int[] track : near.get(a)) {
          int b = track[0];
          long price = far[a] + track[1] + far[b];   //@ price
          long tank = Math.max(top[0], price);       //@ best
          if (tank >= need[b]) continue;             //@ best
          need[b] = tank;                            //@ best
          heap.add(new long[] {tank, b});
        }
      }
      answers[q] = need[goal] < FAR ? need[goal] : -1;   //@ best
    }
    return answers;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <functional>
#include <queue>
#include <utility>
#include <vector>
using namespace std;

using Entry = pair<long long, int>;
using Heap = priority_queue<Entry, vector<Entry>, greater<Entry>>;

vector<long long> smallestTanks(int n, const vector<vector<int>>& tracks,
                                const vector<int>& water,
                                const vector<vector<int>>& questions) {
  const long long FAR = LLONG_MAX / 4;
  vector<vector<pair<int, int>>> near(n);
  for (const auto& track : tracks) {
    near[track[0]].push_back({track[1], track[2]});
    near[track[1]].push_back({track[0], track[2]});
  }
  vector<long long> far(n, FAR), answers;            //@ nearest
  Heap first;
  for (int v : water) {
    far[v] = 0;                                      //@ nearest
    first.push({0, v});                              //@ nearest
  }
  while (!first.empty()) {
    auto [length, a] = first.top();
    first.pop();
    if (length > far[a]) continue;
    for (auto [b, more] : near[a]) {
      if (length + more >= far[b]) continue;
      far[b] = length + more;                        //@ nearest
      first.push({far[b], b});
    }
  }

  for (const auto& question : questions) {
    int start = question[0], goal = question[1];
    vector<long long> need(n, FAR);
    Heap heap;
    need[start] = 0;
    heap.push({0, start});
    while (!heap.empty()) {
      auto [tank, a] = heap.top();
      heap.pop();
      if (a == goal) break;
      if (tank > need[a]) continue;
      for (auto [b, length] : near[a]) {
        long long price = far[a] + length + far[b];   //@ price
        long long most = max(tank, price);           //@ best
        if (most >= need[b]) continue;               //@ best
        need[b] = most;                              //@ best
        heap.push({most, b});
      }
    }
    answers.push_back(need[goal] < FAR ? need[goal] : -1);   //@ best
  }
  return answers;                                    //@ end
}
`,
      },
    },
    {
      id: 'join-and-climb',
      name: 'Join the stations by price, then climb',
      time: 'O((m + q) · log n)', space: 'O(n + m)',
      growth: false,
      cost: 'One search from all cranes, one sort of the m prices, and two climbs for each of the q questions. With 40,000 stations a climb has at most 15 steps.',
      idea: [
        'Find the distance to the nearest crane for all stations and give each track its price: its length and the distances of both ends.',
        'Take the tracks in the order of their prices. If the two ends are in different groups, join these: hang the root of the **smaller** group under the root of the larger one, and write the price on this link. All groups together are a tree, or one for each part of the map.',
        'For a question climb from both stations. Always go up on the side whose link has the lower price. Where the two meet, the last price is the answer. If both stand at a root and have not met, no tracks lead from one to the other.',
      ],
      right: [
        'After all tracks up to a price `S` two stations are in one group exactly when a way with prices up to `S` joins them. So the price at which two stations come together for the first time is the smallest tank.',
        'On the way up the prices never fall, as a root is hung up later than everything below it. The climb passes exactly the links that were made before the two came together, and the last one is the link that joined them.',
        'And the climb is short. A station gets one level deeper only if its group is hung under one that is at least as large. So its group doubles each time, and that can happen 15 times at most.',
      ],
      use: 'For many questions about the weakest place of the best way: bridges and heavy trucks, narrow pipes, mountain passes.',
      views: { map: MAP, tree: { type: 'graph', label: 'who hangs under whom, with the price' }, answers: ANSWERS },
      *steps({ n, tracks, water, questions }) {
        const far = nearestWater(n, tracks, water), answers = questions.map(() => ''), priced = tracks.map(([a, b, x]) => [a, b, far[a] < Infinity ? far[a] + x + far[b] : '-'])
        const parent = range(0, n), size = Array(n).fill(1), joined = Array(n).fill(Infinity), links = [], root = (v) => { while (parent[v] !== v) v = parent[v]; return v }
        const shape = isFirst(tracks) ? { pos: [[0.9, 1], [1.5, 0], [2.6, 2], [3.6, 2], [3.1, 1], [-0.1, 1], [1.9, 1]] } : {}
        const draw = (at, say, vars, edges, more = {}, mark = [], under = {}) => ({ at, say, vars, map: picture(n, edges, { tone: { kept: water }, ...more }), tree: { nodes: range(0, n), edges: links.map((x) => [...x]), ...shape, ...under }, answers: { cells: [...answers], tone: { now: mark } } })
        yield draw('nearest', 'Search from all cranes at once. Beside each station stands how far it is from its nearest crane.', {}, tracks, { notes: far.map(word) })
        yield* priceStep(draw, tracks, priced, far)
        const used = []
        for (const [a, b, price] of priced.filter((x) => x[2] !== '-').sort((x, y) => x[2] - y[2])) {
          let up = root(a), low = root(b)
          if (up === low) { yield draw('skip', `Price ${price}: ${a} and ${b} are in one group already, so this track is not needed.`, { price }, priced, { paths: { good: used, bad: [[a, b]] } }); continue }
          if (size[up] < size[low]) [up, low] = [low, up]
          parent[low] = up; size[up] += size[low]; joined[low] = price
          links.push([up, low, price])
          yield draw('join', `Price ${price}: the track ${a}-${b} joins two groups. Hang ${low} under ${up}.`, { price }, priced, { paths: { good: [...used], now: [[a, b]] } }, [], { tone: { now: [low], good: [up] }, paths: { now: [[up, low]] } })
          used.push([a, b])
        }
        for (const [q, [start, goal]] of questions.entries()) {
          let a = start, b = goal, tank = 0
          const gone = [], log = []
          while (a !== b) { if (joined[a] > joined[b]) [a, b] = [b, a]; if (joined[a] === Infinity) { tank = -1; break } tank = joined[a]; log.push(`${a} to ${parent[a]} for ${tank}`); gone.push([parent[a], a]); a = parent[a] }
          answers[q] = tank
          const ends = start === goal ? [start] : [start, goal]
          yield draw(tank < 0 ? ['climb', 'none'] : log.length ? ['climb', 'answer'] : 'answer', `From ${start} to ${goal}: ${start === goal ? 'already there, 0 litres.' : tank < 0 ? `${log.length ? `climb ${log.join(', ')}. ` : ''}${log.length ? 'Both' : 'both'} stand at a root and have not met: -1.` : `climb ${log.join(', ')}. They meet at ${a}, so the answer is ${tank}.`}`, { tank }, priced, { tone: { kept: water.filter((v) => !ends.includes(v)), now: ends } }, [q], { tone: { now: ends, good: tank >= 0 && !ends.includes(a) ? [a] : [] }, paths: { now: gone } })
        }
        yield draw('end', `${questions.length === 1 ? 'The only question has' : `All ${questions.length} questions have`} an answer.`, {}, priced, { paths: { good: used } })
        return answers
      },
      code: {
        python: `
import heapq

def smallest_tanks(n, tracks, water, questions):
    near = [[] for _ in range(n)]
    for a, b, length in tracks:
        near[a].append((b, length))
        near[b].append((a, length))
    far, heap = [float("inf")] * n, [(0, v) for v in water]   #@ nearest
    for v in water:
        far[v] = 0                                   #@ nearest
    while heap:
        length, a = heapq.heappop(heap)
        if length > far[a]:
            continue
        for b, more in near[a]:
            if length + more < far[b]:
                far[b] = length + more               #@ nearest
                heapq.heappush(heap, (far[b], b))

    prices = []
    for a, b, length in tracks:
        if far[a] < float("inf"):
            prices.append((far[a] + length + far[b], a, b))   #@ price
    prices.sort()                                    #@ price
    parent, size, joined = list(range(n)), [1] * n, [float("inf")] * n

    def root(v):
        while parent[v] != v:
            v = parent[v]
        return v

    for price, a, b in prices:
        a, b = root(a), root(b)
        if a == b:                                   #@ skip
            continue
        if size[a] < size[b]:
            a, b = b, a                              #@ join
        parent[b], joined[b] = a, price              #@ join
        size[a] += size[b]                           #@ join

    answers = []
    for a, b in questions:
        tank = 0
        while a != b:
            if joined[a] > joined[b]:                #@ climb
                a, b = b, a                          #@ climb
            if joined[a] == float("inf"):
                tank = -1                            #@ none
                break
            tank, a = joined[a], parent[a]           #@ climb
        answers.append(tank)                         #@ answer
    return answers                                   #@ end
`,
        js: `
// A small heap of pairs, the shortest length on top
function add(heap, item) {
  let i = heap.push(item) - 1;
  for (let up; i > 0 && heap[(up = (i - 1) >> 1)][0] > item[0]; i = up) heap[i] = heap[up];
  heap[i] = item;
}
function takeShortest(heap) {
  const top = heap[0], last = heap.pop(), size = heap.length;
  if (!size) return top;
  let i = 0;
  for (let kid; (kid = 2 * i + 1) < size; i = kid) {
    if (kid + 1 < size && heap[kid + 1][0] < heap[kid][0]) kid++;
    if (heap[kid][0] >= last[0]) break;
    heap[i] = heap[kid];
  }
  heap[i] = last;
  return top;
}

function smallestTanks(n, tracks, water, questions) {
  const near = Array.from({ length: n }, () => []);
  for (const [a, b, length] of tracks) {
    near[a].push([b, length]);
    near[b].push([a, length]);
  }
  const far = Array(n).fill(Infinity), heap = water.map((v) => [0, v]);   //@ nearest
  for (const v of water) far[v] = 0;                 //@ nearest
  while (heap.length) {
    const [length, a] = takeShortest(heap);
    if (length > far[a]) continue;
    for (const [b, more] of near[a]) {
      if (length + more >= far[b]) continue;
      far[b] = length + more;                        //@ nearest
      add(heap, [far[b], b]);
    }
  }

  const prices = [];
  for (const [a, b, length] of tracks) {
    if (far[a] < Infinity) prices.push([far[a] + length + far[b], a, b]);   //@ price
  }
  prices.sort((x, y) => x[0] - y[0]);                //@ price
  const parent = near.map((_, v) => v), size = Array(n).fill(1);
  const joined = Array(n).fill(Infinity);
  const root = (v) => {
    while (parent[v] !== v) v = parent[v];
    return v;
  };
  for (const [price, x, y] of prices) {
    let a = root(x), b = root(y);
    if (a === b) continue;                           //@ skip
    if (size[a] < size[b]) [a, b] = [b, a];          //@ join
    parent[b] = a;                                   //@ join
    joined[b] = price;                               //@ join
    size[a] += size[b];                              //@ join
  }

  const answers = [];
  for (let [a, b] of questions) {
    let tank = 0;
    while (a !== b) {
      if (joined[a] > joined[b]) [a, b] = [b, a];    //@ climb
      if (joined[a] === Infinity) {
        tank = -1;                                   //@ none
        break;
      }
      tank = joined[a];                              //@ climb
      a = parent[a];                                 //@ climb
    }
    answers.push(tank);                              //@ answer
  }
  return answers;                                    //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static final long FAR = Long.MAX_VALUE / 4;
  static int[] parent;

  static int root(int v) {
    while (parent[v] != v) v = parent[v];
    return v;
  }

  static long[] smallestTanks(int n, int[][] tracks, int[] water, int[][] questions) {
    List<List<int[]>> near = new ArrayList<>();
    for (int v = 0; v < n; v++) near.add(new ArrayList<>());
    for (int[] track : tracks) {
      near.get(track[0]).add(new int[] {track[1], track[2]});
      near.get(track[1]).add(new int[] {track[0], track[2]});
    }
    long[] far = new long[n];
    PriorityQueue<long[]> heap = new PriorityQueue<>((x, y) -> Long.compare(x[0], y[0]));
    Arrays.fill(far, FAR);                           //@ nearest
    for (int v : water) {
      far[v] = 0;                                    //@ nearest
      heap.add(new long[] {0, v});                   //@ nearest
    }
    while (!heap.isEmpty()) {
      long[] top = heap.poll();
      int a = (int) top[1];
      if (top[0] > far[a]) continue;
      for (int[] track : near.get(a)) {
        int b = track[0];
        if (top[0] + track[1] >= far[b]) continue;
        far[b] = top[0] + track[1];                  //@ nearest
        heap.add(new long[] {far[b], b});
      }
    }

    List<long[]> prices = new ArrayList<>();
    for (int[] track : tracks) {
      int a = track[0], b = track[1];
      if (far[a] == FAR) continue;
      prices.add(new long[] {far[a] + track[2] + far[b], a, b});   //@ price
    }
    prices.sort((x, y) -> Long.compare(x[0], y[0]));   //@ price
    parent = new int[n];
    int[] size = new int[n];
    long[] joined = new long[n];
    for (int v = 0; v < n; v++) {
      parent[v] = v;
      size[v] = 1;
      joined[v] = FAR;
    }
    for (long[] track : prices) {
      int a = root((int) track[1]), b = root((int) track[2]);
      if (a == b) continue;                          //@ skip
      if (size[a] < size[b]) {
        int c = a;                                   //@ join
        a = b;                                       //@ join
        b = c;                                       //@ join
      }
      parent[b] = a;                                 //@ join
      joined[b] = track[0];                          //@ join
      size[a] += size[b];                            //@ join
    }

    long[] answers = new long[questions.length];
    for (int q = 0; q < questions.length; q++) {
      int a = questions[q][0], b = questions[q][1];
      long tank = 0;
      while (a != b) {
        if (joined[a] > joined[b]) {                 //@ climb
          int c = a;
          a = b;
          b = c;
        }
        if (joined[a] == FAR) {
          tank = -1;                                 //@ none
          break;
        }
        tank = joined[a];                            //@ climb
        a = parent[a];                               //@ climb
      }
      answers[q] = tank;                             //@ answer
    }
    return answers;                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <functional>
#include <numeric>
#include <queue>
#include <tuple>
#include <utility>
#include <vector>
using namespace std;

int root(const vector<int>& parent, int v) {
  while (parent[v] != v) v = parent[v];
  return v;
}

vector<long long> smallestTanks(int n, const vector<vector<int>>& tracks,
                                const vector<int>& water,
                                const vector<vector<int>>& questions) {
  const long long FAR = LLONG_MAX / 4;
  vector<vector<pair<int, int>>> near(n);
  for (const auto& track : tracks) {
    near[track[0]].push_back({track[1], track[2]});
    near[track[1]].push_back({track[0], track[2]});
  }
  vector<long long> far(n, FAR), joined(n, FAR), answers;   //@ nearest
  using Entry = pair<long long, int>;
  priority_queue<Entry, vector<Entry>, greater<Entry>> heap;
  for (int v : water) {
    far[v] = 0;                                      //@ nearest
    heap.push({0, v});                               //@ nearest
  }
  while (!heap.empty()) {
    auto [length, a] = heap.top();
    heap.pop();
    if (length > far[a]) continue;
    for (auto [b, more] : near[a]) {
      if (length + more >= far[b]) continue;
      far[b] = length + more;                        //@ nearest
      heap.push({far[b], b});
    }
  }

  vector<tuple<long long, int, int>> prices;
  for (const auto& track : tracks) {
    int a = track[0], b = track[1];
    if (far[a] < FAR) prices.push_back({far[a] + track[2] + far[b], a, b});   //@ price
  }
  sort(prices.begin(), prices.end());                //@ price
  vector<int> parent(n), size(n, 1);
  iota(parent.begin(), parent.end(), 0);
  for (auto [price, x, y] : prices) {
    int a = root(parent, x), b = root(parent, y);
    if (a == b) continue;                            //@ skip
    if (size[a] < size[b]) swap(a, b);               //@ join
    parent[b] = a;                                   //@ join
    joined[b] = price;                               //@ join
    size[a] += size[b];                              //@ join
  }

  for (const auto& question : questions) {
    int a = question[0], b = question[1];
    long long tank = 0;
    while (a != b) {
      if (joined[a] > joined[b]) swap(a, b);         //@ climb
      if (joined[a] == FAR) {
        tank = -1;                                   //@ none
        break;
      }
      tank = joined[a];                              //@ climb
      a = parent[a];                                 //@ climb
    }
    answers.push_back(tank);                         //@ answer
  }
  return answers;                                    //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Counts the longest track only', js: changed({ price: 'x' }) },
    { name: 'Counts only one end of a track', js: changed({ price: 'x + Math.max(far[a], far[b])' }) },
    { name: 'Joins the tracks by their length', js: changed({ order: 'x' }) },
    { name: 'Takes the length of the shortest way', js: alongShortest('return far[goal];') },
    { name: 'Fills up only on the shortest way', js: alongShortest('let tank = 0, last = far[goal];\n    for (let v = goal; v !== start; v = by[v]) if (crane[by[v]]) { tank = Math.max(tank, last - far[by[v]]); last = far[by[v]]; }\n    return tank;') },
    { name: 'Says 0 if there is no way', js: changed({ none: '0' }) },
    { name: 'Adds up in 32 bits', js: changed({ out: 'tank | 0' }) },
  ],
  mistakes: [
    { title: 'Looking for the shortest way', text: 'The shortest way can lead through land without water. A much longer way with a crane now and then needs a smaller tank. What counts is never the sum, only the worst stretch between two fillings.', wrong: 'Takes the length of the shortest way', shows: { n: 3, tracks: [[0, 1, 4], [1, 2, 5], [2, 0, 7]], water: [2, 1, 0], questions: [[2, 0]] } },
    { title: 'Forgetting the trip to the crane', text: 'Between two stations without water the tank needs more than the track is long: the engine has to get there from a crane, and it must still get to a crane afterwards. So both distances belong to the price.', wrong: 'Counts only one end of a track', shows: { n: 4, tracks: [[3, 1, 2], [1, 0, 5], [0, 2, 3]], water: [3, 2], questions: [[2, 3]] } },
    { title: 'Waiting for a crane on the way', text: 'The best journey can leave the way, go to a crane on a side line and come back over the same tracks. That is allowed, and the engine has to do it if the tank is small.', wrong: 'Fills up only on the shortest way', shows: { n: 4, tracks: [[0, 2, 6], [2, 1, 6], [3, 2, 1]], water: [0, 1, 3], questions: [[0, 1]] } },
    { title: 'Joining by length', text: 'The tree has to grow by price, not by length. A short track far away from all cranes can be the dearest one. If it is taken first, it stays in the tree, and the cheap way round is thrown out as not needed.', wrong: 'Joins the tracks by their length', shows: { n: 4, tracks: [[0, 1, 5], [1, 2, 1], [2, 3, 5], [3, 0, 7]], water: [0, 3], questions: [[0, 3]] } },
  ],
  questions: [
    { q: 'Why do I not need to know how much water is in the tank?', a: 'Because with the right tank the engine can go to the nearest crane from every station of its way and come back. So it may always act as if it had just done that. The level then depends on the station alone.' },
    { q: 'Does the engine really make all these trips?', a: 'No, they only show that the tank is large enough. In fact it is enough to fill up each time the nearest crane changes along the way.' },
    { q: 'Why may I leave out path compression?', a: 'It would spoil the tree: the links between two stations hold the prices, and compression throws them away. Hanging the smaller group under the larger one keeps the tree low enough without it.' },
    { q: 'What if the questions come first and the answers may wait?', a: 'Then you can do without the climb. Keep a list of open questions in each group. When two groups are joined, go through the shorter list: every question whose other station is in the other group is answered by the present price.' },
    { q: 'What if a question may start at a station without a crane, with a full tank?', a: 'For this one question the start may count as a crane: whoever comes back and fills up there is only where the journey began. But with a new crane the distances and prices change, and they do so for each question. One tree for all of them is no longer enough.' },
  ],
  related: ['widest-way', 'nearest-of-many-starts', 'which-way-has-the-lowest-highest-step', 'cheapest-network-that-connects-all', 'connected-below-a-limit', 'cheapest-hike-with-a-small-bottle'],
}

/** The step in which each track gets its price, the same in two ways */
function* priceStep(draw, tracks, priced, far) {
  const i = tracks.reduce((best, [a, b], x) => (far[a] < Infinity && (best < 0 || (far[a] > 0) + (far[b] > 0) > (far[tracks[best][0]] > 0) + (far[tracks[best][1]] > 0)) ? x : best), -1)
  if (i < 0) { yield draw('price', 'No track can be reached with water, so none gets a price.', {}, priced); return }
  const [a, b, x] = tracks[i], lost = priced.filter((p) => p[2] === '-').length
  yield draw('price', `Each track gets its price: length and both distances. For ${a}-${b} it is ${far[a]} + ${x} + ${far[b]} = ${priced[i][2]}.${lost ? ` ${lost === 1 ? 'One track lies' : `${lost} tracks lie`} far from all water.` : ''}`, {}, priced, { notes: far.map(word), paths: { now: [[a, b]] } })
}
// Some railways that are not joined
function parted(r, m) {
  const n = Math.min(40000, Math.max(6, m >> 1)), part = Math.max(3, Math.min(1000, n >> 2)), tracks = []
  for (let v = 1; v < n; v++) if (v % part) tracks.push([v, v - 1, r.int(1, 1000)])
  while (tracks.length < m) { const v = r.int(1, n - 1); if (v % part) tracks.push([v - 1, v, r.int(1, 1000)]) }
  const water = range(0, n).filter((v) => v % part % 3 === 0), parts = Math.ceil(n / part)
  const near = () => { const from = part * r.int(0, parts - 1), here = water.filter((v) => v >= from && v < from + part); return [r.pick(here), r.pick(here)] }
  const inside = r.list(Math.min(200, m), near)
  return { n, tracks: r.shuffle(tracks), water, questions: range(0, m).map((i) => (i % 4 ? [r.pick(water), r.pick(water)] : inside[(i >> 2) % inside.length])) }
}
