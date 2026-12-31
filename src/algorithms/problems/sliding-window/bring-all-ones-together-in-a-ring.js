const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const swaps = (n) => `${n} ${n === 1 ? 'swap' : 'swaps'}`
const horsesOf = (n) => `${n === 1 ? 'one' : n} ${n === 1 ? 'horse' : 'horses'}`
const benches = (n) => (n === 0 ? 'no bench' : n === 1 ? 'one bench' : `${n} benches`)
const listed = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
// The places as a circle of nodes, place 0 on top, onwards clockwise
const circle = (ring) => {
  const n = ring.length
  return {
    nodes: ring, notes: Object.fromEntries(range(0, n).map((i) => [i, i])),
    edges: n < 2 ? [] : n === 2 ? [[0, 1]] : range(0, n).map((i) => [i, (i + 1) % n]),
    pos: range(0, n).map((i) => { const a = (2 * Math.PI * i) / n - Math.PI / 2; return [1.5 * Math.cos(a), Math.sin(a)] }),
  }
}
const arcOf = (n, start, count) => range(0, count).map((k) => (start + k) % n)
const links = (places) => (places.length < 2 ? [] : places.slice(1).map((b, k) => [places[k], b]))
// Horses inside are good, benches inside are bad, horses outside still have to come in
const colours = (ring, arc) => ({ good: arc.filter((i) => ring[i]), bad: arc.filter((i) => !ring[i]), pair: range(0, ring.length).filter((i) => ring[i] && !arc.includes(i)) })

export default {
  rank: 702,
  title: 'Bring all ones together in a ring',
  also: ['minimum swaps to group all 1s together', 'group all ones in a circular array', 'minimum swaps circular binary array'],
  level: 'medium',
  tags: ['sliding window', 'prefix sums', 'counting'],
  topics: ['arrays'],
  about: 'Zeros and ones stand in a ring. Find the fewest swaps of any two places after which all ones are neighbours.',

  task: [
    'A carousel has its places in a circle. On each of them stands a wooden horse or a bench. `ring` names them in order, 1 for a horse and 0 for a bench. After the last place comes place 0 again.',
    'All horses are to stand side by side, without a bench between them. In one swap you take the figures of any two places, however far apart, and exchange them. Return the smallest number of swaps that is enough. Where on the carousel the horses end up does not matter.',
  ],
  call: {
    name: 'fewestSwaps',
    takes: { ring: { type: 'int[]', label: 'Places of the ring', min: 0, max: 1, least: 1, upTo: 100000, most: 12 } },
    gives: 'int',
  },
  examples: [
    { in: { ring: [1, 1, 0, 0, 1, 0, 0, 1, 0] }, out: 1, why: 'Swap the horse at place 4 with the bench at place 8. Then the horses stand at the places 7, 8, 0 and 1, over the seam.' },
    { in: { ring: [0, 1, 0, 1, 0, 1, 0, 1] }, out: 2, why: 'Any four places in a row hold two horses and two benches. Both benches have to go out.' },
    { in: { ring: [0, 0, 1, 0] }, out: 0, why: 'A single horse has no gap to any other. There is nothing to do.' },
  ],
  limits: [
    { is: '1 to 100,000 places', so: 'With 50,000 horses, counting each stretch anew would take 5 billion steps.' },
    { is: 'Only 0 and 1', so: 'There may be no horse at all, or horses only. In both cases the answer is 0.' },
  ],
  hints: [
    'Do not think of the swaps yet, but of the end. How many places do the horses take up when they stand side by side?',
    'Choose a stretch of that length as the final place. Which figures in it are wrong? And how many of them can one swap put right?',
    'So you look for the stretch with the fewest benches. From one stretch to the next only two places change. And remember that it may run over the seam.',
  ],
  asks: {
    views: { ring: { type: 'graph', label: 'the carousel: 1 is a horse, 0 is a bench' } },
    *steps({ ring }) {
      const n = ring.length, horses = range(0, n).filter((i) => ring[i])
      const draw = (say, tone = {}, paths = {}, shown = ring) => ({ say, ring: { ...circle(shown), tone, paths } })
      yield draw('Nine places stand in a circle. The small numbers are the places. Four of them hold a horse, at 0, 1, 4 and 7.', { good: horses })
      yield draw('After place 8 comes place 0 again. So 8, 0 and 1 are neighbours too.', { now: [n - 1, 0, 1] }, { now: links([8, 0, 1]) })
      yield draw('The four horses are not side by side: benches stand between them.', { good: horses, bad: [2, 3, 5, 6, 8] })
      yield draw('One swap exchanges any two places, also far apart. Take the horse at 4 and the bench at 8.', { now: [4, 8], good: [0, 1, 7] })
      const done = [...ring]
      done[4] = 0; done[8] = 1
      yield draw('Now the horses stand at 7, 8, 0 and 1, all side by side.', { good: [7, 8, 0, 1] }, { good: links([7, 8, 0, 1]) }, done)
      yield draw('Asked for is the smallest number of swaps, here 1. The place where the horses end up is free.', { good: [7, 8, 0, 1] }, { good: links([7, 8, 0, 1]) }, done)
    },
  },
  cases: [
    { name: 'One bench', in: { ring: [0] } },
    { name: 'One horse', in: { ring: [1] } },
    { name: 'Only benches', in: { ring: [0, 0, 0, 0, 0] } },
    { name: 'Only horses', in: { ring: [1, 1, 1, 1] } },
    { name: 'Together already, over the seam', in: { ring: [1, 0, 0, 0, 1, 1] } },
    { name: 'Together already, in the middle', in: { ring: [0, 1, 1, 1, 0, 0] } },
    { name: 'One bench among horses', in: { ring: [1, 1, 0, 1, 1, 1] } },
    { name: 'Two groups face each other', in: { ring: [1, 1, 0, 0, 1, 1, 0, 0] } },
    { name: 'The best stretch is in the middle', in: { ring: [1, 0, 0, 1, 1, 0, 1, 0, 0, 0] } },
    { name: 'Only the last start is right', in: { ring: [1, 1, 0, 0, 1, 0, 0, 0, 1] } },
  ],
  large: [1000, 20000, 100000],
  random(r, n = r.chance(0.5) ? r.int(1, 9) : r.int(10, 12)) {
    const turn = r.pick([0.4, 0.5, 0.9])
    let figure = r.int(0, 1)
    return { ring: r.list(n, () => { if (r.chance(turn)) figure = 1 - figure; return figure }) }
  },
  worst: (n) => ({ ring: Array.from({ length: n }, (_, i) => (i % 2 ? 0 : 1)) }),

  approaches: [
    {
      id: 'every-stretch',
      name: 'Count the benches in every stretch',
      time: 'O(n²)', space: 'O(1)',
      cost: 'There are n starts, and from each one as many places are looked at as there are horses. With half horses that is n · n / 2.',
      idea: [
        'In the end the horses fill a stretch of neighbouring places, exactly as long as there are horses. Try every start for this stretch, going around the ring.',
        'Each bench in the stretch has to go out. One swap takes one bench out and at the same time brings one horse in. So the number of benches in the stretch is the number of swaps. The smallest one is the answer.',
      ],
      right: 'Whatever you do, the horses end in some stretch of this length, and all of them are tried. For a chosen stretch, no swap can remove two benches at once, so fewer swaps are not enough. And they are enough: for each bench inside there is exactly one horse outside, because the stretch has as many places as there are horses.',
      use: 'For small rings, and to see why the length of the stretch is fixed from the beginning.',
      views: { ring: { type: 'graph', label: 'the carousel' }, inside: { type: 'row', label: 'benches in the stretch from each start' } },
      *steps({ ring }) {
        const n = ring.length, horses = ring.filter(Boolean).length, inside = []
        let best = n
        yield { at: 'count', say: `There are ${horses ? horsesOf(horses) : 'no horses'}. So in the end they fill a stretch of ${horses} ${horses === 1 ? 'place' : 'places'}. Which one has the fewest benches?`, vars: { horses }, ring: { ...circle(ring), tone: { now: range(0, n).filter((i) => ring[i]) } }, inside: { cells: inside } }
        for (let start = 0; start < n; start++) {
          const arc = arcOf(n, start, horses), wrong = arc.filter((i) => !ring[i]).length, better = wrong < best
          best = Math.min(best, wrong)
          inside.push(wrong)
          yield { at: wrong ? ['look', 'add', 'best'] : ['look', 'best'], say: `${horses ? `Places ${arc[0]}${horses > 1 ? ` to ${arc.at(-1)}` : ''}${horses > 1 && arc.at(-1) < start ? ', over the seam,' : ''} hold ${benches(wrong)}` : 'An empty stretch holds no bench'}${!wrong ? ', so nothing has to go out' : start ? `, so ${swaps(wrong)}` : `. ${wrong === 1 ? 'It goes' : 'Each one goes'} out with one swap, so ${swaps(wrong)}`}${better ? ', the fewest so far.' : `. The best stays ${best}.`}`, vars: { start, best }, ring: { ...circle(ring), tone: colours(ring, arc), paths: { now: links(arc) } }, inside: { cells: inside, tone: { [better ? 'good' : 'now']: [start] } } }
        }
        yield { at: 'end', say: `Every start has been tried. The stretch with the fewest benches needs ${swaps(best)}.`, vars: { best }, ring: circle(ring), inside: { cells: inside, tone: { good: range(0, n).filter((i) => inside[i] === best) } } }
        return best
      },
      code: {
        python: `
def fewest_swaps(ring):
    n, horses = len(ring), sum(ring)             #@ count
    best = n
    for start in range(n):
        benches = 0
        for k in range(horses):
            if ring[(start + k) % n] == 0:       #@ look
                benches += 1                     #@ add
        best = min(best, benches)                #@ best
    return best                                  #@ end
`,
        js: `
function fewestSwaps(ring) {
  const n = ring.length;
  const horses = ring.reduce((sum, x) => sum + x, 0);      //@ count
  let best = n;
  for (let start = 0; start < n; start++) {
    let benches = 0;
    for (let k = 0; k < horses; k++) {
      if (ring[(start + k) % n] === 0) benches++;          //@ look add
    }
    if (benches < best) best = benches;                    //@ best
  }
  return best;                                             //@ end
}
`,
        java: `
class Solution {
  static int fewestSwaps(int[] ring) {
    int n = ring.length, horses = 0;
    for (int x : ring) horses += x;                        //@ count
    int best = n;
    for (int start = 0; start < n; start++) {
      int benches = 0;
      for (int k = 0; k < horses; k++) {
        if (ring[(start + k) % n] == 0) benches++;         //@ look add
      }
      best = Math.min(best, benches);                      //@ best
    }
    return best;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestSwaps(const vector<int>& ring) {
  int n = ring.size(), horses = 0;
  for (int x : ring) horses += x;                          //@ count
  int best = n;
  for (int start = 0; start < n; start++) {
    int benches = 0;
    for (int k = 0; k < horses; k++) {
      if (ring[(start + k) % n] == 0) benches++;           //@ look add
    }
    best = min(best, benches);                             //@ best
  }
  return best;                                             //@ end
}
`,
      },
    },
    {
      id: 'horses-outside',
      name: 'Subtract running totals, seam included',
      time: 'O(n)', space: 'O(n)',
      cost: 'One walk to write down the running totals, then one subtraction for each start.',
      idea: [
        'Count from the other side: how many horses stand outside the stretch? Each of them has to come in, with one swap each. That is the same number as the benches inside.',
        'Write down for each place how many horses stand before it. The horses in a straight piece are then the difference of two of these totals.',
        'If the stretch ends before the seam, take the horses inside away from all horses. If it runs over the seam, it falls into two parts in the list. But then what is left outside is one straight piece, and its horses are again one difference. So the seam disappears.',
      ],
      right: 'A stretch and the rest of the ring share all places between them. Exactly one of the two contains the seam in its middle, or none does. The other one is a straight piece of the list, for which the difference of two totals is right. The horses outside follow from it either way.',
      use: 'When you want to answer for many stretches, also of different lengths, or when working with remainders for the places seems error-prone.',
      views: { ring: { type: 'graph', label: 'the carousel' }, before: { type: 'row', label: 'horses before each place' } },
      *steps({ ring }) {
        const n = ring.length, before = [0]
        for (const x of ring) before.push(before.at(-1) + x)
        const horses = before[n]
        let best = n
        yield { at: ['totals', 'count'], say: `Write down how many horses stand before each place. The last total, ${horses}, is the number of all horses.`, vars: { horses }, ring: circle(ring), before: { cells: before, tone: { now: [n] } } }
        for (let start = 0; start < n; start++) {
          const end = start + horses, plain = end <= n, arc = arcOf(n, start, horses)
          const [a, b] = plain ? [start, end] : [end - n, start], part = before[b] - before[a]
          const outside = plain ? horses - part : part, better = outside < best
          best = Math.min(best, outside)
          const say = plain
            ? `From place ${start} there is no seam. Inside ${part === 1 ? 'is' : 'are'} ${before[b]} − ${before[a]} = ${part} ${part === 1 ? 'horse' : 'horses'}, so ${horses} − ${part} = ${outside} outside`
            : `From place ${start} the stretch runs over the seam. The rest is one piece, places ${a} to ${b - 1}, with ${before[b]} − ${before[a]} = ${part} ${part === 1 ? 'horse' : 'horses'}`
          yield { at: [plain ? 'plain' : 'over', 'best'], say: `${say}: ${swaps(outside)}${better ? ', the fewest so far.' : '.'}`, vars: { start, outside, best }, ring: { ...circle(ring), tone: colours(ring, arc), paths: { now: links(arc), ...(plain ? {} : { pair: links(range(a, b)) }) } }, before: { cells: before, tone: { [plain ? 'good' : 'pair']: [a, b] } } }
        }
        yield { at: 'end', say: `Every start has been tried. At least ${best === 1 ? 'one horse stands' : best ? `${best} horses stand` : 'nobody stands'} outside, so ${swaps(best)}.`.replace('At least nobody stands', 'In the best case nobody stands'), vars: { best }, ring: circle(ring), before: { cells: before } }
        return best
      },
      code: {
        python: `
def fewest_swaps(ring):
    n, before = len(ring), [0]
    for figure in ring:
        before.append(before[-1] + figure)       #@ totals
    horses = before[n]                           #@ count
    best = n
    for start in range(n):
        end = start + horses
        if end <= n:
            outside = horses - (before[end] - before[start])   #@ plain
        else:
            outside = before[start] - before[end - n]   #@ over
        best = min(best, outside)                #@ best
    return best                                  #@ end
`,
        js: `
function fewestSwaps(ring) {
  const n = ring.length, before = [0];
  for (const figure of ring) before.push(before.at(-1) + figure);   //@ totals
  const horses = before[n];                                //@ count
  let best = n;
  for (let start = 0; start < n; start++) {
    const end = start + horses;
    const outside = end <= n
      ? horses - (before[end] - before[start])             //@ plain
      : before[start] - before[end - n];                   //@ over
    best = Math.min(best, outside);                        //@ best
  }
  return best;                                             //@ end
}
`,
        java: `
class Solution {
  static int fewestSwaps(int[] ring) {
    int n = ring.length;
    int[] before = new int[n + 1];
    for (int i = 0; i < n; i++) before[i + 1] = before[i] + ring[i];   //@ totals
    int horses = before[n];                                //@ count
    int best = n;
    for (int start = 0; start < n; start++) {
      int end = start + horses;
      int outside = end <= n
          ? horses - (before[end] - before[start])         //@ plain
          : before[start] - before[end - n];               //@ over
      best = Math.min(best, outside);                      //@ best
    }
    return best;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestSwaps(const vector<int>& ring) {
  int n = ring.size();
  vector<int> before(n + 1);
  for (int i = 0; i < n; i++) before[i + 1] = before[i] + ring[i];   //@ totals
  int horses = before[n];                                  //@ count
  int best = n;
  for (int start = 0; start < n; start++) {
    int end = start + horses;
    int outside = end <= n
        ? horses - (before[end] - before[start])           //@ plain
        : before[start] - before[end - n];                 //@ over
    best = min(best, outside);                             //@ best
  }
  return best;                                             //@ end
}
`,
      },
    },
    {
      id: 'window-round-the-ring',
      name: 'Push one window around the ring',
      time: 'O(n)', space: 'O(1)',
      cost: 'The first stretch is counted once. After that each step looks at two places, the one that goes out and the one that comes in.',
      idea: [
        'The stretch always has the same length, so it is a window of fixed size. Count the benches in the first one. Then push it one place on: the figure at the back goes out, the figure in front comes in.',
        'If a bench goes out, there is one less. If a bench comes in, there is one more. The place in front may be past the end of the list, so take the remainder: `% n` leads from place n back to place 0.',
      ],
      right: 'After the first stretch the count is right. Each push changes exactly two places, and the count is corrected for both, so it stays right. With n starts the window has stood everywhere, also over the seam, and the smallest count is kept.',
      use: 'The usual choice. The same window with a fixed length finds the best k days in a row or the average of the last k values.',
      views: { ring: { type: 'graph', label: 'the carousel' }, inside: { type: 'row', label: 'benches in the window from each start' } },
      *steps({ ring }) {
        const n = ring.length, horses = ring.filter(Boolean).length, first = arcOf(n, 0, horses)
        let missing = first.filter((i) => !ring[i]).length, best = missing
        const inside = [missing]
        yield { at: 'first', say: `${horses ? horsesOf(horses).replace(/^o/, 'O') : 'No horse'}, so the window has ${horses} ${horses === 1 ? 'place' : 'places'}. From place 0 on it holds ${benches(missing)}.`, vars: { horses, benches: missing, best }, ring: { ...circle(ring), tone: colours(ring, first), paths: { now: links(first) } }, inside: { cells: inside, tone: { good: [0] } } }
        for (let start = 1; start < n; start++) {
          const out = start - 1, into = (start + horses - 1) % n, arc = arcOf(n, start, horses), old = missing
          if (!ring[out]) missing--
          if (!ring[into]) missing++
          const better = missing < best, name = (i) => (ring[i] ? 'a horse' : 'a bench')
          best = Math.min(best, missing)
          inside.push(missing)
          const change = missing < old ? `One bench less: ${missing}` : missing > old ? `One bench more: ${missing}` : `Still ${benches(missing)}`
          yield { at: ['leave', ...(ring[out] ? [] : ['less']), 'enter', ...(ring[into] ? [] : ['more']), 'best'], say: `${out === into ? `Place ${out} goes out and comes in again, the window ${horses ? 'covers everything' : 'is empty'}.` : `Place ${out} goes out, ${name(out)}. Place ${into} comes in, ${name(into)}.`} ${change}${better ? ', the fewest so far.' : '.'}`, vars: { start, benches: missing, best }, ring: { ...circle(ring), tone: { ...colours(ring, arc), ...(out === into ? {} : { gone: [out] }) }, paths: { now: links(arc) } }, inside: { cells: inside, tone: { [better ? 'good' : 'now']: [start] } } }
        }
        yield { at: 'end', say: `The window has been once around. The fewest benches were ${best}, so the answer is ${swaps(best)}.`, vars: { best }, ring: circle(ring), inside: { cells: inside, tone: { good: range(0, n).filter((i) => inside[i] === best) } } }
        return best
      },
      code: {
        python: `
def fewest_swaps(ring):
    n, horses = len(ring), sum(ring)
    benches = horses - sum(ring[i] for i in range(horses))   #@ first
    best = benches                               #@ first
    for start in range(1, n):
        if ring[start - 1] == 0:                 #@ leave
            benches -= 1                         #@ less
        into = (start + horses - 1) % n
        if ring[into] == 0:                      #@ enter
            benches += 1                         #@ more
        best = min(best, benches)                #@ best
    return best                                  #@ end
`,
        js: `
function fewestSwaps(ring) {
  const n = ring.length;
  const horses = ring.reduce((sum, x) => sum + x, 0);
  let benches = 0;
  for (let i = 0; i < horses; i++) if (ring[i] === 0) benches++;   //@ first
  let best = benches;                                      //@ first
  for (let start = 1; start < n; start++) {
    const into = (start + horses - 1) % n;
    if (ring[start - 1] === 0) benches--;                  //@ leave less
    if (ring[into] === 0) benches++;                       //@ enter more
    best = Math.min(best, benches);                        //@ best
  }
  return best;                                             //@ end
}
`,
        java: `
class Solution {
  static int fewestSwaps(int[] ring) {
    int n = ring.length, horses = 0, benches = 0;
    for (int x : ring) horses += x;
    for (int i = 0; i < horses; i++) if (ring[i] == 0) benches++;   //@ first
    int best = benches;                                    //@ first
    for (int start = 1; start < n; start++) {
      int into = (start + horses - 1) % n;
      if (ring[start - 1] == 0) benches--;                 //@ leave less
      if (ring[into] == 0) benches++;                      //@ enter more
      best = Math.min(best, benches);                      //@ best
    }
    return best;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int fewestSwaps(const vector<int>& ring) {
  int n = ring.size(), horses = 0, benches = 0;
  for (int x : ring) horses += x;
  for (int i = 0; i < horses; i++) if (ring[i] == 0) benches++;   //@ first
  int best = benches;                                      //@ first
  for (int start = 1; start < n; start++) {
    int into = (start + horses - 1) % n;
    if (ring[start - 1] == 0) benches--;                   //@ leave less
    if (ring[into] == 0) benches++;                        //@ enter more
    best = min(best, benches);                             //@ best
  }
  return best;                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Does not let the stretch run over the seam',
      js: `
function fewestSwaps(ring) {
  const n = ring.length, horses = ring.filter((x) => x === 1).length;
  let best = n;
  for (let start = 0; start + horses <= n; start++) {
    best = Math.min(best, ring.slice(start, start + horses).filter((x) => x === 0).length);
  }
  return best;
}
`,
    },
    {
      name: 'Fills every gap between the horses but the widest',
      js: `
function fewestSwaps(ring) {
  const n = ring.length, horses = [];
  ring.forEach((x, i) => { if (x === 1) horses.push(i); });
  if (!horses.length) return 0;
  let widest = 0;
  horses.forEach((place, i) => {
    const next = i + 1 < horses.length ? horses[i + 1] : horses[0] + n;
    widest = Math.max(widest, next - place - 1);
  });
  return n - horses.length - widest;
}
`,
    },
    {
      name: 'Takes one swap for each group of horses but one',
      js: `
function fewestSwaps(ring) {
  const n = ring.length;
  let groups = 0;
  for (let i = 0; i < n; i++) if (ring[i] === 1 && ring[(i + n - 1) % n] === 0) groups++;
  return Math.max(0, groups - 1);
}
`,
    },
    {
      name: 'Counts the bench and the horse of a swap separately',
      js: `
function fewestSwaps(ring) {
  const n = ring.length, horses = ring.filter((x) => x === 1).length;
  let best = 2 * n;
  for (let start = 0; start < n; start++) {
    let wrong = 0;
    for (let k = 0; k < n; k++) if (ring[(start + k) % n] !== (k < horses ? 1 : 0)) wrong++;
    best = Math.min(best, wrong);
  }
  return best;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping at the end of the list', text: 'It is a ring, so a stretch may begin at one of the last places and go on at place 0. Whoever stops before the seam misses exactly these stretches.', wrong: 'Does not let the stretch run over the seam', shows: { ring: [1, 0, 1] } },
    { title: 'Closing all gaps', text: 'It looks natural to leave the horses where they are and to put horses into the gaps between them. But a horse far away can be brought over itself. Then its long gap need not be filled.', wrong: 'Fills every gap between the horses but the widest', shows: { ring: [1, 0, 0, 1, 0, 0] } },
    { title: 'Counting groups', text: 'A swap moves a single horse. A group of two that stands apart needs two swaps, not one.', wrong: 'Takes one swap for each group of horses but one', shows: { ring: [1, 1, 0, 0, 1, 1, 0, 0] } },
    { title: 'Counting wrong places instead of swaps', text: 'Inside the stretch stands a bench too many, outside a horse too many. One swap puts both right. So count only one of the two sides.', wrong: 'Counts the bench and the horse of a swap separately', shows: { ring: [1, 0, 1, 0, 0] } },
    { title: 'Forgetting that nobody may be there', text: 'Without a single horse the window has the length 0. If the best value starts with a large number and no stretch lowers it, this number comes out instead of 0.' },
  ],
  questions: [
    { q: 'Why is the length of the window known in advance?', a: 'Because the swaps change only the order, not the number of horses. Side by side they fill exactly as many places as there are horses. That is why nothing has to be guessed or searched for here.' },
    { q: 'Is it cheaper to bring the benches together instead?', a: 'It is the same thing. In a ring the horses are side by side exactly when the benches are, because the rest of a stretch is a stretch too. So you may count for whichever of the two is rarer, the answer does not change.' },
    { q: 'What changes if the places stand in a line and not in a ring?', a: 'Then the window stops when it reaches the last place. Only the starts from 0 to n − m count, where m is the number of ones. The remainder `% n` is no longer needed.' },
    { q: 'What if only neighbours may be swapped?', a: 'Then the distances count, and it is another problem. In a line you leave the middle one where it is and move the others up to it. The sum of the ways is then the number of swaps.' },
    { q: 'How do I find out which swaps to make?', a: 'Remember the start of the best window. Then go through its benches and through the horses outside at the same time, and swap the first with the first, the second with the second and so on.' },
  ],
  related: ['largest-sum-of-k-neighbours', 'longest-run-of-ones-with-k-flips', 'largest-sum-in-a-ring'],
}
