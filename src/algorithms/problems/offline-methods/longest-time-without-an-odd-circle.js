const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
// The puppets stand in a ring, so that no line runs through a third one
const spots = (n) => range(0, n).map((i) => [1.6 * Math.sin((2 * Math.PI * i) / n), -0.7 * Math.cos((2 * Math.PI * i) / n)])
// Sides for the puppets of some duels: the lowest puppet of each piece is good, and the others follow from it
function sidesOf(n, there) {
  const side = Array(n).fill(-1)
  for (let begin = 0; begin < n; begin++) {
    if (side[begin] >= 0 || !there.some((d) => d.includes(begin))) continue
    side[begin] = 0
    const line = [begin]
    for (const x of line) for (const [a, b] of there) {
      const y = a === x ? b : b === x ? a : -1
      if (y >= 0 && side[y] < 0) { side[y] = 1 - side[x]; line.push(y) }
    }
  }
  return side
}
const allFit = (n, there) => { const side = sidesOf(n, there); return there.every(([a, b]) => side[a] !== side[b]) }
// The stage: a line for each duel of the stretch, and both sides in their colours
function stage(n, duels, evenings, { clash, fresh = [] } = {}) {
  const there = evenings.map((e) => duels[e]), side = sidesOf(n, there), at = (s) => range(0, n).filter((x) => side[x] === s)
  const bad = clash === undefined ? [] : duels[clash]
  return { nodes: range(0, n), pos: spots(n), edges: bad.length ? [...there, bad] : there, tone: { pair: at(0).filter((x) => !bad.includes(x)), kept: at(1).filter((x) => !bad.includes(x)), bad }, paths: { now: fresh.map((e) => duels[e]), bad: bad.length ? [bad] : [] } }
}
const evenings = (k) => (k === 1 ? 'one evening' : `${k} evenings`)
const spelled = ([a, b]) => `${a}-${b}`

// The quick way once more, with one slip in it: what people hand in who know the method and miss a detail
const slip = ({ circle = 'other === 0', top = '' }) => `
function longestFestival(n, duels) {
  const parent = Array.from({ length: n }, (_, i) => i), side = new Array(n).fill(0);
  const size = new Array(n).fill(1), log = [];
  const fits = (evening) => {
    let [a, b] = duels[evening], other = 1;
    for (; parent[a] !== a; a = parent[a]) other ^= side[a];
    for (; parent[b] !== b; b = parent[b]) other ^= side[b];
    ${top}
    if (a === b) return ${circle};
    if (size[a] > size[b]) [a, b] = [b, a];
    parent[a] = b;
    side[a] = other;
    size[b] += size[a];
    log.push(a);
    return true;
  };
  const takeBack = (mark) => {
    while (log.length > mark) {
      const a = log.pop();
      size[parent[a]] -= size[a];
      parent[a] = a;
    }
  };
  let best = 0;
  const halve = (first, last, low, high) => {
    if (first > last) return;
    const mid = (first + last) >> 1, before = log.length;
    for (let e = mid; e <= last && e < low; e++) fits(e);
    const shared = log.length;
    let stop = Math.max(low, mid);
    while (stop < high && fits(stop)) stop++;
    best = Math.max(best, stop - mid);
    takeBack(shared);
    halve(first, mid - 1, low, stop);
    takeBack(before);
    for (let e = Math.max(low, last + 1); e < stop; e++) fits(e);
    halve(mid + 1, last, stop, high);
    takeBack(before);
  };
  halve(0, duels.length - 1, 0, duels.length);
  return best;
}
`

export default {
  rank: 29026,
  title: 'Longest time without an odd circle',
  known: ['union-find with rollback', 'divide and conquer', 'bipartite graph'],
  also: ['longest bipartite subarray of edges', 'dsu with rollback and parity', 'sliding window over edges', 'offline dynamic bipartiteness', 'queue undo trick'],
  level: 'very hard',
  sections: ['graph-search', 'sliding-window'],
  parts: { 'offline-methods': 'many-questions-at-once' },
  tags: ['union-find', 'stack', 'divide and conquer', 'graph', 'offline queries'],
  topics: ['dsu', 'divide-conquer', 'graphs'],
  about: 'Every evening a puppet theatre shows a duel of good against evil. How many evenings in a row work if nobody may change sides?',

  task: [
    'A puppet theatre has `n` puppets, numbered from 0. Every evening it shows one duel, and the programme for the whole year is fixed: `duels[i] = [a, b]` are the two puppets of evening `i`. The same two may meet again.',
    'The theatre wants to film some evenings in a row for a series. In it each puppet is either good or evil, and it stays so from the first to the last evening of the series. In each duel a good puppet has to meet an evil one.',
    'You choose the evenings, and then who is good and who is evil. Return the largest number of evenings the series can have.',
  ],
  call: {
    name: 'longestFestival',
    takes: {
      n: { type: 'int', label: 'Puppets', min: 2, max: 50000, most: 8 },
      duels: { type: 'int[][]', label: 'Duels, evening by evening', min: 0, max: 49999, least: 1, upTo: 50000, most: 9 },
    },
    gives: 'int',
    valid({ n, duels }) {
      if (duels.some((d) => d.length !== 2)) return 'Duels: each evening needs two puppets, such as [0, 3].'
      const far = duels.flat().find((x) => x >= n)
      if (far !== undefined) return `Duels: there is no puppet ${far}. With ${n} puppets the last one is ${n - 1}.`
      const same = duels.find(([a, b]) => a === b)
      if (same) return `Duels: in [${same.join(', ')}] a puppet would fight itself.`
    },
  },
  examples: [
    { in: { n: 6, duels: [[3, 1], [1, 2], [4, 2], [1, 5], [1, 4], [2, 0], [5, 2], [4, 5]] }, out: 5, why: 'The five evenings from 2 to 6 work: 0, 4 and 5 are good, and 1 and 2 are evil. On evening 7 two good ones would meet, 4 and 5. Evening 1 cannot go along either, because there 1 fights 2.' },
    { in: { n: 3, duels: [[0, 1], [2, 1], [1, 0]] }, out: 3, why: 'Puppet 1 is evil, 0 and 2 are good. All three evenings work.' },
  ],
  limits: [
    { is: '1 to 50,000 evenings', so: 'Beginning anew for each first evening means more than 600 million duels to look at, and each of them needs a walk to the top of two groups.' },
    { is: '2 to 50,000 puppets', so: 'Trying good and evil for each puppet is out of the question. But one puppet decides for all it is connected with.' },
  ],
  hints: [
    'Take one fixed first evening. Keep groups of puppets that depend on each other, and for each puppet whether it is on the side of the top of its group or on the other one. When does a new duel not fit?',
    'If the first evening moves on by one, the series never has to stop earlier than before. So the stops only go up. What do you know about all earlier and all later beginnings once you have the stop for the middle one?',
    'Groups can take back their latest join, but not their oldest. So arrange the work in such a way that the duels which many beginnings share go in first and come out last.',
  ],
  asks: {
    views: { evenings: { type: 'row', label: 'duels, evening 0, 1, 2 …' }, stage: { type: 'graph', label: 'good in blue, evil in violet' } },
    *steps({ n, duels }) {
      const cells = duels.map(spelled)
      const draw = (say, from, to, clash) => ({ say, evenings: { cells, tone: { now: range(from, to), ...(clash === undefined ? {} : { bad: [clash] }) } }, stage: stage(n, duels, range(from, to), { clash }) })
      const stopOf = (first) => { let e = first; while (e < duels.length) { if (!allFit(n, duels.slice(first, e + 1))) break; e++ } return e }
      const best = range(0, duels.length).reduce((top, f) => (stopOf(f) - f > stopOf(top) - top ? f : top), 0), stop = stopOf(0)
      yield draw('Each evening two puppets meet. Nobody is good or evil yet.', 0, 0)
      yield draw(`Begin with evening 0. Let ${Math.min(...duels[0])} be good, then ${Math.max(...duels[0])} has to be evil.`, 0, 1)
      if (stop > 1) yield draw(`Up to evening ${stop - 1} that works. A line joins two who fight, and its ends have different colours.`, 0, stop)
      if (stop < duels.length) yield draw(`On evening ${stop} puppets ${duels[stop].join(' and ')} meet, and they are on the same side. So the series ends before it.`, 0, stop, stop)
      if (best) yield draw(`Begin with evening ${best} instead. Everybody gets a new side, and ${evenings(stopOf(best) - best)} work.`, best, stopOf(best))
      yield draw(`No other beginning gives more. The answer is ${stopOf(best) - best}.`, best, stopOf(best))
    },
  },
  hidden: [
    { name: 'One evening', in: { n: 2, duels: [[1, 0]] }, breaks: 'Returning the distance from the first to the last evening. A series of one evening has the length 1, not 0.' },
    { name: 'Three in a ring', in: { n: 3, duels: [[1, 2], [2, 0], [0, 1]] }, breaks: 'Reading the side of a puppet that stands at the top of its group. After taking back it may still hold a number from before, and then even three in a ring seem to fit.', catches: ['Keeps the side after taking back'] },
    { name: 'Four in a ring', in: { n: 4, duels: [[2, 0], [0, 3], [3, 1], [1, 2]] }, breaks: 'Stopping at every circle. In a ring of four good and evil alternate, and all four evenings work.', catches: ['Ends the series at every circle'] },
    { name: 'The same two again and again', in: { n: 2, duels: [[0, 1], [1, 0], [0, 1]] }, breaks: 'Calling it a clash when two meet who are already connected. They are on different sides, so they may fight as often as they like.', catches: ['Ends the series at every circle'] },
    { name: 'Two strangers on the same side', in: { n: 4, duels: [[0, 1], [2, 3], [2, 0]] }, breaks: 'Giving each puppet its side once and for all. When two groups meet, one of them may have to change all its sides.', catches: ['Never turns a group over'] },
    { name: 'Five in a ring', in: { n: 5, duels: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0]] }, breaks: 'Looking only for three puppets who all fight each other. A ring of five does not work either.', catches: ['Knows only rings of three'] },
    { name: 'Seven in a ring, out of order', in: { n: 7, duels: [[0, 1], [2, 3], [4, 5], [1, 2], [3, 4], [6, 0], [5, 6]] }, breaks: 'Testing only whether two puppets have fought the same third one. The last evening closes a ring of seven, and nobody close by shows that.', catches: ['Knows only rings of three'] },
    { name: 'A good part inside the failed one', in: { n: 4, duels: [[0, 1], [1, 2], [2, 0], [2, 3]] }, breaks: 'Going on from the evening of the clash. It is enough to give up evening 0, and the three after it work.', catches: ['Goes on from the clash'] },
    { name: 'The oldest join has to go', in: { n: 3, duels: [[0, 1], [0, 2], [2, 1], [0, 1], [0, 2]] }, breaks: 'Undoing the latest join when the first evening leaves. Any three evenings in a row are an odd ring here, so two is the most.', catches: ['Takes back the latest join'] },
    { name: 'Largest size, all in one ring', size: 50000, make: (r, n) => ({ n, duels: range(0, n).map((i) => [i, (i + 1) % n]) }), want: ({ duels }) => duels.length, breaks: 'Stopping at the circle that the last evening closes. And groups joined without a look at their size turn into one chain of 50,000 here.', catches: ['Ends the series at every circle'] },
    { name: 'Largest size, an odd ring all year', size: 50000, make: (r, n) => { const k = 2 * Math.floor(n / 5) + 1, order = r.shuffle(range(0, k)); return { n, duels: range(0, n).map((i) => { const e = order[i % k]; return [e, (e + 1) % k] }) } }, want: () => 20000, breaks: 'Beginning anew for each first evening. Every beginning gets 20,000 evenings far, and there are 30,000 of them.', catches: ['begin-anew'] },
    { name: 'Largest size, by chance', size: 50000, make: 'random', breaks: 'Beginning anew for each first evening. Two random puppets hardly ever close an odd ring early, so each series goes on for about half a year.', catches: ['begin-anew'] },
  ],
  random(r, size) {
    const n = size ?? r.int(2, 7), count = size ?? r.int(1, 9)
    return { n, duels: r.list(count, () => { const a = r.int(0, n - 1); return [a, (a + r.int(1, n - 1)) % n] }) }
  },
  worst(size) {
    const n = Math.max(3, size), k = Math.max(1, n >> 2)
    return { n, duels: range(0, n).map((t) => { const at = 3 * (t % k), e = Math.floor(t / k) % 3; return [at + e, at + ((e + 1) % 3)] }) }
  },

  approaches: [
    {
      id: 'begin-anew',
      name: 'Begin anew for each first evening',
      time: 'O(m · (n + m log n))', space: 'O(n)', growth: false,
      cost: 'There are m first evenings. For each one the n puppets begin without a group, and then up to m duels follow, each with two walks to the top of a group of at most log n steps.',
      idea: [
        'Fix the first evening. Then put in one duel after the other. Puppets that are connected by duels form a group, and in `side` each one notes whether it is on the same side as the puppet above it (0) or on the other (1).',
        'Walk from both puppets to the top of their group and count the changes of side. Different groups can always be joined, because one of them may be turned over. In the same group the duel fits only if the two are on different sides.',
        'At the first duel that does not fit the series is over. Note its length, and begin anew with the next evening.',
      ],
      right: 'Within a group all sides follow from a single one, since each duel forces the other puppet to the opposite side. So two puppets of a group on the same side can never fight. Puppets of two groups are free of each other, and turning one group over makes the duel possible. Each beginning is tried and goes as far as it can, so the longest series is among them.',
      use: 'When a clash comes early wherever you begin. Then each series is short, and this needs little more than one walk.',
      views: { evenings: { type: 'row', label: 'duels, evening 0, 1, 2 …' }, stage: { type: 'graph', label: 'good in blue, evil in violet' } },
      *steps({ n, duels }) {
        const cells = duels.map(spelled), m = duels.length
        let best = 0
        for (let first = 0; first + best < m; first++) {
          let stop = first
          while (stop < m && allFit(n, duels.slice(first, stop + 1))) stop++
          const length = stop - first, more = length > best
          best = Math.max(best, length)
          yield { at: ['anew', 'fits', ...(stop < m ? ['clash'] : []), ...(more ? ['best'] : [])], say: `From evening ${first} on, ${evenings(length)} ${length === 1 ? 'works' : 'work'}${stop < m ? `. Then ${duels[stop].join(' and ')} should fight, and they are on the same side.` : ', up to the last one.'}`, vars: { first, stop, best }, evenings: { cells, tone: { now: range(first, stop), ...(stop < m ? { bad: [stop] } : {}), gone: range(0, first) } }, stage: stage(n, duels, range(first, stop), { clash: stop < m ? stop : undefined }) }
        }
        yield { at: 'end', say: `The evenings that are left are not more than ${best}. So ${best} is the answer.`, vars: { best }, evenings: { cells }, stage: stage(n, duels, []) }
        return best
      },
      code: {
        python: `
def longest_festival(n, duels):
    best = 0
    for first in range(len(duels)):
        if first + best >= len(duels):
            break
        parent, side, size = list(range(n)), [0] * n, [1] * n     #@ anew
        stop = first                                              #@ anew
        while stop < len(duels):                                  #@ fits
            a, b = duels[stop]                                    #@ fits
            other = 1                                             #@ fits
            while parent[a] != a:                                 #@ fits
                other ^= side[a]
                a = parent[a]
            while parent[b] != b:                                 #@ fits
                other ^= side[b]
                b = parent[b]
            if a == b and other == 1:                             #@ clash
                break                                             #@ clash
            if a != b:
                if size[a] > size[b]:
                    a, b = b, a
                parent[a], side[a] = b, other
                size[b] += size[a]
            stop += 1
        best = max(best, stop - first)                            #@ best
    return best                                                   #@ end
`,
        js: `
function longestFestival(n, duels) {
  let best = 0;
  for (let first = 0; first + best < duels.length; first++) {
    const parent = Array.from({ length: n }, (_, i) => i);        //@ anew
    const side = new Array(n).fill(0), size = new Array(n).fill(1);  //@ anew
    let stop = first;                                             //@ anew
    for (; stop < duels.length; stop++) {                         //@ fits
      let [a, b] = duels[stop], other = 1;                        //@ fits
      for (; parent[a] !== a; a = parent[a]) other ^= side[a];    //@ fits
      for (; parent[b] !== b; b = parent[b]) other ^= side[b];    //@ fits
      if (a === b) {
        if (other === 1) break;                                   //@ clash
        continue;
      }
      if (size[a] > size[b]) [a, b] = [b, a];
      parent[a] = b;
      side[a] = other;
      size[b] += size[a];
    }
    best = Math.max(best, stop - first);                          //@ best
  }
  return best;                                                    //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int longestFestival(int n, int[][] duels) {
    int best = 0;
    int[] parent = new int[n], side = new int[n], size = new int[n];
    for (int first = 0; first + best < duels.length; first++) {
      for (int i = 0; i < n; i++) parent[i] = i;                  //@ anew
      Arrays.fill(size, 1);                                       //@ anew
      int stop = first;                                           //@ anew
      for (; stop < duels.length; stop++) {                       //@ fits
        int a = duels[stop][0], b = duels[stop][1], other = 1;    //@ fits
        for (; parent[a] != a; a = parent[a]) other ^= side[a];   //@ fits
        for (; parent[b] != b; b = parent[b]) other ^= side[b];   //@ fits
        if (a == b) {
          if (other == 1) break;                                  //@ clash
          continue;
        }
        int small = size[a] > size[b] ? b : a, large = a + b - small;
        parent[small] = large;
        side[small] = other;
        size[large] += size[small];
      }
      best = Math.max(best, stop - first);                        //@ best
    }
    return best;                                                  //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

int longestFestival(int n, const vector<vector<int>>& duels) {
  const int m = duels.size();
  int best = 0;
  vector<int> parent(n), side(n), size(n);
  for (int first = 0; first + best < m; first++) {
    iota(parent.begin(), parent.end(), 0);                        //@ anew
    size.assign(n, 1);                                            //@ anew
    int stop = first;                                             //@ anew
    for (; stop < m; stop++) {                                    //@ fits
      int a = duels[stop][0], b = duels[stop][1], other = 1;      //@ fits
      for (; parent[a] != a; a = parent[a]) other ^= side[a];     //@ fits
      for (; parent[b] != b; b = parent[b]) other ^= side[b];     //@ fits
      if (a == b) {
        if (other == 1) break;                                    //@ clash
        continue;
      }
      if (size[a] > size[b]) swap(a, b);
      parent[a] = b;
      side[a] = other;
      size[b] += size[a];
    }
    best = max(best, stop - first);                               //@ best
  }
  return best;                                                    //@ end
}
`,
      },
    },
    {
      id: 'halve-the-beginnings',
      name: 'Halve the beginnings and take joins back',
      time: 'O(m log m log n)', space: 'O(n + log m)', growth: false,
      cost: 'The beginnings are halved about 16 times. In each of these rounds every duel goes in and comes out a few times at most, and each time costs two walks of at most log n steps to the top of a group.',
      idea: [
        'Call the first evening that does not fit the stop of a beginning. Who begins later never has to stop earlier, because fewer duels can only clash less. So the stops go up from left to right.',
        'Work out the stop of the middle beginning. All earlier ones stop there or before, all later ones there or after. Both halves are the same task again, with fewer beginnings and fewer evenings to try.',
        'Duels that lie behind all beginnings of a half and before all its possible stops belong to every one of its series. Put them in once, before the half begins, and leave them in until it is done.',
        'Everything else goes on top and is taken back at the end. For that the groups write down each join, and the smaller group always goes below the larger one. Ways to the top are never shortened, since that could not be undone.',
      ],
      right: 'For each call this stays true: the stops of `first` to `last` lie between `low` and `high`, and the duels from `last + 1` to `low - 1` are in. The series of the middle begins at `mid`, so the duels from `mid` up to `low` are missing, and then it goes on until one does not fit. For the earlier half the duels from `mid` to `low - 1` are in, for the later half those from `last + 1` to `stop - 1`, exactly what each of them asks for. Every beginning is the middle of one call, so each gets its true stop.',
      use: 'Whenever a stretch is good or bad as a whole, shorter ones are never worse, and the structure for the test can take back only its latest step.',
      views: { evenings: { type: 'row', label: 'duels, evening 0, 1, 2 …' }, stops: { type: 'row', label: 'where a series stops that begins here' }, stage: { type: 'graph', label: 'the duels that are in' } },
      *steps({ n, duels }) {
        const m = duels.length, stops = duels.map(() => null)
        let best = 0, inside = []
        const draw = (tone = {}, known = {}, more = {}) => ({ evenings: { cells: duels.map(spelled), tone }, stops: { cells: [...stops], tone: known }, stage: stage(n, duels, [...inside].sort((a, b) => a - b), more) })
        const span = (a, b) => (a === b ? `evening ${a}` : `evenings ${a} to ${b}`)
        const fits = (e) => allFit(n, [...inside, e].map((x) => duels[x]))
        yield { at: 'begin', say: `Any of the ${m} evenings may be the first. No duel is in yet.`, vars: { best }, ...draw() }
        function* halve(first, last, low, high) {
          if (first > last) return
          const mid = (first + last) >> 1, before = [...inside]
          for (let e = mid; e <= last && e < low; e++) inside.push(e)
          const shared = [...inside]
          let stop = Math.max(low, mid)
          while (stop < high && fits(stop)) inside.push(stop++)
          const clash = stop < high, more = stop - mid > best, fresh = inside.filter((e) => !before.includes(e))
          stops[mid] = stop
          best = Math.max(best, stop - mid)
          const why = clash ? `evening ${stop} does not fit` : stop === m ? 'there are no more evenings' : `a later beginning stops at ${stop} already`
          yield { at: ['middle', ...(mid < low ? ['put'] : []), 'grow', ...(clash ? ['clash'] : []), ...(more ? ['best'] : [])], say: `${first === last ? `Begin with evening ${mid}` : `Of the beginnings ${first} to ${last} take the middle, ${mid}`}. It stops at ${stop}, because ${why}: ${evenings(stop - mid)}.`, vars: { first, last, low, high, mid, stop, best }, ...draw({ now: fresh, kept: before, ...(clash ? { bad: [stop] } : {}) }, { good: [mid] }, { clash: clash ? stop : undefined, fresh }) }
          if (first < mid) {
            inside = [...shared]
            yield { at: ['back', 'early'], say: `The ${first + 1 === mid ? `beginning ${first} stops` : `beginnings ${first} to ${mid - 1} stop`} at ${stop} or before.${shared.length ? ` Leave ${span(Math.min(...shared), Math.max(...shared))} in, ${shared.length === 1 ? 'it is' : 'they are'} needed in any case.` : ' Take everything back that the middle has put in.'}`, vars: { first, last, low, high, mid, stop, best }, ...draw({ kept: shared }, { pair: range(first, mid) }) }
            yield* halve(first, mid - 1, low, stop)
          }
          if (mid < last) {
            const add = range(Math.max(low, last + 1), stop)
            inside = [...before, ...add]
            yield { at: ['back', ...(add.length ? ['share'] : []), 'late'], say: `The ${mid + 1 === last ? `beginning ${last} stops` : `beginnings ${mid + 1} to ${last} stop`} at ${stop} or later.${add.length ? ` ${add.length === 1 ? 'Evening' : 'Evenings'} ${add.length === 1 ? add[0] : `${add[0]} to ${add.at(-1)}`} ${add.length === 1 ? 'is' : 'are'} needed in any case: put ${add.length === 1 ? 'it' : 'them'} in now.` : ' No further duel is needed in any case.'}`, vars: { first, last, low, high, mid, stop, best }, ...draw({ now: add, kept: before }, { pair: range(mid + 1, last + 1) }, { fresh: add }) }
            yield* halve(mid + 1, last, stop, high)
          }
          inside = before
        }
        yield* halve(0, m - 1, 0, m)
        yield { at: 'end', say: `Every beginning has its stop, and they go up from left to right. The longest series has ${evenings(best)}.`, vars: { best }, ...draw({}, { good: range(0, m).filter((e) => stops[e] - e === best) }) }
        return best
      },
      code: {
        python: `
def longest_festival(n, duels):
    parent, side, size, log = list(range(n)), [0] * n, [1] * n, []    #@ begin
    best = 0                                                          #@ begin

    def fits(evening):
        a, b = duels[evening]
        other = 1
        while parent[a] != a:
            other ^= side[a]
            a = parent[a]
        while parent[b] != b:
            other ^= side[b]
            b = parent[b]
        if a == b:
            return other == 0                                         #@ clash
        if size[a] > size[b]:
            a, b = b, a
        parent[a], side[a] = b, other
        size[b] += size[a]
        log.append(a)
        return True

    def take_back(mark):
        while len(log) > mark:                                        #@ back
            a = log.pop()                                             #@ back
            size[parent[a]] -= size[a]                                #@ back
            parent[a] = a                                             #@ back

    def halve(first, last, low, high):
        nonlocal best
        if first > last:
            return
        mid, before = (first + last) // 2, len(log)                   #@ middle
        for evening in range(mid, min(last + 1, low)):
            fits(evening)                                             #@ put
        shared = len(log)
        stop = max(low, mid)                                          #@ grow
        while stop < high and fits(stop):                             #@ grow
            stop += 1                                                 #@ grow
        best = max(best, stop - mid)                                  #@ best
        take_back(shared)
        halve(first, mid - 1, low, stop)                              #@ early
        take_back(before)
        for evening in range(max(low, last + 1), stop):
            fits(evening)                                             #@ share
        halve(mid + 1, last, stop, high)                              #@ late
        take_back(before)

    halve(0, len(duels) - 1, 0, len(duels))
    return best                                                       #@ end
`,
        js: `
function longestFestival(n, duels) {
  const parent = Array.from({ length: n }, (_, i) => i);              //@ begin
  const side = new Array(n).fill(0), size = new Array(n).fill(1);     //@ begin
  const log = [];                                                     //@ begin
  let best = 0;                                                       //@ begin

  const fits = (evening) => {
    let [a, b] = duels[evening], other = 1;
    for (; parent[a] !== a; a = parent[a]) other ^= side[a];
    for (; parent[b] !== b; b = parent[b]) other ^= side[b];
    if (a === b) return other === 0;                                  //@ clash
    if (size[a] > size[b]) [a, b] = [b, a];
    parent[a] = b;
    side[a] = other;
    size[b] += size[a];
    log.push(a);
    return true;
  };
  const takeBack = (mark) => {
    while (log.length > mark) {                                       //@ back
      const a = log.pop();                                            //@ back
      size[parent[a]] -= size[a];                                     //@ back
      parent[a] = a;                                                  //@ back
    }
  };
  const halve = (first, last, low, high) => {
    if (first > last) return;
    const mid = (first + last) >> 1, before = log.length;             //@ middle
    for (let e = mid; e <= last && e < low; e++) fits(e);             //@ put
    const shared = log.length;
    let stop = Math.max(low, mid);                                    //@ grow
    while (stop < high && fits(stop)) stop++;                         //@ grow
    best = Math.max(best, stop - mid);                                //@ best
    takeBack(shared);
    halve(first, mid - 1, low, stop);                                 //@ early
    takeBack(before);
    for (let e = Math.max(low, last + 1); e < stop; e++) fits(e);     //@ share
    halve(mid + 1, last, stop, high);                                 //@ late
    takeBack(before);
  };
  halve(0, duels.length - 1, 0, duels.length);
  return best;                                                        //@ end
}
`,
        java: `
import java.util.Arrays;

class Solution {
  static int[][] duels;
  static int[] parent, side, size, log;
  static int joins, best;

  static int longestFestival(int n, int[][] programme) {
    duels = programme;
    parent = new int[n];                                              //@ begin
    for (int i = 0; i < n; i++) parent[i] = i;                        //@ begin
    side = new int[n];                                                //@ begin
    size = new int[n];                                                //@ begin
    Arrays.fill(size, 1);                                             //@ begin
    log = new int[n];                                                 //@ begin
    joins = best = 0;                                                 //@ begin
    halve(0, duels.length - 1, 0, duels.length);
    return best;                                                      //@ end
  }

  static boolean fits(int evening) {
    int a = duels[evening][0], b = duels[evening][1], other = 1;
    for (; parent[a] != a; a = parent[a]) other ^= side[a];
    for (; parent[b] != b; b = parent[b]) other ^= side[b];
    if (a == b) return other == 0;                                    //@ clash
    int small = size[a] > size[b] ? b : a, large = a + b - small;
    parent[small] = large;
    side[small] = other;
    size[large] += size[small];
    log[joins++] = small;
    return true;
  }

  static void takeBack(int mark) {
    while (joins > mark) {                                            //@ back
      int a = log[--joins];                                           //@ back
      size[parent[a]] -= size[a];                                     //@ back
      parent[a] = a;                                                  //@ back
    }
  }

  static void halve(int first, int last, int low, int high) {
    if (first > last) return;
    int mid = (first + last) / 2, before = joins;                     //@ middle
    for (int e = mid; e <= last && e < low; e++) fits(e);             //@ put
    int shared = joins;
    int stop = Math.max(low, mid);                                    //@ grow
    while (stop < high && fits(stop)) stop++;                         //@ grow
    best = Math.max(best, stop - mid);                                //@ best
    takeBack(shared);
    halve(first, mid - 1, low, stop);                                 //@ early
    takeBack(before);
    for (int e = Math.max(low, last + 1); e < stop; e++) fits(e);     //@ share
    halve(mid + 1, last, stop, high);                                 //@ late
    takeBack(before);
  }
}
`,
        cpp: `
#include <algorithm>
#include <numeric>
#include <utility>
#include <vector>
using namespace std;

struct Theatre {
  const vector<vector<int>>& duels;
  vector<int> parent, side, size, log;
  int best = 0;

  bool fits(int evening) {
    int a = duels[evening][0], b = duels[evening][1], other = 1;
    for (; parent[a] != a; a = parent[a]) other ^= side[a];
    for (; parent[b] != b; b = parent[b]) other ^= side[b];
    if (a == b) return other == 0;                                    //@ clash
    if (size[a] > size[b]) swap(a, b);
    parent[a] = b;
    side[a] = other;
    size[b] += size[a];
    log.push_back(a);
    return true;
  }
  void takeBack(size_t mark) {
    while (log.size() > mark) {                                       //@ back
      int a = log.back();                                             //@ back
      log.pop_back();                                                 //@ back
      size[parent[a]] -= size[a];                                     //@ back
      parent[a] = a;                                                  //@ back
    }
  }
  void halve(int first, int last, int low, int high) {
    if (first > last) return;
    int mid = (first + last) / 2;                                     //@ middle
    size_t before = log.size();                                       //@ middle
    for (int e = mid; e <= last && e < low; e++) fits(e);             //@ put
    size_t shared = log.size();
    int stop = max(low, mid);                                         //@ grow
    while (stop < high && fits(stop)) stop++;                         //@ grow
    best = max(best, stop - mid);                                     //@ best
    takeBack(shared);
    halve(first, mid - 1, low, stop);                                 //@ early
    takeBack(before);
    for (int e = max(low, last + 1); e < stop; e++) fits(e);          //@ share
    halve(mid + 1, last, stop, high);                                 //@ late
    takeBack(before);
  }
};

int longestFestival(int n, const vector<vector<int>>& duels) {
  const int m = duels.size();
  Theatre t{duels, vector<int>(n), vector<int>(n), vector<int>(n, 1), {}};  //@ begin
  iota(t.parent.begin(), t.parent.end(), 0);                          //@ begin
  t.halve(0, m - 1, 0, m);
  return t.best;                                                      //@ end
}
`,
      },
    },
  ],

  wrong: [
    { name: 'Ends the series at every circle', js: slip({ circle: 'false' }) },
    {
      name: 'Goes on from the clash',
      js: `
function longestFestival(n, duels) {
  let parent, side, first = 0, best = 0;
  const anew = () => { parent = Array.from({ length: n }, (_, i) => i); side = new Array(n).fill(0); };
  const top = (x) => { let s = 0; for (; parent[x] !== x; x = parent[x]) s ^= side[x]; return [x, s]; };
  anew();
  for (let e = 0; e < duels.length; e++) {
    let [a, s] = top(duels[e][0]), [b, t] = top(duels[e][1]);
    if (a === b && s === t) {
      anew();
      first = e;
      [a, b] = duels[e];
      s = t = 0;
    }
    if (a !== b) { parent[a] = b; side[a] = s ^ t ^ 1; }
    best = Math.max(best, e - first + 1);
  }
  return best;
}
`,
    },
    {
      name: 'Never turns a group over',
      js: `
function longestFestival(n, duels) {
  let best = 0;
  for (let first = 0; first + best < duels.length; first++) {
    const side = new Map();
    let stop = first;
    for (; stop < duels.length; stop++) {
      const [a, b] = duels[stop];
      if (!side.has(a)) side.set(a, side.has(b) ? 1 - side.get(b) : 0);
      if (!side.has(b)) side.set(b, 1 - side.get(a));
      if (side.get(a) === side.get(b)) break;
    }
    best = Math.max(best, stop - first);
  }
  return best;
}
`,
    },
    {
      name: 'Knows only rings of three',
      js: `
function longestFestival(n, duels) {
  let best = 0;
  for (let first = 0; first + best < duels.length; first++) {
    const fought = Array.from({ length: n }, () => new Set());
    let stop = first;
    for (; stop < duels.length; stop++) {
      const [a, b] = duels[stop];
      if ([...fought[a]].some((x) => fought[b].has(x))) break;
      fought[a].add(b);
      fought[b].add(a);
    }
    best = Math.max(best, stop - first);
  }
  return best;
}
`,
    },
    {
      name: 'Takes back the latest join',
      js: `
function longestFestival(n, duels) {
  const parent = Array.from({ length: n }, (_, i) => i), side = new Array(n).fill(0), log = [];
  const top = (x) => { let s = 0; for (; parent[x] !== x; x = parent[x]) s ^= side[x]; return [x, s]; };
  let first = 0, best = 0;
  for (let e = 0; e < duels.length; e++) {
    let [a, s] = top(duels[e][0]), [b, t] = top(duels[e][1]);
    while (a === b && s === t) {
      const gone = log.pop();
      if (gone >= 0) parent[gone] = gone;
      first++;
      [a, s] = top(duels[e][0]);
      [b, t] = top(duels[e][1]);
    }
    if (a !== b) { parent[a] = b; side[a] = s ^ t ^ 1; log.push(a); } else log.push(-1);
    best = Math.max(best, e - first + 1);
  }
  return best;
}
`,
    },
    { name: 'Keeps the side after taking back', js: slip({ top: 'other ^= side[a] ^ side[b];' }) },
  ],
  mistakes: [
    { title: 'Every circle is a clash', text: 'In a ring with an even number of puppets good and evil alternate all the way round. Only an odd ring is a clash. So do not ask whether two are connected, ask whether they are on the same side.', wrong: 'Ends the series at every circle', shows: { n: 4, duels: [[3, 0], [0, 2], [2, 1], [1, 3], [3, 2]] } },
    { title: 'Sides for good at the first look', text: 'When two groups meet, both have chosen their sides without knowing of each other. Then a whole group may have to be turned over. With a side noted only in relation to the puppet above, one number turns all of them.', wrong: 'Never turns a group over', shows: { n: 5, duels: [[3, 1], [4, 0], [3, 4]] } },
    { title: 'A window that gives up its oldest duel', text: 'The stops go up, so two pointers look perfect. But a group can only undo its latest join. Undo that one instead of the oldest, and the groups belong to other evenings than the window.', wrong: 'Takes back the latest join', shows: { n: 3, duels: [[2, 1], [2, 0], [0, 1], [2, 1], [2, 0]] } },
    { title: 'Shortening the ways to the top', text: 'Groups usually hang each puppet directly below the top after a walk. Each such change would have to be written down and undone as well. Put the smaller group below the larger one instead, then no way is longer than log n.' },
  ],
  questions: [
    { q: 'What is union-find with rollback?', a: 'Groups that write down every join. To go back in time, take the joins back in the opposite order, latest first. It must not shorten ways, so it relies on putting the smaller group below the larger one.' },
    { q: 'Can two pointers be saved?', a: 'Yes. Keep the joins on a stack and mark them as old or new. When an old one has to go and a new one lies on top, lift some off and put them back in another order, old ones on top. Done cleverly each join is moved only about log m times, and the result is as quick as the halving here.' },
    { q: 'Is there a way without taking back?', a: 'Keep a forest in which each duel is worth its evening, and always drop the oldest duel of a circle. Then the window moves in one walk. But it needs trees that can be cut and linked, which is a lot more code.' },
    { q: 'Why does the order of both halves not matter?', a: 'Each half gets exactly the duels it needs from the call above and leaves the groups as it found them. So the earlier half could come after the later one. Only its own additions have to be taken back in between.' },
  ],
  related: ['can-the-points-be-split-into-two-camps', 'groups-with-an-undo-key', 'links-that-come-and-go', 'queue-from-two-stacks'],
}
