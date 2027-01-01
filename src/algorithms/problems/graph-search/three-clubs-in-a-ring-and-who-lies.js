const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const told = ([a, b, beats]) => (beats ? `The club of ${a} beats that of ${b}` : `${a} and ${b} are in one club`)
const short = ([a, b, beats]) => `${a}${beats ? '>' : '='}${b}`
// What is known about two fans when the club of b stands `far` places behind that of a in the ring
const known = (a, b, far) => [`${a} and ${b} are in one club`, `the club of ${a} beats that of ${b}`, `the club of ${b} beats that of ${a}`][far]
const lies = (k) => (k === 1 ? '1 report is a lie' : `${k} reports are lies`)
const CLUBS = ['Oak', 'Mill', 'Star']

export default {
  rank: 15005,
  title: 'Three clubs in a ring and who lies',
  known: ['weighted union-find', 'union-find with parity'],
  also: ['union-find with remainders', 'three groups in a ring', 'disjoint set union with offsets modulo three'],
  level: 'hard',
  sections: ['number-theory'],
  parts: { 'graph-search': 'union-find', 'number-theory': 'modular-arithmetic' },
  tags: ['union-find', 'remainders', 'graph'],
  topics: ['dsu', 'graphs'],
  about: 'Three clubs beat each other in a ring, and reports about their fans come in one after the other. How many contradict what came before?',

  task: [
    'Three clubs form a ring: Oak always beats Mill, Mill always beats Star, and Star always beats Oak. In the stands sit `n` fans, numbered from 0 to `n - 1`. Each of them belongs to exactly one of the clubs, but nobody knows to which.',
    'The `reports` come in one after the other. `[a, b, 0]` says that `a` and `b` belong to the same club, `[a, b, 1]` says that the club of `a` beats the club of `b`.',
    'A report is a lie if it cannot be true together with the earlier reports that were believed. Lies are ignored from then on, all other reports are believed. Return how many reports are lies.',
  ],
  call: {
    name: 'countLies',
    takes: {
      n: { type: 'int', label: 'Fans', min: 1, max: 50000, most: 7 },
      reports: { type: 'int[][]', label: 'Reports (a, b, 1 beats, 0 same)', min: 0, max: 49999, least: 0, upTo: 100000, most: 8 },
    },
    gives: 'int',
    valid({ n, reports }) {
      if (reports.some((x) => x.length !== 3)) return 'Each report needs two fans and a 1 or 0, such as [0, 3, 1].'
      if (reports.some((x) => x[2] > 1)) return 'The third number of a report is 1 for “beats” or 0 for “same club”.'
      const far = reports.flatMap(([a, b]) => [a, b]).find((x) => x >= n)
      if (far !== undefined) return `There is no fan ${far}. With ${n} ${n === 1 ? 'fan' : 'fans'} the last one is ${n - 1}.`
    },
  },
  examples: [
    { in: { n: 5, reports: [[0, 1, 1], [2, 3, 1], [1, 2, 1], [0, 3, 1], [4, 4, 1], [4, 2, 0], [4, 0, 1]] }, out: 2, why: 'After the first three reports 3 is in the club of 0, so the club of 0 cannot beat that of 3. And no club beats itself, so the fifth report is a lie too. The last one is fine: 4 is in the club of 2, which beats that of 3, and 0 is in the club of 3.' },
    { in: { n: 3, reports: [[0, 1, 0], [1, 2, 1], [2, 0, 0], [0, 2, 1]] }, out: 1, why: '0 and 1 are in one club, and it beats the club of 2. So 2 and 0 are not in the same club, and the third report is a lie. The fourth one says what is known already.' },
    { in: { n: 3, reports: [[0, 1, 1], [1, 2, 1], [2, 0, 1], [0, 2, 1]] }, out: 1, why: 'The first three go once round the ring and fit together. The club of 2 beats that of 0, so the club of 0 does not beat that of 2.' },
  ],
  limits: [
    { is: '1 to 50,000 fans', so: 'Trying the three clubs for every fan is out of the question.' },
    { is: '0 to 100,000 reports', so: 'Looking through all earlier reports for each new one can take billions of steps.' },
    { is: 'A report may name the same fan twice', met: ({ reports }) => reports.some(([a, b]) => a === b) },
  ],
  hints: [
    'Nobody asks who belongs to which club. What can you say about two fans that are linked by a chain of believed reports?',
    'Put the fans of one linked group on a wheel with three places. If one of them moves on by one place, what happens to the others?',
    'Two groups are still free against each other. A report between them fixes by how many places one wheel has to be turned. What does each fan need to remember for that?',
  ],
  asks: {
    views: { ring: { type: 'graph', directed: true, label: 'each club beats the next one' }, reports: { type: 'row', label: 'reports: > beats, = same club' } },
    *steps({ reports }) {
      const cells = reports.map(short), ring = { nodes: CLUBS, edges: [[0, 1], [1, 2], [2, 0]], pos: [[0.5, 0], [1, 0.8], [0, 0.8]] }
      const draw = (say, tone = {}, notes = {}) => ({ say, ring: { ...ring, notes }, reports: { cells, tone } })
      yield draw('Oak beats Mill, Mill beats Star, Star beats Oak. Seven reports are about five fans, numbered from 0 to 4.')
      yield draw('The first report says that the club of 0 beats that of 1. Nothing speaks against it. 0 could be for Oak and 1 for Mill, or for any other two clubs in a row.', { good: [0] }, { 0: '0', 1: '1' })
      yield draw('The next two are believed too. From 0 to 1, from 1 to 2 and from 2 to 3 it goes one club further round the ring. So 3 has come round to the club of 0.', { good: [0, 1, 2] }, { 0: '0 3', 1: '1', 2: '2' })
      yield draw('The fourth report says that the club of 0 beats that of 3. But they are in one club, so this is a lie. It is ignored from now on.', { good: [0, 1, 2], bad: [3] }, { 0: '0 3', 1: '1', 2: '2' })
      yield draw('The fifth report says that the club of 4 beats itself. That can never be true.', { good: [0, 1, 2], bad: [3, 4] }, { 0: '0 3', 1: '1', 2: '2' })
      yield draw('The last two fit. 4 is in the club of 2, and so its club beats that of 0. Two of the seven reports are lies.', { good: [0, 1, 2, 5, 6], bad: [3, 4] }, { 0: '0 3', 1: '1', 2: '2 4' })
    },
  },
  hidden: [
    { name: 'One fan, nothing said', in: { n: 1, reports: [] }, breaks: 'Code that looks at a first report without asking whether there is one.' },
    { name: 'The same fan twice', in: { n: 2, reports: [[1, 1, 0], [1, 1, 1], [1, 1, 1]] }, breaks: 'Skipping reports about a single fan. That 1 is in the club of 1 is true, that this club beats itself is a lie each time.', catches: ['Skips reports about one fan'] },
    { name: 'There and back', in: { n: 2, reports: [[0, 1, 1], [1, 0, 1]] }, breaks: 'Checking only that the two are not in one club. They are not, but it is the club of 0 that beats that of 1, not the other way round.', catches: ['Asks for only one of the two contradictions'] },
    { name: 'Once round the ring', in: { n: 4, reports: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 0, 0], [2, 0, 1]] }, breaks: 'Counting places without going round. 3 stands three places behind 0, and that is the same club again.', catches: ['Counts the places without going round'] },
    { name: 'Nobody spoke about these two', in: { n: 4, reports: [[0, 1, 0], [1, 2, 0], [2, 3, 1], [0, 3, 0]] }, breaks: 'Comparing only with earlier reports about the same two fans. There is none about 0 and 3, but 0 is in the club of 2, and that one beats the club of 3.', catches: ['Compares only reports on the same two'] },
    { name: 'Two pairs are joined', in: { n: 4, reports: [[0, 1, 1], [2, 3, 1], [1, 2, 0], [0, 2, 1]] }, breaks: 'Joining two groups as if the report were about their tops. It is about 1 and 2, and from it follows that the club of 0 beats that of 2.', catches: ['Joins the tops with the word of the report'] },
    { name: 'The same question twice', in: { n: 4, reports: [[2, 3, 1], [1, 2, 1], [0, 1, 1], [0, 3, 0], [0, 3, 0]] }, breaks: 'Hanging 3 directly below the top without adding up its way. The first answer is still right, the second is not.', catches: ['Shortens the ways without adding them up'] },
    { name: 'A lie that would spoil the rest', in: { n: 3, reports: [[0, 1, 1], [1, 2, 1], [1, 2, 0], [2, 0, 1], [0, 2, 1]] }, breaks: 'Believing a lie after counting it. If 1 were in the club of 2, the next report would look like a lie as well.', catches: ['Believes the lies too'] },
    { name: 'Largest size, by chance', size: 100000, make: 'random', breaks: 'A search through the believed reports for each new one. Most fans hang together here, so every search is long.', catches: ['search-the-reports', 'Compares only reports on the same two'] },
    { name: 'Largest size, asked end to end', size: 100000, make: 'worst', want: ({ n, reports }) => reports.length - n + 1, breaks: 'A search from one end of the chain to the other. 50,001 reports ask about the first and the last of 50,000 fans.', catches: ['search-the-reports', 'Compares only reports on the same two'] },
    { name: 'Largest size, hung on in front', size: 100000, make: (r, n) => { const h = n >> 1; return { n: h, reports: [...range(1, h).map((i) => [h - 1 - i, h - i, 1]), ...range(0, h + 1).map(() => { const a = r.int(0, h - 1); return [a, h - 1, r.int(0, 1)] })] } }, breaks: 'Climbing by recursion, or searching the links anew for each report. The fans form one chain, and a way through it can have 49,999 steps.', catches: ['Counts the places without going round', 'search-the-reports'] },
  ],
  random(r, n) {
    const size = n ?? r.int(1, 8), fans = n ? Math.max(1, Math.min(50000, size >> 1)) : r.int(1, 5), club = r.ints(fans, 0, 2)
    return {
      n: fans,
      reports: r.list(size, () => {
        const a = r.int(0, fans - 1), b = r.int(0, fans - 1), far = (club[b] - club[a] + 3) % 3
        if (r.chance(n ? 0.1 : 0.3)) return [a, b, r.int(0, 1)]
        return far === 2 ? [b, a, 1] : [a, b, far]
      }),
    }
  },
  worst(n) {
    // With 3k + 2 fans the club of the first beats that of the last, so each “same club” is a lie.
    let h = Math.max(2, n >> 1)
    while (h % 3 !== 2) h--
    return { n: h, reports: range(0, Math.max(n, 2)).map((i) => (i < h - 1 ? [i, i + 1, 1] : [0, h - 1, 0])) }
  },

  approaches: [
    {
      id: 'search-the-reports',
      name: 'Search a chain of believed reports',
      time: 'O(q · (n + q))', space: 'O(n + q)',
      cost: 'With n fans and q reports: each of the q searches may pass all fans and all believed reports. At the largest size that is billions of steps.',
      idea: [
        'Keep the believed reports as links between fans. For a new report about `a` and `b`, walk from `a` along these links and work out for each fan you meet how many places its club stands behind that of `a` in the ring: 0, 1 or 2.',
        'If the walk reaches `b`, its place is known. “Same club” needs 0 there and “beats” needs 1, anything else is a lie. If the walk does not reach `b`, nothing is known about the two, so the report is believed and becomes a new link.',
      ],
      right: 'Along a link the place changes by a fixed number, whatever club the first fan belongs to. So a chain of links fixes how two fans stand to each other. Two fans without a chain between them can be combined in all three ways, because one whole group can be moved on round the ring without breaking any of its reports. Therefore a report is a lie exactly when a chain says something else.',
      use: 'For a few thousand reports, or to check a faster solution.',
      views: { reports: { type: 'row', label: 'reports: > beats, = same club' }, links: { type: 'graph', directed: true, label: 'believed: arrow = beats' } },
      *steps({ n, reports }) {
        const near = range(0, n).map(() => []), edges = [], bad = []
        const draw = (at, say, i, notes = {}, tone = {}, paths = {}) => ({
          at, say, vars: { lies: bad.length },
          reports: { cells: reports.map(short), tone: { now: i >= 0 && i < reports.length ? [i] : [], kept: range(0, i).filter((k) => !bad.includes(k)), bad: bad.filter((k) => k !== i) } },
          links: { nodes: range(0, n), edges: [...edges], notes, tone, paths },
        })
        yield draw('begin', `${n} ${n === 1 ? 'fan' : 'fans'}, and no report is believed yet.`, -1)
        for (const [i, report] of reports.entries()) {
          const [a, b, beats] = report, place = new Map([[a, 0]]), waiting = [a]
          while (waiting.length && !place.has(b)) { const x = waiting.pop(); for (const [y, step] of near[x]) if (!place.has(y)) { place.set(y, (place.get(x) + step) % 3); waiting.push(y) } }
          const notes = place.size > 1 ? Object.fromEntries([...place].map(([x, far]) => [x, x === a ? 'here' : ['same', 'loses', 'wins'][far]])) : {}
          if (!place.has(b)) {
            near[a].push([b, beats])
            near[b].push([a, (3 - beats) % 3])
            edges.push(beats ? [a, b] : [a, b, '='])
            yield draw(['search', 'believe'], `${told(report)}. ${edges.length > 1 ? `There is no chain between them yet, so the report is believed.` : `No chain leads from ${a} to ${b}, so nothing speaks against it. The report becomes a link.`}`, i, notes, { pair: [a, b] }, { now: [[a, b]] })
          } else if (place.get(b) !== beats) {
            bad.push(i)
            yield draw(['search', 'lie'], a === b ? `${told(report)}. No club beats itself. A lie.` : `${told(report)}? The links say that ${known(a, b, place.get(b))}. A lie, it gets no link.`, i, notes, { bad: [a, b] })
          } else yield draw('search', a === b ? `${told(report)}. That is always true.` : `${told(report)}. That is just what the links between them say already.`, i, notes, { good: [a, b] })
        }
        yield draw('end', `All reports are read. ${lies(bad.length)}.`, reports.length)
        return bad.length
      },
      code: {
        python: `
def count_lies(n, reports):
    near = [[] for _ in range(n)]                     #@ begin
    lies = 0                                          #@ begin
    for a, b, beats in reports:
        place, waiting = {a: 0}, [a]                  #@ search
        while waiting and b not in place:             #@ search
            x = waiting.pop()                         #@ search
            for y, step in near[x]:                   #@ search
                if y not in place:
                    place[y] = (place[x] + step) % 3  #@ search
                    waiting.append(y)
        if b not in place:
            near[a].append((b, beats))                #@ believe
            near[b].append((a, (3 - beats) % 3))      #@ believe
        elif place[b] != beats:
            lies += 1                                 #@ lie
    return lies                                       #@ end
`,
        js: `
function countLies(n, reports) {
  const near = Array.from({ length: n }, () => []);    //@ begin
  let lies = 0;                                        //@ begin
  for (const [a, b, beats] of reports) {
    const place = new Map([[a, 0]]), waiting = [a];    //@ search
    while (waiting.length > 0 && !place.has(b)) {      //@ search
      const x = waiting.pop();                         //@ search
      for (const [y, step] of near[x]) {               //@ search
        if (!place.has(y)) {
          place.set(y, (place.get(x) + step) % 3);     //@ search
          waiting.push(y);
        }
      }
    }
    if (!place.has(b)) {
      near[a].push([b, beats]);                        //@ believe
      near[b].push([a, (3 - beats) % 3]);              //@ believe
    } else if (place.get(b) !== beats) {
      lies++;                                          //@ lie
    }
  }
  return lies;                                         //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int countLies(int n, int[][] reports) {
    List<List<int[]>> near = new ArrayList<>();                   //@ begin
    for (int i = 0; i < n; i++) near.add(new ArrayList<>());
    int lies = 0;                                                 //@ begin
    for (int[] report : reports) {
      int a = report[0], b = report[1], beats = report[2];
      Map<Integer, Integer> place = new HashMap<>();              //@ search
      place.put(a, 0);                                            //@ search
      Deque<Integer> waiting = new ArrayDeque<>();
      waiting.push(a);
      while (!waiting.isEmpty() && !place.containsKey(b)) {       //@ search
        int x = waiting.pop();                                    //@ search
        for (int[] link : near.get(x)) {                          //@ search
          if (!place.containsKey(link[0])) {
            place.put(link[0], (place.get(x) + link[1]) % 3);     //@ search
            waiting.push(link[0]);
          }
        }
      }
      if (!place.containsKey(b)) {
        near.get(a).add(new int[]{b, beats});                     //@ believe
        near.get(b).add(new int[]{a, (3 - beats) % 3});           //@ believe
      } else if (place.get(b) != beats) {
        lies++;                                                   //@ lie
      }
    }
    return lies;                                                  //@ end
  }
}
`,
        cpp: `
#include <unordered_map>
#include <utility>
#include <vector>
using namespace std;

int countLies(int n, const vector<vector<int>>& reports) {
  vector<vector<pair<int, int>>> near(n);                //@ begin
  int lies = 0;                                          //@ begin
  for (const auto& report : reports) {
    int a = report[0], b = report[1], beats = report[2];
    unordered_map<int, int> place{{a, 0}};               //@ search
    vector<int> waiting{a};                              //@ search
    while (!waiting.empty() && !place.count(b)) {        //@ search
      int x = waiting.back();                            //@ search
      waiting.pop_back();
      int here = place[x];
      for (auto [y, step] : near[x]) {                   //@ search
        if (!place.count(y)) {
          place[y] = (here + step) % 3;                  //@ search
          waiting.push_back(y);
        }
      }
    }
    if (!place.count(b)) {
      near[a].push_back({b, beats});                     //@ believe
      near[b].push_back({a, (3 - beats) % 3});           //@ believe
    } else if (place[b] != beats) {
      lies++;                                            //@ lie
    }
  }
  return lies;                                           //@ end
}
`,
      },
    },
    {
      id: 'three-stories',
      name: 'Tell three stories about each fan',
      time: 'O(n + q · log n)', space: 'O(n)',
      cost: 'Each report needs up to nine climbs, and a climb takes log n steps on average, mostly only one or two. The table has 3 · n entries, 150,000 at the most.',
      idea: [
        'Give every fan three cells: it is for Oak, it is for Mill, it is for Star. Each cell is a claim, and cells that are true together form one group.',
        'The report “the club of a beats that of b” ties three pairs: if a is for Oak then b is for Mill, if a is for Mill then b is for Star, if a is for Star then b is for Oak. “Same club” ties Oak with Oak, Mill with Mill and Star with Star.',
        'Before tying, look whether “a is for Oak” already stands in one group with a claim about b that does not fit the report. There are two of these. If one of them is tied to it, the report is a lie.',
      ],
      right: 'If two cells are in one group, a chain of believed reports leads from one claim to the other, so both are true or both are false. Each report is written down for all three clubs of `a`, so the three stories stay equal apart from the names of the clubs. That is why it is enough to look at “a is for Oak”. If it is tied to neither of the wrong claims about `b`, the report can be true.',
      use: 'When you want plain union-find without any arithmetic. It works for every small ring, for two clubs as well as for five.',
      views: { reports: { type: 'row', label: 'reports: > beats, = same club' }, claims: { type: 'grid', look: 'table', label: 'equal letters are true together' } },
      *steps({ n, reports }) {
        const parent = range(0, 3 * n), bad = []
        const top = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x] } return x }
        const letters = () => { const first = new Map(); for (const x of range(0, 3 * n)) if (!first.has(top(x))) first.set(top(x), String.fromCharCode(65 + x)); return [0, 1, 2].map((k) => range(0, n).map((x) => first.get(top(x + k * n)))) }
        const draw = (at, say, i, tone = {}) => ({
          at, say, vars: { lies: bad.length },
          reports: { cells: reports.map(short), tone: { now: i >= 0 && i < reports.length ? [i] : [], kept: range(0, i).filter((k) => !bad.includes(k)), bad: bad.filter((k) => k !== i) } },
          claims: { rows: letters(), left: CLUBS, top: range(0, n), tone },
        })
        yield draw('begin', `One column for each fan, one row for each club. Every claim has a letter of its own, so nothing is tied yet.`, -1)
        for (const [i, report] of reports.entries()) {
          const [a, b, beats] = report, wrong = [1, 2].map((k) => (beats + k) % 3), hit = wrong.find((k) => top(a) === top(b + k * n))
          if (hit !== undefined) {
            bad.push(i)
            yield draw(['ask', 'lie'], a === b ? `${told(report)}. Then Oak and Mill would have to be one club. A lie.` : `${told(report)}? But if ${a} is for Oak, ${b} is for ${CLUBS[hit]}: the same letter. So it is a lie.`, i, { bad: [[0, a], [hit, b]] })
            continue
          }
          const old = top(a) === top(b + beats * n)
          for (const k of [0, 1, 2]) parent[top(b + ((k + beats) % 3) * n)] = top(a + k * n)
          const one = [[0, a], [beats, b]], two = [[1, a], [(1 + beats) % 3, b]], three = [[2, a], [(2 + beats) % 3, b]]
          yield draw(['ask', 'join'], old ? `${told(report)}. These claims have the same letter already. Nothing changes.` : `${told(report)}. ${i ? `So ${a} for Oak goes with ${b} for ${CLUBS[beats]}, and so on round the ring.` : `If ${a} is for Oak, ${b} is for ${CLUBS[beats]}: tie these two claims. Do the same for the other two clubs.`}`, i, a === b ? { good: one.slice(0, 1) } : { now: one, pair: two, good: three })
        }
        yield draw('end', `${lies(bad.length)}.`, reports.length)
        return bad.length
      },
      code: {
        python: `
def count_lies(n, reports):
    parent = list(range(3 * n))                       #@ begin

    def top(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    lies = 0
    for a, b, beats in reports:
        oak = top(a)                                  #@ ask
        one = top(b + (beats + 1) % 3 * n)            #@ ask
        two = top(b + (beats + 2) % 3 * n)            #@ ask
        if oak == one or oak == two:
            lies += 1                                 #@ lie
            continue                                  #@ lie
        for k in range(3):                            #@ join
            parent[top(b + (k + beats) % 3 * n)] = top(a + k * n)   #@ join
    return lies                                       #@ end
`,
        js: `
function countLies(n, reports) {
  const parent = Array.from({ length: 3 * n }, (_, x) => x);    //@ begin

  function top(x) {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  let lies = 0;
  for (const [a, b, beats] of reports) {
    const oak = top(a);                                         //@ ask
    const one = top(b + ((beats + 1) % 3) * n);                 //@ ask
    const two = top(b + ((beats + 2) % 3) * n);                 //@ ask
    if (oak === one || oak === two) {
      lies++;                                                   //@ lie
      continue;                                                 //@ lie
    }
    for (let k = 0; k < 3; k++) {                               //@ join
      const claim = top(a + k * n);                             //@ join
      parent[top(b + ((k + beats) % 3) * n)] = claim;           //@ join
    }
  }
  return lies;                                                  //@ end
}
`,
        java: `
class Solution {
  static int[] parent;

  static int top(int x) {
    while (parent[x] != x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  }

  static int countLies(int n, int[][] reports) {
    parent = new int[3 * n];                                //@ begin
    for (int x = 0; x < 3 * n; x++) parent[x] = x;          //@ begin

    int lies = 0;
    for (int[] report : reports) {
      int a = report[0], b = report[1], beats = report[2];
      int oak = top(a);                                     //@ ask
      int one = top(b + (beats + 1) % 3 * n);               //@ ask
      int two = top(b + (beats + 2) % 3 * n);               //@ ask
      if (oak == one || oak == two) {
        lies++;                                             //@ lie
        continue;                                           //@ lie
      }
      for (int k = 0; k < 3; k++) {                         //@ join
        int claim = top(a + k * n);                         //@ join
        parent[top(b + (k + beats) % 3 * n)] = claim;       //@ join
      }
    }
    return lies;                                            //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

int top(vector<int>& parent, int x) {
  while (parent[x] != x) {
    parent[x] = parent[parent[x]];
    x = parent[x];
  }
  return x;
}

int countLies(int n, const vector<vector<int>>& reports) {
  vector<int> parent(3 * n);                                //@ begin
  iota(parent.begin(), parent.end(), 0);                    //@ begin

  int lies = 0;
  for (const auto& report : reports) {
    int a = report[0], b = report[1], beats = report[2];
    int oak = top(parent, a);                               //@ ask
    int one = top(parent, b + (beats + 1) % 3 * n);         //@ ask
    int two = top(parent, b + (beats + 2) % 3 * n);         //@ ask
    if (oak == one || oak == two) {
      lies++;                                               //@ lie
      continue;                                             //@ lie
    }
    for (int k = 0; k < 3; k++) {                           //@ join
      int claim = top(parent, a + k * n);                   //@ join
      parent[top(parent, b + (k + beats) % 3 * n)] = claim;  //@ join
    }
  }
  return lies;                                              //@ end
}
`,
      },
    },
    {
      id: 'turn-the-wheel',
      name: 'Remember the place on the wheel of the group',
      time: 'O(n + q · log n)', space: 'O(n)',
      cost: 'Two climbs for each report. Every climb hangs all fans on its way directly below the top, so the next one takes a single step. On average that is log n at the very most, and close to 1 in practice.',
      idea: [
        'Each linked group gets a wheel with three places. Its top fan stands at place 0, fans whose club loses to that of the top stand at place 1, and fans whose club wins against it at place 2. Every fan only has to remember its own place, `shift`, a number from 0 to 2.',
        'If both fans of a report are on one wheel, compare: `b` has to stand 0 places behind `a` for “same club” and 1 place for “beats”. Anything else is a lie.',
        'If they are on two wheels, nothing speaks against the report. Turn the wheel of `b` so that the two fit, and lay it onto the wheel of `a`. Only the top of `b` has to note by how many places it was turned. The others add this up on their next climb.',
      ],
      right: 'The places on one wheel follow from the believed reports, and turning a whole wheel changes nothing between its fans. So two wheels can always be laid on each other in the one way the report asks for. Every fan stands `shift` places behind its parent, and adding up these numbers along the way to the top gives its place on the wheel. Shortening the way keeps this sum, so no answer changes by it.',
      use: 'When links carry a difference, here counted in threes. The same works for heights, for times, or for left and right.',
      views: { reports: { type: 'row', label: 'reports: > beats, = same club' }, wheels: { type: 'grid', look: 'table', label: 'one wheel in each line, seen from its top' } },
      *steps({ n, reports }) {
        const parent = range(0, n), shift = parent.map(() => 0), bad = []
        const climb = (x) => { let sum = 0; while (parent[x] !== x) { sum += shift[x]; x = parent[x] } return [x, sum % 3] }
        const draw = (at, say, i, tone, vars = {}) => {
          const tops = parent.filter((q, x) => q === x), rows = tops.map((t) => [0, 1, 2].map((k) => range(0, n).filter((x) => { const [p, s] = climb(x); return p === t && s === k }).join(' ')))
          const spot = (x) => { const [p, s] = climb(x); return [tops.indexOf(p), s] }
          return {
            at, say, vars: { lies: bad.length, ...vars },
            reports: { cells: reports.map(short), tone: { now: i >= 0 && i < reports.length ? [i] : [], kept: range(0, i).filter((k) => !bad.includes(k)), bad: bad.filter((k) => k !== i) } },
            wheels: { rows, top: ['0 same', '1 loses', '2 wins'], left: tops.map((t) => `top ${t}`), tone: Object.fromEntries(Object.entries(tone ?? {}).map(([name, xs]) => [name, xs.map(spot)])) },
          }
        }
        yield draw('begin', 'Every fan is the top of a wheel of its own. Place 1, for clubs that lose to that of the top, and place 2, for clubs that win, are empty.', -1)
        for (const [i, report] of reports.entries()) {
          const [a, b, beats] = report, [p, here] = climb(a), [q, there] = climb(b)
          for (const [x, root, place] of [[a, p, here], [b, q, there]]) if (x !== root) { parent[x] = root; shift[x] = place }
          if (p !== q) {
            const turn = (beats + here - there + 3) % 3, goal = (here + beats) % 3
            parent[q] = p
            shift[q] = turn
            yield draw(['climb', 'join'], `${told(report)}. ${i ? '' : 'Two wheels can always be fitted. '}${b} has to go to place ${goal}. ${turn ? `Turn its wheel on by ${turn}` : 'Its wheel need not be turned'} and lay it onto that of ${p}.`, i, { now: [b], pair: [a] }, { p, q })
            continue
          }
          const far = (there - here + 3) % 3
          if (far !== beats) {
            bad.push(i)
            yield draw(['climb', 'lie'], a === b ? `${told(report)}. But it stands 0 places behind itself, not 1. A lie.` : `${told(report)}? On their wheel ${b} stands ${far} ${far === 1 ? 'place' : 'places'} behind ${a}, and that means ${known(a, b, far)}. A lie.`, i, { bad: [a, b] }, { p, q })
          } else yield draw('climb', `${told(report)}. On their wheel ${b} stands ${far} ${far === 1 ? 'place' : 'places'} behind ${a}, just as it should.`, i, { good: [a, b] }, { p, q })
        }
        yield draw('end', `All reports are read. ${lies(bad.length)}.`, reports.length)
        return bad.length
      },
      code: {
        python: `
def count_lies(n, reports):
    parent = list(range(n))                            #@ begin
    shift = [0] * n                                    #@ begin

    def top(x):
        root, total = x, 0
        while parent[root] != root:
            total += shift[root]
            root = parent[root]
        while x != root:
            above, rest = parent[x], total - shift[x]
            parent[x], shift[x] = root, total % 3
            x, total = above, rest
        return root

    lies = 0
    for a, b, beats in reports:
        p, q = top(a), top(b)                          #@ climb
        if p != q:
            parent[q] = p                              #@ join
            shift[q] = (beats + shift[a] - shift[b]) % 3   #@ join
        elif (shift[b] - shift[a]) % 3 != beats:
            lies += 1                                  #@ lie
    return lies                                        #@ end
`,
        js: `
function countLies(n, reports) {
  const parent = Array.from({ length: n }, (_, x) => x);    //@ begin
  const shift = Array(n).fill(0);                           //@ begin

  function top(x) {
    let root = x, total = 0;
    while (parent[root] !== root) {
      total += shift[root];
      root = parent[root];
    }
    while (x !== root) {
      const above = parent[x], rest = total - shift[x];
      parent[x] = root;
      shift[x] = total % 3;
      x = above;
      total = rest;
    }
    return root;
  }

  let lies = 0;
  for (const [a, b, beats] of reports) {
    const p = top(a), q = top(b);                           //@ climb
    if (p !== q) {
      parent[q] = p;                                        //@ join
      shift[q] = (beats + shift[a] - shift[b] + 3) % 3;     //@ join
    } else if ((shift[b] - shift[a] + 3) % 3 !== beats) {
      lies++;                                               //@ lie
    }
  }
  return lies;                                              //@ end
}
`,
        java: `
class Solution {
  static int[] parent, shift;

  static int top(int x) {
    int root = x, total = 0;
    while (parent[root] != root) {
      total += shift[root];
      root = parent[root];
    }
    while (x != root) {
      int above = parent[x], rest = total - shift[x];
      parent[x] = root;
      shift[x] = total % 3;
      x = above;
      total = rest;
    }
    return root;
  }

  static int countLies(int n, int[][] reports) {
    parent = new int[n];                                  //@ begin
    shift = new int[n];                                   //@ begin
    for (int x = 0; x < n; x++) parent[x] = x;            //@ begin

    int lies = 0;
    for (int[] report : reports) {
      int a = report[0], b = report[1], beats = report[2];
      int p = top(a), q = top(b);                         //@ climb
      if (p != q) {
        parent[q] = p;                                    //@ join
        shift[q] = (beats + shift[a] - shift[b] + 3) % 3;  //@ join
      } else if ((shift[b] - shift[a] + 3) % 3 != beats) {
        lies++;                                           //@ lie
      }
    }
    return lies;                                          //@ end
  }
}
`,
        cpp: `
#include <numeric>
#include <vector>
using namespace std;

struct Wheels {
  vector<int> parent, shift;
  Wheels(int n) : parent(n), shift(n, 0) {                //@ begin
    iota(parent.begin(), parent.end(), 0);                //@ begin
  }
  int top(int x) {
    int root = x, total = 0;
    while (parent[root] != root) {
      total += shift[root];
      root = parent[root];
    }
    while (x != root) {
      int above = parent[x], rest = total - shift[x];
      parent[x] = root;
      shift[x] = total % 3;
      x = above;
      total = rest;
    }
    return root;
  }
};

int countLies(int n, const vector<vector<int>>& reports) {
  Wheels w(n);
  int lies = 0;
  for (const auto& report : reports) {
    int a = report[0], b = report[1], beats = report[2];
    int p = w.top(a), q = w.top(b);                       //@ climb
    if (p != q) {
      w.parent[q] = p;                                    //@ join
      w.shift[q] = (beats + w.shift[a] - w.shift[b] + 3) % 3;  //@ join
    } else if ((w.shift[b] - w.shift[a] + 3) % 3 != beats) {
      lies++;                                             //@ lie
    }
  }
  return lies;                                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Compares only reports on the same two',
      js: `
function countLies(n, reports) {
  const said = new Map();
  let lies = 0;
  for (const [a, b, beats] of reports) {
    if (a === b) { lies += beats; continue; }
    const key = Math.min(a, b) * n + Math.max(a, b), word = beats ? (a < b ? 1 : 2) : 0;
    if (!said.has(key)) said.set(key, word);
    else if (said.get(key) !== word) lies++;
  }
  return lies;
}
`,
    },
    {
      name: 'Counts the places without going round',
      js: `
function countLies(n, reports) {
  const parent = Array.from({ length: n }, (_, x) => x), shift = Array(n).fill(0);
  const climb = (x) => {
    let root = x, total = 0;
    while (parent[root] !== root) { total += shift[root]; root = parent[root]; }
    const all = total;
    while (x !== root) { const above = parent[x], rest = total - shift[x]; parent[x] = root; shift[x] = total; x = above; total = rest; }
    return [root, all];
  };
  let lies = 0;
  for (const [a, b, beats] of reports) {
    const [p, here] = climb(a), [q, there] = climb(b);
    if (p !== q) { parent[q] = p; shift[q] = beats + here - there; }
    else if (there - here !== beats) lies++;
  }
  return lies;
}
`,
    },
    {
      name: 'Joins the tops with the word of the report',
      js: `
function countLies(n, reports) {
  const parent = Array.from({ length: n }, (_, x) => x), shift = Array(n).fill(0);
  const climb = (x) => {
    let root = x, total = 0;
    while (parent[root] !== root) { total += shift[root]; root = parent[root]; }
    const all = total % 3;
    while (x !== root) { const above = parent[x], rest = total - shift[x]; parent[x] = root; shift[x] = total % 3; x = above; total = rest; }
    return [root, all];
  };
  let lies = 0;
  for (const [a, b, beats] of reports) {
    const [p, here] = climb(a), [q, there] = climb(b);
    if (p !== q) { parent[q] = p; shift[q] = beats; }
    else if ((there - here + 3) % 3 !== beats) lies++;
  }
  return lies;
}
`,
    },
    {
      name: 'Shortens the ways without adding them up',
      js: `
function countLies(n, reports) {
  const parent = Array.from({ length: n }, (_, x) => x), shift = Array(n).fill(0);
  const climb = (x) => {
    let root = x, total = 0;
    while (parent[root] !== root) { total += shift[root]; root = parent[root]; }
    while (x !== root) { const above = parent[x]; parent[x] = root; x = above; }
    return [root, total % 3];
  };
  let lies = 0;
  for (const [a, b, beats] of reports) {
    const [p, here] = climb(a), [q, there] = climb(b);
    if (p !== q) { parent[q] = p; shift[q] = (beats + here - there + 3) % 3; }
    else if ((there - here + 3) % 3 !== beats) lies++;
  }
  return lies;
}
`,
    },
    {
      name: 'Asks for only one of the two contradictions',
      js: `
function countLies(n, reports) {
  const parent = Array.from({ length: 3 * n }, (_, x) => x);
  const top = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  let lies = 0;
  for (const [a, b, beats] of reports) {
    const wrong = beats ? b : b + n;
    if (top(a) === top(wrong)) { lies++; continue; }
    for (let k = 0; k < 3; k++) parent[top(b + ((k + beats) % 3) * n)] = top(a + k * n);
  }
  return lies;
}
`,
    },
    {
      name: 'Skips reports about one fan',
      js: `
function countLies(n, reports) {
  const parent = Array.from({ length: 3 * n }, (_, x) => x);
  const top = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  let lies = 0;
  for (const [a, b, beats] of reports) {
    if (a === b) continue;
    const oak = top(a);
    if (oak === top(b + ((beats + 1) % 3) * n) || oak === top(b + ((beats + 2) % 3) * n)) { lies++; continue; }
    for (let k = 0; k < 3; k++) parent[top(b + ((k + beats) % 3) * n)] = top(a + k * n);
  }
  return lies;
}
`,
    },
    {
      name: 'Believes the lies too',
      js: `
function countLies(n, reports) {
  const parent = Array.from({ length: 3 * n }, (_, x) => x);
  const top = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  let lies = 0;
  for (const [a, b, beats] of reports) {
    const oak = top(a);
    if (oak === top(b + ((beats + 1) % 3) * n) || oak === top(b + ((beats + 2) % 3) * n)) lies++;
    for (let k = 0; k < 3; k++) parent[top(b + ((k + beats) % 3) * n)] = top(a + k * n);
  }
  return lies;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking only for the opposite report', text: 'Most lies contradict no single report but a whole chain of them. What follows from several reports has to be known as well.', wrong: 'Compares only reports on the same two', shows: { n: 3, reports: [[0, 1, 1], [1, 2, 1], [0, 2, 1]] } },
    { title: 'Forgetting that it is a ring', text: 'Three steps round the ring lead back to the same club. All sums of places count only as remainders when divided by 3, and a difference below 0 has to be brought back as well.', wrong: 'Counts the places without going round', shows: { n: 3, reports: [[0, 1, 1], [1, 2, 1], [2, 0, 1]] } },
    { title: 'Giving the top the word of the report', text: 'The report is about `a` and `b`, but it is the top of `b` that is hung below the top of `a`. So the places of both have to be taken into account: beats + shift of a − shift of b.', wrong: 'Joins the tops with the word of the report', shows: { n: 3, reports: [[0, 1, 1], [1, 2, 1], [0, 2, 1]] } },
    { title: 'Shortening a way, but not its sum', text: 'When a fan is hung directly below the top, its `shift` must become the sum of all numbers on the old way. Otherwise the first answer is right and every later one may be wrong.', wrong: 'Shortens the ways without adding them up', shows: { n: 3, reports: [[1, 2, 1], [0, 1, 1], [2, 0, 1], [2, 0, 1]] } },
    { title: 'Taking “beats” for “is another club”', text: 'A report can be wrong in two ways. If the club of `a` is said to beat that of `b`, the two might be in one club, or the club of `b` might beat that of `a`. Both have to be checked.', wrong: 'Asks for only one of the two contradictions', shows: { n: 2, reports: [[0, 1, 1], [1, 0, 1]] } },
  ],
  questions: [
    { q: 'Can I find out who belongs to which club?', a: 'No. If all fans move on by one club in the ring, every report stays true. So the reports only ever say how two fans stand to each other, and that is all this task needs.' },
    { q: 'What is weighted union-find?', a: 'Union-find in which each link to a parent carries a number, here how many places a fan stands behind its parent. Adding up the numbers on the way to the top compares any two members of a group in a few steps.' },
    { q: 'Does it work with two clubs, or with five?', a: 'With any ring of k clubs: count modulo k instead of 3. With two the numbers are only 0 and 1, and that is the test whether a network can be split into two camps.' },
    { q: 'Why is a believed report never taken back?', a: 'Because the task says so: whoever comes first is right. To find the largest set of reports that fit together is another and much harder task.' },
    { q: 'Do I need to hang the smaller group below the larger one?', a: 'It would be a little safer, but it needs a third list and a turn in the other direction when the two are swapped. Shortening the ways alone already gives log n steps on average.' },
  ],
  related: ['do-the-equations-fit-together', 'can-the-points-be-split-into-two-camps', 'count-connected-groups', 'largest-group-after-each-link'],
}
