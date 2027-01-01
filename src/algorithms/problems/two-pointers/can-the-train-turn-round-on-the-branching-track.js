const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length < 2 ? `${xs[0]}` : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const many = (x, word) => `${x} ${word}${x === 1 ? '' : 's'}`
function linksOf(tracks) {
  const links = range(0, tracks.length + 1).map(() => [])
  for (const [a, b] of tracks) { links[a]?.push(b); links[b]?.push(a) }
  return links
}
// All places in the order of a search from `start`, and for each the next one on the way back to it
function search(links, start) {
  const up = links.map(() => -1), order = [start]
  up[start] = start
  for (const v of order) for (const x of links[v]) if (up[x] < 0) { up[x] = v; order.push(x) }
  return { up, order }
}
function wayOf(links, a, b) {
  const { up } = search(links, b), way = [a]
  while (way.at(-1) !== b) way.push(up[way.at(-1)])
  return way
}
// The longest way from v that begins with the track to x
function longest(links, v, x) {
  const ways = links[x].filter((y) => y !== v).map((y) => longest(links, x, y))
  return [x, ...ways.reduce((a, b) => (b.length > a.length ? b : a), [])]
}

// Everything the drawings need to know about a small network
function look({ tracks, front, back }, hang) {
  const links = linksOf(tracks), way = wayOf(links, front, back), m = way.length - 1
  const arms = links.map((next, v) => next.map((x) => longest(links, v, x).length).sort((a, b) => b - a))
  const turning = range(0, links.length).filter((v) => arms[v][2] >= m), root = hang ?? turning[0] ?? front
  const branch = way.map((v, i) => links[v].filter((x) => x !== way[i - 1] && x !== way[i + 1]).map((x) => longest(links, v, x)).reduce((a, b) => (b.length > a.length ? b : a), []))
  const { up, order } = search(links, root), kids = links.map(() => [])
  for (const v of order.slice(1)) kids[up[v]].push(v)
  const down = links.map(() => 0)
  for (const v of order.slice(1).reverse()) down[up[v]] = Math.max(down[up[v]], down[v] + 1)
  const tree = (train, good = [], notes) => ({ cells: range(0, links.length), kids, root, at: { front: train[0], back: train.at(-1) }, tone: { good, pair: train.filter((v) => !good.includes(v)) }, ...(notes ? { notes } : {}) })
  return { links, way, m, arms, turning, branch, down, tree }
}
const TRACKS = { type: 'tree', label: 'the tracks with the train on them' }

// Two approaches find the turning place in different ways. The race of the two ends is the same
function* race(input, sweeps) {
  const { way, m, arms, turning, branch, down, tree } = look(input, sweeps ? input.back : undefined), deep = branch.map((b) => b.length), third = arms.map((a) => a[2] ?? 0)
  yield { at: 'way', say: `The train is ${many(m, 'track')} long. To turn round it needs a place with three arms of at least ${many(m, 'track')}.`, vars: { m }, tracks: tree(way), way: { cells: way }, side: { cells: way.map(() => '') } }
  if (sweeps) yield { at: 'inwards', say: `Hang the tracks up at place ${input.back} and sweep inwards. Each place learns its longest way down, and the way under the train its side branches.`, vars: { m }, tracks: tree(way, [], down), side: { cells: deep } }
  const notes = sweeps ? third : undefined, outwards = sweeps ? 'The sweep outwards adds the arm up. Now the third longest arm of each place is known. ' : ''
  if (!turning.length) {
    const best = third.indexOf(Math.max(...third))
    yield { at: sweeps ? ['outwards', 'none'] : ['arms', 'none'], say: `${outwards}${third[best] ? `At place ${best} it has ${many(third[best], 'track')}, too short for the train: false.` : 'No place has one, so the answer is false.'}`, vars: { m }, tracks: tree(way, [], notes) }
    return false
  }
  const goal = turning[0]
  yield { at: sweeps ? 'outwards' : ['arms', 'side'], say: sweeps ? `${outwards}At place ${goal} it has ${many(third[goal], 'track')}. Can the train get there?` : `Place ${goal} has arms of ${list(arms[goal].slice(0, 3))} tracks. Can the train get there? Note the longest side branch at each place of its way.`, vars: { m }, tracks: tree(way, [goal], notes), side: { cells: deep } }
  let low = 0, high = m, i = 0, j = m
  const row = (k) => ({ cells: way, at: { low: Math.min(m, low), high: Math.max(0, high) }, tone: { now: [k] } })
  while (low < high) {
    if (i <= low) {
      const d = Math.min(m, deep[i]), train = [...branch[i].slice(0, d).reverse(), ...way.slice(i)].slice(0, m + 1), gain = i + m - deep[i] < high, k = i
      high = Math.min(high, i + m - deep[i]); i++
      yield { at: 'front', say: d === m ? `The branch at place ${way[k]} takes the whole train, and the front is the one that goes in.` : d ? `The front goes ${many(d, 'track')} into the branch at place ${way[k]}. ${gain ? `So the back comes up to place ${way[high]}.` : 'The back does not get any further by that.'}` : `At place ${way[k]} there is no side branch for the front.`, vars: { m, low, high }, tracks: tree(train, [goal]), way: row(k), side: { cells: deep, tone: { now: [k] } } }
    } else if (j >= high) {
      const d = Math.min(m, deep[j]), train = [...branch[j].slice(0, d).reverse(), ...way.slice(0, j + 1).reverse()].slice(0, m + 1).reverse(), gain = j - m + deep[j] > low, k = j
      low = Math.max(low, j - m + deep[j]); j--
      yield { at: 'back', say: d === m ? `The branch at place ${way[k]} takes the whole train, and the back is the one that goes in.` : d ? `The back goes ${many(d, 'track')} into the branch at place ${way[k]}. ${gain ? `So the front comes back to place ${way[low]}.` : 'The front does not get any further by that.'}` : `At place ${way[k]} there is no side branch for the back.`, vars: { m, low, high }, tracks: tree(train, [goal]), way: row(k), side: { cells: deep, tone: { now: [k] } } }
    } else {
      yield { at: 'stuck', say: `Neither end reaches a new side branch. The places between low and high stay under the train, and so does the fork to place ${goal}. Return false.`, vars: { m, low, high }, tracks: tree(way, [goal]), way: { cells: way, at: { low, high }, tone: { bad: range(low + 1, high) } }, side: { cells: deep } }
      return false
    }
  }
  yield { at: 'reached', say: `Now each place of the way can be reached by one of the ends, also the one where it goes off to place ${goal}. There the train turns round: return true.`, vars: { m, low, high }, tracks: tree(way, [goal]), way: { cells: way, tone: { good: range(0, m + 1) } }, side: { cells: deep } }
  return true
}

// A network in which the ends have to take turns: each side branch is just long enough to reach the next one
function ladder(n, short = false) {
  let m = 1
  while ((m + 1) * m / 2 + 3 * (m + 1) + 2 <= n) m++
  const tracks = range(0, m).map((i) => [i, i + 1]), grow = (from, length) => { let at = from; for (let k = 0; k < length; k++) { tracks.push([at, tracks.length + 1]); at = tracks.length } return at }
  const order = range(0, m).map((k) => (k % 2 ? m - (k + 1) / 2 : k / 2)), last = order.pop()
  order.forEach((place, k) => grow(place, k + 1 - (short && k === order.length - 1 ? 1 : 0)))
  const turn = grow(last, 1)
  grow(turn, m)
  grow(turn, n - 1 - tracks.length)
  return { tracks, front: 0, back: m }
}

// The usual mistakes differ in one line each. This is what they share
const RACE = 'while (low < high) { if (i <= low) { high = Math.min(high, i + m - side[way[i]]); i++; } else if (j >= high) { low = Math.max(low, j - m + side[way[j]]); j--; } else return false; } return true;'
const drive = ({ turning = 'arms.some((a) => a >= 3)', long = 'm', down = '', up = '', race = RACE }) => `
function canTurnRound(tracks, front, back) {
  const n = tracks.length + 1, links = Array.from({ length: n }, () => []), zeros = () => Array(n).fill(0);
  for (const [a, b] of tracks) {
    links[a].push(b);
    links[b].push(a);
  }
  const parent = Array(n).fill(-1), order = [back];
  parent[back] = back;
  for (const v of order) for (const x of links[v]) if (parent[x] < 0) {
    parent[x] = v;
    order.push(x);
  }
  const way = [front];
  while (way[way.length - 1] !== back) way.push(parent[way[way.length - 1]]);
  const m = way.length - 1, under = new Set(way);
  const deepest = zeros(), second = zeros(), above = zeros(), arms = zeros(), side = zeros();
  for (let k = n - 1; k > 0; k--) {
    const v = order[k], p = parent[v], deep = deepest[v] + 1;
    if (deep >= ${long}${down}) arms[p]++;
    if (deep > deepest[p]) {
      second[p] = deepest[p];
      deepest[p] = deep;
    } else if (deep > second[p]) second[p] = deep;
    if (!under.has(v)) side[p] = Math.max(side[p], side[v] + 1);
  }
  for (let k = 1; k < n; k++) {
    const v = order[k], p = parent[v];
    above[v] = 1 + Math.max(above[p], deepest[p] === deepest[v] + 1 ? second[p] : deepest[p]);
    if (above[v] >= ${long}${up}) arms[v]++;
  }
  if (!${turning}) return false;
  let low = 0, high = m, i = 0, j = m;
  ${race}
}
`

export default {
  rank: 3017,
  title: 'Can the train turn round on the branching track',
  also: ['reverse a path in a tree', 'swap the ends of a path in a tree', 'shunting puzzle on a tree', 'three long arms in a tree'],
  level: 'very hard',
  sections: ['tree-techniques', 'graph-search'],
  parts: { 'two-pointers': 'two-walkers' },
  tags: ['two pointers', 'tree', 'rerooting', 'breadth-first search', 'graph'],
  topics: ['trees', 'graph-traversal', 'graphs'],
  about: 'A train stands on tracks that fork but never form a ring. Can it get back to its place the other way round?',

  task: [
    'The `tracks` of a railway join places that are numbered from 0. Each track `[a, b]` joins two of them. From every place you can get to every other one, and there is no ring, so n - 1 tracks join n places.',
    'A train covers the whole way from place `front`, where its engine stands, to place `back` with the last waggon. It can go forwards by one track: the engine moves to a neighbouring place that is free, and all waggons follow. It can also go backwards by one track, with the last waggon ahead.',
    'Return whether the train can turn round. At the end the engine has to stand at place `back` and the last waggon at place `front`. It may move as often as it likes.',
  ],
  call: {
    name: 'canTurnRound',
    takes: {
      tracks: { type: 'int[][]', label: 'Tracks', min: 0, max: 99999, least: 1, upTo: 99999, most: 13 },
      front: { type: 'int', label: 'Place of the engine', min: 0, max: 99999, most: 13 },
      back: { type: 'int', label: 'Place of the last waggon', min: 0, max: 99999, most: 13 },
    },
    gives: 'bool',
    valid({ tracks, front, back }) {
      const n = tracks.length + 1
      if (tracks.some((t) => t.length !== 2)) return 'Each track joins two places.'
      if (front >= n || back >= n || tracks.some((t) => t.some((v) => v >= n))) return `With ${many(n - 1, 'track')} there are only the places 0 to ${n - 1}.`
      if (front === back) return 'The engine and the last waggon stand at two different places.'
      if (search(linksOf(tracks), 0).order.length < n) return 'Some place cannot be reached, or the tracks form a ring.'
      return undefined
    },
  },
  examples: [
    { in: { tracks: [[4, 1], [1, 0], [4, 6], [6, 9], [6, 7], [7, 8], [5, 4], [5, 10], [10, 11], [11, 12], [2, 5], [3, 2], [13, 3]], front: 1, back: 9 }, out: true, why: 'The engine goes to 0, so the last waggon is at 6. Then the last waggon goes back to 8, and the engine is at 4. From there the train gets to place 5, where three arms are long enough to turn round.' },
    { in: { tracks: [[0, 1], [0, 2], [0, 3], [3, 4], [4, 7], [3, 5], [5, 6]], front: 1, back: 2 }, out: false, why: 'Place 3 has three arms of two tracks, as long as the train. But the train stands at 1, 0 and 2 with both ends at a dead end, so it cannot move at all.' },
    { in: { tracks: [[0, 1], [1, 2], [3, 1]], front: 0, back: 1 }, out: true, why: 'The train is one track long. Backwards to 2, forwards to 3, backwards to 0: now the engine is at 1 and the last waggon at 0.' },
  ],
  limits: [
    { is: '1 to 99,999 tracks', so: 'With 100,000 places there are up to 10 billion positions of the train, far too many to try.' },
    { is: 'Every place can be reached, and there is no ring', so: 'So there is exactly one way between two places, and the train covers all of it. It can only change its direction at a fork.', met: () => true },
  ],
  hints: [
    'How does a long train turn round at a single fork, if it can go forwards and backwards? How many arms does it need there, and how long must they be?',
    'There may be such a place, but the train does not get to it. Let the front go into a side branch as deep as it can. Where does the back stand then?',
    'Let front and back take turns. Each place of the way that an end reaches offers one more side branch. What does it mean when both ends together can reach every place of the way?',
  ],
  asks: {
    views: { tracks: TRACKS },
    *steps(input) {
      const { way, tree } = look(input)
      yield { say: 'Fourteen places. The engine stands at 1, the last waggon at 9, and the train covers 1, 4, 6 and 9.', tracks: tree(way) }
      yield { say: 'Forwards by one track: the engine goes to 0, and the last waggon follows to 6.', tracks: tree([0, 1, 4, 6]) }
      yield { say: 'From here it can go backwards to 9, where it came from, or into the other branch to 7.', tracks: tree([1, 4, 6, 7]) }
      yield { say: 'What does not work: from its first position the engine cannot go to 5. Place 4 is under the train, and it cannot jump off there.', tracks: { ...tree(way), tone: { pair: way, bad: [5] } } }
      yield { say: 'This is what we want: the same places, but the engine at 9 and the last waggon at 1. Here it is possible, so return true.', tracks: { ...tree([...way].reverse()), tone: { good: way } } }
    },
  },
  hidden: [
    { name: 'Only two places', in: { tracks: [[0, 1]], front: 1, back: 0 }, breaks: 'Expecting a fork somewhere. The train fills the only track and cannot move.' },
    { name: 'One line without a fork', in: { tracks: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]], front: 2, back: 3 }, breaks: 'Asking only whether the ends reach every place of the way. They do, but on a line nobody can turn round.', catches: ['Only asks whether the ends get past each other'] },
    { name: 'Two long arms and a short one', in: { tracks: [[0, 1], [1, 2], [2, 3], [3, 4], [5, 2]], front: 0, back: 2 }, breaks: 'Taking any fork with two long arms. The third one at place 2 is only one track long, and the train has two.', catches: ['Is content with two long arms'] },
    { name: 'Arms exactly as long as the train', in: { tracks: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6]], front: 0, back: 2 }, breaks: 'Counting places instead of tracks. The train covers three places, but arms of two tracks are enough.', catches: ['Counts the places of the train, not its tracks', 'Gives up when the front cannot move'] },
    { name: 'The turning place lies under the train', in: { tracks: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6]], front: 1, back: 3 }, breaks: 'Counting only arms that are free. Two of the three arms of place 2 are under the train now, but not for ever.', catches: ['Counts only arms that are free'] },
    { name: 'Turning takes several goes', in: ladder(20), breaks: 'Letting each end go into a branch only once. Here both the front and the back have to go in twice.', catches: ['Lets each end go in only once'] },
    { name: 'One branch is a track too short', in: ladder(14, true), breaks: 'Asking only whether there is a turning place. There is one, but the train does not get free: a side branch lacks one track.', catches: ['Only asks whether there is a turning place'] },
    { name: 'Largest size, front and back by turns', size: 100000, make: (r, n) => ladder(n), want: () => true, breaks: 'Going over all places of the way again after each move. The ends take turns hundreds of times.', catches: ['every-position', 'walk-from-every-place', 'Lets each end go in only once'] },
    { name: 'Largest size, one branch too short', size: 100000, make: (r, n) => ladder(n, true), want: ({ tracks }) => tracks.length < 8, breaks: 'Trying all positions of the train. It goes back and forth for a long time and still does not get free.', catches: ['every-position', 'walk-from-every-place', 'Only asks whether there is a turning place'] },
    { name: 'Largest size, one long line', size: 100000, make: (r, n) => ({ tracks: range(1, n).map((i) => [i - 1, i]), front: n >> 1, back: n - 1 }), want: () => false, breaks: 'A search that calls itself. It would be 100,000 calls deep.', catches: ['every-position', 'walk-from-every-place', 'Only asks whether the ends get past each other'] },
    { name: 'Largest size, all tracks at one place', size: 100000, make: (r, n) => ({ tracks: range(1, n).map((i) => [0, i]), front: n - 1, back: 1 }), want: () => false, breaks: 'Comparing the arms of a place in pairs, or measuring all arms again for each neighbour. Place 0 has 99,999 of them.', catches: ['walk-from-every-place'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'Measuring the arms of each place by a walk of its own. The numbers of the places are mixed, so their order says nothing.', catches: ['every-position', 'walk-from-every-place'] },
  ],
  random(r, n = r.int(4, 10)) {
    const far = r.int(1, 4), up = range(0, n).map((i) => (i ? r.int(Math.max(0, i - far), i - 1) : 0)), names = r.shuffle(range(0, n))
    let a = r.int(1, n - 1), b = a
    for (let k = r.int(1, n > 10 ? 300 : 3); k > 0 && b; k--) b = up[b]
    if (r.chance(0.5)) [a, b] = [b, a]
    return { tracks: r.shuffle(range(1, n)).map((i) => (r.chance(0.5) ? [names[i], names[up[i]]] : [names[up[i]], names[i]])), front: names[a], back: names[b] }
  },
  // Two forks with many short arms, joined by a line: the train can change arms at both ends, but never turn round
  worst(n) {
    const k = Math.floor(n / 6), h = n - 1 - 4 * k, tracks = range(1, h + 1).map((i) => [i - 1, i])
    for (const fork of [0, h]) for (let leg = 0; leg < k; leg++) { const a = tracks.length + 1; tracks.push([fork, a], [a, a + 1]) }
    return { tracks, front: h + 2, back: h }
  },

  approaches: [
    {
      id: 'every-position',
      name: 'Try all positions of the train',
      time: 'O(n³)', space: 'O(n²)',
      cost: 'A position is given by its two ends, so there are up to n² of them. For each one a search over the n places finds the way between the ends.',
      idea: [
        'Begin with the given position and write down where the train can be after one move, after two, and so on. A position is the pair of engine and last waggon.',
        'In one move the engine goes to a free neighbour and the last waggon comes one place nearer, or the other way round. A position that was there before is not looked at again. If the two ends have changed places, the train has turned round.',
      ],
      right: 'There is only one way between two places, so both ends together say where the whole train is. The search finds every position that can be reached by any number of moves, and it ends because there are not more than n² of them.',
      use: 'For small networks, and when the number of moves is asked for: the first time a position comes up is after the fewest moves.',
      views: { tracks: TRACKS },
      *steps(input) {
        const { front, back } = input, { links, way, tree } = look(input), n = links.length, seen = new Set([front * n + back])
        let layer = [[front, back]]
        yield { at: 'begin', say: `Begin with the engine at ${front} and the last waggon at ${back}. From there, find all positions after one move, after two, and so on.`, vars: { moves: 0, positions: 1 }, tracks: tree(way) }
        for (let moves = 1; layer.length; moves++) {
          const next = []
          for (const [a, b] of layer) {
            const w = wayOf(links, a, b), m = w.length - 1, visit = (x, y) => { if (!seen.has(x * n + y)) { seen.add(x * n + y); next.push([x, y]) } }
            for (const x of links[a]) if (x !== w[1]) visit(x, w[m - 1])
            for (const x of links[b]) if (x !== w[m - 1]) visit(w[1], x)
          }
          layer = next
          if (!layer.length) break
          const done = layer.find(([a, b]) => a === back && b === front)
          if (done) {
            yield { at: ['move', 'found'], say: `After ${many(moves, 'move')} the engine is at ${back} and the last waggon at ${front}. The train has turned round: return true.`, vars: { moves, positions: seen.size }, tracks: tree([...way].reverse()) }
            return true
          }
          const [a, b] = layer[0]
          yield { at: 'move', say: `After ${many(moves, 'move')}: ${many(layer.length, 'new position')}. In ${layer.length === 1 ? 'it' : 'the first one'} the engine is at ${a} and the last waggon at ${b}.`, vars: { moves, positions: seen.size }, tracks: tree(wayOf(links, a, b)) }
        }
        yield { at: 'end', say: `There are no more new positions. The train was in ${seen.size} of them and never the other way round. Return false.`, vars: { positions: seen.size }, tracks: tree(way) }
        return false
      },
      code: {
        python: `
def can_turn_round(tracks, front, back):
    links = [[] for _ in range(len(tracks) + 1)]
    for a, b in tracks:
        links[a].append(b)
        links[b].append(a)
    layer, seen = [(front, back)], {(front, back)}        #@ begin
    while layer:
        following = []
        for a, b in layer:
            if (a, b) == (back, front):
                return True                               #@ found
            way = way_between(links, a, b)                #@ move
            moves = [(x, way[-2]) for x in links[a] if x != way[1]]  #@ move
            moves += [(way[1], x) for x in links[b] if x != way[-2]]  #@ move
            for position in moves:                        #@ move
                if position not in seen:
                    seen.add(position)
                    following.append(position)
        layer = following
    return False                                          #@ end


def way_between(links, a, b):
    parent, order = [-1] * len(links), [b]
    parent[b] = b
    for v in order:
        for x in links[v]:
            if parent[x] < 0:
                parent[x] = v
                order.append(x)
    way = [a]
    while way[-1] != b:
        way.append(parent[way[-1]])
    return way
`,
        js: `
function canTurnRound(tracks, front, back) {
  const n = tracks.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of tracks) {
    links[a].push(b);
    links[b].push(a);
  }
  const seen = new Set([front * n + back]);               //@ begin
  let layer = [[front, back]];                            //@ begin
  while (layer.length) {
    const next = [];
    const visit = (a, b) => {
      if (seen.has(a * n + b)) return;
      seen.add(a * n + b);
      next.push([a, b]);
    };
    for (const [a, b] of layer) {
      if (a === back && b === front) return true;         //@ found
      const way = wayBetween(links, a, b), m = way.length - 1;  //@ move
      for (const x of links[a]) if (x !== way[1]) visit(x, way[m - 1]);  //@ move
      for (const x of links[b]) if (x !== way[m - 1]) visit(way[1], x);  //@ move
    }
    layer = next;
  }
  return false;                                           //@ end
}

function wayBetween(links, a, b) {
  const parent = Array(links.length).fill(-1), order = [b];
  parent[b] = b;
  for (const v of order) {
    for (const x of links[v]) {
      if (parent[x] >= 0) continue;
      parent[x] = v;
      order.push(x);
    }
  }
  const way = [a];
  while (way[way.length - 1] !== b) way.push(parent[way[way.length - 1]]);
  return way;
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canTurnRound(int[][] tracks, int front, int back) {
    int n = tracks.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int v = 0; v < n; v++) links.add(new ArrayList<>());
    for (int[] track : tracks) {
      links.get(track[0]).add(track[1]);
      links.get(track[1]).add(track[0]);
    }
    Set<Long> seen = new HashSet<>();                     //@ begin
    Deque<int[]> queue = new ArrayDeque<>();              //@ begin
    visit(front, back, n, seen, queue);                   //@ begin
    while (!queue.isEmpty()) {
      int[] position = queue.poll();
      int a = position[0], b = position[1];
      if (a == back && b == front) return true;           //@ found
      List<Integer> way = wayBetween(links, a, b);        //@ move
      int second = way.get(1), last = way.get(way.size() - 2);  //@ move
      for (int x : links.get(a)) if (x != second) visit(x, last, n, seen, queue);  //@ move
      for (int x : links.get(b)) if (x != last) visit(second, x, n, seen, queue);  //@ move
    }
    return false;                                         //@ end
  }

  static void visit(int a, int b, int n, Set<Long> seen, Deque<int[]> queue) {
    if (seen.add((long) a * n + b)) queue.add(new int[] {a, b});
  }

  static List<Integer> wayBetween(List<List<Integer>> links, int a, int b) {
    int[] parent = new int[links.size()];
    Arrays.fill(parent, -1);
    parent[b] = b;
    List<Integer> order = new ArrayList<>(List.of(b));
    for (int i = 0; i < order.size(); i++) {
      for (int x : links.get(order.get(i))) {
        if (parent[x] >= 0) continue;
        parent[x] = order.get(i);
        order.add(x);
      }
    }
    List<Integer> way = new ArrayList<>(List.of(a));
    while (way.get(way.size() - 1) != b) way.add(parent[way.get(way.size() - 1)]);
    return way;
  }
}
`,
        cpp: `
#include <queue>
#include <set>
#include <utility>
#include <vector>
using namespace std;

vector<int> wayBetween(const vector<vector<int>>& links, int a, int b) {
  vector<int> parent(links.size(), -1), order = {b}, way = {a};
  parent[b] = b;
  for (size_t i = 0; i < order.size(); i++) {
    for (int x : links[order[i]]) {
      if (parent[x] >= 0) continue;
      parent[x] = order[i];
      order.push_back(x);
    }
  }
  while (way.back() != b) way.push_back(parent[way.back()]);
  return way;
}

bool canTurnRound(const vector<vector<int>>& tracks, int front, int back) {
  vector<vector<int>> links(tracks.size() + 1);
  for (const auto& track : tracks) {
    links[track[0]].push_back(track[1]);
    links[track[1]].push_back(track[0]);
  }
  set<pair<int, int>> seen = {{front, back}};             //@ begin
  queue<pair<int, int>> positions;                        //@ begin
  positions.push({front, back});                          //@ begin
  auto visit = [&](int a, int b) {
    if (seen.insert({a, b}).second) positions.push({a, b});
  };
  while (!positions.empty()) {
    auto [a, b] = positions.front();
    positions.pop();
    if (a == back && b == front) return true;             //@ found
    vector<int> way = wayBetween(links, a, b);            //@ move
    int second = way[1], last = way[way.size() - 2];      //@ move
    for (int x : links[a]) if (x != second) visit(x, last);  //@ move
    for (int x : links[b]) if (x != last) visit(second, x);  //@ move
  }
  return false;                                           //@ end
}
`,
      },
    },
    {
      id: 'walk-from-every-place',
      name: 'Measure the arms of each place, then race',
      time: 'O(n²)', space: 'O(n)',
      cost: 'For each of the n places a walk through the whole network measures its arms. The race of the two ends after that looks at each place of the way at most once.',
      idea: [
        'A train of m tracks turns round at a place with three arms of at least m tracks: forwards into one arm, backwards into the second, forwards into the third. So measure the arms of each place.',
        'Then find out whether the train gets there. If the front goes `d` tracks into a side branch, the back comes up by `d` places. There it may find a branch of its own, and by that the front gains places to go back to.',
        '`low` is the last place of the way that the front can reach, `high` the first one that the back can reach. They move towards each other. If they meet, the train is free. If neither end finds a new branch, it is stuck.',
      ],
      right: 'With only two long arms at a fork, the train can never get completely into a third one. It has to come out of it again the way it went in, so the end that points to one of the long arms keeps doing so. That is why three are needed. In the race it never hurts to go in as deep as possible, because each move can be taken back. And when the two ends together can reach all places of the way, one of them reaches the place where it goes off to the turning place.',
      use: 'For some thousand places. It is the quick way without the two sweeps, which makes it good for checking it.',
      views: { tracks: TRACKS, way: { type: 'row', label: 'the way under the train', index: false }, side: { type: 'row', label: 'longest side branch at each place', index: false } },
      *steps(input) { return yield* race(input, false) },
      code: {
        python: `
def can_turn_round(tracks, front, back):
    links = [[] for _ in range(len(tracks) + 1)]
    for a, b in tracks:
        links[a].append(b)
        links[b].append(a)
    way = way_between(links, front, back)                 #@ way
    m = len(way) - 1                                      #@ way
    for v, neighbours in enumerate(links):                #@ arms
        arms = [length(links, v, x) for x in neighbours]  #@ arms
        if sum(arm >= m for arm in arms) >= 3:            #@ arms
            break
    else:
        return False                                      #@ none
    covered, side = set(way), []                          #@ side
    for v in way:                                         #@ side
        free = [x for x in links[v] if x not in covered]  #@ side
        side.append(max((length(links, v, x) for x in free), default=0))  #@ side
    low, high, i, j = 0, m, 0, m
    while low < high:
        if i <= low:                                      #@ front
            high = min(high, i + m - side[i])             #@ front
            i += 1                                        #@ front
        elif j >= high:                                   #@ back
            low = max(low, j - m + side[j])               #@ back
            j -= 1                                        #@ back
        else:
            return False                                  #@ stuck
    return True                                           #@ reached


def length(links, v, x):
    tracks, layer = 0, [(x, v)]
    while layer:
        tracks += 1
        layer = [(y, w) for w, before in layer for y in links[w] if y != before]
    return tracks


def way_between(links, a, b):
    parent, order = [-1] * len(links), [b]
    parent[b] = b
    for v in order:
        for x in links[v]:
            if parent[x] < 0:
                parent[x] = v
                order.append(x)
    way = [a]
    while way[-1] != b:
        way.append(parent[way[-1]])
    return way
`,
        js: `
function canTurnRound(tracks, front, back) {
  const links = Array.from({ length: tracks.length + 1 }, () => []);
  for (const [a, b] of tracks) {
    links[a].push(b);
    links[b].push(a);
  }
  const way = wayBetween(links, front, back), m = way.length - 1;  //@ way
  const turns = (v) => links[v].filter((x) => lengthOf(links, v, x) >= m).length >= 3;  //@ arms
  if (!links.some((_, v) => turns(v))) return false;      //@ none
  const covered = new Set(way);                           //@ side
  const side = way.map((v) => {                           //@ side
    const free = links[v].filter((x) => !covered.has(x)); //@ side
    return free.reduce((best, x) => Math.max(best, lengthOf(links, v, x)), 0);  //@ side
  });
  let low = 0, high = m, i = 0, j = m;
  while (low < high) {
    if (i <= low) {                                       //@ front
      high = Math.min(high, i + m - side[i]);             //@ front
      i++;                                                //@ front
    } else if (j >= high) {                               //@ back
      low = Math.max(low, j - m + side[j]);               //@ back
      j--;                                                //@ back
    } else return false;                                  //@ stuck
  }
  return true;                                            //@ reached
}

function lengthOf(links, v, x) {
  let tracks = 0, layer = [[x, v]];
  while (layer.length) {
    const next = [];
    for (const [w, before] of layer) {
      for (const y of links[w]) if (y !== before) next.push([y, w]);
    }
    layer = next;
    tracks++;
  }
  return tracks;
}

function wayBetween(links, a, b) {
  const parent = Array(links.length).fill(-1), order = [b];
  parent[b] = b;
  for (const v of order) {
    for (const x of links[v]) {
      if (parent[x] >= 0) continue;
      parent[x] = v;
      order.push(x);
    }
  }
  const way = [a];
  while (way[way.length - 1] !== b) way.push(parent[way[way.length - 1]]);
  return way;
}
`,
        java: `
import java.util.*;

class Solution {
  static List<List<Integer>> links;

  static boolean canTurnRound(int[][] tracks, int front, int back) {
    int n = tracks.length + 1;
    links = new ArrayList<>();
    for (int v = 0; v < n; v++) links.add(new ArrayList<>());
    for (int[] track : tracks) {
      links.get(track[0]).add(track[1]);
      links.get(track[1]).add(track[0]);
    }
    int[] parent = new int[n];                            //@ way
    length(back, -1, parent);                             //@ way
    List<Integer> way = new ArrayList<>(List.of(front));  //@ way
    while (way.get(way.size() - 1) != back) way.add(parent[way.get(way.size() - 1)]);  //@ way
    int m = way.size() - 1;                               //@ way
    boolean turning = false;
    for (int v = 0; v < n && !turning; v++) {             //@ arms
      int arms = 0;                                       //@ arms
      for (int x : links.get(v)) if (length(x, v, null) >= m) arms++;  //@ arms
      turning = arms >= 3;                                //@ arms
    }
    if (!turning) return false;                           //@ none
    Set<Integer> covered = new HashSet<>(way);            //@ side
    int[] side = new int[m + 1];                          //@ side
    for (int k = 0; k <= m; k++) {                        //@ side
      for (int x : links.get(way.get(k))) {               //@ side
        if (!covered.contains(x)) side[k] = Math.max(side[k], length(x, way.get(k), null));
      }
    }
    int low = 0, high = m, i = 0, j = m;
    while (low < high) {
      if (i <= low) {                                     //@ front
        high = Math.min(high, i + m - side[i]);           //@ front
        i++;                                              //@ front
      } else if (j >= high) {                             //@ back
        low = Math.max(low, j - m + side[j]);             //@ back
        j--;                                              //@ back
      } else return false;                                //@ stuck
    }
    return true;                                          //@ reached
  }

  // The places that the longest way from x has if it does not go over v
  static int length(int x, int v, int[] parent) {
    List<int[]> layer = List.of(new int[] {x, v});
    int places = 0;
    for (; !layer.isEmpty(); places++) {
      List<int[]> next = new ArrayList<>();
      for (int[] step : layer) {
        if (parent != null) parent[step[0]] = step[1];
        for (int y : links.get(step[0])) if (y != step[1]) next.add(new int[] {y, step[0]});
      }
      layer = next;
    }
    return places;
  }
}
`,
        cpp: `
#include <algorithm>
#include <set>
#include <utility>
#include <vector>
using namespace std;

vector<int> wayBetween(const vector<vector<int>>& links, int a, int b) {
  vector<int> parent(links.size(), -1), order = {b}, way = {a};
  parent[b] = b;
  for (size_t i = 0; i < order.size(); i++) {
    for (int x : links[order[i]]) {
      if (parent[x] >= 0) continue;
      parent[x] = order[i];
      order.push_back(x);
    }
  }
  while (way.back() != b) way.push_back(parent[way.back()]);
  return way;
}

int lengthOf(const vector<vector<int>>& links, int v, int x) {
  int tracks = 0;
  vector<pair<int, int>> layer = {{x, v}};
  for (; !layer.empty(); tracks++) {
    vector<pair<int, int>> next;
    for (auto [w, before] : layer) {
      for (int y : links[w]) if (y != before) next.push_back({y, w});
    }
    layer = next;
  }
  return tracks;
}

bool canTurnRound(const vector<vector<int>>& tracks, int front, int back) {
  const int n = tracks.size() + 1;
  vector<vector<int>> links(n);
  for (const auto& track : tracks) {
    links[track[0]].push_back(track[1]);
    links[track[1]].push_back(track[0]);
  }
  vector<int> way = wayBetween(links, front, back);       //@ way
  const int m = way.size() - 1;                           //@ way
  bool turning = false;
  for (int v = 0; v < n && !turning; v++) {               //@ arms
    int arms = 0;                                         //@ arms
    for (int x : links[v]) arms += lengthOf(links, v, x) >= m;  //@ arms
    turning = arms >= 3;                                  //@ arms
  }
  if (!turning) return false;                             //@ none
  set<int> covered(way.begin(), way.end());               //@ side
  vector<int> side(m + 1);                                //@ side
  for (int k = 0; k <= m; k++) {                          //@ side
    for (int x : links[way[k]]) {                         //@ side
      if (!covered.count(x)) side[k] = max(side[k], lengthOf(links, way[k], x));
    }
  }
  int low = 0, high = m, i = 0, j = m;
  while (low < high) {
    if (i <= low) {                                       //@ front
      high = min(high, i + m - side[i]);                  //@ front
      i++;                                                //@ front
    } else if (j >= high) {                               //@ back
      low = max(low, j - m + side[j]);                    //@ back
      j--;                                                //@ back
    } else return false;                                  //@ stuck
  }
  return true;                                            //@ reached
}
`,
      },
    },
    {
      id: 'two-sweeps-and-a-race',
      name: 'Two sweeps for all arms, then the race',
      time: 'O(n)', space: 'O(n)',
      cost: 'One search, one sweep inwards and one outwards touch each of the n places once. In the race each step uses up one place of the way, so there are at most m + 1 steps.',
      idea: [
        'Hang the network up at place `back` and sweep from the outside inwards. Each place learns its longest way down, the second longest too, and how many of its arms down hold the train.',
        'A second sweep outwards adds the arm up: one track more than the arm up of the place above, or than its longest way down that does not lead back here. Now you know whether some place has three long arms.',
        'The side branches along the way come from the first sweep as well. Then the race begins: as long as `low` and `high` have not met, the front tries its next branch, or the back does. If there is none left for both, the train is stuck.',
      ],
      right: 'The arm up of a place goes over the place above it, and from there either further up or down into another branch. Both values are known by then, and the second longest way is for the case in which the longest leads back. So all arms are right after two sweeps. In the race an end tries each branch once. That is enough, because the branch does not change, and a deeper `low` or `high` only adds new places.',
      use: 'The one for large networks. Without functions that call themselves it also gets through a line of 100,000 places.',
      views: { tracks: TRACKS, way: { type: 'row', label: 'the way under the train', index: false }, side: { type: 'row', label: 'longest side branch at each place', index: false } },
      *steps(input) { return yield* race(input, true) },
      code: {
        python: `
def can_turn_round(tracks, front, back):
    n = len(tracks) + 1
    links = [[] for _ in range(n)]
    for a, b in tracks:
        links[a].append(b)
        links[b].append(a)
    parent, order = [-1] * n, [back]                      #@ way
    parent[back] = back                                   #@ way
    for v in order:                                       #@ way
        for x in links[v]:
            if parent[x] < 0:
                parent[x] = v
                order.append(x)
    way = [front]                                         #@ way
    while way[-1] != back:                                #@ way
        way.append(parent[way[-1]])
    m, covered = len(way) - 1, set(way)                   #@ way

    down, second, up, arms, side = ([0] * n for _ in range(5))
    for v in reversed(order[1:]):                         #@ inwards
        p, deep = parent[v], down[v] + 1                  #@ inwards
        arms[p] += deep >= m                              #@ inwards
        if deep > down[p]:                                #@ inwards
            down[p], second[p] = deep, down[p]
        elif deep > second[p]:
            second[p] = deep
        if v not in covered:                              #@ inwards
            side[p] = max(side[p], side[v] + 1)
    for v in order[1:]:                                   #@ outwards
        p = parent[v]                                     #@ outwards
        other = second[p] if down[p] == down[v] + 1 else down[p]  #@ outwards
        up[v] = 1 + max(up[p], other)                     #@ outwards
        arms[v] += up[v] >= m                             #@ outwards
    if max(arms) < 3:                                     #@ outwards
        return False                                      #@ none

    low, high, i, j = 0, m, 0, m
    while low < high:
        if i <= low:                                      #@ front
            high = min(high, i + m - side[way[i]])        #@ front
            i += 1                                        #@ front
        elif j >= high:                                   #@ back
            low = max(low, j - m + side[way[j]])          #@ back
            j -= 1                                        #@ back
        else:
            return False                                  #@ stuck
    return True                                           #@ reached
`,
        js: `
function canTurnRound(tracks, front, back) {
  const n = tracks.length + 1, links = Array.from({ length: n }, () => []);
  for (const [a, b] of tracks) {
    links[a].push(b);
    links[b].push(a);
  }
  const parent = Array(n).fill(-1), order = [back];       //@ way
  parent[back] = back;                                    //@ way
  for (const v of order) {                                //@ way
    for (const x of links[v]) {
      if (parent[x] >= 0) continue;
      parent[x] = v;
      order.push(x);
    }
  }
  const way = [front];                                    //@ way
  while (way[way.length - 1] !== back) way.push(parent[way[way.length - 1]]);  //@ way
  const m = way.length - 1, covered = new Set(way);       //@ way

  const [down, second, up, arms, side] = Array.from({ length: 5 }, () => Array(n).fill(0));
  for (let k = n - 1; k > 0; k--) {                       //@ inwards
    const v = order[k], p = parent[v], deep = down[v] + 1;  //@ inwards
    if (deep >= m) arms[p]++;                             //@ inwards
    if (deep > down[p]) {                                 //@ inwards
      second[p] = down[p];
      down[p] = deep;
    } else if (deep > second[p]) second[p] = deep;
    if (!covered.has(v)) side[p] = Math.max(side[p], side[v] + 1);  //@ inwards
  }
  for (let k = 1; k < n; k++) {                           //@ outwards
    const v = order[k], p = parent[v];                    //@ outwards
    const other = down[p] === down[v] + 1 ? second[p] : down[p];  //@ outwards
    up[v] = 1 + Math.max(up[p], other);                   //@ outwards
    if (up[v] >= m) arms[v]++;                            //@ outwards
  }
  if (!arms.some((count) => count >= 3)) return false;    //@ none

  let low = 0, high = m, i = 0, j = m;
  while (low < high) {
    if (i <= low) {                                       //@ front
      high = Math.min(high, i + m - side[way[i]]);        //@ front
      i++;                                                //@ front
    } else if (j >= high) {                               //@ back
      low = Math.max(low, j - m + side[way[j]]);          //@ back
      j--;                                                //@ back
    } else return false;                                  //@ stuck
  }
  return true;                                            //@ reached
}
`,
        java: `
import java.util.*;

class Solution {
  static boolean canTurnRound(int[][] tracks, int front, int back) {
    int n = tracks.length + 1;
    List<List<Integer>> links = new ArrayList<>();
    for (int v = 0; v < n; v++) links.add(new ArrayList<>());
    for (int[] track : tracks) {
      links.get(track[0]).add(track[1]);
      links.get(track[1]).add(track[0]);
    }
    int[] parent = new int[n], order = new int[n];        //@ way
    Arrays.fill(parent, -1);                              //@ way
    order[0] = parent[back] = back;                       //@ way
    for (int k = 0, size = 1; k < n; k++) {               //@ way
      for (int x : links.get(order[k])) {
        if (parent[x] >= 0) continue;
        parent[x] = order[k];
        order[size++] = x;
      }
    }
    boolean[] covered = new boolean[n];                   //@ way
    List<Integer> way = new ArrayList<>();                //@ way
    for (int v = front; ; v = parent[v]) {                //@ way
      way.add(v);                                         //@ way
      covered[v] = true;                                  //@ way
      if (v == back) break;                               //@ way
    }
    int m = way.size() - 1;                               //@ way

    int[] down = new int[n], second = new int[n], up = new int[n], arms = new int[n];
    int[] side = new int[n];
    for (int k = n - 1; k > 0; k--) {                     //@ inwards
      int v = order[k], p = parent[v], deep = down[v] + 1;  //@ inwards
      if (deep >= m) arms[p]++;                           //@ inwards
      if (deep > down[p]) {                               //@ inwards
        second[p] = down[p];
        down[p] = deep;
      } else if (deep > second[p]) second[p] = deep;
      if (!covered[v]) side[p] = Math.max(side[p], side[v] + 1);  //@ inwards
    }
    boolean turning = arms[back] >= 3;
    for (int k = 1; k < n; k++) {                         //@ outwards
      int v = order[k], p = parent[v];                    //@ outwards
      int other = down[p] == down[v] + 1 ? second[p] : down[p];  //@ outwards
      up[v] = 1 + Math.max(up[p], other);                 //@ outwards
      if (up[v] >= m) arms[v]++;                          //@ outwards
      if (arms[v] >= 3) turning = true;                   //@ outwards
    }
    if (!turning) return false;                           //@ none

    int low = 0, high = m, i = 0, j = m;
    while (low < high) {
      if (i <= low) {                                     //@ front
        high = Math.min(high, i + m - side[way.get(i)]);  //@ front
        i++;                                              //@ front
      } else if (j >= high) {                             //@ back
        low = Math.max(low, j - m + side[way.get(j)]);    //@ back
        j--;                                              //@ back
      } else return false;                                //@ stuck
    }
    return true;                                          //@ reached
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

bool canTurnRound(const vector<vector<int>>& tracks, int front, int back) {
  const int n = tracks.size() + 1;
  vector<vector<int>> links(n);
  for (const auto& track : tracks) {
    links[track[0]].push_back(track[1]);
    links[track[1]].push_back(track[0]);
  }
  vector<int> parent(n, -1), order = {back};              //@ way
  parent[back] = back;                                    //@ way
  for (int k = 0; k < n; k++) {                           //@ way
    for (int x : links[order[k]]) {
      if (parent[x] >= 0) continue;
      parent[x] = order[k];
      order.push_back(x);
    }
  }
  vector<int> way = {front};                              //@ way
  while (way.back() != back) way.push_back(parent[way.back()]);  //@ way
  vector<bool> covered(n);                                //@ way
  for (int v : way) covered[v] = true;                    //@ way
  const int m = way.size() - 1;                           //@ way

  vector<int> down(n), second(n), up(n), arms(n), side(n);
  for (int k = n - 1; k > 0; k--) {                       //@ inwards
    int v = order[k], p = parent[v], deep = down[v] + 1;  //@ inwards
    if (deep >= m) arms[p]++;                             //@ inwards
    if (deep > down[p]) {                                 //@ inwards
      second[p] = down[p];
      down[p] = deep;
    } else if (deep > second[p]) second[p] = deep;
    if (!covered[v]) side[p] = max(side[p], side[v] + 1); //@ inwards
  }
  for (int k = 1; k < n; k++) {                           //@ outwards
    int v = order[k], p = parent[v];                      //@ outwards
    int other = down[p] == down[v] + 1 ? second[p] : down[p];  //@ outwards
    up[v] = 1 + max(up[p], other);                        //@ outwards
    if (up[v] >= m) arms[v]++;                            //@ outwards
  }
  if (*max_element(arms.begin(), arms.end()) < 3) return false;  //@ none

  int low = 0, high = m, i = 0, j = m;
  while (low < high) {
    if (i <= low) {                                       //@ front
      high = min(high, i + m - side[way[i]]);             //@ front
      i++;                                                //@ front
    } else if (j >= high) {                               //@ back
      low = max(low, j - m + side[way[j]]);               //@ back
      j--;                                                //@ back
    } else return false;                                  //@ stuck
  }
  return true;                                            //@ reached
}
`,
      },
    },
  ],
  wrong: [
    { name: 'Only asks whether there is a turning place', js: drive({ race: 'return true;' }) },
    { name: 'Lets each end go in only once', js: drive({ race: 'high = m - side[front]; for (; j >= Math.max(0, high); j--) low = Math.max(low, j - m + side[way[j]]); return low >= high;' }) },
    { name: 'Gives up when the front cannot move', js: drive({ race: `if (side[front] === 0) return false; ${RACE}` }) },
    { name: 'Only asks whether the ends get past each other', js: drive({ turning: 'true' }) },
    { name: 'Is content with two long arms', js: drive({ turning: 'arms.some((a, v) => a >= 2 && links[v].length > 2)' }) },
    { name: 'Counts only arms that are free', js: drive({ down: ' && !under.has(v)', up: ' && !under.has(p)' }) },
    { name: 'Counts the places of the train, not its tracks', js: drive({ long: 'm + 1' }) },
  ],
  mistakes: [
    { title: 'A turning place the train cannot get to', text: 'Three long arms somewhere are needed, but they are not enough. If the train lies across a fork and its ends stand in short branches, it may never get free. Check both.', wrong: 'Only asks whether there is a turning place', shows: { tracks: [[0, 1], [0, 2], [0, 3], [3, 4], [4, 7], [3, 5], [5, 6]], front: 1, back: 2 } },
    { title: 'Once in and once out', text: 'After the back went into its branch, the front stands at a place it could not reach before. There may be a deeper branch, which helps the back again. Go on until neither end finds anything new.', wrong: 'Lets each end go in only once', shows: { tracks: [[4, 1], [1, 0], [4, 6], [6, 9], [6, 7], [7, 8], [5, 4], [5, 10], [10, 11], [11, 12], [2, 5], [3, 2], [13, 3]], front: 1, back: 9 } },
    { title: 'Stopping at a dead end', text: 'If the engine stands at a dead end, the train can still go backwards. Only when both ends have no new branch is it stuck.', wrong: 'Gives up when the front cannot move', shows: { tracks: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6]], front: 0, back: 2 } },
    { title: 'Arms under the train count too', text: 'An arm is as long as its longest way, no matter what stands on it now. By the time the train turns round there, it has left that place.', wrong: 'Counts only arms that are free', shows: { tracks: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6]], front: 1, back: 3 } },
    { title: 'Places or tracks', text: 'A train over three places is two tracks long. Once it stands in an arm with its end at the fork, it needs two tracks of this arm, not three.', wrong: 'Counts the places of the train, not its tracks', shows: { tracks: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6]], front: 0, back: 2 } },
  ],
  questions: [
    { q: 'How exactly does the train turn round at the fork?', a: 'It comes out of the first arm with the engine ahead and goes into the second one until the last waggon stands at the fork. Then it goes backwards into the third, until the engine stands at the fork, and then forwards into the first. Now the engine is where the last waggon used to be.' },
    { q: 'Why does it get back to its old place afterwards?', a: 'Each move can be taken back. Turned round, the train goes the same way home: where the front went before, now the back goes, over the same places.' },
    { q: 'Does it matter which turning place I take?', a: 'No. The race does not ask for the place. If the ends together can reach all places of the way, every fork on it is free for one of them, whichever turning place lies behind it.' },
    { q: 'How many moves does it take?', a: 'This way does not say. The search over all positions does, because it goes move by move. But with up to n² positions it is only good for small networks.' },
    { q: 'What if there is a ring in the tracks?', a: 'Then there can be several ways between two places, and a train may turn round on the ring itself. The rule with the three arms no longer holds, and it becomes a different question.' },
  ],
  related: ['longest-way-between-two-nodes', 'two-beads-that-stay-at-the-same-height', 'height-for-every-root', 'longest-way-in-a-tree-with-lengths', 'balance-point-of-a-tree'],
}
