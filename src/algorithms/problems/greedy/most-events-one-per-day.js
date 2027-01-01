const NAMES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const words = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`)
const are = (list) => `${words(list)} ${list.length === 1 ? 'is' : 'are'}`
const showsOf = (shows) => shows.map(([first, last], i) => ({ first, last, name: NAMES[i] ?? `${i}` }))
// A day is as wide as one unit, with its number in the middle.
const barsOf = (list) => list.map(({ first, last, name }) => [first - 0.5, last + 0.5, `${name}: ${first === last ? first : `${first} – ${last}`}`])
const all = (list) => list.map((_, i) => i)

export default {
  rank: 543,
  title: 'See as many exhibitions as possible',
  also: ['most events, one per day', 'maximum number of events that can be attended', 'unit tasks with a first and a last day'],
  level: 'medium',
  sections: ['heaps'],
  tags: ['greedy', 'intervals', 'heap', 'sorting'],
  topics: ['greedy-intervals', 'heaps', 'sorting'],
  about: 'Each exhibition is open for some days, and you have time for one a day. Which one do you see today, and which can wait?',

  task: [
    'A town is full of small exhibitions. Each of the `shows` is a pair `[first, last]`: the first and the last day on which it is open, both included. A visit takes the whole day, so you can see only one exhibition a day.',
    'One day is enough for each, it does not matter which one, as long as the exhibition is open. Nobody goes to the same one twice. Return the largest number of exhibitions that you can see.',
  ],
  call: {
    name: 'mostVisits',
    takes: { shows: { type: 'int[][]', label: 'Exhibitions', min: 1, max: 100000, least: 1, upTo: 20000, most: 8 } },
    gives: 'int',
    valid({ shows }) {
      const odd = shows.find((x) => x.length !== 2 || x[0] > x[1])
      if (odd) return `[${odd.join(', ')}] is no exhibition. Write two days, the first one and the last one.`
    },
  },
  examples: [
    { in: { shows: [[1, 2], [4, 7], [1, 4], [1, 1], [2, 3], [7, 7], [3, 3]] }, out: 6, why: 'All but one. On day 6 there is nothing left to see, but on days 1 to 3 there is too much.' },
    { in: { shows: [[1, 2], [1, 2], [1, 2]] }, out: 2, why: 'Three exhibitions, but only two days.' },
    { in: { shows: [[2, 5], [2, 2], [4, 4]] }, out: 3, why: 'On day 2 see the one that closes that evening. The first one has time until day 5.' },
  ],
  limits: [
    { is: '1 to 20,000 exhibitions', so: 'Trying out plans is hopeless: for each exhibition any of its days could be the right one.' },
    { is: 'Days from 1 to 100,000', so: 'Looking at all exhibitions on every day can take 2 billion steps. And on many days there may be nothing open.' },
  ],
  hints: [
    'Put yourself in the first day. Several exhibitions are open. For which of them would it be the greatest pity not to go today?',
    'What you skip today, you can see later only if it is still open. So among those open today, look at their last days, not at how long they are or when they began.',
    'The choice changes from day to day: new ones open, others close. A store that always has the earliest last day on top saves looking at all of them.',
  ],
  asks: {
    views: { shows: { type: 'intervals', label: 'when each exhibition is open' }, plan: { type: 'map', label: 'which day, which exhibition' } },
    *steps({ shows }) {
      const list = showsOf(shows), draw = (say, tone = {}, pairs = [], at = {}) => ({ say, shows: { bars: barsOf(list), tone, at }, plan: { pairs, tone: { good: pairs.map((p) => p[0]) } } })
      yield draw('Seven exhibitions. C, for example, is open on days 1, 2, 3 and 4. D is there on day 1 only.', { now: [2, 3] })
      yield draw('One visit a day, and one day is enough for each. If you see C on day 1, you are done with C.', { good: [2] }, [[1, 'C']], { day: 1 })
      yield draw('But then D is lost, because it closes that evening. C would still be open on day 2.', { good: [2], bad: [3] }, [[1, 'C']], { day: 1 })
      yield draw('Days 1, 2 and 3 are for A, C, D, E and G. A, D, E and G are open on no other days. So one of these four has to be left out.', { bad: [0, 3, 4, 6], pair: [2] })
      yield draw('Six work, for example like this. On day 6 only B is open, and B has been seen already. The answer is 6.', { good: [0, 1, 2, 3, 4, 5], bad: [6] }, [[1, 'D'], [2, 'A'], [3, 'E'], [4, 'C'], [5, 'B'], [7, 'F']])
    },
  },
  cases: [
    { name: 'One exhibition, one day', in: { shows: [[3, 3]] } },
    { name: 'All on the same day', in: { shows: [[2, 2], [2, 2], [2, 2]] } },
    { name: 'One after the other', in: { shows: [[1, 1], [2, 2], [3, 3], [4, 4]] } },
    { name: 'All open early, closing one by one', in: { shows: [[1, 4], [1, 1], [1, 3], [1, 2]] } },
    { name: 'A long break', in: { shows: [[1, 2], [90, 95], [1, 2], [90, 90]] } },
    { name: 'A long one that opened first', in: { shows: [[1, 5], [2, 2], [3, 3], [1, 1], [4, 4]] } },
    { name: 'Short ones that can wait', in: { shows: [[1, 3], [2, 4], [2, 3], [1, 3], [3, 4]] } },
    { name: 'Enough days for all, in the right order', in: { shows: [[7, 7], [7, 8], [6, 6], [6, 9], [7, 10]] } },
    { name: 'Two gone in one night', in: { shows: [[1, 2], [1, 2], [1, 2], [1, 2], [2, 6]] } },
    { name: 'The first and the last day there is', in: { shows: [[1, 100000], [100000, 100000], [99999, 100000]] } },
  ],
  large: [1000, 20000],
  random(r, n = null) {
    if (n) return { shows: r.list(n, () => { const a = r.int(1, n); return [a, Math.min(100000, a + (r.chance(0.5) ? r.int(0, 5) : r.int(0, 500)))] }) }
    return { shows: r.list(r.int(4, 8), () => { const a = r.int(1, 7); return [a, a + r.pick([0, 0, 1, 1, 2, 3, 5])] }) }
  },
  worst: (n) => ({ shows: Array.from({ length: n }, (_, i) => [1, 1 + ((i * 7919) % n)]) }),

  approaches: [
    {
      id: 'closes-first',
      name: 'Every day, see the one that closes first',
      time: 'O(n · d)', space: 'O(n)', growth: false,
      cost: 'On each of the d days all n exhibitions are looked at to find those that are open and not seen yet.',
      idea: [
        'Go from day to day. Look at all exhibitions that are open today and that you have not seen yet, and take the one whose last day comes first. The others are open at least as long, so they can wait better.',
        'If nothing is open, the day is free. What closes without a visit is lost, but then every day on which it was open was used for something that closed no later.',
      ],
      right: [
        'Take any best plan. Say that today A closes first of all that are open, but the plan sees B. If A is not in the plan at all, put it in the place of B: just as many visits.',
        'If A comes later in the plan, **swap** the two. A is open today. And on the later day B is open too, because it closes no earlier than A. So nothing is lost by seeing A today. The same goes for tomorrow and for each day after it.',
      ],
      use: 'For a holiday plan by hand, or with a few hundred days and exhibitions.',
      views: { shows: { type: 'intervals', label: 'when each exhibition is open' }, plan: { type: 'map', label: 'which day, which exhibition' } },
      *steps({ shows }) {
        const list = showsOf(shows), seen = [], missed = [], pairs = [], end = Math.max(...list.map((s) => s.last))
        const draw = (at, say, day, tone = {}, today = null) => ({ at, say, vars: { visits: pairs.length }, shows: { bars: barsOf(list), tone: { kept: seen.filter((i) => i !== tone.good?.[0]), bad: [...missed], ...tone }, at: { day } }, plan: { pairs: [...pairs], tone: { good: today ? [today] : [] } } })
        yield draw('start', `Looked for is the largest number of visits. Go from day 1 to day ${end}, the last day on which anything is open.`, null)
        for (let day = 1; day <= end; day++) {
          const closed = all(list).filter((i) => list[i].last < day && !seen.includes(i) && !missed.includes(i))
          missed.push(...closed)
          const lost = closed.length ? `${words(closed.map((i) => list[i].name))} closed without a visit. ` : ''
          const open = all(list).filter((i) => !seen.includes(i) && list[i].first <= day && day <= list[i].last)
          if (!open.length) {
            const next = Math.min(end + 1, ...all(list).filter((i) => list[i].first > day).map((i) => list[i].first))
            yield draw(['open', 'found'], `${lost}${next > day + 1 ? `Days ${day} to ${next - 1}` : `Day ${day}`}: nothing is open that you have not seen. ${next > day + 1 ? 'They stay' : 'It stays'} free.`, day)
            day = next - 1
            continue
          }
          const best = open.reduce((a, b) => (list[b].last < list[a].last ? b : a)), rest = open.filter((i) => i !== best), { name, last } = list[best]
          seen.push(best); pairs.push([day, name])
          const same = open.filter((i) => list[i].last === last).map((i) => list[i].name)
          yield draw(['look', 'visit'], `${lost}Day ${day}: ${rest.length ? `${are(open.map((i) => list[i].name))} open. ${same.length > 1 ? `${words(same)} close first, on day ${last}. Either will do.` : `${name} closes first, ${last === day ? 'today' : `on day ${last}`}. The ${rest.length === 1 ? 'other is' : 'others are'} open longer and can wait.`}` : `only ${name} is open and not seen yet.`} See ${name}.`, day, { good: [best], pair: rest }, day)
        }
        missed.push(...all(list).filter((i) => !seen.includes(i) && !missed.includes(i)))
        yield draw('end', `${pairs.length} of ${list.length} exhibitions are seen. ${missed.length ? `Only ${words(missed.map((i) => list[i].name))} could not be reached. ` : ''}The answer is ${pairs.length}.`, null, { good: [...seen], kept: [] })
        return pairs.length
      },
      code: {
        python: `
def most_visits(shows):
    seen = [False] * len(shows)                              #@ start
    visits = 0                                               #@ start
    for day in range(1, max(last for _, last in shows) + 1):
        best = -1
        for i, (first, last) in enumerate(shows):
            if not seen[i] and first <= day <= last:         #@ open
                if best < 0 or last < shows[best][1]:        #@ look
                    best = i
        if best >= 0:                                        #@ found
            seen[best] = True                                #@ visit
            visits += 1                                      #@ visit
    return visits                                            #@ end
`,
        js: `
function mostVisits(shows) {
  const seen = new Array(shows.length).fill(false);          //@ start
  const end = shows.reduce((m, show) => Math.max(m, show[1]), 0);
  let visits = 0;                                            //@ start
  for (let day = 1; day <= end; day++) {
    let best = -1;
    for (let i = 0; i < shows.length; i++) {
      const [first, last] = shows[i];
      if (seen[i] || day < first || day > last) continue;    //@ open
      if (best < 0 || last < shows[best][1]) best = i;       //@ look
    }
    if (best >= 0) {                                         //@ found
      seen[best] = true;                                     //@ visit
      visits++;                                              //@ visit
    }
  }
  return visits;                                             //@ end
}
`,
        java: `
class Solution {
  static int mostVisits(int[][] shows) {
    boolean[] seen = new boolean[shows.length];              //@ start
    int end = 0, visits = 0;                                 //@ start
    for (int[] show : shows) end = Math.max(end, show[1]);
    for (int day = 1; day <= end; day++) {
      int best = -1;
      for (int i = 0; i < shows.length; i++) {
        if (seen[i] || day < shows[i][0] || day > shows[i][1]) continue;   //@ open
        if (best < 0 || shows[i][1] < shows[best][1]) best = i;          //@ look
      }
      if (best >= 0) {                                       //@ found
        seen[best] = true;                                   //@ visit
        visits++;                                            //@ visit
      }
    }
    return visits;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <vector>
using namespace std;

int mostVisits(const vector<vector<int>>& shows) {
  int n = shows.size(), end = 0, visits = 0;                 //@ start
  vector<bool> seen(n, false);                               //@ start
  for (auto& show : shows) end = max(end, show[1]);
  for (int day = 1; day <= end; day++) {
    int best = -1;
    for (int i = 0; i < n; i++) {
      if (seen[i] || day < shows[i][0] || day > shows[i][1]) continue;   //@ open
      if (best < 0 || shows[i][1] < shows[best][1]) best = i;            //@ look
    }
    if (best >= 0) {                                         //@ found
      seen[best] = true;                                     //@ visit
      visits++;                                              //@ visit
    }
  }
  return visits;                                             //@ end
}
`,
      },
    },
    {
      id: 'open-ones-in-a-heap',
      name: 'Keep the open ones in a heap',
      time: 'O(n log n)', space: 'O(n)',
      cost: 'The list is sorted once. Each exhibition goes into the heap once and comes out once, with about log n steps each time.',
      idea: [
        'The rule stays the same. But you need not look at all of them each day: sort by the first day, and put an exhibition into a **heap** on the day it opens. The heap always has the earliest last day on top, and that is the one to see.',
        'Before each visit, throw out what is on top but closed already. If the heap is empty, jump to the day on which the next one opens. That day lies ahead, because all that opened earlier have been in the heap. So free days cost nothing.',
      ],
      right: 'On each day the heap holds all that have opened and not been seen. After the closed ones on top are gone, the one on top is open, and no other open one closes earlier. So it is the same choice as in the first solution. A day is skipped only when nothing is open on it that you have not seen.',
      use: 'The usual way. With computers and urgent jobs in place of days and exhibitions it is known as "earliest deadline first".',
      views: { shows: { type: 'intervals', label: 'exhibitions, sorted by their first day' }, heap: { type: 'heap', label: 'open ones, with their last day' }, plan: { type: 'map', label: 'which day, which exhibition' } },
      *steps({ shows }) {
        const list = showsOf(shows).sort((a, b) => a.first - b.first), n = list.length, heap = [], seen = [], missed = [], pairs = []
        const less = (a, b) => list[heap[a]].last < list[heap[b]].last, swap = (a, b) => { [heap[a], heap[b]] = [heap[b], heap[a]] }
        const push = (x) => { let i = heap.push(x) - 1; while (i > 0 && less(i, (i - 1) >> 1)) { swap(i, (i - 1) >> 1); i = (i - 1) >> 1 } }
        const pop = () => { const top = heap[0], last = heap.pop(); if (!heap.length) return top; heap[0] = last; for (let i = 0; ;) { let kid = 2 * i + 1; if (kid + 1 < heap.length && less(kid + 1, kid)) kid++; if (kid >= heap.length || !less(kid, i)) return top; swap(i, kid); i = kid } }
        let day = 1, i = 0
        const draw = (at, say, tone = {}, mark = {}, today = null, now = day) => ({
          at, say, vars: { visits: pairs.length },
          shows: { bars: barsOf(list), tone: { kept: seen.filter((k) => k !== tone.good?.[0]), bad: [...missed], pair: heap.filter((k) => !Object.values(tone).flat().includes(k)), ...tone }, at: { day: now } },
          heap: { cells: heap.map((k) => `${list[k].name} ${list[k].last}`), tone: mark }, plan: { pairs: [...pairs], tone: { good: today ? [today] : [] } },
        })
        yield draw('sort', 'Looked for is the largest number of visits. Sort the exhibitions by the day on which they open. The heap is empty.', {}, {}, null, null)
        while (i < n || heap.length) {
          const jump = !heap.length && list[i].first > day, from = day
          if (jump) day = list[i].first
          const fresh = []
          while (i < n && list[i].first <= day) { push(i); fresh.push(i++) }
          if (fresh.length) yield draw(jump ? ['jump', 'open'] : 'open', `${jump ? `Nothing is waiting, so jump from day ${from} to day ${day}. ` : `Day ${day}: `}${words(fresh.map((k) => list[k].name))} ${fresh.length === 1 ? `opens and goes into the heap. Its last day is ${list[fresh[0]].last}` : 'open and go into the heap. The earliest last day comes to the top'}.`, { now: fresh }, { now: fresh.map((k) => heap.indexOf(k)) })
          while (heap.length && list[heap[0]].last < day) {
            const k = heap[0]
            missed.push(k)
            yield draw('drop', `Day ${day}: ${list[k].name} is on top, but its last day was ${list[k].last}. It is too late for ${list[k].name}, throw it out.`, { bad: [...missed] }, { bad: [0] })
            pop()
          }
          if (!heap.length) continue
          const k = heap[0], { name, last } = list[k]
          pairs.push([day, name]); seen.push(k)
          yield draw('visit', `Day ${day}: ${name} is on top, so none that is open closes before day ${last}. See ${name} and take it out.`, { good: [k] }, { good: [0] }, day)
          pop(); day++
        }
        yield draw('end', `The heap is empty, and no more will open. ${pairs.length} of ${n} exhibitions are seen, so the answer is ${pairs.length}.`, { good: [...seen], kept: [] }, {}, null, null)
        return pairs.length
      },
      code: {
        python: `
from heapq import heappush, heappop

def most_visits(shows):
    shows = sorted(shows)                                    #@ sort
    heap = []
    visits = i = day = 0
    while i < len(shows) or heap:
        if not heap:
            day = shows[i][0]                                #@ jump
        while i < len(shows) and shows[i][0] <= day:         #@ open
            heappush(heap, shows[i][1])                      #@ open
            i += 1
        while heap and heap[0] < day:                        #@ drop
            heappop(heap)                                    #@ drop
        if heap:
            heappop(heap)                                    #@ visit
            visits += 1                                      #@ visit
            day += 1                                         #@ visit
    return visits                                            #@ end
`,
        js: `
function mostVisits(shows) {
  const sorted = [...shows].sort((a, b) => a[0] - b[0]);     //@ sort
  const heap = [];
  let visits = 0, i = 0, day = 0;
  while (i < sorted.length || heap.length) {
    if (!heap.length) day = sorted[i][0];                    //@ jump
    while (i < sorted.length && sorted[i][0] <= day) {       //@ open
      push(heap, sorted[i++][1]);                            //@ open
    }
    while (heap.length && heap[0] < day) pop(heap);          //@ drop
    if (heap.length) {
      pop(heap);                                             //@ visit
      visits++;                                              //@ visit
      day++;                                                 //@ visit
    }
  }
  return visits;                                             //@ end
}

function push(heap, x) {
  let i = heap.push(x) - 1;
  while (i > 0 && heap[i] < heap[(i - 1) >> 1]) {
    const up = (i - 1) >> 1;
    [heap[i], heap[up]] = [heap[up], heap[i]];
    i = up;
  }
}

function pop(heap) {
  const top = heap[0], last = heap.pop();
  if (!heap.length) return top;
  heap[0] = last;
  let i = 0;
  while (true) {
    let child = 2 * i + 1;
    if (child + 1 < heap.length && heap[child + 1] < heap[child]) child++;
    if (child >= heap.length || heap[child] >= heap[i]) return top;
    [heap[i], heap[child]] = [heap[child], heap[i]];
    i = child;
  }
}
`,
        java: `
import java.util.*;

class Solution {
  static int mostVisits(int[][] shows) {
    int[][] sorted = shows.clone();
    Arrays.sort(sorted, (a, b) -> a[0] - b[0]);              //@ sort
    PriorityQueue<Integer> heap = new PriorityQueue<>();
    int n = sorted.length, visits = 0, i = 0, day = 0;
    while (i < n || !heap.isEmpty()) {
      if (heap.isEmpty()) day = sorted[i][0];                //@ jump
      while (i < n && sorted[i][0] <= day) {                 //@ open
        heap.add(sorted[i++][1]);                            //@ open
      }
      while (!heap.isEmpty() && heap.peek() < day) {         //@ drop
        heap.poll();                                         //@ drop
      }
      if (!heap.isEmpty()) {
        heap.poll();                                         //@ visit
        visits++;                                            //@ visit
        day++;                                               //@ visit
      }
    }
    return visits;                                           //@ end
  }
}
`,
        cpp: `
#include <algorithm>
#include <functional>
#include <queue>
#include <vector>
using namespace std;

int mostVisits(vector<vector<int>> shows) {
  sort(shows.begin(), shows.end());                          //@ sort
  priority_queue<int, vector<int>, greater<int>> heap;
  int n = shows.size(), visits = 0, i = 0, day = 0;
  while (i < n || !heap.empty()) {
    if (heap.empty()) day = shows[i][0];                     //@ jump
    while (i < n && shows[i][0] <= day) {                    //@ open
      heap.push(shows[i++][1]);                              //@ open
    }
    while (!heap.empty() && heap.top() < day) heap.pop();    //@ drop
    if (!heap.empty()) {
      heap.pop();                                            //@ visit
      visits++;                                              //@ visit
      day++;                                                 //@ visit
    }
  }
  return visits;                                             //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Goes to whichever opened first',
      js: `
function mostVisits(shows) {
  const seen = shows.map(() => false);
  const end = shows.reduce((m, show) => Math.max(m, show[1]), 0);
  let visits = 0;
  for (let day = 1; day <= end; day++) {
    let best = -1;
    shows.forEach(([first, last], i) => {
      if (!seen[i] && first <= day && day <= last && (best < 0 || first < shows[best][0])) best = i;
    });
    if (best >= 0) { seen[best] = true; visits++; }
  }
  return visits;
}
`,
    },
    {
      name: 'Plans the shortest ones first',
      js: `
function mostVisits(shows) {
  const sorted = [...shows].sort((a, b) => a[1] - a[0] - b[1] + b[0]), used = new Set();
  for (const [first, last] of sorted) {
    let day = first;
    while (day <= last && used.has(day)) day++;
    if (day <= last) used.add(day);
  }
  return used.size;
}
`,
    },
    {
      name: 'Counts the days on which something is open',
      js: `
function mostVisits(shows) {
  const days = new Set();
  for (const [first, last] of shows) for (let d = first; d <= last && days.size < shows.length; d++) days.add(d);
  return Math.min(days.size, shows.length);
}
`,
    },
    {
      name: 'Lets an exhibition block all of its days',
      js: `
function mostVisits(shows) {
  let visits = 0, end = 0;
  for (const [first, last] of [...shows].sort((a, b) => a[1] - b[1])) {
    if (first > end) { visits++; end = last; }
  }
  return visits;
}
`,
    },
  ],
  mistakes: [
    { title: 'Going to whichever opened first', text: 'What has been open for long is not what closes first. On day 1 A, C and D open together, and a plan that takes A misses D for good. Look at the end, not at the beginning.', wrong: 'Goes to whichever opened first', shows: { shows: [[1, 2], [4, 7], [1, 4], [1, 1], [2, 3], [7, 7], [3, 3]] } },
    { title: 'Giving a day to the shortest ones first', text: 'A short one sounds urgent. But it may be open late, or take the last day of another one although it had a second day to offer. What counts is what is open **today** and when it closes.', wrong: 'Plans the shortest ones first', shows: { shows: [[1, 2], [4, 7], [1, 4], [1, 1], [2, 3], [7, 7], [3, 3]] } },
    { title: 'Counting days in place of planning', text: 'Seven days with something open and seven exhibitions, but still not seven visits. On day 6 only one is open that has been seen before, and early on there are more than there are days.', wrong: 'Counts the days on which something is open', shows: { shows: [[1, 2], [4, 7], [1, 4], [1, 1], [2, 3], [7, 7], [3, 3]] } },
    { title: 'Treating it as ranges that must not overlap', text: 'If a visit took from the first to the last day, only ranges without overlap would go together. Here one day is enough, so two that are open at the same time can both be seen.', wrong: 'Lets an exhibition block all of its days', shows: { shows: [[2, 5], [2, 2], [4, 4]] } },
  ],
  questions: [
    { q: 'Why can the choice for today never be regretted?', a: 'Because of the swap: whatever a better plan does with today, it can see the one that closes first today, and move its other visit to the day it had planned for that one. The other one is still open then, as it closes no earlier.' },
    { q: 'What if two close on the same day?', a: 'Then either is fine. From today on both are open on exactly the same days, so in every plan you can put one in the place of the other.' },
    { q: 'Can I also go through the exhibitions in place of the days?', a: 'Yes. Sort them by their last day and give each the first day that is still free and on which it is open. To find that day fast, use signs that point to the next free day, as with the best-paid tasks.' },
    { q: 'How do I get the plan itself?', a: 'Put the number of the exhibition into the heap next to its last day, and write down day and number at each visit.' },
    { q: 'What if a visit takes several days?', a: 'If you may stop and go on later, the rule still tells you whether all can be done. If a visit has to run without a break, it becomes one of the hard problems, and no quick method is known that always finds the best plan.' },
  ],
  related: ['best-paid-tasks-with-deadlines', 'most-ranges-without-overlap', 'can-one-person-attend-everything', 'how-many-rooms-are-needed'],
}
