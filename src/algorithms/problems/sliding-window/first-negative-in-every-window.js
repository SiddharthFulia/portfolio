const range = (a, b) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
const m = (x) => String(x).replace('-', '−')
const kms = (a, b) => (a === b ? `km ${a}` : `km ${a} ${b === a + 1 ? 'and' : 'to'} ${b}`)
const goes = (x) => (x > 0 ? `goes up by ${x}` : x < 0 ? `goes down by ${-x}` : 'is level')

export default {
  rank: 701,
  title: 'First negative number in every window',
  also: ['first negative integer in every window of size k', 'first negative number in each subarray of length k'],
  level: 'easy',
  sections: ['stacks-and-queues'],
  tags: ['sliding window', 'queue', 'two pointers'],
  topics: ['queues', 'arrays'],
  about: 'A window of k places moves over a list. For each place where it stops, give the first negative number inside it, or 0.',

  task: [
    'A cycling route is cut into kilometres. `climbs` says for each one how many metres it goes up, and a negative number means that it goes down. The small display on the handlebar covers `k` kilometres, beginning with the one you are riding.',
    'It shows the first descent it covers, as the negative number from the list, or 0 if there is none. A level kilometre is no descent. Return all numbers it shows, from kilometre 0 on, as long as `k` kilometres are still left. For n kilometres these are n − k + 1 numbers.',
  ],
  call: {
    name: 'firstDescents',
    takes: {
      climbs: { type: 'int[]', label: 'Metres per km', min: -1000, max: 1000, least: 1, upTo: 100000, most: 10 },
      k: { type: 'int', label: 'Display covers k', min: 1, max: 100000, most: 10 },
    },
    gives: 'int[]',
    valid: ({ climbs, k }) => (k > climbs.length ? `Display covers k: the route has only ${climbs.length} km, so k can be ${climbs.length} at most.` : undefined),
  },
  examples: [
    { in: { climbs: [4, -2, 6, 3, 5, -1, -8, 7, 2], k: 3 }, out: [-2, -2, 0, -1, -1, -1, -8], why: 'From kilometre 4 on the display covers 5, −1 and −8. The −8 is steeper, but the −1 comes first.' },
    { in: { climbs: [0, 0, -5], k: 2 }, out: [0, -5], why: 'The first two kilometres are level, and that is no descent.' },
    { in: { climbs: [-4, -4, 9], k: 1 }, out: [-4, -4, 0], why: 'With k = 1 the display only knows the kilometre you are riding.' },
  ],
  limits: [
    { is: '1 to 100,000 kilometres, k from 1 to their number', so: 'With k at half of the route, looking through each window can take 2.5 billion steps.', met: ({ climbs, k }) => climbs.length === 100000 && k === 50000 },
    { is: 'Each number between -1,000 and 1,000', so: 'The answer 0 cannot be mixed up with a descent, because a descent is always below 0.' },
  ],
  hints: [
    'From one window to the next, one kilometre goes and one comes. When does the first descent change at all?',
    'Two descents are in the window. The first one gets its turn now, the second one when the first has left. Which data structure hands things out in the order in which they came in?',
    'Store the places of the descents, not the metres. From a place you can tell whether it has left the window.',
  ],
  asks: {
    views: { climbs: { type: 'row', label: 'metres up or down per kilometre' }, shown: { type: 'row', label: 'what the display shows', index: false } },
    *steps({ climbs }) {
      const draw = (say, display, tone, cells = []) => ({ say, climbs: { cells: climbs, tone, span: display ? { display } : {} }, shown: { cells, tone: { good: cells.length ? [cells.length - 1] : [] } } })
      yield draw('Nine kilometres of a cycling route. Below 0 it goes downhill. The display always covers three kilometres.', null, {})
      yield draw('At the start it covers 4, −2 and 6. The first number below 0 is −2.', [0, 2], { good: [1] }, [-2])
      yield draw('One kilometre on, the −2 is still inside. The display does not change.', [1, 3], { good: [1], gone: [0] }, [-2, -2])
      yield draw('6, 3 and 5 all go up. Without a descent the display shows 0.', [2, 4], { gone: [0, 1], pair: [2, 3, 4] }, [-2, -2, 0])
      yield draw('At kilometre 4 two descents are inside. The −8 is steeper, but the −1 comes first and counts.', [4, 6], { good: [5], bad: [6], gone: range(0, 4) }, [-2, -2, 0, -1, -1])
      yield draw('At the end the −8 is the first one left. Nine kilometres and k = 3 make seven numbers.', [6, 8], { good: [6], gone: range(0, 6) }, [-2, -2, 0, -1, -1, -1, -8])
    },
  },
  cases: [
    { name: 'One kilometre uphill', in: { climbs: [3], k: 1 } },
    { name: 'One kilometre downhill', in: { climbs: [-3], k: 1 } },
    { name: 'The display covers everything', in: { climbs: [2, 8, -6, -9], k: 4 } },
    { name: 'Only uphill', in: { climbs: [1, 5, 2, 7, 3], k: 2 } },
    { name: 'Only downhill', in: { climbs: [-9, -7, -5, -3, -1], k: 3 } },
    { name: 'Level all the way', in: { climbs: [0, 0, 0, 0], k: 3 } },
    { name: 'One descent at the start', in: { climbs: [-6, 1, 1, 1, 1], k: 2 } },
    { name: 'One descent at the end', in: { climbs: [1, 1, 1, 1, -6], k: 2 } },
    { name: 'Descents exactly k apart', in: { climbs: [-1, 4, 4, -2, 4, 4, -3], k: 3 } },
    { name: 'Smallest and largest numbers', in: { climbs: [1000, -1000, 1000, -1000], k: 2 } },
  ],
  large: [1000, 20000, 100000],
  random(r, n = r.int(1, 10)) {
    if (n > 10) return { climbs: r.ints(n, -1000, 1000), k: n >> 1 }
    const down = r.pick([0.2, 0.4, 0.7])
    return { climbs: r.list(n, () => (r.chance(down) ? -r.int(1, 9) : r.int(0, 9))), k: r.int(1, Math.min(n, 4)) }
  },
  worst: (n) => ({ climbs: Array.from({ length: n }, (_, i) => (i === Math.floor(n * 0.8) ? -7 : i === n - 1 ? -9 : 1)), k: Math.max(1, n >> 1) }),

  approaches: [
    {
      id: 'search-each-window',
      name: 'Search every window from its left end',
      time: 'O(n · k)', space: 'O(1)',
      growth: false,
      cost: 'There are n − k + 1 windows. In a window without a descent all k kilometres are looked at. Besides the answer nothing is stored.',
      idea: [
        'For each place where the window can stand, begin at its left end and go right until a number below 0 comes. That is the answer for this window. If none comes, the answer is 0.',
        'The next window begins the search again from its own left end, as if nothing were known yet.',
      ],
      right: 'The search goes from left to right and stops at the first number below 0, so there is no descent before it. Only when all k kilometres were looked at does it answer 0.',
      use: 'When k is small, or when descents are frequent. Then the search is over after a few kilometres anyway.',
      views: { climbs: { type: 'row', label: 'metres up or down per kilometre' }, shown: { type: 'row', label: 'what the display shows', index: false } },
      *steps({ climbs, k }) {
        const shown = []
        yield { at: 'begin', say: `The window covers ${k} km. For every place where it can stand we search from its left end.`, vars: { k }, climbs: { cells: climbs }, shown: { cells: shown } }
        for (let start = 0; start + k <= climbs.length; start++) {
          let i = start
          while (i < start + k && climbs[i] >= 0) i++
          const hit = i < start + k
          shown.push(hit ? climbs[i] : 0)
          yield { at: hit ? ['look', 'found'] : ['look', 'none'], say: hit ? `Search from km ${start}: ${i === start ? `it ${goes(climbs[i])} at once` : `${kms(start, i - 1)} ${i - 1 > start ? 'do' : 'does'} not go down, km ${i} does`}. Show ${m(climbs[i])}.` : `Search from km ${start}: ${kms(start, start + k - 1)}, and no descent. ${k === 1 ? 'One km' : `All ${k} km`} looked at, show 0.`, vars: { start }, climbs: { cells: climbs, at: { start }, span: { window: [start, start + k - 1] }, tone: { gone: range(0, start), pair: range(start, i), good: hit ? [i] : [] } }, shown: { cells: shown, tone: { [hit ? 'good' : 'now']: [shown.length - 1] } } }
        }
        yield { at: 'end', say: `The window has stood at every place. The display showed ${shown.length} ${shown.length === 1 ? 'number' : 'numbers'}.`, vars: {}, climbs: { cells: climbs }, shown: { cells: shown } }
        return shown
      },
      code: {
        python: `
def first_descents(climbs, k):
    shown = []                                   #@ begin
    for start in range(len(climbs) - k + 1):
        for i in range(start, start + k):        #@ look
            if climbs[i] < 0:
                shown.append(climbs[i])          #@ found
                break
        else:
            shown.append(0)                      #@ none
    return shown                                 #@ end
`,
        js: `
function firstDescents(climbs, k) {
  const shown = [];                                        //@ begin
  for (let start = 0; start + k <= climbs.length; start++) {
    let i = start;
    while (i < start + k && climbs[i] >= 0) i++;           //@ look
    if (i < start + k) shown.push(climbs[i]);              //@ found
    else shown.push(0);                                    //@ none
  }
  return shown;                                            //@ end
}
`,
        java: `
class Solution {
  static int[] firstDescents(int[] climbs, int k) {
    int[] shown = new int[climbs.length - k + 1];          //@ begin
    for (int start = 0; start < shown.length; start++) {
      int i = start;
      while (i < start + k && climbs[i] >= 0) i++;         //@ look
      if (i < start + k) shown[start] = climbs[i];         //@ found
      else shown[start] = 0;                               //@ none
    }
    return shown;                                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> firstDescents(const vector<int>& climbs, int k) {
  int n = climbs.size();
  vector<int> shown;                                       //@ begin
  for (int start = 0; start + k <= n; start++) {
    int i = start;
    while (i < start + k && climbs[i] >= 0) i++;           //@ look
    if (i < start + k) shown.push_back(climbs[i]);         //@ found
    else shown.push_back(0);                               //@ none
  }
  return shown;                                            //@ end
}
`,
      },
    },
    {
      id: 'queue-of-descents',
      name: 'Let the descents queue up',
      time: 'O(n)', space: 'O(k)',
      cost: 'Each descent joins the queue once and leaves it once. For every other kilometre there is only the look at the front. At most k places wait at a time. The JavaScript version only moves a mark past the front, so its list can grow to n places.',
      idea: [
        'Only descents can be shown, so forget the rest. When the window moves on and a descent comes in on the right, put its place at the back of a queue. The descents then stand in the queue in the order of the route.',
        'The front of the queue is the first descent, as long as it is still in the window. When the window has moved past it, take it off the front, and the next one is already waiting there. An empty queue means 0.',
      ],
      right: 'Descents come in from left to right, so the front always has the smallest place. All descents of the window are in the queue. A place that has left the window is taken off at once, so the front is the smallest place inside the window, and that is the first descent.',
      use: 'When the values arrive one by one and you want an answer after each of them. It never needs to look ahead.',
      views: { climbs: { type: 'row', label: 'metres up or down per kilometre' }, queue: { type: 'queue', label: 'places of the descents' }, shown: { type: 'row', label: 'what the display shows', index: false } },
      *steps({ climbs, k }) {
        let queue = []
        const shown = []
        const draw = (at, say, i, tone, more = {}) => {
          const left = Math.max(0, i - k + 1)
          return { at, say, vars: { i }, climbs: { cells: climbs, at: { i }, span: { window: [left, i] }, tone: { gone: range(0, left), kept: queue.filter((q) => q >= left), ...tone } }, queue: { cells: queue, tone: more }, shown: { cells: shown, tone: at === 'show' ? { good: [shown.length - 1] } : {} } }
        }
        for (let i = 0; i < climbs.length; i++) {
          if (climbs[i] < 0) {
            queue.push(i)
            yield draw('join', `Km ${i} ${goes(climbs[i])}. It is a descent, so its place ${i} goes to the back of the queue.`, i, { now: [i] }, { now: [queue.length - 1] })
          }
          if (queue.length && queue[0] <= i - k) {
            yield draw('leave', `The window now begins at km ${i - k + 1}. Place ${queue[0]} lies before it, so it leaves the queue at the front.`, i, { bad: [queue[0]] }, { bad: [0] })
            queue = queue.slice(1)
          }
          const up = climbs[i] < 0 ? '' : `Km ${i} ${goes(climbs[i])} and does not join. `
          if (i < k - 1) { if (up) yield draw('wait', `${up}The window is not full yet, so nothing is shown.`, i, { pair: [i] }); continue }
          shown.push(queue.length ? climbs[queue[0]] : 0)
          yield draw('show', queue.length ? `${up}In front stands place ${queue[0]}, so the display shows ${m(climbs[queue[0]])}.` : `${up}The queue is empty: no descent in the window. Show 0.`, i, queue.length ? { good: [queue[0]] } : {}, queue.length ? { good: [0] } : {})
        }
        yield { at: 'end', say: `The route is at its end. The display showed ${shown.length} ${shown.length === 1 ? 'number' : 'numbers'}.`, vars: {}, climbs: { cells: climbs }, shown: { cells: shown } }
        return shown
      },
      code: {
        python: `
from collections import deque

def first_descents(climbs, k):
    queue, shown = deque(), []
    for i, metres in enumerate(climbs):
        if metres < 0:
            queue.append(i)                      #@ join
        if queue and queue[0] <= i - k:
            queue.popleft()                      #@ leave
        if i >= k - 1:                           #@ wait
            shown.append(climbs[queue[0]] if queue else 0)   #@ show
    return shown                                 #@ end
`,
        js: `
function firstDescents(climbs, k) {
  const queue = [], shown = [];
  let front = 0;
  for (let i = 0; i < climbs.length; i++) {
    if (climbs[i] < 0) queue.push(i);                      //@ join
    if (front < queue.length && queue[front] <= i - k) front++;   //@ leave
    if (i < k - 1) continue;                               //@ wait
    shown.push(front < queue.length ? climbs[queue[front]] : 0);   //@ show
  }
  return shown;                                            //@ end
}
`,
        java: `
import java.util.*;

class Solution {
  static int[] firstDescents(int[] climbs, int k) {
    Deque<Integer> queue = new ArrayDeque<>();
    int[] shown = new int[climbs.length - k + 1];
    for (int i = 0; i < climbs.length; i++) {
      if (climbs[i] < 0) queue.addLast(i);                 //@ join
      if (!queue.isEmpty() && queue.peekFirst() <= i - k) queue.pollFirst();   //@ leave
      if (i < k - 1) continue;                             //@ wait
      shown[i - k + 1] = queue.isEmpty() ? 0 : climbs[queue.peekFirst()];   //@ show
    }
    return shown;                                          //@ end
  }
}
`,
        cpp: `
#include <queue>
#include <vector>
using namespace std;

vector<int> firstDescents(const vector<int>& climbs, int k) {
  queue<int> waiting;
  vector<int> shown;
  for (int i = 0; i < (int)climbs.size(); i++) {
    if (climbs[i] < 0) waiting.push(i);                    //@ join
    if (!waiting.empty() && waiting.front() <= i - k) waiting.pop();   //@ leave
    if (i < k - 1) continue;                               //@ wait
    shown.push_back(waiting.empty() ? 0 : climbs[waiting.front()]);   //@ show
  }
  return shown;                                            //@ end
}
`,
      },
    },
    {
      id: 'next-descent-ahead',
      name: 'Remember only the next descent ahead',
      time: 'O(n)', space: 'O(1)',
      cost: '`next` only moves to the right and passes each kilometre once. Besides the answer there is one number to keep.',
      idea: [
        'Look at it from the left end of the window. The first descent in the window is the next descent from there on, if it is near enough. Which one that is does not depend on how wide the window is.',
        'So keep the place `next` of the next descent. As long as you have not ridden past it, it stays the next one, and there is nothing to search. Only when it is behind you do you search on, beginning where you are.',
        'The width k comes in at the very end: if `next` lies in the window, show its metres, otherwise show 0. A descent that is still too far away is not lost. It stays noted until the window reaches it.',
      ],
      right: 'Between the left end and `next` there is never a descent, because the search passed every kilometre there and stopped at the first one below 0. So if `next` is inside, it is the first descent of the window. If it is outside, there is none inside.',
      use: 'When the whole list is there from the beginning. With values that arrive one by one you cannot look ahead, and then the queue is the way.',
      views: { climbs: { type: 'row', label: 'metres up or down per kilometre' }, shown: { type: 'row', label: 'what the display shows', index: false } },
      *steps({ climbs, k }) {
        const shown = [], n = climbs.length
        let next = 0
        yield { at: 'begin', say: `We keep one place, \`next\`: the next descent from here on, no matter how far away it is.`, vars: {}, climbs: { cells: climbs }, shown: { cells: shown } }
        for (let start = 0; start + k <= n; start++) {
          const old = next, passed = start > 0 && old < start
          if (next < start) next = start
          while (next < n && climbs[next] >= 0) next++
          const fresh = start === 0 || passed, inside = next < start + k, end = start + k - 1
          shown.push(inside ? climbs[next] : 0)
          const found = next === n ? 'there is no descent any more' : `the next descent is km ${next}`
          const say = fresh
            ? `${passed ? `Km ${old} is behind us. ` : ''}Searching from km ${start}, ${found}. ${inside ? `The window reaches it, so show ${m(climbs[next])}.` : next < n ? `The window ends at km ${end}, so show 0. But note the ${next} for later.` : 'Show 0.'}`
            : next === n ? `Still no descent ahead. Nothing to search, show 0.` : `${next === start ? `We are at km ${next} now` : `Km ${next} is still ahead`}, nothing to search. ${inside ? `${climbs[next] === shown.at(-2) ? 'It is in the window' : `Now the window reaches it`}, so show ${m(climbs[next])}.` : `The window ends at km ${end}, so show 0.`}`
          yield { at: fresh ? ['search', 'show'] : 'show', say, vars: { start, next }, climbs: { cells: climbs, at: { start, next }, span: { window: [start, end] }, tone: { gone: range(0, start), ...(fresh ? { pair: range(start, Math.min(next, n)) } : {}), ...(next < n ? { [inside ? 'good' : 'kept']: [next] } : {}) } }, shown: { cells: shown, tone: { [inside ? 'good' : 'now']: [shown.length - 1] } } }
        }
        yield { at: 'end', say: `The window is at the end of the route. The display showed ${shown.length} ${shown.length === 1 ? 'number' : 'numbers'}.`, vars: {}, climbs: { cells: climbs }, shown: { cells: shown } }
        return shown
      },
      code: {
        python: `
def first_descents(climbs, k):
    shown, next_down = [], 0                     #@ begin
    for start in range(len(climbs) - k + 1):
        next_down = max(next_down, start)
        while next_down < len(climbs) and climbs[next_down] >= 0:   #@ search
            next_down += 1
        shown.append(climbs[next_down] if next_down < start + k else 0)   #@ show
    return shown                                 #@ end
`,
        js: `
function firstDescents(climbs, k) {
  const shown = [];
  let next = 0;                                            //@ begin
  for (let start = 0; start + k <= climbs.length; start++) {
    if (next < start) next = start;
    while (next < climbs.length && climbs[next] >= 0) next++;   //@ search
    shown.push(next < start + k ? climbs[next] : 0);       //@ show
  }
  return shown;                                            //@ end
}
`,
        java: `
class Solution {
  static int[] firstDescents(int[] climbs, int k) {
    int[] shown = new int[climbs.length - k + 1];
    int next = 0;                                          //@ begin
    for (int start = 0; start < shown.length; start++) {
      if (next < start) next = start;
      while (next < climbs.length && climbs[next] >= 0) next++;   //@ search
      shown[start] = next < start + k ? climbs[next] : 0;  //@ show
    }
    return shown;                                          //@ end
  }
}
`,
        cpp: `
#include <vector>
using namespace std;

vector<int> firstDescents(const vector<int>& climbs, int k) {
  int n = climbs.size();
  vector<int> shown;
  int next = 0;                                            //@ begin
  for (int start = 0; start + k <= n; start++) {
    if (next < start) next = start;
    while (next < n && climbs[next] >= 0) next++;          //@ search
    shown.push_back(next < start + k ? climbs[next] : 0);  //@ show
  }
  return shown;                                            //@ end
}
`,
      },
    },
  ],

  wrong: [
    {
      name: 'Shows the steepest descent instead of the first one',
      js: `
function firstDescents(climbs, k) {
  const shown = [];
  for (let start = 0; start + k <= climbs.length; start++) {
    shown.push(Math.min(0, ...climbs.slice(start, start + k)));
  }
  return shown;
}
`,
    },
    {
      name: 'Never takes a descent off that has been passed',
      js: `
function firstDescents(climbs, k) {
  const shown = [];
  let first = -1;
  for (let i = 0; i < climbs.length; i++) {
    if (climbs[i] < 0 && first < 0) first = i;
    if (i >= k - 1) shown.push(first < 0 ? 0 : climbs[first]);
  }
  return shown;
}
`,
    },
    {
      name: 'Takes a descent off one kilometre too late',
      js: `
function firstDescents(climbs, k) {
  const queue = [], shown = [];
  for (let i = 0; i < climbs.length; i++) {
    if (climbs[i] < 0) queue.push(i);
    if (queue.length && queue[0] < i - k) queue.shift();
    if (i >= k - 1) shown.push(queue.length ? climbs[queue[0]] : 0);
  }
  return shown;
}
`,
    },
    {
      name: 'Leaves out the windows without a descent',
      js: `
function firstDescents(climbs, k) {
  const shown = [];
  for (let start = 0; start + k <= climbs.length; start++) {
    const down = climbs.slice(start, start + k).find((x) => x < 0);
    if (down !== undefined) shown.push(down);
  }
  return shown;
}
`,
    },
  ],
  mistakes: [
    { title: 'Looking for the smallest number', text: 'First means the one furthest to the left, not the lowest value. A steep descent has to wait until the gentle one in front of it has left the window.', wrong: 'Shows the steepest descent instead of the first one', shows: { climbs: [-1, -5], k: 2 } },
    { title: 'Never clearing the front', text: 'A descent that you have ridden past must go, even if no new one has come in yet. Otherwise the display shows it for the rest of the route.', wrong: 'Never takes a descent off that has been passed', shows: { climbs: [-3, 6], k: 1 } },
    { title: 'One step off at the left end', text: 'The window that ends at `i` begins at `i − k + 1`. Place `i − k` is the first one outside, so the comparison is `<=` and not `<`.', wrong: 'Takes a descent off one kilometre too late', shows: { climbs: [-2, 5, 5], k: 2 } },
    { title: 'Skipping windows without a descent', text: 'The display shows something at every place, so these windows need their 0. Without it the answer is too short, and all later numbers slip to the wrong place.', wrong: 'Leaves out the windows without a descent', shows: { climbs: [5, -2], k: 1 } },
    { title: 'Queueing the metres', text: 'From the number −2 alone you cannot see where it stands. Put the places into the queue. The metres can be looked up in the list at any time.' },
  ],
  questions: [
    { q: 'Why is nothing thrown out at the back of the queue here?', a: 'Because a new descent never makes an older one useless. For the largest value of a window that is different: a larger newcomer stays longer than the smaller ones before it, so they can go. Here the older one comes first and has its turn first.' },
    { q: 'Why does it work with a single place, without a queue?', a: 'Because the first descent does not depend on the right end of the window. The largest value does: each new kilometre may change it. So for the largest value one place is not enough.' },
    { q: 'Are the two loops inside each other not O(n · k)?', a: 'No. The inner loop goes on where it stopped the last time. All rounds of the inner loop together move `next` at most once over the whole list.' },
    { q: 'How do I get the last negative number in each window?', a: 'That is easier. Keep the place of the newest negative number as you read. If it lies in the window, it is the last one, otherwise there is none.' },
    { q: 'What if the route is not known in advance?', a: 'Then the display can only speak about the last k kilometres, and you need the queue. The one place `next` looks further ahead than the window does.' },
  ],
  related: ['largest-value-in-every-window', 'different-values-in-every-window', 'largest-sum-of-k-neighbours'],
}
