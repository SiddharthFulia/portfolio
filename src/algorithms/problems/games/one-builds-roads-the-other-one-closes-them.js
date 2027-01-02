const upTo = (n) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
const sayAll = (xs) => (xs.length < 2 ? xs.join() : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`)
const plural = (k, one, many) => `${k} ${k === 1 ? one : many}`
// Which places hang together by the roads that `ok` lets through
function clumps(places, roads, ok = () => true) {
  const up = upTo(places), top = (x) => { while (up[x] !== x) x = up[x]; return x }
  roads.forEach(([a, b], i) => { if (ok(i)) up[top(a)] = top(b) })
  return up.map((_, x) => top(x))
}
const whole = (places, roads, ok) => new Set(clumps(places, roads, ok)).size === 1
// Can the builder still win from here? '.' free, 'P' paved, 'x' closed
function player(places, roads) {
  const known = new Map(), put = (s, i, c) => s.slice(0, i) + c + s.slice(i + 1)
  const wins = (s) => {
    if (!known.has(s)) {
      const free = upTo(s.length).filter((i) => s[i] === '.')
      known.set(s, free.length ? free.every((e) => reply(put(s, e, 'x')) !== undefined) : whole(places, roads, (i) => s[i] === 'P'))
    }
    return known.get(s)
  }
  // The state after the best answer of the builder, or nothing when he cannot win any more
  const reply = (s) => { const free = upTo(s.length).filter((i) => s[i] === '.'); return free.length ? free.map((f) => put(s, f, 'P')).find(wins) : wins(s) ? s : undefined }
  return { wins, reply, put }
}
// The map. Roads between the same two places are one line, with their number
function map(places, roads, tones = {}, tone = {}) {
  const many = new Map()
  for (const [a, b] of roads) { const key = `${Math.min(a, b)} ${Math.max(a, b)}`; many.set(key, (many.get(key) ?? 0) + 1) }
  return { nodes: upTo(places).map(String), edges: [...many].map(([key, k]) => [...key.split(' ').map(Number), ...(k > 1 ? [k] : [])]), pos: upTo(places).map((i) => [1 - Math.cos((2 * Math.PI * i) / places), 1 - Math.sin((2 * Math.PI * i) / places)]), paths: Object.fromEntries(Object.entries(tones).filter(([, l]) => l.length).map(([t, l]) => [t, l.map((e) => [...roads[e]])])), tone }
}
const ofState = (s) => ({ kept: upTo(s.length).filter((i) => s[i] === 'P'), gone: upTo(s.length).filter((i) => s[i] === 'x') })
const MAP = { type: 'graph', label: 'the map' }
const name = (roads, e) => `${roads[e][0]}-${roads[e][1]}`
// The same answer in quite another way, for the large tests: give each road two random weights, one per network. The rank of this table is the number of roads in both networks
function byRank({ places, roads }) {
  if (!whole(places, roads)) return -1
  const P = 1000003, mix = (x) => { let h = (x * 7919 + 104729) % P; for (let i = 0; i < 4; i++) h = (h * h + 12345 + x) % P; return h || 1 }
  const power = (a, k) => { let r = 1; for (; k; k >>= 1) { if (k & 1) r = (r * a) % P; a = (a * a) % P } return r }
  const rows = roads.map(([a, b], i) => { const row = Array(2 * places).fill(0), u = mix(2 * i + 1), v = mix(2 * i + 2); row[a] = u; row[b] = P - u; row[places + a] = v; row[places + b] = P - v; return row })
  let rank = 0
  for (let c = 0; c < 2 * places; c++) {
    const at = rows.findIndex((r, i) => i >= rank && r[c])
    if (at < 0) continue
    ;[rows[at], rows[rank]] = [rows[rank], rows[at]]
    const own = rows[rank], back = power(own[c], P - 2)
    for (let i = rank + 1; i < rows.length; i++) if (rows[i][c]) { const f = (rows[i][c] * back) % P; for (let k = c; k < own.length; k++) rows[i][k] = (rows[i][k] + (P - f) * own[k]) % P }
    rank++
  }
  return 2 * (places - 1) - rank
}
const mixed = (r, places, roads) => { const to = r.shuffle(upTo(places)); return { places, roads: r.shuffle(roads).map(([a, b]) => (r.chance(0.5) ? [to[a], to[b]] : [to[b], to[a]])) } }

export default {
  rank: 23059,
  title: 'One builds roads, the other one closes them',
  known: ['Shannon switching game', 'matroid union', 'edge disjoint spanning trees'],
  also: ['bridg-it', 'game of gale', 'two disjoint spanning trees', 'cut and join game', 'maker breaker connectivity', 'tree packing', 'lehman theorem'],
  level: 'very hard',
  sections: ['advanced-graphs', 'greedy'],
  parts: { games: 'chase-find-connect' },
  tags: ['game theory', 'graph', 'breadth-first search', 'union-find'],
  topics: ['graphs'],
  about: 'The closer digs up a dirt road, then the builder paves one. How many roads does the builder need in advance to connect all places for certain?',

  task: [
    'A country has `places` places, numbered from 0, and only dirt roads. Each entry `[a, b]` in `roads` is one road between two different places. There may be several roads between the same two.',
    'Two people play on this map. The **closer** begins and digs up one dirt road, which is closed for good. Then the **builder** paves one dirt road that is still open. Nobody can close a paved road. They go on in turn until no dirt road is left. The builder wins if everybody can then get from every place to every other one on **paved roads**. Otherwise the closer wins. Both know the whole map and make no mistakes.',
    'To make the game fair, the builder may pave some roads **before** it begins. Return the smallest number of roads with which he can always win, if he chooses them well. If not even all roads together connect all places, return -1.',
  ],
  call: {
    name: 'roadsInAdvance',
    takes: {
      places: { type: 'int', label: 'Number of places', min: 1, max: 100, most: 9 },
      roads: { type: 'int[][]', label: 'Dirt roads', min: 0, max: 99, least: 0, upTo: 400, most: 10 },
    },
    gives: 'int',
    valid: ({ places, roads }) => (roads.some((r) => r.length !== 2 || r[0] >= places || r[1] >= places || r[0] === r[1]) ? 'Each road joins two different places that exist.' : undefined),
  },
  examples: [
    { in: { places: 5, roads: [[0, 2], [4, 0], [0, 1], [3, 0], [3, 1], [1, 2], [3, 2]] }, out: 1, why: 'Only the road 4-0 leads to place 4. The closer would dig it up at once, so it has to be paved before. Among the places 0 to 3 the builder then has a good answer to everything.' },
    { in: { places: 4, roads: [[0, 2], [2, 0], [0, 2], [2, 1], [1, 3], [3, 2]] }, out: 1, why: 'Three of the six roads join 0 and 2, and one of them is of no use. The ring 1, 2, 3 is too weak: if the closer digs up 2-1 and the builder paves 1-3, then 3-2 is closed as well. One road of this ring has to be paved before.' },
    { in: { places: 4, roads: [[1, 0], [3, 2], [0, 1], [2, 3]] }, out: -1, why: 'No road leads from 0 and 1 to 2 and 3.' },
  ],
  limits: [
    { is: '1 to 100 places', so: 'The places can be divided into groups in far more ways than any computer can go through.' },
    { is: 'Up to 400 roads', so: 'Each of them is open, paved or closed. To play through all of that works for about ten roads, not for 400.' },
  ],
  hints: [
    'When is the builder safe? Say he has a network of roads that connects all places, and the closer digs up one road of it. What does the builder need to mend it with one road?',
    'Two networks that each connect all places and have no road in common are enough: a road of the second one mends the first. And a road that is paved belongs to both from then on. So how many roads are missing if the map does not hold two such networks?',
    'Put as many roads as possible into two networks without circles. If a road closes a circle in both, a road of that circle may move to the other network to make room, and one from there may move back. Search for the shortest such chain.',
  ],
  asks: {
    views: { map: MAP },
    *steps({ places, roads }) {
      const show = (say, tones, tone) => ({ say, map: map(places, roads, tones, tone) })
      yield show('Five places and seven dirt roads. The closer digs one up, the builder paves one, and so on until none is open.')
      yield show('The closer begins and takes 4-0. Now nobody can ever get to place 4, and the builder has lost.', { bad: [1] }, { bad: [4] })
      yield show('So the builder paves this road before the game. Now the closer has to look for something else.', { kept: [1] })
      yield show('The closer digs up 0-1, and the builder answers with 1-2.', { kept: [1, 5], gone: [2] })
      yield show('The closer digs up 3-1, and the builder answers with 3-2.', { kept: [1, 5, 6], gone: [2, 4] })
      yield show('The closer digs up 0-2, and the builder paves the last one, 3-0. All five places are connected.', { good: [1, 5, 6, 3], gone: [2, 4, 0] }, { good: upTo(5) })
      yield show('He has an answer to every other attack too, and without a road in advance he loses. Return 1.', { kept: [1] })
    },
  },
  hidden: [
    { name: 'A single place', in: { places: 1, roads: [] }, breaks: 'Returning -1 because there is no road. A single place is connected with itself, so nothing has to be paved.', catches: ['Gives up when there are few roads'] },
    { name: 'Two roads side by side', in: { places: 2, roads: [[1, 0], [0, 1]] }, breaks: 'Taking both for the same road. If one is closed, the other one is still there.', catches: ['Takes roads side by side as one'] },
    { name: 'A ring of five', in: { places: 5, roads: [[0, 3], [3, 1], [1, 4], [4, 2], [2, 0]] }, breaks: 'Looking only for roads without a way round. Here each road has one, but the closer gets two or three of the five.', catches: ['Counts roads without a way round'] },
    { name: 'Enough roads in one corner', in: { places: 5, roads: [[0, 1], [1, 0], [0, 1], [0, 1], [1, 2], [2, 3], [3, 4], [4, 1]] }, breaks: 'Counting roads alone. Eight would do for five places, but four of them join the same two.', catches: ['Counts the roads only'] },
    { name: 'The wrong road first', in: { places: 5, roads: [[1, 3], [1, 0], [1, 4], [1, 2], [0, 4], [4, 2], [0, 2], [3, 0]] }, breaks: 'Filling the first network and giving the rest to the second one. A star in the first one leaves a circle for the second.', catches: ['Fills one network, then the other'] },
    { name: 'The builder would need the first move', in: { places: 3, roads: [[2, 0], [0, 1], [1, 2]] }, breaks: 'Mixing up who begins. If the builder began, the ring of three would be safe without any help.', catches: ['Lets the builder begin'] },
    { name: 'A place with a single road', in: { places: 4, roads: [[3, 1], [1, 3], [1, 0], [3, 0], [0, 2]] }, breaks: 'Believing that strong neighbours help. The one road to place 2 is closed at once if it is not paved.', catches: ['Lets the builder begin'] },
    { name: 'A place without a road', in: { places: 4, roads: [[0, 1], [1, 3], [3, 0], [0, 3], [1, 0]] }, breaks: 'Returning how many roads are missing. Place 2 has none that could be paved, so the answer is -1.', catches: ['Does not see that the map falls apart'] },
    { name: 'Three roads have to move', in: { places: 5, roads: [[1, 2], [0, 4], [2, 3], [4, 3], [0, 1], [3, 0], [1, 3], [3, 2]] }, breaks: 'Giving up when one exchange is not enough. The last road fits only after three others have changed sides.', catches: ['Exchanges only one road'] },
    { name: 'A long exchange and a weak place', in: { places: 6, roads: [[0, 1], [4, 5], [4, 1], [0, 2], [0, 5], [2, 3], [0, 4], [3, 1], [5, 4]] }, breaks: 'Paving one road too many, because the networks could hold one more. A single road is missing here.', catches: ['Exchanges only one road'] },
    { name: 'Two rings without a way between them', in: { places: 6, roads: [[0, 2], [2, 4], [4, 0], [1, 3], [3, 5], [5, 1], [0, 2], [1, 3]] }, breaks: 'Looking only for places without a road. Every place has two or more here, and still half of them are out of reach.', catches: ['Does not see that the map falls apart'] },
    {
      name: 'Ring of strong villages', size: 100,
      make: (r, n) => { const k = Math.max(1, Math.floor(n / 5)), roads = upTo(k).flatMap((g) => upTo(5).flatMap((i) => upTo(i).map((j) => [5 * g + i, 5 * g + j]))); for (let g = 0; g < k && k > 1; g++) roads.push([5 * g, 5 * ((g + 1) % k) + 1]); return mixed(r, 5 * k, roads) },
      want: () => 18, breaks: 'Counting roads alone. There are 220 for 100 places, more than the 198 that two networks need. But the 20 villages are joined by 20 single roads, where 38 would be needed.', catches: ['play-everything', 'divide-the-places', 'Counts the roads only', 'Counts roads without a way round'],
    },
    { name: 'Most places, one large ring', size: 100, make: (r, n) => mixed(r, n, upTo(n).map((i) => [i, (i + 1) % n])), want: () => 98, breaks: 'Trying how many roads are needed, one set after the other. Here the answer is 98 of 100.', catches: ['play-everything', 'divide-the-places', 'Counts roads without a way round'] },
    { name: 'Most roads, by chance', size: 100, make: 'random', want: byRank, breaks: 'Exchanging only one road. In a large map the chains of exchanges are often longer.', catches: ['play-everything', 'divide-the-places', 'Fills one network, then the other', 'Exchanges only one road'] },
    { name: 'Two long lines hidden among 400 roads', size: 100, make: 'worst', want: () => 0, breaks: 'Stopping one short. Two lines through all places are hidden here, and the 202 other roads help only ten places. The first network must not just take what comes first.', catches: ['play-everything', 'divide-the-places', 'Fills one network, then the other'] },
  ],
  random: (r, n) => {
    const places = n ?? r.int(1, 6), roads = [], add = (a, b) => { if (a !== b) roads.push(r.chance(0.5) ? [a, b] : [b, a]) }
    if (n) { for (let v = 1; v < n; v++) add(v, r.int(Math.max(0, v - 9), v - 1)); while (roads.length < Math.min(400, 2 * n - 6)) { const a = r.int(0, n - 1); add(a, r.int(0, n - 1)) } return mixed(r, n, roads) }
    if (r.chance(0.85)) for (let v = 1; v < places; v++) add(v, r.int(0, v - 1))
    for (let more = places > 1 ? r.int(0, 8 - roads.length) : 0; more > 0; more--) { const a = r.int(0, places - 1); add(a, r.chance(0.3) ? (a + 1) % places : r.int(0, places - 1)) }
    return { places, roads: r.shuffle(roads) }
  },
  worst: (n) => {
    const places = Math.min(100, Math.max(2, n)), step = upTo(places).map((i) => (i % 2 ? places - 1 - (i >> 1) : i >> 1)), line = upTo(places - 1).map((i) => [i, i + 1])
    const roads = [...line.slice(0, places >> 1), ...line.map((_, i) => [step[i], step[i + 1]]), ...line.slice(places >> 1)], near = Math.min(9, places - 1), from = places - 1 - near
    while (roads.length < 4 * places) roads.push([from + (roads.length % near), from + (roads.length % near) + 1])
    return { places, roads }
  },

  approaches: [
    {
      id: 'play-everything',
      name: 'Play every game to the end',
      time: 'O(3ᵐ · m²)', space: 'O(3ᵐ · m)', growth: false,
      cost: 'm is the number of roads. Each one is open, paved or closed, and for each state the closer and the builder try up to m roads. Ten roads make 59,049 states, 20 roads 3.5 billion.',
      idea: [
        'Write the state as a text with one letter for each road: open, paved or closed. When no road is open, look whether the paved ones connect all places.',
        'Otherwise it is the closer’s turn. The builder wins from here if he has a good answer to **every** road that the closer digs up, that is **one** open road after which he wins again. Keep the result for each state.',
        'Then try sets of roads to pave in advance: first none, then each single road, then each pair, and so on. The first size with which the builder wins is the answer.',
      ],
      right: 'The function follows the rules word for word, and it looks at all moves of both. Each round closes and paves a road, so it comes to an end. The sets are tried by size, so the first one that works has the smallest size.',
      use: 'For tiny maps, and to check whether a clever rule is true.',
      views: { map: MAP },
      *steps({ places, roads }) {
        const m = roads.length, { wins, reply, put } = player(places, roads), blank = '.'.repeat(m), show = (s, extra = {}, tone = {}) => map(places, roads, { ...ofState(s), ...extra }, tone)
        if (!whole(places, roads)) { const c = clumps(places, roads); yield { at: 'apart', say: 'Even with all roads paved, some places cannot be reached. Return -1.', vars: {}, map: map(places, roads, {}, { bad: upTo(places).filter((v) => c[v] !== c[0]) }) }; return -1 }
        const sets = (k, start, s) => (k === 0 ? (wins(s) ? s : undefined) : upTo(m).slice(start).reduce((found, i) => found ?? sets(k - 1, i + 1, put(s, i, 'P')), undefined))
        let k = 0, s
        for (; (s = sets(k, 0, blank)) === undefined; k++) {
          const e = k ? -1 : upTo(m).find((i) => reply(put(blank, i, 'x')) === undefined)
          yield { at: 'more', say: k ? `${plural(k, 'road', 'roads')} in advance: the closer wins against every choice. Try one more.` : `Nothing in advance: the closer digs up ${name(roads, e)}, and the builder has no answer that wins. Try one road.`, vars: {}, map: k ? show(blank) : show(blank, { bad: [e] }) }
        }
        const before = s
        yield { at: 'enough', say: k ? `With ${sayAll(upTo(m).filter((i) => s[i] === 'P').map((i) => name(roads, i)))} paved before he can win. One of these games goes like this.` : 'The builder needs nothing in advance. One of these games goes like this.', vars: {}, map: show(s) }
        while (s.includes('.')) {
          const e = s.indexOf('.'), after = put(s, e, 'x'), next = reply(after), f = upTo(m).find((i) => next[i] !== after[i])
          s = next
          yield { at: f === undefined ? 'close' : ['close', 'pave'], say: `The closer digs up ${name(roads, e)}${f === undefined ? '. That was the last one' : `, the builder answers with ${name(roads, f)}`}.`, vars: {}, map: f === undefined ? show(s) : map(places, roads, { ...ofState(s), kept: ofState(s).kept.filter((i) => i !== f), now: [f] }) }
        }
        yield { at: ['last', 'end'], say: `All places are connected, and he wins against all other attacks as well. Return ${k}.`, vars: {}, map: map(places, roads, { good: ofState(s).kept, gone: ofState(s).gone }, { good: upTo(places) }) }
        return [...before].filter((c) => c === 'P').length
      },
      code: {
        python: `
from functools import cache                  # keeps every result

def roads_in_advance(places, roads):
    def connected(state):
        top = list(range(places))
        def find(x):
            while top[x] != x:
                x = top[x]
            return x
        for (a, b), mark in zip(roads, state):
            if mark == 'P':
                top[find(a)] = find(b)
        return len({find(x) for x in range(places)}) == 1

    def put(state, i, mark):
        return state[:i] + mark + state[i + 1:]

    def answer(state):                       # the builder's turn
        free = [f for f in range(len(roads)) if state[f] == '.']
        if not free:
            return wins(state)
        return any(wins(put(state, f, 'P')) for f in free)   #@ pave

    def wins(state):                         # the closer's turn
        free = [e for e in range(len(roads)) if state[e] == '.']
        if not free:
            return connected(state)                  #@ last
        return all(answer(put(state, e, 'x')) for e in free)   #@ close

    wins = cache(wins)

    def enough(k, start, state):
        if k == 0:
            return wins(state)                       #@ enough
        return any(enough(k - 1, i + 1, put(state, i, 'P'))
                   for i in range(start, len(roads)))

    if not connected('P' * len(roads)):
        return -1                                    #@ apart
    k = 0
    while not enough(k, 0, '.' * len(roads)):
        k += 1                                       #@ more
    return k                                         #@ end
`,
        js: `
function roadsInAdvance(places, roads) {
  const m = roads.length, known = new Map();
  const connected = (state) => {
    const top = Array.from({ length: places }, (_, x) => x);
    const find = (x) => { while (top[x] !== x) x = top[x]; return x; };
    roads.forEach(([a, b], i) => { if (state[i] === 'P') top[find(a)] = find(b); });
    return top.every((_, x) => find(x) === find(0));
  };
  const put = (state, i, mark) => state.slice(0, i) + mark + state.slice(i + 1);
  function answer(state) {   // the builder's turn
    if (!state.includes('.')) return wins(state);
    for (let f = 0; f < m; f++) {
      if (state[f] === '.' && wins(put(state, f, 'P'))) return true;   //@ pave
    }
    return false;
  }
  function wins(state) {   // the closer's turn
    if (known.has(state)) return known.get(state);
    let good = true;
    if (!state.includes('.')) good = connected(state);   //@ last
    for (let e = 0; e < m && good; e++) {
      if (state[e] === '.') good = answer(put(state, e, 'x'));   //@ close
    }
    known.set(state, good);
    return good;
  }
  function enough(k, start, state) {
    if (k === 0) return wins(state);                 //@ enough
    for (let i = start; i < m; i++) {
      if (enough(k - 1, i + 1, put(state, i, 'P'))) return true;
    }
    return false;
  }
  if (!connected('P'.repeat(m))) return -1;          //@ apart
  let k = 0;
  while (!enough(k, 0, '.'.repeat(m))) k++;          //@ more
  return k;                                          //@ end
}
`,
        java: `
import java.util.HashMap;
import java.util.Map;

class Solution {
  static int places;
  static int[][] roads;
  static Map<String, Boolean> known;

  static int find(int[] top, int x) {
    while (top[x] != x) x = top[x];
    return x;
  }

  static boolean connected(String state) {
    int[] top = new int[places];
    for (int x = 0; x < places; x++) top[x] = x;
    for (int i = 0; i < roads.length; i++) {
      if (state.charAt(i) == 'P') top[find(top, roads[i][0])] = find(top, roads[i][1]);
    }
    for (int x = 0; x < places; x++) if (find(top, x) != find(top, 0)) return false;
    return true;
  }

  static String put(String state, int i, char mark) {
    return state.substring(0, i) + mark + state.substring(i + 1);
  }

  static boolean answer(String state) {   // the builder's turn
    if (state.indexOf('.') < 0) return wins(state);
    for (int f = 0; f < state.length(); f++) {
      if (state.charAt(f) == '.' && wins(put(state, f, 'P'))) return true;   //@ pave
    }
    return false;
  }

  static boolean wins(String state) {   // the closer's turn
    if (known.containsKey(state)) return known.get(state);
    boolean good = true;
    if (state.indexOf('.') < 0) good = connected(state);   //@ last
    for (int e = 0; e < state.length() && good; e++) {
      if (state.charAt(e) == '.') good = answer(put(state, e, 'x'));   //@ close
    }
    known.put(state, good);
    return good;
  }

  static boolean enough(int k, int start, String state) {
    if (k == 0) return wins(state);                  //@ enough
    for (int i = start; i < state.length(); i++) {
      if (enough(k - 1, i + 1, put(state, i, 'P'))) return true;
    }
    return false;
  }

  static int roadsInAdvance(int placeCount, int[][] roadList) {
    places = placeCount;
    roads = roadList;
    known = new HashMap<>();
    if (!connected("P".repeat(roads.length))) return -1;   //@ apart
    int k = 0;
    while (!enough(k, 0, ".".repeat(roads.length))) k++;   //@ more
    return k;                                        //@ end
  }
}
`,
        cpp: `
#include <string>
#include <unordered_map>
#include <vector>
using namespace std;

struct Play {
  int places;
  const vector<vector<int>>& roads;
  unordered_map<string, bool> known;

  static int find(const vector<int>& top, int x) {
    while (top[x] != x) x = top[x];
    return x;
  }

  bool connected(const string& state) const {
    vector<int> top(places);
    for (int x = 0; x < places; x++) top[x] = x;
    for (size_t i = 0; i < roads.size(); i++) {
      if (state[i] == 'P') top[find(top, roads[i][0])] = find(top, roads[i][1]);
    }
    for (int x = 0; x < places; x++) if (find(top, x) != find(top, 0)) return false;
    return true;
  }

  static string put(string state, size_t i, char mark) {
    state[i] = mark;
    return state;
  }

  bool answer(const string& state) {   // the builder's turn
    if (state.find('.') == string::npos) return wins(state);
    for (size_t f = 0; f < state.size(); f++) {
      if (state[f] == '.' && wins(put(state, f, 'P'))) return true;   //@ pave
    }
    return false;
  }

  bool wins(const string& state) {   // the closer's turn
    const auto it = known.find(state);
    if (it != known.end()) return it->second;
    bool good = true;
    if (state.find('.') == string::npos) good = connected(state);   //@ last
    for (size_t e = 0; e < state.size() && good; e++) {
      if (state[e] == '.') good = answer(put(state, e, 'x'));   //@ close
    }
    return known[state] = good;
  }

  bool enough(int k, size_t start, const string& state) {
    if (k == 0) return wins(state);                  //@ enough
    for (size_t i = start; i < state.size(); i++) {
      if (enough(k - 1, i + 1, put(state, i, 'P'))) return true;
    }
    return false;
  }
};

int roadsInAdvance(int places, const vector<vector<int>>& roads) {
  Play play{places, roads, {}};
  if (!play.connected(string(roads.size(), 'P'))) return -1;   //@ apart
  int k = 0;
  while (!play.enough(k, 0, string(roads.size(), '.'))) k++;   //@ more
  return k;                                          //@ end
}
`,
      },
    },
    {
      id: 'divide-the-places',
      name: 'Divide the places into groups in every way',
      time: 'O(B · m)', space: 'O(n)', growth: false,
      cost: 'n is the number of places, m the number of roads, and B the number of ways to divide n places into groups. B is 52 for 5 places, 115,975 for 10 and already 51 thousand billion for 20.',
      idea: [
        'Look at the map from the closer’s side. He picks some **groups of places** and digs up only roads between different groups. To connect g groups, the builder needs at least g - 1 paved roads between them.',
        'Say c roads run between the groups, and f of them are paved in advance. Of the c - f others the closer gets every second one, and he begins. So the builder ends up with f roads and half of c - f, rounded down. That must be g - 1 or more, and so f has to be at least **2 · (g - 1) - c**.',
        'So every way to form groups demands a number of roads. Go through all of them and return the largest demand. If some groups have no road between them at all, the map falls apart.',
      ],
      right: [
        'The demand is a true lower bound, as the closer can play like that. The surprising part is that the largest demand is also enough. Tutte and Nash-Williams proved it in 1961: if no way of forming groups demands anything, the map holds two networks without a common road, and with them the builder wins.',
        'Each road paved in advance lowers a demand by at most one, and a well chosen one lowers the largest. For over a million small maps the result was the same as in the full play.',
      ],
      use: 'To show somebody why fewer roads are not enough: a single set of groups is the proof.',
      views: { map: { type: 'graph', label: 'the map, one colour for each group' } },
      *steps({ places, roads }) {
        const group = Array(places).fill(0), TONES = ['good', 'pair', 'now', 'kept', 'gone', 'bad']
        const see = (of) => {
          const tone = {}
          of.forEach((g, v) => { (tone[TONES[g % TONES.length]] ??= []).push(v) })
          return { map: map(places, roads, { bad: upTo(roads.length).filter((i) => of[roads[i][0]] !== of[roads[i][1]]) }, tone) }
        }
        let best = 0, tried = 0, told = 0, apart = false
        const list = []
        const go = (v, g) => {
          if (v === places) { const c = roads.filter(([a, b]) => group[a] !== group[b]).length; tried++; if (g > 1 && !c) apart = true; list.push([[...group], g, c, 2 * (g - 1) - c]); return }
          for (let i = 0; i <= g; i++) { group[v] = i; go(v + 1, Math.max(g, i + 1)) }
        }
        go(0, 0)
        yield { at: 'start', say: 'All places in one group demand nothing. Now divide them in every possible way.', vars: { best: 0 }, ...see(list[0][0]) }
        const top = Math.max(...list.map((x) => x[3]))
        for (const [of, g, c, need] of list.slice(1)) {
          if (apart ? c : need <= best && !(told < 3 && need > best - 2)) continue
          if (apart) { yield { at: 'apart', say: `There is no road between these ${g} groups. So the places can never be connected. Return -1.`, vars: {}, ...see(of) }; return -1 }
          best = Math.max(best, need)
          told++
          yield { at: 'demand', say: `${g} groups need ${plural(g - 1, 'paved road', 'paved roads')} between them, and there ${c === 1 ? 'is' : 'are'} ${plural(c, 'road', 'roads')}. 2 · ${g - 1} - ${c} = ${need}. The largest demand is ${best}.`, vars: { best }, ...see(of) }
        }
        const last = list.find((x) => x[3] === top)
        yield { at: 'end', say: `${plural(tried, 'way', 'ways')} to divide ${plural(places, 'place', 'places')}, and no demand is larger than ${best}. Return ${best}.`, vars: { best }, ...see(last[0]) }
        return best
      },
      code: {
        python: `
def roads_in_advance(places, roads):
    group = [0] * places
    best, apart = 0, False                           #@ start

    def divide(v, groups):
        nonlocal best, apart
        if v == places:
            between = sum(1 for a, b in roads if group[a] != group[b])
            if groups > 1 and between == 0:
                apart = True                         #@ apart
            best = max(best, 2 * (groups - 1) - between)   #@ demand
            return
        for g in range(groups + 1):          # into an old group or a new one
            group[v] = g
            divide(v + 1, max(groups, g + 1))

    divide(0, 0)
    return -1 if apart else best                     #@ end
`,
        js: `
function roadsInAdvance(places, roads) {
  const group = new Array(places).fill(0);
  let best = 0, apart = false;                       //@ start
  function divide(v, groups) {
    if (v === places) {
      let between = 0;
      for (const [a, b] of roads) if (group[a] !== group[b]) between++;
      if (groups > 1 && between === 0) apart = true;   //@ apart
      best = Math.max(best, 2 * (groups - 1) - between);   //@ demand
      return;
    }
    for (let g = 0; g <= groups; g++) {   // into an old group or a new one
      group[v] = g;
      divide(v + 1, Math.max(groups, g + 1));
    }
  }
  divide(0, 0);
  return apart ? -1 : best;                          //@ end
}
`,
        java: `
class Solution {
  static int[] group;
  static int[][] roads;
  static int best;
  static boolean apart;

  static void divide(int v, int groups) {
    if (v == group.length) {
      int between = 0;
      for (int[] r : roads) if (group[r[0]] != group[r[1]]) between++;
      if (groups > 1 && between == 0) apart = true;   //@ apart
      best = Math.max(best, 2 * (groups - 1) - between);   //@ demand
      return;
    }
    for (int g = 0; g <= groups; g++) {   // into an old group or a new one
      group[v] = g;
      divide(v + 1, Math.max(groups, g + 1));
    }
  }

  static int roadsInAdvance(int places, int[][] roadList) {
    group = new int[places];
    roads = roadList;
    best = 0;                                        //@ start
    apart = false;                                   //@ start
    divide(0, 0);
    return apart ? -1 : best;                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

struct Divider {
  const vector<vector<int>>& roads;
  vector<int> group;
  int best = 0;
  bool apart = false;

  void divide(size_t v, int groups) {
    if (v == group.size()) {
      int between = 0;
      for (const auto& r : roads) between += group[r[0]] != group[r[1]];
      if (groups > 1 && between == 0) apart = true;   //@ apart
      best = max(best, 2 * (groups - 1) - between);   //@ demand
      return;
    }
    for (int g = 0; g <= groups; g++) {   // into an old group or a new one
      group[v] = g;
      divide(v + 1, max(groups, g + 1));
    }
  }
};

int roadsInAdvance(int places, const vector<vector<int>>& roads) {
  Divider all{roads, vector<int>(places)};           //@ start
  all.divide(0, 0);
  return all.apart ? -1 : all.best;                  //@ end
}
`,
      },
    },
    {
      id: 'two-networks-and-chains',
      name: 'Two networks and chains of exchanges',
      time: 'O(m · n²)', space: 'O(n + m)', growth: false,
      cost: 'n is the number of places, m the number of roads. For each road one search. It visits at most 2n roads, and for each of them it walks along one circle of at most n roads. Mostly it ends much earlier.',
      idea: [
        'Two networks without a common road that both connect everything would have n - 1 roads each. So fill two networks **without circles** with as many roads as possible. Every road that is missing to 2 · (n - 1) is one the builder has to pave in advance.',
        'Take the roads one after the other. If a road closes no circle in one of the networks, put it there. Otherwise it may still go in: **one road of that circle moves to the other network**. If it closes a circle there as well, a road of that circle has to move back, and so on.',
        'Search for the shortest chain like this with a queue. At the end of the chain some road fits without a circle. Then move them all, and the networks together have one road more. If the queue runs empty, this road does not help, now or later.',
      ],
      right: [
        'Two full networks are enough to win: if a road of the one is closed, it falls into two parts, and the other one has a road between these parts. The builder paves it, and from then on it belongs to both. If a road is missing in one network, he paves in advance a road of the other one that joins two of its parts. That fills exactly one gap.',
        'If a search ends without success, all roads it has visited lie among the same places, and both networks connect these places already. More than that no two networks can hold there. So nothing is lost by leaving the road out.',
      ],
      use: 'For every “as many as possible in two or more groups, and each group must stay free of circles”.',
      views: { map: { type: 'graph', label: 'first network green, second network blue' }, queue: { type: 'queue', label: 'roads that would have to move' } },
      *steps({ places, roads }) {
        const net = roads.map(() => 0), of = (t, but = []) => upTo(roads.length).filter((i) => net[i] === t && !but.includes(i))
        const draw = (tones = {}, tone = {}) => { const used = Object.values(tones).flat(); return map(places, roads, { good: of(1, used), pair: of(2, used), ...tones }, tone) }
        const way = (t, u, v) => {
          const from = new Map([[u, -1]]), todo = [u]
          for (const x of todo) for (const i of of(t)) if (roads[i].includes(x)) { const y = roads[i][0] + roads[i][1] - x; if (!from.has(y)) { from.set(y, i); todo.push(y) } }
          if (!from.has(v)) return undefined
          const out = []
          for (let x = v; from.get(x) >= 0;) { const i = from.get(x); out.push(i); x = roads[i][0] + roads[i][1] - x }
          return out
        }
        const word = ['', 'first', 'second']
        yield { at: 'empty', say: `Two networks without circles shall take in as many roads as possible. At best that is ${places - 1} each, ${2 * (places - 1)} in all.`, vars: { used: 0 }, map: draw(), queue: { cells: [] } }
        let used = 0
        for (let e = 0; e < roads.length; e++) {
          const queue = [e], cause = new Map([[e, -1]])
          let end
          for (const x of queue) {
            for (const t of [1, 2]) {
              if (net[x] === t) continue
              const circle = way(t, ...roads[x])
              if (!circle) { end = [x, t]; break }
              for (const y of circle) if (!cause.has(y)) { cause.set(y, x); queue.push(y) }
            }
            if (end) break
          }
          if (!end) { yield { at: 'useless', say: `${name(roads, e)} closes a circle in both networks, and no chain helps: both connect these places already. Leave it out.`, vars: { used }, map: draw({ bad: [e] }), queue: { cells: queue.slice(0, 6).map((i) => name(roads, i)) } }; continue }
          const chain = []
          for (let [x, t] = end; x >= 0;) { chain.push([x, t]); const old = net[x]; x = cause.get(x); t = old }
          used++
          if (chain.length > 1) yield { at: 'circle', say: `${name(roads, e)} closes a circle in both networks. So look which roads of these circles could move to the other side.`, vars: { used: used - 1 }, map: draw({ now: [e] }), queue: { cells: queue.slice(0, 6).map((i) => name(roads, i)) } }
          for (const [x, t] of chain) net[x] = t
          const moved = [...chain].reverse()
          yield { at: chain.length > 1 ? ['fits', 'move'] : 'fits', say: chain.length > 1 ? `${moved.slice(0, 5).map(([x, t], i) => `${name(roads, x)} ${i ? 'moves to' : 'goes into'} the ${word[t]}`).join(', ')}${moved.length > 5 ? ' and so on' : ''}. That makes ${used}.` : `${name(roads, e)} closes no circle in the ${word[end[1]]} network, so it goes in there. That makes ${used}.`, vars: { used }, map: draw({ now: chain.map(([x]) => x) }), queue: { cells: [] } }
        }
        if (!whole(places, roads)) { const c = clumps(places, roads); yield { at: 'apart', say: 'Some places cannot be reached at all, so no road in advance helps. Return -1.', vars: { used }, map: draw({}, { bad: upTo(places).filter((v) => c[v] !== c[0]) }), queue: { cells: [] } }; return -1 }
        const out = 2 * (places - 1) - used
        yield { at: 'end', say: `Two full networks would have ${2 * (places - 1)} roads, and these have ${used}. ${out ? `So ${out} ${out === 1 ? 'is' : 'are'} missing` : 'Nothing is missing'}. Return ${out}.`, vars: { used }, map: draw(), queue: { cells: [] } }
        return out
      },
      code: {
        python: `
def roads_in_advance(places, roads):
    net = [0] * len(roads)                   # 0: in none, else network 1 or 2
    up, deep = [None] * 3, [None] * 3        # both networks, hung up at their tops

    def hang(t):
        ways = [[] for _ in range(places)]
        for i, (a, b) in enumerate(roads):
            if net[i] == t:
                ways[a].append((b, i))
                ways[b].append((a, i))
        up[t], deep[t] = [-1] * places, [-1] * places
        for top in range(places):
            if deep[t][top] < 0:
                deep[t][top], todo = 0, [top]
                for x in todo:
                    for y, i in ways[x]:
                        if deep[t][y] < 0:
                            up[t][y], deep[t][y] = i, deep[t][x] + 1
                            todo.append(y)

    def circle(t, a, b):                     # roads from a to b, None if not joined
        out = []
        while a != b:
            if deep[t][a] < deep[t][b]:
                a, b = b, a
            i = up[t][a]
            if i < 0:
                return None
            out.append(i)
            a = roads[i][0] + roads[i][1] - a
        return out

    def add(e):
        cause, queue = {e: -1}, [e]
        for x in queue:
            for t in (1, 2):
                if t == net[x]:
                    continue
                ring = circle(t, *roads[x])          #@ circle
                if ring is None:                     #@ fits
                    while x >= 0:
                        net[x], t, x = t, net[x], cause[x]   #@ move
                    return True
                for y in ring:
                    if y not in cause:
                        cause[y] = x
                        queue.append(y)
        return False                                 #@ useless

    used = 0                                         #@ empty
    hang(1)
    hang(2)
    for e in range(len(roads)):
        if add(e):
            used += 1
            hang(1)
            hang(2)
    top = list(range(places))
    def find(x):
        while top[x] != x:
            x = top[x]
        return x
    for a, b in roads:
        top[find(a)] = find(b)
    if len({find(x) for x in range(places)}) > 1:
        return -1                                    #@ apart
    return 2 * (places - 1) - used                   #@ end
`,
        js: `
function roadsInAdvance(places, roads) {
  const net = new Array(roads.length).fill(0);   // 0: in none, else network 1 or 2
  const up = [], deep = [];                      // both networks, hung up at their tops
  const hang = (t) => {
    const ways = Array.from({ length: places }, () => []);
    roads.forEach((road, i) => {
      if (net[i] === t) for (const x of road) ways[x].push(i);
    });
    up[t] = new Array(places).fill(-1);
    deep[t] = new Array(places).fill(-1);
    for (let top = 0; top < places; top++) {
      if (deep[t][top] >= 0) continue;
      deep[t][top] = 0;
      const todo = [top];
      for (const x of todo) {
        for (const i of ways[x]) {
          const y = roads[i][0] + roads[i][1] - x;
          if (deep[t][y] < 0) { up[t][y] = i; deep[t][y] = deep[t][x] + 1; todo.push(y); }
        }
      }
    }
  };
  const circle = (t, a, b) => {   // roads from a to b, null if not joined
    const out = [];
    while (a !== b) {
      if (deep[t][a] < deep[t][b]) [a, b] = [b, a];
      const i = up[t][a];
      if (i < 0) return null;
      out.push(i);
      a = roads[i][0] + roads[i][1] - a;
    }
    return out;
  };
  const add = (e) => {
    const cause = new Map([[e, -1]]), queue = [e];
    for (const x of queue) {
      for (const t of [1, 2]) {
        if (t === net[x]) continue;
        const ring = circle(t, roads[x][0], roads[x][1]);   //@ circle
        if (!ring) {                                 //@ fits
          for (let y = x, to = t; y >= 0; y = cause.get(y)) {
            const old = net[y];
            net[y] = to;                             //@ move
            to = old;
          }
          return true;
        }
        for (const y of ring) if (!cause.has(y)) { cause.set(y, x); queue.push(y); }
      }
    }
    return false;                                    //@ useless
  };
  let used = 0;                                      //@ empty
  hang(1);
  hang(2);
  for (let e = 0; e < roads.length; e++) {
    if (add(e)) { used++; hang(1); hang(2); }
  }
  const top = Array.from({ length: places }, (_, x) => x);
  const find = (x) => { while (top[x] !== x) x = top[x]; return x; };
  for (const [a, b] of roads) top[find(a)] = find(b);
  if (top.some((_, x) => find(x) !== find(0))) return -1;   //@ apart
  return 2 * (places - 1) - used;                    //@ end
}
`,
        java: `
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

class Solution {
  static int places;
  static int[][] roads, up, deep;   // both networks, hung up at their tops
  static int[] net;                 // 0: in none, else network 1 or 2

  static void hang(int t) {
    List<List<Integer>> ways = new ArrayList<>();
    for (int x = 0; x < places; x++) ways.add(new ArrayList<>());
    for (int i = 0; i < roads.length; i++) {
      if (net[i] == t) { ways.get(roads[i][0]).add(i); ways.get(roads[i][1]).add(i); }
    }
    Arrays.fill(up[t], -1);
    Arrays.fill(deep[t], -1);
    for (int top = 0; top < places; top++) {
      if (deep[t][top] >= 0) continue;
      deep[t][top] = 0;
      List<Integer> todo = new ArrayList<>(List.of(top));
      for (int k = 0; k < todo.size(); k++) {
        int x = todo.get(k);
        for (int i : ways.get(x)) {
          int y = roads[i][0] + roads[i][1] - x;
          if (deep[t][y] < 0) { up[t][y] = i; deep[t][y] = deep[t][x] + 1; todo.add(y); }
        }
      }
    }
  }

  static List<Integer> circle(int t, int a, int b) {   // null if not joined
    List<Integer> out = new ArrayList<>();
    while (a != b) {
      if (deep[t][a] < deep[t][b]) { int c = a; a = b; b = c; }
      int i = up[t][a];
      if (i < 0) return null;
      out.add(i);
      a = roads[i][0] + roads[i][1] - a;
    }
    return out;
  }

  static boolean add(int e) {
    int[] cause = new int[roads.length];
    Arrays.fill(cause, -2);
    cause[e] = -1;
    List<Integer> queue = new ArrayList<>(List.of(e));
    for (int k = 0; k < queue.size(); k++) {
      int x = queue.get(k);
      for (int t = 1; t <= 2; t++) {
        if (t == net[x]) continue;
        List<Integer> ring = circle(t, roads[x][0], roads[x][1]);   //@ circle
        if (ring == null) {                          //@ fits
          for (int y = x, to = t; y >= 0; y = cause[y]) {
            int old = net[y];
            net[y] = to;                             //@ move
            to = old;
          }
          return true;
        }
        for (int y : ring) if (cause[y] == -2) { cause[y] = x; queue.add(y); }
      }
    }
    return false;                                    //@ useless
  }

  static int find(int[] top, int x) {
    while (top[x] != x) x = top[x];
    return x;
  }

  static int roadsInAdvance(int placeCount, int[][] roadList) {
    places = placeCount; roads = roadList;
    net = new int[roads.length];
    up = new int[3][places]; deep = new int[3][places];
    int used = 0;                                    //@ empty
    hang(1); hang(2);
    for (int e = 0; e < roads.length; e++) {
      if (add(e)) { used++; hang(1); hang(2); }
    }
    int[] top = new int[places];
    for (int x = 0; x < places; x++) top[x] = x;
    for (int[] r : roads) top[find(top, r[0])] = find(top, r[1]);
    for (int x = 0; x < places; x++) {
      if (find(top, x) != find(top, 0)) return -1;   //@ apart
    }
    return 2 * (places - 1) - used;                  //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

struct Networks {
  int places;
  const vector<vector<int>>& roads;
  vector<int> net;             // 0: in none, else network 1 or 2
  vector<int> up[3], deep[3];  // both networks, hung up at their tops

  void hang(int t) {
    vector<vector<int>> ways(places);
    for (size_t i = 0; i < roads.size(); i++) {
      if (net[i] == t) { ways[roads[i][0]].push_back(i); ways[roads[i][1]].push_back(i); }
    }
    up[t].assign(places, -1);
    deep[t].assign(places, -1);
    for (int top = 0; top < places; top++) {
      if (deep[t][top] >= 0) continue;
      deep[t][top] = 0;
      vector<int> todo{top};
      for (size_t k = 0; k < todo.size(); k++) {
        const int x = todo[k];
        for (int i : ways[x]) {
          const int y = roads[i][0] + roads[i][1] - x;
          if (deep[t][y] >= 0) continue;
          up[t][y] = i;
          deep[t][y] = deep[t][x] + 1;
          todo.push_back(y);
        }
      }
    }
  }

  bool circle(int t, int a, int b, vector<int>& out) {   // false if not joined
    out.clear();
    while (a != b) {
      if (deep[t][a] < deep[t][b]) swap(a, b);
      const int i = up[t][a];
      if (i < 0) return false;
      out.push_back(i);
      a = roads[i][0] + roads[i][1] - a;
    }
    return true;
  }

  bool add(int e) {
    vector<int> cause(roads.size(), -2), queue{e}, ring;
    cause[e] = -1;
    for (size_t k = 0; k < queue.size(); k++) {
      const int x = queue[k];
      for (int t = 1; t <= 2; t++) {
        if (t == net[x]) continue;
        if (!circle(t, roads[x][0], roads[x][1], ring)) {   //@ circle fits
          for (int y = x, to = t; y >= 0; y = cause[y]) {
            swap(net[y], to);                        //@ move
          }
          return true;
        }
        for (int y : ring) if (cause[y] == -2) { cause[y] = x; queue.push_back(y); }
      }
    }
    return false;                                    //@ useless
  }
};

int find(const vector<int>& top, int x) {
  while (top[x] != x) x = top[x];
  return x;
}

int roadsInAdvance(int places, const vector<vector<int>>& roads) {
  Networks both{places, roads, vector<int>(roads.size()), {}, {}};
  int used = 0;                                      //@ empty
  both.hang(1);
  both.hang(2);
  for (size_t e = 0; e < roads.size(); e++) {
    if (both.add((int)e)) { used++; both.hang(1); both.hang(2); }
  }
  vector<int> top(places);
  iota(top.begin(), top.end(), 0);
  for (const auto& r : roads) top[find(top, r[0])] = find(top, r[1]);
  for (int x = 0; x < places; x++) {
    if (find(top, x) != find(top, 0)) return -1;     //@ apart
  }
  return 2 * (places - 1) - used;                    //@ end
}
`,
      },
    },
  ],
  wrong: [
    ['Fills one network, then the other', 'const rest = roads.filter((r) => !join(one, r));\n  const used = roads.length - rest.length + rest.filter((r) => join(two, r)).length;\n  return 2 * (places - 1) - used;'],
    ['Exchanges only one road', `const nets = [[], []], free = (list) => { const t = start(); return list.every((r) => join(t, r)); };
  for (const r of roads) {
    const into = nets.find((l) => free([...l, r]));
    if (into) { into.push(r); continue; }
    search: for (const i of [0, 1]) for (const x of nets[i]) {
      const less = nets[i].filter((y) => y !== x);
      if (free([...less, r]) && free([...nets[1 - i], x])) { nets[i] = [...less, r]; nets[1 - i].push(x); break search; }
    }
  }
  return 2 * (places - 1) - nets[0].length - nets[1].length;`],
    ['Counts the roads only', 'return Math.max(0, 2 * (places - 1) - roads.length);'],
    ['Counts roads without a way round', 'return roads.filter((r) => { const t = start(); return !whole(t, roads.filter((x) => x !== r)); }).length;'],
    ['Lets the builder begin', 'return Math.max(0, best(roads) - 1);'],
    ['Takes roads side by side as one', "const seen = new Set();\n  return best(roads.filter(([a, b]) => { const key = Math.min(a, b) + ' ' + Math.max(a, b); return !seen.has(key) && seen.add(key); }));"],
    ['Does not see that the map falls apart', 'return best(roads);', true],
    ['Gives up when there are few roads', 'return roads.length < places ? -1 : best(roads);'],
  ].map(([title, body, apart]) => ({
    name: title,
    js: `
function roadsInAdvance(places, roads) {
  const start = () => Array.from({ length: places }, (_, x) => x);
  const find = (t, x) => { while (t[x] !== x) x = t[x]; return x; };
  const join = (t, [a, b]) => { const x = find(t, a), y = find(t, b); t[x] = y; return x !== y; };
  const whole = (t, list) => { list.forEach((r) => join(t, r)); return t.every((_, x) => find(t, x) === find(t, 0)); };
  const best = (list) => {   // chains of exchanges
    const net = list.map(() => 0);
    const ring = (t, [a, b]) => {
      const from = new Map([[a, -1]]), todo = [a];
      for (const x of todo) list.forEach((r, i) => {
        if (net[i] !== t || (r[0] !== x && r[1] !== x)) return;
        const y = r[0] + r[1] - x;
        if (!from.has(y)) { from.set(y, i); todo.push(y); }
      });
      if (!from.has(b)) return null;
      const out = [];
      for (let x = b; from.get(x) >= 0;) { const i = from.get(x); out.push(i); x = list[i][0] + list[i][1] - x; }
      return out;
    };
    let used = 0;
    for (let e = 0; e < list.length; e++) {
      const cause = new Map([[e, -1]]), queue = [e];
      search: for (const x of queue) for (const t of [1, 2]) {
        if (t === net[x]) continue;
        const all = ring(t, list[x]);
        if (!all) { for (let y = x, to = t; y >= 0; y = cause.get(y)) { const old = net[y]; net[y] = to; to = old; } used++; break search; }
        for (const y of all) if (!cause.has(y)) { cause.set(y, x); queue.push(y); }
      }
    }
    return 2 * (places - 1) - used;
  };
  ${apart ? '' : 'if (!whole(start(), roads)) return -1;\n  '}const one = start(), two = start();
  ${body}
}
`,
  })),
  mistakes: [
    { title: 'Counting roads alone', text: 'Two networks need 2 · (n - 1) roads, but not every set of that many will do. Roads that are crowded in one corner do not help the others.', wrong: 'Counts the roads only', shows: { places: 4, roads: [[3, 0], [0, 3], [3, 0], [3, 0], [3, 1], [1, 2]] } },
    { title: 'Looking only for roads without a way round', text: 'A road without a way round must be paved, that is true. But a ring has none of them and is weak all the same: the closer digs up two of its roads, and it falls apart.', wrong: 'Counts roads without a way round', shows: { places: 4, roads: [[0, 2], [2, 1], [1, 3], [3, 0]] } },
    { title: 'Filling the first network carelessly', text: 'The first network may take exactly the roads that the second one needs. With exchanges the mistake is mended afterwards.', wrong: 'Fills one network, then the other', shows: { places: 4, roads: [[3, 0], [3, 1], [3, 2], [0, 1], [1, 2], [2, 0]] } },
    { title: 'Exchanging only one road', text: 'Sometimes the road that moves over closes a circle on the other side too, and a second one has to move back. Only a search along the whole chain finds that.', wrong: 'Exchanges only one road', shows: { places: 4, roads: [[2, 3], [1, 0], [0, 3], [2, 1], [2, 0], [0, 1]] } },
    { title: 'Mixing up who begins', text: 'If the builder began, he could do without one of the roads. So the answer would be one less, and never below 0.', wrong: 'Lets the builder begin', shows: { places: 3, roads: [[1, 0], [0, 2]] } },
  ],
  questions: [
    { q: 'How does the builder play to win?', a: 'He keeps the two networks in mind. If the closer digs up a road that is in none of them, he paves any road. If it is a road of one network, he paves a road of the other one that joins the two parts again, and counts it for both networks from then on.' },
    { q: 'Which roads should he pave in advance?', a: 'Take the two networks from the last way. Where one of them falls into parts, pave a road of the other one that leads from one part to another. Do that until both connect all places.' },
    { q: 'What if only two places have to be connected?', a: 'That is the game Claude Shannon thought of. Alfred Lehman solved it in 1964 with the same idea: the builder wins as second player if two networks without a common road connect the same set of places and both of the two are in it.' },
    { q: 'Does it work with three networks?', a: 'The chains work for any number of networks: a road may then move to each of the others. Three networks would protect the builder if the closer dug up two roads in each turn.' },
    { q: 'Can the search be made faster?', a: 'Yes. When a search finds no chain, both networks connect all places it has touched. Join these places to one clump, and skip each later road with both ends in the same clump.' },
  ],
  related: ['is-it-a-spanning-tree', 'most-expensive-spanning-tree', 'ways-that-share-no-road', 'where-does-one-guard-always-catch-the-thief'],
}
