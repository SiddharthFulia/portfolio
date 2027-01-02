const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const name = ([x, y]) => `(${x}, ${y})`.replaceAll('-', '−')
const fenceName = (f) => `from ${name(f)} to ${name(f.slice(2))}`
const many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`
// The left end first, of an upright fence the lower one
const lined = (fences) => fences.map(([a, b, c, d]) => (a < c || (a === c && b < d) ? [a, b, c, d] : [c, d, a, b]))
// Above 0: (x, y) lies above the fence
const side = (f, x, y) => (f[2] - f[0]) * (y - f[1]) - (f[3] - f[1]) * (x - f[0])
const before = (p, q) => p[0] < q[0] || (p[0] === q[0] && p[1] < q[1])
const higher = (f, g) => (before(f, g) ? (side(f, g[0], g[1]) || side(f, g[2], g[3])) < 0 : (side(g, f[0], f[1]) || side(g, f[2], f[3])) > 0)
const nearest = (line, p) => line.reduce((best, f, i) => (before(f, p) && before(p, f.slice(2)) && side(f, ...p) > 0 && (best < 0 || higher(f, line[best])) ? i : best), -1)
const on = (f, p) => side(f, ...p) === 0 && !before(p, f) && !before(f.slice(2), p)
// Do two fences keep apart, or meet only at an end of both?
function apart(f, g) {
  const a = [f.slice(0, 2), f.slice(2)], b = [g.slice(0, 2), g.slice(2)], same = a.flatMap((p) => b.filter((q) => p[0] === q[0] && p[1] === q[1])).length
  if (same === 2) return false
  const touch = a.filter((p) => on(g, p)).length + b.filter((p) => on(f, p)).length
  if (same === 1) return touch === 2
  return !touch && !(side(f, ...b[0]) > 0 !== side(f, ...b[1]) > 0 && side(g, ...a[0]) > 0 !== side(g, ...a[1]) > 0)
}
// The ends, the fences as pairs of them, and the points that are asked for
function land({ fences, points }) {
  const line = lined(fences), ends = [...new Map(line.flatMap((f) => [f.slice(0, 2), f.slice(2)]).map((p) => [p.join(), p])).values()].sort((p, q) => p[0] - q[0] || p[1] - q[1])
  const number = new Map(ends.map((p, i) => [p.join(), i]))
  return { line, ends, points, pairs: line.map((f) => [number.get(f.slice(0, 2).join()), number.get(f.slice(2).join())]) }
}
const picture = ({ ends, points, pairs }, lit = {}, tone = {}, asked = {}) => {
  const of = (i) => Object.keys(lit).find((t) => lit[t].includes(i)) ?? 'kept', marked = Object.values(asked).flat(), tones = { kept: range(0, ends.length).filter((i) => !Object.values(tone).flat().includes(i)), good: range(0, points.length).filter((i) => !marked.includes(i)).map((i) => i + ends.length) }
  for (const [t, list] of [...Object.entries(tone), ...Object.entries(asked).map(([t, l]) => [t, l.map((i) => i + ends.length)])]) tones[t] = [...(tones[t] ?? []), ...list]
  return { points: [...ends, ...points], lines: pairs.map(([a, b], i) => [a, b, of(i)]), tone: tones }
}
const finder = (field) => (f) => { while (field[f] !== f) f = field[f]; return f }
const firsts = (list) => list.map((v) => list.indexOf(v))
// The walks along the fences as in the first way: 2i goes along fence i to the right, 2i + 1 back to the left
function borders(line) {
  const ways = line.flatMap(([a, b, c, d], i) => [[a, b, Math.atan2(d - b, c - a), 2 * i], [c, d, Math.atan2(b - d, a - c), 2 * i + 1]]).sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2]), after = [], border = ways.map(() => 0), field = [0], walks = []
  for (const w of ways) { const own = ways.filter((v) => v[0] === w[0] && v[1] === w[1]); after[w[3] ^ 1] = own.at(own.indexOf(w) - 1)[3] }
  for (let start = 0; start < ways.length; start++) {
    if (border[start]) continue
    const walk = []
    for (let way = start; !border[way]; way = after[way]) { border[way] = field.length; walk.push(way) }
    field.push(field.length); walks.push(walk)
  }
  return { border, field, walks }
}
// The answer, for the steps of the question
function firstHomes({ line, ends, points, pairs }) {
  const { border, field } = borders(line), find = finder(field), down = (p) => { const low = nearest(line, p); return low < 0 ? 0 : border[2 * low] }
  for (const [e, p] of ends.entries()) if (!pairs.some(([, b]) => b === e)) field[find(border[2 * pairs.flatMap(([a], i) => (a === e ? [i] : [])).reduce((a, b) => (higher(line[b], line[a]) ? b : a))])] = find(down(p))
  return firsts(points.map((p) => find(down(p))))
}
const LAND = { type: 'plane', label: 'the fences and the points' }
const HOME = { type: 'row', label: 'field of each point' }

// n fences of a bent net in which some are missing, with points in its meshes
function net(r, n) {
  const w = Math.ceil(Math.sqrt(n / 1.3)) + 1, step = Math.floor(2000000 / (w + 2)), base = Math.floor(1.5 * step) - 1000000, off = Math.floor(step / 5), fences = [], points = []
  const spot = range(0, w).map((i) => range(0, w).map((j) => [base + i * step + r.int(-off, off), base + j * step + r.int(-off, off)]))
  let left = 2 * w * (w - 1)
  for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) for (const q of [spot[i + 1]?.[j], spot[i][j + 1]]) if (q && r.int(1, left--) <= n - fences.length) fences.push(r.int(0, 1) ? [...spot[i][j], ...q] : [...q, ...spot[i][j]])
  for (let k = Math.min(2 * n, 100000); k; k--) points.push(range(0, 2).map(() => base + r.int(-1, w - 1) * step + Math.floor(step / 2) + r.int(-off, off)))
  return { fences, points }
}
// Shelves from wall to wall, one above the other. On the right the wall has holes
function shelves(n) {
  const k = Math.ceil(n / 2.6) + 2, gap = Math.floor(1800000 / k), at = (i) => i * gap - 920000, fences = [], m = Math.min(2 * n, 100000)
  for (let i = 0; i < k; i++) {
    fences.push([-950000, at(i), 950000, at(i) + 38000], [-950000, at(i), -950000, at(i + 1)])
    if ((i * 7919) % 3) fences.push([950000, at(i) + 38000, 950000, at(i + 1) + 38000])
  }
  return { fences: fences.slice(0, n), points: range(0, m).map((i) => { const x = ((i * 48271) % 1800000) - 900000, s = k - 3 - ((i * 7907) % Math.ceil(k / 2)); return [x, at(s) + Math.floor((38000 * (x + 950000)) / 1900000) + Math.ceil(gap / 2)] }) }
}
// Squares in squares
function nested(r, n) {
  const k = Math.max(1, Math.floor(n / 4)), g = Math.floor(990000 / (k + 1))
  return {
    fences: range(0, k).flatMap((i) => { const h = (i + 1) * g; return [[-h, -h, h, -h], [h, h, h, -h], [h, h, -h, h], [-h, -h, -h, h]] }),
    points: range(0, Math.min(2 * n, 100000)).map(() => { const h = r.int(0, k) * g + (g >> 1), v = r.int(-h, h); return r.pick([[h, v], [-h, v], [v, h], [v, -h]]) }),
  }
}
// Many small triangles, each of them an island
function islands(r, n) {
  const k = Math.max(1, Math.floor(n / 3)), w = Math.ceil(Math.sqrt(k)), step = Math.floor(2000000 / w), e = Math.floor(step / 10), at = (i) => [(i % w) * step - 1000000, Math.floor(i / w) * step - 1000000]
  return {
    fences: range(0, k).flatMap((i) => { const [x, y] = at(i), c = [[2, 2], [8, 3], [5, 8]].map(([u, v]) => [x + u * e + r.int(0, e), y + v * e + r.int(0, e)]); return c.map((p, j) => [...p, ...c[(j + 1) % 3]]) }),
    points: range(0, Math.min(2 * n, 100000)).map(() => { const [x, y] = at(r.int(0, k - 1)); return r.int(0, 1) ? [x + 5 * e + r.int(0, e), y + 5 * e + r.int(0, e)] : [x + r.int(0, e), y + r.int(0, 9 * e)] }),
  }
}

export default {
  rank: 30035,
  title: 'Which points lie in the same field',
  known: ['planar point location'],
  also: ['point location in a planar subdivision', 'faces of a planar graph', 'connected regions between line segments'],
  level: 'very hard',
  sections: ['search-trees', 'offline-methods'],
  parts: { geometry: 'point-in-polygon' },
  tags: ['geometry', 'sweep line', 'binary search', 'union-find'],
  topics: [],
  about: 'Straight fences divide the land into fields. Find out for many points at once which of them lie in the same field.',

  task: [
    'Straight fences stand on a wide piece of land. Each row of `fences` is `[x1, y1, x2, y2]`, the two ends of one fence. Two fences share at most one place, and that is an end of both.',
    'Two points lie in the same field if you can walk from one to the other without crossing a fence. Where two fences share an end, nobody gets through.',
    'Return for each of the `points` the smallest number of a point in the same field, counted from 0. That can be the point itself. No point lies on a fence.',
  ],
  call: {
    name: 'sameField',
    takes: {
      fences: { type: 'int[][]', wide: 4, label: 'Fences', min: -1000000, max: 1000000, least: 0, upTo: 50000, most: 12 },
      points: { type: 'int[][]', wide: 2, label: 'Points', min: -1000000, max: 1000000, least: 1, upTo: 100000, most: 6 },
    },
    gives: 'int[]',
    valid({ fences, points }) {
      if (fences.some(([a, b, c, d]) => a === c && b === d)) return 'The two ends of a fence have to be different places.'
      if (fences.length > 400) return
      const line = lined(fences)
      if (line.some((f, i) => line.slice(0, i).some((g) => !apart(f, g)))) return 'Two fences may only meet at an end of both, and must not cross.'
      if (points.some((p) => line.some((f) => on(f, p)))) return 'No point may lie on a fence.'
    },
  },
  examples: [
    { in: { fences: [[2, 11, 0, 2], [0, 2, 13, 0], [0, 2, 5, 5], [14, 10, 2, 11], [13, 0, 14, 10], [8, 3, 12, 4], [12, 4, 10, 8], [10, 8, 8, 3]], points: [[4, 9], [6, 2], [10, 5], [17, 5]] }, out: [0, 0, 2, 3], why: 'The fence to (5, 5) ends in the middle of the field, so you can walk round it from (4, 9) to (6, 2). The point (10, 5) lies in a field of its own, like an island in the large one.' },
    { in: { fences: [[0, 0, 0, 6], [5, 3, 0, 6], [0, 0, 5, 3], [10, 0, 10, 6], [5, 3, 10, 6], [10, 0, 5, 3]], points: [[2, 3], [8, 3], [5, 7], [5, -1]] }, out: [0, 1, 2, 2], why: 'The two fields touch only in (5, 3), and nobody gets through there. The last two points lie outside, and you can walk round everything from one to the other.' },
    { in: { fences: [[8, 1, 2, 1], [2, 1, 2, 7], [2, 7, 8, 7]], points: [[5, 4], [11, 4]] }, out: [0, 0], why: 'Three sides of a square do not close a field. The right side is open.' },
  ],
  limits: [
    { is: 'Up to 50,000 fences', so: 'Following the fences round every field is quick. Looking through all of them for each single point is not.' },
    { is: 'Up to 100,000 points', so: 'Together with the fences that makes 5 billion looks. All points are known from the beginning, so you may take them in any order.' },
    { is: 'x and y from -1,000,000 to 1,000,000', so: 'Whether a point lies above a fence needs products up to 8,000,000,000,000. That does not fit into 32 bits.' },
  ],
  hints: [
    'Nobody tells you which fences belong to a field. But each fence has a field on each of its two sides. What do you need to know about a point to name its field?',
    'The nearest fence below it is enough. Imagine an upright line that moves over the land from left to right. Which fences does it cross, in which order, and when does this order change?',
    'Between two neighbours on the line lies a gap, and it belongs to one field. The order changes only at the ends of fences. Which gaps are new there, which go on, and when do two gaps turn out to be the same field?',
  ],
  asks: {
    views: { land: LAND },
    *steps(input) {
      const s = land(input), home = firstHomes(s), groups = [...new Set(home)], tones = ['good', 'now', 'pair', 'bad']
      yield { say: `${many(s.line.length, 'fence')} and ${many(s.points.length, 'point')}. Nobody has told you which fences belong to one field.`, land: picture(s) }
      const loose = s.ends.findIndex((_, i) => s.pairs.filter((p) => p.includes(i)).length === 1)
      yield { say: `At ${name(s.ends[loose])} a fence ends in the middle of nowhere. It divides nothing, because you can walk round its end.`, land: picture(s, { now: s.pairs.flatMap((p, i) => (p.includes(loose) ? [i] : [])) }, { now: [loose] }) }
      yield { say: `The points lie in ${many(groups.length, 'different field')}. Each of them is named after its first point, so the answer is ${home.join(', ')}.`, land: picture(s, {}, {}, Object.fromEntries(groups.slice(0, 4).map((g, k) => [tones[k], home.flatMap((h, i) => (h === g ? [i] : []))]))) }
    },
  },
  hidden: [
    { name: 'No fence at all', in: { fences: [], points: [[3, 3], [-4, 0], [3, 3]] }, breaks: 'Expecting at least one fence. Without any, all points lie in the open land.' },
    { name: 'One single point', in: { fences: [[-2, 0, 3, 0], [3, 0, 0, 4], [0, 4, -2, 0]], points: [[0, 2]] }, breaks: 'Expecting at least two points. A single one is always the first of its field.' },
    { name: 'One single fence', in: { fences: [[0, 0, 6, 4]], points: [[2, 5], [4, 0], [9, 9]] }, breaks: 'Taking the two sides of a fence for two fields. You can walk round both ends.', catches: ['Looks only at the fence right below', 'Counts the fences below, odd or even'] },
    { name: 'A field in a field in a field', in: { fences: [[0, 0, 20, 1], [20, 1, 9, 20], [9, 20, 0, 0], [4, 3, 15, 3], [15, 3, 9, 15], [9, 15, 4, 3], [7, 5, 12, 5], [12, 5, 9, 10], [9, 10, 7, 5]], points: [[9, 7], [9, 12], [9, 17], [9, 4], [9, 2], [0, 20]] }, breaks: 'Two kinds of ground, inside and outside. Here there are four fields, one in the other.', catches: ['Numbers the fields instead of naming a point', 'Counts the fences below, odd or even', 'Looks only at the fence right below'] },
    { name: 'Four fields round one place', in: { fences: [[5, 5, 10, 10], [5, 5, 10, 0], [5, 5, 0, 10], [5, 5, 0, 0], [0, 0, 0, 10], [10, 10, 0, 10], [10, 0, 10, 10], [0, 0, 10, 0]], points: [[1, 5], [5, 9], [9, 5], [5, 1], [5, 12], [-3, 5]] }, breaks: 'Taking the fences at one end in the order of the list. They have to be sorted round that end.', catches: ['Takes the fences at an end as they are given'] },
    { name: 'Two rooms with a wall between them', in: { fences: [[0, 0, 6, 0], [6, 0, 12, 0], [0, 8, 6, 8], [6, 8, 12, 8], [0, 0, 0, 8], [6, 0, 6, 8], [12, 0, 12, 8]], points: [[3, 4], [9, 4], [6, 11], [6, -2], [0, 9]] }, breaks: 'Upright fences. They lie above or below nothing, and still they divide the two rooms.', catches: ['Leaves out the upright fences'] },
    { name: 'A snail', in: { fences: [[0, 0, 20, 0], [20, 0, 20, 18], [20, 18, 4, 18], [4, 18, 4, 5], [4, 5, 15, 5], [15, 5, 15, 13], [15, 13, 9, 13], [9, 13, 9, 9]], points: [[12, 9], [6, 10], [17, 9], [10, 2], [2, 9], [10, 30]] }, breaks: 'A path that winds into the middle. It is open, so all of it belongs to the land outside.', catches: ['Looks only at the fence right below', 'Never makes one field out of two gaps'] },
    { name: 'A needle of a field', in: { fences: [[-1000000, -1000000, 1000000, 999999], [999999, 1000000, -1000000, -999999], [-1000000, -999999, -1000000, -1000000], [1000000, 999999, 999999, 1000000]], points: [[500000, 500000], [0, -1], [0, 0], [0, 2], [-999999, -999999], [-1000000, 1000000], [1000000, -1000000]] }, breaks: 'Products in 32 bits. The field is almost 3 million long and about 1 wide.' },
    { name: 'Two fences a hair apart', in: { fences: [[-1000000, 900000, 999999, 900001], [-1000000, 900000, 1000000, 900001], [999999, 900001, 1000000, 900001], [-1000000, -900000, 1000000, -899999], [-1000000, -900000, 999999, -899999], [999999, -899999, 1000000, -899999]], points: [[-999999, 900001], [-999999, -899999], [0, 0]] }, breaks: 'Comparing rounded heights. Right behind their common end, two fences are less than a billionth apart, and only the upper one counts.' },
    { name: 'The upper fence comes first', in: { fences: [[-1000000, 900000, 1000000, 900050], [-1000000, 900000, 1000000, 900000], [1000000, 900000, 1000000, 900050], [-1000000, -900050, 1000000, -900050], [-1000000, -900050, 1000000, -900000], [1000000, -900050, 1000000, -900000]], points: [[0, 0], [0, 900010], [999999, 900049], [0, -900040], [999999, -900001], [0, 900026]] }, breaks: 'Sorting fences that begin together by their heights a tiny step further on. There both heights are rounded to the same number.' },
    { name: 'By chance, three hundred fences', size: 300, make: 'random', breaks: 'Fields with many corners. Two gaps that seemed to be different often turn out to be the same field much later.', catches: ['Never makes one field out of two gaps', 'Looks only at the fence right below', 'Takes the fences at an end as they are given'] },
    { name: 'Largest size, shelves from wall to wall', size: 50000, make: 'worst', breaks: 'Comparing each point with all fences. Almost all of them lie below it, and each one is nearer than the one before.', catches: ['look-at-every-fence'] },
    { name: 'Largest size, a net with holes', size: 50000, make: 'random', breaks: 'Comparing each point with all fences, although only a few stand over the same place.', catches: ['look-at-every-fence: python, js, java', 'Never makes one field out of two gaps'], near: ['look-at-every-fence: cpp'] },
    { name: 'Largest size, squares in squares', size: 50000, make: (r, n) => nested(r, n), breaks: 'Comparing each point with all fences. Up to 25,000 of them are on the line at the same time.', catches: ['look-at-every-fence', 'Counts the fences below, odd or even', 'Leaves out the upright fences'] },
    { name: 'Largest size, thousands of islands', size: 50000, make: (r, n) => islands(r, n), breaks: 'Looking for the field around each island by comparing it with all fences.', catches: ['look-at-every-fence: python, js, java'], near: ['look-at-every-fence: cpp'] },
  ],
  random(r, n) {
    if (n) return net(r, n)
    const w = r.int(2, 4), h = r.int(2, 4), z = r.pick([2, 3]), far = r.pick([1, 1, 2]), keep = r.pick([60, 80, 100]), all = [], fences = [], points = []
    for (let x = 0; x <= w; x++) for (let y = 0; y <= h; y++) for (let u = 0; u <= far; u++) for (let v = -far; v <= far; v++) if ((u || v > 0) && x + u <= w && y + v >= 0 && y + v <= h) all.push([x * z, y * z, (x + u) * z, (y + v) * z])
    while (all.length && fences.length < 12) {
      const [f] = all.splice(r.int(0, all.length - 1), 1)
      if (r.int(1, 100) <= keep && fences.every((g) => apart(f, g))) fences.push(f)
    }
    for (let k = r.int(1, 6); k;) { const p = [r.int(-1, w * z + 1), r.int(-1, h * z + 1)]; if (!fences.some((f) => on(f, p))) { points.push(p); k-- } }
    return { fences: fences.map((f) => (r.int(0, 1) ? f : [f[2], f[3], f[0], f[1]])), points }
  },
  worst: (n) => shelves(n),

  approaches: [
    {
      id: 'look-at-every-fence',
      name: 'Walk along the fences, then look at all of them',
      time: 'O(n²)', space: 'O(n)',
      cost: 'Let n be the number of fences and points together. Each point, and each group of fences, looks for the nearest fence below it among all of them. For 50,000 fences and 100,000 points that makes more than 5 billion looks.',
      idea: [
        'Each fence has a left and a right side. Walk along it with the field on your left hand, and turn as far to the left as you can at each end. At last you are back where you began, and you have seen one whole border of this field.',
        'A group of fences can lie inside a field like an island. Then the field has two borders that no walk connects. So go to an end of the group from which nothing leads to the left, and look straight down: the nearest fence below shows the border around the island.',
        'For a point, do the same: the upper side of the nearest fence below it belongs to its field. If there is no fence below, it is the open land.',
      ],
      right: 'Between a point and the nearest fence below it there is no other fence, so both belong to the same field. A walk never leaves its field. And from the leftmost end of an island you can go straight down to the border that lies there, so the two borders belong to one field.',
      use: 'For a few thousand points. The walks are quick at any size and give the corners of each field in order, which is what you need to draw them or to compute their areas.',
      views: { land: LAND, border: { type: 'row', label: 'field at each border, border 0 is the open land' }, home: HOME },
      *steps(input) {
        const s = land(input), { line, points, pairs } = s, { border, field, walks } = borders(line), find = finder(field), home = points.map(() => '-'), row = () => ({ cells: field.map((_, f) => find(f)) })
        yield { at: 'turn', say: 'Sort the fences round each end. So you know at each end which fence comes next if you turn as far to the left as possible.', vars: {}, land: picture(s), border: { cells: [0] }, home: { cells: home } }
        for (const [k, walk] of walks.entries()) yield { at: 'walk', say: `Walk ${k + 1}, with the field on the left hand, passes ${many(walk.length, 'fence side')} and comes back to its beginning. That is border ${k + 1}.`, vars: {}, land: picture(s, { now: walk.map((way) => way >> 1) }), border: { cells: range(0, k + 2), tone: { now: [k + 1] } }, home: { cells: home } }
        for (const [e, p] of s.ends.entries()) {
          if (pairs.some(([, b]) => b === e)) continue
          const last = pairs.flatMap(([a], i) => (a === e ? [i] : [])).reduce((a, b) => (higher(line[b], line[a]) ? b : a)), low = nearest(line, p), k = border[2 * last], down = low < 0 ? 0 : border[2 * low]
          field[find(k)] = find(down)
          yield { at: ['below', 'island'], say: low < 0 ? `From ${name(p)} nothing leads to the left, and no fence lies below it. So border ${k} belongs to the open land.` : `From ${name(p)} nothing leads to the left. Below it lies the fence ${fenceName(line[low])}, with border ${down}. So borders ${k} and ${down} are one field.`, vars: {}, land: picture(s, { now: low < 0 ? [] : [low] }, { now: [e] }), border: { ...row(), tone: { now: [...new Set([k, down])] } }, home: { cells: [...home] } }
        }
        for (const [i, p] of points.entries()) {
          const low = nearest(line, p), down = low < 0 ? 0 : border[2 * low]
          home[i] = find(down)
          yield { at: ['below', 'field'], say: `${low < 0 ? `No fence lies below ${name(p)}. So it is` : `Below ${name(p)}, the nearest fence is the one ${fenceName(line[low])}. So the point lies`} in field ${home[i]}${home.indexOf(home[i]) < i ? `, like point ${home.indexOf(home[i])}` : ''}.`, vars: { i }, land: picture(s, { now: low < 0 ? [] : [low] }, {}, { now: [i] }), border: { ...row(), tone: { now: [down] } }, home: { cells: [...home], tone: { now: [i] } } }
        }
        return firsts(home)
      },
      code: {
        python: `
from math import atan2

def same_field(fences, points):
    # The left end comes first, of an upright fence the lower one.
    line = [tuple(min(f, f[2:] + f[:2])) for f in fences]

    def side(f, x, y):                   # above 0: (x, y) lies above the fence
        return (f[2] - f[0]) * (y - f[1]) - (f[3] - f[1]) * (x - f[0])

    def higher(f, g):                    # is f above g? Look where the later one begins
        if g[:2] <= f[:2]:
            return (side(g, f[0], f[1]) or side(g, f[2], f[3])) > 0
        return (side(f, g[0], g[1]) or side(f, g[2], g[3])) < 0

    # Walk 2i goes along fence i to the right, walk 2i + 1 goes back to the left.
    ends = {}
    for i, (a, b, c, d) in enumerate(line):
        ends.setdefault((a, b), []).append((atan2(d - b, c - a), 2 * i))
        ends.setdefault((c, d), []).append((atan2(b - d, a - c), 2 * i + 1))
    after = [0] * (2 * len(line))
    for ways in ends.values():
        ways.sort()                      #@ turn
        for k, (_, way) in enumerate(ways):                  #@ turn
            after[way ^ 1] = ways[k - 1][1]                  #@ turn

    # The border on the left hand of each walk. 0 stands for the open land.
    border, field = [0] * len(after), [0]
    for start in range(len(after)):
        if not border[start]:
            way = start                  #@ walk
            while not border[way]:       #@ walk
                border[way] = len(field) #@ walk
                way = after[way]         #@ walk
            field.append(len(field))     #@ walk

    def find(f):
        while field[f] != f:
            field[f] = field[field[f]]
            f = field[f]
        return f

    def below(x, y):                     # the border above the nearest fence below (x, y)
        best = -1
        for i, f in enumerate(line):     #@ below
            if f[:2] < (x, y) < f[2:] and side(f, x, y) > 0:                         #@ below
                if best < 0 or higher(f, line[best]):        #@ below
                    best = i
        return border[2 * best] if best >= 0 else 0          #@ below

    for (x, y), ways in ends.items():
        if all(way % 2 == 0 for _, way in ways):             # nothing leads to the left
            field[find(border[ways[-1][1]])] = find(below(x, y))                     #@ island

    first = {}
    return [first.setdefault(find(below(x, y)), i) for i, (x, y) in enumerate(points)]         #@ field
`,
        js: `
function sameField(fences, points) {
  // The left end comes first, of an upright fence the lower one.
  const line = fences.map(([a, b, c, d]) => {
    return a < c || (a === c && b < d) ? [a, b, c, d] : [c, d, a, b];
  });
  // Above 0: (x, y) lies above the fence.
  function side(f, x, y) {
    return (f[2] - f[0]) * (y - f[1]) - (f[3] - f[1]) * (x - f[0]);
  }
  // Is f above g? Look where the later one begins.
  function higher(f, g) {
    if (g[0] < f[0] || (g[0] === f[0] && g[1] <= f[1])) {
      return (side(g, f[0], f[1]) || side(g, f[2], f[3])) > 0;
    }
    return (side(f, g[0], g[1]) || side(f, g[2], g[3])) < 0;
  }

  // Walk 2i goes along fence i to the right, walk 2i + 1 goes back to the left.
  const ways = [];                       // x, y, direction, number
  line.forEach(([a, b, c, d], i) => {
    ways.push([a, b, Math.atan2(d - b, c - a), 2 * i]);
    ways.push([c, d, Math.atan2(b - d, a - c), 2 * i + 1]);
  });
  ways.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2]);                    //@ turn
  const after = [], alone = [];          // alone: ends from which nothing leads to the left
  for (let from = 0, to = 0; from < ways.length; from = to) {
    const [x, y] = ways[from];
    while (to < ways.length && ways[to][0] === x && ways[to][1] === y) to++;
    let left = false;
    for (let k = from; k < to; k++) {    //@ turn
      after[ways[k][3] ^ 1] = ways[k > from ? k - 1 : to - 1][3];                    //@ turn
      if (ways[k][3] % 2) left = true;
    }
    if (!left) alone.push(ways[to - 1]);
  }

  // The border on the left hand of each walk. 0 stands for the open land.
  const border = new Array(ways.length).fill(0), field = [0];
  for (let start = 0; start < ways.length; start++) {
    if (border[start]) continue;
    for (let way = start; !border[way]; way = after[way]) {  //@ walk
      border[way] = field.length;        //@ walk
    }
    field.push(field.length);            //@ walk
  }

  function find(f) {
    while (field[f] !== f) f = field[f] = field[field[f]];
    return f;
  }
  // The border above the nearest fence below (x, y).
  function below(x, y) {
    let best = -1;
    for (let i = 0; i < line.length; i++) {                  //@ below
      const f = line[i];
      if (x < f[0] || x > f[2]) continue;
      if ((x === f[0] && y < f[1]) || (x === f[2] && y > f[3])) continue;
      if (side(f, x, y) > 0 && (best < 0 || higher(f, line[best]))) best = i;        //@ below
    }
    return best < 0 ? 0 : border[2 * best];                  //@ below
  }

  for (const [x, y, , way] of alone) {   //@ island
    field[find(border[way])] = find(below(x, y));            //@ island
  }

  const first = new Map();
  return points.map(([x, y], i) => {
    const f = find(below(x, y));         //@ field
    if (!first.has(f)) first.set(f, i);  //@ field
    return first.get(f);                 //@ field
  });
}
`,
        java: `
import java.util.*;

class Solution {
  // Above 0: (x, y) lies above the fence.
  static long side(int[] f, int x, int y) {
    return (long) (f[2] - f[0]) * (y - f[1]) - (long) (f[3] - f[1]) * (x - f[0]);
  }

  // Below 0: f lies below g. Look where the later one begins.
  static int compare(int[] f, int[] g) {
    boolean first = f[0] < g[0] || f[0] == g[0] && f[1] <= g[1];
    int[] old = first ? f : g, late = first ? g : f;
    long s = side(old, late[0], late[1]);
    if (s == 0) s = side(old, late[2], late[3]);
    return Long.signum(first ? -s : s);
  }

  static int find(int[] field, int f) {
    while (field[f] != f) f = field[f] = field[field[f]];
    return f;
  }

  // The border above the nearest fence below (x, y).
  static int below(int[][] line, int[] border, int x, int y) {
    int best = -1;
    for (int i = 0; i < line.length; i++) {                  //@ below
      int[] f = line[i];
      if (x < f[0] || x > f[2] || x == f[0] && y < f[1] || x == f[2] && y > f[3]) continue;
      if (side(f, x, y) > 0 && (best < 0 || compare(line[best], f) < 0)) best = i;   //@ below
    }
    return best < 0 ? 0 : border[2 * best];                  //@ below
  }

  static int[] sameField(int[][] fences, int[][] points) {
    int n = fences.length;
    int[][] line = new int[n][];
    double[][] ways = new double[2 * n][];                   // x, y, direction, number
    for (int i = 0; i < n; i++) {
      int[] f = fences[i];
      // The left end comes first, of an upright fence the lower one.
      boolean turned = f[0] > f[2] || f[0] == f[2] && f[1] > f[3];
      line[i] = turned ? new int[] {f[2], f[3], f[0], f[1]} : f;
      int a = line[i][0], b = line[i][1], c = line[i][2], d = line[i][3];
      // Walk 2i goes along fence i to the right, walk 2i + 1 goes back to the left.
      ways[2 * i] = new double[] {a, b, Math.atan2(d - b, c - a), 2 * i};
      ways[2 * i + 1] = new double[] {c, d, Math.atan2(b - d, a - c), 2 * i + 1};
    }
    Arrays.sort(ways, Arrays::compare);  //@ turn
    int[] after = new int[2 * n];
    List<double[]> alone = new ArrayList<>();                // nothing leads to the left here
    for (int from = 0, to = 0; from < 2 * n; from = to) {
      double[] w = ways[from];
      while (to < 2 * n && ways[to][0] == w[0] && ways[to][1] == w[1]) to++;
      boolean left = false;
      for (int k = from; k < to; k++) {  //@ turn
        after[(int) ways[k][3] ^ 1] = (int) ways[k > from ? k - 1 : to - 1][3];      //@ turn
        left |= ways[k][3] % 2 == 1;
      }
      if (!left) alone.add(ways[to - 1]);
    }

    // The border on the left hand of each walk. 0 stands for the open land.
    int[] border = new int[2 * n], field = new int[2 * n + 1];
    int count = 0;
    for (int start = 0; start < 2 * n; start++) {
      if (border[start] > 0) continue;
      field[++count] = count;            //@ walk
      for (int way = start; border[way] == 0; way = after[way]) border[way] = count;           //@ walk
    }

    for (double[] w : alone) {           //@ island
      int over = find(field, border[(int) w[3]]);            //@ island
      field[over] = find(field, below(line, border, (int) w[0], (int) w[1]));        //@ island
    }

    Map<Integer, Integer> first = new HashMap<>();
    int[] out = new int[points.length];
    for (int i = 0; i < out.length; i++) {
      int f = find(field, below(line, border, points[i][0], points[i][1]));          //@ field
      first.putIfAbsent(f, i);           //@ field
      out[i] = first.get(f);             //@ field
    }
    return out;
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <tuple>
#include <unordered_map>
#include <vector>
using namespace std;

struct Fence { long long a, b, c, d; };

// Above 0: (x, y) lies above the fence.
long long side(const Fence& f, long long x, long long y) {
  return (f.c - f.a) * (y - f.b) - (f.d - f.b) * (x - f.a);
}

// Does f lie below g? Look where the later one begins.
bool lower(const Fence& f, const Fence& g) {
  if (make_pair(f.a, f.b) <= make_pair(g.a, g.b)) {
    long long s = side(f, g.a, g.b);
    return (s ? s : side(f, g.c, g.d)) > 0;
  }
  long long s = side(g, f.a, f.b);
  return (s ? s : side(g, f.c, f.d)) < 0;
}

int find(vector<int>& field, int f) {
  while (field[f] != f) f = field[f] = field[field[f]];
  return f;
}

vector<int> sameField(const vector<vector<int>>& fences,
                      const vector<vector<int>>& points) {
  // The left end comes first, of an upright fence the lower one.
  vector<Fence> line;
  for (auto f : fences) {
    if (f[0] > f[2] || (f[0] == f[2] && f[1] > f[3])) f = {f[2], f[3], f[0], f[1]};
    line.push_back({f[0], f[1], f[2], f[3]});
  }
  int n = line.size();
  // Walk 2i goes along fence i to the right, 2i + 1 back. x, y, direction, number
  vector<tuple<long long, long long, double, int>> ways;
  for (const auto& [a, b, c, d] : line) {
    int way = ways.size();
    ways.push_back({a, b, atan2(d - b, c - a), way});
    ways.push_back({c, d, atan2(b - d, a - c), way + 1});
  }
  sort(ways.begin(), ways.end());        //@ turn
  vector<int> after(2 * n), alone;       // alone: nothing leads to the left here
  for (int from = 0, to = 0; from < 2 * n; from = to) {
    auto [x, y, turn, way] = ways[from];
    while (to < 2 * n && get<0>(ways[to]) == x && get<1>(ways[to]) == y) to++;
    bool left = false;
    for (int k = from; k < to; k++) {    //@ turn
      after[get<3>(ways[k]) ^ 1] = get<3>(ways[k > from ? k - 1 : to - 1]);          //@ turn
      left |= get<3>(ways[k]) % 2 == 1;
    }
    if (!left) alone.push_back(to - 1);
  }
  // The border on the left hand of each walk. 0 stands for the open land.
  vector<int> border(2 * n), field = {0};
  for (int start = 0; start < 2 * n; start++) {
    if (border[start]) continue;
    int count = field.size();            //@ walk
    for (int way = start; !border[way]; way = after[way]) border[way] = count;       //@ walk
    field.push_back(count);              //@ walk
  }

  // The border above the nearest fence below (x, y).
  auto below = [&](long long x, long long y) {
    int best = -1;
    for (int i = 0; i < n; i++) {        //@ below
      const Fence& f = line[i];
      bool over = (f.a < x || (f.a == x && f.b < y)) && (x < f.c || (x == f.c && y < f.d));    //@ below
      if (over && side(f, x, y) > 0 && (best < 0 || lower(line[best], f))) best = i;           //@ below
    }
    return best < 0 ? 0 : border[2 * best];                  //@ below
  };

  for (int k : alone) {                  //@ island
    auto [x, y, turn, way] = ways[k];    //@ island
    field[find(field, border[way])] = find(field, below(x, y));                      //@ island
  }

  vector<int> out;
  unordered_map<int, int> first;
  for (const auto& p : points) {
    int f = find(field, below(p[0], p[1]));                  //@ field
    out.push_back(first.emplace(f, out.size()).first->second);                       //@ field
  }
  return out;
}
`,
      },
    },
    {
      id: 'line-that-sweeps-over-the-land',
      name: 'Move a line over the land',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'n is the number of fences and points together. All places are sorted once, and each one takes one search in an ordered list of fences, with at most 16 comparisons. For 50,000 fences and 100,000 points that is a few million steps.',
      idea: [
        'An upright line moves from left to right. The fences that it crosses stand in a list, from bottom to top, and between two neighbours lies a gap. Each gap belongs to one field.',
        'The list changes only at the ends of fences. There, the fences that come from the left leave it, and the gaps between them close. The ones that lead to the right take their places, and the gaps between them are new. The gap below all of them and the gap above all of them go on.',
        'If nothing leads to the right, the gap below and the gap above meet behind this end, and they become one field. At a point, search the list for the place where it fits in: that gap is its field. An island needs no extra care, because the line sees the fences around it as well.',
      ],
      right: 'Two neighbours cannot change places without a crossing, so the list stays in order between two ends. Inside a gap you can walk along with the line, so it is one field. And each way through a field passes from gap to gap, which happens only where the gaps meet behind an end.',
      use: 'When all points are known beforehand. It needs no angles and no special case for islands. In C++ and Java a sorted set holds the list. In Python and JavaScript a plain list will do, because moving some thousand numbers takes only microseconds.',
      views: { land: LAND, gaps: { type: 'row', label: 'fields on the line, from bottom to top' }, home: HOME },
      *steps(input) {
        const s = land(input), { line, ends, points, pairs } = s, field = [0], find = finder(field), above = [], home = points.map(() => '-')
        let order = []
        const places = [...ends.map((p, e) => ({ p, e })), ...points.map((p, i) => ({ p, i }))].sort((a, b) => a.p[0] - b.p[0] || a.p[1] - b.p[1] || (a.i ?? -1) - (b.i ?? -1))
        const gaps = (tone) => ({ cells: [0, ...order.map((f) => above[f])].map(find), ...(tone ? { tone } : {}) })
        for (const { p, e, i } of places) {
          const low = order.filter((f) => side(line[f], ...p) > 0 && pairs[f][1] !== e).length, under = low ? above[order[low - 1]] : 0
          if (i !== undefined) {
            home[i] = find(under)
            yield { at: ['search', 'point'], say: `The line comes to the point ${name(p)}. ${low ? `${low === 1 ? 'One fence of the list lies' : `${low} fences of the list lie`} below it` : 'No fence lies below it'}, so it is in the gap of field ${home[i]}.`, vars: {}, land: picture(s, { pair: order }, {}, { now: [i] }), gaps: gaps({ now: [low] }), home: { cells: home.map((v) => (v === '-' ? v : find(v))), tone: { now: [i] } } }
            continue
          }
          const gone = order.filter((f) => pairs[f][1] === e), fresh = pairs.flatMap(([a], f) => (a === e ? [f] : [])).sort((f, g) => (higher(line[f], line[g]) ? 1 : -1)), over = gone.length ? above[gone.at(-1)] : under, fields = [find(under), find(over)], fields2 = []
          for (const f of fresh.slice(0, -1)) { above[f] = field.length; fields2.push(field.length); field.push(field.length) }
          order = [...order.slice(0, low), ...fresh, ...order.slice(low + gone.length)]
          if (fresh.length) above[fresh.at(-1)] = over
          else field[Math.max(...fields)] = Math.min(...fields)
          const news = fields2.length ? ` ${fields2.length === 1 ? `The gap between them is field ${fields2[0]}` : `The gaps between them are fields ${fields2.join(' and ')}`}.` : ''
          const say = !fresh.length
            ? `At ${name(p)} ${many(gone.length, 'fence')} ${gone.length === 1 ? 'ends' : 'end'} and none goes on. The gaps below and above meet: ${fields[0] === fields[1] ? `both are field ${fields[0]} already` : `fields ${Math.min(...fields)} and ${Math.max(...fields)} are one`}.`
            : gone.length ? `At ${name(p)} ${many(gone.length, 'fence')} ${gone.length === 1 ? 'ends' : 'end'} and ${fresh.length} ${fresh.length === 1 ? 'begins' : 'begin'}. The gaps below and above go on.${news}`
              : `At ${name(p)} ${many(fresh.length, 'fence')} ${fresh.length === 1 ? 'begins' : 'begin'}, in the gap of field ${fields[0]}.${news}`
          yield { at: ['search', ...(gone.length ? ['end'] : []), ...(fresh.length ? ['begin'] : ['join']), ...(fresh.length > 1 ? ['gap'] : [])], say, vars: {}, land: picture(s, { now: [...gone, ...fresh], pair: order }, { now: [e] }), gaps: gaps({ now: range(low, low + Math.max(1, fresh.length + 1)).filter((k) => k <= order.length) }), home: { cells: home.map((v) => (v === '-' ? v : find(v))) } }
        }
        const out = firsts(home.map(find))
        yield { at: 'done', say: `All points have a field. Name each field after its first point: ${out.join(', ')}.`, vars: {}, land: picture(s), gaps: gaps(), home: { cells: home.map(find) } }
        return out
      },
      code: {
        python: `
from math import inf

def same_field(fences, points):
    # The left end comes first, of an upright fence the lower one.
    line = [min(f, f[2:] + f[:2]) for f in fences]
    events = []            # x, y, what (0 a fence ends, 1 it begins, 2 a point), lean, number
    for i, (a, b, c, d) in enumerate(line):
        lean = (d - b) / (c - a) if c > a else inf
        events += [(a, b, 1, lean, i), (c, d, 0, -lean, i)]
    events += [(x, y, 2, 0, i) for i, (x, y) in enumerate(points)]
    events.sort()

    field = [0]                          # which gaps are one field, 0 is the open land
    def find(f):
        while field[f] != f:
            field[f] = field[field[f]]
            f = field[f]
        return f

    order, above = [], [0] * len(line)   # the fences from bottom to top, the gap above each
    home = [0] * len(points)
    k = 0
    while k < len(events):
        x, y, what, _, i = events[k]
        low, high = 0, len(order)
        while low < high:                #@ search
            mid = (low + high) // 2      #@ search
            a, b, c, d = line[order[mid]]
            if (c - a) * (y - b) > (d - b) * (x - a):        # this fence lies below
                low = mid + 1
            else:
                high = mid
        under = above[order[low - 1]] if low else 0          #@ search
        if what == 2:
            home[i] = under              #@ point
            k += 1
            continue
        last, over, new = low, under, []
        while k < len(events) and events[k][:3] == (x, y, 0):
            over = above[events[k][4]]   #@ end
            last += 1
            k += 1
        while k < len(events) and events[k][:3] == (x, y, 1):
            if new:
                above[new[-1]] = len(field)                  #@ gap
                field.append(len(field)) #@ gap
            new.append(events[k][4])     #@ begin
            k += 1
        order[low:last] = new
        if new:
            above[new[-1]] = over        #@ begin
        else:
            a, b = sorted((find(under), find(over)))         #@ join
            field[b] = a                 #@ join

    first = {}
    return [first.setdefault(find(f), i) for i, f in enumerate(home)]                #@ done
`,
        js: `
function sameField(fences, points) {
  // The left end comes first, of an upright fence the lower one.
  const line = fences.map(([a, b, c, d]) => {
    return a < c || (a === c && b < d) ? [a, b, c, d] : [c, d, a, b];
  });
  const events = [];       // x, y, what (0 a fence ends, 1 it begins, 2 a point), lean, number
  line.forEach(([a, b, c, d], i) => {
    const lean = (d - b) / (c - a);      // without end for an upright one
    events.push([a, b, 1, lean, i], [c, d, 0, -lean, i]);
  });
  points.forEach(([x, y], i) => events.push([x, y, 2, 0, i]));
  events.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2] || p[3] - q[3]);

  const field = [0];                     // which gaps are one field, 0 is the open land
  function find(f) {
    while (field[f] !== f) f = field[f] = field[field[f]];
    return f;
  }

  const order = [], above = [], home = [];                   // fences from bottom to top, gap above each
  for (let k = 0; k < events.length;) {
    const [x, y, what, , i] = events[k];
    const now = (kind) => {
      const e = events[k];
      return e && e[0] === x && e[1] === y && e[2] === kind;
    };
    let low = 0, high = order.length;
    while (low < high) {                 //@ search
      const mid = (low + high) >> 1, [a, b, c, d] = line[order[mid]];                //@ search
      if ((c - a) * (y - b) > (d - b) * (x - a)) low = mid + 1;                      // it lies below
      else high = mid;
    }
    const under = low ? above[order[low - 1]] : 0;           //@ search
    if (what === 2) {
      home[i] = under;                   //@ point
      k++;
      continue;
    }
    let over = under, gone = 0;
    for (; now(0); k++, gone++) over = above[events[k][4]];  //@ end
    const fresh = [];
    for (; now(1); k++) {
      if (fresh.length) {
        above[fresh.at(-1)] = field.length;                  //@ gap
        field.push(field.length);        //@ gap
      }
      fresh.push(events[k][4]);          //@ begin
    }
    order.splice(low, gone, ...fresh);
    if (fresh.length) {
      above[fresh.at(-1)] = over;        //@ begin
    } else {
      const a = find(under), b = find(over);                 //@ join
      field[Math.max(a, b)] = Math.min(a, b);                //@ join
    }
  }

  const first = new Map();
  return home.map((gap, i) => {
    const f = find(gap);                 //@ done
    if (!first.has(f)) first.set(f, i);  //@ done
    return first.get(f);                 //@ done
  });
}
`,
        java: `
import java.util.*;

class Solution {
  // Above 0: (x, y) lies above the fence.
  static long side(int[] f, int x, int y) {
    return (long) (f[2] - f[0]) * (y - f[1]) - (long) (f[3] - f[1]) * (x - f[0]);
  }

  // Below 0: f lies below g. Look where the later one begins.
  static int compare(int[] f, int[] g) {
    boolean first = f[0] < g[0] || f[0] == g[0] && f[1] <= g[1];
    int[] old = first ? f : g, late = first ? g : f;
    long s = side(old, late[0], late[1]);
    if (s == 0) s = side(old, late[2], late[3]);
    return Long.signum(first ? -s : s);
  }

  static int find(int[] field, int f) {
    while (field[f] != f) f = field[f] = field[field[f]];
    return f;
  }

  static boolean now(double[][] events, int k, int x, int y, int what) {
    if (k == events.length) return false;
    return events[k][0] == x && events[k][1] == y && events[k][2] == what;
  }

  static int[] sameField(int[][] fences, int[][] points) {
    int n = fences.length, m = points.length;
    int[][] line = new int[n + 1][];     // the last one is the place of the moment
    double[][] events = new double[2 * n + m][];
    for (int i = 0; i < n; i++) {
      int[] f = fences[i];
      // The left end comes first, of an upright fence the lower one.
      boolean turned = f[0] > f[2] || f[0] == f[2] && f[1] > f[3];
      line[i] = turned ? new int[] {f[2], f[3], f[0], f[1]} : f;
      int a = line[i][0], b = line[i][1], c = line[i][2], d = line[i][3];
      double lean = (double) (d - b) / (c - a);              // without end for an upright one
      // x, y, what (0 a fence ends, 1 it begins, 2 a point), lean, number
      events[2 * i] = new double[] {a, b, 1, lean, i};
      events[2 * i + 1] = new double[] {c, d, 0, -lean, i};
    }
    for (int i = 0; i < m; i++) {
      events[2 * n + i] = new double[] {points[i][0], points[i][1], 2, 0, i};
    }
    Arrays.sort(events, Arrays::compare);
    int[] field = new int[n + 1];        // which gaps are one field, 0 is the open land
    int[] above = new int[n], home = new int[m];             // the gap above each fence
    int gaps = 1;
    TreeSet<Integer> order = new TreeSet<>((f, g) -> compare(line[f], line[g]));
    for (int k = 0; k < events.length; ) {
      double[] e = events[k];
      int x = (int) e[0], y = (int) e[1];
      line[n] = new int[] {x, y, x, y};
      Integer below = order.lower(n);    //@ search
      int under = below == null ? 0 : above[below];          //@ search
      if (e[2] == 2) {
        home[(int) e[4]] = under;        //@ point
        k++;
        continue;
      }
      int over = under, last = -1;
      for (; now(events, k, x, y, 0); k++) {
        over = above[(int) events[k][4]];                    //@ end
        order.remove((int) events[k][4]);                    //@ end
      }
      for (; now(events, k, x, y, 1); k++) {
        if (last >= 0) {
          field[gaps] = gaps;            //@ gap
          above[last] = gaps++;          //@ gap
        }
        last = (int) events[k][4];       //@ begin
        order.add(last);                 //@ begin
      }
      if (last >= 0) {
        above[last] = over;              //@ begin
      } else {
        int a = find(field, under), b = find(field, over);   //@ join
        field[Math.max(a, b)] = Math.min(a, b);              //@ join
      }
    }

    Map<Integer, Integer> first = new HashMap<>();
    for (int i = 0; i < m; i++) {        //@ done
      Integer old = first.putIfAbsent(find(field, home[i]), i);                      //@ done
      home[i] = old == null ? i : old;   //@ done
    }
    return home;
  }
}
`,
        cpp: `
#include <algorithm>
#include <cmath>
#include <set>
#include <tuple>
#include <unordered_map>
#include <vector>
using namespace std;

struct Fence { long long a, b, c, d; };

// Above 0: (x, y) lies above the fence.
long long side(const Fence& f, long long x, long long y) {
  return (f.c - f.a) * (y - f.b) - (f.d - f.b) * (x - f.a);
}

// Does f lie below g? Look where the later one begins.
bool lower(const Fence& f, const Fence& g) {
  if (make_pair(f.a, f.b) <= make_pair(g.a, g.b)) {
    long long s = side(f, g.a, g.b);
    return (s ? s : side(f, g.c, g.d)) > 0;
  }
  long long s = side(g, f.a, f.b);
  return (s ? s : side(g, f.c, f.d)) < 0;
}

int find(vector<int>& field, int f) {
  while (field[f] != f) f = field[f] = field[field[f]];
  return f;
}

vector<int> sameField(const vector<vector<int>>& fences,
                      const vector<vector<int>>& points) {
  // The left end comes first, of an upright fence the lower one.
  vector<Fence> line;
  for (auto f : fences) {
    if (f[0] > f[2] || (f[0] == f[2] && f[1] > f[3])) f = {f[2], f[3], f[0], f[1]};
    line.push_back({f[0], f[1], f[2], f[3]});
  }
  int n = line.size(), m = points.size();
  // x, y, what (0 a fence ends, 1 it begins, 2 a point), lean, number
  vector<tuple<long long, long long, int, double, int>> events;
  for (int i = 0; i < n; i++) {
    auto [a, b, c, d] = line[i];
    double lean = c > a ? double(d - b) / (c - a) : INFINITY;
    events.push_back({a, b, 1, lean, i});
    events.push_back({c, d, 0, -lean, i});
  }
  for (int i = 0; i < m; i++) events.push_back({points[i][0], points[i][1], 2, 0, i});
  sort(events.begin(), events.end());
  vector<int> field = {0};               // which gaps are one field, 0 is the open land
  vector<int> above(n), home(m);         // the gap above each fence
  line.push_back({});                    // number n is the place of the moment
  auto below = [&](int f, int g) { return lower(line[f], line[g]); };
  set<int, decltype(below)> order(below);
  for (size_t k = 0; k < events.size();) {
    auto [x, y, what, lean, i] = events[k];
    line[n] = {x, y, x, y};
    auto spot = order.lower_bound(n);    //@ search
    int under = spot == order.begin() ? 0 : above[*prev(spot)];                      //@ search
    if (what == 2) {
      home[i] = under;                   //@ point
      k++;
      continue;
    }
    int over = under, last = -1;
    for (; k < events.size() && events[k] < make_tuple(x, y, 1, -INFINITY, 0); k++) {
      over = above[get<4>(events[k])];   //@ end
      order.erase(get<4>(events[k]));    //@ end
    }
    for (; k < events.size() && events[k] < make_tuple(x, y, 2, -INFINITY, 0); k++) {
      if (last >= 0) {
        above[last] = field.size();      //@ gap
        field.push_back(field.size());   //@ gap
      }
      last = get<4>(events[k]);          //@ begin
      order.insert(last);                //@ begin
    }
    if (last >= 0) {
      above[last] = over;                //@ begin
    } else {
      int a = find(field, under), b = find(field, over);     //@ join
      field[max(a, b)] = min(a, b);      //@ join
    }
  }
  unordered_map<int, int> first;
  for (int i = 0; i < m; i++) {          //@ done
    home[i] = first.emplace(find(field, home[i]), i).first->second;                  //@ done
  }
  return home;
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Never makes one field out of two gaps',
      js: `
function sameField(fences, points) {
  // The left end comes first, of an upright fence the lower one.
  const line = fences.map(([a, b, c, d]) => {
    return a < c || (a === c && b < d) ? [a, b, c, d] : [c, d, a, b];
  });
  const events = [];       // x, y, what (0 a fence ends, 1 it begins, 2 a point), lean, number
  line.forEach(([a, b, c, d], i) => {
    const lean = (d - b) / (c - a);      // without end for an upright one
    events.push([a, b, 1, lean, i], [c, d, 0, -lean, i]);
  });
  points.forEach(([x, y], i) => events.push([x, y, 2, 0, i]));
  events.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2] || p[3] - q[3]);

  const field = [0];                     // which gaps are one field, 0 is the open land
  function find(f) {
    while (field[f] !== f) f = field[f] = field[field[f]];
    return f;
  }

  const order = [], above = [], home = [];                   // fences from bottom to top, gap above each
  for (let k = 0; k < events.length;) {
    const [x, y, what, , i] = events[k];
    const now = (kind) => {
      const e = events[k];
      return e && e[0] === x && e[1] === y && e[2] === kind;
    };
    let low = 0, high = order.length;
    while (low < high) {
      const mid = (low + high) >> 1, [a, b, c, d] = line[order[mid]];
      if ((c - a) * (y - b) > (d - b) * (x - a)) low = mid + 1;                      // it lies below
      else high = mid;
    }
    const under = low ? above[order[low - 1]] : 0;
    if (what === 2) {
      home[i] = under;
      k++;
      continue;
    }
    let over = under, gone = 0;
    for (; now(0); k++, gone++) over = above[events[k][4]];
    const fresh = [];
    for (; now(1); k++) {
      if (fresh.length) {
        above[fresh.at(-1)] = field.length;
        field.push(field.length);
      }
      fresh.push(events[k][4]);
    }
    order.splice(low, gone, ...fresh);
    if (fresh.length) above[fresh.at(-1)] = over;
  }

  const first = new Map();
  return home.map((gap, i) => {
    const f = find(gap);
    if (!first.has(f)) first.set(f, i);
    return first.get(f);
  });
}
`,
    },
    {
      name: 'Looks only at the fence right below',
      js: `
function sameField(fences, points) {
  // The left end comes first, of an upright fence the lower one.
  const line = fences.map(([a, b, c, d]) => {
    return a < c || (a === c && b < d) ? [a, b, c, d] : [c, d, a, b];
  });
  const events = [];       // x, y, what (0 a fence ends, 1 it begins, 2 a point), lean, number
  line.forEach(([a, b, c, d], i) => {
    const lean = (d - b) / (c - a);      // without end for an upright one
    events.push([a, b, 1, lean, i], [c, d, 0, -lean, i]);
  });
  points.forEach(([x, y], i) => events.push([x, y, 2, 0, i]));
  events.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2] || p[3] - q[3]);

  const field = [0];                     // which gaps are one field, 0 is the open land
  function find(f) {
    while (field[f] !== f) f = field[f] = field[field[f]];
    return f;
  }

  const order = [], above = [], home = [];                   // fences from bottom to top, gap above each
  for (let k = 0; k < events.length;) {
    const [x, y, what, , i] = events[k];
    const now = (kind) => {
      const e = events[k];
      return e && e[0] === x && e[1] === y && e[2] === kind;
    };
    let low = 0, high = order.length;
    while (low < high) {
      const mid = (low + high) >> 1, [a, b, c, d] = line[order[mid]];
      if ((c - a) * (y - b) > (d - b) * (x - a)) low = mid + 1;                      // it lies below
      else high = mid;
    }
    const under = low ? above[order[low - 1]] : 0;
    if (what === 2) {
      home[i] = low ? order[low - 1] + 1 : 0;
      k++;
      continue;
    }
    let over = under, gone = 0;
    for (; now(0); k++, gone++) over = above[events[k][4]];
    const fresh = [];
    for (; now(1); k++) {
      if (fresh.length) {
        above[fresh.at(-1)] = field.length;
        field.push(field.length);
      }
      fresh.push(events[k][4]);
    }
    order.splice(low, gone, ...fresh);
    if (fresh.length) {
      above[fresh.at(-1)] = over;
    } else {
      const a = find(under), b = find(over);
      field[Math.max(a, b)] = Math.min(a, b);
    }
  }

  const first = new Map();
  return home.map((gap, i) => {
    const f = gap;
    if (!first.has(f)) first.set(f, i);
    return first.get(f);
  });
}
`,
    },
    {
      name: 'Counts the fences below, odd or even',
      js: `
function sameField(fences, points) {
  // The left end comes first, of an upright fence the lower one.
  const line = fences.map(([a, b, c, d]) => {
    return a < c || (a === c && b < d) ? [a, b, c, d] : [c, d, a, b];
  });
  const events = [];       // x, y, what (0 a fence ends, 1 it begins, 2 a point), lean, number
  line.forEach(([a, b, c, d], i) => {
    const lean = (d - b) / (c - a);      // without end for an upright one
    events.push([a, b, 1, lean, i], [c, d, 0, -lean, i]);
  });
  points.forEach(([x, y], i) => events.push([x, y, 2, 0, i]));
  events.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2] || p[3] - q[3]);

  const field = [0];                     // which gaps are one field, 0 is the open land
  function find(f) {
    while (field[f] !== f) f = field[f] = field[field[f]];
    return f;
  }

  const order = [], above = [], home = [];                   // fences from bottom to top, gap above each
  for (let k = 0; k < events.length;) {
    const [x, y, what, , i] = events[k];
    const now = (kind) => {
      const e = events[k];
      return e && e[0] === x && e[1] === y && e[2] === kind;
    };
    let low = 0, high = order.length;
    while (low < high) {
      const mid = (low + high) >> 1, [a, b, c, d] = line[order[mid]];
      if ((c - a) * (y - b) > (d - b) * (x - a)) low = mid + 1;                      // it lies below
      else high = mid;
    }
    const under = low ? above[order[low - 1]] : 0;
    if (what === 2) {
      home[i] = low % 2;
      k++;
      continue;
    }
    let over = under, gone = 0;
    for (; now(0); k++, gone++) over = above[events[k][4]];
    const fresh = [];
    for (; now(1); k++) {
      if (fresh.length) {
        above[fresh.at(-1)] = field.length;
        field.push(field.length);
      }
      fresh.push(events[k][4]);
    }
    order.splice(low, gone, ...fresh);
    if (fresh.length) {
      above[fresh.at(-1)] = over;
    } else {
      const a = find(under), b = find(over);
      field[Math.max(a, b)] = Math.min(a, b);
    }
  }

  const first = new Map();
  return home.map((gap, i) => {
    const f = gap;
    if (!first.has(f)) first.set(f, i);
    return first.get(f);
  });
}
`,
    },
    {
      name: 'Leaves out the upright fences',
      js: `
function sameField(fences, points) {
  fences = fences.filter(([a, , c]) => a !== c);
  // The left end comes first, of an upright fence the lower one.
  const line = fences.map(([a, b, c, d]) => {
    return a < c || (a === c && b < d) ? [a, b, c, d] : [c, d, a, b];
  });
  const events = [];       // x, y, what (0 a fence ends, 1 it begins, 2 a point), lean, number
  line.forEach(([a, b, c, d], i) => {
    const lean = (d - b) / (c - a);      // without end for an upright one
    events.push([a, b, 1, lean, i], [c, d, 0, -lean, i]);
  });
  points.forEach(([x, y], i) => events.push([x, y, 2, 0, i]));
  events.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2] || p[3] - q[3]);

  const field = [0];                     // which gaps are one field, 0 is the open land
  function find(f) {
    while (field[f] !== f) f = field[f] = field[field[f]];
    return f;
  }

  const order = [], above = [], home = [];                   // fences from bottom to top, gap above each
  for (let k = 0; k < events.length;) {
    const [x, y, what, , i] = events[k];
    const now = (kind) => {
      const e = events[k];
      return e && e[0] === x && e[1] === y && e[2] === kind;
    };
    let low = 0, high = order.length;
    while (low < high) {
      const mid = (low + high) >> 1, [a, b, c, d] = line[order[mid]];
      if ((c - a) * (y - b) > (d - b) * (x - a)) low = mid + 1;                      // it lies below
      else high = mid;
    }
    const under = low ? above[order[low - 1]] : 0;
    if (what === 2) {
      home[i] = under;
      k++;
      continue;
    }
    let over = under, gone = 0;
    for (; now(0); k++, gone++) over = above[events[k][4]];
    const fresh = [];
    for (; now(1); k++) {
      if (fresh.length) {
        above[fresh.at(-1)] = field.length;
        field.push(field.length);
      }
      fresh.push(events[k][4]);
    }
    order.splice(low, gone, ...fresh);
    if (fresh.length) {
      above[fresh.at(-1)] = over;
    } else {
      const a = find(under), b = find(over);
      field[Math.max(a, b)] = Math.min(a, b);
    }
  }

  const first = new Map();
  return home.map((gap, i) => {
    const f = find(gap);
    if (!first.has(f)) first.set(f, i);
    return first.get(f);
  });
}
`,
    },
    {
      name: 'Takes the fences at an end as they are given',
      js: `
function sameField(fences, points) {
  // The left end comes first, of an upright fence the lower one.
  const line = fences.map(([a, b, c, d]) => {
    return a < c || (a === c && b < d) ? [a, b, c, d] : [c, d, a, b];
  });
  const events = [];       // x, y, what (0 a fence ends, 1 it begins, 2 a point), lean, number
  line.forEach(([a, b, c, d], i) => {
    const lean = (d - b) / (c - a);      // without end for an upright one
    events.push([a, b, 1, lean, i], [c, d, 0, -lean, i]);
  });
  points.forEach(([x, y], i) => events.push([x, y, 2, 0, i]));
  events.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2]);

  const field = [0];                     // which gaps are one field, 0 is the open land
  function find(f) {
    while (field[f] !== f) f = field[f] = field[field[f]];
    return f;
  }

  const order = [], above = [], home = [];                   // fences from bottom to top, gap above each
  for (let k = 0; k < events.length;) {
    const [x, y, what, , i] = events[k];
    const now = (kind) => {
      const e = events[k];
      return e && e[0] === x && e[1] === y && e[2] === kind;
    };
    let low = 0, high = order.length;
    while (low < high) {
      const mid = (low + high) >> 1, [a, b, c, d] = line[order[mid]];
      if ((c - a) * (y - b) > (d - b) * (x - a)) low = mid + 1;                      // it lies below
      else high = mid;
    }
    const under = low ? above[order[low - 1]] : 0;
    if (what === 2) {
      home[i] = under;
      k++;
      continue;
    }
    let over = under, gone = 0;
    for (; now(0); k++, gone++) over = above[events[k][4]];
    const fresh = [];
    for (; now(1); k++) {
      if (fresh.length) {
        above[fresh.at(-1)] = field.length;
        field.push(field.length);
      }
      fresh.push(events[k][4]);
    }
    order.splice(low, gone, ...fresh);
    if (fresh.length) {
      above[fresh.at(-1)] = over;
    } else {
      const a = find(under), b = find(over);
      field[Math.max(a, b)] = Math.min(a, b);
    }
  }

  const first = new Map();
  return home.map((gap, i) => {
    const f = find(gap);
    if (!first.has(f)) first.set(f, i);
    return first.get(f);
  });
}
`,
    },
    {
      name: 'Numbers the fields instead of naming a point',
      js: `
function sameField(fences, points) {
  // The left end comes first, of an upright fence the lower one.
  const line = fences.map(([a, b, c, d]) => {
    return a < c || (a === c && b < d) ? [a, b, c, d] : [c, d, a, b];
  });
  const events = [];       // x, y, what (0 a fence ends, 1 it begins, 2 a point), lean, number
  line.forEach(([a, b, c, d], i) => {
    const lean = (d - b) / (c - a);      // without end for an upright one
    events.push([a, b, 1, lean, i], [c, d, 0, -lean, i]);
  });
  points.forEach(([x, y], i) => events.push([x, y, 2, 0, i]));
  events.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2] || p[3] - q[3]);

  const field = [0];                     // which gaps are one field, 0 is the open land
  function find(f) {
    while (field[f] !== f) f = field[f] = field[field[f]];
    return f;
  }

  const order = [], above = [], home = [];                   // fences from bottom to top, gap above each
  for (let k = 0; k < events.length;) {
    const [x, y, what, , i] = events[k];
    const now = (kind) => {
      const e = events[k];
      return e && e[0] === x && e[1] === y && e[2] === kind;
    };
    let low = 0, high = order.length;
    while (low < high) {
      const mid = (low + high) >> 1, [a, b, c, d] = line[order[mid]];
      if ((c - a) * (y - b) > (d - b) * (x - a)) low = mid + 1;                      // it lies below
      else high = mid;
    }
    const under = low ? above[order[low - 1]] : 0;
    if (what === 2) {
      home[i] = under;
      k++;
      continue;
    }
    let over = under, gone = 0;
    for (; now(0); k++, gone++) over = above[events[k][4]];
    const fresh = [];
    for (; now(1); k++) {
      if (fresh.length) {
        above[fresh.at(-1)] = field.length;
        field.push(field.length);
      }
      fresh.push(events[k][4]);
    }
    order.splice(low, gone, ...fresh);
    if (fresh.length) {
      above[fresh.at(-1)] = over;
    } else {
      const a = find(under), b = find(over);
      field[Math.max(a, b)] = Math.min(a, b);
    }
  }

  const first = new Map();
  return home.map((gap, i) => {
    const f = find(gap);
    if (!first.has(f)) first.set(f, first.size);
    return first.get(f);
  });
}
`,
    },
  ],
  mistakes: [
    { title: 'A fence is not always a border', text: 'A fence can end in the middle of nowhere, and then the same field lies on both of its sides. So two gaps that the line first saw as two fields have to become one where they meet.', wrong: 'Never makes one field out of two gaps', shows: { fences: [[0, 0, 10, 0], [0, 0, 6, 3], [0, 0, 0, 8], [0, 8, 10, 8], [10, 0, 10, 8]], points: [[3, 5], [5, 1]] } },
    { title: 'The same field, but another fence below', text: 'Two points can lie in one field above two different fences. The fence below is only the way to the gap. What counts is the field of that gap.', wrong: 'Looks only at the fence right below', shows: { fences: [[0, 0, 7, 1], [7, 1, 13, 0], [13, 0, 6, 9], [6, 9, 0, 0]], points: [[5, 3], [9, 3]] } },
    { title: 'Only inside and outside', text: 'Counting the fences below tells whether a point lies inside one closed line. Two fields side by side are both inside, and still they are not the same.', wrong: 'Counts the fences below, odd or even', shows: { fences: [[0, 0, 0, 6], [5, 3, 0, 6], [0, 0, 5, 3], [10, 0, 10, 6], [5, 3, 10, 6], [10, 0, 5, 3]], points: [[2, 3], [8, 3]] } },
    { title: 'Upright fences left out', text: 'No point lies above or below an upright fence, so it looks useless. But it is what separates left from right. Sort the places by x and then by y, as if the line leaned a little, and an upright fence begins and ends like any other.', wrong: 'Leaves out the upright fences', shows: { fences: [[0, 0, 5, 0], [5, 0, 11, 0], [0, 7, 5, 7], [5, 7, 11, 7], [0, 0, 0, 7], [5, 0, 5, 7], [11, 0, 11, 7]], points: [[2, 3], [8, 3]] } },
    { title: 'Several fences at one end', text: 'Fences that begin at the same place have to enter the list from bottom to top. If they come in the order of the input, the search goes astray from there on.', wrong: 'Takes the fences at an end as they are given', shows: { fences: [[0, 4, 9, 9], [0, 4, 9, 5], [0, 4, 9, 0], [9, 9, 9, 5], [9, 5, 9, 0]], points: [[7, 6], [7, 3], [3, 9]] } },
  ],
  questions: [
    { q: 'Why do islands need no extra care in the second way?', a: 'When the line reaches the leftmost end of an island, it knows the gap in which that end lies. The gaps below and above the island are parts of this gap, so they keep its number. Only the gaps between the fences of the island are new.' },
    { q: 'What happens with upright fences?', a: 'The places are sorted by x and then by y. That is as if the line leaned a little, so that it meets the lower end of an upright fence just before the upper one. In between, this fence is in the list, and its left side counts as above.' },
    { q: 'Why compare fences with whole numbers?', a: 'Two fences can come so close to each other that their heights differ by less than a billionth. Products of whole numbers show without any rounding on which side of a fence a place lies.' },
    { q: 'What if the points come one after the other?', a: 'Then the lists of all moments have to be kept. A tree that keeps its old versions does that with a few new nodes for each change. Then a point first looks for the moment of its x, and then for its gap in that version.' },
    { q: 'How do I get the area of each field?', a: 'With the walks of the first way. Each walk gives the corners of a border in order, and from these you can compute an area. Take away the areas of the islands from the field around them.' },
  ],
  related: ['is-a-point-inside-a-polygon', 'do-any-two-segments-cross', 'points-in-many-triangles'],
}
