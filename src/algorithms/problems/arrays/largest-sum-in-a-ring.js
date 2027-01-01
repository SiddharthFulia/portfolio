const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const add = (list) => list.reduce((sum, x) => sum + x, 0)
// The list as a circle of nodes, place 0 on top, onwards clockwise
const ringOf = (points) => {
  const n = points.length
  return {
    nodes: points,
    edges: n < 2 ? [] : range(0, n).map((i) => [i, (i + 1) % n]),
    pos: range(0, n).map((i) => { const a = (2 * Math.PI * i) / n - Math.PI / 2; return [1.5 * Math.cos(a), Math.sin(a)] }),
  }
}
const walk = (n, first, count) => range(0, count).map((k) => (first + k) % n)
const links = (places) => places.slice(1).map((b, k) => [places[k], b])

export default {
  rank: 183,
  title: 'Largest sum of a stretch in a ring',
  also: ['maximum circular subarray', 'maximum sum circular subarray', 'circular kadane'],
  level: 'medium',
  sections: ['dp-sequences'],
  tags: ['dynamic programming', 'prefix sums'],
  topics: ['arrays'],
  about: 'The list is closed to a ring. Find the largest sum of neighbours, where a stretch may run over the seam.',

  task: [
    'A round path leads through a park and past several stations. Each station gives points or takes some away. You may join the path at any station, walk on in the direction of the numbers and leave again at any station, at the latest after one full round. After the last station comes station 0 again.',
    'You get the points as a list `points`. Return the largest total you can collect. You have to visit at least one station, and none counts twice.',
  ],
  call: {
    name: 'bestRound',
    takes: { points: { type: 'int[]', label: 'Points per station', min: -10000, max: 10000, least: 1, upTo: 100000, most: 8 } },
    gives: 'int',
  },
  examples: [
    { in: { points: [5, -3, 2, -6, 1, 4] }, out: 10, why: 'Join at station 4, go over the seam and leave after station 0: 1 + 4 + 5 = 10. Without the seam 5 would be the most.' },
    { in: { points: [-4, -2, -7] }, out: -2, why: 'Every station takes points away. One has to be visited, and station 1 takes the fewest.' },
    { in: { points: [3, 8, -2, 6] }, out: 17, why: '6 + 3 + 8 = 17, everything except station 2. Going on for a second round is not allowed.' },
    { in: { points: [-2, 4, 3, -6, 1] }, out: 7, why: '4 + 3 = 7. Going over the seam would bring 1, but cost 2 at station 0.' },
  ],
  limits: [
    { is: '1 to 100,000 stations', so: 'Trying each start with each length would be 10 billion additions.' },
    { is: 'Points between -10,000 and 10,000', so: 'No total goes beyond 1 billion, so 32 bits are enough.' },
  ],
  hints: [
    'Some stretches do not touch the seam. For them you may forget that the list is a ring. What do the others look like in the plain list?',
    'A stretch over the seam consists of the end of the list and its beginning. Something in the middle is left out. What do you know about that part?',
    'The total of the whole ring is fixed. So the more the left out part takes away, the better. How do you find the stretch with the smallest sum?',
  ],
  asks: {
    views: { ring: { type: 'graph', directed: true, label: 'the stations of the ring' } },
    *steps({ points }) {
      const ring = ringOf(points), n = points.length
      const draw = (say, places = [], tone = 'good', paths = links(places)) => ({ say, ring: { ...ring, at: { 'station 0': 0 }, tone: { [tone]: places }, paths: { [tone]: paths } } })
      yield draw('Six stations lie on a round path. The number says how many points each gives or takes.')
      yield draw('You walk with the arrows. After the last station, the 4, comes station 0 again.', [n - 1, 0], 'now')
      yield draw('Stations 0 to 2 make 5 − 3 + 2 = 4. That is a stretch, but not the best.', [0, 1, 2], 'pair')
      yield draw('1, 5 and 2 would make 8, but they are not neighbours. You cannot leave out what lies between them.', [4, 0, 2], 'bad', [])
      yield draw('1 + 4 + 5 = 10. This stretch runs over the seam, from station 4 to station 0. No other gives more.', walk(n, 4, 3))
      yield draw('Asked for is the total, 10. One round is the longest walk, no station counts twice.', walk(n, 4, 3))
    },
  },
  hidden: [
    { name: 'One station', in: { points: [6] }, breaks: 'Code that writes the list down twice and counts stations again.', catches: ['Writes the list down twice and counts stations again'] },
    { name: 'One station that takes', in: { points: [-3] }, breaks: 'Code that cuts everything out when all stations take points.', catches: ['Cuts everything out when all stations take points'] },
    { name: 'Two stations', in: { points: [4, -9] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'Only gains, the whole round', in: { points: [2, 7, 1, 5] }, breaks: 'Code that joins a beginning and an end that overlap.', catches: ['Writes the list down twice and counts stations again', 'Joins a beginning and an end that overlap'] },
    { name: 'One loss in the middle', in: { points: [6, 1, -8, 3, 2] }, breaks: 'Code that does not look across the seam.', catches: ['Does not look across the seam'] },
    { name: 'The seam costs too much', in: { points: [-9, 5, 6, -1, -9] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'Two losses with a gain between', in: { points: [7, -5, 1, -4, 8] }, breaks: 'Code that does not look across the seam.', catches: ['Does not look across the seam'] },
    { name: 'Only zeros and losses', in: { points: [-1, 0, -2, 0] }, breaks: 'The smaller of two values where the larger one is meant, or the other way round.' },
    { name: 'Largest numbers', in: { points: [10000, -10000, 10000, 10000] }, breaks: 'Code that joins a beginning and an end that overlap, or that writes the list down twice and counts stations again.', catches: ['Does not look across the seam', 'Writes the list down twice and counts stations again', 'Joins a beginning and an end that overlap'] },
    { name: 'Random, size 100,000', size: 100000, make: 'random', breaks: 'Ways that are right but too slow. “Walk once around from every start” runs out of time here.', catches: ['once-around', 'Does not look across the seam'] },
    { name: 'Hardest, size 100,000', size: 100000, make: 'worst', breaks: 'Work that grows too fast, on the input that makes the most of it. “Walk once around from every start” runs out of time here.', catches: ['once-around', 'Does not look across the seam', 'Writes the list down twice and counts stations again', 'Joins a beginning and an end that overlap'] },
  ],
  random: (r, n = r.int(1, 8)) => ({ points: r.ints(n, n > 8 ? -10000 : -9, n > 8 ? 10000 : r.pick([-1, 6, 9])) }),
  worst: (n) => ({ points: Array.from({ length: n }, (_, i) => (i > n / 3 && i < n / 2 ? -9000 : 10000)) }),

  approaches: [
    {
      id: 'once-around',
      name: 'Walk once around from every start',
      time: 'O(n²)', space: 'O(1)',
      cost: 'From each of the n stations one full round of n additions.',
      idea: [
        'Join the path at station 0 and walk one full round. After each station compare the total with the best so far. Then do the same from station 1, from station 2, and so on.',
        'The step over the seam needs no special case: the remainder `i % n` turns the place after the last one back into 0.',
      ],
      right: 'A stretch in the ring is fixed by where you join and how many stations you visit, from 1 to n. The two loops go through all of these pairs, so none is missing. No walk is longer than n, so no station is counted twice.',
      use: 'For rings of up to a few thousand stations. It is the plain meaning of the question, written as code.',
      views: { ring: { type: 'graph', directed: true, label: 'the ring' } },
      *steps({ points }) {
        const n = points.length, ring = ringOf(points)
        let best = points[0]
        yield { at: 'begin', say: `Station 0 alone gives ${best}. That is the best for now.`, vars: { best }, ring: { ...ring, at: { start: 0 }, tone: { now: [0] } } }
        for (let start = 0; start < n; start++) {
          let total = 0
          for (let count = 1; count <= n; count++) {
            const at = (start + count - 1) % n
            total += points[at]
            const more = total > best, places = walk(n, start, count), look = more ? 'good' : 'pair'
            if (more) best = total
            const seam = at === 0 && count > 1
            yield { at: [...(count === 1 ? ['start'] : []), 'add', ...(more ? ['best'] : [])], say: `${count === 1 ? `Join at station ${start}: ${total}` : `${seam ? 'Over the seam to station 0' : `On to station ${at}`}, ${points[at] < 0 ? 'lose' : 'get'} ${Math.abs(points[at])}: ${total}`}${more ? ', the most so far.' : `. The best stays ${best}.`}`, vars: { start, count: count - 1, total, best }, ring: { ...ring, at: { start }, tone: { [look]: places, ...(more ? {} : { now: [at] }) }, paths: { [look]: links(places) } } }
          }
        }
        yield { at: 'end', say: `A full round from every station is done. The largest total was ${best}.`, vars: { best }, ring: { ...ring, tone: {} } }
        return best
      },
      code: {
        python: `
def best_round(points):
    n = len(points)
    best = points[0]                            #@ begin
    for start in range(n):                      #@ start
        total = 0                               #@ start
        for count in range(n):
            total += points[(start + count) % n]    #@ add
            if total > best:                    #@ add
                best = total                    #@ best
    return best                                 #@ end
`,
        js: `
function bestRound(points) {
  const n = points.length;
  let best = points[0];                          //@ begin
  for (let start = 0; start < n; start++) {      //@ start
    let total = 0;                               //@ start
    for (let count = 0; count < n; count++) {
      total += points[(start + count) % n];      //@ add
      if (total > best) best = total;            //@ add best
    }
  }
  return best;                                   //@ end
}
`,
        java: `
class Solution {
  static int bestRound(int[] points) {
    int n = points.length, best = points[0];       //@ begin
    for (int start = 0; start < n; start++) {      //@ start
      int total = 0;                               //@ start
      for (int count = 0; count < n; count++) {
        total += points[(start + count) % n];      //@ add
        if (total > best) best = total;            //@ add best
      }
    }
    return best;                                   //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

int bestRound(const vector<int>& points) {
  int n = points.size(), best = points[0];       //@ begin
  for (int start = 0; start < n; start++) {      //@ start
    int total = 0;                               //@ start
    for (int count = 0; count < n; count++) {
      total += points[(start + count) % n];      //@ add
      if (total > best) best = total;            //@ add best
    }
  }
  return best;                                   //@ end
}
`,
      },
    },
    {
      id: 'end-and-beginning',
      name: 'Join an end of the list to a beginning',
      time: 'O(n)', space: 'O(n)',
      cost: 'Three walks through the list. One of them writes down the best end for every place, which needs room for n numbers.',
      idea: [
        'There are two kinds of stretches. The first kind does not touch the seam. For these the ring does not matter: carry the best total that ends at the current station, as in a plain list.',
        'The second kind runs over the seam. In the plain list it is a beginning, stations 0 to i, together with an end that starts somewhere after i. The beginning has a fixed sum, so take the best end for it.',
        'To have that best end ready, walk from the right first and write down for each place the largest sum of an end that starts there or later.',
      ],
      right: 'Every stretch is of one of the two kinds. For the second kind each possible beginning is tried once, and with the best end that does not overlap it. So the largest sum of both kinds is found, and no station is used twice.',
      use: 'When you want to see how a stretch over the seam is built. The walk from the right also helps with other questions about two parts that must not overlap.',
      views: { points: { type: 'row', label: 'points' }, ends: { type: 'row', label: 'best end that starts here or later', index: false } },
      *steps({ points }) {
        const n = points.length, ends = Array(n).fill('')
        let here = points[0], best = points[0], from = 0
        yield { at: 'plain', say: `A stretch lies inside the list, or it runs over the seam. First look for the best one inside the list. At station 0 its total is ${here}.`, vars: { here, best }, points: { cells: points, at: { i: 0 }, span: { plain: [0, 0] }, tone: { good: [0] } }, ends: { cells: ends } }
        for (let i = 1; i < n; i++) {
          const old = here, x = points[i], fresh = old <= 0
          here = fresh ? x : old + x
          if (fresh) from = i
          const more = here > best
          if (more) best = here
          yield { at: 'plain', say: `${fresh ? `What came before brings ${old}, so begin anew with ${x}` : `Go on to station ${i}: ${old} ${x < 0 ? '−' : '+'} ${Math.abs(x)} = ${here}`}. The best is ${best}.`, vars: { here, best }, points: { cells: points, at: { i }, span: { plain: [from, i] }, tone: more ? { good: range(from, i + 1) } : { now: [i] } } }
        }
        let end = 0
        for (let i = n - 1; i > 0; i--) {
          end += points[i]
          const old = i < n - 1 ? ends[i + 1] : null
          ends[i] = old === null ? end : Math.max(old, end)
          yield { at: 'ends', say: old === null ? `Now the ends of the list. The shortest end is station ${i} alone: ${end}.` : `The end from station ${i} on makes ${end}. ${end > old ? 'That is the best end so far.' : `The best end stays ${old}.`}`, vars: { end }, points: { cells: points, at: { i }, span: { end: [i, n - 1, 'pair'] }, tone: { now: [i] } }, ends: { cells: ends, tone: { good: [i] } } }
        }
        let beginning = 0
        for (let i = 0; i + 1 < n; i++) {
          beginning += points[i]
          const both = beginning + ends[i + 1], more = both > best
          if (more) best = both
          yield { at: 'join', say: `Beginning up to station ${i}: ${beginning}. Best end after it: ${ends[i + 1]}. Together ${both}${more ? ', the most so far.' : `. The best stays ${best}.`}`, vars: { beginning, best }, points: { cells: points, at: { i }, span: { beginning: [0, i, 'kept'] }, tone: more ? { good: range(0, i + 1) } : { now: [i] } }, ends: { cells: ends, tone: more ? { good: [i + 1] } : { pair: [i + 1] } } }
        }
        yield { at: 'end', say: `Both kinds of stretches are compared. The largest total is ${best}.`, vars: { best }, points: { cells: points }, ends: { cells: ends } }
        return best
      },
      code: {
        python: `
def best_round(points):
    n = len(points)
    here = best = points[0]                          #@ plain
    for x in points[1:]:
        here = max(here, 0) + x                      #@ plain
        best = max(best, here)                       #@ plain

    ends = [float("-inf")] * (n + 1)
    end = 0
    for i in range(n - 1, 0, -1):
        end += points[i]                             #@ ends
        ends[i] = max(ends[i + 1], end)              #@ ends

    beginning = 0
    for i in range(n - 1):
        beginning += points[i]                       #@ join
        best = max(best, beginning + ends[i + 1])    #@ join
    return best                                      #@ end
`,
        js: `
function bestRound(points) {
  const n = points.length;
  let here = points[0], best = points[0];            //@ plain
  for (let i = 1; i < n; i++) {
    here = Math.max(here, 0) + points[i];            //@ plain
    best = Math.max(best, here);                     //@ plain
  }

  const ends = Array(n + 1).fill(-Infinity);
  for (let i = n - 1, end = 0; i > 0; i--) {
    end += points[i];                                //@ ends
    ends[i] = Math.max(ends[i + 1], end);            //@ ends
  }

  for (let i = 0, beginning = 0; i + 1 < n; i++) {
    beginning += points[i];                          //@ join
    best = Math.max(best, beginning + ends[i + 1]);  //@ join
  }
  return best;                                       //@ end
}
`,
        java: `
class Solution {
  static int bestRound(int[] points) {
    int n = points.length;
    int here = points[0], best = points[0];              //@ plain
    for (int i = 1; i < n; i++) {
      here = Math.max(here, 0) + points[i];              //@ plain
      best = Math.max(best, here);                       //@ plain
    }

    int[] ends = new int[n + 1];
    ends[n] = Integer.MIN_VALUE;
    for (int i = n - 1, end = 0; i > 0; i--) {
      end += points[i];                                  //@ ends
      ends[i] = Math.max(ends[i + 1], end);              //@ ends
    }

    for (int i = 0, beginning = 0; i + 1 < n; i++) {
      beginning += points[i];                            //@ join
      best = Math.max(best, beginning + ends[i + 1]);    //@ join
    }
    return best;                                         //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <climits>
#include <vector>
using namespace std;

int bestRound(const vector<int>& points) {
  int n = points.size();
  int here = points[0], best = points[0];            //@ plain
  for (int i = 1; i < n; i++) {
    here = max(here, 0) + points[i];                 //@ plain
    best = max(best, here);                          //@ plain
  }

  vector<int> ends(n + 1, INT_MIN);
  for (int i = n - 1, end = 0; i > 0; i--) {
    end += points[i];                                //@ ends
    ends[i] = max(ends[i + 1], end);                 //@ ends
  }

  for (int i = 0, beginning = 0; i + 1 < n; i++) {
    beginning += points[i];                          //@ join
    best = max(best, beginning + ends[i + 1]);       //@ join
  }
  return best;                                       //@ end
}
`,
      },
    },
    {
      id: 'cut-out-the-worst',
      name: 'Cut the worst stretch out of the ring',
      time: 'O(n)', space: 'O(1)',
      cost: 'One walk in which five numbers are carried along: the total, two running sums, the best and the worst.',
      idea: [
        'Look at what a stretch over the seam leaves out. That is one piece in the middle of the list, and it does not touch the seam itself. The total of the ring minus this piece is what you collect.',
        'So the best stretch over the seam belongs to the middle piece with the smallest sum. Finding it is the usual walk with one running sum, only with “smaller” in place of “larger”. Both walks fit into one loop.',
        'One case needs care. If every station takes points, the worst piece is the whole ring, and nothing would be left to visit. Then the best plain stretch is the answer.',
      ],
      right: 'Each stretch over the seam and the piece it leaves out make up the whole ring, so their sums always add up to the same total. The largest of the one kind therefore stands opposite the smallest of the other. Stretches that do not touch the seam are covered by the plain walk. If one station gives 0 or more, the plain best is at least 0, so an empty stretch with total 0 can never win by mistake.',
      use: 'The usual choice: one short walk and no extra list.',
      views: { points: { type: 'row', label: 'points' }, sums: { type: 'map', label: 'sums' } },
      *steps({ points }) {
        const n = points.length
        let total = 0, high = 0, low = 0, best = points[0], worst = points[0], highFrom = 0, lowFrom = 0, cut = [0, 0], top = [0, 0]
        const pairs = () => [['total', total], ['best', best], ['worst', worst]]
        yield { at: 'begin', say: 'A stretch over the seam leaves out a plain stretch in the middle. So look for the best plain stretch, and for the worst one, which is best left out.', vars: { total }, points: { cells: points }, sums: { pairs: pairs() } }
        for (let i = 0; i < n; i++) {
          const x = points[i]
          total += x
          if (high <= 0) highFrom = i
          high = Math.max(high, 0) + x
          if (low >= 0) lowFrom = i
          low = Math.min(low, 0) + x
          const more = high > best, less = low < worst
          if (more) { best = high; top = [highFrom, i] }
          if (less) { worst = low; cut = [lowFrom, i] }
          yield { at: ['take', 'keep'], say: `Take in ${x}. Of all stretches that end here the largest has ${high}, the smallest ${low}.${more ? ` Best is now ${best}.` : ''}${less ? ` Worst is now ${worst}.` : ''}`, vars: { x, total, high, low }, points: { cells: points, at: { i }, span: { largest: [highFrom, i, 'kept'], smallest: [lowFrom, i, 'pair'] }, tone: { now: [i] } }, sums: { pairs: pairs(), tone: { now: ['total'], ...(more ? { good: ['best'] } : {}), ...(less ? { bad: ['worst'] } : {}) } } }
        }
        if (best < 0) {
          yield { at: 'losses', say: `Even the best stretch is below 0, so every station takes points. Cutting them all out is not allowed: the answer is ${best}.`, vars: { best }, points: { cells: points, tone: { good: range(top[0], top[1] + 1) }, span: {} }, sums: { pairs: pairs(), tone: { good: ['best'] } } }
          return best
        }
        const over = total - worst, inside = range(cut[0], cut[1] + 1), rest = range(0, n).filter((i) => !inside.includes(i))
        yield { at: 'compare', say: `Cut out the worst stretch: ${total} − ${worst < 0 ? `(${worst})` : worst} = ${over} for the rest of the ring. The best plain stretch has ${best}. The larger one counts: ${Math.max(best, over)}.`, vars: { total, best, worst }, points: { cells: points, span: {}, tone: over > best ? { gone: inside, good: rest } : { good: range(top[0], top[1] + 1) } }, sums: { pairs: pairs(), tone: over > best ? { now: ['total'], bad: ['worst'] } : { good: ['best'] } } }
        return Math.max(best, over)
      },
      code: {
        python: `
def best_round(points):
    total = high = low = 0                #@ begin
    best = worst = points[0]              #@ begin
    for x in points:
        total += x                        #@ take
        high = max(high, 0) + x           #@ keep
        low = min(low, 0) + x             #@ keep
        best = max(best, high)            #@ keep
        worst = min(worst, low)           #@ keep
    if best < 0:
        return best                       #@ losses
    return max(best, total - worst)       #@ compare
`,
        js: `
function bestRound(points) {
  let total = 0, high = 0, low = 0;             //@ begin
  let best = points[0], worst = points[0];      //@ begin
  for (const x of points) {
    total += x;                                 //@ take
    high = Math.max(high, 0) + x;               //@ keep
    low = Math.min(low, 0) + x;                 //@ keep
    best = Math.max(best, high);                //@ keep
    worst = Math.min(worst, low);               //@ keep
  }
  if (best < 0) return best;                    //@ losses
  return Math.max(best, total - worst);         //@ compare
}
`,
        java: `
class Solution {
  static int bestRound(int[] points) {
    int total = 0, high = 0, low = 0;             //@ begin
    int best = points[0], worst = points[0];      //@ begin
    for (int x : points) {
      total += x;                                 //@ take
      high = Math.max(high, 0) + x;               //@ keep
      low = Math.min(low, 0) + x;                 //@ keep
      best = Math.max(best, high);                //@ keep
      worst = Math.min(worst, low);               //@ keep
    }
    if (best < 0) return best;                    //@ losses
    return Math.max(best, total - worst);         //@ compare
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int bestRound(const vector<int>& points) {
  int total = 0, high = 0, low = 0;             //@ begin
  int best = points[0], worst = points[0];      //@ begin
  for (int x : points) {
    total += x;                                 //@ take
    high = max(high, 0) + x;                    //@ keep
    low = min(low, 0) + x;                      //@ keep
    best = max(best, high);                     //@ keep
    worst = min(worst, low);                    //@ keep
  }
  if (best < 0) return best;                    //@ losses
  return max(best, total - worst);              //@ compare
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Does not look across the seam',
      js: `
function bestRound(points) {
  let here = points[0], best = points[0];
  for (let i = 1; i < points.length; i++) {
    here = Math.max(here, 0) + points[i];
    best = Math.max(best, here);
  }
  return best;
}
`,
    },
    {
      name: 'Cuts everything out when all stations take points',
      js: `
function bestRound(points) {
  let total = 0, high = 0, low = 0, best = points[0], worst = points[0];
  for (const x of points) {
    total += x;
    high = Math.max(high, 0) + x;
    low = Math.min(low, 0) + x;
    best = Math.max(best, high);
    worst = Math.min(worst, low);
  }
  return Math.max(best, total - worst);
}
`,
    },
    {
      name: 'Writes the list down twice and counts stations again',
      js: `
function bestRound(points) {
  let here = points[0], best = points[0];
  for (const x of [...points.slice(1), ...points]) {
    here = Math.max(here, 0) + x;
    best = Math.max(best, here);
  }
  return best;
}
`,
    },
    {
      name: 'Joins a beginning and an end that overlap',
      js: `
function bestRound(points) {
  let here = 0, best = points[0], sum = 0, front = -Infinity, back = -Infinity;
  for (const x of points) {
    here = Math.max(here, 0) + x;
    best = Math.max(best, here);
    front = Math.max(front, sum += x);
  }
  sum = 0;
  for (const x of [...points].reverse()) back = Math.max(back, sum += x);
  return points.length > 1 ? Math.max(best, front + back) : best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Forgetting the case with losses only', text: 'If every station takes points, the worst stretch is the whole ring. Total minus worst is then 0, the result of visiting nothing, and that is not allowed.', wrong: 'Cuts everything out when all stations take points', shows: { points: [-4, -2, -7] } },
    { title: 'Writing the list twice in a row', text: 'That does bring the seam into the middle, but the plain walk may then become longer than one round. With gains only it would collect all of them twice.', wrong: 'Writes the list down twice and counts stations again', shows: { points: [3, 8, -2, 6] } },
    { title: 'Letting beginning and end overlap', text: 'The best beginning and the best end cannot be looked for independently. They may share stations, so the end has to start after the beginning is over.', wrong: 'Joins a beginning and an end that overlap', shows: { points: [2, 7, 1, 5] } },
    { title: 'Treating the ring as a plain list', text: 'The plain walk never puts the last station in front of the first. When both ends of the list bring points, it misses the best stretch.', wrong: 'Does not look across the seam', shows: { points: [6, 1, -8, 3, 2] } },
  ],
  questions: [
    { q: 'Why is the left out piece always in one part?', a: 'A stretch over the seam holds the last station and station 0. What it leaves out lies between its two outer stations, without a gap. If nothing is left out, the stretch is one whole round, and that is a plain stretch too.' },
    { q: 'Do the two running sums get in each other’s way?', a: 'No. Each one decides for itself when to begin anew: the large one after a sum of 0 or less, the small one after a sum of 0 or more. They only share the loop.' },
    { q: 'What if I want to know where to join and leave?', a: 'Note the start whenever a running sum begins anew, and copy it when the best or the worst improves. For a stretch over the seam you join right after the worst stretch and leave right before it.' },
    { q: 'What if the walk may have at most k stations?', a: 'Then write the list twice in a row and work with sums from the beginning. For each end you need the smallest earlier sum at most k places back, which a queue in rising order delivers.' },
  ],
}
