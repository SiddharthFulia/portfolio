const upTo = (k) => Array.from({ length: k }, (_, i) => i)
const nameOf = (i) => (i < 26 ? String.fromCharCode(65 + i) : `X${i}`)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const min = (x) => (x === 1 ? '1 minute' : `${x} minutes`)
const drives = (x) => (x === 1 ? '1 drive' : `${x} drives`)
const link = (a, b) => `${nameOf(a)}–${nameOf(b)}`
const total = (streets) => streets.reduce((sum, s) => sum + s[2], 0)
// The old town of the first sample: two rows of three crossings
const OLD_TOWN = '[[0,1,9],[0,3,4],[0,4,5],[1,2,2],[1,5,9],[2,5,2],[3,4,4],[4,5,2]]'
const SPOTS = { [OLD_TOWN]: [[0, 0], [1.25, 0], [2.5, 0], [0, 1], [1.25, 1], [2.5, 1]] }
const countAt = (n, streets) => { const at = Array(n).fill(0); for (const [a, b] of streets) { at[a]++; at[b]++ } return at }
// The shortest minutes between any two crossings, and the first crossing on the way from one to the other
function waysBetween(n, streets) {
  const dist = upTo(n).map((a) => upTo(n).map((b) => (a === b ? 0 : Infinity))), first = upTo(n).map(() => upTo(n))
  for (const [a, b, m] of streets) dist[a][b] = dist[b][a] = m
  for (const mid of upTo(n)) for (const a of upTo(n)) for (const b of upTo(n)) if (dist[a][mid] + dist[mid][b] < dist[a][b]) { dist[a][b] = dist[a][mid] + dist[mid][b]; first[a][b] = first[a][mid] }
  const way = (a, b) => { const out = [a]; while (a !== b) out.push(a = first[a][b]); return out }
  return { dist, way }
}
const pairsOf = (way) => way.slice(1).map((b, i) => [way[i], b])
// The map of the town. A street of `twice` is drawn a second time beside itself
function painter(n, streets) {
  const nodes = upTo(n).map(nameOf), pos = SPOTS[JSON.stringify(streets)]
  const own = ([a, b]) => streets.find(([x, y]) => (x === a && y === b) || (x === b && y === a)).slice(0, 2)
  return (twice = [], tone = {}, colour = 'pair', counted = true) => {
    const again = twice.map(own), at = countAt(n, [...streets, ...again])
    return { nodes, ...(pos ? { pos } : {}), edges: [...streets, ...again], paths: { [colour]: again }, tone, ...(counted ? { notes: at } : {}) }
  }
}
const oddOnes = (n, streets) => countAt(n, streets).flatMap((x, i) => (x % 2 ? [i] : []))
const connected = (n, streets) => { const seen = new Set([0]); for (const x of seen) for (const [a, b] of streets) { if (a === x) seen.add(b); if (b === x) seen.add(a) } return seen.size === n }
// The beginning that the wrong answers share: the sum, the odd crossings and all shortest ways
const START = `
  const dist = Array.from({ length: n }, (_, a) => Array.from({ length: n }, (_, b) => (a === b ? 0 : Infinity)));
  const count = Array(n).fill(0);
  let sum = 0;
  for (const [a, b, m] of streets) { dist[a][b] = dist[b][a] = m; count[a]++; count[b]++; sum += m; }
  const direct = dist.map((row) => [...row]);
  for (let mid = 0; mid < n; mid++) for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) dist[a][b] = Math.min(dist[a][b], dist[a][mid] + dist[mid][b]);
  const odd = [];
  count.forEach((x, i) => { if (x % 2) odd.push(i); });`

export default {
  rank: 791,
  title: 'Shortest tour over all links',
  known: ['Chinese postman problem', 'route inspection problem'],
  also: ['arc routing', 'minimum weight T-join', 'shortest closed walk that covers every edge', 'street sweeper route', 'make a graph Eulerian'],
  level: 'very hard',
  sections: ['shortest-paths'],
  tags: ['graph', 'shortest path', 'matching', 'bitmask', 'dynamic programming'],
  topics: ['floyd-warshall', 'graphs'],
  about: 'A sweeping machine has to drive along every street of a town and come back. Which streets does it drive twice to be done soonest?',

  task: [
    'It is the morning after the carnival, and confetti lies in every street of the old town. A small sweeping machine has to drive along **each street at least once** and come back to where it began.',
    'The town has `n` crossings, numbered from 0. An entry `[a, b, minutes]` in `streets` is a street between the crossings `a` and `b`. One drive along it takes so many minutes, in either direction, and a second drive takes just as long. Two crossings are joined by at most one street. From every crossing you can get to every other one.',
    'Return the fewest minutes such a round can take. The start does not matter: a round is closed, so it can begin at any of its crossings.',
    'The drawings call crossing 0 A, crossing 1 B and so on. So nobody mixes them up with the minutes.',
  ],
  call: {
    name: 'sweepingMinutes',
    takes: {
      n: { type: 'int', label: 'Crossings', min: 2, max: 100, most: 7 },
      streets: { type: 'int[][]', label: 'Streets (a, b, minutes)', min: 0, max: 99, least: 1, upTo: 250, most: 9 },
    },
    gives: 'int',
    valid({ n, streets }) {
      if (streets.some((s) => s.length !== 3)) return 'Each street needs two crossings and its minutes, such as [0, 3, 4].'
      if (streets.some(([a, b]) => a === b)) return 'A street has to join two different crossings.'
      const far = streets.flatMap(([a, b]) => [a, b]).find((x) => x >= n)
      if (far !== undefined) return `There is no crossing ${far}. With ${n} crossings the last one is ${n - 1}.`
      if (streets.some((s) => s[2] < 1 || s[2] > 60)) return 'A drive along a street takes 1 to 60 minutes.'
      if (new Set(streets.map(([a, b]) => Math.min(a, b) * n + Math.max(a, b))).size < streets.length) return 'Between two crossings there may be only one street.'
      if (!connected(n, streets)) return 'From every crossing there has to be a way to every other one.'
      if (oddOnes(n, streets).length > 18) return 'At most 18 crossings may have an odd number of streets.'
    },
  },
  examples: [
    { in: { n: 6, streets: [[0, 1, 9], [0, 3, 4], [0, 4, 5], [1, 2, 2], [1, 5, 9], [2, 5, 2], [3, 4, 4], [4, 5, 2]] }, out: 46, why: 'All streets once are 37 minutes. In the round A, D, E, A, E, F, C, B, C, F, B, A the streets A–E, B–C and C–F are driven twice: 5 + 2 + 2 = 9 minutes more.' },
    { in: { n: 5, streets: [[0, 1, 3], [1, 2, 4], [2, 0, 6], [2, 3, 1], [3, 4, 5], [4, 2, 7]] }, out: 26, why: 'Two loops that touch at crossing C. The round A, B, C, D, E, C, A drives every street once, so nothing is added to the 26 minutes.' },
    { in: { n: 4, streets: [[3, 0, 6], [3, 1, 2], [3, 2, 11]] }, out: 38, why: 'Three dead ends. Who drives into one has to come out again, so each street counts twice: 2 · (6 + 2 + 11) = 38 minutes.' },
  ],
  limits: [
    { is: '2 to 100 crossings, 1 to 250 streets', so: 'Each street is driven once or twice. With 250 streets these are far more selections than anybody can try.' },
    { is: 'At most 18 crossings have an odd number of streets', so: '18 crossings can be put into pairs in 34,459,425 ways. They make only 262,144 different sets.', met: ({ n, streets }) => oddOnes(n, streets).length === 18 },
    { is: 'A drive takes 1 to 60 minutes', met: ({ streets }) => streets.some((s) => s[2] === 1) && streets.some((s) => s[2] === 60) },
  ],
  hints: [
    'Follow the machine through one crossing: it comes in on one street and leaves on another. What does that say about the number of drives at this crossing over the whole round?',
    'Take a crossing where three streets meet and drive one of them twice. It is all right now. But what has happened at the other end of this street?',
    'The second drives form ways from one odd crossing to another. So the question becomes: who is paired with whom? Is it always right to begin with the two that are nearest to each other?',
  ],
  asks: {
    views: { town: { type: 'graph', label: 'the old town, numbers: minutes' }, round: { type: 'row', label: 'the round', index: false } },
    *steps({ n, streets }) {
      const paint = painter(n, streets), stuck = [0, 3, 4, 0, 1, 2, 5, 1], full = [0, 3, 4, 0, 4, 5, 2, 1, 2, 5, 1, 0]
      const draw = (say, state, round = []) => ({ say, town: state, round: { cells: round.map(nameOf) } })
      const walked = (way, colour, twice = [], tone = {}) => ({ ...paint(twice, tone, 'pair', false), paths: { [colour]: pairsOf(way) } })
      yield draw('The old town has six crossings, A to F, and eight streets. The number at a street says how many minutes one drive takes.', paint([], {}, 'pair', false))
      yield draw('The machine begins at A and drives A, D, E, A, B, C, F, B. Now it is stuck: all three streets at B are swept.', walked(stuck, 'now', [], { bad: [1] }), stuck)
      yield draw('The street E–F is still full. And B has three streets: one to come in, one to go out, one to come in again, and none to leave by. No round avoids that.', { ...walked(stuck, 'now', [], { bad: [4, 5] }) }, stuck)
      yield draw('A street may be driven twice, but a second drive takes its minutes again. This round drives A–E, B–C and C–F twice.', walked(full, 'good', [[0, 4], [1, 2], [2, 5]]), full)
      yield draw('Every street once is 37 minutes, and the second drives are 5 + 2 + 2 = 9 more. No round is shorter, so return 46.', walked(full, 'good', [[0, 4], [1, 2], [2, 5]]), full)
    },
  },
  hidden: [
    { name: 'A single street', in: { n: 2, streets: [[1, 0, 60]] }, breaks: 'Code that adds up all streets and overlooks the odd crossings.', catches: ['Adds up all streets and overlooks the odd crossings'] },
    { name: 'A ring', in: { n: 4, streets: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 0, 1]] }, breaks: 'Code that drives back along a street although it need not: here every crossing has two streets, so each is driven once.' },
    { name: 'Everybody with everybody', in: { n: 4, streets: [[0, 1, 5], [0, 2, 9], [0, 3, 4], [1, 2, 3], [1, 3, 8], [2, 3, 7]] }, breaks: 'Code that adds up all streets and overlooks the odd crossings.', catches: ['Adds up all streets and overlooks the odd crossings'] },
    { name: 'A row', in: { n: 4, streets: [[0, 1, 5], [1, 2, 4], [2, 3, 5]] }, breaks: 'Code that repeats the cheapest street at every odd crossing.', catches: ['Adds up all streets and overlooks the odd crossings', 'Repeats the cheapest street at every odd crossing'] },
    { name: 'The nearest two in the middle of a row', in: { n: 5, streets: [[0, 1, 5], [1, 2, 4], [2, 3, 5], [1, 4, 6], [4, 2, 6]] }, breaks: 'Code that always pairs the two odd crossings that are nearest to each other.', catches: ['Adds up all streets and overlooks the odd crossings', 'Always pairs the two odd crossings that are nearest to each other', 'Repeats the cheapest street at every odd crossing'] },
    { name: 'The nearest two on a ring', in: { n: 6, streets: [[0, 1, 2], [1, 2, 3], [2, 3, 2], [3, 0, 20], [0, 4, 9], [4, 2, 8], [1, 5, 7], [5, 3, 9]] }, breaks: 'Code that adds up all streets and overlooks the odd crossings.', catches: ['Adds up all streets and overlooks the odd crossings'] },
    { name: 'The detour is shorter than the street', in: { n: 4, streets: [[0, 1, 30], [0, 2, 2], [2, 1, 2], [0, 3, 3], [3, 1, 3]] }, breaks: 'Code that repairs a pair only along the one street that joins the two.', catches: ['Adds up all streets and overlooks the odd crossings', 'Repairs a pair only along the one street that joins the two'] },
    { name: 'Six odd crossings', in: { n: 6, streets: [[0, 1, 4], [1, 2, 9], [2, 3, 3], [3, 4, 8], [4, 5, 5], [5, 0, 7], [0, 3, 12], [1, 4, 6], [2, 5, 10]] }, breaks: 'Code that adds up all streets and overlooks the odd crossings.', catches: ['Adds up all streets and overlooks the odd crossings'] },
    { name: 'Five dead ends at one crossing', in: { n: 6, streets: [[5, 0, 1], [5, 1, 2], [2, 5, 3], [5, 3, 4], [4, 5, 5]] }, breaks: 'Code that adds up all streets and overlooks the odd crossings.', catches: ['Adds up all streets and overlooks the odd crossings'] },
    { name: 'A ladder', in: { n: 8, streets: [[0, 1, 2], [1, 2, 7], [2, 3, 2], [4, 5, 2], [5, 6, 7], [6, 7, 2], [0, 4, 4], [1, 5, 3], [2, 6, 3], [3, 7, 4]] }, breaks: 'Code that repeats the cheapest street at every odd crossing, or that adds up all streets and overlooks the odd crossings.', catches: ['Adds up all streets and overlooks the odd crossings', 'Repeats the cheapest street at every odd crossing'] },
    { name: 'A triangle with an arm of two streets', in: { n: 5, streets: [[1, 0, 5], [2, 0, 5], [3, 2, 9], [4, 3, 4], [2, 4, 5]] }, breaks: 'Code that repairs a pair only along the one street that joins the two, or that adds up all streets and overlooks the odd crossings.', catches: ['Adds up all streets and overlooks the odd crossings', 'Repairs a pair only along the one street that joins the two'] },
    { name: 'Random, size 100', size: 100, make: 'random', breaks: 'Ways that are right but too slow. “Try which streets to drive twice” and “Repair the odd crossings in pairs” run out of time here.', catches: ['try-second-drives', 'form-pairs', 'Adds up all streets and overlooks the odd crossings', 'Always pairs the two odd crossings that are nearest to each other', 'Repeats the cheapest street at every odd crossing'] },
    { name: 'Hardest, size 100', size: 100, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Try which streets to drive twice” and “Repair the odd crossings in pairs” run out of time here.', catches: ['try-second-drives', 'form-pairs', 'Adds up all streets and overlooks the odd crossings', 'Always pairs the two odd crossings that are nearest to each other', 'Repeats the cheapest street at every odd crossing'] },
  ],
  random(r, n) {
    if (n === undefined) {
      // A tree and a few more streets
      const size = r.int(2, 6), used = new Set(), streets = [], put = (a, b) => { const k = Math.min(a, b) * 9 + Math.max(a, b); if (a !== b && !used.has(k)) { used.add(k); streets.push([a, b, r.chance(0.3) ? r.int(10, 40) : r.int(1, 9)]) } }
      for (let i = 1; i < size; i++) put(i, r.int(0, i - 1))
      for (let more = r.int(0, 4); more > 0 && streets.length < 9; more--) put(r.int(0, size - 1), r.int(0, size - 1))
      return { n: size, streets: r.shuffle(streets) }
    }
    return townOf(n, (a, b) => r.int(a, b), Math.min(9, Math.floor(n / 4)))
  },
  worst(n) {
    let seed = 7
    const int = (a, b) => { seed = (seed * 1103515245 + 12345) % 2147483648; return a + (Math.floor(seed / 65536) % (b - a + 1)) }
    return townOf(Math.max(4, n), int, Math.min(9, Math.floor(n / 4)))
  },

  approaches: [
    {
      id: 'try-second-drives',
      name: 'Try which streets to drive twice',
      time: 'O(m · 2ᵐ)', space: 'O(n)',
      cost: 'Each of the m streets is driven once or twice, that makes 2ᵐ selections, and for each one all streets are looked at. With 20 streets there are already over a million selections.',
      idea: [
        'Whoever passes a crossing needs two drives, one to come and one to go. So in a round every crossing has an **even number of drives**.',
        'It is enough, too. If the numbers are even everywhere, drive on until you are stuck. That can only happen where you began: everywhere else the number is even, so after coming in there is always a drive left to go out. If some drives are left over, they form more loops, and each loop can be put into the round where the two touch.',
        'So try every selection of streets for a second drive. The bits of the number `chosen` say which ones it is. `drives` counts the drives at each crossing, and `total` the minutes. If all counts are even, the round exists, and `best` keeps the smallest sum.',
      ],
      right: 'A street is never needed three times: leave out two of these drives, and all counts stay even, while the street is still swept once. So each street is driven once or twice, and all such selections are tried. The cheapest one with even counts is the answer.',
      use: 'For a handful of streets, and to check a quicker solution with small towns.',
      views: { town: { type: 'graph', label: 'beside a crossing: its number of drives' } },
      *steps({ n, streets }) {
        const m = streets.length, base = total(streets), paint = painter(n, streets), odd = oddOnes(n, streets)
        const chosen = (set) => streets.filter((_, i) => set >> i & 1), fits = (set) => countAt(n, [...streets, ...chosen(set)]).every((x) => x % 2 === 0)
        const works = upTo(2 ** m).filter(fits), more = works.length > 8
        yield { at: 'begin', say: `Every street once takes ${min(base)}. Which streets need a second drive? With ${m} ${m === 1 ? 'street' : 'streets'} there are ${2 ** m} selections.`, vars: { sum: base, best: '–' }, town: paint() }
        yield { at: 'count', say: odd.length ? `No street twice: ${list(odd.map(nameOf))} have an odd number of drives. Who comes in there for the last time cannot leave again. So this is no round.` : 'No street twice: every crossing has an even number of drives already. Each visit uses two of them, one to come and one to go.', vars: { sum: base, best: '–' }, town: paint([], { bad: odd }) }
        let best = Infinity, hidden = 0
        for (const set of works) {
          const twice = chosen(set), extra = total(twice), better = base + extra < best
          if (better) best = base + extra
          else if (more) { hidden++; continue }
          const names = twice.map(([a, b]) => link(a, b))
          const what = !names.length ? 'No street twice' : names.length > 5 ? `${names.length} streets twice` : `${list(names)} twice`
          const adds = !names.length ? `takes ${min(base)}` : `${twice.length === 1 ? '' : `${twice.length > 4 ? '' : `${twice.map((s) => s[2]).join(' + ')} = `}`}${min(extra)} more`
          yield { at: better ? ['count', 'better'] : 'count', say: `${what}: now every count is even. ${names.length ? 'That is' : 'It'} ${adds}${names.length ? `, together ${base + extra}` : ''}. ${better ? 'The best so far.' : `Not better than ${best}.`}`, vars: { sum: base + extra, best }, town: paint(twice, {}, better ? 'good' : 'bad') }
        }
        const last = works.reduce((a, b) => (total(chosen(b)) < total(chosen(a)) ? b : a))
        yield { at: 'end', say: `${works.length} of the ${2 ** m} selections ${works.length === 1 ? 'makes' : 'make'} all counts even${hidden ? `, and ${hidden} of them ${hidden === 1 ? 'was' : 'were'} not better` : ''}. The shortest round takes ${min(best)}.`, vars: { sum: '–', best }, town: paint(chosen(last), {}, 'good') }
        return best
      },
      code: {
        python: `
def sweeping_minutes(n, streets):
    best = float("inf")
    for chosen in range(1 << len(streets)):    #@ begin
        drives = [0] * n
        total = 0
        for i, (a, b, minutes) in enumerate(streets):
            times = 2 if chosen >> i & 1 else 1
            drives[a] += times
            drives[b] += times
            total += times * minutes
        if all(x % 2 == 0 for x in drives):    #@ count
            best = min(best, total)            #@ better
    return best                                #@ end
`,
        js: `
function sweepingMinutes(n, streets) {
  let best = Infinity;
  for (let chosen = 0; chosen < 2 ** streets.length; chosen++) {   //@ begin
    const drives = Array(n).fill(0);
    let total = 0;
    streets.forEach(([a, b, minutes], i) => {
      const times = chosen >> i & 1 ? 2 : 1;
      drives[a] += times;
      drives[b] += times;
      total += times * minutes;
    });
    if (drives.every((x) => x % 2 === 0)) {    //@ count
      best = Math.min(best, total);            //@ better
    }
  }
  return best;                                 //@ end
}
`,
        java: `
class Solution {
  static int sweepingMinutes(int n, int[][] streets) {
    int best = Integer.MAX_VALUE;
    for (long chosen = 0; chosen < 1L << streets.length; chosen++) {   //@ begin
      int[] drives = new int[n];
      int total = 0;
      for (int i = 0; i < streets.length; i++) {
        int times = (chosen >> i & 1) == 1 ? 2 : 1;
        drives[streets[i][0]] += times;
        drives[streets[i][1]] += times;
        total += times * streets[i][2];
      }
      boolean even = true;
      for (int x : drives) even = even && x % 2 == 0;
      if (even) {                              //@ count
        best = Math.min(best, total);          //@ better
      }
    }
    return best;                               //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int sweepingMinutes(int n, const vector<vector<int>>& streets) {
  int best = INT_MAX;
  for (long long chosen = 0; chosen < 1LL << streets.size(); chosen++) {   //@ begin
    vector<int> drives(n, 0);
    int total = 0;
    for (size_t i = 0; i < streets.size(); i++) {
      int times = (chosen >> i & 1) ? 2 : 1;
      drives[streets[i][0]] += times;
      drives[streets[i][1]] += times;
      total += times * streets[i][2];
    }
    bool even = true;
    for (int x : drives) even = even && x % 2 == 0;
    if (even) {                                //@ count
      best = min(best, total);                 //@ better
    }
  }
  return best;                                 //@ end
}
`,
      },
    },
    {
      id: 'form-pairs',
      name: 'Repair the odd crossings in pairs',
      time: 'O(n³ + P)', space: 'O(n²)', growth: false,
      cost: 'The shortest ways between all crossings take n³ steps. P is the number of ways to form pairs: 3 for four odd crossings, 15 for six, 105 for eight, and over 34 million for 18.',
      idea: [
        'Only the crossings with an odd number of streets are a problem. Drive a street at such a crossing twice, and it is repaired. But the crossing at the other end has one drive more as well. If its number was even, it is odd now.',
        'So go on from there, until you come to another crossing that was odd. The second drives form a **way from one odd crossing to another**, and everything in between stays even. One such way repairs two crossings.',
        'So first work out the shortest way between any two crossings. The list `dist` holds its minutes. For that, take each crossing as `mid` in turn, and see for every two others if the way over `mid` is shorter.',
        'Then put the odd crossings into pairs. The first one needs a partner anyway, so try each of the others for it, and do the same with those that are left. The function `cheapest` does this and gives back the fewest minutes for a list of crossings.',
      ],
      right: 'Take the second drives of the best round. At an odd crossing an odd number of them ends, everywhere else an even number. So whoever follows them from an odd crossing can always go on, until another odd one is reached. This way the best round falls into ways between pairs, and none of them is shorter than the shortest one. All pairings are tried, so the best is found.',
      use: 'For up to about ten odd crossings, however large the town is. The number of streets hardly matters any more.',
      views: { town: { type: 'graph', label: 'beside a crossing: its number of drives' }, pairs: { type: 'grid', label: 'ways to form pairs, minutes' } },
      *steps({ n, streets }) {
        const base = total(streets), paint = painter(n, streets), odd = oddOnes(n, streets), at = countAt(n, streets), { dist, way } = waysBetween(n, streets)
        const half = odd.length / 2, top = [...upTo(half).map(() => 'pair'), 'sum'], rows = []
        const table = (tone = {}) => ({ rows: rows.length ? rows.slice(-7) : [top.map(() => '')], top, tone })
        const state = (say, mark, town, tone, best = '–') => ({ at: mark, say, vars: { sum: base, best }, town, pairs: table(tone) })
        yield state(`All streets once take ${min(base)}. Now count the drives at each crossing, one for each street: ${odd.length ? `${list(odd.map(nameOf))} have an odd number.` : 'every number is even.'}`, 'odd', paint([], { bad: odd }))
        if (!odd.length) {
          yield state(`Each visit uses two drives, one to come and one to go. That works out everywhere, so no street is needed twice: ${min(base)}.`, 'none', paint([], { good: upTo(n) }), {}, 0)
          return base
        }
        yield state(`A visit uses two drives, one to come and one to go. So an odd number cannot work out: ${odd.length} crossings need a second drive somewhere.`, 'odd', paint([], { bad: odd }))
        // One repair, street by street: the fault moves on until it meets another odd crossing
        const all = odd.flatMap((a, i) => odd.slice(i + 1).map((b) => [a, b])), shown = all.find(([a, b]) => way(a, b).length === 3 && at[way(a, b)[1]] % 2 === 0) ?? all[0], [a, b] = shown, path = way(a, b)
        if (path.length > 2) yield state(`Drive ${link(path[0], path[1])} twice. That repairs ${nameOf(a)}, but ${nameOf(path[1])} has ${drives(at[path[1]] + 1)} now. The fault has only moved to the other end of the street.`, 'dist', paint([[path[0], path[1]]], { now: [path[1]], good: [a] }))
        yield state(`${path.length > 2 ? 'Drive on' : `Drive ${link(a, b)} twice`}${path.length > 2 ? ` to ${nameOf(b)}. ${path.length === 3 ? `${nameOf(path[1])} is even again` : 'All in between are even again'}` : ''}${path.length > 2 ? `, and ${nameOf(b)} is repaired too` : `. Both ends are repaired at once`}. So second drives always lead from one odd crossing to another.`, 'dist', paint(pairsOf(path), { good: [a, b] }))
        const byStreet = streets.find(([x, y]) => (x === a && y === b) || (x === b && y === a))
        yield state(`${path.map(nameOf).join('–')} takes ${min(dist[a][b])}${byStreet && byStreet[2] > dist[a][b] ? `, the street ${link(a, b)} itself ${byStreet[2]}` : ''}. Work out the shortest way between any two crossings. Then one question is left: who is paired with whom?`, 'dist', paint(pairsOf(path), { good: [a, b] }))
        let best = Infinity, winner = null, count = 0
        const works = [], go = (open, sofar) => { if (!open.length) { works.push(sofar); return } for (const other of open.slice(1)) go(open.filter((x) => x !== open[0] && x !== other), [...sofar, [open[0], other]]) }
        go(odd, [])
        const near = all.reduce((p, q) => (dist[q[0]][q[1]] < dist[p[0]][p[1]] ? q : p)), costOf = (some) => some.reduce((s, [x, y]) => s + dist[x][y], 0)
        for (const some of works) {
          const cost = costOf(some), better = cost < best
          count++
          if (better) { best = cost; winner = some }
          if (works.length > 7 && !better) continue
          rows.push([...some.map(([x, y]) => `${link(x, y)} ${dist[x][y]}`), cost])
          const row = Math.min(rows.length, 7) - 1, used = some.flatMap(([x, y]) => pairsOf(way(x, y))).map(([x, y]) => link(Math.min(x, y), Math.max(x, y))), thrice = used.find((x, i) => used.indexOf(x) < i)
          yield state(`${list(some.map(([x, y]) => `${nameOf(x)} with ${nameOf(y)}`))}: ${some.length > 1 ? `${some.map(([x, y]) => dist[x][y]).join(' + ')} = ` : ''}${min(cost)}. ${better ? (count === 1 ? 'The first way to form pairs, so the best so far.' : 'That is better.') : thrice ? `Not better: ${thrice} would even be driven three times.` : 'Not better.'}`, better ? ['pairs', 'better'] : 'pairs', paint(some.flatMap(([x, y]) => pairsOf(way(x, y))), { good: odd }, better ? 'good' : 'bad'), { [better ? 'good' : 'bad']: upTo(some.length + 1).map((c) => [row, c]) }, best)
        }
        const rest = odd.filter((x) => !near.includes(x)), apart = dist[near[0]][near[1]]
        if (rest.length === 2 && apart + dist[rest[0]][rest[1]] > best) {
          const row = Math.min(rows.length, 7) - 1, i = rows.length - 1 - works.findIndex((w) => w === winner)
          yield state(`The nearest two are ${nameOf(near[0])} and ${nameOf(near[1])}, only ${min(apart)} apart. But pairing them leaves ${nameOf(rest[0])} and ${nameOf(rest[1])}, which are ${min(dist[rest[0]][rest[1]])} apart. That is ${apart + dist[rest[0]][rest[1]]} in all, more than ${best}.`, [], paint(pairsOf(way(...near)), { bad: rest, pair: near }), { good: upTo(half + 1).map((c) => [row - i, c]) }, best)
        }
        yield state(`${works.length === 1 ? 'There is only one way to form pairs' : `The best of ${works.length} ways to form pairs adds ${min(best)}${works.length > 7 ? ', and no other way was shorter' : ''}`}. So the shortest round takes ${base} + ${best} = ${min(base + best)}.`, 'end', paint(winner.flatMap(([x, y]) => pairsOf(way(x, y))), {}, 'good'), rows.length > 1 && works.length < 8 ? { good: upTo(half + 1).map((c) => [works.indexOf(winner), c]) } : {}, best)
        return base + best
      },
      code: {
        python: `
def sweeping_minutes(n, streets):
    dist = [[float("inf")] * n for _ in range(n)]
    count = [0] * n
    for a, b, minutes in streets:
        dist[a][b] = dist[b][a] = minutes
        count[a] += 1
        count[b] += 1
    odd = [i for i in range(n) if count[i] % 2 == 1]   #@ odd

    for mid in range(n):
        for a in range(n):
            for b in range(n):
                dist[a][b] = min(dist[a][b], dist[a][mid] + dist[mid][b])   #@ dist

    def cheapest(open_ones):                   # the fewest minutes to pair them all
        if not open_ones:
            return 0                           #@ none
        first, best = open_ones[0], float("inf")
        for other in open_ones[1:]:
            rest = [x for x in open_ones if x != first and x != other]
            cost = dist[first][other] + cheapest(rest)   #@ pairs
            best = min(best, cost)             #@ better
        return best

    return sum(minutes for _, _, minutes in streets) + cheapest(odd)   #@ end
`,
        js: `
function sweepingMinutes(n, streets) {
  const dist = Array.from({ length: n }, () => Array(n).fill(Infinity));
  const count = Array(n).fill(0);
  let sum = 0;
  for (const [a, b, minutes] of streets) {
    dist[a][b] = dist[b][a] = minutes;
    count[a]++;
    count[b]++;
    sum += minutes;
  }
  const odd = [...count.keys()].filter((i) => count[i] % 2 === 1);   //@ odd

  for (let mid = 0; mid < n; mid++) {
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) {
        dist[a][b] = Math.min(dist[a][b], dist[a][mid] + dist[mid][b]);   //@ dist
      }
    }
  }

  function cheapest(open) {        // the fewest minutes to pair them all
    if (open.length === 0) return 0;           //@ none
    const [first, ...others] = open;
    let best = Infinity;
    for (const other of others) {
      const rest = others.filter((x) => x !== other);
      const cost = dist[first][other] + cheapest(rest);   //@ pairs
      best = Math.min(best, cost);             //@ better
    }
    return best;
  }

  return sum + cheapest(odd);                  //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[][] dist;

  static int cheapest(List<Integer> open) {    // the fewest minutes to pair them all
    if (open.isEmpty()) return 0;              //@ none
    int first = open.get(0), best = Integer.MAX_VALUE;
    for (int i = 1; i < open.size(); i++) {
      List<Integer> rest = new ArrayList<>(open);
      int other = rest.remove(i);
      rest.remove(0);
      int cost = dist[first][other] + cheapest(rest);   //@ pairs
      best = Math.min(best, cost);             //@ better
    }
    return best;
  }

  static int sweepingMinutes(int n, int[][] streets) {
    dist = new int[n][n];
    for (int[] row : dist) Arrays.fill(row, 1_000_000);
    int[] count = new int[n];
    int sum = 0;
    for (int[] s : streets) {
      dist[s[0]][s[1]] = dist[s[1]][s[0]] = s[2];
      count[s[0]]++;
      count[s[1]]++;
      sum += s[2];
    }
    List<Integer> odd = new ArrayList<>();
    for (int i = 0; i < n; i++) if (count[i] % 2 == 1) odd.add(i);   //@ odd

    for (int mid = 0; mid < n; mid++) {
      for (int a = 0; a < n; a++) {
        for (int b = 0; b < n; b++) {
          dist[a][b] = Math.min(dist[a][b], dist[a][mid] + dist[mid][b]);   //@ dist
        }
      }
    }
    return sum + cheapest(odd);                //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int cheapest(const vector<vector<int>>& dist, const vector<int>& open) {
  if (open.empty()) return 0;                  //@ none
  int first = open[0], best = INT_MAX;
  for (size_t i = 1; i < open.size(); i++) {
    vector<int> rest(open.begin() + 1, open.end());
    rest.erase(rest.begin() + i - 1);
    int cost = dist[first][open[i]] + cheapest(dist, rest);   //@ pairs
    best = min(best, cost);                    //@ better
  }
  return best;
}

int sweepingMinutes(int n, const vector<vector<int>>& streets) {
  vector<vector<int>> dist(n, vector<int>(n, 1000000));
  vector<int> drives(n, 0);
  int sum = 0;
  for (auto& s : streets) {
    dist[s[0]][s[1]] = dist[s[1]][s[0]] = s[2];
    drives[s[0]]++;
    drives[s[1]]++;
    sum += s[2];
  }
  vector<int> odd;
  for (int i = 0; i < n; i++) if (drives[i] % 2 == 1) odd.push_back(i);   //@ odd

  for (int mid = 0; mid < n; mid++) {
    for (int a = 0; a < n; a++) {
      for (int b = 0; b < n; b++) {
        dist[a][b] = min(dist[a][b], dist[a][mid] + dist[mid][b]);   //@ dist
      }
    }
  }
  return sum + cheapest(dist, odd);            //@ end
}
`,
      },
    },
    {
      id: 'sets-of-repaired',
      name: 'One number for each set of repaired crossings',
      time: 'O(n³ + k · 2ᵏ)', space: 'O(n² + 2ᵏ)',
      cost: 'k is the number of odd crossings. There are 2ᵏ sets of them, and for each one at most k partners are tried. With 18 odd crossings that is fewer than five million steps, in place of 34 million ways to form pairs with nine pairs each.',
      idea: [
        'As before, only the crossings with an odd number of streets need a repair, and second drives repair them in pairs. The shortest ways between all crossings stand in `dist`, the odd crossings in the list `odd`.',
        'Say A, B, C and D are repaired. That can be A–B and C–D, or A–C and B–D, or A–D and B–C. For all crossings that are still open it makes **no difference** which of the three it was. So only the cheapest of them is worth keeping.',
        'So `best[done]` holds the fewest minutes in which the crossings of the set `done` can be repaired. A set is written as a number: bit 0 stands for the first odd crossing, bit 1 for the second, and so on.',
        'Go through the sets by their numbers. `first` is the first crossing that is still open. Try each other open one as its partner. This gives a larger set `now`, and perhaps a smaller number for it.',
      ],
      right: 'Every way to form pairs can be put into this order: the pair with the first open crossing always comes next. So it is built up step by step in the table. A set gets a larger number when a pair is added, so when its turn comes, all ways into it have been seen and its number is final. The last set holds all odd crossings.',
      use: 'The one to write when there may be up to 20 odd crossings. For hundreds of them there are matching methods without any table, but they are far longer.',
      views: { town: { type: 'graph', label: 'beside a crossing: its number of drives' }, best: { type: 'map', label: 'repaired crossings, fewest minutes' } },
      *steps({ n, streets }) {
        const base = total(streets), paint = painter(n, streets), odd = oddOnes(n, streets), k = odd.length, { dist, way } = waysBetween(n, streets)
        const best = Array(2 ** k).fill(Infinity), from = Array(2 ** k).fill(null), inSet = (set) => odd.filter((_, i) => set >> i & 1), key = (set) => (set ? inSet(set).map(nameOf).join(' ') : 'none')
        const table = () => best.flatMap((x, set) => (x < Infinity ? [[key(set), x]] : []))
        const ways = (set) => (set ? [...ways(from[set][0]), [from[set][1], from[set][2]]] : []), lines = (some) => some.flatMap(([x, y]) => pairsOf(way(x, y)))
        const state = (say, mark, town, tone = {}, vars = {}) => ({ at: mark, say, vars: { sum: base, ...vars }, town, best: { pairs: table(), tone } })
        best[0] = 0
        yield state(`Every street once takes ${min(base)}. ${k ? `A visit uses two drives, so an odd number does not work out. That is the case at ${list(odd.map(nameOf))}.` : 'Every crossing has an even number of drives, so nothing needs a repair.'}`, 'odd', paint([], { bad: odd }))
        if (k) yield state(`Second drives repair these ${k} in pairs. Keep one number for each set of repaired crossings. With no repair yet it is 0 minutes.`, 'none', paint([], { bad: odd }), { now: ['none'] })
        for (let done = 0; done < 2 ** k - 1; done++) {
          if (best[done] === Infinity) continue
          const open = upTo(k).filter((i) => !(done >> i & 1)), [first, ...others] = open, before = ways(done)
          for (const other of others) {
            const [a, b] = [odd[first], odd[other]], now = done | 1 << first | 1 << other, old = best[now], cost = best[done] + dist[a][b], better = cost < old
            const all = now === 2 ** k - 1, plain = !done && old === Infinity
            const start = done ? `${list(inSet(done).map(nameOf))} took ${best[done]}. ${other === others[0] ? `The next open one is ${nameOf(a)}. With ${nameOf(b)}` : `${nameOf(a)} with ${nameOf(b)}`}` : other === others[0] ? `Nothing is repaired yet. ${nameOf(a)} needs a partner in any case. With ${nameOf(b)}` : `${nameOf(a)} with ${nameOf(b)} instead`
            if (better) { best[now] = cost; from[now] = [done, a, b] }
            const end = plain && other !== others[0] ? `Also a new set, write down ${cost}.` : old === Infinity ? `${all ? 'All are repaired now' : 'This set is new in the table'}, so write down ${cost}.` : better ? `Better than ${old}, so write down ${cost}.` : `${old} was ${old === cost ? 'just as good' : 'better'}, so ${old} stays.`
            yield state(`${start}: ${done ? `${best[done]} + ${dist[a][b]} = ` : ''}${min(cost)}. ${end}`, better ? ['partner', 'better'] : 'partner', paint([...lines(before), ...pairsOf(way(a, b))], { bad: odd.filter((x) => !inSet(now).includes(x)), good: inSet(now) }, better ? 'good' : 'bad'), { ...(done ? { pair: [key(done)] } : { pair: ['none'] }), [better ? 'good' : 'bad']: [key(now)] })
          }
        }
        const full = 2 ** k - 1, some = ways(full)
        yield state(k ? `The set with all odd crossings has ${best[full]}: ${list(some.map(([x, y]) => `${nameOf(x)} with ${nameOf(y)}`))}. The shortest round takes ${base} + ${best[full]} = ${min(base + best[full])}.` : `No street is needed twice. The shortest round takes ${min(base)}.`, 'end', paint(lines(some), { good: odd }, 'good'), { good: [key(full)] })
        return base + best[full]
      },
      code: {
        python: `
def sweeping_minutes(n, streets):
    dist = [[float("inf")] * n for _ in range(n)]
    count = [0] * n
    for a, b, minutes in streets:
        dist[a][b] = dist[b][a] = minutes
        count[a] += 1
        count[b] += 1
    odd = [i for i in range(n) if count[i] % 2 == 1]   #@ odd

    for mid in range(n):
        for a in range(n):
            for b in range(n):
                dist[a][b] = min(dist[a][b], dist[a][mid] + dist[mid][b])

    k = len(odd)
    best = [float("inf")] * (1 << k)
    best[0] = 0                                #@ none
    for done in range(1 << k):
        first = 0
        while done >> first & 1:
            first += 1
        for other in range(first + 1, k):
            if not done >> other & 1:          #@ partner
                now = done | 1 << first | 1 << other
                cost = best[done] + dist[odd[first]][odd[other]]
                best[now] = min(best[now], cost)   #@ better
    return sum(minutes for _, _, minutes in streets) + best[-1]   #@ end
`,
        js: `
function sweepingMinutes(n, streets) {
  const dist = Array.from({ length: n }, () => Array(n).fill(Infinity));
  const count = Array(n).fill(0);
  let sum = 0;
  for (const [a, b, minutes] of streets) {
    dist[a][b] = dist[b][a] = minutes;
    count[a]++;
    count[b]++;
    sum += minutes;
  }
  const odd = [...count.keys()].filter((i) => count[i] % 2 === 1);   //@ odd

  for (let mid = 0; mid < n; mid++) {
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) {
        dist[a][b] = Math.min(dist[a][b], dist[a][mid] + dist[mid][b]);
      }
    }
  }

  const k = odd.length;
  const best = Array(1 << k).fill(Infinity);
  best[0] = 0;                                 //@ none
  for (let done = 0; done < 1 << k; done++) {
    let first = 0;
    while (done >> first & 1) first++;
    for (let other = first + 1; other < k; other++) {
      if (done >> other & 1) continue;         //@ partner
      const now = done | 1 << first | 1 << other;
      const cost = best[done] + dist[odd[first]][odd[other]];
      best[now] = Math.min(best[now], cost);   //@ better
    }
  }
  return sum + best[best.length - 1];          //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int sweepingMinutes(int n, int[][] streets) {
    int[][] dist = new int[n][n];
    for (int[] row : dist) Arrays.fill(row, 1_000_000);
    int[] count = new int[n];
    int sum = 0;
    for (int[] s : streets) {
      dist[s[0]][s[1]] = dist[s[1]][s[0]] = s[2];
      count[s[0]]++;
      count[s[1]]++;
      sum += s[2];
    }
    List<Integer> odd = new ArrayList<>();
    for (int i = 0; i < n; i++) if (count[i] % 2 == 1) odd.add(i);   //@ odd

    for (int mid = 0; mid < n; mid++) {
      for (int a = 0; a < n; a++) {
        for (int b = 0; b < n; b++) {
          dist[a][b] = Math.min(dist[a][b], dist[a][mid] + dist[mid][b]);
        }
      }
    }

    int k = odd.size();
    int[] best = new int[1 << k];
    Arrays.fill(best, 1_000_000);
    best[0] = 0;                               //@ none
    for (int done = 0; done < 1 << k; done++) {
      int first = 0;
      while ((done >> first & 1) == 1) first++;
      for (int other = first + 1; other < k; other++) {
        if ((done >> other & 1) == 1) continue;   //@ partner
        int now = done | 1 << first | 1 << other;
        int cost = best[done] + dist[odd.get(first)][odd.get(other)];
        best[now] = Math.min(best[now], cost); //@ better
      }
    }
    return sum + best[best.length - 1];        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int sweepingMinutes(int n, const vector<vector<int>>& streets) {
  vector<vector<int>> dist(n, vector<int>(n, 1000000));
  vector<int> drives(n, 0);
  int sum = 0;
  for (auto& s : streets) {
    dist[s[0]][s[1]] = dist[s[1]][s[0]] = s[2];
    drives[s[0]]++;
    drives[s[1]]++;
    sum += s[2];
  }
  vector<int> odd;
  for (int i = 0; i < n; i++) if (drives[i] % 2 == 1) odd.push_back(i);   //@ odd

  for (int mid = 0; mid < n; mid++) {
    for (int a = 0; a < n; a++) {
      for (int b = 0; b < n; b++) {
        dist[a][b] = min(dist[a][b], dist[a][mid] + dist[mid][b]);
      }
    }
  }

  int k = odd.size();
  vector<int> best(1 << k, 1000000);
  best[0] = 0;                                 //@ none
  for (int done = 0; done < 1 << k; done++) {
    int first = 0;
    while (done >> first & 1) first++;
    for (int other = first + 1; other < k; other++) {
      if (done >> other & 1) continue;         //@ partner
      int now = done | 1 << first | 1 << other;
      int cost = best[done] + dist[odd[first]][odd[other]];
      best[now] = min(best[now], cost);        //@ better
    }
  }
  return sum + best.back();                    //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Adds up all streets and overlooks the odd crossings',
      js: `function sweepingMinutes(n, streets) { return streets.reduce((sum, s) => sum + s[2], 0); }`,
    },
    {
      name: 'Always pairs the two odd crossings that are nearest to each other',
      js: `function sweepingMinutes(n, streets) {${START}
  while (odd.length) {
    let pick = [0, 1];
    for (let i = 0; i < odd.length; i++) for (let j = i + 1; j < odd.length; j++) if (dist[odd[i]][odd[j]] < dist[odd[pick[0]]][odd[pick[1]]]) pick = [i, j];
    sum += dist[odd[pick[0]]][odd[pick[1]]];
    odd.splice(pick[1], 1); odd.splice(pick[0], 1);
  }
  return sum;
}`,
    },
    {
      name: 'Repairs a pair only along the one street that joins the two',
      js: `function sweepingMinutes(n, streets) {${START}
  const go = (open) => { if (!open.length) return 0; const [first, ...others] = open; let best = Infinity; for (const x of others) best = Math.min(best, direct[first][x] + go(others.filter((y) => y !== x))); return best; };
  const extra = go(odd);
  return extra === Infinity ? 2 * sum : sum + extra;
}`,
    },
    {
      name: 'Repeats the cheapest street at every odd crossing',
      js: `function sweepingMinutes(n, streets) {${START}
  const again = new Set();
  for (const x of odd) { let pick = -1; streets.forEach(([a, b, m], i) => { if ((a === x || b === x) && (pick < 0 || m < streets[pick][2])) pick = i; }); again.add(pick); }
  for (const i of again) sum += streets[i][2];
  return sum;
}`,
    },
  ],
  mistakes: [
    {
      title: 'Only adding up the streets',
      text: 'That is the answer only when an even number of streets meets at every crossing. A single dead end is enough to spoil it: the machine has to come out of it again.',
      wrong: 'Adds up all streets and overlooks the odd crossings',
      shows: { n: 3, streets: [[0, 1, 3], [1, 2, 8]] },
    },
    {
      title: 'Taking the nearest pair first',
      text: 'It looks thrifty, but it may leave two crossings that are far apart. Say A, B, C and D lie in a row, 5, 4 and 5 minutes apart, and B and C each have a third street, to E. Then all four are odd. B and C are the nearest. Pairing them leaves A and D, 14 minutes apart, 18 in all. A with B and C with D is only 10.',
      wrong: 'Always pairs the two odd crossings that are nearest to each other',
      shows: { n: 5, streets: [[0, 1, 5], [1, 2, 4], [2, 3, 5], [1, 4, 6], [4, 2, 6]] },
    },
    {
      title: 'Looking for a direct street between the two',
      text: 'Two odd crossings need not have a street in common, and if they have one, the way over other crossings may still be shorter. That is why the shortest ways are worked out first.',
      wrong: 'Repairs a pair only along the one street that joins the two',
      shows: { n: 4, streets: [[0, 1, 30], [0, 2, 2], [2, 1, 2], [0, 3, 3], [3, 1, 3]] },
    },
    {
      title: 'Repairing each odd crossing on its own',
      text: 'Driving the cheapest street at an odd crossing twice repairs this crossing and spoils the one at its other end, if that was even. The second drives have to lead on to another odd crossing.',
      wrong: 'Repeats the cheapest street at every odd crossing',
      shows: { n: 4, streets: [[0, 1, 3], [1, 2, 5], [2, 3, 4]] },
    },
  ],
  questions: [
    { q: 'Why is this called the Chinese postman problem?', a: 'The mathematician Guan Meigu from China wrote about it in 1960. He asked how a postman gets through all streets of his district on the shortest way. The name was given to it later, in other countries.' },
    { q: 'Why is the number of odd crossings always even?', a: 'Each street has two ends, so it adds 1 at two crossings. All counts together are twice the number of streets, an even number. If an odd number of them were odd, the sum would be odd. So nobody is left without a partner.' },
    { q: 'What if the round need not end where it began?', a: 'Then two odd crossings may stay as they are, one as the start and one as the end. Put two helpers into the list `odd`, each 0 minutes away from every crossing and from each other. Whoever is paired with a helper is the start or the end.' },
    { q: 'How do I get the round itself and not only its minutes?', a: 'Note for each set which pair was added last. Then you know the pairs, and the shortest ways between them show which streets are driven twice. With these streets doubled every crossing is even, and a walk over every link exactly once is the round.' },
    { q: 'How does it differ from the round trip through all towns?', a: 'There every town has to be visited, here every street has to be driven. That sounds alike, but this one is far easier. Only the odd crossings cause work, and even with many of them there is a fast method. For the trip through all towns nobody knows one.' },
    { q: 'What about one-way streets?', a: 'If all streets are one-way, count at each crossing how many lead in and how many lead out. Where the numbers differ, streets have to be repeated, and that is a question of the cheapest flow. With both kinds of streets in one town no fast method is known.' },
  ],
  related: ['walk-over-every-link-once', 'can-it-be-drawn-in-one-stroke', 'shortest-paths-between-all-pairs', 'cheapest-way-to-share-jobs', 'shortest-round-trip-through-all-towns'],
}

// A large town: a ring over all crossings, more loops, and at last a few single streets, each of which makes two crossings odd
function townOf(n, int, singles) {
  const used = new Set(), streets = [], key = (a, b) => Math.min(a, b) * n + Math.max(a, b)
  const free = (a, b) => a !== b && !used.has(key(a, b)), put = (a, b) => { used.add(key(a, b)); streets.push([a, b, int(1, 60)]) }
  for (const i of upTo(n)) if (free(i, (i + 1) % n)) put(i, (i + 1) % n)
  for (let tries = 0; tries < 20 * n && streets.length + 3 <= 2.5 * n - singles; tries++) {
    const [a, b, c] = [int(0, n - 1), int(0, n - 1), int(0, n - 1)]
    if (a !== c && free(a, b) && free(b, c) && free(c, a)) { put(a, b); put(b, c); put(c, a) }
  }
  const even = upTo(n)
  for (let left = singles, tries = 0; left > 0 && tries < 999; tries++) {
    const a = even[int(0, even.length - 1)], b = even[int(0, even.length - 1)]
    if (!free(a, b)) continue
    put(a, b); left--
    even.splice(even.indexOf(a), 1); even.splice(even.indexOf(b), 1)
  }
  return { n, streets }
}
