const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : String(xs[0]))
const rounds = (k) => (k === 1 ? '1 round' : `${k} rounds`)
const key = (a, b) => (a < b ? `${a},${b}` : `${b},${a}`)
const FIRST = [[0, 1], [3, 1], [2, 0], [2, 3], [4, 0], [3, 4], [5, 3], [6, 5], [4, 6]]
const spots = (links) => (String(links) === String(FIRST) ? { pos: [[0, 0.9], [1.1, 0], [1.1, 0.9], [2.2, 0.9], [1.1, 1.8], [3.2, 0.9], [2.2, 1.8]] } : {})
const friendsOf = (n, links) => { const near = range(0, n).map(() => []); for (const [a, b] of links) { near[a].push(b); near[b].push(a) } return near }
const pairs = (k) => (k * (k - 1)) / 2
// Everybody of the first group knows everybody of the second one
const groups = (a, b) => range(0, a).flatMap((x) => range(a, a + b).map((y) => [x, y]))
// A few in the middle know the same others, and the rest knows nobody
const middle = (n, few, part) => { const p = Math.min(few, n >> 1); return [p, Math.max(1, Math.min(n - p, Math.floor(n * part)))] }
const all = (n) => range(0, n).flatMap((a) => range(a + 1, n).map((b) => [a, b]))
// New numbers by chance, so that nothing depends on who comes first
const mixed = (r, n, links) => { const name = r.shuffle(range(0, n)); return { n, links: r.shuffle(links).map(([a, b]) => (r.chance(0.5) ? [name[a], name[b]] : [name[b], name[a]])) } }

// Everybody has one turn in the given order: two steps, tallies, and then home
function* goHome(n, links, order, size) {
  const near = friendsOf(n, links), gone = new Set()
  let total = 0
  const draw = (at, say, tone = {}, paths = {}, notes = {}) => ({ at, say, vars: { total }, club: { nodes: range(0, n), edges: links, ...spots(links), notes, tone: { gone: [...gone], ...tone }, paths: { gone: links.filter(([a, b]) => gone.has(a) || gone.has(b)), ...paths } } })
  yield draw('begin', size ? `Sort by the number of friends: ${order.length > 9 ? `${order.slice(0, 8).join(', ')} and so on` : list(order)}. ${order[0]} has the most, ${size[order[0]]}, and goes first.` : 'Everybody has one turn, in the order of the numbers.')
  const idle = []
  for (const a of order) {
    gone.add(a)
    const still = near[a].filter((b) => !gone.has(b)).sort((x, y) => x - y), tally = new Map(), ways = []
    for (const b of still) for (const c of near[b]) if (!gone.has(c)) { tally.set(c, (tally.get(c) ?? 0) + 1); ways.push([b, c]) }
    const ends = [...tally.keys()].sort((x, y) => x - y), good = ends.filter((c) => tally.get(c) > 1), more = good.reduce((sum, c) => sum + pairs(tally.get(c)), 0)
    if (!ends.length) { idle.push(a); continue }
    total += more
    const sums = good.map((c) => `${c} has ${tally.get(c)} tallies, that is ${rounds(pairs(tally.get(c)))}`)
    const say = good.length === 0 ? `Two steps from ${a} lead to ${ends.length > 5 ? `${ends.length} others` : list(ends)}, once each. No round with ${a}.` : `From ${a} over ${still.length > 5 ? `${still.length} friends` : list(still)}: ${sums.join(', ').length < 90 ? sums.join(', and ') : `${good.length} others have two tallies or more, that makes ${rounds(more)}`}. From now on ${a} is left out.`
    yield draw(['leave', 'tally', 'add'], say, { gone: [...gone].filter((x) => x !== a), now: [a], pair: still.filter((b) => !good.includes(b)), good }, { gone: links.filter(([x, y]) => (gone.has(x) && x !== a) || (gone.has(y) && y !== a)), pair: [...still.map((b) => [a, b]), ...ways.filter(([, c]) => good.includes(c))] }, Object.fromEntries(ends.map((c) => [c, String(tally.get(c))])))
  }
  yield draw('end', `${idle.length ? `From ${idle.length > 5 ? 'the others' : list(idle)} no two steps were possible any more. ` : ''}All have gone home, and ${total === 1 ? '1 round was' : `${total} rounds were`} counted.`)
  return total
}

// The best way with some lines changed, for the wrong answers
const changed = ({ near = 'near[a].push(b); near[b].push(a);', self = 'c !== a', round = 'total += (k * (k - 1)) / 2;', end = 'total', more = '' }) => `
function countRounds(n, links) {
  const near = Array.from({ length: n }, () => []), tally = Array(n).fill(0);
  for (const [a, b] of links) { ${near} }
  const order = [...Array(n).keys()].sort((x, y) => near[y].length - near[x].length), gone = Array(n).fill(false);
  ${more}
  let total = 0;
  for (const a of order) {
    gone[a] = true;
    for (const b of near[a]) if (!gone[b]) for (const c of near[b]) if (${self} && (c === a || !gone[c])) tally[c]++;
    for (const b of near[a]) if (!gone[b]) for (const c of near[b]) { const k = tally[c]; if (k > 0) { ${round} } tally[c] = 0; }
  }
  return ${end};
}
`

export default {
  rank: 15021,
  title: 'Count rings of four',
  known: ['counting 4-cycles', 'C4 counting', 'degree ordering'],
  also: ['number of squares in a graph', 'cycles of length four', 'count quadrilaterals in a graph'],
  level: 'very hard',
  sections: ['hashing'],
  parts: { 'graph-search': 'neighbours', hashing: 'frequency-counting' },
  tags: ['graph', 'counting', 'sorting', 'hash map'],
  topics: ['graphs', 'hash-tables', 'sorting'],
  about: 'Four people sit round a small card table, and each one knows both neighbours. How many such rounds can a club form?',

  task: [
    'A card club has `n` members, numbered from 0 to `n - 1`. Each entry `[a, b]` of `links` says that `a` and `b` know each other. Nobody else does.',
    'Four different members sit down round a small table, one at each side. Everybody wants to know **both neighbours**. Whether they know the one opposite does not matter.',
    'Return how many different rounds are possible. Two rounds are the same if everybody has the same two neighbours in both, so turning the table or going round the other way makes no new round. The same four people can form up to three rounds.',
  ],
  call: {
    name: 'countRounds',
    takes: {
      n: { type: 'int', label: 'Members', min: 1, max: 50000, most: 8 },
      links: { type: 'int[][]', label: 'Who knows whom', min: 0, max: 49999, least: 0, upTo: 100000, most: 14 },
    },
    gives: 'long',
    valid({ n, links }) {
      if (links.some((x) => x.length !== 2)) return 'Each entry needs two members, such as [0, 3].'
      const far = links.flat().find((x) => x >= n)
      if (far !== undefined) return `There is no member ${far}. With ${n} members the last one is ${n - 1}.`
      if (links.some(([a, b]) => a === b)) return 'An entry needs two different members.'
      if (new Set(links.map(([a, b]) => key(a, b))).size < links.length) return 'Each pair is written down only once, and [1, 0] is the same pair as [0, 1].'
    },
  },
  examples: [
    { in: { n: 7, links: FIRST }, out: 4, why: '0 and 3 both know 1, 2 and 4. Any two of these three can sit between them, which makes 3 rounds. The fourth one is 3, 4, 6, 5.' },
    { in: { n: 5, links: [[0, 1], [2, 0], [1, 2], [2, 3], [4, 2], [3, 4]] }, out: 0, why: 'Two groups of three who know each other, and 2 belongs to both. For a round of four, 2 would have to sit at two sides of the table.' },
    { in: { n: 4, links: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2], [3, 1]] }, out: 3, why: 'Everybody knows everybody. Opposite 0 can sit 1, 2 or 3, and each time the other two have other neighbours.' },
  ],
  limits: [
    { is: '1 to 50,000 members', so: 'There are about 1.25 billion pairs of members. A table with an entry for each of them does not fit into memory.' },
    { is: '0 to 100,000 pairs who know each other', so: 'The answer can be too large for 32 bits. If 447 members all know each other, they can form almost 5 billion rounds.' },
    { is: 'A single member may know all others', met: ({ n, links }) => n > 4 && friendsOf(n, links).some((f) => f.length === n - 1), so: 'Whoever asks this member for all friends again and again needs billions of looks.' },
  ],
  hints: [
    'Do not think of four people, but of the two who sit opposite each other. What do both need to have in common?',
    'If two members have k common friends, how many rounds can they form as opposites? And how do you find k for all opposites of one member in a single go?',
    'Every round has to be counted only once, from one of its four people. Who should that be, so that somebody with thousands of friends is not asked again and again?',
  ],
  asks: {
    views: { club: { type: 'graph', label: 'a line joins two who know each other' } },
    *steps({ n, links }) {
      const draw = (say, tone = {}, paths = {}) => ({ say, club: { nodes: range(0, n), edges: links, ...spots(links), tone, paths } })
      const ring = (a, b, c, d) => [[a, b], [b, c], [c, d], [d, a]]
      yield draw('Seven members of a club. A line means that two know each other.')
      yield draw('0, 1, 3, 2 is a round: each of them knows both neighbours, and the last one knows the first.', { good: [0, 1, 3, 2] }, { good: ring(0, 1, 3, 2) })
      yield draw('0 and 3 sit opposite each other in it. They don’t know each other, and they don’t have to.', { now: [0, 3], pair: [1, 2] }, { pair: ring(0, 1, 3, 2) })
      yield draw('0 and 3 have a third common friend, 4. So 1 and 4 can sit between them, or 2 and 4. That makes 3 rounds.', { now: [0, 3], pair: [1, 2, 4] }, { pair: [...ring(0, 1, 3, 2), ...ring(0, 2, 3, 4)] })
      yield draw('One more is 3, 4, 6, 5. Here 3 and 6 are opposite each other, and so are 4 and 5.', { good: [3, 4, 6, 5] }, { good: ring(3, 4, 6, 5) })
      yield draw('There are no others, so the answer is 4.', { good: range(0, n) }, { good: links })
    },
  },
  hidden: [
    { name: 'A single member', in: { n: 1, links: [] }, breaks: 'Expecting at least one pair. Nobody knows anybody here, and the answer is 0.' },
    { name: 'Just one round', in: { n: 4, links: [[2, 0], [0, 3], [3, 1], [1, 2]] }, breaks: 'Counting the round once for each of its people, or once for each of its two pairs of opposites.', catches: ['Counts a round at each of its four people', 'Counts both pairs of opposites'] },
    { name: 'A ring of five', in: { n: 5, links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] }, breaks: 'Going two steps and then two steps back the same way. Every two opposites have one common friend, and for a round there have to be two.', catches: ['Goes back to where it came from'] },
    { name: 'A round whose opposites know each other', in: { n: 4, links: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]] }, breaks: 'Leaving this round out. It does not matter that 0 and 2 know each other, they just sit opposite.', catches: ['Wants opposites who don’t know each other'] },
    { name: 'Two with five common friends', in: { n: 7, links: [[5, 0], [6, 0], [5, 1], [1, 6], [2, 5], [6, 2], [5, 3], [6, 3], [4, 6], [4, 5]] }, breaks: 'Counting one round for two opposites. Any two of the five friends can sit between them, and that makes 10.', catches: ['Counts one round for each two opposites'] },
    { name: 'Five who all know each other', in: { n: 5, links: all(5) }, breaks: 'Counting groups of four people. There are 5 such groups, and each can sit down in three ways.', catches: ['Counts the same four people only once', 'Wants opposites who don’t know each other'] },
    { name: 'One in the middle of six', in: { n: 7, links: [...range(0, 6).map((x) => [6, x]), ...range(0, 6).map((x) => [x, (x + 1) % 6])] }, breaks: 'Missing rounds with a member who knows all others. 6 sits down with any three who are next to each other in the ring.', catches: ['Takes each pair only as it is written'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Comparing every member with every other one. That is more than a billion pairs, and nearly all have no common friend.', catches: ['every-two-opposites'] },
    { name: 'Largest size, a net of squares', size: 50000, make: (r, n, wide = 250, high = Math.max(1, Math.floor(n / 250))) => mixed(r, wide * high, range(0, high).flatMap((y) => range(0, wide).flatMap((x) => [...(x + 1 < wide ? [[y * wide + x, y * wide + x + 1]] : []), ...(y + 1 < high ? [[y * wide + x, (y + 1) * wide + x]] : [])]))), want: ({ n }) => 249 * (n / 250 - 1), breaks: 'Counting a round more than once. Each of the 49,551 squares of the net is exactly one round.', catches: ['Counts both pairs of opposites', 'every-two-opposites'] },
    { name: 'Largest size, one knows everybody', size: 50000, make: (r, n) => ({ n, links: r.shuffle([...range(0, n - 1).map((x) => [x, n - 1]), ...range(0, n - 2).map((x) => [x, x + 1])]) }), want: ({ n }) => Math.max(0, n - 3), breaks: 'Asking the last member for all friends again each time. Everybody knows this one, so that makes more than a billion looks.', catches: ['every-two-opposites', 'two-steps-from-each'] },
    { name: 'Largest size, two know everybody', size: 50000, make: (r, n) => ({ n, links: r.shuffle(range(0, n - 2).flatMap((x) => [[x, n - 2], [n - 1, x]])) }), want: ({ n }) => pairs(n - 2), breaks: 'Multiplying in 32 bits. The two have 49,998 common friends, and 49,998 · 49,997 is already too large before it is halved.', catches: ['every-two-opposites', 'two-steps-from-each', 'Counts one round for each two opposites', 'Calculates in 32 bits'] },
    { name: 'Everybody knows everybody', size: 260, make: (r, n) => mixed(r, n, all(n)), want: ({ n }) => (n * (n - 1) * (n - 2) * (n - 3)) / 8, breaks: 'Leaving out opposites who know each other. Here all do, and any four of the 260 can sit down in three ways.', catches: ['Wants opposites who don’t know each other'] },
    { name: 'Largest size, eight in the middle', size: 50000, make: (r, n, [p, q] = middle(n, 8, 62 / 250)) => ({ n, links: r.shuffle(groups(p, q)) }), want: ({ n }) => { const [p, q] = middle(n, 8, 62 / 250); return pairs(p) * pairs(q) }, breaks: 'Adding up in 32 bits. Eight members know the same 12,400 others, and that makes 2,152,466,400 rounds. Only 2,147,483,647 fit in.', catches: ['Calculates in 32 bits', 'every-two-opposites'] },
    { name: 'Largest size, sixteen in the middle', size: 50000, make: (r, n, [p, q] = middle(n, 16, 31 / 250)) => ({ n, links: r.shuffle([...all(p), ...groups(p, q)]) }), want: ({ n }) => { const [p, q] = middle(n, 16, 31 / 250); return pairs(p) * pairs(q) + (q * p * (p - 1) * (p - 2)) / 2 + (p * (p - 1) * (p - 2) * (p - 3)) / 8 }, breaks: 'Leaving out opposites who know each other. The sixteen all do, and two of them are opposites in each of the 2.3 billion rounds.', catches: ['Wants opposites who don’t know each other', 'Calculates in 32 bits', 'every-two-opposites'] },
  ],
  random(r, n) {
    const size = n || r.int(4, 7), most = (size * (size - 1)) / 2, m = Math.min(most, n ? 2 * size : r.int(3, 13)), seen = new Set(), links = []
    for (let k = 0; k < 40 * m && links.length < m; k++) {
      const a = r.int(0, size - 1), b = n && r.chance(0.8) ? Math.min(size - 1, a + r.int(1, 6)) : r.int(0, size - 1)
      if (a === b || seen.has(key(a, b))) continue
      seen.add(key(a, b))
      links.push(r.chance(0.5) ? [a, b] : [b, a])
    }
    return n ? mixed(r, size, links) : { n: size, links }
  },

  approaches: [
    {
      id: 'every-two-opposites',
      name: 'Compare the friends of every two',
      time: 'O(n² + n · m)', space: 'O(n + m)',
      growth: false,
      cost: 'For each of the n members all lists of friends are read, that is n times 2m entries. With 50,000 members and 100,000 pairs these are up to 10 billion.',
      idea: [
        'In a round of four there are two pairs of opposites, and everything depends on them: the two others have to be friends of both.',
        'So take two members and count their common friends. If there are `k`, any two of them can sit in between. That makes `k · (k - 1) / 2` rounds.',
        'Do this for every pair of members. In the end halve the sum, because each round has been found twice, once for each of its two pairs of opposites.',
      ],
      right: 'A round is fixed by two opposites and the two who sit between them. Those two are common friends, and any two common friends give a round. So for each pair exactly the rounds with this pair as opposites are counted. Every round has two such pairs, so it is counted exactly twice.',
      use: 'For small or dense networks, or as a check for a faster way.',
      views: { club: { type: 'graph', label: 'two opposites and their common friends' } },
      *steps({ n, links }) {
        const near = friendsOf(n, links), know = near.map((xs) => new Set(xs))
        let total = 0
        const draw = (at, say, tone = {}, paths = {}) => ({ at, say, vars: { total }, club: { nodes: range(0, n), edges: links, ...spots(links), tone, paths } })
        yield draw('begin', 'Write down the friends of each member. Then compare every two of them.')
        for (let a = 0; a < n; a++) {
          const poor = []
          for (let c = a + 1; c < n; c++) {
            const both = near[c].filter((b) => know[a].has(b)).sort((x, y) => x - y), k = both.length
            if (k < 2) { poor.push(c); continue }
            total += pairs(k)
            yield draw(['mark', 'add'], `${a} and ${c} both know ${list(both)}. ${k === 2 ? 'Those two' : `Any two of these ${k}`} can sit between them: ${k} · ${k - 1} / 2 = ${pairs(k)}.`, { now: [a, c], pair: both }, { pair: both.flatMap((b) => [[a, b], [b, c]]) })
          }
          if (poor.length && poor.length === n - 1 - a) yield draw('mark', `${a} has fewer than two common friends with ${poor.length > 1 ? `each of ${list(poor)}` : poor[0]}. That makes no round.`, { now: [a], bad: poor })
        }
        yield draw('end', total ? `Each round was found twice, once for each of its pairs of opposites: ${total} / 2 = ${total / 2}.` : 'No two members have two common friends, so there is no round.')
        return total / 2
      },
      code: {
        python: `
def count_rounds(n, links):
    friends = [set() for _ in range(n)]                  #@ begin
    for a, b in links:
        friends[a].add(b)                                #@ begin
        friends[b].add(a)                                #@ begin
    total = 0
    for a in range(n):
        known = friends[a]                               #@ mark
        for c in range(a + 1, n):
            k = len(known & friends[c])
            total += k * (k - 1) // 2                    #@ add
    return total // 2                                    #@ end
`,
        js: `
function countRounds(n, links) {
  const friends = Array.from({ length: n }, () => []);   //@ begin
  for (const [a, b] of links) {
    friends[a].push(b);                                  //@ begin
    friends[b].push(a);                                  //@ begin
  }
  const known = new Int32Array(n).fill(-1);
  let total = 0;
  for (let a = 0; a < n; a++) {
    for (const b of friends[a]) known[b] = a;            //@ mark
    for (let c = a + 1; c < n; c++) {
      let k = 0;
      for (const b of friends[c]) if (known[b] === a) k++;
      total += (k * (k - 1)) / 2;                        //@ add
    }
  }
  return total / 2;                                      //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[][] friendsOf(int n, int[][] links) {
    int[] size = new int[n];
    for (int[] link : links) for (int x : link) size[x]++;
    int[][] friends = new int[n][];
    for (int x = 0; x < n; x++) friends[x] = new int[size[x]];
    for (int[] link : links) {
      friends[link[0]][--size[link[0]]] = link[1];
      friends[link[1]][--size[link[1]]] = link[0];
    }
    return friends;
  }

  static long countRounds(int n, int[][] links) {
    int[][] friends = friendsOf(n, links);               //@ begin
    int[] known = new int[n];
    Arrays.fill(known, -1);
    long total = 0;
    for (int a = 0; a < n; a++) {
      for (int b : friends[a]) known[b] = a;         //@ mark
      for (int c = a + 1; c < n; c++) {
        long k = 0;
        for (int b : friends[c]) if (known[b] == a) k++;
        total += k * (k - 1) / 2;                        //@ add
      }
    }
    return total / 2;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countRounds(int n, const vector<vector<int>>& links) {
  vector<vector<int>> friends(n);                        //@ begin
  for (const auto& link : links) {
    friends[link[0]].push_back(link[1]);                 //@ begin
    friends[link[1]].push_back(link[0]);                 //@ begin
  }
  vector<int> known(n, -1);
  long long total = 0;
  for (int a = 0; a < n; a++) {
    for (int b : friends[a]) known[b] = a;               //@ mark
    for (int c = a + 1; c < n; c++) {
      long long k = 0;
      for (int b : friends[c]) if (known[b] == a) k++;
      total += k * (k - 1) / 2;                          //@ add
    }
  }
  return total / 2;                                      //@ end
}
`,
      },
    },
    {
      id: 'two-steps-from-each',
      name: 'Two steps from each, then go home',
      time: 'O(n · m)', space: 'O(n + m)',
      growth: false,
      cost: 'For each pair of friends the whole list of one of them is read. If everybody has few friends, that is little. But if all know the same member, a list with n entries is read n times.',
      idea: [
        'Most members have no common friend at all. Those who have one are easy to find: they are **two steps** away. So go from `a` to each friend `b`, and from there to each friend `c` of `b`, and give `c` a tally.',
        'Then the tally of `c` says how many friends `a` and `c` have in common. For a tally of `k` add `k · (k - 1) / 2` rounds.',
        'Now all rounds with `a` are counted, so `a` can go home and is never looked at again. That way no round is counted twice, and nothing has to be halved.',
      ],
      right: 'A tally for c is given for each way from a over some b to c, so it is the number of common friends who are still there. Take any round: the first of its four to have a turn finds the other three still there and counts the round with the one opposite. Afterwards this member is gone, so nobody counts the round again.',
      use: 'When nobody has very many friends, as in street maps and nets of pipes.',
      views: { club: { type: 'graph', label: 'below: the tally, two steps away' } },
      *steps({ n, links }) { return yield* goHome(n, links, range(0, n)) },
      code: {
        python: `
from collections import Counter

def count_rounds(n, links):
    friends = [set() for _ in range(n)]
    for a, b in links:
        friends[a].add(b)
        friends[b].add(a)
    total = 0                                            #@ begin
    for a in range(n):
        tally = Counter()
        for b in friends[a]:
            friends[b].remove(a)                         #@ leave
            tally.update(friends[b])                     #@ tally
        for k in tally.values():
            total += k * (k - 1) // 2                    #@ add
    return total                                         #@ end
`,
        js: `
function countRounds(n, links) {
  const friends = Array.from({ length: n }, () => []);
  for (const [a, b] of links) {
    friends[a].push(b);
    friends[b].push(a);
  }
  const gone = new Uint8Array(n), tally = new Int32Array(n);
  let total = 0;                                         //@ begin
  for (let a = 0; a < n; a++) {
    gone[a] = 1;                                         //@ leave
    for (const b of friends[a]) {
      if (gone[b]) continue;
      for (const c of friends[b]) if (!gone[c]) tally[c]++;    //@ tally
    }
    for (const b of friends[a]) {
      if (gone[b]) continue;
      for (const c of friends[b]) {
        total += (tally[c] * (tally[c] - 1)) / 2;        //@ add
        tally[c] = 0;
      }
    }
  }
  return total;                                          //@ end
}
`,
        java: `
class Solution {
  static int[][] friendsOf(int n, int[][] links) {
    int[] size = new int[n];
    for (int[] link : links) for (int x : link) size[x]++;
    int[][] friends = new int[n][];
    for (int x = 0; x < n; x++) friends[x] = new int[size[x]];
    for (int[] link : links) {
      friends[link[0]][--size[link[0]]] = link[1];
      friends[link[1]][--size[link[1]]] = link[0];
    }
    return friends;
  }

  static long countRounds(int n, int[][] links) {
    int[][] friends = friendsOf(n, links);
    boolean[] gone = new boolean[n];
    long[] tally = new long[n];
    long total = 0;                                      //@ begin
    for (int a = 0; a < n; a++) {
      gone[a] = true;                                    //@ leave
      for (int b : friends[a]) {
        if (gone[b]) continue;
        for (int c : friends[b]) if (!gone[c]) tally[c]++;    //@ tally
      }
      for (int b : friends[a]) {
        if (gone[b]) continue;
        for (int c : friends[b]) {
          total += tally[c] * (tally[c] - 1) / 2;        //@ add
          tally[c] = 0;
        }
      }
    }
    return total;                                        //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

long long countRounds(int n, const vector<vector<int>>& links) {
  vector<vector<int>> friends(n);
  for (const auto& link : links) {
    friends[link[0]].push_back(link[1]);
    friends[link[1]].push_back(link[0]);
  }
  vector<char> gone(n, 0);
  vector<long long> tally(n, 0);
  long long total = 0;                                   //@ begin
  for (int a = 0; a < n; a++) {
    gone[a] = 1;                                         //@ leave
    for (int b : friends[a]) {
      if (gone[b]) continue;
      for (int c : friends[b]) if (!gone[c]) tally[c]++;    //@ tally
    }
    for (int b : friends[a]) {
      if (gone[b]) continue;
      for (int c : friends[b]) {
        total += tally[c] * (tally[c] - 1) / 2;          //@ add
        tally[c] = 0;
      }
    }
  }
  return total;                                          //@ end
}
`,
      },
    },
    {
      id: 'most-friends-first',
      name: 'Whoever has the most friends goes first',
      time: 'O(m · √m)', space: 'O(n + m)',
      growth: false,
      cost: 'm is the number of pairs. For each pair only the shorter of the two lists is read. In all that is at most a few times m · √m steps, even if one member knows everybody. 447 members who all know each other need about 45 million.',
      idea: [
        'The way with two steps gets slow for one reason: somebody with a very long list is a friend of many, and for each of them the long list is read again.',
        'Everybody gets one turn, and it does not matter in which order. So let those with the **most friends** go first. When the turn comes to their friends, the members with the long lists have gone home.',
        'The rest stays as it was: two steps, a tally for each member at the far end, and `k · (k - 1) / 2` rounds for a tally of `k`.',
      ],
      right: 'The order changes nothing in the count: every round is still counted by the first of its four. But now the list of b is only read for those a who have at least as many friends as b. If b has d friends, that happens at most d times. And as all numbers of friends together make 2m, it happens at most 2m / d times as well. The smaller of the two is never above √(2m), so each list is read at most √(2m) times, and all lists together have 2m entries.',
      use: 'For large networks in which a few points have very many links. The same order helps with counting triangles.',
      views: { club: { type: 'graph', label: 'below: the tally, two steps away' } },
      *steps({ n, links }) { const near = friendsOf(n, links); return yield* goHome(n, links, range(0, n).sort((x, y) => near[y].length - near[x].length), near.map((xs) => xs.length)) },
      code: {
        python: `
from collections import Counter

def count_rounds(n, links):
    friends = [set() for _ in range(n)]
    for a, b in links:
        friends[a].add(b)
        friends[b].add(a)
    order = sorted(range(n), key=lambda x: -len(friends[x]))    #@ begin
    total = 0                                            #@ begin
    for a in order:
        tally = Counter()
        for b in friends[a]:
            friends[b].remove(a)                         #@ leave
            tally.update(friends[b])                     #@ tally
        for k in tally.values():
            total += k * (k - 1) // 2                    #@ add
    return total                                         #@ end
`,
        js: `
function countRounds(n, links) {
  const friends = Array.from({ length: n }, () => []);
  for (const [a, b] of links) {
    friends[a].push(b);
    friends[b].push(a);
  }
  const order = [...friends.keys()];                     //@ begin
  order.sort((x, y) => friends[y].length - friends[x].length);    //@ begin
  const gone = new Uint8Array(n), tally = new Int32Array(n);
  let total = 0;                                         //@ begin
  for (const a of order) {
    gone[a] = 1;                                         //@ leave
    for (const b of friends[a]) {
      if (gone[b]) continue;
      for (const c of friends[b]) if (!gone[c]) tally[c]++;    //@ tally
    }
    for (const b of friends[a]) {
      if (gone[b]) continue;
      for (const c of friends[b]) {
        total += (tally[c] * (tally[c] - 1)) / 2;        //@ add
        tally[c] = 0;
      }
    }
  }
  return total;                                          //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[][] friendsOf(int n, int[][] links) {
    int[] size = new int[n];
    for (int[] link : links) for (int x : link) size[x]++;
    int[][] friends = new int[n][];
    for (int x = 0; x < n; x++) friends[x] = new int[size[x]];
    for (int[] link : links) {
      friends[link[0]][--size[link[0]]] = link[1];
      friends[link[1]][--size[link[1]]] = link[0];
    }
    return friends;
  }

  static long countRounds(int n, int[][] links) {
    int[][] friends = friendsOf(n, links);
    Integer[] order = new Integer[n];                    //@ begin
    for (int x = 0; x < n; x++) order[x] = x;            //@ begin
    Arrays.sort(order, (x, y) -> friends[y].length - friends[x].length);    //@ begin
    boolean[] gone = new boolean[n];
    long[] tally = new long[n];
    long total = 0;                                      //@ begin
    for (int a : order) {
      gone[a] = true;                                    //@ leave
      for (int b : friends[a]) {
        if (gone[b]) continue;
        for (int c : friends[b]) if (!gone[c]) tally[c]++;    //@ tally
      }
      for (int b : friends[a]) {
        if (gone[b]) continue;
        for (int c : friends[b]) {
          total += tally[c] * (tally[c] - 1) / 2;        //@ add
          tally[c] = 0;
        }
      }
    }
    return total;                                        //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <vector>
using namespace std;

long long countRounds(int n, const vector<vector<int>>& links) {
  vector<vector<int>> friends(n);
  for (const auto& link : links) {
    friends[link[0]].push_back(link[1]);
    friends[link[1]].push_back(link[0]);
  }
  vector<int> order(n);
  iota(order.begin(), order.end(), 0);                   //@ begin
  auto more = [&](int x, int y) { return friends[x].size() > friends[y].size(); };    //@ begin
  sort(order.begin(), order.end(), more);                //@ begin
  vector<char> gone(n, 0);
  vector<long long> tally(n, 0);
  long long total = 0;                                   //@ begin
  for (int a : order) {
    gone[a] = 1;                                         //@ leave
    for (int b : friends[a]) {
      if (gone[b]) continue;
      for (int c : friends[b]) if (!gone[c]) tally[c]++;    //@ tally
    }
    for (int b : friends[a]) {
      if (gone[b]) continue;
      for (int c : friends[b]) {
        total += tally[c] * (tally[c] - 1) / 2;          //@ add
        tally[c] = 0;
      }
    }
  }
  return total;                                          //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Counts a round at each of its four people',
      js: `
function countRounds(n, links) {
  const near = Array.from({ length: n }, () => []), tally = Array(n).fill(0);
  for (const [a, b] of links) { near[a].push(b); near[b].push(a); }
  const order = [...Array(n).keys()].sort((x, y) => near[y].length - near[x].length), gone = Array(n).fill(false);
  let total = 0;
  for (const a of order) {
    gone[a] = true;
    for (const b of near[a]) if (!gone[b]) for (const c of near[b]) if (!gone[c]) tally[c]++;
    for (const b of near[a]) if (!gone[b]) for (const c of near[b]) { total += 2 * tally[c] * (tally[c] - 1); tally[c] = 0; }
  }
  return total;
}
`,
    },
    { name: 'Counts both pairs of opposites', js: changed({ end: '2 * total' }) },
    { name: 'Counts one round for each two opposites', js: changed({ round: 'if (k > 1) total++;', end: 'total' }) },
    { name: 'Goes back to where it came from', js: changed({ self: 'true', end: 'total' }) },
    { name: 'Calculates in 32 bits', js: changed({ round: 'total = (total + Math.trunc(Math.imul(k, k - 1) / 2)) | 0;', end: 'total' }) },
    { name: 'Wants opposites who don’t know each other', js: changed({ more: 'const know = near.map((xs) => new Set(xs));', round: 'if (!know[a].has(c)) total += (k * (k - 1)) / 2;', end: 'total' }) },
    { name: 'Takes each pair only as it is written', js: changed({ near: 'near[a].push(b);', end: 'total' }) },
    {
      name: 'Counts the same four people only once',
      js: `
function countRounds(n, links) {
  const near = Array.from({ length: n }, () => []), tally = Array(n).fill(0), fours = new Set();
  for (const [a, b] of links) { near[a].push(b); near[b].push(a); }
  const order = [...Array(n).keys()].sort((x, y) => near[y].length - near[x].length), gone = Array(n).fill(false);
  let total = 0;
  for (const a of order) {
    gone[a] = true;
    for (const b of near[a]) if (!gone[b]) for (const c of near[b]) if (!gone[c]) tally[c]++;
    for (const b of near[a]) if (!gone[b]) for (const c of near[b]) {
      const k = tally[c];
      tally[c] = 0;
      if (k < 2) continue;
      if (n > 50) { total += (k * (k - 1)) / 2; continue; }
      const both = near[a].filter((x) => !gone[x] && near[x].includes(c));
      for (const x of both) for (const y of both) if (x < y) fours.add([a, x, c, y].sort((p, q) => p - q).join());
    }
  }
  return total + fours.size;
}
`,
    },
  ],
  mistakes: [
    { title: 'One round for two opposites', text: 'If two members have many common friends, each two of these friends make another round. With k common friends that is `k · (k - 1) / 2`, not 1 and not k.', wrong: 'Counts one round for each two opposites', shows: { n: 5, links: [[0, 2], [0, 3], [0, 4], [1, 2], [1, 3], [1, 4]] } },
    { title: 'Turning round on the way', text: 'From a to b and straight back to a are two steps as well. These ways must not get a tally, or everybody with two friends is opposite to themselves.', wrong: 'Goes back to where it came from', shows: { n: 3, links: [[0, 1], [0, 2]] } },
    { title: 'Counting a round more than once', text: 'Each round has two pairs of opposites. Either halve the sum at the end, or send everybody home after their turn. Doing neither gives a multiple of the right answer.', wrong: 'Counts both pairs of opposites', shows: { n: 4, links: [[0, 1], [1, 2], [2, 3], [3, 0]] } },
    { title: 'Forbidding too much', text: 'The task says nothing about the one opposite. If two opposites know each other, the round counts all the same.', wrong: 'Wants opposites who don’t know each other', shows: { n: 4, links: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 2]] } },
  ],
  questions: [
    { q: 'Why is the order by number of friends allowed?', a: 'Every round is counted by whoever of its four has the first turn. In any order there is exactly one such member, so the sum is always the same. The order only decides how long the lists are that have to be read.' },
    { q: 'What if I only want to know whether there is a round at all?', a: 'Stop at the first tally that reaches 2. If the tallies are kept for each pair of members, that happens after at most n · (n - 1) / 2 + 1 tallies, because then some pair has two. So no more than O(n²) steps are needed, however many links there are.' },
    { q: 'Can I count rings of three in the same way?', a: 'Yes, with a little less code. Go through the members in the same order, mark the friends of a, and look at two friends who know each other. That takes O(m · √m) as well.' },
    { q: 'And rings of five or six?', a: 'Formulas exist for them too, but they get long, because walks that visit somebody twice have to be taken off again. For rings of any given length the work grows very fast with the length.' },
    { q: 'Would a table with all pairs of members be faster?', a: 'For a few hundred members it can be. For 50,000 it would need 2.5 billion entries. The list of tallies for one member at a time needs only n.' },
  ],
  related: ['count-triangles-in-a-graph', 'bit-differences-over-all-pairs', 'shortest-circle-in-a-network', 'can-the-points-be-split-into-two-camps'],
}
