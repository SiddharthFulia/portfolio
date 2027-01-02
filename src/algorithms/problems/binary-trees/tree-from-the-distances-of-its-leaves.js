const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const MOST = 2000000000
// All lengths between the n stations of a cable given by its pieces [a, b, length], and the same with every piece counted as 1.
function measured(n, pieces, hops = false) {
  const next = range(0, pieces.length + 1).map(() => [])
  for (const [a, b, x] of pieces) { next[a].push([b, hops ? 1 : x]); next[b].push([a, hops ? 1 : x]) }
  return range(0, n).map((i) => {
    const far = Array(next.length).fill(-1), open = [i]
    far[i] = 0
    for (const v of open) for (const [w, x] of next[v]) if (far[w] < 0) { far[w] = far[v] + x; open.push(w) }
    return far.slice(0, n)
  })
}
// A cable for n stations. Each new station goes to a fork that is there already with the chance `old`, or else onto one of the last pieces.
function laid(r, n, { old = 0.3, last = Infinity, most = 9, ends = false } = {}) {
  const lines = [[0, 1]], forks = []
  for (let v = 2; v < n; v++) {
    if (forks.length && r.chance(old)) { lines.push([r.pick(forks), v]); continue }
    const k = r.int(Math.max(0, lines.length - last), lines.length - 1), [a, b] = lines[k], fork = n + forks.length
    forks.push(fork)
    lines[k] = [a, fork]
    lines.push([fork, v], [fork, b])
  }
  const names = ends ? [0, ...r.shuffle(range(1, n))] : r.shuffle(range(0, n)), name = (v) => (v < n ? names[v] : v)
  const bare = lines.map(([a, b]) => [name(a), name(b), 1])
  const long = most > 9 ? Math.floor(most / Math.max(...measured(n, bare, true).map((row) => Math.max(...row)))) : most
  return bare.map(([a, b]) => [a, b, r.int(most > 9 ? Math.ceil(long / 2) : 1, long)])
}
const tableOf = (r, n, how) => measured(n, laid(r, n, how))
// One station is moved onto the fork where its piece begins, so it is not an end any more.
function onTheWay(r, n, how) {
  const pieces = laid(r, n, how), ends = pieces.filter(([a, b]) => a < n || b < n)
  r.pick(ends)[2] = 0
  return measured(n, pieces)
}
// One number changed for the two stations with the most pieces between them.
function spoiled(r, n, how) {
  const pieces = laid(r, n, how), table = measured(n, pieces), hops = measured(n, pieces, true)
  let a = 0, b = 1
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (hops[i][j] > hops[a][b]) { a = i; b = j }
  table[a][b] = table[b][a] += 2
  return table
}
// Says without building anything whether a cable fits: looks at all groups of three and four stations.
function possible(table) {
  const n = table.length
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
    if (i === j || j === k || i === k) continue
    if (table[i][j] + table[j][k] <= table[i][k] || (table[i][j] + table[j][k] + table[i][k]) % 2) return false
    for (let l = 0; l < n; l++) if (l !== i && l !== j && l !== k) { const s = [table[i][j] + table[k][l], table[i][k] + table[j][l], table[i][l] + table[j][k]].sort((a, b) => a - b); if (s[1] !== s[2]) return false }
  }
  return true
}
// Places for the picture: station 0 on the left, every piece one step to the right.
function spread(n, up) {
  const below = up.map(() => []), pos = []
  up.forEach((u, v) => { if (v) below[u < 0 ? 0 : u].push(v) })
  let y = 0
  const place = (v, x) => { if (!below[v].length) pos[v] = [x, y++]; else { for (const w of below[v]) place(w, x + 1); const ys = below[v].map((w) => pos[w][1]); pos[v] = [x, (Math.min(...ys) + Math.max(...ys)) / 2] } }
  place(0, 0)
  return pos
}
const shape = (up, at, shown, pos, tone = {}, paths = {}) => {
  const i = (v) => shown.indexOf(v), turn = (o, f) => Object.fromEntries(Object.entries(o).map(([k, xs]) => [k, xs.map(f)]))
  return { nodes: shown, edges: shown.filter((v) => v && shown.includes(up[v])).map((v) => [i(up[v]), i(v), at[v] - at[up[v]]]), pos: shown.map((v) => pos[v]), tone: turn(tone, i), paths: turn(paths, ([a, b]) => [i(a), i(b)]) }
}
const FIRST = [[0, 11, 7, 14, 8], [11, 0, 14, 21, 15], [7, 14, 0, 15, 9], [14, 21, 15, 0, 10], [8, 15, 9, 10, 0]]

export default {
  rank: 12028,
  title: 'Tree from the distances of its leaves',
  known: ['additive phylogeny', 'tree metric', 'four-point condition'],
  also: ['reconstruct a tree from leaf distances', 'additive distance matrix', 'evolutionary tree from a distance matrix', 'neighbour joining'],
  level: 'very hard',
  sections: ['graph-search'],
  parts: { 'binary-trees': 'flatten-and-rebuild' },
  tags: ['tree', 'matrix', 'maths', 'graph'],
  topics: ['trees', 'graphs'],
  about: 'The plan of a cable on the sea floor is lost. Draw it again from nothing but the lengths between its stations.',

  task: [
    'An old cable lies on the sea floor. It has n ends, and each of them comes ashore at a station of its own, numbered from 0. So **exactly one piece leads to each station**. On the way the cable can fork, and at every fork at least three pieces meet. There are no rings, so there is only one way through the cable from one station to another. The plan is lost.',
    'With a signal somebody has measured all these ways. `table[i][j]` is the length between the stations i and j in centimetres.',
    'Draw the plan again. Return all pieces of the cable as `[a, b, length]`, in any order, with **whole lengths of at least 1**. Number the forks n, n + 1 and so on, in any order. If no cable fits the table, return an empty list.',
  ],
  call: {
    name: 'findCable',
    takes: { table: { type: 'int[][]', label: 'Lengths between the stations', min: 0, max: MOST, least: 2, upTo: 300, most: 6 } },
    gives: 'int[][]',
    valid({ table }) {
      const n = table.length
      if (table.some((row) => row.length !== n)) return `The table has ${n} rows, so each row needs ${n} numbers.`
      for (let i = 0; i < n; i++) {
        if (table[i][i] !== 0) return `From station ${i} to itself it has to be 0.`
        for (let j = 0; j < i; j++) { if (table[i][j] < 1) return `Between the stations ${j} and ${i} there has to be at least 1.`; if (table[i][j] !== table[j][i]) return `Between ${j} and ${i} both directions need the same length.` }
      }
    },
  },
  same(got, want, { table }) {
    const n = table.length
    if (!Array.isArray(got)) return false
    if (!(n <= 12 ? possible(table) : want.length)) return got.length === 0
    const nodes = got.length + 1, ends = Array(nodes).fill(0)
    if (nodes < n || nodes > 2 * n) return false
    for (const piece of got) {
      if (!Array.isArray(piece) || piece.length !== 3 || !piece.every(Number.isInteger)) return false
      const [a, b, x] = piece
      if (a < 0 || b < 0 || a >= nodes || b >= nodes || a === b || x < 1) return false
      ends[a]++
      ends[b]++
    }
    if (ends.some((k, v) => (v < n ? k !== 1 : k < 3))) return false
    return measured(n, got).every((row, i) => row.every((x, j) => x === table[i][j]))
  },
  examples: [
    { in: { table: FIRST }, out: [[0, 5, 2], [5, 6, 1], [6, 7, 3], [7, 4, 2], [7, 3, 8], [6, 2, 4], [5, 1, 9]], why: 'Here 5, 6 and 7 are forks. From 1 to 3 the way is 9 + 1 + 3 + 8 = 21, as in the table, and all others fit as well.' },
    { in: { table: [[0, 3, 4], [3, 0, 4], [4, 4, 0]] }, out: [], why: 'The three ways would have to meet 1.5 from station 0. All pieces have whole lengths, so that is not possible.' },
    { in: { table: [[0, 6, 8, 8], [6, 0, 10, 8], [8, 10, 0, 6], [8, 8, 6, 0]] }, out: [], why: 'Seen from 0, the ways to 1 and 3 part after 3, and those to 2 and 3 after 5. So 1 and 2 would have to part after 3 too, but by the table they do after 2.' },
    { in: { table: [[0, 5, 3, 7], [5, 0, 4, 8], [3, 4, 0, 6], [7, 8, 6, 0]] }, out: [[0, 4, 2], [4, 3, 5], [4, 2, 1], [4, 1, 3]], why: 'All four pieces meet at the same fork.' },
  ],
  limits: [
    { is: '2 to 300 stations', so: 'There are 44,850 lengths, and you have to look at each of them. But there are more than 300 million groups of four stations, which is too much.' },
    { is: 'Lengths up to 2,000,000,000', so: 'That is 20,000 km and fits into 32 bits. The sum of two of them does not.', met: ({ table }) => table.some((row) => row.includes(MOST)) },
  ],
  hints: [
    'Take only the stations 0, 1 and 2. Their ways meet at one point. How far from station 0 is it? You can work it out from the three lengths.',
    'So for any two stations you know how far their ways from station 0 run together. Where is the first fork for all of them, and who goes on together from there?',
    'You will find some plan for almost any table. How can you be sure that it has all the lengths?',
  ],
  asks: {
    views: { cable: { type: 'graph', label: 'the cable' }, table: { type: 'grid', label: 'measured lengths' } },
    *steps({ table }) {
      const up = [-1, 5, 6, 7, 7, 0, 5, 6], at = [0, 11, 7, 14, 8, 2, 3, 6], pos = spread(5, up)
      const draw = (say, shown, tone, paths, cells) => ({ say, cable: shape(up, at, shown, pos, tone, paths), table: { rows: table, top: range(0, 5), left: range(0, 5), tone: cells } })
      yield draw('Five stations on the coast. The cable between them lies on the sea floor, and nobody knows where it forks.', range(0, 5), { now: range(0, 5) }, {}, {})
      yield draw('What you have is the length of each way. Between 1 and 3 it is 21.', range(0, 5), { now: [1, 3] }, {}, { now: [[1, 3], [3, 1]] })
      yield draw('This is the cable. 5, 6 and 7 are forks, and at each of them three pieces meet.', range(0, 8), { good: [5, 6, 7] }, {}, {})
      yield draw('From 1 to 3 it is 9 + 1 + 3 + 8 = 21. That fits.', range(0, 8), { now: [1, 3] }, { now: [[1, 5], [5, 6], [6, 7], [7, 3]] }, { now: [[1, 3], [3, 1]] })
      yield draw('From 0 to 4 it is 2 + 1 + 3 + 2 = 8. All ten lengths have to fit like that, or the answer is an empty list.', range(0, 8), { now: [0, 4] }, { now: [[0, 5], [5, 6], [6, 7], [7, 4]] }, { now: [[0, 4], [4, 0]] })
    },
  },
  hidden: [
    { name: 'Two stations', in: { table: [[0, 7], [7, 0]] }, breaks: 'Looking for a fork in any case. Here one piece connects both stations.' },
    { name: 'Five pieces at one fork', in: { table: [[0, 5, 10, 6, 7], [5, 0, 7, 3, 4], [10, 7, 0, 8, 9], [6, 3, 8, 0, 5], [7, 4, 9, 5, 0]] }, breaks: 'Making a new fork for every station. All five ways meet at one point.', catches: ['A new fork for every station'] },
    { name: 'A fork at half a centimetre', in: { table: [[0, 4, 5, 2], [4, 0, 6, 3], [5, 6, 0, 4], [2, 3, 4, 0]] }, breaks: 'Rounding. The lengths fit a fork with pieces of 1.5, 2.5, 3.5 and 0.5, but pieces have whole lengths.', catches: ['Rounds half a centimetre'] },
    { name: 'A station in the middle of the way', in: { table: [[0, 5, 8], [5, 0, 3], [8, 3, 0]] }, breaks: 'Accepting a piece of length 0. Station 1 would lie exactly on the way from 0 to 2, but each station is an end.', catches: ['Accepts pieces of length 0'] },
    { name: 'Station 0 in the middle of the way', in: { table: [[0, 5, 3, 6], [5, 0, 8, 11], [3, 8, 0, 5], [6, 11, 5, 0]] }, breaks: 'Checking all stations but the first one. The way from 1 to 2 would run through station 0.', catches: ['Accepts pieces of length 0'] },
    { name: 'A way longer than the detour', in: { table: [[0, 2, 3], [2, 0, 9], [3, 9, 0]] }, breaks: 'Getting a length below 0. From 1 to 2 it is 9, but over station 0 only 5.' },
    { name: 'Each three fit, all four do not', in: { table: [[0, 4, 6, 6], [4, 0, 8, 6], [6, 8, 0, 4], [6, 6, 4, 0]] }, breaks: 'Returning a plan without comparing it with the table. For every three stations there is a cable here, but not for all four.', catches: ['No check at the end'] },
    { name: 'Close together, but not neighbours', in: { table: [[0, 11, 3, 12], [11, 0, 12, 21], [3, 12, 0, 11], [12, 21, 11, 0]] }, breaks: 'Joining the two closest stations first. 0 and 2 are close, but each of them shares its fork with another one.', catches: ['Joins the closest two first'] },
    { name: 'The next one belongs further back', in: { table: [[0, 9, 12, 7, 15], [9, 0, 15, 6, 18], [12, 15, 0, 13, 9], [7, 6, 13, 0, 16], [15, 18, 9, 16, 0]] }, breaks: 'Comparing a new station only with the one before it. Station 3 runs along with 1, not with 2, and station 4 with 2.', catches: ['Compares only with the station before'] },
    { name: 'A very long first piece', in: { table: [[0, 1900000000, MOST], [1900000000, 0, 900000000], [MOST, 900000000, 0]] }, breaks: 'Adding two lengths in 32 bits. Twice the common way is 3,000,000,000, and the largest number there is 2,147,483,647.', catches: ['Adds in 32 bits'] },
    { name: 'Largest size, by chance', size: 300, make: 'random', breaks: 'Small mistakes that need many forks to show up, and forks with more than three pieces.', catches: ['A new fork for every station', 'Joins the closest two first', 'Compares only with the station before'] },
    { name: 'Largest size, fork after fork', size: 300, make: (r, n) => ({ table: tableOf(r, n, { old: 0, last: 1, most: MOST, ends: true }) }), breaks: 'Walking through the whole plan again for each pair of stations. It has almost 300 forks in one row.', catches: ['Joins the closest two first', 'Compares only with the station before', 'Adds in 32 bits'] },
    { name: 'Largest size, a station on the way', size: 300, make: (r, n) => ({ table: onTheWay(r, n, { most: MOST }) }), want: () => [], breaks: 'Accepting a piece of length 0. One of the 300 stations lies exactly at a fork, and a station has to be an end.', catches: ['Accepts pieces of length 0'] },
    { name: 'Largest size, one wrong length', size: 300, make: (r, n) => ({ table: spoiled(r, n, { most: 1900000000 }) }), want: () => [], breaks: 'Checking only the lengths that were used for the plan. One single number of 44,850 is too large by 2.', catches: ['No check at the end'] },
    { name: 'Largest size, all ends half', size: 300, make: (r, n) => ({ table: tableOf(r, n, { most: 1900000000 }).map((row, i) => row.map((x, j) => (i === j ? 0 : x + 1))) }), want: () => [], breaks: 'Rounding. Every piece at a station would have to be half a centimetre longer than a whole number.', catches: ['Rounds half a centimetre'] },
  ],
  random(r, n) {
    if (n) return { table: tableOf(r, n, { old: 0.4, last: 40, most: MOST }) }
    const many = r.int(2, 6), table = tableOf(r, many), kind = r.int(1, 10)
    if (many < 3 || kind > 4) return { table }
    if (kind === 4) return { table: onTheWay(r, many) }
    if (kind === 1) return { table: table.map((row, i) => row.map((x, j) => (i === j ? 0 : x + 1))) }
    const [a, b] = r.shuffle(range(0, many)), by = r.pick([-2, 2, 2, 1])
    table[a][b] = table[b][a] = Math.max(1, table[a][b] + by)
    return { table }
  },
  worst(n) {
    const pieces = [[0, n, 1], [2 * n - 3, n - 1, 1]]
    for (let v = 1; v < n - 1; v++) { pieces.push([n + v - 1, v, 1]); if (v < n - 2) pieces.push([n + v - 1, n + v, 1]) }
    return { table: n < 3 ? [[0, 1], [1, 0]] : measured(n, pieces) }
  },

  approaches: [
    {
      id: 'one-after-the-other',
      name: 'Connect one station after the other',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Each new station is compared with all earlier ones, and then you walk along one way with at most n forks. In the check you go through the whole plan once for each station.',
      idea: [
        'Two stations are simple: one piece. Now add a third one. From station 0 its way runs along the known cable for a while and then leaves it. **The ways from 0 to x and to y have a beginning in common, and it is half of (way to x + way to y − way between x and y).** The sum contains this beginning twice and everything else once.',
        'So compare the new station with all that are connected already. The one with the longest common way shows where the new piece leaves the cable. Walk back from there to the right distance from station 0. If a fork is there already, use it. If not, cut the piece and make a fork.',
        'At the end go through the plan from every station and compare all lengths with the table. You have used only some of them, and a plan comes out of almost any table.',
      ],
      right: 'If a cable fits, the part of it that belongs to the stations so far is fully known, by the same argument for fewer stations. The way of the new one leaves this part at one point, and with nobody it can run along further than up to there. Somebody lives beyond this point, so the longest common way ends exactly at it. So each step has only one possible result. If the finished plan does not have all the lengths, no cable has.',
      use: 'When stations are added later: a new one is connected without touching the rest. It is also the way to do it on paper.',
      views: { cable: { type: 'graph', label: 'the cable so far' }, shared: { type: 'row', label: 'common way with each station' } },
      *steps({ table }) {
        const n = table.length, up = Array(n).fill(-1), at = Array(n).fill(0), frames = []
        const snap = (marks, say, shown, tone, paths = {}, cells = Array(n).fill(''), row = {}, vars = {}) => frames.push({ marks, say, up: [...up], at: [...at], shown, tone, paths, cells, row, vars })
        const way = (v) => { const out = []; for (; up[v] >= 0; v = up[v]) out.push([up[v], v]); return out }
        const seen = [0, 1] // in the order in which they come into the picture
        let out = null
        up[1] = 0
        at[1] = table[0][1]
        snap('first', `Begin with the stations 0 and 1. Between them is one piece of ${at[1]}.`, [...seen], { now: [0, 1] })
        for (let next = 2; next < n && !out; next++) {
          const halves = range(0, n).map((j) => (j && j < next ? (table[0][next] + table[0][j] - table[next][j]) / 2 : ''))
          const depth = Math.max(0, ...halves.slice(1, next)), side = depth ? halves.indexOf(depth) : 0
          const sum = side ? `(${table[0][next]} + ${table[0][side]} − ${table[next][side]}) / 2 = ${depth}` : ''
          const cells = { now: [next], ...(side ? { pair: [side] } : {}) }
          halves[next] = 'new'
          if (!side || depth % 1 || depth >= table[0][next] || depth >= table[0][side]) {
            snap(['share', 'none'], !side ? `Station ${next} has no common way with anybody, so station 0 would not be an end. No cable fits.` : depth % 1 ? `Station ${next} would leave the way to ${side} after ${sum}. That is not a whole number, so no cable fits.` : `Station ${next} would leave the way to ${side} after ${depth}, and that is already the end of a way. No cable fits.`, [...seen, next], { bad: [next] }, {}, halves, cells)
            out = []
            break
          }
          snap('share', `Station ${next} has the longest common way with ${side}: ${sum}.`, [...seen, next], { now: [next], pair: [side] }, { pair: way(side) }, halves, cells, { next, depth })
          let below = side
          while (at[up[below]] >= depth) below = up[below]
          let fork = below
          if (at[below] > depth) { fork = up.length; up.push(up[below]); at.push(depth); up[below] = fork }
          const fresh = fork === up.length - 1 && at[below] > depth
          up[next] = fork
          at[next] = table[0][next]
          seen.push(next, ...(fresh ? [fork] : []))
          snap(fresh ? ['tie', 'hang'] : 'hang', `${fresh ? `After ${depth} there is no fork yet. Cut the piece and make fork ${fork}.` : `After ${depth} there is a fork already, ${fork}.`} From there to ${next} it is ${table[0][next]} − ${depth} = ${at[next] - depth}.`, [...seen], { now: [next], good: [fork] }, { now: [[fork, next]] }, halves, cells, { next, depth, fork })
        }
        if (!out) {
          const pieces = range(1, up.length).map((v) => [up[v], v, at[v] - at[up[v]]]), far = measured(n, pieces)
          const wrong = range(0, n * n).find((k) => far[Math.floor(k / n)][k % n] !== table[Math.floor(k / n)][k % n])
          if (wrong === undefined) snap(['check', 'end'], `All lengths in the plan are as in the table. The cable has ${pieces.length} ${pieces.length === 1 ? 'piece' : 'pieces'}.`, seen, { good: seen })
          else { const [i, j] = [Math.floor(wrong / n), wrong % n]; snap('check', `From ${i} to ${j} it is ${far[i][j]} in the plan, but ${table[i][j]} in the table. So no cable fits.`, seen, { bad: [i, j] }) }
          out = wrong === undefined ? pieces : []
        }
        const pos = spread(n, up)
        for (const f of frames) yield { at: f.marks, say: f.say, vars: f.vars, cable: shape(f.up, f.at, f.shown, pos, f.tone, f.paths), shared: { cells: f.cells, tone: f.row } }
        return out
      },
      code: {
        python: `
def find_cable(table):
    n = len(table)
    up, at = [-1] * n, [0] * n
    up[1], at[1] = 0, table[0][1]                            #@ first
    for next in range(2, n):
        twice, below = 0, 0
        for j in range(1, next):
            shared = table[0][next] + table[0][j] - table[next][j]  #@ share
            if shared > twice:
                twice, below = shared, j
        depth = twice // 2
        if twice % 2 or below == 0 or depth >= min(table[0][next], table[0][below]):
            return []                                        #@ none
        while at[up[below]] >= depth:
            below = up[below]
        fork = below
        if at[below] > depth:
            fork = len(up)                                   #@ tie
            up.append(up[below])                             #@ tie
            at.append(depth)                                 #@ tie
            up[below] = fork                                 #@ tie
        up[next], at[next] = fork, table[0][next]            #@ hang

    order = sorted(range(len(up)), key=lambda v: at[v])
    for i in range(n):
        part, v = [-1] * len(up), i
        while v >= 0:
            part[v] = at[v]
            v = up[v]
        for v in order:
            if part[v] < 0:
                part[v] = part[up[v]]
        for j in range(n):
            if at[i] + at[j] - 2 * part[j] != table[i][j]:   #@ check
                return []
    return [[up[v], v, at[v] - at[up[v]]] for v in range(1, len(up))]  #@ end
`,
        js: `
function findCable(table) {
  const n = table.length, up = new Array(n).fill(-1), at = new Array(n).fill(0);
  up[1] = 0;                                                 //@ first
  at[1] = table[0][1];                                       //@ first
  for (let next = 2; next < n; next++) {
    let twice = 0, below = 0;
    for (let j = 1; j < next; j++) {
      const shared = table[0][next] + table[0][j] - table[next][j]; //@ share
      if (shared > twice) {
        twice = shared;
        below = j;
      }
    }
    const depth = twice / 2;
    if (twice % 2 || !below || depth >= Math.min(table[0][next], table[0][below])) {
      return [];                                             //@ none
    }
    while (at[up[below]] >= depth) below = up[below];
    let fork = below;
    if (at[below] > depth) {
      fork = up.length;                                      //@ tie
      up.push(up[below]);                                    //@ tie
      at.push(depth);                                        //@ tie
      up[below] = fork;                                      //@ tie
    }
    up[next] = fork;                                         //@ hang
    at[next] = table[0][next];                               //@ hang
  }

  const order = up.map((_, v) => v).sort((a, b) => at[a] - at[b]);
  for (let i = 0; i < n; i++) {
    const part = new Array(up.length).fill(-1);
    for (let v = i; v >= 0; v = up[v]) part[v] = at[v];
    for (const v of order) {
      if (part[v] < 0) part[v] = part[up[v]];
    }
    for (let j = 0; j < n; j++) {
      if (at[i] + at[j] - 2 * part[j] !== table[i][j]) return []; //@ check
    }
  }
  const pieces = [];
  for (let v = 1; v < up.length; v++) pieces.push([up[v], v, at[v] - at[up[v]]]);
  return pieces;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] findCable(int[][] table) {
    int n = table.length, count = n;
    int[] up = new int[2 * n];
    long[] at = new long[2 * n];
    up[0] = -1;
    at[1] = table[0][1];                                     //@ first
    for (int next = 2; next < n; next++) {
      long twice = 0;
      int below = 0;
      for (int j = 1; j < next; j++) {
        long shared = (long) table[0][next] + table[0][j] - table[next][j]; //@ share
        if (shared > twice) {
          twice = shared;
          below = j;
        }
      }
      long depth = twice / 2;
      int ends = Math.min(table[0][next], table[0][below]);
      if (twice % 2 == 1 || below == 0 || depth >= ends) {
        return new int[0][];                                 //@ none
      }
      while (at[up[below]] >= depth) below = up[below];
      int fork = below;
      if (at[below] > depth) {
        fork = count++;                                      //@ tie
        up[fork] = up[below];                                //@ tie
        at[fork] = depth;                                    //@ tie
        up[below] = fork;                                    //@ tie
      }
      up[next] = fork;                                       //@ hang
      at[next] = table[0][next];                             //@ hang
    }

    List<Integer> order = new ArrayList<>();
    for (int v = 0; v < count; v++) order.add(v);
    order.sort(Comparator.comparingLong(v -> at[v]));
    for (int i = 0; i < n; i++) {
      long[] part = new long[count];
      Arrays.fill(part, -1);
      for (int v = i; v >= 0; v = up[v]) part[v] = at[v];
      for (int v : order) {
        if (part[v] < 0) part[v] = part[up[v]];
      }
      for (int j = 0; j < n; j++) {
        if (at[i] + at[j] - 2 * part[j] != table[i][j]) return new int[0][]; //@ check
      }
    }
    int[][] pieces = new int[count - 1][];
    for (int v = 1; v < count; v++) {
      pieces[v - 1] = new int[] {up[v], v, (int) (at[v] - at[up[v]])};
    }
    return pieces;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

vector<vector<int>> findCable(vector<vector<int>> table) {
  int n = table.size();
  vector<int> up(n, -1);
  vector<long long> at(n, 0);
  up[1] = 0;                                                 //@ first
  at[1] = table[0][1];                                       //@ first
  for (int next = 2; next < n; next++) {
    long long twice = 0;
    int below = 0;
    for (int j = 1; j < next; j++) {
      long long shared = (long long)table[0][next] + table[0][j] - table[next][j]; //@ share
      if (shared > twice) {
        twice = shared;
        below = j;
      }
    }
    long long depth = twice / 2;
    if (twice % 2 || below == 0 || depth >= min(table[0][next], table[0][below])) {
      return {};                                             //@ none
    }
    while (at[up[below]] >= depth) below = up[below];
    int fork = below;
    if (at[below] > depth) {
      fork = up.size();                                      //@ tie
      int above = up[below];                                 //@ tie
      up.push_back(above);                                   //@ tie
      at.push_back(depth);                                   //@ tie
      up[below] = fork;                                      //@ tie
    }
    up[next] = fork;                                         //@ hang
    at[next] = table[0][next];                               //@ hang
  }

  int count = up.size();
  vector<int> order(count);
  iota(order.begin(), order.end(), 0);
  sort(order.begin(), order.end(), [&](int a, int b) { return at[a] < at[b]; });
  for (int i = 0; i < n; i++) {
    vector<long long> part(count, -1);
    for (int v = i; v >= 0; v = up[v]) part[v] = at[v];
    for (int v : order) {
      if (part[v] < 0) part[v] = part[up[v]];
    }
    for (int j = 0; j < n; j++) {
      if (at[i] + at[j] - 2 * part[j] != table[i][j]) return {}; //@ check
    }
  }
  vector<vector<int>> pieces;
  for (int v = 1; v < count; v++) {
    pieces.push_back({up[v], v, (int)(at[v] - at[up[v]])});
  }
  return pieces;                                             //@ end
}
`,
      },
    },
    {
      id: 'until-they-part',
      name: 'Follow all ways until they part',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Two stations are separated at one fork only, and there they are compared once. Besides that, every station is looked at once more for each fork on its way, and these are fewer than n.',
      idea: [
        'Stand at station 0 and follow the ways to all others at the same time. At first they run together. For two stations x and y the common way is half of (way to x + way to y − way between x and y), because the sum contains it twice.',
        'Take any station of the group and call it the first. Compare it with all the others. **The smallest common way ends at the first fork**: here somebody leaves. Those who run along with the first one for longer go on together with it. From the rest take the next one as the first, until everybody belongs to a group.',
        'Each group then goes on by itself from this fork, in just the same way. A group of one goes straight to its station.',
        'The check comes along for free. If two stations are separated at a fork, their common way has to end exactly there. Compare this for every such pair, and no length of the table is left out.',
      ],
      right: 'All ways of a group run together up to the first fork, and there at least two directions go on. The first station takes one of them and somebody takes another, so its smallest common way ends right here. Who has more in common with it takes the same direction. So every step has only one possible result, and if something does not fit, no cable does. If all fits, take any two stations: both ways from 0 have the right length and part at the right place, so the way between them is right too.',
      use: 'When a tree has to be found from numbers about its leaves. Ask what happens first as seen from one of them, split into groups, and the same question comes again.',
      views: { cable: { type: 'graph', label: 'the cable so far' }, shared: { type: 'row', label: 'common way with the first' } },
      *steps({ table }) {
        const n = table.length, up = Array(n).fill(-1), at = [0, ...table[0].slice(1)], frames = [], pieces = []
        const both = (i, j) => (table[0][i] + table[0][j] - table[i][j]) / 2
        const snap = (marks, say, tone, paths = {}, cells = Array(n).fill(''), row = {}, vars = {}) => frames.push({ marks, say, up: [...up], at: [...at], shown: range(0, up.length), tone, paths, cells, row, vars })
        const pile = [[range(1, n), 0, 0]]
        let out = null
        while (pile.length && !out) {
          const [group, above, depth] = pile.pop(), first = group[0]
          if (group.length === 1) {
            const end = table[0][first]
            if (end <= depth) { snap(['alone', 'short'], `The way to ${first} has the length ${end}, so it ends at ${above} already. A station on the way is not an end. No cable fits.`, { bad: [first], pair: [above] }); out = []; break }
            up[first] = above
            pieces.push([above, first, end - depth])
            snap(['alone', 'piece'], above ? `${first} is alone. From ${above} it is ${end} − ${depth} = ${end - depth}.` : `There is only station ${first}. One piece of ${end} leads to it.`, { now: [first], pair: [above] }, { now: [[above, first]] }, undefined, {}, { above, depth, end })
            continue
          }
          const cells = range(0, n).map((x) => (x === first ? 'first' : group.includes(x) ? both(first, x) : '')), end = Math.min(...group.slice(1).map((x) => both(first, x)))
          const row = { now: [first], pair: group.filter((x) => x !== first && both(first, x) === end) }
          const say = `Ways to ${list(group)}: compare ${first} with the others. The smallest common way is ${end}`
          if (end % 1) { snap(['common', 'odd'], `${say}. There can be no fork at half a centimetre, so no cable fits.`, { bad: group }, {}, cells, row); out = []; break }
          if (end <= depth) { snap(['common', 'fork', 'short'], `${say}, but they have come ${depth} already. So no cable fits.`, { bad: group }, {}, cells, row); out = []; break }
          const fork = up.length
          up.push(above)
          at.push(end)
          pieces.push([above, fork, end - depth])
          snap(['common', 'fork', 'piece'], `${say}. So fork ${fork} is there, ${depth ? `${end} − ${depth} = ${end - depth} behind ${above}` : `${end} from station 0`}.`, { now: [fork], pair: group }, { now: [[above, fork]] }, cells, row, { above, depth, end })
          const groups = []
          for (let rest = group; rest.length && !out;) {
            const lead = rest[0], together = rest.filter((x) => x === lead || both(lead, x) > end)
            rest = rest.filter((x) => !together.includes(x))
            groups.push(together)
            pile.push([together, fork, end])
            const wrong = together.flatMap((x) => rest.map((y) => [x, y])).find(([x, y]) => both(x, y) !== end)
            if (wrong) { snap(['split', 'check'], `${wrong[0]} and ${wrong[1]} part here after ${end}, but by the table their common way is ${both(...wrong)}. So no cable fits.`, { bad: wrong, now: [fork] }); out = [] }
          }
          if (!out) snap(['split', 'wait'], `Here they part: ${groups.map((g) => list(g)).join(' | ')}. ${group.length > 2 ? `Every two that part here have a common way of exactly ${end}.` : `Their common way is exactly ${end}.`}`, { now: [fork], ...Object.fromEntries(['pair', 'kept', 'good'].map((k, i) => [k, groups[i] ?? []])) })
        }
        if (!out) { out = pieces; snap('end', `Every station is connected, and each pair was compared. The cable has ${pieces.length} ${pieces.length === 1 ? 'piece' : 'pieces'}.`, { good: range(0, up.length) }) }
        const pos = spread(n, up)
        for (const f of frames) yield { at: f.marks, say: f.say, vars: f.vars, cable: shape(f.up, f.at, f.shown, pos, f.tone, f.paths), shared: { cells: f.cells, tone: f.row } }
        return out
      },
      code: {
        python: `
def find_cable(table):
    def twice(i, j):
        return table[0][i] + table[0][j] - table[i][j]

    n = count = len(table)
    pieces, pile = [], [(list(range(1, n)), 0, 0)]
    while pile:
        group, above, depth = pile.pop()
        first, alone = group[0], len(group) == 1
        if alone:
            here, end = first, table[0][first]               #@ alone
        else:
            common = min(twice(first, x) for x in group[1:]) #@ common
            if common % 2:
                return []                                    #@ odd
            here, end = count, common // 2                   #@ fork
            count += 1                                       #@ fork
        if end <= depth:
            return []                                        #@ short
        pieces.append([above, here, end - depth])            #@ piece
        rest = [] if alone else group
        while rest:
            lead = rest[0]
            together = [x for x in rest if x == lead or twice(lead, x) > common] #@ split
            rest = [x for x in rest if x != lead and twice(lead, x) <= common] #@ split
            if any(twice(x, y) != common for x in together for y in rest):
                return []                                    #@ check
            pile.append((together, here, end))               #@ wait
    return pieces                                            #@ end
`,
        js: `
function findCable(table) {
  const twice = (i, j) => table[0][i] + table[0][j] - table[i][j];
  const n = table.length, pieces = [];
  const pile = [[Array.from({ length: n - 1 }, (_, i) => i + 1), 0, 0]];
  let count = n;
  while (pile.length > 0) {
    const [group, above, depth] = pile.pop();
    const first = group[0], alone = group.length === 1;
    let here = first, end = table[0][first], common = 0;     //@ alone
    if (!alone) {
      common = Infinity;
      for (const x of group) {
        if (x !== first) common = Math.min(common, twice(first, x)); //@ common
      }
      if (common % 2) return [];                             //@ odd
      here = count++;                                        //@ fork
      end = common / 2;                                      //@ fork
    }
    if (end <= depth) return [];                             //@ short
    pieces.push([above, here, end - depth]);                 //@ piece
    let rest = alone ? [] : group;
    while (rest.length > 0) {
      const lead = rest[0], together = [], others = [];
      for (const x of rest) {
        (x === lead || twice(lead, x) > common ? together : others).push(x); //@ split
      }
      for (const x of together) {
        for (const y of others) if (twice(x, y) !== common) return []; //@ check
      }
      pile.push([together, here, end]);                      //@ wait
      rest = others;
    }
  }
  return pieces;                                             //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static long twice(int[][] table, int i, int j) {
    return (long) table[0][i] + table[0][j] - table[i][j];
  }

  static int[][] findCable(int[][] table) {
    int n = table.length, count = n;
    List<int[]> pieces = new ArrayList<>();
    Deque<List<Integer>> groups = new ArrayDeque<>();
    Deque<int[]> starts = new ArrayDeque<>();
    List<Integer> all = new ArrayList<>();
    for (int i = 1; i < n; i++) all.add(i);
    groups.push(all);
    starts.push(new int[] {0, 0});
    while (!groups.isEmpty()) {
      List<Integer> group = groups.pop();
      int[] start = starts.pop();
      int above = start[0], depth = start[1], first = group.get(0);
      boolean alone = group.size() == 1;
      int here = first, end = table[0][first];               //@ alone
      long common = Long.MAX_VALUE;
      if (!alone) {
        for (int x : group) {
          if (x != first) common = Math.min(common, twice(table, first, x)); //@ common
        }
        if (common % 2 != 0) return new int[0][];            //@ odd
        here = count++;                                      //@ fork
        end = (int) (common / 2);                            //@ fork
      }
      if (end <= depth) return new int[0][];                 //@ short
      pieces.add(new int[] {above, here, end - depth});      //@ piece
      List<Integer> rest = alone ? new ArrayList<>() : group;
      while (!rest.isEmpty()) {
        int lead = rest.get(0);
        List<Integer> together = new ArrayList<>(), others = new ArrayList<>();
        for (int x : rest) {
          (x == lead || twice(table, lead, x) > common ? together : others).add(x); //@ split
        }
        for (int x : together) {
          for (int y : others) if (twice(table, x, y) != common) return new int[0][]; //@ check
        }
        groups.push(together);                               //@ wait
        starts.push(new int[] {here, end});                  //@ wait
        rest = others;
      }
    }
    return pieces.toArray(new int[0][]);                     //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

struct Part {
  vector<int> group;
  int above, depth;
};

vector<vector<int>> findCable(vector<vector<int>> table) {
  auto twice = [&](int i, int j) {
    return (long long)table[0][i] + table[0][j] - table[i][j];
  };
  int n = table.size(), count = n;
  vector<vector<int>> pieces;
  vector<Part> pile(1);
  for (int i = 1; i < n; i++) pile[0].group.push_back(i);
  pile[0].above = pile[0].depth = 0;
  while (!pile.empty()) {
    auto [group, above, depth] = pile.back();
    pile.pop_back();
    bool alone = group.size() == 1;
    int first = group[0], here = first, end = table[0][first]; //@ alone
    long long common = LLONG_MAX;
    if (!alone) {
      for (int x : group) {
        if (x != first) common = min(common, twice(first, x)); //@ common
      }
      if (common % 2 != 0) return {};                        //@ odd
      here = count++;                                        //@ fork
      end = common / 2;                                      //@ fork
    }
    if (end <= depth) return {};                             //@ short
    pieces.push_back({above, here, end - depth});            //@ piece
    vector<int> rest;
    if (!alone) rest = group;
    while (!rest.empty()) {
      int lead = rest[0];
      vector<int> together, others;
      for (int x : rest) {
        (x == lead || twice(lead, x) > common ? together : others).push_back(x); //@ split
      }
      for (int x : together) {
        for (int y : others) if (twice(x, y) != common) return {}; //@ check
      }
      pile.push_back({together, here, end});                 //@ wait
      rest = others;
    }
  }
  return pieces;                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'No check at the end',
      js: `
function findCable(table) {
  const n = table.length, up = new Array(n).fill(-1), at = new Array(n).fill(0);
  up[1] = 0; at[1] = table[0][1];
  for (let next = 2; next < n; next++) {
    let twice = 0, below = 0;
    for (let j = 1; j < next; j++) {
      const shared = table[0][next] + table[0][j] - table[next][j];
      if (shared > twice) { twice = shared; below = j; }
    }
    const depth = twice / 2;
    if (twice % 2 || !below || depth >= Math.min(table[0][next], table[0][below])) return [];
    while (at[up[below]] >= depth) below = up[below];
    let fork = below;
    if (at[below] > depth) { fork = up.length; up.push(up[below]); at.push(depth); up[below] = fork; }
    up[next] = fork; at[next] = table[0][next];
  }
  return up.map((u, v) => [u, v, at[v] - at[u]]).slice(1);
}
`,
    },
    {
      name: 'Rounds half a centimetre',
      js: `
function findCable(table) {
  const half = (i, j) => Math.floor((table[0][i] + table[0][j] - table[i][j]) / 2);
  const n = table.length, pieces = [], pile = [[table.map((_, i) => i).slice(1), 0, 0]];
  let count = n;
  while (pile.length) {
    const [group, above, depth] = pile.pop(), first = group[0], alone = group.length === 1;
    const end = alone ? table[0][first] : Math.min(...group.slice(1).map((x) => half(first, x)));
    if (end <= depth) return [];
    const here = alone ? first : count++;
    pieces.push([above, here, end - depth]);
    for (let rest = alone ? [] : group; rest.length;) {
      const lead = rest[0], together = rest.filter((x) => x === lead || half(lead, x) > end);
      rest = rest.filter((x) => !together.includes(x));
      if (together.some((x) => rest.some((y) => half(x, y) !== end))) return [];
      pile.push([together, here, end]);
    }
  }
  return pieces;
}
`,
    },
    {
      name: 'Accepts pieces of length 0',
      js: `
function findCable(table) {
  const twice = (i, j) => table[0][i] + table[0][j] - table[i][j];
  const n = table.length, pieces = [], pile = [[table.map((_, i) => i).slice(1), 0, 0]];
  let count = n;
  while (pile.length) {
    const [group, above, depth] = pile.pop(), first = group[0], alone = group.length === 1;
    const common = alone ? 2 * table[0][first] : Math.min(...group.slice(1).map((x) => twice(first, x)));
    if (common % 2 || common / 2 < depth) return [];
    const here = alone ? first : count++;
    pieces.push([above, here, common / 2 - depth]);
    for (let rest = alone ? [] : group; rest.length;) {
      const lead = rest[0], together = rest.filter((x) => x === lead || twice(lead, x) > common);
      rest = rest.filter((x) => !together.includes(x));
      if (together.some((x) => rest.some((y) => twice(x, y) !== common))) return [];
      pile.push([together, here, common / 2]);
    }
  }
  return pieces;
}
`,
    },
    {
      name: 'A new fork for every station',
      js: `
function findCable(table) {
  const n = table.length, up = new Array(n).fill(-1), at = new Array(n).fill(0);
  up[1] = 0; at[1] = table[0][1];
  for (let next = 2; next < n; next++) {
    let twice = 0, below = 0;
    for (let j = 1; j < next; j++) {
      const shared = table[0][next] + table[0][j] - table[next][j];
      if (shared > twice) { twice = shared; below = j; }
    }
    const depth = twice / 2;
    if (twice % 2 || !below || depth >= Math.min(table[0][next], table[0][below])) return [];
    while (at[up[below]] >= depth) below = up[below];
    const fork = up.length;
    up.push(up[below]); at.push(depth); up[below] = fork;
    up[next] = fork; at[next] = table[0][next];
  }
  for (let i = 0; i < n; i++) {
    const way = new Set();
    for (let v = i; v >= 0; v = up[v]) way.add(v);
    for (let j = 0; j < n; j++) {
      let v = j;
      while (!way.has(v)) v = up[v];
      if (at[i] + at[j] - 2 * at[v] !== table[i][j]) return [];
    }
  }
  return up.map((u, v) => [u, v, at[v] - at[u]]).slice(1);
}
`,
    },
    {
      name: 'Joins the closest two first',
      js: `
function findCable(table) {
  const n = table.length, far = table.map((row) => [...row]), pieces = [];
  let live = table.map((_, i) => i), count = n;
  while (live.length > 2) {
    let a = live[0], b = live[1];
    for (const i of live) for (const j of live) if (i < j && far[i][j] < far[a][b]) { a = i; b = j; }
    const other = live.find((x) => x !== a && x !== b);
    const toA = (far[a][b] + far[a][other] - far[b][other]) / 2, fork = count++;
    live = live.filter((x) => x !== a && x !== b);
    far[fork] = [];
    for (const x of live) far[fork][x] = far[x][fork] = (far[a][x] + far[b][x] - far[a][b]) / 2;
    pieces.push([fork, a, toA], [fork, b, far[a][b] - toA]);
    live.push(fork);
  }
  pieces.push([live[0], live[1], far[live[0]][live[1]]]);
  return pieces.every(([, , x]) => x >= 1 && Number.isInteger(x)) ? pieces : [];
}
`,
    },
    {
      name: 'Compares only with the station before',
      js: `
function findCable(table) {
  const n = table.length, up = new Array(n).fill(-1), at = new Array(n).fill(0);
  up[1] = 0; at[1] = table[0][1];
  for (let next = 2; next < n; next++) {
    let below = next - 1;
    const twice = table[0][next] + table[0][below] - table[next][below], depth = twice / 2;
    if (twice % 2 || depth <= 0 || depth >= Math.min(table[0][next], table[0][below])) return [];
    while (at[up[below]] >= depth) below = up[below];
    let fork = below;
    if (at[below] > depth) { fork = up.length; up.push(up[below]); at.push(depth); up[below] = fork; }
    up[next] = fork; at[next] = table[0][next];
  }
  for (let i = 0; i < n; i++) {
    const way = new Set();
    for (let v = i; v >= 0; v = up[v]) way.add(v);
    for (let j = 0; j < n; j++) {
      let v = j;
      while (!way.has(v)) v = up[v];
      if (at[i] + at[j] - 2 * at[v] !== table[i][j]) return [];
    }
  }
  return up.map((u, v) => [u, v, at[v] - at[u]]).slice(1);
}
`,
    },
    {
      name: 'Adds in 32 bits',
      js: `
function findCable(table) {
  const twice = (i, j) => (table[0][i] + table[0][j] - table[i][j]) | 0;
  const n = table.length, pieces = [], pile = [[table.map((_, i) => i).slice(1), 0, 0]];
  let count = n;
  while (pile.length) {
    const [group, above, depth] = pile.pop(), first = group[0], alone = group.length === 1;
    const common = alone ? 0 : Math.min(...group.slice(1).map((x) => twice(first, x)));
    const end = alone ? table[0][first] : common / 2;
    if (common % 2 || end <= depth) return [];
    const here = alone ? first : count++;
    pieces.push([above, here, end - depth]);
    for (let rest = alone ? [] : group; rest.length;) {
      const lead = rest[0], together = rest.filter((x) => x === lead || twice(lead, x) > common);
      rest = rest.filter((x) => !together.includes(x));
      if (together.some((x) => rest.some((y) => twice(x, y) !== common))) return [];
      pile.push([together, here, end]);
    }
  }
  return pieces;
}
`,
    },
  ],
  mistakes: [
    { title: 'Joining the closest two first', text: 'Two stations with short ends can be close to each other although a fork lies between them. What counts is how long their ways run together as seen from a third station.', wrong: 'Joins the closest two first', shows: { table: [[0, 9, 5, 12], [9, 0, 10, 17], [5, 10, 0, 9], [12, 17, 9, 0]] } },
    { title: 'Two forks at the same point', text: 'More than three pieces can meet at one fork. If you make a new one each time, a piece of length 0 lies between two of them.', wrong: 'A new fork for every station', shows: { table: [[0, 3, 5, 6], [3, 0, 6, 7], [5, 6, 0, 9], [6, 7, 9, 0]] } },
    { title: 'A plan from a wrong table', text: 'With n stations the plan has at most 2n − 3 pieces, but the table has n(n − 1)/2 lengths. Most of them are not needed for building, so you have to compare them.', wrong: 'No check at the end', shows: { table: [[0, 6, 6, 8], [6, 0, 8, 6], [6, 8, 0, 6], [8, 6, 6, 0]] } },
    { title: 'Forgetting that stations are ends', text: 'If 1 lies exactly on the way from 0 to 2, all lengths add up nicely. But then two pieces would leave station 1, or one of them would have length 0.', wrong: 'Accepts pieces of length 0', shows: { table: [[0, 4, 10], [4, 0, 6], [10, 6, 0]] } },
  ],
  questions: [
    { q: 'Can two different cables have the same table?', a: 'No. The table fixes how long any two ways run together, and with that every fork and every piece. Only the numbers of the forks can be different.' },
    { q: 'Could you say yes or no without drawing a plan?', a: 'Yes. Each three stations need an even sum, and any two of their lengths must add up to more than the third. Each four can be paired in three ways. Add the two lengths of each pairing: the two largest sums have to be equal. That takes far more looks, though.' },
    { q: 'Where is this used?', a: 'In biology. The more two species differ in their genes, the longer ago their lines parted. From a table of such differences one draws their family tree. Real numbers never fit exactly, so there one looks for the tree that fits well.' },
    { q: 'Why does it have to be station 0?', a: 'It does not. Every station works, and the same cable comes out. You only need one fixed point from which you look at all the others.' },
  ],
  related: ['does-the-table-of-distances-hold', 'rebuild-a-tree-from-two-walks', 'is-this-network-a-tree'],
}
