const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const sumOf = (list) => list.reduce((a, b) => a + b, 0)
const stopsOf = (n) => `${n} ${n === 1 ? 'stop' : 'stops'}`
const plus = (list) => (list.length > 5 ? `${list.slice(0, 4).join(' + ')} + …` : list.join(' + '))
const ahead = (n, i, k) => range(1, k + 1).map((j) => (i + j) % n)
// The stops in a circle, and the way from stop i over the next k
const circle = (list) => ({
  nodes: list,
  edges: list.length === 2 ? [[0, 1]] : range(0, list.length).map((i) => [i, (i + 1) % list.length]),
  pos: range(0, list.length).map((i) => { const a = (2 * Math.PI * i) / list.length - Math.PI / 2; return [1.5 * Math.cos(a), Math.sin(a)] }),
  notes: Object.fromEntries(range(0, list.length).map((i) => [i, `${i}`])),
})
const way = (n, i, k) => ahead(n, i, k).map((to) => [(to - 1 + n) % n, to])

export default {
  rank: 4008,
  title: 'Replace each value by the next k in a ring',
  also: ['sum of the next k elements in a circular array', 'circular sliding window sum', 'decrypt circular code'],
  level: 'easy',
  sections: ['arrays'],
  parts: { 'sliding-window': 'fixed-size', arrays: 'prefix-sums' },
  tags: ['sliding window', 'remainders', 'prefix sums'],
  topics: ['arrays'],
  about: 'The numbers stand in a ring. Write at each place the sum of the k values behind it, without the value of the place itself.',

  task: [
    'A tram line runs in a ring: behind the last stop comes the first one again. The list `waiting` says how many people wait at each stop, in the order in which the tram gets there.',
    'At every stop a sign tells the driver how many people wait at the next `k` stops together. The people at the stop itself are not counted, they are getting on already. Return the numbers on all signs, in the order of the stops. `k` is always smaller than the number of stops.',
  ],
  call: {
    name: 'nextStops',
    takes: {
      waiting: { type: 'int[]', label: 'People waiting at each stop', min: 0, max: 10000, least: 2, upTo: 150000, most: 8 },
      k: { type: 'int', label: 'Stops ahead k', min: 1, max: 149999, most: 7 },
    },
    gives: 'int[]',
    valid: ({ waiting, k }) => (k >= waiting.length ? `Stops ahead k: the ring has ${stopsOf(waiting.length)}, so k can be ${waiting.length - 1} at most.` : undefined),
  },
  examples: [
    { in: { waiting: [3, 0, 7, 2, 6, 1, 4], k: 3 }, out: [9, 15, 9, 11, 8, 7, 10], why: 'The first sign says 0 + 7 + 2 = 9. The third stop from the end has 6 people itself, and its sign says 1 + 4 + 3 = 8: behind the last stop the first one follows.' },
    { in: { waiting: [8, 5, 1, 2, 6], k: 4 }, out: [14, 17, 21, 20, 16], why: 'With `k` = 4 each sign counts all stops except its own. All together there are 22 people.' },
    { in: { waiting: [7, 0], k: 1 }, out: [0, 7], why: 'The only other stop is the next one, for both.' },
  ],
  limits: [
    { is: '2 to 150,000 stops, k from 1 to one less', so: 'With k = 75,000 two neighbouring signs add up nearly the same stops. Doing it anew each time takes 11 billion steps.' },
    { is: '0 to 10,000 people at a stop', so: 'A sign says 1,499,990,000 at most. That still fits into 32 bits.' },
  ],
  hints: [
    'Work out the first two signs by hand. Which stops have you added twice?',
    'When the tram gets to the next stop, one stop comes into the view far ahead. Which one drops out?',
    'Place `n` is place 0 again, place `n + 1` is place 1. The remainder of a division by `n` does exactly this.',
  ],
  asks: {
    views: { ring: { type: 'graph', directed: true, label: 'people waiting, small: the stop, from 0' }, signs: { type: 'row', label: 'numbers on the signs' } },
    *steps({ waiting, k }) {
      const n = waiting.length, all = range(0, n).map((i) => sumOf(ahead(n, i, k).map((j) => waiting[j])))
      const draw = (say, tone = {}, paths = {}, shown = []) => ({ say, ring: { ...circle(waiting), tone, paths }, signs: { cells: all.map((x, i) => (shown.includes(i) ? x : null)), tone: { good: shown.slice(-1) } } })
      yield draw('Seven stops in a ring. The tram goes round clockwise.')
      yield draw('The sign at stop 0 looks three stops ahead: 0 + 7 + 2 = 9. Stops count from 0 here.', { now: [0], pair: [1, 2, 3] }, { pair: way(n, 0, k) }, [0])
      yield draw('The 3 people at stop 0 itself do not count. They are getting on already.', { bad: [0], pair: [1, 2, 3] }, {}, [0])
      yield draw('Stop 5, the last but one, looks beyond the end of the list: 4 + 3 + 0 = 7.', { now: [5], pair: [6, 0, 1] }, { pair: way(n, 5, k) }, [0, 5])
      yield draw('Return the numbers of all seven signs.', {}, {}, range(0, n))
    },
  },
  hidden: [
    { name: 'Two stops', in: { waiting: [4, 9], k: 1 }, breaks: 'Counting the stop itself instead of the next one. The two numbers change places.', catches: ['Counts the stop itself'] },
    { name: 'Everybody at the first stop', in: { waiting: [10000, 0, 0, 0, 0], k: 2 }, breaks: 'Ending at the end of the list. Only the last two signs see the 10,000 people, and both look over the end.', catches: ['Ends at the last stop', 'Goes on with the second stop'] },
    { name: 'All but one', in: { waiting: [1, 2, 4, 8, 16], k: 4 }, breaks: 'Going round once too often or not far enough. Each sign has to miss exactly its own stop.', catches: ['Counts the stop itself', 'Goes on with the second stop'] },
    { name: 'The old numbers are still needed', in: { waiting: [1, 2, 4, 8], k: 2 }, breaks: 'Writing the signs into the list that is still read. The third sign needs the 1 that stood at the front.', catches: ['Writes into the list it still reads'] },
    { name: 'One stop ahead', in: { waiting: [5, 6, 7, 8, 9], k: 1 }, breaks: 'Looking back instead of ahead. The sums would be those of the stop before.', catches: ['Looks back instead of ahead'] },
    { name: 'The stop where you are leaves', in: { waiting: [9, 1, 1, 1, 1, 1], k: 2 }, breaks: 'Taking the wrong stop out of the moving sum. At stop 1 the people of stop 1 have to go, not those of stop 0.', catches: ['Takes out the stop before'] },
    { name: 'Nobody waits', in: { waiting: [0, 0, 0, 0], k: 2 }, breaks: 'Skipping stops where nobody waits and looking for k others. There are none, and such a walk never ends.' },
    { name: 'Nobody but one', in: { waiting: [0, 0, 0, 0, 0, 3], k: 3 }, breaks: 'A sum that is not taken back. The 3 people at the last stop are on three signs, then they have to disappear.', catches: ['Takes out the stop before'] },
    { name: 'Largest size, three stops ahead', size: 150000, make: (r, n) => ({ waiting: r.ints(n, 0, 10000), k: 3 }), breaks: 'A seam that is forgotten: among 150,000 signs only the last three look over the end of the list.', catches: ['Ends at the last stop', 'Goes on with the second stop', 'Writes into the list it still reads'] },
    { name: 'Largest size, by chance', size: 150000, make: 'random', breaks: 'Adding up 75,000 stops anew for each of the 150,000 signs.', catches: ['add-the-next-k', 'Takes out the stop before', 'Counts the stop itself'] },
    { name: 'Largest size, everywhere full', size: 150000, make: (r, n) => ({ waiting: Array(n).fill(10000), k: n - 1 }), want: ({ waiting, k }) => waiting.map(() => k * 10000), breaks: 'Going round the whole ring for each sign. Each one says 1,499,990,000, the most there can be.', catches: ['add-the-next-k', 'Ends at the last stop'] },
  ],
  random: (r, n = r.int(2, 8)) => (n > 10 ? { waiting: r.ints(n, 0, 10000), k: n >> 1 } : { waiting: r.ints(n, 0, r.pick([3, 9, 50])), k: r.int(1, n - 1) }),
  worst: (n) => ({ waiting: Array.from({ length: n }, (_, i) => (i * 7919) % 10001), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'add-the-next-k',
      name: 'Add up the next k for every sign',
      time: 'O(n · k)', space: 'O(1)',
      cost: 'For each of the n signs you walk over k stops. Seven stops and k = 3 make 21 additions, the largest ring up to 22 billion.',
      idea: 'Stand at each stop once and walk `k` stops ahead, adding up as you go. When you step beyond the last stop, go on with the first one.',
      right: 'This is the task, word for word. The walk begins one stop after the sign, so the sign’s own stop is left out. As `k` is smaller than the number of stops, no stop is met twice.',
      use: 'For a small `k`. It needs no memory besides the answer.',
      views: { ring: { type: 'graph', directed: true, label: 'people waiting' }, signs: { type: 'row', label: 'numbers on the signs' } },
      *steps({ waiting, k }) {
        const n = waiting.length, signs = Array(n).fill(null)
        yield { at: 'begin', say: `Each of the ${stopsOf(n)} gets a sign that looks ${k} ahead.`, vars: { k }, ring: circle(waiting), signs: { cells: [...signs] } }
        for (let i = 0; i < n; i++) {
          const next = ahead(n, i, k).map((j) => waiting[j])
          signs[i] = sumOf(next)
          yield { at: ['walk', 'note'], say: `Stop ${i}, counted from 0: ${next.length > 1 ? `${plus(next)} = ${signs[i]}` : `the next stop has ${signs[i]}`}.${i + k >= n && i + k - 1 < n ? ' The walk goes over the seam, from the last stop to the first.' : ''}`, vars: { k, i, total: signs[i] }, ring: { ...circle(waiting), tone: { now: [i], pair: ahead(n, i, k) }, paths: { pair: way(n, i, k) } }, signs: { cells: [...signs], tone: { good: [i] } } }
        }
        yield { at: 'end', say: 'All signs are written.', vars: { k }, ring: circle(waiting), signs: { cells: [...signs] } }
        return signs
      },
      code: {
        python: `
def next_stops(waiting, k):
    n, signs = len(waiting), []                      #@ begin
    for i in range(n):
        total = 0                                    #@ walk
        for step in range(1, k + 1):                 #@ walk
            total += waiting[(i + step) % n]         #@ walk
        signs.append(total)                          #@ note
    return signs                                     #@ end
`,
        js: `
function nextStops(waiting, k) {
  const n = waiting.length, signs = [];              //@ begin
  for (let i = 0; i < n; i++) {
    let total = 0;                                   //@ walk
    for (let step = 1; step <= k; step++) {          //@ walk
      total += waiting[(i + step) % n];              //@ walk
    }
    signs.push(total);                               //@ note
  }
  return signs;                                      //@ end
}
`,
        java: `
class Solution {
  static int[] nextStops(int[] waiting, int k) {
    int n = waiting.length;                          //@ begin
    int[] signs = new int[n];                        //@ begin
    for (int i = 0; i < n; i++) {
      int total = 0;                                 //@ walk
      for (int step = 1; step <= k; step++) {        //@ walk
        total += waiting[(i + step) % n];            //@ walk
      }
      signs[i] = total;                              //@ note
    }
    return signs;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> nextStops(const vector<int>& waiting, int k) {
  int n = waiting.size();                            //@ begin
  vector<int> signs;                                 //@ begin
  for (int i = 0; i < n; i++) {
    int total = 0;                                   //@ walk
    for (int step = 1; step <= k; step++) {          //@ walk
      total += waiting[(i + step) % n];              //@ walk
    }
    signs.push_back(total);                          //@ note
  }
  return signs;                                      //@ end
}
`,
      },
    },
    {
      id: 'sums-from-the-start',
      name: 'Subtract two sums from the start',
      time: 'O(n)', space: 'O(n)',
      cost: 'One pass for the sums, one for the signs. Each sign takes a subtraction, or two and an addition at the seam.',
      idea: [
        'Write down for each place how many people wait at all stops in front of it. The people on a stretch are then the difference of two of these sums.',
        'If the stretch runs over the end of the list, it consists of two parts: from the next stop to the end, and from the first stop on. Each part is a difference again.',
      ],
      right: 'The sum up to the end of a stretch holds everything up to its beginning as well. Taking that away leaves exactly the stretch. Over the seam the two parts have no stop in common, because `k` is smaller than the number of stops, so their sums may be added.',
      use: 'When different signs look different distances ahead. The sums are made once and answer every distance.',
      views: { waiting: { type: 'row', label: 'people waiting' }, before: { type: 'row', label: 'people in front of each place' }, signs: { type: 'row', label: 'numbers on the signs' } },
      *steps({ waiting, k }) {
        const n = waiting.length, before = [0], signs = Array(n).fill(null)
        for (const people of waiting) before.push(before.at(-1) + people)
        yield { at: 'sums', say: `Add up once from the front. The last number, ${before[n]}, is everybody.`, vars: { k }, waiting: { cells: waiting }, before: { cells: before }, signs: { cells: [...signs] } }
        for (let i = 0; i < n; i++) {
          const last = i + k, over = last >= n
          signs[i] = over ? before[n] - before[i + 1] + before[last - n + 1] : before[last + 1] - before[i + 1]
          yield { at: over ? 'across' : 'inside', say: over ? (i === n - 1 ? `Behind the last stop nothing is left, so only the first ${stopsOf(k)}: ${before[k]}.` : `${before[n]} − ${before[i + 1]} up to the end, and ${before[last - n + 1]} at the front: ${signs[i]}.`) : `${before[last + 1]} people up to the last of the ${k === 1 ? 'one stop' : `${k} stops`}, ${before[i + 1]} of them too early: ${signs[i]}.`, vars: { k, i }, waiting: { cells: waiting, tone: { now: [i], pair: ahead(n, i, k) } }, before: { cells: before, tone: over ? { good: [n, last - n + 1], bad: i === n - 1 ? [] : [i + 1] } : { good: [last + 1], bad: [i + 1] } }, signs: { cells: [...signs], tone: { good: [i] } } }
        }
        yield { at: 'end', say: 'All signs are written.', vars: { k }, waiting: { cells: waiting }, before: { cells: before }, signs: { cells: [...signs] } }
        return signs
      },
      code: {
        python: `
def next_stops(waiting, k):
    n, before = len(waiting), [0]                    #@ sums
    for people in waiting:                           #@ sums
        before.append(before[-1] + people)           #@ sums
    signs = []                                       #@ sums
    for i in range(n):
        last = i + k
        if last < n:
            signs.append(before[last + 1] - before[i + 1])   #@ inside
        else:
            rest = before[n] - before[i + 1]         #@ across
            signs.append(rest + before[last - n + 1])        #@ across
    return signs                                     #@ end
`,
        js: `
function nextStops(waiting, k) {
  const n = waiting.length, before = [0], signs = [];  //@ sums
  for (const people of waiting) before.push(before[before.length - 1] + people);  //@ sums
  for (let i = 0; i < n; i++) {
    const last = i + k;
    if (last < n) {
      signs.push(before[last + 1] - before[i + 1]);  //@ inside
    } else {
      const rest = before[n] - before[i + 1];        //@ across
      signs.push(rest + before[last - n + 1]);       //@ across
    }
  }
  return signs;                                      //@ end
}
`,
        java: `
class Solution {
  static int[] nextStops(int[] waiting, int k) {
    int n = waiting.length;                          //@ sums
    int[] before = new int[n + 1], signs = new int[n];  //@ sums
    for (int i = 0; i < n; i++) before[i + 1] = before[i] + waiting[i];  //@ sums
    for (int i = 0; i < n; i++) {
      int last = i + k;
      if (last < n) {
        signs[i] = before[last + 1] - before[i + 1]; //@ inside
      } else {
        int rest = before[n] - before[i + 1];        //@ across
        signs[i] = rest + before[last - n + 1];      //@ across
      }
    }
    return signs;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> nextStops(const vector<int>& waiting, int k) {
  int n = waiting.size();                            //@ sums
  vector<int> before(n + 1, 0), signs(n);            //@ sums
  for (int i = 0; i < n; i++) before[i + 1] = before[i] + waiting[i];  //@ sums
  for (int i = 0; i < n; i++) {
    int last = i + k;
    if (last < n) {
      signs[i] = before[last + 1] - before[i + 1];   //@ inside
    } else {
      int rest = before[n] - before[i + 1];          //@ across
      signs[i] = rest + before[last - n + 1];        //@ across
    }
  }
  return signs;                                      //@ end
}
`,
      },
    },
    {
      id: 'move-the-view',
      name: 'Move the view along with the tram',
      time: 'O(n)', space: 'O(1)',
      cost: 'k additions for the first sign, then one addition and one subtraction for each other one. How large k is makes no difference.',
      idea: [
        'Work out the first sign by adding. When the tram gets to the next stop, its view changes at two places only: the stop where it is now drops out, and one new stop comes in far ahead.',
        'The new stop is `k` places further on. If that is beyond the last one, the remainder of the division by `n` leads back to the front.',
      ],
      right: 'From stop i − 1 the view reaches from i to i + k − 1, from stop i it reaches from i + 1 to i + k. All stops in between are the same. So taking out stop i and putting in stop i + k turns the one sum into the other, and the first sum was right.',
      use: 'The way to keep, for every sum or count over a fixed number of neighbours, in a ring as well as in a row.',
      views: { ring: { type: 'graph', directed: true, label: 'people waiting' }, signs: { type: 'row', label: 'numbers on the signs' } },
      *steps({ waiting, k }) {
        const n = waiting.length, signs = Array(n).fill(null), first = ahead(n, 0, k).map((j) => waiting[j])
        let total = sumOf(first)
        signs[0] = total
        yield { at: 'first', say: `The first sign has to be added up: ${first.length > 1 ? `${plus(first)} = ${total}` : `only ${total}`}.`, vars: { k, total }, ring: { ...circle(waiting), tone: { now: [0], pair: ahead(n, 0, k) }, paths: { pair: way(n, 0, k) } }, signs: { cells: [...signs], tone: { good: [0] } } }
        for (let i = 1; i < n; i++) {
          const come = (i + k) % n, was = total
          total += waiting[come] - waiting[i]
          signs[i] = total
          yield { at: 'move', say: `The tram is at stop ${i} now, counted from 0. Out goes its ${waiting[i]}, in comes the ${waiting[come]} of stop ${come}: ${was} − ${waiting[i]} + ${waiting[come]} = ${total}.`, vars: { k, total }, ring: { ...circle(waiting), tone: { bad: [i], pair: ahead(n, i, k).filter((j) => j !== come), good: [come] }, paths: { pair: way(n, i, k) } }, signs: { cells: [...signs], tone: { good: [i] } } }
        }
        yield { at: 'end', say: 'Once around the ring, and all signs are written.', vars: { k }, ring: circle(waiting), signs: { cells: [...signs] } }
        return signs
      },
      code: {
        python: `
def next_stops(waiting, k):
    n = len(waiting)                                 #@ first
    total = sum(waiting[1:k + 1])                    #@ first
    signs = [total]                                  #@ first
    for i in range(1, n):
        total += waiting[(i + k) % n] - waiting[i]   #@ move
        signs.append(total)                          #@ move
    return signs                                     #@ end
`,
        js: `
function nextStops(waiting, k) {
  const n = waiting.length;                          //@ first
  let total = 0;                                     //@ first
  for (let i = 1; i <= k; i++) total += waiting[i];  //@ first
  const signs = [total];                             //@ first
  for (let i = 1; i < n; i++) {
    total += waiting[(i + k) % n] - waiting[i];      //@ move
    signs.push(total);                               //@ move
  }
  return signs;                                      //@ end
}
`,
        java: `
class Solution {
  static int[] nextStops(int[] waiting, int k) {
    int n = waiting.length, total = 0;               //@ first
    int[] signs = new int[n];                        //@ first
    for (int i = 1; i <= k; i++) total += waiting[i];  //@ first
    signs[0] = total;                                //@ first
    for (int i = 1; i < n; i++) {
      total += waiting[(i + k) % n] - waiting[i];    //@ move
      signs[i] = total;                              //@ move
    }
    return signs;                                    //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> nextStops(const vector<int>& waiting, int k) {
  int n = waiting.size(), total = 0;                 //@ first
  for (int i = 1; i <= k; i++) total += waiting[i];  //@ first
  vector<int> signs = {total};                       //@ first
  for (int i = 1; i < n; i++) {
    total += waiting[(i + k) % n] - waiting[i];      //@ move
    signs.push_back(total);                          //@ move
  }
  return signs;                                      //@ end
}
`,
      },
    },
  ],
  wrong: [
    {
      name: 'Ends at the last stop',
      js: `
function nextStops(waiting, k) {
  const n = waiting.length, before = [0];
  for (const people of waiting) before.push(before[before.length - 1] + people);
  return waiting.map((_, i) => before[Math.min(n, i + k + 1)] - before[i + 1]);
}
`,
    },
    {
      name: 'Counts the stop itself',
      js: `
function nextStops(waiting, k) {
  const n = waiting.length, signs = [];
  let total = 0;
  for (let i = 0; i < k; i++) total += waiting[i];
  for (let i = 0; i < n; i++) {
    signs.push(total);
    total += waiting[(i + k) % n] - waiting[i];
  }
  return signs;
}
`,
    },
    {
      name: 'Writes into the list it still reads',
      js: `
function nextStops(waiting, k) {
  const n = waiting.length, signs = [...waiting];
  let total = 0;
  for (let i = 1; i <= k; i++) total += signs[i];
  signs[0] = total;
  for (let i = 1; i < n; i++) {
    total += signs[(i + k) % n] - signs[i];
    signs[i] = total;
  }
  return signs;
}
`,
    },
    {
      name: 'Takes out the stop before',
      js: `
function nextStops(waiting, k) {
  const n = waiting.length;
  let total = 0;
  for (let i = 1; i <= k; i++) total += waiting[i];
  const signs = [total];
  for (let i = 1; i < n; i++) {
    total += waiting[(i + k) % n] - waiting[i - 1];
    signs.push(total);
  }
  return signs;
}
`,
    },
    {
      name: 'Goes on with the second stop',
      js: `
function nextStops(waiting, k) {
  const n = waiting.length, before = [0];
  for (const people of waiting) before.push(before[before.length - 1] + people);
  return waiting.map((_, i) => {
    if (i + k < n) return before[i + k + 1] - before[i + 1];
    return before[n] - before[i + 1] + before[i + k - n + 2] - before[1];
  });
}
`,
    },
    {
      name: 'Looks back instead of ahead',
      js: `
function nextStops(waiting, k) {
  const n = waiting.length, signs = [];
  let total = 0;
  for (let i = n - k; i < n; i++) total += waiting[i];
  for (let i = 0; i < n; i++) {
    signs.push(total);
    total += waiting[i] - waiting[(i - k + n) % n];
  }
  return signs;
}
`,
    },
  ],
  mistakes: [
    { title: 'Stopping at the end of the list', text: 'The ring has a seam where the list ends, but the tram does not notice it. The last `k` signs all look over it. Take the place modulo `n`, then it closes by itself.', wrong: 'Ends at the last stop', shows: { waiting: [90, 0, 0, 0, 0], k: 2 } },
    { title: 'Counting your own stop', text: 'The view begins one stop further on. Look at a small case: with two stops and `k` = 1 each sign has to show the number of the **other** stop.', wrong: 'Counts the stop itself', shows: { waiting: [4, 9], k: 1 } },
    { title: 'Writing over what is still needed', text: 'The last signs read the first values of the list. If the signs are written into the same list, those values are gone by then. Use a list of its own for the answer.', wrong: 'Writes into the list it still reads', shows: { waiting: [1, 2, 4, 8], k: 2 } },
    { title: 'Taking out the wrong stop', text: 'The view of the sign before began at the stop where you are now. So this stop leaves the sum, not the one where the last sign stands.', wrong: 'Takes out the stop before', shows: { waiting: [9, 1, 1, 1, 1, 1], k: 2 } },
  ],
  questions: [
    { q: 'How do I look back instead of ahead?', a: 'The `k` stops before stop `i` are the `k` stops after stop `i − k − 1`. So the same numbers are on the signs, only moved on by `k + 1` places.' },
    { q: 'Can the answer be written into the list itself?', a: 'Yes, if you keep copies of the first `k` values, because only these are read after they have been written over. That needs `k` extra places instead of `n`.' },
    { q: 'What if k may be larger than the number of stops?', a: 'Then the tram goes round several times. Each full round adds everybody, `k / n` rounds in whole numbers, and only the remainder of `k` is left for the window.' },
    { q: 'Is the remainder slow?', a: 'A division costs a little more than an addition. For this size it does not matter. Without it, compare with `n` and set the place back to 0 when it is reached.' },
  ],
  related: ['largest-sum-of-k-neighbours', 'bring-all-ones-together-in-a-ring', 'average-of-the-last-k', 'largest-sum-in-a-ring'],
}
